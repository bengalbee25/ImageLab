# ImageLab — Digital Image Processing Studio

A no-database image-processing web app built with HTML, CSS, JavaScript, Bootstrap, Flask, OpenCV, NumPy and Chart.js.

## Features

- Upload JPG/JPEG/PNG and preview original and processed images.
- Grayscale and red/green/blue channel separation.
- Brightness, contrast and gamma correction.
- Image negative and binary thresholding.
- Gaussian, average and median filtering.
- Sobel, Prewitt, Laplacian and Canny edge detection.
- Histogram equalization.
- Image resizing and rotation.
- RGB/grayscale histograms, dimensions, intensity statistics, and pixel inspection.
- Side-by-side comparison and download of the processed image.
- No database and no permanent server-side image storage. Images are processed in request memory.

## Requirements

- Python 3.10–3.12 recommended
- VS Code
- Python extension for VS Code
- Internet connection on first load for Bootstrap and Chart.js CDN resources

## Run in VS Code (Windows)

1. Extract `ImageLab.zip` to a folder, for example `C:\Projects\ImageLab`.
2. Open VS Code → **File → Open Folder** → choose the extracted `ImageLab` folder.
3. Open **Terminal → New Terminal**.
4. Create a virtual environment:

   ```powershell
   py -3.11 -m venv .venv
   ```

   If `py -3.11` is unavailable, try `py -m venv .venv` or `python -m venv .venv`.

5. Activate it in PowerShell:

   ```powershell
   .\.venv\Scripts\Activate.ps1
   ```

   If PowerShell blocks activation, use Command Prompt terminal and run:

   ```bat
   .venv\Scripts\activate.bat
   ```

6. Upgrade pip and install packages:

   ```powershell
   python -m pip install --upgrade pip
   pip install -r requirements.txt
   ```

7. In VS Code, select the virtual environment interpreter:
   - Press `Ctrl+Shift+P`
   - Choose **Python: Select Interpreter**
   - Select `.venv`
8. Start the app:

   ```powershell
   python run.py
   ```

9. Open **http://127.0.0.1:5000** in your browser.
10. Stop the server with `Ctrl+C` in the terminal.

## How to use

1. Click **Choose image** and select a JPG/JPEG/PNG.
2. Pick an operation in the Processing controls panel.
3. Adjust the displayed parameter controls.
4. Click **Apply processing**. The app sends the image and settings to Flask.
5. Inspect the side-by-side images, statistics, histogram, and pixel inspector.
6. Click **Download processed image** to save the result as PNG.

## Notes

- The maximum upload size is 16 MiB. Images are limited to 8,000 pixels per side and 25 megapixels to reduce memory risk.
- The processed output is encoded as PNG for consistent lossless download.
- Images are not written to a database or permanent upload folder.
- Bootstrap and Chart.js are loaded from CDNs; an internet connection is needed for their styling/chart library.
- This is a student/local-development project. Do not deploy the Flask debug server to the public internet.
