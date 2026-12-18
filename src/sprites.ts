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

function buildOneWayBir0(): HTMLCanvasElement {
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