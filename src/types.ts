export type Dir = 0 | 1 | 2 | 3; // 0N 1E 2S 3W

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

export interface BeamSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  dir: Dir;
  color: BeamColor;
}

export interface BeamSpark {
  x: number;
  y: number;
  color: BeamColor;
}

export interface ReceiverHit {
  target: BeamColor;
  received: BeamColor | null;
  satisfied: boolean;
}

export interface GateState {
  active: boolean;
  outputColor: BeamColor | null;
}

export interface TraceResult {
  segments: BeamSegment[];
  sparks: BeamSpark[];
  receiverHits: Record<string, ReceiverHit>;
  gateStates: Record<string, GateState>;
  solved: boolean;
  truncated: boolean;
}

export type AppMode = 'play' | 'create' | 'test';

export type EditorTool = PieceType | 'lock' | 'erase';

export const MIN_ZOOM = 0.4;
export const MAX_ZOOM = 4.0;

export interface CameraState {
  cx: number; 
  cy: number; 
  zoom: number;
}
