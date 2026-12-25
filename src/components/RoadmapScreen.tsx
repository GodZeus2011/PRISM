import { useEffect, useMemo, useRef, useState } from 'react';
import { playDetent, playMutedKnock, unlockAudio } from '../audio';
import { CHAPTERS, isChapterUnlocked } from '../chapters';
import { isDevToolsEnabled } from '../devMode';
import { getPixelIcons } from '../pixelIcons';
import type { PrismProgress } from '../progress';
import {
  computeRoadmapLayout,
  hitTestRoadmapTarget,
  renderRoadmapCanvas,
  type RoadmapHoverTarget,
  type RoadmapLayout,
} from '../roadmapCanvas';
import { beamSpeedMultiplier, type PrismSettings } from '../settings';

interface RoadmapScreenProps {
  activeChapterIndex: number;
  progress: PrismProgress;
  settings: PrismSettings;
  onSelectChapter: (chapterIndex: number) => void;
  onSelectCampaignStage: (globalIndex: number) => void;
  onBackHome: () => void;
  onOpenSettings: () => void;
}

export function RoadmapScreen({
  activeChapterIndex,
  progress,
  settings,
  onSelectChapter,
  onSelectCampaignStage,
  onBackHome,
  onOpenSettings,
}: RoadmapScreenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<RoadmapLayout | null>(null);
  const hoverTargetRef = useRef<RoadmapHoverTarget>(null);
  const [cursorKind, setCursorKind] = useState<'default' | 'pointer' | 'not-allowed'>('default');
  const icons = useMemo(() => getPixelIcons(), []);

  const safeChapterIdx = Math.max(0, Math.min(CHAPTERS.length - 1, activeChapterIndex));
  const chapter = CHAPTERS[safeChapterIdx];
  const chapterUnlocked = isChapterUnlocked(chapter, progress, settings.unlockAll);
  const chapterCompletedCount = chapter.levels.filter((n) =>
    progress.completedCampaign.includes(n.id)
  ).length;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rebuild = () => {
      const rect = container.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const layout = computeRoadmapLayout(w, progress, safeChapterIdx, settings.unlockAll);
      layoutRef.current = layout;
      canvas.width = layout.width;
      canvas.height = layout.height;
    };

    rebuild();
    const ro = new ResizeObserver(rebuild);
    ro.observe(container);

    const speedMult = beamSpeedMultiplier(settings.beamSpeed);
    let rafId = 0;
    const loop = (timeMs: number) => {
      const layout = layoutRef.current;
      if (layout) {
        renderRoadmapCanvas(ctx, layout, hoverTargetRef.current, timeMs, speedMult, settings.showGrid);
      }
      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      ro.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [progress, safeChapterIdx, settings.beamSpeed, settings.showGrid, settings.unlockAll]);

  const switchChapter = (idx: number) => {
    unlockAudio();
    playDetent(2);
    hoverTargetRef.current = null;
    setCursorKind('default');
    onSelectChapter(idx);
    containerRef.current?.scrollTo({ top: 0 });
  };

  const getLocalCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const layout = layoutRef.current;
    if (!layout) return;
    const { x, y } = getLocalCoords(e);
    const hit = hitTestRoadmapTarget(layout, x, y);
    hoverTargetRef.current = hit;
    if (!hit) setCursorKind('default');
    else if (hit.kind === 'portal') setCursorKind('pointer');
    else setCursorKind(hit.cube.unlocked ? 'pointer' : 'not-allowed');
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const layout = layoutRef.current;
    if (!layout) return;
    const { x, y } = getLocalCoords(e);
    const hit = hitTestRoadmapTarget(layout, x, y);
    if (!hit) return;

    if (hit.kind === 'portal') {
      switchChapter(hit.nextChapterIndex);
      return;
    }

    if (hit.cube.unlocked) {
      onSelectCampaignStage(hit.cube.globalIndex);
    } else {
      playMutedKnock();
    }
  };

  const cursorClass =
    cursorKind === 'pointer'
      ? 'cursor-pointer'
      : cursorKind === 'not-allowed'
        ? 'cursor-not-allowed'
        : 'cursor-default';

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0d0f14] text-[#f2f5f9]">
      {/* Crisp Pixel-Bevel 56px Top Bar with Chapter Tabs */}
      <header className="solid-topbar flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="solid-ctrl flex items-center gap-2 text-[12px] font-bold whitespace-nowrap shrink-0"
          >
            <img src={icons.back} alt="" width={16} height={16} className="pixel-sprite h-4 w-4 shrink-0" />
            <span>Home</span>
          </button>

          {/* Crisp Pixel Chapter Tabs */}
          <div
            className="pixel-bevel flex items-center gap-1 bg-[#141821] p-0.5 shrink-0"
            role="tablist"
            aria-label="Campaign chapters"
          >
            {CHAPTERS.map((ch, idx) => {
              const active = idx === safeChapterIdx;
              const unlocked = isChapterUnlocked(ch, progress, settings.unlockAll);
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchChapter(idx)}
                  className={`font-pixel flex h-[30px] items-center gap-1.5 px-2.5 text-[10px] font-bold whitespace-nowrap shrink-0 ${
                    active
                      ? idx === 1
                        ? 'bg-[#c026d3] text-white'
                        : 'bg-[#3b82f6] text-white'
                      : 'bg-transparent text-[#a3b0c2] hover:text-[#f2f5f9]'
                  }`}
                >
                  {!unlocked && (
                    <img src={icons.lock} alt="" width={12} height={12} className="pixel-sprite h-3 w-3 shrink-0" />
                  )}
                  <span>{ch.shortLabel}</span>
                </button>
              );
            })}
          </div>

          <h1 className="font-pixel hidden md:block truncate text-[12px] font-bold text-[#f2f5f9]">
            {chapter.title}
          </h1>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <span
            className={`pixel-badge text-[10px] sm:text-[12px] font-bold whitespace-nowrap ${
              safeChapterIdx === 1 ? 'text-[#f042ff]' : 'text-[#22e584]'
            }`}
          >
            {chapterCompletedCount}/{chapter.levels.length} LIT
          </span>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="solid-ctrl-icon flex items-center justify-center"
          >
            <img src={icons.gear} alt="" width={16} height={16} className="pixel-sprite h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Locked-chapter banner when previewing Sector 02 before clearing S1-15 */}
      {!chapterUnlocked && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-b-2 border-[#2a3240] bg-[#141821] px-4 py-2 text-[10px] text-[#a3b0c2]">
          <span className="font-pixel">
            {isDevToolsEnabled()
              ? 'CLEAR SECTOR 01 STAGE 15 TO UNLOCK — OR ENABLE CREATOR UNLOCK ALL IN SETTINGS'
              : 'CLEAR SECTOR 01 STAGE 15 TO UNLOCK SECTOR 02'}
          </span>
          {isDevToolsEnabled() && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="solid-ctrl h-[28px] px-2.5 text-[10px] font-bold whitespace-nowrap shrink-0"
            >
              Settings
            </button>
          )}
        </div>
      )}

      {/* Interactive Optical Workbench Roadmap Canvas */}
      <main ref={containerRef} className="flex-1 overflow-y-auto bg-[#0d0f14]">
        <canvas
          ref={canvasRef}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            hoverTargetRef.current = null;
            setCursorKind('default');
          }}
          aria-label={`${chapter.title} optical roadmap`}
          className={`pixel-canvas block w-full ${cursorClass}`}
        />
      </main>
    </div>
  );
}
