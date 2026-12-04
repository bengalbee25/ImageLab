import io
import unittest
from PIL import Image
from app import create_app


def sample_png():
    image = Image.new("RGB", (16, 12), color=(120, 80, 200))
    buf = io.BytesIO()
    image.save(buf, format="PNG")
    buf.seek(0)
    return buf


class ImageLabRoutesTest(unittest.TestCase):
    def setUp(self):
        self.app = create_app()
        self.app.config["TESTING"] = True
        self.client = self.app.test_client()

    def test_home_page(self):
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"ImageLab", response.data)

    def test_grayscale_processing(self):
        response = self.client.post(
            "/api/process",
            data={"operation": "grayscale", "image": (sample_png(), "sample.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(response.status_code, 200)
        data = response.get_json()
        self.assertEqual(data["stats"]["channels"], 1)
        self.assertEqual(data["stats"]["width"], 16)
        self.assertTrue(data["processed"].startswith("data:image/png;base64,"))

    def test_invalid_extension(self):
        response = self.client.post(
            "/api/process",
            data={"operation": "negative", "image": (io.BytesIO(b"not an image"), "sample.gif")},
            content_type="multipart/form-data",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("Unsupported file type", response.get_json()["error"])

    def test_invalid_even_kernel(self):
        response = self.client.post(
            "/api/process",
            data={"operation": "median", "kernel_size": "4", "image": (sample_png(), "sample.png")},
            content_type="multipart/form-data",
        )
        self.assertEqual(response.status_code, 400)
        self.assertIn("odd number", response.get_json()["error"])


if __name__ == "__main__":
    unittest.main()
