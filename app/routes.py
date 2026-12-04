import base64
import binascii
import io
import math
import re

import cv2
import numpy as np
from flask import Blueprint, current_app, jsonify, render_template, request
from PIL import Image, UnidentifiedImageError

bp = Blueprint("main", __name__)

ALLOWED_EXTENSIONS = {"jpg", "jpeg", "png"}
MAX_IMAGE_PIXELS = 25_000_000
MAX_DIMENSION = 8000


def error(message, status=400):
    return jsonify({"error": message}), status


def decode_upload(file_storage):
    if not file_storage or not file_storage.filename:
        raise ValueError("Choose a JPG, JPEG, or PNG image first.")

    filename = file_storage.filename
    extension = filename.rsplit(".", 1)[-1].lower() if "." in filename else ""
    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported file type. Please upload JPG, JPEG, or PNG.")

    raw = file_storage.read()
    if not raw:
        raise ValueError("The uploaded file is empty.")
    if len(raw) > current_app.config["MAX_CONTENT_LENGTH"]:
        raise ValueError("The image is too large. Maximum upload size is 16 MB.")

    # Pillow verifies the actual file format, not just its filename.
    try:
        with Image.open(io.BytesIO(raw)) as im:
            if im.format not in {"JPEG", "PNG"}:
                raise ValueError("File contents must be a real JPG, JPEG, or PNG image.")
            im.verify()
        with Image.open(io.BytesIO(raw)) as im:
            width, height = im.size
            if width > MAX_DIMENSION or height > MAX_DIMENSION or width * height > MAX_IMAGE_PIXELS:
                raise ValueError("Image dimensions are too large. Use an image up to 8000 px per side and 25 megapixels.")
            im = im.convert("RGB")
            rgb = np.array(im)
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise ValueError("Could not read that image. Try a valid JPG or PNG file.") from exc

    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    return bgr, {"width": int(width), "height": int(height), "filename": filename, "bytes": len(raw)}


def image_to_data_url(image):
    if image.ndim == 2:
        ok, encoded = cv2.imencode(".png", image)
    else:
        ok, encoded = cv2.imencode(".png", image)
    if not ok:
        raise ValueError("Could not encode the processed image.")
    return "data:image/png;base64," + base64.b64encode(encoded.tobytes()).decode("ascii")


def image_statistics(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if image.ndim == 3 else image
    h, w = gray.shape[:2]
    result = {
        "width": int(w),
        "height": int(h),
        "channels": 3 if image.ndim == 3 else 1,
        "pixels": int(w * h),
        "mean_intensity": round(float(np.mean(gray)), 3),
        "std_intensity": round(float(np.std(gray)), 3),
        "min_intensity": int(np.min(gray)),
        "max_intensity": int(np.max(gray)),
        "file_format": "PNG preview",
    }
    if image.ndim == 3:
        result["mean_rgb"] = [round(float(np.mean(image[:, :, c])), 2) for c in (2, 1, 0)]
    return result


def histograms(image):
    if image.ndim == 2:
        channels = [("Grayscale", image, "#6f42c1")]
    else:
        channels = [
            ("Red", image[:, :, 2], "#dc3545"),
            ("Green", image[:, :, 1], "#198754"),
            ("Blue", image[:, :, 0], "#0d6efd"),
        ]
    output = []
    for name, channel, color in channels:
        counts = cv2.calcHist([channel], [0], None, [256], [0, 256]).flatten()
        output.append({"label": name, "color": color, "values": [int(v) for v in counts]})
    return output


def parse_number(name, default, low, high, integer=False):
    raw = request.form.get(name, str(default))
    try:
        value = float(raw)
    except (TypeError, ValueError):
        raise ValueError(f"Invalid value for {name}.")
    if not math.isfinite(value) or value < low or value > high:
        raise ValueError(f"{name} must be between {low} and {high}.")
    return int(round(value)) if integer else value


def odd_kernel(name, default=3):
    value = parse_number(name, default, 1, 31, integer=True)
    if value % 2 == 0:
        raise ValueError(f"{name} must be an odd number (1–31).")
    return value


def apply_operation(image, op):
    p = request.form
    if op == "original":
        return image.copy()
    if op == "grayscale":
        return cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    if op in {"red", "green", "blue"}:
        if image.ndim == 2:
            color = cv2.cvtColor(image, cv2.COLOR_GRAY2BGR)
        else:
            color = image
        result = np.zeros_like(color)
        idx = {"blue": 0, "green": 1, "red": 2}[op]
        result[:, :, idx] = color[:, :, idx]
        return result
    if op == "brightness_contrast":
        brightness = parse_number("brightness", 0, -100, 100)
        contrast = parse_number("contrast", 1, 0, 3)
        return cv2.convertScaleAbs(image, alpha=contrast, beta=brightness)
    if op == "gamma":
        gamma = parse_number("gamma", 1, 0.1, 3)
        table = np.array([min(255, max(0, round(((i / 255.0) ** (1.0 / gamma)) * 255))) for i in range(256)], dtype=np.uint8)
        return cv2.LUT(image, table)
    if op == "negative":
        return cv2.bitwise_not(image)
    if op == "threshold":
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if image.ndim == 3 else image
        threshold = parse_number("threshold", 127, 0, 255, integer=True)
        _, result = cv2.threshold(gray, threshold, 255, cv2.THRESH_BINARY)
        return result
    if op in {"gaussian", "average", "median"}:
        k = odd_kernel("kernel_size", 3)
        if op == "gaussian":
            return cv2.GaussianBlur(image, (k, k), 0)
        if op == "average":
            return cv2.blur(image, (k, k))
        return cv2.medianBlur(image, k)
    if op in {"sobel", "prewitt", "laplacian", "canny"}:
        gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY) if image.ndim == 3 else image
        if op == "sobel":
            gx = cv2.Sobel(gray, cv2.CV_32F, 1, 0, ksize=3)
            gy = cv2.Sobel(gray, cv2.CV_32F, 0, 1, ksize=3)
            mag = cv2.magnitude(gx, gy)
            return cv2.normalize(mag, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
        if op == "prewitt":
            kx = np.array([[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]], dtype=np.float32)
            ky = np.array([[1, 1, 1], [0, 0, 0], [-1, -1, -1]], dtype=np.float32)
            gx = cv2.filter2D(gray, cv2.CV_32F, kx)
            gy = cv2.filter2D(gray, cv2.CV_32F, ky)
            mag = cv2.magnitude(gx, gy)
            return cv2.normalize(mag, None, 0, 255, cv2.NORM_MINMAX).astype(np.uint8)
        if op == "laplacian":
            lap = cv2.Laplacian(gray, cv2.CV_32F)
            return cv2.convertScaleAbs(lap)
        low = parse_number("canny_low", 80, 0, 255, integer=True)
        high = parse_number("canny_high", 160, 0, 255, integer=True)
        if low >= high:
            raise ValueError("Canny low threshold must be lower than the high threshold.")
        return cv2.Canny(gray, low, high)
    if op == "equalize":
        if image.ndim == 2:
            return cv2.equalizeHist(image)
        ycrcb = cv2.cvtColor(image, cv2.COLOR_BGR2YCrCb)
        ycrcb[:, :, 0] = cv2.equalizeHist(ycrcb[:, :, 0])
        return cv2.cvtColor(ycrcb, cv2.COLOR_YCrCb2BGR)
    if op == "resize":
        width = parse_number("width", min(image.shape[1] * 2, 8000), 1, 8000, integer=True)
        height = parse_number("height", min(image.shape[0] * 2, 8000), 1, 8000, integer=True)
        if width * height > MAX_IMAGE_PIXELS:
            raise ValueError("Resized image may not exceed 25 megapixels.")
        return cv2.resize(image, (width, height), interpolation=cv2.INTER_AREA if width < image.shape[1] else cv2.INTER_CUBIC)
    if op == "rotate":
        angle = parse_number("angle", 90, -360, 360)
        h, w = image.shape[:2]
        center = (w / 2.0, h / 2.0)
        matrix = cv2.getRotationMatrix2D(center, angle, 1.0)
        cos, sin = abs(matrix[0, 0]), abs(matrix[0, 1])
        new_w = int(h * sin + w * cos)
        new_h = int(h * cos + w * sin)
        if new_w * new_h > MAX_IMAGE_PIXELS:
            raise ValueError("Rotated image would exceed 25 megapixels.")
        matrix[0, 2] += new_w / 2.0 - center[0]
        matrix[1, 2] += new_h / 2.0 - center[1]
        return cv2.warpAffine(image, matrix, (new_w, new_h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(255, 255, 255))
    raise ValueError("Unknown processing operation.")


@bp.get("/")
def index():
    return render_template("index.html")


@bp.post("/api/process")
def process():
    try:
        image, meta = decode_upload(request.files.get("image"))
        op = request.form.get("operation", "original")
        result = apply_operation(image, op)
        stats = image_statistics(result)
        return jsonify({
            "original": image_to_data_url(image),
            "processed": image_to_data_url(result),
            "original_stats": image_statistics(image),
            "stats": stats,
            "histograms": histograms(result),
            "meta": meta,
            "operation": op,
        })
    except ValueError as exc:
        return error(str(exc), 400)
    except Exception:
        current_app.logger.exception("Unexpected image-processing error")
        return error("An unexpected error occurred while processing the image. Please try another image or setting.", 500)


@bp.errorhandler(413)
def too_large(_exc):
    return error("Upload exceeds the 16 MB limit. Please choose a smaller image.", 413)
