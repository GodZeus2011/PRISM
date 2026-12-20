import { BEAM_HEX } from "./pieces";
import { BEAM_CORE_HEX, TILE_PX } from "./spritePrimitives";
import { TraceResult } from "./types";

function fillPx(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    color: string
): void {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function drawPixelBeams(
    ctx: CanvasRenderingContext2D,
    trace: TraceResult,
    timeMs: number,
    ox: number,
    oy: number,
    tilePx: number,
    viewW: number,
    viewH: number
): void {
    const scale = tilePx / TILE_PX;
    const pulseStep = Math.floor(timeMs / 45) % 12;
    const sheath = Math.max(2, Math.round(4 * scale));
    const halfSheath = Math.floor(sheath / 2);
    const coreW = Math.max(1, Math.round(2 * scale));
    const halfCore = Math.floor(coreW / 2);
    const pulseSize = Math.max(1, Math.round(2 * scale));

    for (const seg of trace.segments) {
        const x1 = Math.round(ox + seg.x1 * tilePx);
        const y1 = Math.round(oy + seg.y1 * tilePx);
        const x2 = Math.round(ox + seg.x2 * tilePx);
        const y2 = Math.round(oy + seg.y2 * tilePx);

        const minX = Math.min(x1, x2);
        const maxX = Math.max(x1, x2);
        const minY = Math.min(y1, y2);
        const maxY = Math.max(y1, y2);
        if (maxX < -sheath || minX > viewW + sheath || maxY < -sheath || minY > viewH + sheath) {
            continue;
        }

        const hex = BEAM_HEX[seg.color];
        const core = BEAM_CORE_HEX[seg.color];
        const horiz = y1 === y2;

        if (horiz) {
            const len = maxX - minX;
            fillPx(ctx, minX, y1 - halfSheath, len, sheath, hex);
            fillPx(ctx, minX, y1 - halfCore, len, coreW, core);
            const dirSign = seg.dir === 1 ? 1 : -1;
            const stepPx = Math.max(6, Math.round(12 * scale));
            const offsetPx = Math.round(pulseStep * scale);  
            for (let d = offsetPx; d < len; d += stepPx) {
                const pxX = dirSign > 0 ? minX + d : maxX - pulseSize - d;
                fillPx(ctx, pxX, y1 - halfCore, pulseSize, pulseSize, '#ffffff');
            }
        } else {
            const len = maxY - minY;
            fillPx(ctx, x1 - halfSheath, minY, sheath, len, hex);
            fillPx(ctx, x1 - halfCore, minY, coreW, len, core);
            const dirSign = seg.dir === 2 ? 1 : -1;
            const stepPx = Math.max(6, Math.round(12 * scale));
            const offsetPx = Math.round(pulseStep * scale);
            for (let d = offsetPx; d < len; d += stepPx) {
                const pxY = dirSign > 0 ? minY + d : maxY - pulseSize - d;
                fillPx(ctx, x1 - halfCore, pxY, pulseSize, pulseSize, '#ffffff');
            }
        }
    }
}

export function drawPixelSparks(
    ctx: CanvasRenderingContext2D,
    trace: TraceResult,
    timeMs: number,
    ox: number,
    oy: number,
    tilePx: number,
    viewW: number,
    viewH: number
): void {
    const scale = tilePx / TILE_PX;
    const sparkPhase = Math.floor(timeMs / 130) % 2;
    const p1 = Math.max(1, Math.round(1 * scale));
    const p2 = Math.max(1, Math.round(2 * scale));
    const p4 = Math.max(2, Math.round(4 * scale));

    for (const sp of trace.sparks) {
        const sx = Math.round(ox + sp.x * tilePx);
        const sy = Math.round(oy + sp.y * tilePx);
        if (sx < -p4 || sx > viewW + p4 || sy < -p4 || sy > viewH + p4) continue;
        const hex = BEAM_HEX[sp.color];

        if (sparkPhase === 0) {
            fillPx(ctx, sx - p2, sy - p1, p4, p2, hex);
            fillPx(ctx, sx - p1, sy - p2, p2, p4, hex);
            fillPx(ctx, sx - p1, sy - p1, p2, p2, '#ffffff');
        } else {
            fillPx(ctx, sx - p2, sy - p2, p1, p1, hex);
            fillPx(ctx, sx + p1, sy - p2, p1, p1, hex);
            fillPx(ctx, sx - p2, sy + p1, p1, p1, hex);
            fillPx(ctx, sx + p1, sy + p1, p1, p1, hex);
            fillPx(ctx, sx - p1, sy - p1, p2, p2, '#ffffff');
        }
    }
}