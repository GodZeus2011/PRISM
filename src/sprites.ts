import { BEAM_HEX } from "./pieces";
import {
    buildFiberSprite,
    buildGateSprite,
    buildTrophyEmblem,
    buildVoidIcon,
} from './spriteLogic'
import { 
    BEAM_CORE_HEX,
    buildFilterSprite,
    buildFloorTile,
    buildPadlockSprite,
    buildPortalSprite,
    buildReceiverSprite,
    buildWallSprite,
    flipSpriteH,
    makeBuffer,
    px,
    rotateSpriteCW,
} from "./spritePrimitives";
import { BeamColor, Cell, Dir, PieceType, PortalChannel } from "./types";

function buildEmitterEast(color: BeamColor): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();
    const hex = BEAM_HEX[color];
    const core = BEAM_CORE_HEX[color];
    px(ctx, 2, 4, '#090b10', 18, 16);
    px(ctx, 3, 5, '#252c3d', 13, 14);
    px(ctx, 3, 5, '#46526e', 13, 12);
    px(ctx, 3, 5, '#3b455e', 2, 14);
    px(ctx, 3, 17, '#121620', 13, 2);
    px(ctx, 15, 7, '#8c6823', 4, 10);
    px(ctx, 15, 7, '#f2d179', 4, 2);
    px(ctx, 16, 9, '#c89d42', 6, 6);
    px(ctx, 19, 9, '#f2d179', 3, 1);
    for (const [rx, ry] of [[4, 6], [13, 6], [4, 16], [13, 16]]) px(ctx, rx, ry, '#7c8ba8');
    px(ctx, 7, 9, '#090b10', 6, 6);
    px(ctx, 8, 10, hex, 4, 4);
    px(ctx, 8, 10, core, 2, 2);
    px(ctx, 8, 10, '#ffffff', 1, 1);
    px(ctx, 20, 10, hex, 2, 4);
    px(ctx, 21, 11, core, 1, 2);
    return canvas;
}

function buildMirrorSlash(): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();
    for (let i = 0; i < 16; i++) {
        const x = 4 + i;
        const y = 19 - i;
        px(ctx, x + 1, y + 2, '#090b10', 2, 2);
        px(ctx, x, y + 1, '#263042', 2, 2);
        px(ctx, x, y, '#94a3b8', 2, 1);
        px(ctx, x , y - 1, '#ffffff', 1, 1);
    }
    px(ctx, 3, 18, '#c89d42', 3, 3); px(ctx, 3, 18, '#f2d179', 2, 1); 
    px(ctx, 18, 3, '#c89d42', 3, 3); px(ctx, 18, 3, '#f2d179', 2, 1); 
    return canvas
}

function buildOneWayDir0(): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();
    for (let i = 0; i < 16; i++) {
        const x = 4 + i;
        const y = 19 - i;
        px(ctx, x + 2, y + 2, '#090b10', 2, 1);
        px(ctx, x + 1, y + 1, '#334155', 2, 2);
        px(ctx, x, y, '#e2e8f0', 2, 1);
        px(ctx, x - 1, y - 1, '#38bdf8', 1, 1);
        if (i % 2 === 0) px(ctx, x - 2, y - 1, '#bae6fd', 1, 1);
    }
    for (const [rx, ry] of [[9, 17], [13, 13], [17, 9]]) px(ctx, rx, ry, '#f2d179', 1, 1);
    return canvas;
}

function buildSplitterSlash(): HTMLCanvasElement {
    const { ctx, canvas} = makeBuffer();
    for(let i = 0; i < 16; i++) {
        const x = 4 + i;
        const y = 19 - i;
        px(ctx, x, y, i % 2 === 0 ? '#e0f2fe' : '#38bdf8', 2, 1);
        if (i % 3 === 0) px(ctx, x, y - 1, '#ffffff', 1, 1);
        else px(ctx, x, y + 1, 'rgba(56, 189, 248, 0.45)', 1, 1);
    }
    px(ctx, 3, 18, '#8c6823', 4, 4); px(ctx, 3, 18, '#f2d179', 3, 1);
    px(ctx, 17, 2, '#8c6823', 4, 4); px(ctx, 17, 2, '#f2d179', 3, 1);
    return canvas;
}

function buildPrismEast(): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();
    for (let dx = 0; dx <= 15; dx++) {
        const x = 5 + dx;
        const halfH = Math.round(((15 - dx) * 8) / 15);
        const topY = 12 - halfH;
        const botY = 12 + halfH;
        px(ctx, x + 1, botY + 1, '#090b10', 1, 2);
        for (let y = topY; y <= botY; y++) {
            if (y === topY || y === botY || dx === 0) px(ctx, x, y, y === topY ? '#ffffff' : '#94a3b8');
            else px(ctx, x, y, (x + y) % 2 === 0 ? 'rgba(224,242,254,0.45)' : 'rgba(125,211,252,0.22)');
        }
    }
    for (const [bx, by] of [[4, 4], [4, 19], [19, 11]]) {
        px(ctx, bx, by, '#c89d42', 2, 2);
        px(ctx, bx, by, '#f2d179', 1, 1);
    }
    px(ctx, 10, 8, BEAM_HEX.R, 2, 2);
    px(ctx, 15, 11, BEAM_HEX.G, 2, 2);
    px(ctx, 10, 14, BEAM_HEX.B, 2, 2);
    return canvas;
}

export interface SpriteSheet {
    floor: HTMLCanvasElement;
    wall: HTMLCanvasElement;
    padlock: HTMLCanvasElement;
    emitters: Record<string, HTMLCanvasElement>;
    mirrors: [HTMLCanvasElement, HTMLCanvasElement];
    oneWays: HTMLCanvasElement[];
    splitters: [HTMLCanvasElement, HTMLCanvasElement];
    prisms: HTMLCanvasElement[];
    filters: Record<string, HTMLCanvasElement>;
    portals: Record<PortalChannel, HTMLCanvasElement[]>;
    receivers: Record<string, HTMLCanvasElement>;
    gates: Record<string, HTMLCanvasElement>;
    fibers: Record<string, HTMLCanvasElement>;
    trophyFrames: HTMLCanvasElement[];
    toolUrls: Record<PieceType, string>;
}

let cachedSheet: SpriteSheet | null = null;

export function buildSpriteSheet(): SpriteSheet {
    if (cachedSheet) return cachedSheet;

    const floor = buildFloorTile();
    const wall = buildWallSprite();
    const padlock = buildPadlockSprite();

    const emitters: Record<string, HTMLCanvasElement> = {};
    for (const color of ['W', 'R', 'G', 'B'] as const) {
        const east = buildEmitterEast(color);
        emitters[`${color}:0`] = rotateSpriteCW(east, 3);
        emitters[`${color}:1`] = east;
        emitters[`${color}:2`] = rotateSpriteCW(east, 1);
        emitters[`${color}:3`] = rotateSpriteCW(east, 2);
    }

    const mirrorSlash = buildMirrorSlash();
    const mirrors: [HTMLCanvasElement, HTMLCanvasElement] = [mirrorSlash, flipSpriteH(mirrorSlash)];

    const ow0 = buildOneWayDir0();
    const oneWays = [ow0, rotateSpriteCW(ow0, 1), rotateSpriteCW(ow0, 2), rotateSpriteCW(ow0, 3)];

    const splitSlash = buildSplitterSlash();
    const splitters: [HTMLCanvasElement, HTMLCanvasElement] = [splitSlash, flipSpriteH(splitSlash)];

    const prismEast = buildPrismEast();
    const prisms = [
        rotateSpriteCW(prismEast, 3),
        prismEast,
        rotateSpriteCW(prismEast, 1),
        rotateSpriteCW(prismEast, 2),
    ];

    const filters: Record<string, HTMLCanvasElement> = {};
    for (const color of ['R', 'G', 'B'] as const) filters[color] = buildFilterSprite(color);

    const channels: PortalChannel[] = ['A', 'B', 'C', 'D', 'E', 'F'];
    const portals = {} as Record<PortalChannel, HTMLCanvasElement[]>;
    for (const ch of channels) portals[ch] = [0, 1, 2, 3].map((f) => buildPortalSprite(ch, f));

    const receivers: Record<string, HTMLCanvasElement> = {};
    for (const color of ['W', 'R', 'G', 'B', 'C', 'M', 'Y'] as const) {
        receivers[`${color}:0`] = buildReceiverSprite(color, false);
        receivers[`${color}:1`] = buildReceiverSprite(color, true);
    }

    const gates: Record<string, HTMLCanvasElement> = {};
    const gateTypes = ['gate_and', 'gate_or', 'gate_not', 'gate_xor'] as const;
    for (const gt of gateTypes) {
        for (const d of [0, 1, 2, 3] as Dir[]) {
            gates[`${gt}:${d}:0`] = buildGateSprite(gt, d, false, 'W');
            for (const col of ['W', 'R', 'G', 'B', 'C', 'M', 'Y'] as BeamColor[]) {
                gates[`${gt}:${d}:1:${col}`] = buildGateSprite(gt, d, true, col);
            }
        }
    }

    const fibers: Record<string, HTMLCanvasElement> = {
        'straight:0': buildFiberSprite('straight', 0),
        'straight:1': buildFiberSprite('straight', 1),
        'corner:0': buildFiberSprite('corner', 0),
        'corner:1': buildFiberSprite('corner', 1),
        'corner:2': buildFiberSprite('corner', 2),
        'corner:3': buildFiberSprite('corner', 3),
    };

    const trophyFrames = [0, 1, 2, 3].map((f) => buildTrophyEmblem(f));
    const voidIcon = buildVoidIcon();

    const toolUrls: Record<PieceType, string> = {
        emitter: emitters['W:1'].toDataURL(),
        mirror: mirrors[0].toDataURL(),
        one_way: oneWays[0].toDataURL(),
        splitter: splitters[0].toDataURL(),
        prism: prisms[1].toDataURL(),
        filter: filters['R'].toDataURL(),
        gate_and: gates['gate_and:1:1:G'].toDataURL(),
        gate_or: gates['gate_or:1:1:C'].toDataURL(),
        gate_not: gates['gate_not:1:1:R'].toDataURL(),
        gate_xor: gates['gate_xor:1:1:Y'].toDataURL(),
        portal: portals.A[0].toDataURL(),
        fiber: fibers['corner:0'].toDataURL(),
        receiver: receivers['W:1'].toDataURL(),
        wall: wall.toDataURL(),
        void: voidIcon.toDataURL(),
    };

    cachedSheet = {
        floor, wall, padlock, emitters, mirrors, oneWays, splitters, prisms, filters, portals, receivers, gates, fibers, trophyFrames, toolUrls,};
    return cachedSheet;
}

export function getCellSprite(
    sheet: SpriteSheet,
    cell: Cell,
    satisfied: boolean,
    gateActive: boolean,
    gateColor: BeamColor | null,
    animFrame: number
    ): HTMLCanvasElement | null {
    switch (cell.type) {
        case 'void': return null;
        case 'wall': return sheet.wall;
        case 'emitter': return sheet.emitters[`${cell.color}:${cell.dir}`] ?? sheet.emitters['W:1'];
        case 'mirror': return sheet.mirrors[cell.dir % 2];
        case 'one_way': return sheet.oneWays[cell.dir % 4];
        case 'splitter': return sheet.splitters[cell.dir % 2];
        case 'prism': return sheet.prisms[cell.dir % 4];
        case 'filter': return sheet.filters[cell.color] ?? sheet.filters.R;
        case 'portal': return sheet.portals[cell.pairId ?? 'A'][animFrame % 4];
        case 'fiber': {
            const v = cell.variant === 'straight' ? 'straight' : 'corner';
            const d = v === 'straight' ? cell.dir % 2 : cell.dir % 4;
            return sheet.fibers[`${v}:${d}`];
        }
        case 'gate_and':
        case 'gate_or':
        case 'gate_not':
        case 'gate_xor': {
            if (gateActive) {
                return sheet.gates[`${cell.type}:${cell.dir}:1:${gateColor ?? 'W'}`]
                ?? sheet.gates[`${cell.type}:${cell.dir}:0`];
            }
            return sheet.gates[`${cell.type}:${cell.dir}:0`];
        }
        case 'receiver':
            return sheet.receivers[`${cell.color}:${satisfied ? 1 : 0}`] ?? sheet.receivers['W:0'];
    }
}
