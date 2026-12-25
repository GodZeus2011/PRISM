import { getGridDims } from "./engine";
import { drawMiniMap } from "./minimap"
import { drawPixelBeams, drawPixelSparks } from "./pixelBeams";
import { TILE_PX } from "./spritePrimitives";
import { buildSpriteSheet, getCellSprite } from "./sprites";
import { MAX_ZOOM, MIN_ZOOM, type CameraState, type Grid, type TraceResult } from "./types";

export const ZOOM_STOPS: readonly number[] = [0.5, 0.75, 1, 1.5, 2, 3, 4];

export interface TapPulse {
    r: number;
    c: number;
    startedAt: number;
}

export interface RenderState {
    grid: Grid;
    trace: TraceResult;
    camera: CameraState;
    hoverCell: { r: number; c: number } | null;
    dragCell: { r: number; c: number } | null;
    pulse: TapPulse | null;
    timeMs: number;
    isCreateMode: boolean;
    showGrid?: boolean;
    beamSpeedMult?: number;
}

export function clampZoom(z: number): number {
    return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));
}

export function computeFitCamera(grid: Grid, viewW: number, viewH: number): CameraState {
    const { width, height } = getGridDims(grid);
    let minR = height;
    let maxR = -1;
    let minC = width;
    let maxC = -1;

    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
            if (grid[r][c]?.type !== 'void') {
                if (r < minR) minR = r;
                if (r > maxR) maxR = r;
                if (c < minC) minC = c;
                if (c > maxC) maxC = c;
            }
        }
    }

    if (maxR < minR) {
        minR = 0; maxR = height - 1; minC = 0; maxC = width - 1;
    }

    const spanW = (maxC - minC + 1) * TILE_PX;
    const spanH = (maxR - minR + 1) * TILE_PX;
    const padW = Math.max(120, viewW - 44);
    const padH = Math.max(120, viewH - 44);

    const exactZoom = clampZoom(Math.min(padW / spanW, padH / spanH));

    let zoom = exactZoom;
    for (let i = ZOOM_STOPS.length - 1; i >= 0; i--) {
        const z = ZOOM_STOPS[i];
        if (z <= exactZoom && z >= exactZoom * 0.8) {
            zoom = z;
            break;
        }
    }

    return {
        cx: ((minC + maxC + 1) / 2) * TILE_PX,
        cy: ((minR + maxR + 1) / 2) * TILE_PX,
        zoom,
    };
}

export function getCameraOrigin(viewW: number, viewH: number, camera: CameraState): {
  ox: number;
  oy: number;
  tilePx: number;
  effectiveZoom: number;
} {
  const tilePx = Math.max(8, Math.round(TILE_PX * camera.zoom));
  const effectiveZoom = tilePx / TILE_PX;
  const ox = Math.round(viewW / 2 - camera.cx * effectiveZoom);
  const oy = Math.round(viewH / 2 - camera.cy * effectiveZoom);
  return { ox, oy, tilePx, effectiveZoom };
}

export function screenToCell(
    localX: number,
    localY: number,
    viewW: number,
    viewH: number,
    camera: CameraState,
    grid: Grid
): { r: number; c: number } | null {
    const { width, height } = getGridDims(grid);
    const { ox, oy, tilePx } = getCameraOrigin(viewW, viewH, camera);
    const c = Math.floor((localX - ox) / tilePx);
    const r = Math.floor((localY - oy) / tilePx);
    if (r < 0 || r >= height || c < 0 || c >= width) return null;
    return { r, c };
}

function isPlayable(grid: Grid, r: number, c: number, w: number, h: number): boolean {
    if (r < 0 || r >= h || c < 0 || c >= w) return false;
    return grid[r][c]?.type !== 'void';
}

export function renderBoard(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: RenderState
): void {
    const sheet = buildSpriteSheet();
    const { width, height } = getGridDims(state.grid);
    const { ox, oy, tilePx, effectiveZoom } = getCameraOrigin(viewW, viewH, state.camera);
    const animFrame = Math.floor(state.timeMs / 180) % 4;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0e1116';
    ctx.fillRect(0, 0, viewW, viewH);

    const minC = Math.max(0, Math.floor(-ox / tilePx) - 1);
    const maxC = Math.min(width - 1, Math.ceil((viewW - ox) / tilePx) + 1);
    const minR = Math.max(0, Math.floor(-oy / tilePx) - 1);
    const maxR = Math.min(height - 1, Math.ceil((viewH - oy) / tilePx) + 1);

    for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
            const cell = state.grid[r][c];
            const x = ox + c * tilePx;
            const y = oy + r * tilePx;

            if (cell?.type === 'void') {
                if (state.isCreateMode) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
                    ctx.fillRect(x + Math.floor(tilePx / 2), y + Math.floor(tilePx / 2), 1, 1);
                }
                continue;
            }

            if (state.showGrid !== false) {
                ctx.drawImage(sheet.floor, x, y, tilePx, tilePx);
            } else {
                ctx.fillStyle = '#151923';
                ctx.fillRect(x, y, tilePx, tilePx);
            }

            if (!isPlayable(state.grid, r - 1, c, width, height)) {
                ctx.fillStyle = '#3c4760';
                ctx.fillRect(x, y, tilePx, 1);
            }
            if (!isPlayable(state.grid, r, c - 1, width, height)) {
                ctx.fillStyle = '#3c4760';
                ctx.fillRect(x, y, 1, tilePx);
            }
            if (!isPlayable(state.grid, r + 1, c, width, height)) {
                ctx.fillStyle = '#283247';
                ctx.fillRect(x, y + tilePx - 1, tilePx, 1);
            }
            if (!isPlayable(state.grid, r, c + 1, width, height)) {
                ctx.fillStyle = '#283247';
                ctx.fillRect(x + tilePx - 1, y, 1, tilePx);
            }
        }
    }

    if (state.hoverCell && !state.dragCell) {
        const {r, c} = state.hoverCell;
        const cell = state.grid[r]?.[c];
        const interactive =
            state.isCreateMode ||
            (cell !== null &&
                cell !== undefined &&
                !cell.locked &&
                cell.type !== 'wall' &&
                cell.type !== 'void' &&
                cell.type !== 'receiver' &&
                cell.type !== 'portal');
        if (interactive) {
            const x = ox + c * tilePx;
            const y = oy + r * tilePx;
            const arm = Math.max(3, Math.round(4 * effectiveZoom));
            const t = Math.max(1, Math.round(effectiveZoom));   
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(x + t, y + t, arm, t); ctx.fillRect(x + t, y + t, t, arm);
            ctx.fillRect(x + tilePx - t - arm, y + t, arm, t); ctx.fillRect(x + tilePx - t * 2, y + t, t, arm);
            ctx.fillRect(x + t, y + tilePx - t * 2, arm, t); ctx.fillRect(x + t, y + tilePx - t - arm, t, arm);
            ctx.fillRect(x + tilePx - t - arm, y + tilePx - t * 2, arm, t);
            ctx.fillRect(x + tilePx - t * 2, y + tilePx - t - arm, t, arm);
        }
    }

    const beamTime = state.timeMs * (state.beamSpeedMult ?? 1);
    drawPixelBeams(ctx, state.trace, beamTime, ox, oy, tilePx, viewW, viewH);

    const lockW = Math.max(4, Math.round(8 * effectiveZoom));
    const lockOffX = Math.round(16 * effectiveZoom);
    const lockOffY = Math.round(15 * effectiveZoom);

    for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
            const cell = state.grid[r][c];
            if (!cell || cell.type === 'void' ) continue;
            const key = `${r},${c}`;
            const hit = cell.type === 'receiver' ? state.trace.receiverHits[key] : undefined;
            const gate = state.trace.gateStates[key];
            const sprite = getCellSprite(
                sheet,
                cell,
                hit?.satisfied ?? false,
                gate?.active ?? false,
                gate?.outputColor ?? null,
                animFrame
            );
            if (!sprite) continue;
            const x = ox + c * tilePx;
            const y = oy + r * tilePx;
            ctx.drawImage(sprite, x, y, tilePx, tilePx);

            if (cell.locked && cell.type !== 'wall') {
                ctx.drawImage(sheet.padlock, x + lockOffX, y + lockOffY, lockW, lockW);
            }
        }
    }

    if (state.dragCell) {
        const x = ox + state.dragCell.c * tilePx;
        const y = oy + state.dragCell.r * tilePx;
        const t = Math.max(1, Math.round(effectiveZoom));
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(x, y, tilePx, t);
        ctx.fillRect(x, y + tilePx - t, tilePx, t);
        ctx.fillRect(x, y, t, tilePx);
        ctx.fillRect(x + tilePx - t, y, t, tilePx);
    }

    drawPixelSparks(ctx, state.trace, beamTime, ox, oy, tilePx, viewW, viewH);

    if (state.pulse) {
        const elapsed = state.timeMs - state.pulse.startedAt;
        if (elapsed >= 0 && elapsed < 160) {
            const x = ox + state.pulse.c * tilePx;
            const y = oy + state.pulse.r * tilePx;
            const t = Math.max(1, Math.round(effectiveZoom));
            ctx.fillStyle = elapsed < 80 ? '#ffffff' : '#94a3b8';
            ctx.fillRect(x, y, tilePx, t);
            ctx.fillRect(x, y + tilePx - t, tilePx, t);
            ctx.fillRect(x, y, t, tilePx);
            ctx.fillRect(x + tilePx - t, y, t, tilePx);
        }
    }

    drawMiniMap(ctx, viewW, viewH, state.grid, state.trace, state.camera, ox, oy, tilePx);
}