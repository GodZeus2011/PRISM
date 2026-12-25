import type { BeamColor, Cell, Dir, FiberVariant, LevelData, PieceType, PortalChannel } from '../types';

export interface CampaignNode {
    id: string;
    number: string;
    title: string;
    mechanic: string;
    col: number;
    row: number;
    level: LevelData;
}

export interface ChapterPalette {
  accent: string;
  beamDone: string;
  beamDoneCore: string;
  cubeDone: {
    top: string;
    topHi: string;
    front: string;
    frontDark: string;
    rim: string;
    core: string;
    rivet: string;
  };
  portalChannel: PortalChannel;
}

export interface CampaignChapter {
    id: string;
    shortLabel: string;
    title: string;
    subtitle: string;
    unlockAfterStageId?: string;
    palette: ChapterPalette;
    levels: readonly CampaignNode[];
}

export function cell(
    r: number,
    c: number,
    type: PieceType,
    dir: Dir = 0,
    color: BeamColor = 'W',
    locked = false,
    pairId: PortalChannel | null = null,
    variant?: FiberVariant
): Cell {
    return { r, c, type, dir, color, locked, pairId, variant };
}

export function wall(r: number, c: number): Cell {
    return cell(r, c, 'wall', 0, 'W', true);
}

export function voidRect(r0: number, r1: number, c0: number, c1: number): Cell[] {
    const out: Cell[] = [];
    for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) out.push(cell(r, c, 'void', 0, 'W', true));
    }
  return out;
}

export function voidChamfer(size: number, cut: number): Cell[] {
    const out: Cell[] = [];
    const last = size - 1;
    for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
        if (r + c < cut || r + (last - c) < cut || (last - r) + c < cut || (last - r) + (last - c) < cut) {
            out.push(cell(r, c, 'void', 0, 'W', true));
        }
        }
    }
    return out;
}

export interface ExportNodeMeta {
  id: string;
  number: string;
  title: string;
  mechanic: string;
  prefix?: string;
}

function escapeStr(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

export function formatCampaignNodeSnippet(level: LevelData, meta: ExportNodeMeta): string {
    const cleanId = meta.id.trim() || 's2-04';
    const cleanNum = meta.number.trim() || '04';
    const cleanTitle = meta.title.trim() || level.title.trim() || 'Untitled Stage';
    const cleanMech = meta.mechanic.trim() || 'Custom';
    const fullLevelTitle = meta.prefix ? `${meta.prefix}-${cleanNum}. ${cleanTitle}` : cleanTitle;

    const sortedCells = [...level.cells].sort((a, b) => (a.r !== b.r ? a.r - b.r : a.c - b.c));
    const cellLines = sortedCells.map((item) => {
        if (item.type === 'wall') {
            return `      wall(${item.r}, ${item.c}),`;
        }
        const args: string[] = [
            String(item.r),
            String(item.c),
            `'${item.type}'`,
            String(item.dir),
            `'${item.color}'`,
            String(item.locked),
        ];
        if (item.pairId !== null || item.variant) {
            args.push(item.pairId ? `'${item.pairId}'` : 'null');
        }
        if (item.variant) {
            args.push(`'${item.variant}'`);
        }
        return `      cell(${args.join(', ')}),`;
    });

    return [
        `  {`,
        `    id: '${escapeStr(cleanId)}', number: '${escapeStr(cleanNum)}', title: '${escapeStr(cleanTitle)}', mechanic: '${escapeStr(cleanMech)}', col: 0, row: 0,`,
        `    level: {`,
        `      title: '${escapeStr(fullLevelTitle)}', width: ${level.width}, height: ${level.height},`,
        `      cells: [`,
        ...cellLines,
        `      ],`,
        `    },`,
        `  },`,
    ].join('\n');
}
