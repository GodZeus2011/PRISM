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
    viewH: number,
    viewW: number,
    camera: CameraState,
    grid: Grid
)