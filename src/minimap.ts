import { getGridDims } from './engine';
import { BEAM_HEX } from './pieces';
import { TILE_PX } from './spritePrimitives';
import type { CameraState, Grid, TraceResult } from './types';

export interface MiniMapBox {
  x: number;
  y: number;
  w: number;
  h: number;
  innerX: number;
  innerY: number;
  innerW: number;
  innerH: number;
  cellPx: number;
  cols: number;
  rows: number;
}

const PAD = 6;
const MARGIN = 12;

export function getMiniMapBox(viewW: number, viewH: number, grid: Grid): MiniMapBox | null {
    if (viewW < 300 || viewH < 220) return null;
    const { width: cols, height: rows } = getGridDims(grid);
    const maxInner = viewW < 640 ? 84 : 112;
    const cellPx = Math.min(maxInner / cols, maxInner / rows);
    const innerW = Math.max(24, Math.round(cols * cellPx));
    const innerH = Math.max(24, Math.round(rows * cellPx));
    const w = innerW + PAD * 2;
    const h = innerH + PAD * 2;
    const x = viewW - w - MARGIN;
    const y = MARGIN;
    return { x, y, w, h, innerX: x + PAD, innerY: y + PAD, innerW, innerH, cellPx, cols, rows };
}

export function miniMapPointToWorld(
    localX: number,
    localY: number,
    viewW: number,
    viewH: number,
    grid: Grid
): { cx: number; cy: number } | null {
    const box = getMiniMapBox(viewW, viewH, grid);
    if (!box) return null;
    if (localX < box.x || localX > box.x + box.w || localY < box.y || localY > box.y + box.h) {
        return null;
    }
    const relX = Math.max(0, Math.min(1, (localX - box.innerX) / box.innerW));
    const relY = Math.max(0, Math.min(1, (localY - box.innerY) / box.innerH));
    return {
        cx: relX * box.cols * TILE_PX,
        cy: relY * box.rows * TILE_PX,
    };
}

export function drawMiniMap(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    grid: Grid,
    trace: TraceResult,
    camera: CameraState,
    ox: number,
    oy: number,
    tilePx: number
): void {
    const box = getMiniMapBox(viewW, viewH, grid);
    if (!box) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = '#171c24';
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.strokeStyle = '#435066';
    ctx.lineWidth = 1;
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);

    const sx = box.innerW / box.cols;
    const sy = box.innerH / box.rows;
    const cellW = Math.max(1, Math.ceil(sx));
    const cellH = Math.max(1, Math.ceil(sy));

    for (let r = 0; r < box.rows; r++) {
        const py = box.innerY + Math.floor(r * sy);
        for (let c = 0; c < box.cols;  c++) {
            const cell = grid[r][c];
            if (cell?.type === 'void') continue;
            const px = box.innerX + Math.floor(c * sx);
            if (!cell) {
                ctx.fillStyle = '#1f2636';
            } else if (cell.type === 'wall') {
                ctx.fillStyle = '#3c4760';
            } else if (cell.type === 'emitter') {
                ctx.fillStyle = BEAM_HEX[cell.color];
            } else if (cell.type === 'receiver') {
                const hit = trace.receiverHits[`${r},${c}`];
                ctx.fillStyle = hit?.satisfied ? '#34d399' : '#f59e0b';
            } else if (cell.type === 'portal') {
                ctx.fillStyle = '#38bdf8';
            } else {
                ctx.fillStyle = '#52607a';
            }
            ctx.fillRect(px, py, cellW, cellH);
        }
    }

    ctx.lineWidth = Math.max(1, Math.min(2, sx * 0.45));
    for (const seg of trace.segments) {
        ctx.strokeStyle = BEAM_HEX[seg.color];
        ctx.beginPath();
        ctx.moveTo(box.innerX + seg.x1 * sx, box.innerY + seg.y1 * sy);
        ctx.lineTo(box.innerX + seg.x2 * sx, box.innerY + seg.y2 * sy);
        ctx.stroke();
    }

    const visMinC = Math.max(0, -ox / tilePx);
    const visMaxC = Math.min(box.cols, (viewW - ox) / tilePx);
    const visMinR = Math.max(0, -oy / tilePx);
    const visMaxR = Math.min(box.rows, (viewH - oy) / tilePx);

    if (visMaxC > visMinC && visMaxR > visMinR) {
        const vx = Math.round(box.innerX + visMinC * sx);
        const vy = Math.round(box.innerY + visMinR * sy);
        const vw = Math.max(4, Math.round((visMaxC - visMinC) * sx));
        const vh = Math.max(4, Math.round((visMaxR - visMinR) * sy));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.fillRect(vx, vy, vw, vh);
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 1;
        ctx.strokeRect(vx + 0.5, vy + 0.5, Math.max(1, vw - 1), Math.max(1, vh - 1));
    }
    
    void camera;
    ctx.restore();
}
