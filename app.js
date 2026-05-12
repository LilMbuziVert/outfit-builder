// ── Clothing database (PNG images per item) ────────────────────────────────
// Add your clothing PNGs to resources/images/<category>/ and list them here.

const db = {
    tops: [
        { name: "None", img: "" },
        { name: "Romy Structured Blazer", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1.png" },
        { name: "White Blazer", img: "resources/images/tops/whiteBlazer.png``" },
        { name: "Romy Structured Blazer (Navy)", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1_navy.png" },
        { name: "Romy Structured Blazer (Olive)", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1_olive.png" },
        { name: "Romy Structured Blazer (Burgundy)", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1_burgundy.png" },
        { name: "Romy Structured Blazer (Charcoal)", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1_charcoal.png" },
        { name: "Romy Structured Blazer (Cream)", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1_cream.png" }
    ],
    bottoms: [
        { name: "None", img: "" },
        { name: "Brown Pants", img: "resources/images/bottoms/BrownPants.png" }
    ],
    shoes: [
        { name: "None", img: "" }
    ],
    topbottom: [
        { name: "None", img: "" }
    ]
};

// ── State ───────────────────────────────────────────────────────────────────
const state = {};
for (const cat of Object.keys(db)) {
    state[cat] = 0;
}

const label = document.getElementById("item-label");

function render(category) {
    const layer = document.getElementById(`layer-${category}`);
    const item = db[category][state[category]];
    if (item.img) {
        layer.src = item.img;
        layer.style.display = "";
    } else {
        layer.src = "";
        layer.style.display = "none";
    }
    label.textContent = item.name === "None" ? "" : `${category}: ${item.name}`;
}

// Initial render
for (const cat of Object.keys(db)) {
    render(cat);
}

// ── Arrow clicks ────────────────────────────────────────────────────────────
document.querySelectorAll(".arrow").forEach(btn => {
    btn.addEventListener("click", () => {
        const cat = btn.dataset.category;
        const dir = parseInt(btn.dataset.dir, 10);
        const len = db[cat].length;
        state[cat] = (state[cat] + dir + len) % len;
        render(cat);
        // Re-apply colour filter after item changes
        applyColorFilter(cat);
    });
});

// ── Colour Picker ───────────────────────────────────────────────────────────

// Per-category colour state: { hue, sat, bri } or null (no tint)
const colorState = {};
for (const cat of Object.keys(db)) colorState[cat] = null;

let activeColorCategory = null;
let pickedHue = 0;
let pickedSat = 1;
let pickedBri = 100; // maps to brightness(bri/100)

const colorModal      = document.getElementById("color-modal");
const colorWheelCanvas = document.getElementById("color-wheel");
const wheelCursor     = document.getElementById("wheel-cursor");
const brightnessSlider = document.getElementById("brightness-slider");
const colorPreviewBox = document.getElementById("color-preview-box");

// ── HSL → RGB helper ────────────────────────────────────────────────────────
function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60)       { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else              { r = c; g = 0; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

// ── Draw colour wheel onto canvas ───────────────────────────────────────────
function drawColorWheel() {
    const ctx = colorWheelCanvas.getContext("2d");
    const size = colorWheelCanvas.width;
    const cx = size / 2, cy = size / 2;
    const radius = size / 2 - 1;
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = x - cx, dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= radius) {
                const hue = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
                const sat = dist / radius;
                const [r, g, b] = hslToRgb(hue, sat, 0.5);
                const i = (y * size + x) * 4;
                data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
            }
        }
    }
    ctx.putImageData(imageData, 0, 0);
}

// ── Sync cursor dot position with current hue/sat ───────────────────────────
function updateWheelCursor() {
    const size = colorWheelCanvas.width;
    const cx = size / 2, cy = size / 2;
    const radius = size / 2 - 1;
    const rad = pickedHue * Math.PI / 180;
    const x = cx + pickedSat * radius * Math.cos(rad);
    const y = cy + pickedSat * radius * Math.sin(rad);
    wheelCursor.style.left = `${x - 7}px`;
    wheelCursor.style.top  = `${y - 7}px`;
    wheelCursor.style.background = `hsl(${pickedHue}, ${pickedSat * 100}%, 50%)`;
}

// ── Build CSS filter string from current picks ───────────────────────────────
// Technique: sepia(1) converts neutral/white pixels to ~hue 36°,
// then hue-rotate shifts to the target hue, saturate controls vividness.
function getFilterString() {
    const bri      = (pickedBri / 100).toFixed(2);
    const hueShift = Math.round(((pickedHue - 36) + 360) % 360);
    const satPct   = Math.round(pickedSat * 500);
    return `brightness(${bri}) sepia(1) saturate(${satPct}%) hue-rotate(${hueShift}deg)`;
}

// ── Update the preview swatch ────────────────────────────────────────────────
function updateColorPreview() {
    const l = Math.max(15, Math.min(80, pickedBri * 0.48));
    colorPreviewBox.style.background = `hsl(${pickedHue}, ${pickedSat * 100}%, ${l}%)`;
}

// ── Pick hue + sat from a mouse/touch position on the wheel ─────────────────
function pickFromWheel(clientX, clientY) {
    const rect = colorWheelCanvas.getBoundingClientRect();
    const scale = colorWheelCanvas.width / rect.width;
    const cx = colorWheelCanvas.width / 2, cy = colorWheelCanvas.height / 2;
    const radius = cx - 1;
    const x = (clientX - rect.left) * scale;
    const y = (clientY - rect.top)  * scale;
    const dx = x - cx, dy = y - cy;
    pickedHue = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
    pickedSat = Math.min(1, Math.sqrt(dx * dx + dy * dy) / radius);
    updateWheelCursor();
    updateColorPreview();
}

// ── Mouse drag on wheel ──────────────────────────────────────────────────────
let wheelDragging = false;
colorWheelCanvas.addEventListener("mousedown", e => { wheelDragging = true; pickFromWheel(e.clientX, e.clientY); });
window.addEventListener("mousemove", e => { if (wheelDragging) pickFromWheel(e.clientX, e.clientY); });
window.addEventListener("mouseup", () => { wheelDragging = false; });

// ── Touch drag on wheel ──────────────────────────────────────────────────────
colorWheelCanvas.addEventListener("touchstart", e => { e.preventDefault(); pickFromWheel(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });
colorWheelCanvas.addEventListener("touchmove",  e => { e.preventDefault(); pickFromWheel(e.touches[0].clientX, e.touches[0].clientY); }, { passive: false });

// ── Brightness slider ────────────────────────────────────────────────────────
brightnessSlider.addEventListener("input", () => {
    pickedBri = parseInt(brightnessSlider.value, 10);
    updateColorPreview();
});

// ── Apply / Reset / Cancel ───────────────────────────────────────────────────
document.getElementById("btn-apply-color").addEventListener("click", () => {
    colorState[activeColorCategory] = { hue: pickedHue, sat: pickedSat, bri: pickedBri };
    applyColorFilter(activeColorCategory);
    // Mark palette button as active
    document.querySelectorAll(`.palette-btn[data-category="${activeColorCategory}"]`)
        .forEach(b => b.classList.add("active-color"));
    colorModal.classList.add("hidden");
});

document.getElementById("btn-reset-color").addEventListener("click", () => {
    colorState[activeColorCategory] = null;
    document.getElementById(`layer-${activeColorCategory}`).style.filter = "";
    document.querySelectorAll(`.palette-btn[data-category="${activeColorCategory}"]`)
        .forEach(b => b.classList.remove("active-color"));
    colorModal.classList.add("hidden");
});

document.getElementById("btn-cancel-color").addEventListener("click", () => {
    colorModal.classList.add("hidden");
});

// Close on backdrop click
colorModal.addEventListener("click", e => { if (e.target === colorModal) colorModal.classList.add("hidden"); });

// Close on Escape key
document.addEventListener("keydown", e => { if (e.key === "Escape") colorModal.classList.add("hidden"); });

// ── Apply stored colour filter to a layer ───────────────────────────────────
function applyColorFilter(category) {
    const layer = document.getElementById(`layer-${category}`);
    if (!layer) return;
    const cs = colorState[category];
    if (cs) {
        pickedHue = cs.hue; pickedSat = cs.sat; pickedBri = cs.bri;
        layer.style.filter = getFilterString();
    } else {
        layer.style.filter = "";
    }
}

// ── Open colour picker for a category ───────────────────────────────────────
function openColorPicker(category) {
    activeColorCategory = category;
    const title = category.charAt(0).toUpperCase() + category.slice(1);
    document.querySelector(".color-modal-title").textContent = `🎨 ${title} Colour`;

    const cs = colorState[category];
    if (cs) {
        pickedHue = cs.hue; pickedSat = cs.sat; pickedBri = cs.bri;
    } else {
        pickedHue = 0; pickedSat = 1; pickedBri = 100;
    }
    brightnessSlider.value = pickedBri;
    updateWheelCursor();
    updateColorPreview();
    colorModal.classList.remove("hidden");
}

// ── Palette button clicks ────────────────────────────────────────────────────
document.querySelectorAll(".palette-btn").forEach(btn => {
    btn.addEventListener("click", () => openColorPicker(btn.dataset.category));
});

// ── Initialise ───────────────────────────────────────────────────────────────
drawColorWheel();
