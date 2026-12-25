import { useMemo } from 'react';
import { getPixelIcons } from '../pixelIcons';
import type { AppMode, LevelData } from '../types';

export interface StageOption {
  index: number;
  label: string;
  locked?: boolean;
}

interface TopBarProps {
  mode: AppMode;
  backLabel: string;
  stageOptions: readonly StageOption[];
  activeStageIndex: number;
  customPlayLevel: LevelData | null;
  boardLabel: string;
  litCount: number;
  totalReceivers: number;
  muted: boolean;
  onBack: () => void;
  onSelectStage: (idx: number) => void;
  onSwitchMode: (mode: 'play' | 'create') => void;
  onFitView: () => void;
  onReset: () => void;
  onOpenLoad: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

export function TopBar({
  mode,
  backLabel,
  stageOptions,
  activeStageIndex,
  customPlayLevel,
  boardLabel,
  litCount,
  totalReceivers,
  muted,
  onBack,
  onSelectStage,
  onSwitchMode,
  onFitView,
  onReset,
  onOpenLoad,
  onOpenSettings,
  onToggleMute,
}: TopBarProps) {
  const icons = useMemo(() => getPixelIcons(), []);

  return (
    <header className="solid-topbar flex shrink-0 items-center justify-between">
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onBack}
          title={`Back to ${backLabel}`}
          className="solid-ctrl flex items-center gap-2 text-[12px] font-bold whitespace-nowrap shrink-0"
        >
          <img src={icons.back} alt="" width={16} height={16} className="pixel-sprite h-4 w-4 shrink-0" />
          <span>{backLabel}</span>
        </button>

        <span className="font-pixel hidden md:inline text-[16px] font-bold tracking-[0.16em] text-[#f2f5f9] whitespace-nowrap shrink-0">
          PRISM
        </span>

        {mode === 'play' && (
          <select
            aria-label="Select optical stage"
            value={customPlayLevel ? 'custom' : String(activeStageIndex)}
            onChange={(e) => {
              if (e.target.value !== 'custom') onSelectStage(Number(e.target.value));
            }}
            className="solid-ctrl max-w-[160px] sm:max-w-[230px] truncate text-[10px] font-bold focus:border-[#3b82f6] focus:outline-none"
          >
            {customPlayLevel && <option value="custom">Shared: {customPlayLevel.title}</option>}
            {stageOptions.map((opt) => (
              <option
                key={opt.label}
                value={String(opt.index)}
                disabled={opt.locked}
                className="bg-[#171c24] text-[#f2f5f9]"
              >
                {opt.locked ? `${opt.label} (Locked)` : opt.label}
              </option>
            ))}
          </select>
        )}

        <div className="pixel-badge hidden xl:inline-flex gap-2 text-[10px] text-[#a3b0c2] whitespace-nowrap shrink-0">
          <span>{boardLabel}</span>
          {totalReceivers > 0 && (
            <>
              <span aria-hidden="true">|</span>
              <span className={litCount === totalReceivers ? 'text-[#22e584]' : 'text-[#f2f5f9]'}>
                {litCount}/{totalReceivers} LIT
              </span>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div
          className="pixel-bevel flex items-center gap-1 bg-[#141821] p-0.5 shrink-0"
          role="tablist"
          aria-label="Workspace mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'play'}
            onClick={() => onSwitchMode('play')}
            className={`font-pixel h-[30px] px-2.5 sm:px-3 text-[10px] font-bold whitespace-nowrap shrink-0 ${
              mode === 'play'
                ? 'bg-[#3b82f6] text-white'
                : 'bg-transparent text-[#a3b0c2] hover:text-[#f2f5f9]'
            }`}
          >
            Play
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'create' || mode === 'test'}
            onClick={() => onSwitchMode('create')}
            className={`font-pixel h-[30px] px-2.5 sm:px-3 text-[10px] font-bold whitespace-nowrap shrink-0 ${
              mode === 'create' || mode === 'test'
                ? 'bg-[#3b82f6] text-white'
                : 'bg-transparent text-[#a3b0c2] hover:text-[#f2f5f9]'
            }`}
          >
            Create
          </button>
        </div>

        <button
          type="button"
          onClick={onFitView}
          aria-label="Fit board to view"
          title="Fit View"
          className="solid-ctrl flex items-center gap-1.5 text-[10px] font-bold whitespace-nowrap shrink-0"
        >
          <img src={icons.fit} alt="" width={16} height={16} className="pixel-sprite h-4 w-4 shrink-0" />
          <span className="hidden md:inline">Fit</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label={mode === 'create' ? 'Clear board' : 'Reset stage'}
          title={mode === 'create' ? 'Clear board' : 'Reset stage'}
          className="solid-ctrl-icon flex items-center justify-center shrink-0"
        >
          <img src={icons.reset} alt="" width={16} height={16} className="pixel-sprite h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenLoad}
          className="solid-ctrl flex items-center gap-1.5 text-[10px] font-bold whitespace-nowrap shrink-0"
        >
          <img src={icons.share} alt="" width={16} height={16} className="pixel-sprite h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">Share</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          className="hidden sm:flex solid-ctrl-icon items-center justify-center shrink-0"
        >
          <img
            src={muted ? icons.soundOff : icons.soundOn}
            alt=""
            width={16}
            height={16}
            className="pixel-sprite h-4 w-4"
          />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Open settings"
          title="Settings"
          className="solid-ctrl-icon flex items-center justify-center shrink-0"
        >
          <img src={icons.gear} alt="" width={16} height={16} className="pixel-sprite h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
