import { useState } from 'react';
import { RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import { isDevToolsEnabled } from '../devMode';
import type { BeamSpeed, PrismSettings } from '../settings';

interface SettingsModalProps {
  isOpen: boolean;
  settings: PrismSettings;
  onUpdateSettings: (patch: Partial<PrismSettings>) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

const SPEED_OPTIONS: ReadonlyArray<{ id: BeamSpeed; label: string }> = [
  { id: 'slow', label: 'Slow' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
];

export function SettingsModal({
  isOpen,
  settings,
  onUpdateSettings,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setConfirmReset(false);
    onClose();
  };

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="solid-modal flex w-full flex-col gap-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <h2 id="settings-modal-title" className="font-pixel text-sm font-bold text-[#f2f5f9]">
            Settings
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close settings"
            className="solid-ctrl-icon flex items-center justify-center text-[#a3b0c2] hover:text-[#f2f5f9]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Audio Mute + Volume */}
        <div className="flex flex-col gap-2 border-b border-[#2a3240] pb-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#f2f5f9]">Sound Effects</span>
            <button
              type="button"
              onClick={() => onUpdateSettings({ audioEnabled: !settings.audioEnabled })}
              className={`${
                settings.audioEnabled ? 'solid-accent' : 'solid-ctrl text-[#a3b0c2]'
              } flex items-center gap-1.5 text-xs font-semibold`}
            >
              {settings.audioEnabled ? (
                <Volume2 className="h-3.5 w-3.5" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" />
              )}
              <span>{settings.audioEnabled ? 'On' : 'Muted'}</span>
            </button>
          </div>
          <label className="flex items-center gap-3 text-xs text-[#a3b0c2]">
            <span className="w-14 shrink-0">Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(settings.volume * 100)}
              disabled={!settings.audioEnabled}
              onChange={(e) => onUpdateSettings({ volume: Number(e.target.value) / 100 })}
              className="flex-1 accent-[#3b82f6] disabled:opacity-40"
            />
            <span className="mono-code w-9 text-right text-[#f2f5f9]">
              {Math.round(settings.volume * 100)}%
            </span>
          </label>
        </div>

        {/* Photon Pulse Speed */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2a3240] pb-4">
          <span className="text-xs font-semibold text-[#f2f5f9]">Photon Pulse Speed</span>
          <div className="flex items-center gap-1">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateSettings({ beamSpeed: opt.id })}
                className={`solid-ctrl px-2.5 text-xs font-medium ${
                  settings.beamSpeed === opt.id ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Grid Lines Toggle */}
        <div className="flex items-center justify-between gap-3 border-b border-[#2a3240] pb-4">
          <div>
            <div className="text-xs font-semibold text-[#f2f5f9]">Grid Lines</div>
            <div className="text-[10px] text-[#a3b0c2]">Show bevelled laboratory floor tiles</div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateSettings({ showGrid: !settings.showGrid })}
            className={`${
              settings.showGrid ? 'solid-accent' : 'solid-ctrl text-[#a3b0c2]'
            } text-xs font-semibold`}
          >
            {settings.showGrid ? 'Shown' : 'Hidden'}
          </button>
        </div>

        {/* Creator Unlock All Stages Toggle (Dev Mode Only) */}
        {isDevToolsEnabled() && (
          <div className="flex items-center justify-between gap-3 border-b border-[#2a3240] pb-4">
            <div>
              <div className="text-xs font-semibold text-[#f042ff]">Creator Unlock All</div>
              <div className="text-[10px] text-[#a3b0c2]">Dev-only: unlock all chapters &amp; stages</div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateSettings({ unlockAll: !settings.unlockAll })}
              className={`${
                settings.unlockAll ? 'solid-success' : 'solid-ctrl text-[#a3b0c2]'
              } text-xs font-semibold`}
            >
              {settings.unlockAll ? 'Unlocked' : 'Normal'}
            </button>
          </div>
        )}

        {/* Controls Reference */}
        <div className="flex flex-col gap-1.5 border-b border-[#2a3240] pb-4 text-xs">
          <div className="font-semibold text-[#f2f5f9]">Controls Reference</div>
          <div className="grid grid-cols-[110px_1fr] gap-y-1 text-[#a3b0c2]">
            <span className="mono-code text-[#f2f5f9]">Tap / Click</span>
            <span>Rotate optical piece or cycle filter</span>
            <span className="mono-code text-[#f2f5f9]">Pinch / Ctrl+Scroll</span>
            <span>Zoom smoothly around cursor/fingers</span>
            <span className="mono-code text-[#f2f5f9]">2-Finger / Space</span>
            <span>Pan across large laboratory boards</span>
            <span className="mono-code text-[#f2f5f9]">Drag Piece</span>
            <span>Move existing piece live (Create mode)</span>
            <span className="mono-code text-[#f2f5f9]">Right-Click / Hold</span>
            <span>Instant erase (Create mode)</span>
          </div>
        </div>

        {/* Reset Progress */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold text-[#f2f5f9]">Campaign &amp; Tutorial Data</span>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="solid-danger flex items-center gap-1.5 text-xs font-semibold"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Progress</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="solid-ctrl text-xs font-medium text-[#a3b0c2]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="solid-danger text-xs font-semibold"
              >
                Confirm Reset
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
