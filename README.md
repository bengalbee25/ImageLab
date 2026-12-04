# ImageLab — Digital Image Processing Studio

**ImageLab** is a web-based Digital Image Processing (DIP) application that provides a collection of image-processing operations through a simple and interactive interface.

Built using **Python, Flask, OpenCV, NumPy, HTML, CSS, JavaScript, Bootstrap, and Chart.js**, the application allows users to upload images, apply different processing techniques, analyze image properties, visualize histograms, and download processed results.

ImageLab follows a no-database approach, processing uploaded images in memory without permanently storing them on the server.

## Features

### 1. Image Upload and Preview
- Upload JPG, JPEG, and PNG images.
- Preview original and processed images.
- View image dimensions and color information.

### 2. Color and Intensity Processing
- Grayscale conversion.
- RGB channel separation (Red, Green, and Blue).
- Brightness adjustment.
- Contrast adjustment.
- Gamma correction.
- Image negative.
- Binary thresholding.

### 3. Image Filtering and Smoothing
- Gaussian filtering.
- Average filtering.
- Median filtering.

### 4. Edge Detection
- Sobel edge detection.
- Prewitt edge detection.
- Laplacian edge detection.
- Canny edge detection.

### 5. Image Enhancement and Transformation
- Histogram equalization.
- Image resizing.
- Image rotation.

### 6. Image Analysis and Visualization
- RGB and grayscale intensity histograms.
- Image dimensions and channel information.
- Intensity statistics.
- Pixel value inspection.
- Side-by-side comparison of original and processed images.

### 7. Download
- Download the processed image in PNG format.

## Technology Stack

| Category | Technologies |
|---|---|
| Frontend | HTML, CSS, JavaScript, Bootstrap |
| Backend | Python, Flask |
| Image Processing | OpenCV, NumPy |
| Data Visualization | Chart.js |
| Development Environment | Visual Studio Code |

## Project Requirements

Before running ImageLab, make sure you have:

- Python 3.10–3.12 (recommended).
- Visual Studio Code.
- Python extension for VS Code.
- Git (if cloning the repository).
- Internet connection on first load for Bootstrap and Chart.js CDN resources.

## Installation and Setup

Follow these steps to run ImageLab locally on Windows.

### 1. Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/YOUR-USERNAME/ImageLab.git
```

Replace `YOUR-USERNAME` with your GitHub username.

Alternatively, download the repository as a ZIP file and extract it.

### 2. Open the Project in VS Code

1. Open Visual Studio Code.
2. Select **File → Open Folder**.
3. Choose the extracted `ImageLab` project folder.
4. Open **Terminal → New Terminal**.

### 3. Create a Virtual Environment

Run the following command:

```powershell
py -3.11 -m venv .venv
```

If Python 3.11 is unavailable, use:

```powershell
py -m venv .venv
```

or:

```powershell
python -m venv .venv
```

### 4. Activate the Virtual Environment

For PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, use the Command Prompt terminal:

```bat
.venv\Scripts\activate.bat
```

### 5. Install Dependencies

Upgrade pip:

```bash
python -m pip install --upgrade pip
```

Install the required packages:

```bash
pip install -r requirements.txt
```

### 6. Select the Python Interpreter

In VS Code:

1. Press `Ctrl + Shift + P`.
2. Search for **Python: Select Interpreter**.
3. Select the Python interpreter inside the `.venv` folder.

### 7. Run the Application

Start the Flask application:

```bash
python run.py
```

Open your browser and visit:

**http://127.0.0.1:5000**

To stop the application, press `Ctrl + C` in the terminal.

## How to Use ImageLab

1. Open ImageLab in your browser.
2. Click **Choose Image** and upload a JPG, JPEG, or PNG file.
3. Select an image-processing operation from the Processing Controls panel.
4. Adjust the available parameters.
5. Click **Apply Processing** to process the image.
6. Explore the original and processed images side by side.
7. Analyze the image statistics, histograms, and pixel values.
8. Click **Download Processed Image** to save the result as a PNG file.

## Technical Notes and Limitations

- **No Database:** ImageLab does not use a database.
- **In-Memory Processing:** Uploaded images are processed in request memory without permanent server-side image storage.
- **Upload Size:** Maximum allowed upload size is 16 MiB.
- **Image Dimensions:** Images are limited to 8,000 pixels per side and 25 megapixels.
- **Output Format:** Processed images are encoded as PNG for consistent lossless downloads.
- **External Resources:** Bootstrap and Chart.js are loaded through CDNs, requiring an internet connection on first load.
- **Development Environment:** This project is intended for local development and academic use. The Flask debug server should not be exposed to the public internet.

## Project Purpose

ImageLab was developed as a Digital Image Processing project to implement and explore fundamental image-processing techniques through a practical web application.

It brings multiple image-processing operations and image-analysis tools together in one interface, making it easier to experiment with different techniques and observe their effects on digital images.

---

## License

This project is licensed under Apache License 2.0. See the LICENSE file for details.

