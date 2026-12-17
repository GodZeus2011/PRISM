export type Dir = 0 | 1 | 2 | 3; // 0N, 1E, 2S, 3W

export type BeamColor = 'R' | 'G' | 'B' | 'C' | 'M' | 'Y' | 'W';

export type PieceType =
  | 'emitter'
  | 'mirror'
  | 'one_way'
  | 'splitter'
  | 'prism'
  | 'filter'
  | 'gate_and'
  | 'gate_or'
  | 'gate_not'
  | 'gate_xor'
  | 'portal'
  | 'fiber'
  | 'receiver'
  | 'wall'
  | 'void';

export type PortalChannel = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export type FiberVariant = 'straight' | 'corner';

export interface Cell {
  r: number;
  c: number;
  type: PieceType;
  dir: Dir;
  color: BeamColor;
  locked: boolean;
  pairId: PortalChannel | null;
  variant?: FiberVariant;
}

export type Grid = (Cell | null)[][];

export interface LevelData {
  title: string;
  width: number;
  height: number;
  cells: Cell[];
}
