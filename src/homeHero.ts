import { buildSpriteSheet } from './sprites';
import { makeBuffer, px, TILE_PX } from './spritePrimitives';
import type { BeamColor, Grid } from './types';
import { FunctionSquareIcon } from 'lucide-react';

interface LoopWavelength {
    id: 'W' | 'C' | 'M' | 'Y';
    sheath: string;
    core: string;
    spark: string;
    receiverColor: BeamColor;
}

const WAVELENGTHS: readonly LoopWavelength[] = [
  { id: 'W', sheath: '#d8e3f0', core: '#ffffff', spark: '#ffffff', receiverColor: 'W' },
  { id: 'C', sheath: '#00f0ff', core: '#d1fcff', spark: '#67e8f9', receiverColor: 'C' },
  { id: 'M', sheath: '#f042ff', core: '#fbd1ff', spark: '#f59eff', receiverColor: 'M' },
  { id: 'Y', sheath: '#ffae24', core: '#fff1b8', spark: '#ffd166', receiverColor: 'Y' },
] as const;

let cachedLoopEmitters: Record<LoopWavelength['id'], HTMLCanvasElement> | null = null;
let cachedPortalBadges: { A: HTMLCanvasElement; B: HTMLCanvasElement } | null = null;

function getLoopEmitters(): Record<LoopWavelength['id'], HTMLCanvasElement> {
    if (cachedLoopEmitters) return cachedLoopEmitters;
    const out = {} as Record<LoopWavelength['id'], HTMLCanvasElement>;
    for (const wl of WAVELENGTHS) {
        const { canvas, ctx } = makeBuffer();
        px(ctx, 2, 4, '#090b10', 18, 16);
        px(ctx, 3, 5, '#252c3d', 13, 14);
        px(ctx, 3, 5, '#46526e', 13, 2);
        px(ctx, 3, 5, '#3b455e', 2, 14);
        px(ctx, 3, 17, '#121620', 13, 2);
        px(ctx, 15, 7, '#8c6823', 4, 10);
        px(ctx, 15, 7, '#f2d179', 4, 2);
        px(ctx, 16, 9, '#c89d42', 6, 6);
        px(ctx, 19, 9, '#f2d179', 3, 1);
        for (const [rx, ry] of [[4, 6], [13, 6], [4, 16], [13, 16]]) px(ctx, rx, ry, '#7c8ba8');
        px(ctx, 7, 9, '#090b10', 6, 6);
        px(ctx, 8, 10, wl.sheath, 4, 4);
        px(ctx, 8, 10, wl.core, 2, 2);
        px(ctx, 8, 10, '#ffffff', 1, 1);
        px(ctx, 20, 10, wl.sheath, 2, 4);
        px(ctx, 21, 11, wl.core, 1, 2);
        out[wl.id] = canvas;
    }
    cachedLoopEmitters = out;
    return out;
}

function getPortalBadges(): { A: HTMLCanvasElement; B: HTMLCanvasElement } {
    if (cachedPortalBadges) return cachedPortalBadges;
    const buildBadge = (glyph: readonly string[], accent: string) => {
        const { canvas, ctx } = makeBuffer(9, 9);
        px(ctx, 0, 0, '#090b10', 9, 9);
        px(ctx, 1, 1, '#141821', 7, 7);
        for (let y = 0; y < glyph.length; y++) {
            for (let x = 0; x < glyph[y].length; x++) {
                if (glyph[y][x] === '#') px(ctx, 2 + x, 2 + y, accent);
            }
        }
        return canvas;
    };
    cachedPortalBadges = {
        A: buildBadge(['.###.', '#...#', '#####', '#...#', '#...#'], '#f59e0b'),
        B: buildBadge(['####.', '#...#', '####.', '#...#', '####.'], '#06b6d4'),
    };
    return cachedPortalBadges;
}

interface GridPoint {
  col: number;
  row: number;
}

interface OrthoSegment {
    from: GridPoint;
    to: GridPoint;
    lenTiles: number;
    startDist: number;
    endDist: number;
    portalEntry?: 'A';
    portalExit?: 'B';
}

function drawOrthoBeam(
    ctx: CanvasRenderingContext2D,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    wl: LoopWavelength,
    scale: number,
    pulsePx: number
): void {
    const horiz = y1 === y2;
    const sheath = scale * 2;
    const core = Math.max(2, scale);
    const halfS = Math.floor(sheath / 2);
    const halfC = Math.floor(core / 2);
    const stride = Math.max(16, scale * 10);

    if (horiz) {
        const minX = Math.min(x1, x2);
        const len = Math.abs(x2 - x1);
        if (len <= 0) return;
        ctx.fillStyle = wl.sheath;
        ctx.fillRect(minX, y1 - halfS, len, sheath);
        ctx.fillStyle = wl.core;
        ctx.fillRect(minX, y1 - halfC, len, core);
        const forward = x2 >= x1;
        ctx.fillStyle = '#ffffff';
        for (let d = pulsePx % stride; d < len; d += stride) {
            const pxX = forward ? minX + d : minX + len - 2 - d;
            ctx.fillRect(pxX, y1 - 1, 2, 2);
        }
    } else {
        const minY = Math.min(y1, y2);
        const len = Math.abs(y2 - y1);
        if (len <= 0) return;
        ctx.fillStyle = wl.sheath;
        ctx.fillRect(x1 - halfS, minY, sheath, len);
        ctx.fillStyle = wl.core;
        ctx.fillRect(x1 - halfC, minY, core, len);
        const forward = y2 >= y1;
        ctx.fillStyle = '#ffffff';
        for (let d = pulsePx % stride; d < len; d += stride) {
            const pxY = forward ? minY + d : minY + len - 2 - d;
            ctx.fillRect(x1 - 1, pxY, 2, 2);
        }
    }
}

function drawPixelBurst(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    color: string,
    phase: number,
    intensity: number
): void {
    if (intensity <= 0) return;
    const spread = Math.round(4 + (1 - intensity) * 8);
    ctx.fillStyle = color;
    if (phase % 2 === 0) {
        ctx.fillRect(cx - spread, cy - 1, spread * 2, 2);
        ctx.fillRect(cx - 1, cy - spread, 2, spread * 2);
    } else {
        ctx.fillRect(cx - spread, cy - spread, 2, 2);
        ctx.fillRect(cx + spread - 2, cy - spread, 2, 2);
        ctx.fillRect(cx - spread, cy + spread - 2, 2, 2);
        ctx.fillRect(cx + spread - 2, cy + spread - 2, 2, 2);
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 2, cy - 2, 4, 4);
}

export function renderHomeHero(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    timesMs: number,
    speedMult: number,
    showGrid: boolean
): void {
    const sheet = buildSpriteSheet();
    const emitters = getLoopEmitters();
    const badges = getPortalBadges();

    const scale = w >= 1220 && h >= 820 ? 3 : 2;
    const tilePx = TILE_PX * scale;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#0d0f14';
    ctx.fillRect(0, 0, w, h);

    const totalCols = Math.max(7, Math.floor(w / tilePx) + 2);
    const totalRows = Math.max(9, Math.floor(h / tilePx) + 2);
    const gridOriginX = Math.floor((w - totalCols * tilePx) / 2);
    const gridOriginY = Math.floor((h - totalRows * tilePx) / 2);

    
}   