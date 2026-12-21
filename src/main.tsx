import "./index.css"
import { getCellSprite, buildSpriteSheet } from "./sprites";
import { PieceType, Dir, BeamColor, Cell } from "./types";
import { renderBoard } from "./renderer";
import { drawMiniMap } from "./minimap";
import { renderHomeHero } from "./homeHero";

document.documentElement.style.overflow = "auto";
document.body.style.overflow = "auto";

const root = document.getElementById("root")!;
root.innerHTML = "";
root.style.background = "#0b0f19";
root.style.color = "#e2e8f0";
root.style.padding = "24px";
root.style.fontFamily = "monospace";
root.style.maxWidth = "960px";
root.style.margin = "0 auto";

const title = document.createElement("h2");
title.textContent = "PRISM";
title.style.marginBottom = "20px";
root.appendChild(title);

const spriteHeading = document.createElement("h3");
spriteHeading.textContent = "1. Sprite Sheet (24×24 @ 4×)";
spriteHeading.style.margin = "16px 0 10px";
root.appendChild(spriteHeading);

const grid = document.createElement("div");
grid.style.display = "grid";
grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(116px, 1fr))";
grid.style.gap = "12px";
root.appendChild(grid);

const sheet = buildSpriteSheet();

const pieces: { type: PieceType; dir?: Dir; color?: BeamColor; label: string} [] = [
    { type: "emitter", dir: 1, color: "R", label: "emitter (R)" },
    { type: "emitter", dir: 1, color: "W", label: "emitter (W)" },
    { type: "receiver", dir: 3, color: "G", label: "receiver (G)" },
    { type: "mirror", dir: 0, label: "mirror /" },
    { type: "mirror", dir: 1, label: "mirror \\" },
    { type: "splitter", dir: 1, label: "splitter" },
    { type: "prism", dir: 1, label: "prism" },
    { type: "gate_and", dir: 1, label: "gate AND" },
    { type: "gate_or", dir: 1, label: "gate OR" },
    { type: "gate_not", dir: 1, label: "gate NOT" },
    { type: "gate_xor", dir: 1, label: "gate XOR" },
    { type: "portal", dir: 1, color: "C", label: "portal (C)" },
];

for (const item of pieces) {
    const card = document.createElement("div");
    card.style.background = "#131a2a";
    card.style.border = "1px solid #26314a";
    card.style.padding = "10px";
    card.style.textAlign = "center";

    const canvas = document.createElement("canvas");
    canvas.width = 96;  
    canvas.height = 96;
    canvas.style.imageRendering = "pixelated";
    const ctx = canvas.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;

    const cell = {
        type: item.type,
        dir: item.dir ?? 1,
        color: item.color ?? "W",
        locked: false,
    } as Cell;

    try {
        const sprite = getCellSprite(sheet, cell, false, true, item.color ?? "W", 0);
        if (sprite) ctx.drawImage(sprite, 0, 0, 96, 96);
    } catch (err) {
        ctx.fillStyle = "#ef4444";
        ctx.fillText("ERR", 36, 52);
        console.error(item.label, err);
    }

    const label = document.createElement("div");
    label.textContent = item.label;
    label.style.fontSize = "11px";
    label.style.marginTop = "6px";

    card.appendChild(canvas);
    card.appendChild(label);
    grid.appendChild(card);
}

const heroHeading = document.createElement("h3");
heroHeading.textContent = "2. Home Hero Canvas";
heroHeading.style.margin = "28px 0 10px";
root.appendChild(heroHeading)

const heroCanvas = document.createElement("canvas");
heroCanvas.width = 1000;
heroCanvas.height = 1000;
heroCanvas.style.width = "100%";
heroCanvas.style.maxWidth = "640px";
heroCanvas.style.border = "1px solid #26314a";
heroCanvas.style.background = "#090d16";
heroCanvas.style.imageRendering = "pixelated";
root.appendChild(heroCanvas);

const heroCtx = heroCanvas.getContext("2d")!;
const startTime = performance.now();

function animateHero(now: number) {
  const elapsed = Math.max(0, now - startTime);
  renderHomeHero(heroCtx, heroCanvas.width, heroCanvas.height, elapsed, 1, true);
  requestAnimationFrame(animateHero);
}

requestAnimationFrame(animateHero);

void renderBoard;
void drawMiniMap;