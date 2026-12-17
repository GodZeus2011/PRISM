import {
    colorToMask,
    DIR_DELTA,
    evaluateGate,
    isLogicGate,
    maskToColor,
    transformRay,
} from './pieces';
import type {
    BeamSegment,
    BeamSpark,
    Cell,
    Dir,
    GateState,
    Grid,
    LevelData,
    PortalChannel,
    ReceiverHit,
    TraceResult,
} from './types';

export const MIN_BOARD_DIM = 8;
export const MAX_BOARD_DIM = 100;
export const DEFAULT_MAX_SEGMENTS = 512;
export const MAX_GATE_PASSES = 8;

export function getGridDims(grid: Grid): { width: number; height: number } {
  const height = grid.length;
  const width = height > 0 ? grid[0].length : 0;
  return { width, height };
}

export function createEmptyGrid(width: number, height: number): Grid {
    const w = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(width)));
    const h = Math.max(MIN_BOARD_DIM, Math.min(MAX_BOARD_DIM, Math.round(height)));
    return Array.from({ length: h }, () => Array.from({ length: w }, () => null));
}

export function resizeGrid(source: Grid, newWidth: number, newHeight: number): Grid {
    const next = createEmptyGrid(newWidth, newHeight);
    const { width, height } = getGridDims(source);
    const copyH = Math.min(height, next.length);
    const copyW = Math.min(width, next[0].length);
    for (let r = 0; r < copyH; r++) {
        for (let c = 0; c < copyW; c++) {
        const cell = source[r][c];
        if (cell) next[r][c] = { ...cell, r, c };
        }
    }
    return next;
}

export function levelToGrid(level: LevelData): Grid {
    const grid = createEmptyGrid(level.width, level.height);
    for (const cell of level.cells) {
        if (cell.r >= 0 && cell.r < grid.length && cell.c >= 0 && cell.c < grid[0].length) {
        grid[cell.r][cell.c] = { ...cell };
        }
    }
    return grid;
}

export function gridToCells(grid: Grid): Cell[] {
    const cells: Cell[] = [];
    for (let r = 0; r < grid.length; r++) {
        for (let c = 0; c < grid[r].length; c++) {
        const cell = grid[r][c];
        if (cell) cells.push({ ...cell, r, c });
        }
    }
    return cells;
}

export function cloneGrid(grid: Grid): Grid {
    return grid.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

interface PendingRay {
    r: number;
    c: number;
    dir: Dir;
    mask: number;
}

interface UnitEdge {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    dir: Dir;
    mask: number;
}

function addEdge(
    edges: Map<string, UnitEdge>,
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    dir: Dir;
    mask: number;
): void {
    const ax = Math.min(x1, x2);
    const bx = Math.max(x1, x2);
    const ay = Math.min(y1, y2);
    const by = Math.max(y1, y2);
    const key = `${ax},${ay},${bx},${by}`;
    const prev = edges.get(key);
    if (prev) prev.mask |= mask;
    else edges.set(key, { x1, y1, x2, y2, dir, mask });
}

interface PassOutput {
    edges: Map<string, UnitEdge>;
    sparkMasks: Map<string, { x: number; y: number; mask: number }>;
    receiverMasks: Map<string, number>;
    gateInputs: Map<string, { a: number; b: number; rear: number }>;
    truncated: boolean;
}

