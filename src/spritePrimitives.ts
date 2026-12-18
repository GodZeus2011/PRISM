import { BEAM_HEX } from "./pieces";
import type { BeamColor, PortalChannel } from "./types";

export const TILE_PX = 24;

export const BEAM_CORE_HEX: Record<BeamColor, string> = {
    R: '#ffc7d2',
    G: '#c2ffe0',
    B: '#c9e3ff',
    C: '#ccfcff',
    M: '#fccbff',
    Y: '#fff6bf',
    W: '#ffffff',
};

export const PORTAL_PALETTE: Record<
    PortalChannel,
    { main: string; bright: string; dark: string }
> = {
    A: { main: '#f59e0b', bright: '#fde68a', dark: '#78350f' },
    B: { main: '#06b6d4', bright: '#a5f3fc', dark: '#155e75' },
    C: { main: '#10b981', bright: '#a7f3d0', dark: '#065f46' },
    D: { main: '#e879f9', bright: '#f5d0fe', dark: '#701a75' },
    E: { main: '#fb7185', bright: '#fecdd3', dark: '#881337' },
    F: { main: '#60a5fa', bright: '#dbeafe', dark: '#1e3a8a' },
}

export function makeBuffer(w = TILE_PX, h = TILE_PX): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function px(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    color: string,
    w = 1,
    h = 1
): void {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function rotateSpriteCW(src: HTMLCanvasElement, steps: number): HTMLCanvasElement {
    const n = ((steps % 4) + 4) % 4;
    if (n === 0) return src;
    const { width: w, height: h } = src;
    const sData = src.getContext('2d')!.getImageData(0, 0, w, h).data;
    const { canvas: dst, ctx: dCtx } = makeBuffer(w, h);
    const dImg = dCtx.createImageData(w, h);
    const dData = dImg.data;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            let nx = x;
            let ny = y;
            if (n === 1) { nx = h - 1 - y; ny = x; }
            else if (n === 2) { nx = w - 1 - x; ny = h - 1 - y; }
            else if (n === 3) { nx = y; ny = w - 1 - x; }
            const si = (y * w + x) * 4;
            const di = (ny * w + nx) * 4;
            dData[di] = sData[si];
            dData[di + 1] = sData[si + 1];
            dData[di + 2] = sData[si + 2];
            dData[di + 3] = sData[si + 3];
        }
    }
    dCtx.putImageData(dImg, 0, 0);
    return dst;
}

export function flipSpriteH(src: HTMLCanvasElement): HTMLCanvasElement {
    const { width: w, height: h } = src;
    const sData = src.getContext('2d')!.getImageData(0, 0, w, h).data;
    const { canvas: dst, ctx: dCtx } = makeBuffer(w, h);
    const dImg = dCtx.createImageData(w, h);
    const dData = dImg.data;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const si = (y * w + x) * 4;
            const di = (y * w + (w - 1 - x)) * 4;
            dData[di] = sData[si];
            dData[di + 1] = sData[si + 1];
            dData[di + 2] = sData[si + 2];
            dData[di + 3] = sData[si + 3];
        }
    }
    dCtx.putImageData(dImg, 0, 0);
    return dst;
}

const FONT_3X5: Record<string, readonly string[]> = {
  R: ['110', '101', '110', '101', '101'],
  G: ['011', '100', '101', '101', '011'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  M: ['101', '111', '101', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  W: ['101', '101', '101', '111', '101'],
  A: ['010', '101', '111', '101', '101'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  '&': ['010', '101', '010', '101', '011'],
  '!': ['010', '010', '010', '000', '010'],
  '1': ['010', '110', '010', '010', '111'],
  '=': ['000', '111', '000', '111', '000'],
  '>': ['100', '010', '001', '010', '111'], 
};

export function drawPixelChar(
    ctx: CanvasRenderingContext2D,
    ch: string,
    ox: number,
    oy: number,
    color: string
): void {
    const rows = FONT_3X5[ch];
    if (!rows) return;
    for (let r = 0; r < rows.length; r++) {
        for (let c = 0; c < rows[r].length; c++) {
            if (rows[r][c] === '1') px(ctx, ox + c, oy + r, color);
        }
    }
}

export function buildFloorTile(): HTMLCanvasElement {
    const { canvas, ctx } = makeBuffer();
    px(ctx, 0, 0, '#151923', 24, 24);
    px(ctx, 0, 0, '#1e2433', 24, 1);
    px(ctx, 0, 0, '#1e2433', 1, 24);
    px(ctx, 0, 23, '#0b0e14', 24, 1);
    px(ctx, 23, 0, '#0b0e14', 1, 24);
    px(ctx, 2, 2, '#171c28', 20, 20);
    px(ctx, 2, 2, '#1c2230', 20, 1);
    px(ctx, 2, 2, '#1c2230', 1, 20);
    for (const [rx, ry] of [[3, 3], [20, 3], [3, 20], [20, 20]]) px(ctx, rx, ry, '#283044');
    return canvas;
}

export function buildWallSprite(): HTMLCanvasElement {
  const { canvas, ctx } = makeBuffer();
  px(ctx, 1, 1, '#090b10', 22, 22);
  px(ctx, 2, 2, '#1c2230', 20, 20);
  px(ctx, 2, 2, '#3d4760', 20, 2);
  px(ctx, 2, 2, '#323b52', 2, 20);
  px(ctx, 2, 20, '#0e1119', 20, 2);
  px(ctx, 20, 2, '#10141e', 2, 20);
  px(ctx, 5, 5, '#242b3d', 14, 14);
  px(ctx, 6, 6, '#181d2a', 12, 12);
  px(ctx, 6, 6, '#2d364c', 12, 1);
  px(ctx, 6, 6, '#283044', 1, 12);
  return canvas;
}

export function buildPadlockSprite(): HTMLCanvasElement {
  const { canvas, ctx } = makeBuffer(8, 8);
  px(ctx, 2, 0, '#090b10', 4, 4);
  px(ctx, 3, 1, '#f2d179', 2, 1);
  px(ctx, 2, 1, '#c89d42', 1, 2);
  px(ctx, 5, 1, '#c89d42', 1, 2);
  px(ctx, 1, 3, '#090b10', 6, 5);
  px(ctx, 2, 4, '#cbd5e1', 4, 3);
  px(ctx, 2, 4, '#f8fafc', 4, 1);
  px(ctx, 3, 5, '#1e293b', 2, 1);
  return canvas;
}

export function buildFilterSprite(color: BeamColor): HTMLCanvasElement {
  const { canvas, ctx } = makeBuffer();
  const hex = BEAM_HEX[color];
  const core = BEAM_CORE_HEX[color];
  px(ctx, 3, 3, '#090b10', 18, 18);
  px(ctx, 4, 4, '#2d364a', 16, 16);
  px(ctx, 4, 4, '#4b5875', 16, 1);
  px(ctx, 4, 4, '#4b5875', 1, 16);
  for (const [bx, by] of [[3, 5], [19, 5], [3, 17], [19, 17]]) {
    px(ctx, bx, by, '#c89d42', 2, 2);
    px(ctx, bx, by, '#f2d179', 1, 1);
  }
  px(ctx, 6, 6, '#0d1018', 12, 12);
  for (let y = 6; y < 18; y++) {
    for (let x = 6; x < 18; x++) {
      px(ctx, x, y, (x + y) % 2 === 0 ? hex : `${hex}66`);
    }
  }
  px(ctx, 7, 7, core, 2, 1);
  px(ctx, 7, 8, core, 1, 1);
  px(ctx, 10, 9, '#090b10', 5, 7);
  drawPixelChar(ctx, color, 11, 10, '#ffffff');
  return canvas;
}

export function buildPortalSprite(channel: PortalChannel, frame: number): HTMLCanvasElement {
  const { canvas, ctx } = makeBuffer();
  const pal = PORTAL_PALETTE[channel];
  px(ctx, 3, 4, '#090b10', 18, 16);
  px(ctx, 4, 3, '#090b10', 16, 18);
  px(ctx, 5, 4, '#2d3548', 14, 16);
  px(ctx, 4, 5, '#2d3548', 16, 14);
  px(ctx, 5, 4, '#4a556e', 14, 1);
  px(ctx, 6, 5, pal.dark, 12, 14);
  px(ctx, 5, 6, pal.dark, 14, 12);
  px(ctx, 7, 5, pal.main, 10, 1);
  px(ctx, 7, 18, pal.main, 10, 1);
  px(ctx, 5, 7, pal.main, 1, 10);
  px(ctx, 18, 7, pal.main, 1, 10);
  px(ctx, 6, 6, pal.main); px(ctx, 17, 6, pal.main); px(ctx, 6, 17, pal.main); px(ctx, 17, 17, pal.main);
  px(ctx, 7, 7, '#090b12', 10, 10);

  const orbit: ReadonlyArray<readonly [number, number]> = [
    [11, 4], [17, 7], [18, 11], [16, 16], [11, 18], [5, 16], [4, 11], [6, 6],
  ];
  const dirStep = channel.charCodeAt(0) % 2 === 0 ? 1 : 7;
  for (let s = 0; s < 2; s++) {
    const [sx, sy] = orbit[((frame + s * 4) * dirStep) % orbit.length];
    px(ctx, sx, sy, pal.bright, 2, 2);
  }
  drawPixelChar(ctx, channel, 11, 10, pal.bright);
  return canvas;
}

export function buildReceiverSprite(color: BeamColor, lit: boolean): HTMLCanvasElement {
  const { canvas, ctx } = makeBuffer();
  const hex = BEAM_HEX[color];
  const core = BEAM_CORE_HEX[color];
  px(ctx, 4, 3, '#090b10', 16, 18);
  px(ctx, 3, 4, '#090b10', 18, 16);
  px(ctx, 5, 4, '#2d3548', 14, 16);
  px(ctx, 4, 5, '#2d3548', 16, 14);
  px(ctx, 5, 4, '#4c5773', 14, 1);
  px(ctx, 6, 5, hex, 12, 14);
  px(ctx, 5, 6, hex, 14, 12);

  if (lit) {
    px(ctx, 7, 7, core, 10, 10);
    px(ctx, 8, 8, '#ffffff', 8, 8);
    for (const [fx, fy] of [[7, 7], [16, 7], [7, 16], [16, 16]]) px(ctx, fx, fy, hex);
    for (const [lx, ly] of [[2, 2], [20, 2], [2, 20], [20, 20]]) {
      px(ctx, lx, ly, hex, 2, 2);
      px(ctx, lx, ly, '#ffffff', 1, 1);
    }
    drawPixelChar(ctx, color, 11, 10, '#090b10');
  } else {
    px(ctx, 7, 7, '#111520', 10, 10);
    px(ctx, 8, 8, '#181e2e', 8, 8);
    px(ctx, 8, 8, '#252e45', 3, 2);
    for (const [lx, ly] of [[2, 2], [20, 2], [2, 20], [20, 20]]) px(ctx, lx, ly, '#1c2230', 2, 2);
    drawPixelChar(ctx, color, 11, 10, hex);
  }
  return canvas;
}
