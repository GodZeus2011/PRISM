import "./index.css"
import { getCellSprite } from "./sprites";
import { PieceType, Dir, BeamColor } from "./types";

const root = document.getElementById("root")!;
root.innerHTML = "";
root.style.background = "#0b0f19";
root.style.color = "#e2e8f0";
root.style.padding = "24px";
root.style.fontFamily = "monospace";

const title = document.createElement("h2");
title.textContent = "PRISM";
title.style.marginBottom = "16px";
root.appendChild(title);

const grid = document.createElement("div");
grid.style.display = "gird";
grid.style.gridTemplateColumns = "repeat(auto-fill, minmax(116px, 1fr))";
grid.style.gap = "12px";
root.appendChild(grid);

const pieces: { type: PieceType; dir?: Dir; color?: BeamColor; label: string} [] = [
    {type: "emitter", dir: 1, color: "R", label: "emitter(R)"},
]

