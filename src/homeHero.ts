import { buildSpriteSheet } from './sprites';
import { makeBuffer, px, TILE_PX } from './spritePrimitives';
import type { BeamColor } from './types';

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
    timeMs: number,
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

    if (showGrid) {
        ctx.globalAlpha = 0.45;
        for (let r = 0; r < totalRows; r++) {
            const ty = gridOriginY + r * tilePx;
            for (let c = 0; c < totalCols; c++) {
                const tx = gridOriginX + c * tilePx;
                ctx.drawImage(sheet.floor, tx, ty, tilePx, tilePx);
            }
        }
        ctx.globalAlpha = 1;
    }

    const centerCol = Math.floor(totalCols / 2);
    const centerRow = Math.floor(totalRows / 2);
    const maxHalfCols = Math.max(3, Math.floor((w / tilePx - 1) / 2));
    const maxHalfRows = Math.max(4, Math.floor((h / tilePx - 1) / 2));

    const desiredHalfCols = scale === 3 ? 5 : 6;
    const desiredHalfRows = scale === 3 ? 4 : 5;
    const halfCols = Math.min(maxHalfCols, Math.max(3, desiredHalfCols));
    const halfRows = Math.min(maxHalfRows, Math.max(4, desiredHalfRows));

    const left = centerCol - halfCols;
    const right = centerCol + halfCols;
    const top = centerRow - halfRows;
    const bot = centerRow + halfRows;
    const midX = centerCol;
    const midY = centerRow;

    const tileTopLeft = (col: number, row: number) => ({
        x: gridOriginX + col * tilePx,
        y: gridOriginY + row * tilePx,
    });
    const tileCenter = (col: number, row: number) => ({
        x: gridOriginX + col * tilePx + Math.floor(tilePx / 2),
        y: gridOriginY + row * tilePx + Math.floor(tilePx / 2),
    });

    const rawLegs: Array<{ from: GridPoint; to: GridPoint; portalEntry?: 'A'; portalExit?: 'B' }> = [
        { from: { col: midX, row: top }, to: { col: right, row: top } },
        { from: { col: right, row: top }, to: { col: right, row: midY }, portalEntry: 'A' },
        { from: { col: left, row: midY }, to: { col: left, row: bot }, portalExit: 'B' },
        { from: { col: left, row: bot }, to: { col: right, row: bot } },
        { from: { col: right, row: bot }, to: { col: right, row: midY }, portalEntry: 'A' },
        { from: { col: left, row: midY }, to: { col: left, row: top }, portalExit: 'B' },
        { from: { col: left, row: top }, to: { col: left + 1, row: top } },
    ];

    let totalDist = 0;
    const segments: OrthoSegment[] = rawLegs.map((leg) => {
        const lenTiles = Math.abs(leg.to.col - leg.from.col) + Math.abs(leg.to.row - leg.from.row);
        const seg: OrthoSegment = {
            ...leg,
            lenTiles,
            startDist: totalDist,
            endDist: totalDist + lenTiles,
        };
        totalDist += lenTiles;
        return seg;
    });

    const recColL = left + 1;
    const recColR = right - 1;
    const receivers = [
        { col: recColR, row: top, triggerDist: recColR - midX },
        { col: recColL, row: bot, triggerDist: segments[3].startDist + 1 },
        { col: recColR, row: bot, triggerDist: segments[3].endDist - 1 },
        { col: recColL, row: top, triggerDist: segments[6].endDist },
    ];

    const loopDurationMs = 5200 / Math.max(0.5, speedMult);
    const cycleFloat = timeMs / loopDurationMs;
    const wlIndex = Math.floor(cycleFloat) % WAVELENGTHS.length;
    const phase = cycleFloat - Math.floor(cycleFloat); 
    const wl = WAVELENGTHS[wlIndex];

    const isResetGap = phase > 0.94;
    const travelProgress = isResetGap ? 0 : Math.min(1, phase / 0.72);
    const headDist = travelProgress * totalDist;
    const pulsePx = Math.floor(timeMs * 0.1 * speedMult);
    const animFrame = Math.floor((timeMs * speedMult) / 220) % 4;

    const drawGuide = (p1: GridPoint, p2: GridPoint) => {
        const a = tileCenter(p1.col, p1.row);
        const b = tileCenter(p2.col, p2.row);
        ctx.fillStyle = '#141923';
        if (a.y === b.y) {
            ctx.fillRect(Math.min(a.x, b.x), a.y - 2, Math.abs(b.x - a.x), 4);
        } else {
            ctx.fillRect(a.x - 2, Math.min(a.y, b.y), 4, Math.abs(b.y - a.y));
        }
    };
    for (const seg of segments) drawGuide(seg.from, seg.to);

    let portalBurstIntensity = 0;
    if (!isResetGap && headDist > 0) {
        for (const seg of segments) {
            if (headDist <= seg.startDist) break;
            const frac = Math.min(1, (headDist - seg.startDist) / Math.max(1, seg.lenTiles));
            const a = tileCenter(seg.from.col, seg.from.row);
            const b = tileCenter(seg.to.col, seg.to.row);
            const curX = Math.round(a.x + (b.x - a.x) * frac);
            const curY = Math.round(a.y + (b.y - a.y) * frac);
            drawOrthoBeam(ctx, a.x, a.y, curX, curY, wl, scale, pulsePx);

            if (seg.portalEntry === 'A') {
                const delta = Math.abs(headDist - seg.endDist);
                if (delta < 1.6) {
                    portalBurstIntensity = Math.max(portalBurstIntensity, 1 - delta / 1.6);
                }
            }
        }
        if (phase >= 0.72) {
            portalBurstIntensity = Math.max(portalBurstIntensity, animFrame % 2 === 0 ? 0.55 : 0.25);
        }
    }

    const drawTileSprite = (sprite: HTMLCanvasElement, col: number, row: number) => {
        const { x, y } = tileTopLeft(col, row);
        ctx.drawImage(sprite, x, y, tilePx, tilePx);
    };

    drawTileSprite(sheet.mirrors[0], left, top);
    drawTileSprite(sheet.mirrors[1], right, top);
    drawTileSprite(sheet.mirrors[1], left, bot);
    drawTileSprite(sheet.mirrors[0], right, bot);

    console.log({
        mirror0: sheet.mirrors[0],
        mirror1: sheet.mirrors[1],
        portalA: sheet.portals.A[animFrame],
        portalB: sheet.portals.B[animFrame],
    });

    drawTileSprite(sheet.portals.A[animFrame], right, midY);
    drawTileSprite(sheet.portals.B[animFrame], left, midY);
    const pATop = tileTopLeft(right, midY);
    const pBTop = tileTopLeft(left, midY);
    const badgePx = 9 * Math.max(1, Math.floor(scale));
    ctx.drawImage(badges.A, pATop.x + tilePx - badgePx, pATop.y, badgePx, badgePx);
    ctx.drawImage(badges.B, pBTop.x, pBTop.y, badgePx, badgePx);

    for (const rec of receivers) {
        const lit = !isResetGap && headDist >= rec.triggerDist - 0.15;
        const spriteKey = `${wl.receiverColor}:${lit ? 1 : 0}`;
        drawTileSprite(sheet.receivers[spriteKey] ?? sheet.receivers['W:0'], rec.col, rec.row);
        if (lit) {
            const sinceLit = headDist - rec.triggerDist;
            if (sinceLit >= -0.15 && sinceLit < 1.4) {
                const c = tileCenter(rec.col, rec.row);
                drawPixelBurst(ctx, c.x, c.y, wl.spark, animFrame, 1 - Math.max(0, sinceLit) / 1.4);
            }
        }
    }

    drawTileSprite(emitters[wl.id], midX, top);

    if (portalBurstIntensity > 0) {
        const cA = tileCenter(right, midY);
        const cB = tileCenter(left, midY);
        drawPixelBurst(ctx, cA.x, cA.y, '#f59e0b', animFrame, portalBurstIntensity);
        drawPixelBurst(ctx, cB.x, cB.y, '#00f0ff', (animFrame + 1) % 4, portalBurstIntensity);
    }
}   