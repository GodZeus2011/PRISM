import type { BeamColor, Cell, Dir, PieceType } from './types';

export const DIR_DELTA: ReadonlyArray<readonly [number, number]> = [
  [-1, 0], 
  [0, 1], 
  [1, 0],  
  [0, -1],
];

export const BEAM_HEX: Record<BeamColor, string> = {
  R: '#ff3b5c',
  G: '#22e584',
  B: '#3898ff',
  C: '#00f0ff',
  M: '#f042ff',
  Y: '#ffe14d',
  W: '#ffffff',
};

const COLOR_TO_MASK: Record<BeamColor, number> = {
  R: 1, G: 2, Y: 3, B: 4, M: 5, C: 6, W: 7,
};

const MASK_TO_COLOR: ReadonlyArray<BeamColor | null> = [
  null, 'R', 'G', 'Y', 'B', 'M', 'C', 'W',
];

export const colorToMask = (color: BeamColor): number => COLOR_TO_MASK[color] ?? 7;

export const maskToColor = (mask: number): BeamColor | null =>
  MASK_TO_COLOR[mask & 7] ?? null;

export const isLogicGate = (type: PieceType): boolean =>
  type === 'gate_and' || type === 'gate_or' || type === 'gate_not' || type === 'gate_xor';

export interface RayOut {
  dir: Dir;
  mask: number;
}

const reflectSlash = (inDir: Dir): Dir => (inDir ^ 1) as Dir;
const reflectBackslash = (inDir: Dir): Dir => (3 - inDir) as Dir;

export function evaluateGate(
  cell: Cell,
  maskA: number,
  maskB: number,
  maskRear: number
): number {
  const a = maskA & 7;
  const b = maskB & 7;
  const rear = maskRear & 7;

  switch (cell.type) {
    case 'gate_and':
      return a && b ? (a | b) : 0;
    case 'gate_or':
      return a | b;
    case 'gate_xor':
      return (a !== 0) !== (b !== 0) ? (a || b) : 0;
    case 'gate_not':
      return rear === 0 ? colorToMask(cell.color) : 0;
    default:
      return 0;
  }
}

export function transformRay(cell: Cell, inDir: Dir, inMask: number): RayOut[] {
  const mask = inMask & 7;
  if (mask === 0) return [];

  switch (cell.type) {
    case 'wall':
    case 'void':
    case 'emitter':
    case 'receiver':
    case 'gate_and':
    case 'gate_or':
    case 'gate_not':
    case 'gate_xor':
      return [];

    case 'mirror': {
      const outDir = cell.dir % 2 === 0 ? reflectSlash(inDir) : reflectBackslash(inDir);
      return [{ dir: outDir, mask }];
    }

    case 'splitter': {
      const reflDir = cell.dir % 2 === 0 ? reflectSlash(inDir) : reflectBackslash(inDir);
      return [
        { dir: inDir, mask },
        { dir: reflDir, mask },
      ];
    }

    case 'one_way': {
      const isSlash = cell.dir % 2 === 0;
      const passesClear =
        (cell.dir === 0 && (inDir === 1 || inDir === 2)) ||
        (cell.dir === 1 && (inDir === 3 || inDir === 2)) ||
        (cell.dir === 2 && (inDir === 3 || inDir === 0)) ||
        (cell.dir === 3 && (inDir === 1 || inDir === 0));
      if (passesClear) return [{ dir: inDir, mask }];
      return [{ dir: isSlash ? reflectSlash(inDir) : reflectBackslash(inDir), mask }];
    }

    case 'prism': {
      if (inDir === cell.dir) {
        const out: RayOut[] = [];
        if (mask & 1) out.push({ dir: ((cell.dir + 3) % 4) as Dir, mask: 1 });
        if (mask & 2) out.push({ dir: cell.dir, mask: 2 });
        if (mask & 4) out.push({ dir: ((cell.dir + 1) % 4) as Dir, mask: 4 });
        return out;
      }
      if (inDir === ((cell.dir + 1) % 4) || inDir === ((cell.dir + 3) % 4)) {
        return [{ dir: cell.dir, mask }];
      }
      return [];
    }

    case 'filter': {
      const filtered = mask & colorToMask(cell.color);
      return filtered ? [{ dir: inDir, mask: filtered }] : [];
    }

    case 'fiber': {
      if (cell.variant === 'straight') {
        return [{ dir: inDir, mask }];
      }
      const d = cell.dir;
      const enterFromA = (d + 2) % 4; 
      const enterFromB = (d + 3) % 4; 
      if (inDir === enterFromA) return [{ dir: ((d + 1) % 4) as Dir, mask }];
      if (inDir === enterFromB) return [{ dir: d as Dir, mask }];
      return [];
    }

    case 'portal':
      return [{ dir: inDir, mask }];
  }
}

const FILTER_CYCLE: readonly BeamColor[] = ['R', 'G', 'B'];

export function interactPiece(cell: Cell, ignoreLock = false): Cell | null {
  if (!ignoreLock && cell.locked) return null;
  switch (cell.type) {
    case 'wall':
    case 'void':
    case 'portal':
    case 'receiver':
      return null;
    case 'mirror':
    case 'splitter':
      return { ...cell, dir: ((cell.dir + 1) % 2) as Dir };
    case 'fiber':
      return {
        ...cell,
        dir: ((cell.dir + 1) % (cell.variant === 'straight' ? 2 : 4)) as Dir,
      };
    case 'emitter':
    case 'one_way':
    case 'prism':
    case 'gate_and':
    case 'gate_or':
    case 'gate_not':
    case 'gate_xor':
      return { ...cell, dir: ((cell.dir + 1) % 4) as Dir };
    case 'filter': {
      const idx = FILTER_CYCLE.indexOf(cell.color);
      const next = FILTER_CYCLE[(idx + 1) % FILTER_CYCLE.length];
      return { ...cell, color: next };
    }
  }
}
