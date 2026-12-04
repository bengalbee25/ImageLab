(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const imageInput = $("imageInput");
  const operation = $("operation");
  const params = $("params");
  const applyBtn = $("applyBtn");
  const resetBtn = $("resetBtn");
  const downloadBtn = $("downloadBtn");
  const spinner = $("spinner");
  const alertBox = $("alertBox");
  const dropZone = $("dropZone");
  let selectedFile = null;
  let currentResult = null;
  let originalObjectUrl = null;
  let histogramChart = null;
  let currentProcessedDimensions = null;

  const parameterDefinitions = {
    brightness_contrast: [
      {name:"brightness", label:"Brightness", min:-100, max:100, step:1, value:0, suffix:"", help:"Shift pixel intensity from darker (−) to brighter (+)."},
      {name:"contrast", label:"Contrast", min:0, max:3, step:0.05, value:1, suffix:"×", help:"1.00 keeps contrast unchanged; higher values increase contrast."}
    ],
    gamma: [{name:"gamma", label:"Gamma", min:0.1, max:3, step:0.1, value:1, suffix:"", help:"Gamma below 1 generally brightens; above 1 generally darkens."}],
    threshold: [{name:"threshold", label:"Threshold level", min:0, max:255, step:1, value:127, suffix:"", help:"Pixels above the threshold become white; the others become black."}],
    gaussian: [{name:"kernel_size", label:"Kernel size", min:1, max:15, step:2, value:3, suffix:" × ", help:"Odd-sized kernel; larger kernels smooth more strongly."}],
    average: [{name:"kernel_size", label:"Kernel size", min:1, max:15, step:2, value:3, suffix:" × ", help:"Odd-sized neighborhood used to average nearby pixels."}],
    median: [{name:"kernel_size", label:"Kernel size", min:1, max:15, step:2, value:3, suffix:" × ", help:"Odd-sized neighborhood; useful for salt-and-pepper noise."}],
    canny: [
      {name:"canny_low", label:"Lower threshold", min:0, max:254, step:1, value:80, suffix:"", help:"Must remain below the upper threshold."},
      {name:"canny_high", label:"Upper threshold", min:1, max:255, step:1, value:160, suffix:"", help:"Controls which gradients are strong enough to form edges."}
    ],
    resize: [
      {name:"width", label:"Width (pixels)", type:"number", min:1, max:8000, step:1, value:640, help:"Output width in pixels (maximum 8,000)."},
      {name:"height", label:"Height (pixels)", type:"number", min:1, max:8000, step:1, value:480, help:"Output height in pixels (maximum 8,000)."}
    ],
    rotate: [{name:"angle", label:"Rotation angle", min:-180, max:180, step:1, value:90, suffix:"°", help:"Positive values rotate counterclockwise; empty corners are white."}]
  };

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  }
  function showError(message) {
    alertBox.textContent = message;
    alertBox.classList.remove("d-none");
  }
  function clearError() {
    alertBox.textContent = "";
    alertBox.classList.add("d-none");
  }
  function formatBytes(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  function validFile(file) {
    if (!file) return false;
    const ext = file.name.split(".").pop().toLowerCase();
    if (!["jpg", "jpeg", "png"].includes(ext) || !["image/jpeg", "image/png"].includes(file.type)) {
      showError("Please select a valid JPG, JPEG, or PNG image.");
      return false;
    }
    if (file.size > 16 * 1024 * 1024) {
      showError("The selected file exceeds the 16 MB upload limit.");
      return false;
    }
    if (!file.size) {
      showError("The selected file is empty.");
      return false;
    }
    return true;
  }
  function setSelectedFile(file) {
    clearError();
    if (!validFile(file)) return;
    selectedFile = file;
    currentResult = null;
    downloadBtn.disabled = true;
    resetBtn.disabled = false;
    applyBtn.disabled = false;
    $("inspectBtn").disabled = true;
    $("fileInfo").classList.remove("d-none");
    $("fileInfo").innerHTML = `<strong>${escapeHtml(file.name)}</strong><br>${formatBytes(file.size)} · ready to process`;
    if (originalObjectUrl) URL.revokeObjectURL(originalObjectUrl);
    originalObjectUrl = URL.createObjectURL(file);
    $("originalStage").innerHTML = `<img src="${originalObjectUrl}" alt="Original uploaded image preview">`;
    $("originalCaption").textContent = `${file.name} · original`;
    $("processedStage").innerHTML = `<div class="empty-state"><span class="empty-picture">✧</span><strong>Ready to process</strong><span>Select an algorithm and apply it</span></div>`;
    $("processedCaption").textContent = "Waiting for processing";
    $("pixelResult").textContent = "Process an image to inspect pixel values.";
    $("statsGrid").innerHTML = `<div class="stat-card"><span>Dimensions</span><strong>—</strong><small>width × height</small></div><div class="stat-card"><span>Total pixels</span><strong>—</strong><small>image area</small></div><div class="stat-card"><span>Mean intensity</span><strong>—</strong><small>0–255 scale</small></div><div class="stat-card"><span>Intensity range</span><strong>—</strong><small>minimum to maximum</small></div>`;
    destroyChart();
    $("chartEmpty").classList.remove("d-none");
    updateParams();
  }
  function updateParams() {
    const defs = parameterDefinitions[operation.value] || [];
    params.innerHTML = "";
    defs.forEach((def) => {
      const wrap = document.createElement("div");
      wrap.className = "parameter-row";
      if (def.type === "number") {
        wrap.innerHTML = `<label class="parameter-label" for="${def.name}"><span>${escapeHtml(def.label)}</span></label><input class="form-control form-control-sm" type="number" id="${def.name}" name="${def.name}" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.value}"><p class="parameter-help">${escapeHtml(def.help)}</p>`;
      } else {
        wrap.innerHTML = `<label class="parameter-label" for="${def.name}"><span>${escapeHtml(def.label)}</span><output id="${def.name}Output">${def.value}${def.suffix || ""}</output></label><input class="form-range" type="range" id="${def.name}" name="${def.name}" min="${def.min}" max="${def.max}" step="${def.step}" value="${def.value}"><p class="parameter-help">${escapeHtml(def.help)}</p>`;
        const input = wrap.querySelector("input");
        input.addEventListener("input", () => {
          const out = $(`${def.name}Output`);
          if (out) out.value = `${input.value}${def.suffix || ""}`;
          if (def.name === "canny_low" && Number(input.value) >= Number($("canny_high").value)) {
            $("canny_high").value = Math.min(255, Number(input.value) + 1);
            $("canny_highOutput").value = $("canny_high").value;
          } else if (def.name === "canny_high" && Number(input.value) <= Number($("canny_low").value)) {
            $("canny_low").value = Math.max(0, Number(input.value) - 1);
            $("canny_lowOutput").value = $("canny_low").value;
          }
        });
      }
      params.appendChild(wrap);
    });
    if (!defs.length) {
      const descriptions = {
        grayscale:"Convert the color image to a single-channel intensity image.",
        red:"Keep the red channel and suppress the green and blue channels.",
        green:"Keep the green channel and suppress the red and blue channels.",
        blue:"Keep the blue channel and suppress the red and green channels.",
        negative:"Invert pixel intensities (s = 255 − r for 8-bit images).",
        equalize:"Improve contrast by equalizing the intensity histogram.",
        sobel:"Estimate image gradients in horizontal and vertical directions.",
        prewitt:"Estimate horizontal and vertical edges with Prewitt kernels.",
        laplacian:"Highlight rapid intensity changes using the second derivative.",
        original:"Show the uploaded image without a processing operation."
      };
      params.innerHTML = `<p class="parameter-help">${escapeHtml(descriptions[operation.value] || "This operation does not require extra parameters.")}</p>`;
    }
  }
  function setLoading(isLoading) {
    applyBtn.disabled = isLoading || !selectedFile;
    resetBtn.disabled = isLoading || !selectedFile;
    operation.disabled = isLoading;
    spinner.classList.toggle("d-none", !isLoading);
    applyBtn.querySelector(".btn-label").textContent = isLoading ? "Processing…" : "Apply processing";
  }
  async function processImage(opOverride) {
    if (!selectedFile) {
      showError("Upload an image before processing.");
      return;
    }
    clearError();
    setLoading(true);
    try {
      const form = new FormData();
      form.append("image", selectedFile);
      form.append("operation", opOverride || operation.value);
      (parameterDefinitions[opOverride || operation.value] || []).forEach((def) => {
        const input = $(def.name);
        if (input) form.append(def.name, input.value);
      });
      const response = await fetch("/api/process", {method:"POST", body:form});
      let data;
      try { data = await response.json(); } catch (_) { throw new Error("The server returned an unreadable response. Check the Flask terminal for errors."); }
      if (!response.ok) throw new Error(data.error || `Processing failed (HTTP ${response.status}).`);
      currentResult = data;
      renderResult(data);
    } catch (err) {
      showError(err.message || "Could not process the image. Please try again.");
    } finally {
      setLoading(false);
    }
  }
  function renderResult(data) {
    $("originalStage").innerHTML = `<img src="${data.original}" alt="Original image">`;
    $("processedStage").innerHTML = `<img src="${data.processed}" alt="Processed image">`;
    $("originalCaption").textContent = `${data.meta.filename} · ${data.original_stats.width} × ${data.original_stats.height}`;
    const operationLabel = data.operation === "original" ? "Original image (reset)" : operation.options[operation.selectedIndex].text;
    $("processedCaption").textContent = `${operationLabel} · ${data.stats.width} × ${data.stats.height}`;
    renderStats(data.stats);
    renderHistogram(data.histograms);
    downloadBtn.disabled = false;
    $("inspectBtn").disabled = false;
    currentProcessedDimensions = {width:data.stats.width,height:data.stats.height};
    $("pixelX").max = Math.max(0, data.stats.width - 1);
    $("pixelY").max = Math.max(0, data.stats.height - 1);
    $("pixelX").value = Math.min(Number($("pixelX").value) || 0, data.stats.width - 1);
    $("pixelY").value = Math.min(Number($("pixelY").value) || 0, data.stats.height - 1);
    $("pixelResult").textContent = "Enter coordinates and select Inspect to read the pixel value.";
    const colorMode = data.stats.channels === 1 ? "Grayscale output" : "RGB color output";
    $("channelLegend").innerHTML = data.stats.channels === 1 ? `<span><i class="legend-dot" style="background:#6f42c1"></i>Grayscale</span>` : `<span><i class="legend-dot red"></i>Red</span><span><i class="legend-dot green"></i>Green</span><span><i class="legend-dot blue"></i>Blue</span>`;
    $("channelLegend").setAttribute("aria-label", colorMode);
  }
  function renderStats(s) {
    const mean = s.mean_rgb ? `R ${s.mean_rgb[0]} · G ${s.mean_rgb[1]} · B ${s.mean_rgb[2]}` : "Grayscale";
    $("statsGrid").innerHTML = `
      <div class="stat-card"><span>Dimensions</span><strong>${s.width} × ${s.height}</strong><small>${s.channels === 1 ? "1 channel" : "3 channels (RGB)"}</small></div>
      <div class="stat-card"><span>Total pixels</span><strong>${Number(s.pixels).toLocaleString()}</strong><small>width × height</small></div>
      <div class="stat-card"><span>Mean intensity</span><strong>${s.mean_intensity}</strong><small>Std. deviation: ${s.std_intensity}</small></div>
      <div class="stat-card"><span>Intensity range</span><strong>${s.min_intensity}–${s.max_intensity}</strong><small>Mean RGB: ${mean}</small></div>`;
  }
  function destroyChart() {
    if (histogramChart) {
      histogramChart.destroy();
      histogramChart = null;
    }
  }
  function setupHistogramControls() {
    const ids = ["histZoomIn", "histZoomOut", "histResetZoom", "histPanLeft", "histPanRight"];
    const setEnabled = (enabled) => ids.forEach((id) => { const el = $(id); if (el) el.disabled = !enabled; });
    setEnabled(false);
    $("histZoomIn").addEventListener("click", () => histogramChart?.zoom(1.25));
    $("histZoomOut").addEventListener("click", () => histogramChart?.zoom(0.8));
    $("histResetZoom").addEventListener("click", () => histogramChart?.resetZoom());
    $("histPanLeft").addEventListener("click", () => histogramChart?.pan({x:120,y:0}));
    $("histPanRight").addEventListener("click", () => histogramChart?.pan({x:-120,y:0}));
    return setEnabled;
  }
  const setHistogramControlsEnabled = setupHistogramControls();

  function renderHistogram(series) {
    destroyChart();
    $("chartEmpty").classList.add("d-none");
    if (!window.Chart) {
      $("chartEmpty").textContent = "Chart.js could not load. Check your internet connection.";
      $("chartEmpty").classList.remove("d-none");
      return;
    }
    const labels = Array.from({length:256}, (_, i) => i);
    if (window.ChartZoom) Chart.register(window.ChartZoom);
    histogramChart = new Chart($("histogramChart"), {
      type:"line",
      data:{labels,datasets:series.map((s) => ({label:s.label,data:s.values,borderColor:s.color,backgroundColor:s.color+"22",borderWidth:1.5,pointRadius:0,fill:false,tension:0}))},
      options:{
        responsive:true,maintainAspectRatio:false,animation:false,
        interaction:{mode:"index",intersect:false},
        plugins:{
          legend:{display:series.length>1,position:"bottom",labels:{boxWidth:9,boxHeight:9,usePointStyle:true,font:{family:"DM Sans",size:11}}},
          tooltip:{callbacks:{title:(items)=>`Intensity: ${items[0].label}`,label:(item)=>`${item.dataset.label}: ${Number(item.raw).toLocaleString()} pixels`}},
          zoom:{
            limits:{x:{min:0,max:255,minRange:4}},
            zoom:{wheel:{enabled:true,speed:0.08},pinch:{enabled:true},mode:"x"},
            pan:{enabled:true,mode:"x",modifierKey:"shift"}
          }
        },
        scales:{x:{title:{display:true,text:"Intensity level",font:{size:11}},ticks:{maxTicksLimit:12},grid:{display:false}},y:{title:{display:true,text:"Pixel count",font:{size:11}},beginAtZero:true,ticks:{maxTicksLimit:5},grid:{color:"#edf0f6"}}}
      }
    });
    setHistogramControlsEnabled(true);
  }
  async function inspectPixel() {
    if (!currentResult || !currentProcessedDimensions) return;
    const x = Number($("pixelX").value), y = Number($("pixelY").value);
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 || x >= currentProcessedDimensions.width || y >= currentProcessedDimensions.height) {
      showError(`Coordinates must be integers inside the image: X 0–${currentProcessedDimensions.width-1}, Y 0–${currentProcessedDimensions.height-1}.`);
      return;
    }
    clearError();
    try {
      const img = new Image();
      img.src = currentResult.processed;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      const ctx = canvas.getContext("2d", {willReadFrequently:true});
      ctx.drawImage(img,0,0);
      const pixel = ctx.getImageData(x,y,1,1).data;
      const gray = Math.round(0.299*pixel[0]+0.587*pixel[1]+0.114*pixel[2]);
      $("pixelResult").innerHTML = `<strong>Pixel (${x}, ${y})</strong><br>R: ${pixel[0]} · G: ${pixel[1]} · B: ${pixel[2]} · Grayscale intensity: ${gray}`;
    } catch (_) {
      showError("Could not inspect this pixel. Please apply the operation again.");
    }
  }
  function resetToOriginal() {
    if (!selectedFile) return;
    operation.value = "grayscale";
    updateParams();
    processImage("original");
  }
  function downloadResult() {
    if (!currentResult) return;
    const a = document.createElement("a");
    a.href = currentResult.processed;
    const stem = (selectedFile?.name || "image").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "_");
    a.download = `${stem}_imagelab.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  imageInput.addEventListener("change", () => {
    if (imageInput.files && imageInput.files[0]) setSelectedFile(imageInput.files[0]);
  });
  operation.addEventListener("change", updateParams);
  applyBtn.addEventListener("click", () => processImage());
  resetBtn.addEventListener("click", resetToOriginal);
  downloadBtn.addEventListener("click", downloadResult);
  $("inspectBtn").addEventListener("click", inspectPixel);
  [ $("pixelX"), $("pixelY") ].forEach((input) => input.addEventListener("keydown", (event) => { if (event.key === "Enter") inspectPixel(); }));
  dropZone.addEventListener("dragover", (event) => {event.preventDefault();dropZone.classList.add("dragging");});
  dropZone.addEventListener("dragleave", () => dropZone.classList.remove("dragging"));
  dropZone.addEventListener("drop", (event) => {
    event.preventDefault();dropZone.classList.remove("dragging");
    const file = event.dataTransfer?.files?.[0];
    if (file) setSelectedFile(file);
  });
  updateParams();
})();
