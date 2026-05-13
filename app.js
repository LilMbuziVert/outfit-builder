// ── Clothing database (PNG images per item) ────────────────────────────────
// Add your clothing PNGs to resources/images/<category>/ and list them here.

const db = {
    tops: [
        { name: "None", img: "" },
        { name: "Romy Structured Blazer", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1.png" },
        { name: "White Blazer", img: "resources/images/tops/whiteBlazer_aligned.png" },
        { name: "Romy Structured Blazer (Charcoal)", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1_charcoal_aligned.png" }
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


// ── Colour Picker ─────────────────────────────────────────────────────────
// Per-category colour state: { hue, sat, bri } or null (no tint)
const colorState = {};
for (const cat of Object.keys(db)) colorState[cat] = null;

let activeColorCategory = null;
let pickedHue = 0;
let pickedSat = 1;
let pickedBri = 100;

const colorModal = document.getElementById("color-modal");
const colorWheelCanvas = document.getElementById("color-wheel");
const wheelCursor = document.getElementById("wheel-cursor");
const brightnessSlider = document.getElementById("brightness-slider");
const colorPreviewBox = document.getElementById("color-preview-box");
const btnApplyColor = document.getElementById("btn-apply-color");
const btnResetColor = document.getElementById("btn-reset-color");
const btnCancelColor = document.getElementById("btn-cancel-color");

function hslToRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs((h / 60) % 2 - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; b = 0; }
    else if (h < 120) { r = x; g = c; b = 0; }
    else if (h < 180) { r = 0; g = c; b = x; }
    else if (h < 240) { r = 0; g = x; b = c; }
    else if (h < 300) { r = x; g = 0; b = c; }
    else { r = c; g = 0; b = x; }
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function drawColorWheel() {
    if (!colorWheelCanvas) return;
    const ctx = colorWheelCanvas.getContext("2d");
    if (!ctx) return;
    const size = colorWheelCanvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 1;
    const imageData = ctx.createImageData(size, size);
    const data = imageData.data;

    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const dx = x - cx;
            const dy = y - cy;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= radius) {
                const hue = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
                const sat = dist / radius;
                const [r, g, b] = hslToRgb(hue, sat, 0.5);
                const i = (y * size + x) * 4;
                data[i] = r;
                data[i + 1] = g;
                data[i + 2] = b;
                data[i + 3] = 255;
            }
        }
    }
    ctx.putImageData(imageData, 0, 0);
}

function updateWheelCursor() {
    if (!colorWheelCanvas || !wheelCursor) return;
    const size = colorWheelCanvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 1;
    const rad = pickedHue * Math.PI / 180;
    const x = cx + pickedSat * radius * Math.cos(rad);
    const y = cy + pickedSat * radius * Math.sin(rad);
    wheelCursor.style.left = `${x - 7}px`;
    wheelCursor.style.top = `${y - 7}px`;
    wheelCursor.style.background = `hsl(${pickedHue}, ${pickedSat * 100}%, 50%)`;
}

function buildFilterString(hue, sat, bri) {
    const briMul = (bri / 100).toFixed(2);
    const hueShift = Math.round(((hue - 36) + 360) % 360);
    const satPct = Math.round(sat * 500);
    return `brightness(${briMul}) sepia(1) saturate(${satPct}%) hue-rotate(${hueShift}deg)`;
}

function updateColorPreview() {
    if (!colorPreviewBox) return;
    const l = Math.max(15, Math.min(80, pickedBri * 0.48));
    colorPreviewBox.style.background = `hsl(${pickedHue}, ${pickedSat * 100}%, ${l}%)`;
}

function pickFromWheel(clientX, clientY) {
    if (!colorWheelCanvas) return;
    const rect = colorWheelCanvas.getBoundingClientRect();
    const scale = colorWheelCanvas.width / rect.width;
    const cx = colorWheelCanvas.width / 2;
    const cy = colorWheelCanvas.height / 2;
    const radius = cx - 1;
    const x = (clientX - rect.left) * scale;
    const y = (clientY - rect.top) * scale;
    const dx = x - cx;
    const dy = y - cy;
    pickedHue = ((Math.atan2(dy, dx) * 180 / Math.PI) + 360) % 360;
    pickedSat = Math.min(1, Math.sqrt(dx * dx + dy * dy) / radius);
    updateWheelCursor();
    updateColorPreview();
}

function applyColorFilter(category) {
    const layer = document.getElementById(`layer-${category}`);
    if (!layer) return;
    const cs = colorState[category];
    if (cs) {
        layer.style.filter = buildFilterString(cs.hue, cs.sat, cs.bri);
    } else {
        layer.style.filter = "";
    }
}

function setPaletteActive(category, isActive) {
    document.querySelectorAll(`.palette-btn[data-category="${category}"]`).forEach(btn => {
        btn.classList.toggle("active-color", isActive);
    });
}

function openColorPicker(category) {
    if (!colorModal) return;
    activeColorCategory = category;

    const titleEl = document.querySelector(".color-modal-title");
    if (titleEl) {
        const label = CATEGORY_META[category]?.label ?? category;
        titleEl.textContent = `${label} colour`;
    }

    const cs = colorState[category];
    if (cs) {
        pickedHue = cs.hue;
        pickedSat = cs.sat;
        pickedBri = cs.bri;
    } else {
        pickedHue = 0;
        pickedSat = 1;
        pickedBri = 100;
    }

    if (brightnessSlider) brightnessSlider.value = String(pickedBri);
    updateWheelCursor();
    updateColorPreview();
    colorModal.classList.remove("hidden");
}

const CATEGORY_META = {
    tops: { label: "Tops" },
    bottoms: { label: "Bottoms" },
    shoes: { label: "Shoes" },
    topbottom: { label: "Dresses" }
};

let activeCategory = "tops";

const catalogTitle = document.getElementById("catalog-title");
const catalogSelected = document.getElementById("catalog-selected");
const catalogGrid = document.getElementById("catalog-grid");

let catalogButtons = [];
let lastSelectedIndex = 0;

// Preload/decode images to minimize swap delay.
const imageDecodeCache = new Map();

function decodeImage(url) {
    if (!url) return Promise.resolve();
    if (imageDecodeCache.has(url)) return imageDecodeCache.get(url);

    const img = new Image();
    img.decoding = "async";
    img.src = url;

    const p = (img.decode ? img.decode() : Promise.resolve())
        .catch(() => {
            // Some browsers throw on decode for cross-origin or unsupported formats.
        });

    imageDecodeCache.set(url, p);
    return p;
}

function schedulePreload(urls) {
    const run = () => {
        for (const url of urls) decodeImage(url);
    };

    if (typeof requestIdleCallback === "function") {
        requestIdleCallback(run, { timeout: 1200 });
    } else {
        setTimeout(run, 0);
    }
}

function getSelectedItems() {
    return Object.keys(db)
        .map(category => {
            const item = db[category][state[category]];
            return { category, name: item?.name || "None" };
        })
        .filter(x => x.name && x.name !== "None");
}

function getOutfitSummaryText() {
    const selected = getSelectedItems();
    if (selected.length === 0) return "Outfit Builder design (no items selected yet).";
    return selected.map(x => `${x.category}: ${x.name}`).join("\n");
}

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

    applyColorFilter(category);
}

function updateCatalogSelectedText() {
    if (!catalogSelected) return;
    const selected = db[activeCategory]?.[state[activeCategory]];
    catalogSelected.textContent = selected && selected.name && selected.name !== "None" ? `— ${selected.name}` : "";
}

function updateCatalogSelection(newIndex) {
    const prevBtn = catalogButtons[lastSelectedIndex];
    if (prevBtn) prevBtn.classList.remove("selected");

    const nextBtn = catalogButtons[newIndex];
    if (nextBtn) nextBtn.classList.add("selected");

    lastSelectedIndex = newIndex;
    updateCatalogSelectedText();
}

function selectItem(category, index) {
    state[category] = index;

    // Simple mutual-exclusion so dresses don't stack with separate tops/bottoms.
    if (category === "topbottom" && index !== 0) {
        state.tops = 0;
        state.bottoms = 0;
        render("tops");
        render("bottoms");
    }
    if ((category === "tops" || category === "bottoms") && index !== 0) {
        state.topbottom = 0;
        render("topbottom");
    }

    render(category);

    if (category === activeCategory) {
        updateCatalogSelection(index);
    }
}

function setActiveCategory(category) {
    if (!db[category]) return;
    activeCategory = category;

    document.querySelectorAll(".cat-btn").forEach(btn => {
        const isActive = btn.dataset.category === category;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    updateColorControls();
    renderCatalog();
}

function updateColorControls() {
    const buttons = document.querySelectorAll(".palette-btn");
    if (!buttons.length) return;

    buttons.forEach(btn => {
        const show = btn.dataset.category === activeCategory;
        btn.style.display = show ? "" : "none";
        btn.setAttribute("aria-hidden", show ? "false" : "true");
        btn.tabIndex = show ? 0 : -1;
    });
}

function renderCatalog() {
    if (!catalogGrid) return;
    if (catalogTitle) {
        catalogTitle.textContent = CATEGORY_META[activeCategory]?.label ?? activeCategory;
    }

    updateCatalogSelectedText();

    catalogGrid.innerHTML = "";

    catalogButtons = [];
    lastSelectedIndex = state[activeCategory] ?? 0;

    // Preload this category first for snappy swaps.
    schedulePreload(db[activeCategory].map(x => x.img).filter(Boolean));

    db[activeCategory].forEach((item, index) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `catalog-item${index === lastSelectedIndex ? " selected" : ""}`;
        btn.setAttribute("aria-label", item.name);

        if (item.img) {
            const img = document.createElement("img");
            img.className = "catalog-thumb";
            img.src = item.img;
            img.alt = "";
            btn.appendChild(img);
        } else {
            const none = document.createElement("div");
            none.className = "catalog-thumb none";
            none.textContent = "None";
            btn.appendChild(none);
        }

        btn.addEventListener("click", () => selectItem(activeCategory, index));
        catalogGrid.appendChild(btn);

        catalogButtons[index] = btn;
    });
}

// Initial render
for (const cat of Object.keys(db)) {
    render(cat);
}

// ── Category bar ──────────────────────────────────────────────────────────
document.querySelectorAll(".cat-btn").forEach(btn => {
    btn.addEventListener("click", () => setActiveCategory(btn.dataset.category));
});

renderCatalog();

// Preload remaining images in the background.
schedulePreload(
    Object.values(db)
        .flatMap(items => items.map(x => x.img))
        .filter(Boolean)
);

// ── Colour picker wiring ──────────────────────────────────────────────────
if (colorWheelCanvas) {
    let wheelDragging = false;

    colorWheelCanvas.addEventListener("mousedown", (e) => {
        wheelDragging = true;
        pickFromWheel(e.clientX, e.clientY);
    });

    window.addEventListener("mousemove", (e) => {
        if (wheelDragging) pickFromWheel(e.clientX, e.clientY);
    });

    window.addEventListener("mouseup", () => {
        wheelDragging = false;
    });

    colorWheelCanvas.addEventListener("touchstart", (e) => {
        e.preventDefault();
        pickFromWheel(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });

    colorWheelCanvas.addEventListener("touchmove", (e) => {
        e.preventDefault();
        pickFromWheel(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
}

if (brightnessSlider) {
    brightnessSlider.addEventListener("input", () => {
        pickedBri = parseInt(brightnessSlider.value, 10);
        updateColorPreview();
    });
}

if (btnApplyColor) {
    btnApplyColor.addEventListener("click", () => {
        if (!activeColorCategory) return;
        colorState[activeColorCategory] = { hue: pickedHue, sat: pickedSat, bri: pickedBri };
        applyColorFilter(activeColorCategory);
        setPaletteActive(activeColorCategory, true);
        if (colorModal) colorModal.classList.add("hidden");
    });
}

if (btnResetColor) {
    btnResetColor.addEventListener("click", () => {
        if (!activeColorCategory) return;
        colorState[activeColorCategory] = null;
        applyColorFilter(activeColorCategory);
        setPaletteActive(activeColorCategory, false);
        if (colorModal) colorModal.classList.add("hidden");
    });
}

if (btnCancelColor) {
    btnCancelColor.addEventListener("click", () => {
        if (colorModal) colorModal.classList.add("hidden");
    });
}

if (colorModal) {
    colorModal.addEventListener("click", (e) => {
        if (e.target === colorModal) colorModal.classList.add("hidden");
    });
}

document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && colorModal && !colorModal.classList.contains("hidden")) {
        colorModal.classList.add("hidden");
    }
});

document.querySelectorAll(".palette-btn").forEach(btn => {
    btn.addEventListener("click", () => openColorPicker(btn.dataset.category));
});

drawColorWheel();
updateColorControls();

// ── Actions ───────────────────────────────────────────────────────────────
const sendToStylistBtn = document.getElementById("send-to-stylist");
const shareMenu = document.getElementById("share-menu");
const shareTrigger = document.getElementById("share-trigger");
const shareImage = document.getElementById("share-image");
const shareFacebook = document.getElementById("share-facebook");
const shareTwitter = document.getElementById("share-twitter");
const shareEmail = document.getElementById("share-email");
const shareCopy = document.getElementById("share-copy");

if (sendToStylistBtn) {
    sendToStylistBtn.addEventListener("click", async () => {
        const subject = "Outfit Builder design";
        const bodyLines = [
            "Hi!",
            "",
            "Here is my outfit design:",
            getOutfitSummaryText(),
            "",
            `Link: ${location.href}`
        ];
        const bodyText = bodyLines.join("\n");

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(bodyText);
            }
        } catch {
            // Clipboard may be blocked; still try mailto
        }

        const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
        window.location.href = mailto;
    });
}

function getOutfitSummaryOneLine(maxLen = 120) {
    const selected = getSelectedItems();
    if (selected.length === 0) return "Outfit Builder design";
    const s = selected.map(x => `${x.category}: ${x.name}`).join(", ");
    return s.length > maxLen ? `${s.slice(0, maxLen - 1)}…` : s;
}

function updateShareLinks() {
    const url = location.href;
    const oneLine = getOutfitSummaryOneLine();
    const subject = "Outfit Builder design";
    const body = [
        "Here is my outfit design:",
        "",
        getOutfitSummaryText(),
        "",
        url
    ].join("\n");

    if (shareFacebook) {
        shareFacebook.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    }
    if (shareTwitter) {
        shareTwitter.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(oneLine)}&url=${encodeURIComponent(url)}`;
    }
    if (shareEmail) {
        shareEmail.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
}

async function copyShareLink() {
    const url = location.href;
    try {
        if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(url);
            return;
        }
    } catch {
        // fall through
    }

    const ta = document.createElement("textarea");
    ta.value = url;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    try {
        document.execCommand("copy");
    } catch {
        // Ignore
    } finally {
        document.body.removeChild(ta);
    }
}

async function captureOutfitPngBlob() {
    const container = document.querySelector(".mannequin-container");
    if (!container) return null;

    const containerRect = container.getBoundingClientRect();
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(containerRect.width * dpr);
    canvas.height = Math.round(containerRect.height * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.scale(dpr, dpr);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, containerRect.width, containerRect.height);

    const candidates = [
        container.querySelector(".mannequin-base"),
        container.querySelector("#layer-bottoms"),
        container.querySelector("#layer-tops"),
        container.querySelector("#layer-topbottom"),
        container.querySelector("#layer-shoes")
    ].filter(Boolean);

    const drawList = candidates
        .map(el => ({
            el,
            z: parseInt(getComputedStyle(el).zIndex || "0", 10) || 0
        }))
        .sort((a, b) => a.z - b.z)
        .map(x => x.el);

    for (const el of drawList) {
        if (!(el instanceof HTMLImageElement)) continue;
        if (el.style.display === "none") continue;
        if (!el.src) continue;

        try {
            if (el.decode) await el.decode();
        } catch {
            // Ignore
        }

        const r = el.getBoundingClientRect();
        const x = r.left - containerRect.left;
        const y = r.top - containerRect.top;
        ctx.drawImage(el, x, y, r.width, r.height);
    }

    return await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
}

function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareOutfitImage() {
    const blob = await captureOutfitPngBlob();
    if (!blob) return;

    const file = new File([blob], "outfit.png", { type: "image/png" });
    const shareData = {
        title: "Outfit Builder design",
        text: getOutfitSummaryOneLine(),
        files: [file]
    };

    try {
        if (navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) {
            await navigator.share(shareData);
            return;
        }
    } catch {
        // fall back to download
    }

    downloadBlob(blob, "outfit.png");
}

let closeShareMenu = () => {};

if (shareMenu) {
    const setOpen = (isOpen) => {
        shareMenu.classList.toggle("open", isOpen);
        if (shareTrigger) shareTrigger.setAttribute("aria-expanded", isOpen ? "true" : "false");
        if (isOpen) updateShareLinks();
    };

    closeShareMenu = () => setOpen(false);

    if (shareTrigger) {
        shareTrigger.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
            setOpen(!shareMenu.classList.contains("open"));
        });
    }

    document.addEventListener("click", (e) => {
        if (!shareMenu.contains(e.target)) setOpen(false);
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") setOpen(false);
    });
}

if (shareCopy) {
    shareCopy.addEventListener("click", async () => {
        const labelEl = shareCopy.querySelector("span");
        const prevLabel = labelEl ? labelEl.textContent : "";

        await copyShareLink();

        try {
            shareCopy.disabled = true;
            if (labelEl) labelEl.textContent = "Copied";
            setTimeout(() => {
                shareCopy.disabled = false;
                if (labelEl) labelEl.textContent = prevLabel || "Copy link";
            }, 900);
        } catch {
            // Ignore
        }

        closeShareMenu();
    });
}

if (shareImage) {
    shareImage.addEventListener("click", async () => {
        await shareOutfitImage();
        closeShareMenu();
    });
}
