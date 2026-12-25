import {
  CHAPTERS,
  getGlobalStageIndex,
  isChapterStageUnlocked,
  isChapterUnlocked,
  type CampaignChapter,
  type CampaignNode,
  type ChapterPalette,
} from './chapters';
import { isDevToolsEnabled } from './devMode';
import type { PrismProgress } from './progress';
import { buildSpriteSheet } from './sprites';
import { makeBuffer, px, TILE_PX } from './spritePrimitives';

export interface CubeRect {
    localIndex: number;
    globalIndex: number;
    node: CampaignNode;
    cx: number;
    cy: number;
    x: number;
    y: number;
    size: number;
    unlocked: boolean;
    completed: boolean;
    isActive: boolean;
}

export interface PortalTarget {
  cx: number;
  cy: number;
  size: number;
  nextChapterIndex: number | null;
  nextChapterUnlocked: boolean;
  headline: string;
  subline: string;
}

export interface RoadmapLayout {
  width: number;
  height: number;
  isCompact: boolean;
  plaqueW: number;
  plaqueH: number;
  chapterIndex: number;
  chapter: CampaignChapter;
  chapterUnlocked: boolean;
  emitter: { x: number; y: number; dir: 1 | 2; size: number };
  cubes: CubeRect[];
  portal: PortalTarget;
}

export type RoadmapHoverTarget =
  | { kind: 'cube'; cube: CubeRect }
  | { kind: 'portal'; nextChapterIndex: number }
  | null;

type CubeVariant = 'completed' | 'active' | 'unlocked' | 'locked';

const cachedChapterCubes = new Map<string, Record<CubeVariant, HTMLCanvasElement>>();

const PIXEL_DIGITS: Record<string, readonly string[]> = {
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['.###.', '#...#', '....#', '..##.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['.###.', '#....', '####.', '#...#', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '#...#', '.###.'],
};

function drawCenteredCubeNumeral(
  ctx: CanvasRenderingContext2D,
  text: string,
  cubeX: number,
  cubeY: number,
  fg: string
): void {
  const pxSize = 2;
  const digitW = 5 * pxSize;
  const digitH = 7 * pxSize;
  const gap = 2;
  const totalW = text.length * digitW + Math.max(0, text.length - 1) * gap;
  const startX = cubeX + 12 + Math.floor((40 - totalW) / 2);
  const startY = cubeY + 24 + Math.floor((26 - digitH) / 2);

  const renderPass = (ox: number, oy: number, color: string) => {
    ctx.fillStyle = color;
    for (let i = 0; i < text.length; i++) {
      const bmp = PIXEL_DIGITS[text[i]];
      if (!bmp) continue;
      const dx = startX + i * (digitW + gap) + ox;
      for (let r = 0; r < bmp.length; r++) {
        const row = bmp[r];
        for (let c = 0; c < row.length; c++) {
          if (row[c] === '#') {
            ctx.fillRect(dx + c * pxSize, startY + r * pxSize + oy, pxSize, pxSize);
          }
        }
      }
    }
  };

  renderPass(2, 2, '#090b10');
  renderPass(0, 0, fg);
}

function drawBevelPlaque(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  borderColor = '#2a3240'
): void {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);

  ctx.fillStyle = borderColor;
  ctx.fillRect(rx, ry, rw, rh);
  ctx.fillStyle = '#141821';
  ctx.fillRect(rx + 2, ry + 2, rw - 4, rh - 4);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(rx + 2, ry + 2, rw - 4, 2);
  ctx.fillRect(rx + 2, ry + 2, 2, rh - 4);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(rx + 2, ry + rh - 4, rw - 4, 2);
  ctx.fillRect(rx + rw - 4, ry + 2, 2, rh - 4);
}

function getCubeSpritesForChapter(
  chpaterId: string,
  palette: ChapterPalette
): Record<CubeVariant, HTMLCanvasElement> {
  const existing = cachedChapterCubes.get(chpaterId);
  if (existing) return existing;

  const palettes: Record<
    CubeVariant,
    { top: string; topHi: string; front: string; frontDark: string; rim: string; core: string; rivet: string }
  > = {
    completed: palette.cubeDone,
    active: {
      top: '#3898ff', topHi: '#bae6fd', front: '#1a2f55', frontDark: '#12203b',
      rim: '#00f0ff', core: '#24457c', rivet: '#bae6fd',
    },
    unlocked: {
      top: '#3b82f6', topHi: '#93c5fd', front: '#1a2a47', frontDark: '#131f36',
      rim: '#60a5fa', core: '#21365c', rivet: '#93c5fd',
    },
    locked: {
      top: '#283040', topHi: '#3d485e', front: '#171c24', frontDark: '#10141b',
      rim: '#2a3240', core: '#131720', rivet: '#475569',
    },
  };

  const out = {} as Record<CubeVariant, HTMLCanvasElement>;
  (Object.keys(palettes) as CubeVariant[]).forEach((variant) => {
    const p = palettes[variant];
    const { canvas, ctx } = makeBuffer(32, 32);
    px(ctx, 2, 1, '#090b10', 28, 30);
    px(ctx, 1, 2, '#090b10', 30, 28);
    px(ctx, 3, 2, p.topHi, 26, 2);
    px(ctx, 2, 4, p.top, 28, 4);
    px(ctx, 2, 8, p.rim, 28, 1);
    px(ctx, 2, 9, p.front, 28, 20);
    px(ctx, 2, 9, p.rim, 1, 20);
    px(ctx, 29, 9, p.frontDark, 1, 20);
    px(ctx, 2, 28, p.frontDark, 28, 2);
    px(ctx, 5, 11, '#090b10', 22, 15);
    px(ctx, 6, 12, p.core, 20, 13);
    px(ctx, 6, 12, p.rim, 20, 1);
    px(ctx, 6, 12, p.rim, 1, 13);
    px(ctx, 3, 10, p.rivet); px(ctx, 28, 10, p.rivet);
    px(ctx, 3, 27, p.rivet); px(ctx, 28, 27, p.rivet);
    out[variant] = canvas;
  });

  cachedChapterCubes.set(chpaterId, out);
  return out;
}

export function computeRoadmapLayout(
  viewW: number,
  progress: PrismProgress,
  chapterIndex = 0,
  unlockAll = false
): RoadmapLayout {
  const safeChapterIdx = Math.max(0, Math.min(CHAPTERS.length - 1, chapterIndex));
  const chapter = CHAPTERS[safeChapterIdx];
  const chapterUnlocked = isChapterUnlocked(chapter, progress, unlockAll);

  const isCompact = viewW < 760;
  const maxCols = isCompact ? 3 : 5;
  const cols = Math.min(maxCols, Math.max(1, chapter.levels.length));
  const cubeSize = 64;
  const padX = isCompact ? 64 : 124;
  const padTop = isCompact ? 112 : 76;
  const rowGap = isCompact ? 164 : 172;
  const usableW = Math.max(isCompact ? 320 : 740, Math.min(viewW, 1080));
  const colStep = maxCols > 1 ? Math.floor((usableW - padX * 2) / (maxCols - 1)) : 0;
  const rowSpanW = (cols - 1) * colStep;
  const offsetX = Math.max(padX, Math.floor((viewW - rowSpanW) / 2));
  const plaqueW = isCompact
    ? Math.max(96, Math.min(136, colStep - 8))
    : Math.max(132, Math.min(160, colStep - 12));
  const plaqueH = 42;

  const nextActiveLocalIdx = chapter.levels.findIndex(
    (node, localIdx) =>
      isChapterStageUnlocked(chapter, localIdx, progress, unlockAll) &&
      !progress.completedCampaign.includes(node.id)
  );

  const cubes: CubeRect[] = chapter.levels.map((node, localIndex) => {
    const row = Math.floor(localIndex / maxCols);
    const rawCol = localIndex % maxCols;
    const col = row % 2 === 0 ? rawCol : maxCols - 1 - rawCol;
    const cx = offsetX + col * colStep;
    const cy = padTop + row * rowGap;
    const completed = progress.completedCampaign.includes(node.id);
    const unlocked = isChapterStageUnlocked(chapter, localIndex, progress, unlockAll);
    return {
      localIndex,
      globalIndex: getGlobalStageIndex(safeChapterIdx, localIndex),
      node,
      cx,
      cy,
      x: Math.round(cx - cubeSize / 2),
      y: Math.round(cy - cubeSize / 2),
      size: cubeSize,
      unlocked,
      completed,
      isActive: localIndex === nextActiveLocalIdx,
    };
  });

  const first = cubes[0];
  const last = cubes[cubes.length - 1];
  const emitterSize = 48;
  const emitter = isCompact
    ? { x: Math.round(first.cx - emitterSize / 2), y: Math.max(16, first.y - 68), dir: 2 as const, size: emitterSize }
    : { x: Math.max(16, first.x - 84), y: Math.round(first.cy - emitterSize / 2), dir: 1 as const, size: emitterSize };

  const nextChapterIndex = safeChapterIdx + 1 < CHAPTERS.length ? safeChapterIdx + 1 : null;
  const nextChapter = nextChapterIndex !== null ? CHAPTERS[nextChapterIndex] : null;
  const nextChapterUnlocked = nextChapter
    ? isChapterUnlocked(nextChapter, progress, unlockAll)
    : false;

  const portal: PortalTarget = nextChapter
    ? {
        cx: last.cx,
        cy: last.cy + 148,
        size: 56,
        nextChapterIndex,
        nextChapterUnlocked,
        headline: nextChapterUnlocked
          ? `ENTER ${nextChapter.title.toUpperCase()}`
          : `${nextChapter.title.toUpperCase()}`,
        subline: nextChapterUnlocked
          ? `CLICK PORTAL — ${nextChapter.levels.length} STAGES READY`
          : 'CLICK TO PREVIEW (CLEAR STAGE 15)',
      }
    : {
        cx: last.cx,
        cy: last.cy + 148,
        size: 56,
        nextChapterIndex: null,
        nextChapterUnlocked: false,
        headline: isDevToolsEnabled()
          ? `SECTOR 0${CHAPTERS.length + 1} — EXPANSION PORTAL`
          : `SECTOR 0${CHAPTERS.length + 1} — COMING SOON`,
        subline: isDevToolsEnabled()
          ? 'APPEND STAGES IN SRC/CHAPTERS'
          : 'NEW STAGES IN DEVELOPMENT',
      };

  return {
    width: Math.max(viewW, usableW),
    height: portal.cy + 104,
    isCompact,
    plaqueW,
    plaqueH,
    chapterIndex: safeChapterIdx,
    chapter,
    chapterUnlocked,
    emitter,
    cubes,
    portal,
  };
}

function drawPathSegment(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  state: 'completed' | 'active' | 'locked' | 'dashed',
  palette: ChapterPalette,
  timeMs: number,
  speedMult: number
): void {
  const horiz = Math.abs(y2 - y1) < 2;
  const minX = Math.min(x1, x2);
  const maxX = Math.max(x1, x2);
  const minY = Math.min(y1, y2);
  const maxY = Math.max(y1, y2);

  if (state === 'locked') {
    if (horiz) {
      ctx.fillStyle = '#090b10'; ctx.fillRect(minX, y1 - 4, maxX - minX, 8);
      ctx.fillStyle = '#242a38'; ctx.fillRect(minX, y1 - 3, maxX - minX, 6);
      ctx.fillStyle = '#171c24'; ctx.fillRect(minX, y1 - 1, maxX - minX, 2);
    } else {
      ctx.fillStyle = '#090b10'; ctx.fillRect(x1 - 4, minY, 8, maxY - minY);
      ctx.fillStyle = '#242a38'; ctx.fillRect(x1 - 3, minY, 6, maxY - minY);
      ctx.fillStyle = '#171c24'; ctx.fillRect(x1 - 1, minY, 2, maxY - minY) ;
    }
    return;
  }

  if (state === 'dashed') {
    const dashLen = 8;
    const gap = 8;
    ctx.fillStyle = '#3898ff';
    for (let y = minY; y < maxY; y += dashLen + gap) {
      ctx.fillRect(x1 - 2, y, 4, Math.min(dashLen, maxY - y));
    }
    return;
  }

  const sheath = state === 'completed' ? palette.beamDone : '#3898ff';
  const core = state === 'completed' ? palette.beamDoneCore : '#00f0ff';

  const pulseOffset = Math.floor((timeMs * 0.085 * speedMult) % 24);

  if (horiz) {
    const len = maxX - minX;
    ctx.fillStyle = sheath; ctx.fillRect(minX, y1 - 3, len, 6);
    ctx.fillStyle = core; ctx.fillRect(minX, y1 - 1, len, 2);
    const forward = x2 >= x1;
    ctx.fillStyle = '#ffffff';
    for (let d = pulseOffset; d < len; d += 24) {
      const pxX = forward ? minX + d : maxX - 4 - d;
      ctx.fillRect(pxX, y1 - 1, 4, 2);
    }
  } else {
    const len = maxY - minY;
    ctx.fillStyle = sheath; ctx.fillRect(x1 - 3, minY, 6, len);
    ctx.fillStyle = core; ctx.fillRect(x1 - 1, minY, 2, len);
    const forward = y2 >= y1;
    ctx.fillStyle = '#ffffff';
    for (let d = pulseOffset; d < len; d += 24) {
      const pxY = forward ? minY + d : maxY - 4 - d;
      ctx.fillRect(x1 - 1, pxY, 2, 4);
    }
  }
}

function drawPortalEntrySpark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  phase: number,
  active: boolean,
  accentHex: string
): void {
  const outer = active ? accentHex : '#3898ff';
  const mid = active ? '#ffffff' : '#bae6fd';
  ctx.fillStyle = outer;
  if (phase % 2 === 0) {
    ctx.fillRect(cx - 6, cy - 1, 12, 2);
    ctx.fillRect(cx - 1, cy - 6, 2, 12);
  } else {
    ctx.fillRect(cx - 6, cy - 6, 2, 2);
    ctx.fillRect(cx + 4, cy - 6, 2, 2);
    ctx.fillRect(cx - 6, cy + 4, 2, 2);
    ctx.fillRect(cx + 4, cy + 4, 2, 2);
  }
  ctx.fillStyle = mid;
  ctx.fillRect(cx - 2, cy - 2, 4, 4);
}

export function renderRoadmapCanvas(
  ctx: CanvasRenderingContext2D,
  layout: RoadmapLayout,
  hoverTarget: RoadmapHoverTarget,
  timeMs: number,
  speedMult: number,
  showGrid: boolean
): void {
  const sheet = buildSpriteSheet();
  const { palette } = layout.chapter;
  const cubeSprites = getCubeSpritesForChapter(layout.chapter.id, palette);
  const tilePx = TILE_PX * 2;

  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#0d0f14';
  ctx.fillRect(0, 0, layout.width, layout.height);

  if (showGrid) {
    ctx.globalAlpha = 0.45;
    for (let y = 0; y < layout.height; y += tilePx) {
      for (let x = 0; x < layout.width; x += tilePx) {
        ctx.drawImage(sheet.floor, x, y, tilePx, tilePx);
      }
    }
    ctx.globalAlpha = 1;
  }

  const first = layout.cubes[0];
  const emCx = layout.emitter.x + Math.floor(layout.emitter.size / 2);
  const emCy = layout.emitter.y + Math.floor(layout.emitter.size / 2);
  drawPathSegment(
    ctx,
    emCx,
    emCy,
    first.cx,
    first.cy,
    first.completed ? 'completed' : first.unlocked ? 'active' : 'locked',
    palette,
    timeMs,
    speedMult
  );

  for (let i = 0; i < layout.cubes.length - 1; i++) {
    const a = layout.cubes[i];
    const b = layout.cubes[i + 1];
    const segState =
      a.completed && b.completed ? 'completed' : b.unlocked ? 'active' : 'locked';
    drawPathSegment(ctx, a.cx, a.cy, b.cx, b.cy, segState, palette, timeMs, speedMult);
  }

  const last = layout.cubes[layout.cubes.length - 1];
  const portalEntryY = Math.round(layout.portal.cy - layout.portal.size / 2 + 4);
  drawPathSegment(
    ctx,
    last.cx,
    last.cy + 28,
    layout.portal.cx,
    portalEntryY,
    last.completed || layout.portal.nextChapterUnlocked ? 'active' : 'dashed',
    palette,
    timeMs,
    speedMult
  );

  const emitterSprite = sheet.emitters[`W:${layout.emitter.dir}`];
  ctx.drawImage(
    emitterSprite,
    layout.emitter.x,
    layout.emitter.y,
    layout.emitter.size,
    layout.emitter.size
  );

  const sparkPhase = Math.floor((timeMs * speedMult) / 220) % 2;
  const pulseOut = Math.floor((timeMs * speedMult) / 360) % 2 === 0 ? 4 : 8;
  const hoverCubeIdx = hoverTarget?.kind === 'cube' ? hoverTarget.cube.localIndex : null;

  for (const cube of layout.cubes) {
    const variant: CubeVariant = cube.completed
      ? 'completed'
      : cube.isActive
        ? 'active'
        : cube.unlocked
          ? 'unlocked'
          : 'locked';

    if (cube.isActive || (hoverCubeIdx === cube.localIndex && cube.unlocked)) {
      const pad = cube.isActive ? pulseOut : 4;
      const bx = cube.x - pad;
      const by = cube.y - pad;
      const bw = cube.size + pad * 2;
      const arm = 10;
      ctx.fillStyle = hoverCubeIdx === cube.localIndex ? '#ffffff' : '#00f0ff';
      ctx.fillRect(bx, by, arm, 2); ctx.fillRect(bx, by, 2, arm);
      ctx.fillRect(bx + bw - arm, by, arm, 2); ctx.fillRect(bx + bw - 2, by, 2, arm);
      ctx.fillRect(bx, by + bw - 2, arm, 2); ctx.fillRect(bx, by + bw - arm, 2, arm);
      ctx.fillRect(bx + bw - arm, by + bw - 2, arm, 2); ctx.fillRect(bx + bw - 2, by + bw - arm, 2, arm);
    }

    ctx.drawImage(cubeSprites[variant], cube.x, cube.y, cube.size, cube.size);

    drawCenteredCubeNumeral(
      ctx,
      cube.node.number,
      cube.x,
      cube.y,
      cube.unlocked ? '#ffffff' : '#6b7688'
    );

    if (cube.completed) {
      const cx = cube.x + cube.size - 14;
      const cy = cube.y + 4;
      ctx.fillStyle = '#090b10'; ctx.fillRect(cx - 1, cy - 1, 12, 12);
      ctx.fillStyle = palette.cubeDone.frontDark; ctx.fillRect(cx, cy, 10, 10);
      ctx.fillStyle = palette.accent;
      ctx.fillRect(cx + 2, cy + 5, 2, 2);
      ctx.fillRect(cx + 4, cy + 7, 2, 2);
      ctx.fillRect(cx + 6, cy + 4, 2, 3);
      ctx.fillRect(cx + 7, cy + 2, 2, 3);

      const sx = sparkPhase === 0 ? cube.x - 2 : cube.x + cube.size - 2;
      const sy = sparkPhase === 0 ? cube.y + 8 : cube.y + cube.size - 10;
      ctx.fillStyle = palette.cubeDone.topHi;
      ctx.fillRect(sx - 2, sy, 6, 2);
      ctx.fillRect(sx, sy - 2, 2, 6);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx, sy, 2, 2);
    } else if (!cube.unlocked) {
      ctx.drawImage(sheet.padlock, cube.x + cube.size - 20, cube.y + cube.size - 20, 16, 16);
    }

    const plaqueX = Math.round(cube.cx - layout.plaqueW / 2);
    const plaqueY = cube.y + cube.size + 8;
    drawBevelPlaque(ctx, plaqueX, plaqueY, layout.plaqueW, layout.plaqueH);

    const maxTextW = layout.plaqueW - 14;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 10px "Silkscreen", ui-monospace, monospace';
    ctx.fillStyle = cube.unlocked ? '#f2f5f9' : '#6b7688';
    ctx.fillText(cube.node.title, cube.cx, plaqueY + 14, maxTextW);

    ctx.font = '10px "Silkscreen", ui-monospace, monospace';
    ctx.fillStyle = cube.completed ? palette.accent : cube.unlocked ? '#a3b0c2' : '#4b5563';
    ctx.fillText(cube.node.mechanic, cube.cx, plaqueY + 29, maxTextW);
  }

  const portalFrame = Math.floor((timeMs * speedMult) / 280) % 4;
  const pX = Math.round(layout.portal.cx - layout.portal.size / 2);
  const pY = Math.round(layout.portal.cy - layout.portal.size / 2);
  const isPortalHovered = hoverTarget?.kind === 'portal';

  if (layout.portal.nextChapterIndex !== null && (isPortalHovered || layout.portal.nextChapterUnlocked)) {
    const pad = isPortalHovered ? 4 : pulseOut;
    const bx = pX - pad;
    const by = pY - pad;
    const bw = layout.portal.size + pad * 2;
    const arm = 10;
    ctx.fillStyle = isPortalHovered ? '#ffffff' : '#f042ff';
    ctx.fillRect(bx, by, arm, 2); ctx.fillRect(bx, by, 2, arm);
    ctx.fillRect(bx + bw - arm, by, arm, 2); ctx.fillRect(bx + bw - 2, by, 2, arm);
    ctx.fillRect(bx, by + bw - 2, arm, 2); ctx.fillRect(bx, by + bw - arm, 2, arm);
    ctx.fillRect(bx + bw - arm, by + bw - 2, arm, 2); ctx.fillRect(bx + bw - 2, by + bw - arm, 2, arm);
  }

  ctx.globalAlpha = layout.portal.nextChapterUnlocked || last.completed ? 1 : 0.78;
  ctx.drawImage(
    sheet.portals[palette.portalChannel][portalFrame],
    pX,
    pY,
    layout.portal.size,
    layout.portal.size
  );
  ctx.globalAlpha = 1;

  drawPortalEntrySpark(
    ctx,
    layout.portal.cx,
    portalEntryY,
    sparkPhase,
    last.completed || layout.portal.nextChapterUnlocked,
    layout.portal.nextChapterIndex !== null ? '#f042ff' : '#00f0ff'
  );

  const portalPlaqueW = 280;
  const portalPlaqueH = 42;
  const portalPlaqueX = Math.round(layout.portal.cx - portalPlaqueW / 2);
  const portalPlaqueY = pY + layout.portal.size + 8;
  drawBevelPlaque(
    ctx,
    portalPlaqueX,
    portalPlaqueY,
    portalPlaqueW,
    portalPlaqueH,
    isPortalHovered ? '#f042ff' : '#2a3240'
  );

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 10px "Silkscreen", ui-monospace, monospace';
  ctx.fillStyle =
    layout.portal.nextChapterUnlocked || isPortalHovered
      ? '#f5d0fe'
      : layout.portal.nextChapterIndex !== null
        ? '#f2f5f9'
        : '#94a3b8';
  ctx.fillText(layout.portal.headline, layout.portal.cx, portalPlaqueY + 14, portalPlaqueW - 16);
  ctx.font = '10px "Silkscreen", ui-monospace, monospace';
  ctx.fillStyle = layout.portal.nextChapterUnlocked ? '#f042ff' : '#94a3b8';
  ctx.fillText(layout.portal.subline, layout.portal.cx, portalPlaqueY + 29, portalPlaqueW - 16);
}

export function hitTestRoadmapTarget(
  layout: RoadmapLayout,
  x: number,
  y: number,
): RoadmapHoverTarget {
  for (const cube of layout.cubes) {
    const halfW = Math.max(cube.size / 2 + 6, layout.plaqueW / 2);
    if (
      x >= cube.cx - halfW &&
      x <= cube.cx + halfW &&
      y >= cube.y - 6 &&
      y <= cube.y + cube.size + 8 + layout.plaqueH
    ) {
      return { kind: 'cube', cube };
    }
  }

  if (layout.portal.nextChapterIndex !== null) {
    const pTop = layout.portal.cy - layout.portal.size / 2 - 8;
    const pBot = layout.portal.cy + layout.portal.size / 2 + 8 + 42;
    if (x >= layout.portal.cx - 140 && x <= layout.portal.cx + 140 && y >= pTop && y <= pBot) {
      return { kind: 'portal', nextChapterIndex: layout.portal.nextChapterIndex };
    }
  }

  return null;
}

export function hitTestRoadmapCube(layout: RoadmapLayout, x: number, y: number): CubeRect | null {
  const hit = hitTestRoadmapTarget(layout, x, y);
  return hit?.kind === 'cube' ? hit.cube : null;
}
