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
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    dir: Dir,
    mask: number,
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

function runTracePass(
    grid: Grid,
    width: number,
    height: number,
    emitters: Cell[],
    gates: Cell[],
    portals: Map<PortalChannel, Cell[]>,
    gateOutputs: Map<string, number>,
    maxSegments: number
    ): PassOutput {
    const edges = new Map<string, UnitEdge>();
    const sparkMasks = new Map<string, { x: number; y: number; mask: number }>();
    const receiverMasks = new Map<string, number>();
    const gateInputs = new Map<string, { a: number; b: number; rear: number }>();
    const queue: PendingRay[] = [];

    for (const g of gates) gateInputs.set(`${g.r},${g.c}`, { a: 0, b: 0, rear: 0 });
    for (const em of emitters) {
        queue.push({ r: em.r, c: em.c, dir: em.dir, mask: colorToMask(em.color) });
    }
    for (const g of gates) {
        const outMask = gateOutputs.get(`${g.r},${g.c}`) ?? 0;
        if (outMask > 0) queue.push({ r: g.r, c: g.c, dir: g.dir, mask: outMask });
    }

    const recordSpark = (x: number, y: number, mask: number) => {
        const key = `${x},${y}`;
        const prev = sparkMasks.get(key);
        if (prev) prev.mask |= mask;
        else sparkMasks.set(key, { x, y, mask });
    };

    const visited = new Uint8Array(width * height * 4);
    let segmentsUsed = 0;
    let truncated = false;
    let head = 0;

    while (head < queue.length) {
        if (segmentsUsed >= maxSegments) {
        truncated = true;
        break;
        }

        const ray = queue[head++];
        const vIdx = (ray.r * width + ray.c) * 4 + ray.dir;
        const newBits = ray.mask & ~visited[vIdx];
        if (newBits === 0) continue;

        visited[vIdx] |= newBits;
        segmentsUsed++;

        const [dr, dc] = DIR_DELTA[ray.dir];
        let r = ray.r;
        let c = ray.c;

        while (true) {
        const nr = r + dr;
        const nc = c + dc;
        const outOfBounds = nr < 0 || nr >= height || nc < 0 || nc >= width;
        const target = outOfBounds ? null : grid[nr][nc];

        if (outOfBounds || target?.type === 'void') {
            addEdge(edges, c + 0.5, r + 0.5, c + 0.5 + dc * 0.5, r + 0.5 + dr * 0.5, ray.dir, newBits);
            break;
        }

        addEdge(edges, c + 0.5, r + 0.5, nc + 0.5, nr + 0.5, ray.dir, newBits);
        r = nr;
        c = nc;

        if (!target) continue;

        if (target.type !== 'fiber') recordSpark(c + 0.5, r + 0.5, newBits);

        if (target.type === 'receiver') {
            const key = `${r},${c}`;
            receiverMasks.set(key, (receiverMasks.get(key) ?? 0) | newBits);
            break;
        }

        if (isLogicGate(target.type)) {
            const inp = gateInputs.get(`${r},${c}`);
            if (inp) {
            if (ray.dir === ((target.dir + 1) % 4)) inp.a |= newBits;
            else if (ray.dir === ((target.dir + 3) % 4)) inp.b |= newBits;
            else if (ray.dir === target.dir) inp.rear |= newBits;
            }
            break;
        }

        if (target.type === 'portal' && target.pairId) {
            const pair = portals.get(target.pairId);
            const partner = pair?.find((p) => p.r !== r || p.c !== c);
            if (partner) {
            recordSpark(partner.c + 0.5, partner.r + 0.5, newBits);
            queue.push({ r: partner.r, c: partner.c, dir: ray.dir, mask: newBits });
            break;
            }
            continue;
        }

        const outputs = transformRay(target, ray.dir, newBits);
        for (const out of outputs) queue.push({ r, c, dir: out.dir, mask: out.mask });
        break;
        }
    }

    return { edges, sparkMasks, receiverMasks, gateInputs, truncated };
}

export function traceGrid(grid: Grid, maxSegments = DEFAULT_MAX_SEGMENTS): TraceResult {
    const { width, height } = getGridDims(grid);
    const emitters: Cell[] = [];
    const gates: Cell[] = [];
    const receivers: Cell[] = [];
    const portals = new Map<PortalChannel, Cell[]>();

    for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
        const cell = grid[r][c];
        if (!cell || cell.type === 'void') continue;
        if (cell.type === 'emitter') emitters.push(cell);
        else if (cell.type === 'receiver') receivers.push(cell);
        else if (isLogicGate(cell.type)) gates.push(cell);
        else if (cell.type === 'portal' && cell.pairId) {
            const list = portals.get(cell.pairId) ?? [];
            list.push(cell);
            portals.set(cell.pairId, list);
        }
        }
    }

    let gateOutputs = new Map<string, number>();
    for (const g of gates) {
        gateOutputs.set(`${g.r},${g.c}`, g.type === 'gate_not' ? colorToMask(g.color) : 0);
    }

    let finalPass: PassOutput | null = null;
    const passCount = gates.length > 0 ? MAX_GATE_PASSES : 1;

    for (let p = 0; p < passCount; p++) {
        finalPass = runTracePass(grid, width, height, emitters, gates, portals, gateOutputs, maxSegments);
        if (gates.length === 0) break;

        let changed = false;
        const nextOutputs = new Map<string, number>();
        for (const g of gates) {
        const key = `${g.r},${g.c}`;
        const inp = finalPass.gateInputs.get(key) ?? { a: 0, b: 0, rear: 0 };
        const nextVal = evaluateGate(g, inp.a, inp.b, inp.rear);
        nextOutputs.set(key, nextVal);
        if (nextVal !== (gateOutputs.get(key) ?? 0)) changed = true;
        }
        gateOutputs = nextOutputs;
        if (!changed) break;
    }

    const pass = finalPass!;
    const segments: BeamSegment[] = [];
    for (const e of pass.edges.values()) {
        const color = maskToColor(e.mask);
        if (color) segments.push({ x1: e.x1, y1: e.y1, x2: e.x2, y2: e.y2, dir: e.dir, color });
    }

    const sparks: BeamSpark[] = [];
    for (const s of pass.sparkMasks.values()) {
        const color = maskToColor(s.mask);
        if (color) sparks.push({ x: s.x, y: s.y, color });
    }

    const receiverHits: Record<string, ReceiverHit> = {};
    let allSatisfied = receivers.length > 0;
    for (const rec of receivers) {
        const key = `${rec.r},${rec.c}`;
        const mask = pass.receiverMasks.get(key) ?? 0;
        const satisfied = mask === colorToMask(rec.color);
        receiverHits[key] = { target: rec.color, received: maskToColor(mask), satisfied };
        if (!satisfied) allSatisfied = false;
    }

    const gateStates: Record<string, GateState> = {};
    for (const g of gates) {
        const key = `${g.r},${g.c}`;
        const outMask = gateOutputs.get(key) ?? 0;
        gateStates[key] = { active: outMask > 0, outputColor: maskToColor(outMask) };
    }

    return {
        segments,
        sparks,
        receiverHits,
        gateStates,
        solved: allSatisfied,
        truncated: pass.truncated,
    };
}
