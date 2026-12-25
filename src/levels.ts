import type { BeamColor, Cell, Dir, FiberVariant, LevelData, PieceType, PortalChannel } from './types';

function cell(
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

function wall(r: number, c: number): Cell {
    return cell(r, c, 'wall', 0, 'W', true);
}

function voidRect(r0: number, r1: number, c0: number, c1: number): Cell[] {
    const out: Cell[] = [];
    for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) out.push(cell(r, c, 'void', 0, 'W', true));
    }
    return out;
}

function voidChamfer(size: number, cut: number): Cell[] {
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

export const STARTER_LEVELS: readonly LevelData[] = [
    {
        title: '01. First Reflection',
        width: 8,
        height: 8,
        cells: [
            cell(4, 1, 'emitter', 1, 'W', true),
            cell(4, 5, 'mirror', 1, 'W', false), 
            cell(1, 5, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '02. Corner Relay',
        width: 8,
        height: 8,
        cells: [
            cell(6, 1, 'emitter', 1, 'W', true),
            wall(3, 3), wall(3, 4), wall(4, 3), wall(4, 4),
            cell(6, 6, 'mirror', 1, 'W', false), 
            cell(1, 6, 'mirror', 0, 'W', false), 
            cell(1, 2, 'mirror', 1, 'W', false), 
            cell(4, 2, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '03. One-Way Diode',
        width: 10,
        height: 10,
        cells: [
            cell(5, 1, 'emitter', 1, 'W', true),
            cell(5, 4, 'one_way', 2, 'W', false), 
            cell(5, 8, 'mirror', 0, 'W', true),   
            cell(2, 8, 'mirror', 1, 'W', true),   
            cell(2, 5, 'one_way', 2, 'W', false), 
            cell(7, 5, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '04. Split Signal',
        width: 10,
        height: 10,
        cells: [
            cell(5, 1, 'emitter', 1, 'W', true),
            cell(5, 5, 'splitter', 1, 'W', false), 
            cell(5, 8, 'receiver', 0, 'W', true),
            cell(2, 5, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '05. Color Filter',
        width: 10,
        height: 10,
        cells: [
            cell(5, 1, 'emitter', 1, 'W', true),
            cell(5, 5, 'filter', 0, 'G', false), 
            cell(5, 8, 'receiver', 0, 'R', true),
        ],
    },

    {
        title: '06. Dispersion',
        width: 10,
        height: 10,
        cells: [
            cell(5, 1, 'emitter', 1, 'W', true),
            cell(5, 5, 'prism', 0, 'W', false), 
            cell(2, 5, 'receiver', 0, 'R', true),
            cell(5, 8, 'receiver', 0, 'G', true),
            cell(8, 5, 'receiver', 0, 'B', true),
        ],
    },

    {
        title: '07. Additive Mixing',
        width: 10,
        height: 10,
        cells: [
            cell(2, 1, 'emitter', 1, 'R', true),
            cell(2, 4, 'mirror', 0, 'W', false),   
            cell(5, 4, 'receiver', 0, 'M', true),
            cell(7, 1, 'emitter', 1, 'B', true),
            cell(7, 4, 'splitter', 0, 'W', true),  
            cell(7, 7, 'mirror', 1, 'W', false),   
            cell(4, 9, 'emitter', 3, 'G', true),   
            cell(4, 7, 'receiver', 0, 'C', true),
        ],
    },

    {
        title: '08. Portal Jump',
        width: 10,
        height: 10,
        cells: [
            ...voidRect(0, 9, 4, 5),
            cell(7, 1, 'emitter', 0, 'W', true),
            cell(4, 1, 'mirror', 1, 'W', false),   
            cell(4, 3, 'portal', 0, 'W', true, 'A'),
            cell(4, 6, 'portal', 0, 'W', true, 'A'),
            cell(4, 8, 'mirror', 0, 'W', false),   
            cell(7, 8, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '09. Multi-Channel',
        width: 12,
        height: 12,
        cells: [
            ...Array.from({ length: 12 }, (_, c) => wall(5, c)),
            cell(2, 1, 'emitter', 1, 'R', true),
            cell(2, 4, 'mirror', 0, 'W', false),  
            cell(4, 4, 'portal', 0, 'W', true, 'A'),
            cell(2, 10, 'emitter', 3, 'B', true),
            cell(2, 7, 'mirror', 1, 'W', false),   
            cell(4, 7, 'portal', 0, 'W', true, 'B'),
            cell(7, 8, 'portal', 0, 'W', true, 'A'),
            cell(9, 8, 'mirror', 0, 'W', false),   
            cell(9, 10, 'receiver', 0, 'R', true),
            cell(7, 3, 'portal', 0, 'W', true, 'B'),
            cell(9, 3, 'mirror', 1, 'W', false),  
            cell(9, 1, 'receiver', 0, 'B', true),
        ],
    },

    {
        title: '10. Fiber Bypass',
        width: 12,
        height: 12,
        cells: [
            cell(5, 1, 'emitter', 1, 'R', true),
            cell(5, 10, 'receiver', 0, 'R', true),
            cell(2, 2, 'emitter', 1, 'G', true),
            cell(2, 6, 'fiber', 0, 'W', false, null, 'corner'),   
            cell(5, 6, 'fiber', 0, 'W', true, null, 'straight'),  
            cell(8, 6, 'fiber', 2, 'W', false, null, 'corner'),   
            cell(8, 10, 'receiver', 0, 'G', true),
        ],
    },

    {
        title: '11. Logic: AND',
        width: 12,
        height: 12,
        cells: [
            ...voidRect(0, 4, 7, 11),
            cell(2, 2, 'emitter', 1, 'W', true),
            cell(2, 5, 'mirror', 0, 'W', false),   
            cell(10, 2, 'emitter', 1, 'W', true),
            cell(10, 5, 'mirror', 1, 'W', false), 
            cell(7, 5, 'gate_and', 1, 'W', true),
            cell(7, 10, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '12. Logic: OR',
        width: 12,
        height: 12,
        cells: [
            cell(2, 2, 'emitter', 1, 'R', true),
            cell(2, 6, 'mirror', 0, 'W', false),   
            cell(9, 2, 'emitter', 1, 'R', true),
            cell(9, 6, 'mirror', 1, 'W', false),   
            cell(5, 6, 'gate_or', 1, 'W', true),
            cell(5, 10, 'receiver', 0, 'R', true),
        ],
    },

    {
        title: '13. Logic: NOT',
        width: 12,
        height: 12,
        cells: [
            cell(2, 3, 'emitter', 2, 'R', true),
            cell(5, 3, 'mirror', 1, 'W', false),   
            cell(5, 6, 'gate_not', 1, 'G', true),
            cell(5, 10, 'receiver', 0, 'G', true),
        ],
    },

    {
        title: '14. Logic: XOR',
        width: 14,
        height: 14,
        cells: [
            ...voidRect(7, 13, 0, 3),
            ...voidRect(7, 13, 10, 13),
            cell(2, 2, 'emitter', 2, 'W', true),
            cell(5, 2, 'mirror', 1, 'W', false),   
            cell(2, 11, 'emitter', 2, 'W', true),
            cell(5, 11, 'mirror', 0, 'W', false),  
            cell(5, 7, 'gate_xor', 2, 'W', true),  
            cell(11, 7, 'receiver', 0, 'W', true),
        ],
    },

    {
        title: '15. Synthesis Lab',
        width: 16,
        height: 16,
        cells: [
            ...voidChamfer(16, 3),
            cell(7, 1, 'emitter', 1, 'W', true),
            cell(7, 4, 'prism', 0, 'W', false),    

            cell(3, 4, 'fiber', 0, 'W', false, null, 'corner'),  
            cell(3, 6, 'fiber', 0, 'W', true, null, 'straight'), 
            cell(3, 9, 'portal', 0, 'W', true, 'A'),
            cell(13, 4, 'portal', 0, 'W', true, 'A'),
            cell(13, 8, 'receiver', 0, 'R', true),

            cell(7, 6, 'mirror', 1, 'W', false),   
            cell(1, 6, 'mirror', 0, 'W', true),   
            cell(1, 11, 'mirror', 0, 'W', false),  

            cell(10, 4, 'mirror', 1, 'W', true),   
            cell(10, 9, 'splitter', 1, 'W', true), 
            cell(10, 11, 'mirror', 0, 'W', true),  
            cell(7, 11, 'gate_and', 1, 'W', true), 
            cell(7, 14, 'receiver', 0, 'C', true),

            cell(14, 9, 'mirror', 1, 'W', true),   
            cell(14, 12, 'mirror', 0, 'W', true),  
            cell(9, 10, 'emitter', 1, 'W', true),  
            cell(9, 12, 'mirror', 1, 'W', false),  
            wall(8, 12),
            cell(11, 12, 'gate_xor', 1, 'W', true),
            cell(11, 14, 'receiver', 0, 'B', true),
        ],
    },
];

export const TUTORIAL_LEVELS = STARTER_LEVELS;

export const TUTORIAL_MECHANICS: readonly string[] = [
    'Mirror',
    'Chained Mirrors',
    'One-Way Diode',
    'Beam Splitter',
    'Color Filter',
    'Prism',
    'RGB Mixing',
    'Portal A',
    'Portals A & B',
    'Fiber Bypass',
    'AND Gate',
    'OR Gate',
    'NOT Gate',
    'XOR Gate',
    'All Mechanics',
];
