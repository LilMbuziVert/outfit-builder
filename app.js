// ── Clothing database (PNG images per item) ────────────────────────────────
// Add your clothing PNGs to resources/images/<category>/ and list them here.

const db = {
    tops: [
        { name: "None", img: "" },
        { name: "Romy Structured Blazer", img: "resources/images/tops/GHOST-RomyStructuredBlazerWithHardware-Herringbone1.png" },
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

function setStatus(msg) {
    if (!label) return;
    label.textContent = msg;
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

    // Clear any transient status message once the user changes the outfit.
    setStatus("");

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

    renderCatalog();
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

    // White background so the PNG looks good when shared.
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, containerRect.width, containerRect.height);

    const candidates = [
        container.querySelector(".mannequin-base"),
        container.querySelector("#layer-bottoms"),
        container.querySelector("#layer-tops"),
        container.querySelector("#layer-topbottom"),
        container.querySelector("#layer-shoes")
    ].filter(Boolean);

    // Sort by computed z-index to match on-screen stacking.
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
            // Ignore decode errors, try drawing anyway.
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
