import { Rotate3D } from "lucide-react";
import { BEAM_HEX } from "./pieces";
import {
  drawPixelChar,
  makeBuffer,
  px,
  rotateSpriteCW,
} from './spritePrimitives';
import type { BeamColor, Dir, FiberVariant } from './types';

type GateType = 'gate_and' | 'gate_or' | 'gate_not' | 'gate_xor';

function buildGateHousingEast(isNot: boolean, activeHex: string | null): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();

    px(ctx, 3, 3, '#090b10', 17, 18);
    px(ctx, 4, 4, '#22293a', 15, 16);
    px(ctx, 4, 4, '#46526e', 15, 1);
    px(ctx, 4, 4, '#3c4760', 1, 16);
    px(ctx, 4, 19, '#121620', 15, 1);

    for (const [bx, by] of [[4, 4], [17, 4], [4, 18], [17, 18]]) {
        px(ctx, bx, by, '#c89d42', 2, 2);
        px(ctx, bx, by, '#f2d179', 1, 1);
    }

    if (isNot) {
        px(ctx, 1, 9, '#090b10', 3, 6);
        px(ctx, 2, 10, '#c89d42', 2, 4);
        px(ctx, 2, 11, '#38bdf8', 2, 2);
    } else {
        px(ctx, 9, 1, '#090b10', 6, 3);
        px(ctx, 10, 2, '#c89d42', 4, 2);
        px(ctx, 11, 2, '#38bdf8', 2, 2);

        px(ctx, 9, 20, '#090b10', 6, 3);
        px(ctx, 10, 20, '#c89d42', 4, 2);
        px(ctx, 11, 20, '#38bdf8', 2, 2);
    }

    px(ctx, 19, 8, '#090b10', 4, 8);
    px(ctx, 19, 9, '#c89d42', 3, 6);
    px(ctx, 19, 9, '#f2d179', 3, 1);
    px(ctx, 20, 10, activeHex ?? '#334155', 2, 4);
    if (activeHex) px(ctx, 21, 11, '#ffffff', 1, 2);

    px(ctx, 6, 6, '#121622', 11, 12);
    px(ctx, 6, 6, '#090b10', 11, 1);
    return canvas;
}

export function buildGateSprite(
    type: GateType,
    dir: Dir,
    active: boolean,
    color: BeamColor = 'W'
): HTMLCanvasElement {
    const activeHex = active ? BEAM_HEX[color] : null;
    const east = buildGateHousingEast(type === 'gate_not', activeHex);
    const rotSteps = dir === 0 ? 3 : dir === 1 ? 0 : dir === 2 ? 1 : 2;
    const rotated = rotateSpriteCW(east, rotSteps);
    const ctx = rotated.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;

    const symColor = active ? (activeHex ?? '#ffffff') : '#94a3b8';
    if (type === 'gate_and') {
        drawPixelChar(ctx, '&', 10, 9, symColor);
    } else if (type === 'gate_not') {
        drawPixelChar(ctx, '!', 10, 9, symColor);
    } else if (type === 'gate_or') {
        drawPixelChar(ctx, '>', 8, 9, symColor);
        drawPixelChar(ctx, '1', 12, 9, symColor);
    } else {
        drawPixelChar(ctx, '=', 8, 9, symColor);
        drawPixelChar(ctx, '1', 12, 9, symColor);
    }
    return rotated;
}

export function buildFiberSprite(variant: FiberVariant, dir: Dir): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();

    if (variant === 'straight') {
        px(ctx, 8, 0, '#090b10', 8, 24);
        px(ctx, 9, 0, '#2a3347', 6, 24);
        px(ctx, 7, 0, '#090b10', 10, 4);
        px(ctx, 8, 1, '#c89d42', 8, 2);
        px(ctx, 8, 1, '#f2d179', 3, 2);
        px(ctx, 7, 20, '#090b10', 10, 4);
        px(ctx, 8, 21, '#c89d42', 8, 2);
        px(ctx, 8, 21, '#f2d179', 3, 2);
        for (let y = 3; y < 21; y++) {
            px(ctx, 10, y, y % 2 === 0 ? '#7dd3fc' : '#38bdf8', 4, 1);
            px(ctx, 11, y, y % 3 === 0 ? '#ffffff' : '#e0f2fe', 1, 1);
        }
        return dir % 2 === 0 ? canvas : rotateSpriteCW(canvas, 1);
    }

    px(ctx, 8, 0, '#090b10', 8, 16);
    px(ctx, 8, 8, '#090b10', 16, 8);
    px(ctx, 9, 0, '#2a3347', 6, 15);
    px(ctx, 9, 9, '#2a3347', 15, 6);

    for (let i = 3; i <= 13; i++) {
        px(ctx, 10, i, i % 2 === 0 ? '#7dd3fc' : '#38bdf8', 4, 1);
    }
    for (let i = 10; i <= 20; i++) {
        px(ctx, i, 10, i % 2 === 0 ? '#7dd3fc' : '#38bdf8', 1, 4);
    }
    px(ctx, 11, 4, '#e0f2fe', 1, 8);
    px(ctx, 11, 11, '#ffffff', 9, 1);
    px(ctx, 7, 0, '#090b10', 10, 4);
    px(ctx, 8, 1, '#c89d42', 8, 2);
    px(ctx, 8, 1, '#f2d179', 3, 2);
    px(ctx, 20, 7, '#090b10', 4, 10);
    px(ctx, 21, 8, '#c89d42', 2, 8);
    px(ctx, 21, 8, '#f2d179', 2, 3);

    return rotateSpriteCW(canvas, dir);
}

export function buildVoidIcon(): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();
    px(ctx, 3, 3, '#090b10', 18, 18);
    px(ctx, 4, 4, '#0d0f14', 16, 16);
    for (let i = 4; i < 20; i += 2) {
        px(ctx, i, 4, '#475569');
        px(ctx, i, 19, '#475569');
        px(ctx, 4, i, '#475569');
        px(ctx, 19, i, '#475569');
    }
    return canvas;
}

export function buildTrophyEmblem(frame: number): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer(48, 48);

    px(ctx, 2, 23, '#ffffff', 12, 2);
    px(ctx, 32, 16, '#ff3b5c', 13, 2);
    px(ctx, 33, 20, '#ffe14d', 13, 2);
    px(ctx, 34, 23, '#22e584', 12, 2);
    px(ctx, 33, 26, '#00f0ff', 13, 2);
    px(ctx, 32, 30, '#3898ff', 13, 2);

    px(ctx, 12, 36, '#090b10', 24, 9);
    px(ctx, 13, 37, '#8c6823', 22, 3);
    px(ctx, 13, 37, '#f2d179', 22, 1);
    px(ctx, 15, 40, '#22293a', 18, 4);
    px(ctx, 15, 40, '#46526e', 18, 1);
    px(ctx, 11, 43, '#090b10', 26, 3);
    px(ctx, 12, 44, '#c89d42', 24, 1);

    for (let dy = 0; dy <= 28; dy++) {
        const y = 7 + dy;
        const halfW = Math.round((dy * 13) / 28);
        const lx = 24 - halfW;
        const rx = 24 + halfW;
        px(ctx, lx - 1, y, '#090b10');
        px(ctx, rx + 1, y, '#090b10');
        for (let x = lx; x <= rx; x++) {
            if (x === lx || dy === 28) px(ctx, x, y, '#f8fafc');
            else if (x === rx) px(ctx, x, y, '#94a3b8');
            else if (x < 24) px(ctx, x, y, (x + y) % 2 === 0 ? '#e0f2fe' : '#7dd3fc');
            else px(ctx, x, y, (x + y) % 2 === 0 ? '#38bdf8' : '#1e3a5f');
        }
    }

    px(ctx, 21, 21, '#ffffff', 6, 4);
    px(ctx, 22, 19, '#e0f2fe', 4, 8);

    const sparkles: ReadonlyArray<readonly [number, number, string]> = [
    [9, 10, '#ffe14d'],
    [37, 8, '#00f0ff'],
    [7, 32, '#ff3b5c'],
    [40, 36, '#22e584'],
    [23, 2, '#f042ff'],
    ];
    sparkles.forEach(([sx, sy, col], i) => {
        const on = (frame + i) % 2 === 0;
        if (on) {
            px(ctx, sx, sy - 1, col, 1, 3);
            px(ctx, sx - 1, sy, col, 3, 1);
            px(ctx, sx, sy, '#ffffff', 1, 1);
        } else {
            px(ctx, sx, sy, col, 1, 1);
        }
    });

    return canvas;
}