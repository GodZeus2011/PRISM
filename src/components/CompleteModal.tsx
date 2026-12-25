import { useEffect, useRef } from 'react';
import { Check, Copy, Link2, RotateCcw, X } from 'lucide-react';
import { buildSpriteSheet } from '../sprites';
import type { AppMode } from '../types';

interface CompleteModalProps {
  isOpen: boolean;
  mode: AppMode;
  stageTitle: string;
  moves: number;
  elapsedSec: number;
  litCount: number;
  totalReceivers: number;
  hasNextStarter: boolean;
  copiedKind: 'link' | 'code' | null;
  onNextPuzzle: () => void;
  onReplay: () => void;
  onCopyShare: (kind: 'link' | 'code') => void;
  onClose: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CompleteModal({
  isOpen,
  mode,
  stageTitle,
  moves,
  elapsedSec,
  litCount,
  totalReceivers,
  hasNextStarter,
  copiedKind,
  onNextPuzzle,
  onReplay,
  onCopyShare,
  onClose,
}: CompleteModalProps) {
  const trophyCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const canvas = trophyCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { trophyFrames } = buildSpriteSheet();

    let rafId = 0;
    const render = (timeMs: number) => {
      const frame = Math.floor(timeMs / 240) % trophyFrames.length;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 48, 48);
      ctx.drawImage(trophyFrames[frame], 0, 0);
      rafId = window.requestAnimationFrame(render);
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complete-modal-title"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="solid-modal relative flex w-full flex-col gap-4 text-center">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close completion dialog"
          className="solid-ctrl-icon absolute right-4 top-4 flex items-center justify-center text-[#a3b0c2] hover:text-[#f2f5f9]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Custom 48x48 pixel-art prism trophy emblem scaled cleanly 2x */}
        <div className="mx-auto flex h-24 w-24 items-center justify-center border-2 border-[#2a3240] bg-[#0d0f14]">
          <canvas
            ref={trophyCanvasRef}
            width={48}
            height={48}
            className="pixel-sprite h-24 w-24"
            aria-hidden="true"
          />
        </div>

        <div>
          <p className="font-pixel text-xs font-bold text-[#22e584]">
            {mode === 'test' ? 'Verified Solvable' : 'Puzzle Complete'}
          </p>
          <h2 id="complete-modal-title" className="font-pixel mt-1.5 text-base font-bold text-[#f2f5f9]">
            {stageTitle}
          </h2>
        </div>

        {/* Clean tabular stats row */}
        <div className="grid grid-cols-3 divide-x-2 divide-[#2a3240] border-y-2 border-[#2a3240] py-3">
          <div>
            <div className="mono-code text-base font-semibold text-[#f2f5f9]">{moves}</div>
            <div className="mt-0.5 text-[11px] text-[#a3b0c2]">Moves</div>
          </div>
          <div>
            <div className="mono-code text-base font-semibold text-[#f2f5f9]">
              {formatTime(elapsedSec)}
            </div>
            <div className="mt-0.5 text-[11px] text-[#a3b0c2]">Time</div>
          </div>
          <div>
            <div className="mono-code text-base font-semibold text-[#22c55e]">
              {litCount}/{totalReceivers}
            </div>
            <div className="mt-0.5 text-[11px] text-[#a3b0c2]">Receivers</div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col gap-2">
          {mode === 'test' ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onCopyShare('link')}
                className="solid-success flex flex-1 items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap"
              >
                {copiedKind === 'link' ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
                <span>{copiedKind === 'link' ? 'Link Copied' : 'Copy Share Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => onCopyShare('code')}
                title="Copy PRISM code"
                aria-label="Copy PRISM code"
                className="solid-ctrl-icon flex items-center justify-center"
              >
                {copiedKind === 'code' ? <Check className="h-4 w-4 text-[#22c55e]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          ) : (
            hasNextStarter && (
              <button
                type="button"
                onClick={onNextPuzzle}
                className="solid-success w-full text-xs font-semibold whitespace-nowrap"
              >
                Next Puzzle
              </button>
            )
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReplay}
              className="solid-ctrl flex flex-1 items-center justify-center gap-1.5 text-xs font-medium whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="solid-ctrl flex-1 text-xs font-medium text-[#a3b0c2] hover:text-[#f2f5f9] whitespace-nowrap"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
