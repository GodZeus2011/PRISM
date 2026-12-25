import { cloneGrid, getGridDims } from './engine';
import { interactPiece } from './pieces';
import type {
  BeamColor,
  Cell,
  EditorTool,
  FiberVariant,
  Grid,
  PieceType,
  PortalChannel,
} from './types';

export const EMITTER_COLORS: readonly BeamColor[] = ['W', 'R', 'G', 'B'];
export const FILTER_COLORS: readonly BeamColor[] = ['R', 'G', 'B'];
export const RECEIVER_COLORS: readonly BeamColor[] = ['W', 'R', 'G', 'B', 'C', 'M', 'Y'];
export const PORTAL_CHANNELS: readonly PortalChannel[] = ['A', 'B', 'C', 'D', 'E', 'F'];
export const BOARD_SIZE_PRESETS: readonly number[] = [12, 24, 50, 100];
export function getColorsForTool(tool: EditorTool): readonly BeamColor[] | null {
  if (tool === 'emitter' || tool === 'gate_not') return EMITTER_COLORS;
  if (tool === 'filter') return FILTER_COLORS;
  if (tool === 'receiver') return RECEIVER_COLORS;
  return null;
}

export function normalizeColorForTool(tool: EditorTool, current: BeamColor): BeamColor {
  const allowed = getColorsForTool(tool);
  if (!allowed) return current;
  return allowed.includes(current) ? current : allowed[0];
}

export interface EditorActionOptions {
  tool: EditorTool;
  color: BeamColor;
  channel: PortalChannel;
  fiberVariant: FiberVariant;
}

export interface EditorActionResult {
  grid: Grid;
  changed: boolean;
  sound: 'place' | 'detent' | 'erase' | 'none';
}

function findPortalsByChannel(grid: Grid, channel: PortalChannel): Cell[] {
  const list: Cell[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (cell && cell.type === 'portal' && cell.pairId === channel) list.push(cell);
    }
  }
  return list;
}

function createPlacedCell(r: number, c: number, pieceType: PieceType, opts: EditorActionOptions): Cell {
  const color = normalizeColorForTool(pieceType, opts.color);
  const needsEastDefault =
    pieceType === 'emitter' ||
    pieceType === 'prism' ||
    pieceType === 'gate_and' ||
    pieceType === 'gate_or' ||
    pieceType === 'gate_not' ||
    pieceType === 'gate_xor';

  return {
    r,
    c,
    type: pieceType,
    dir: needsEastDefault ? 1 : 0,
    color:
      pieceType === 'emitter' ||
      pieceType === 'filter' ||
      pieceType === 'receiver' ||
      pieceType === 'gate_not'
        ? color
        : 'W',
    locked: pieceType === 'wall' || pieceType === 'void',
    pairId: pieceType === 'portal' ? opts.channel : null,
    variant: pieceType === 'fiber' ? opts.fiberVariant : undefined,
  };
}

export function applyEditorCellAction(
  sourceGrid: Grid,
  r: number,
  c: number,
  opts: EditorActionOptions
): EditorActionResult {
  const { width, height } = getGridDims(sourceGrid);
  if (r < 0 || r >= height || c < 0 || c >= width) {
    return { grid: sourceGrid, changed: false, sound: 'none' };
  }

  const next = cloneGrid(sourceGrid);
  const existing = next[r][c];

  if (opts.tool === 'erase') {
    if (!existing) return { grid: sourceGrid, changed: false, sound: 'none' };
    next[r][c] = null;
    return { grid: next, changed: true, sound: 'erase' };
  }

  if (opts.tool === 'lock') {
    if (!existing || existing.type === 'wall' || existing.type === 'void') {
      return { grid: sourceGrid, changed: false, sound: 'none' };
    }
    next[r][c] = { ...existing, locked: !existing.locked };
    return { grid: next, changed: true, sound: 'detent' };
  }

  const pieceType = opts.tool as PieceType;

  if (pieceType === 'void') {
    if (existing?.type === 'void') {
      next[r][c] = null;
      return { grid: next, changed: true, sound: 'erase' };
    }
    next[r][c] = createPlacedCell(r, c, 'void', opts);
    return { grid: next, changed: true, sound: 'place' };
  }

  if (existing && existing.type !== 'void') {
    if (existing.type === 'wall') {
      if (pieceType === 'wall') {
        next[r][c] = null;
        return { grid: next, changed: true, sound: 'erase' };
      }
    } else if (existing.type === 'receiver' || existing.type === 'filter') {
      const palette = existing.type === 'receiver' ? RECEIVER_COLORS : FILTER_COLORS;
      const sameTool = pieceType === existing.type;
      const target = sameTool ? normalizeColorForTool(existing.type, opts.color) : existing.color;
      const nextColor =
        sameTool && existing.color !== target
          ? target
          : palette[(palette.indexOf(existing.color) + 1) % palette.length];
      next[r][c] = { ...existing, color: nextColor };
      return { grid: next, changed: true, sound: 'detent' };
    } else if (existing.type === 'portal') {
      const idx = PORTAL_CHANNELS.indexOf(existing.pairId ?? 'A');
      const nextCh = PORTAL_CHANNELS[(idx + 1) % PORTAL_CHANNELS.length];
      const existingOnCh = findPortalsByChannel(next, nextCh);
      if (existingOnCh.length >= 2) next[existingOnCh[0].r][existingOnCh[0].c] = null;
      next[r][c] = { ...existing, pairId: nextCh };
      return { grid: next, changed: true, sound: 'detent' };
    } else if (existing.type === 'fiber' && pieceType === 'fiber' && existing.variant !== opts.fiberVariant) {
      next[r][c] = { ...existing, variant: opts.fiberVariant, dir: 0 };
      return { grid: next, changed: true, sound: 'detent' };
    } else {
      const rotated = interactPiece(existing, true);
      if (rotated) {
        if (pieceType === existing.type && (existing.type === 'emitter' || existing.type === 'gate_not')) {
          rotated.color = normalizeColorForTool(existing.type, opts.color);
        }
        next[r][c] = rotated;
        return { grid: next, changed: true, sound: 'detent' };
      }
    }
  }

  if (pieceType === 'portal') {
    const existingOnCh = findPortalsByChannel(next, opts.channel);
    if (existingOnCh.length >= 2) {
      next[existingOnCh[0].r][existingOnCh[0].c] = null;
    }
  }

  next[r][c] = createPlacedCell(r, c, pieceType, opts);
  return { grid: next, changed: true, sound: 'place' };
}

export function moveEditorCell(
  sourceGrid: Grid,
  fromR: number,
  fromC: number,
  toR: number,
  toC: number
): { grid: Grid; moved: boolean } {
  const { width, height } = getGridDims(sourceGrid);
  if (
    (fromR === toR && fromC === toC) ||
    fromR < 0 || fromR >= height || fromC < 0 || fromC >= width ||
    toR < 0 || toR >= height || toC < 0 || toC >= width
  ) {
    return { grid: sourceGrid, moved: false };
  }
  const source = sourceGrid[fromR][fromC];
  if (!source || source.type === 'void') return { grid: sourceGrid, moved: false };
  if (sourceGrid[toR][toC] !== null) return { grid: sourceGrid, moved: false };

  const next = cloneGrid(sourceGrid);
  next[fromR][fromC] = null;
  next[toR][toC] = { ...source, r: toR, c: toC };
  return { grid: next, moved: true };
}

export function paintEditorCell(
  sourceGrid: Grid,
  r: number,
  c: number,
  opts: EditorActionOptions
): EditorActionResult {
  const { width, height } = getGridDims(sourceGrid);
  if (r < 0 || r >= height || c < 0 || c >= width) {
    return { grid: sourceGrid, changed: false, sound: 'none' };
  }
  const existing = sourceGrid[r][c];
  const next = cloneGrid(sourceGrid);

  if (opts.tool === 'erase') {
    if (!existing) return { grid: sourceGrid, changed: false, sound: 'none' };
    next[r][c] = null;
    return { grid: next, changed: true, sound: 'erase' };
  }

  if (opts.tool === 'void') {
    if (existing?.type === 'void') return { grid: sourceGrid, changed: false, sound: 'none' };
    next[r][c] = createPlacedCell(r, c, 'void', opts);
    return { grid: next, changed: true, sound: 'place' };
  }

  if (opts.tool === 'lock') {
    if (!existing || existing.locked || existing.type === 'wall' || existing.type === 'void') {
      return { grid: sourceGrid, changed: false, sound: 'none' };
    }
    next[r][c] = { ...existing, locked: true };
    return { grid: next, changed: true, sound: 'detent' };
  }

  if (existing !== null) return { grid: sourceGrid, changed: false, sound: 'none' };
  const pieceType = opts.tool as PieceType;
  if (pieceType === 'portal') {
    const existingOnCh = findPortalsByChannel(next, opts.channel);
    if (existingOnCh.length >= 2) next[existingOnCh[0].r][existingOnCh[0].c] = null;
  }
  next[r][c] = createPlacedCell(r, c, pieceType, opts);
  return { grid: next, changed: true, sound: 'place' };
}

export function eraseEditorCell(
  sourceGrid: Grid,
  r: number,
  c: number
): { grid: Grid; changed: boolean } {
  const { width, height } = getGridDims(sourceGrid);
  if (r < 0 || r >= height || c < 0 || c >= width) return { grid: sourceGrid, changed: false };
  if (!sourceGrid[r][c]) return { grid: sourceGrid, changed: false };
  const next = cloneGrid(sourceGrid);
  next[r][c] = null;
  return { grid: next, changed: true };
}

export interface BoardValidation {
  valid: boolean;
  message: string | null;
}

export function validateBoardForTest(grid: Grid): BoardValidation {
  let sources = 0;
  let receivers = 0;
  const portalCounts = new Map<PortalChannel, number>();

  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const cell = grid[r][c];
      if (!cell || cell.type === 'void') continue;
      if (cell.type === 'emitter' || cell.type === 'gate_not') sources++;
      else if (cell.type === 'receiver') receivers++;
      else if (cell.type === 'portal' && cell.pairId) {
        portalCounts.set(cell.pairId, (portalCounts.get(cell.pairId) ?? 0) + 1);
      }
    }
  }

  if (sources === 0) return { valid: false, message: 'Add at least one Emitter (or NOT gate) before testing.' };
  if (receivers === 0) return { valid: false, message: 'Add at least one Receiver before testing.' };
  for (const [ch, count] of portalCounts.entries()) {
    if (count !== 2) {
      return { valid: false, message: `Portal channel ${ch} needs 2 endpoints (currently ${count}).` };
    }
  }
  return { valid: true, message: null };
}
