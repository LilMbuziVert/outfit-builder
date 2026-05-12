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
    });
});
