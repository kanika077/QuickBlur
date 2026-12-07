const imageInput = document.getElementById("imageInput");
const dropZone = document.getElementById("dropZone");
const placeholder = document.getElementById("placeholder");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const modeSelect = document.getElementById("modeSelect");
const undoBtn = document.getElementById("undoBtn");
const resetBtn = document.getElementById("resetBtn");
const downloadBtn = document.getElementById("downloadBtn");

let originalImg = null;
let redactions = [];
let isDrawing = false;
let startX = 0;
let startY = 0;

function loadImage(file) {
  if (!file || !file.type.startsWith("image/")) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      originalImg = img;
      redactions = [];
      canvas.width = img.width;
      canvas.height = img.height;
      canvas.style.display = "block";
      placeholder.style.display = "none";
      renderCanvas();
      updateButtons();
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function renderCanvas(previewBox = null) {
  if (!originalImg) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(originalImg, 0, 0);

  const allBoxes = previewBox ? [...redactions, previewBox] : redactions;

  allBoxes.forEach(({ x, y, w, h, mode }) => {
    const rx = w < 0 ? x + w : x;
    const ry = h < 0 ? y + h : y;
    const rw = Math.abs(w);
    const rh = Math.abs(h);

    if (rw < 2 || rh < 2) return;

    if (mode === "blackout") {
      ctx.fillStyle = "#000000";
      ctx.fillRect(rx, ry, rw, rh);
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.rect(rx, ry, rw, rh);
      ctx.clip();
      ctx.filter = "blur(12px)";
      ctx.drawImage(originalImg, 0, 0);
      ctx.restore();
    }
  });
}

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

canvas.addEventListener("mousedown", (e) => {
  if (!originalImg) return;
  const pos = getCanvasCoords(e);
  startX = pos.x;
  startY = pos.y;
  isDrawing = true;
});

canvas.addEventListener("mousemove", (e) => {
  if (!isDrawing) return;
  const pos = getCanvasCoords(e);
  renderCanvas({
    x: startX,
    y: startY,
    w: pos.x - startX,
    h: pos.y - startY,
    mode: modeSelect.value,
  });
});

canvas.addEventListener("mouseup", (e) => {
  if (!isDrawing) return;
  isDrawing = false;
  const pos = getCanvasCoords(e);
  const w = pos.x - startX;
  const h = pos.y - startY;

  if (Math.abs(w) > 4 && Math.abs(h) > 4) {
    redactions.push({ x: startX, y: startY, w, h, mode: modeSelect.value });
    updateButtons();
  }
  renderCanvas();
});

function updateButtons() {
  undoBtn.disabled = redactions.length === 0;
  resetBtn.disabled = redactions.length === 0;
  downloadBtn.disabled = !originalImg;
}

undoBtn.addEventListener("click", () => {
  redactions.pop();
  renderCanvas();
  updateButtons();
});

resetBtn.addEventListener("click", () => {
  redactions = [];
  renderCanvas();
  updateButtons();
});

downloadBtn.addEventListener("click", () => {
  const link = document.createElement("a");
  link.download = "quickblur-safe.png";
  link.href = canvas.toDataURL("image/png");
  link.click();
});

imageInput.addEventListener("change", (e) => loadImage(e.target.files[0]));

dropZone.addEventListener("dragover", (e) => e.preventDefault());
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  loadImage(e.dataTransfer.files[0]);
});

document.addEventListener("paste", (e) => {
  const items = e.clipboardData?.items;
  if (!items) return;

  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const file = item.getAsFile();
      if (file) {
        loadImage(file);
        break;
      }
    }
  }
});
