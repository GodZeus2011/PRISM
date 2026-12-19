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

}