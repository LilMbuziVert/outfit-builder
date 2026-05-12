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
const catalogGrid = document.getElementById("catalog-grid");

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
    label.textContent = item.name === "None" ? "" : `${category}: ${item.name}`;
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
    renderCatalog();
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

    catalogGrid.innerHTML = "";

    db[activeCategory].forEach((item, index) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = `catalog-item${index === state[activeCategory] ? " selected" : ""}`;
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

// ── Actions ───────────────────────────────────────────────────────────────
const sendToStylistBtn = document.getElementById("send-to-stylist");
const shareOutfitBtn = document.getElementById("share-outfit");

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

        setStatus("Opening email draft… (details copied to clipboard)");
        const mailto = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join("\n"))}`;
        window.location.href = mailto;
    });
}

if (shareOutfitBtn) {
    shareOutfitBtn.addEventListener("click", async () => {
        const text = getOutfitSummaryText();
        const shareData = {
            title: "Outfit Builder design",
            text,
            url: location.href
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
                setStatus("Shared!");
                return;
            }
        } catch {
            // fall through to clipboard
        }

        try {
            const clipboardText = `${text}\n\n${location.href}`;
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(clipboardText);
                setStatus("Share text copied to clipboard.");
            } else {
                setStatus("Sharing not supported in this browser.");
            }
        } catch {
            setStatus("Sharing not supported in this browser.");
        }
    });
}
