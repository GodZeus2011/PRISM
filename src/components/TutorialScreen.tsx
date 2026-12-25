import { useMemo } from 'react';
import { TUTORIAL_LEVELS, TUTORIAL_MECHANICS } from '../levels';
import { getPixelIcons } from '../pixelIcons';
import type { PrismProgress } from '../progress';

interface TutorialScreenProps {
  progress: PrismProgress;
  onSelectTutorialStage: (index: number) => void;
  onBackHome: () => void;
  onOpenSettings: () => void;
}

export function TutorialScreen({
  progress,
  onSelectTutorialStage,
  onBackHome,
  onOpenSettings,
}: TutorialScreenProps) {
  const icons = useMemo(() => getPixelIcons(), []);
  const completedCount = TUTORIAL_LEVELS.filter((_, i) =>
    progress.completedTutorial.includes(`t${String(i + 1).padStart(2, '0')}`)
  ).length;

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0d0f14] text-[#f2f5f9]">
      <header className="solid-topbar flex shrink-0 items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackHome}
            className="solid-ctrl flex items-center gap-2 text-[12px] font-bold whitespace-nowrap shrink-0"
          >
            <img src={icons.back} alt="" width={16} height={16} className="pixel-sprite h-4 w-4 shrink-0" />
            <span>Home</span>
          </button>
          <h1 className="font-pixel truncate text-[12px] sm:text-[16px] font-bold text-[#f2f5f9]">
            Tutorial Roadmap (01–15)
          </h1>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="pixel-badge hidden sm:inline-flex text-[12px] font-bold text-[#22e584] whitespace-nowrap">
            {completedCount}/{TUTORIAL_LEVELS.length} LIT
          </span>
          <button
            type="button"
            onClick={() => onSelectTutorialStage(0)}
            className="solid-accent flex items-center gap-2 text-[12px] font-bold whitespace-nowrap shrink-0"
          >
            <img src={icons.play} alt="" width={16} height={16} className="pixel-sprite h-4 w-4 shrink-0" />
            <span>Start 01</span>
          </button>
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

      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TUTORIAL_LEVELS.map((lvl, idx) => {
            const num = String(idx + 1).padStart(2, '0');
            const completed = progress.completedTutorial.includes(`t${num}`);
            const mechanic = TUTORIAL_MECHANICS[idx] ?? 'Optics';
            return (
              <button
                key={lvl.title}
                type="button"
                onClick={() => onSelectTutorialStage(idx)}
                className={`${
                  completed ? 'pixel-card-done' : 'pixel-card'
                } flex items-center justify-between gap-3 p-3.5 text-left`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`pixel-bevel font-pixel flex h-10 w-10 shrink-0 items-center justify-center text-[12px] font-bold ${
                      completed
                        ? 'border-[#22e584] bg-[#0f261b] text-[#22e584]'
                        : 'border-[#3898ff] bg-[#142038] text-[#60a5fa]'
                    }`}
                  >
                    {num}
                  </div>
                  <div className="min-w-0">
                    <div className="font-pixel truncate text-[12px] font-bold text-[#f2f5f9]">
                      {lvl.title.replace(/^\d+\.\s*/, '')}
                    </div>
                    <div className="font-pixel mt-1 flex items-center gap-2 text-[10px] text-[#a3b0c2]">
                      <span className="truncate">{mechanic}</span>
                      <span aria-hidden="true">|</span>
                      <span className="shrink-0">
                        {lvl.width}×{lvl.height}
                      </span>
                    </div>
                  </div>
                </div>
                <img
                  src={completed ? icons.check : icons.play}
                  alt=""
                  width={16}
                  height={16}
                  className="pixel-sprite h-4 w-4 shrink-0"
                />
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
