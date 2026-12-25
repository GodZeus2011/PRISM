import { ArrowLeft, Check, Link2 } from 'lucide-react';
import type { AppMode } from '../types';

interface StatusStripProps {
  mode: AppMode;
  stageTitle: string;
  solved: boolean;
  hasNextStarter: boolean;
  testSolved: boolean;
  copiedKind: 'link' | 'code' | null;
  onNextStarter: () => void;
  onOpenCreator: () => void;
  onBackToEdit: () => void;
  onCopyShare: (kind: 'link' | 'code') => void;
}

export function StatusStrip({
  mode,
  stageTitle,
  solved,
  hasNextStarter,
  testSolved,
  copiedKind,
  onNextStarter,
  onOpenCreator,
  onBackToEdit,
  onCopyShare,
}: StatusStripProps) {
  if (mode === 'play' && solved) {
    return (
      <div className="flex shrink-0 items-center justify-between gap-3 border-t-2 border-[#2a3240] bg-[#171c24] px-4 py-2">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-pixel text-xs sm:text-sm font-bold text-[#22e584] whitespace-nowrap">
            Stage illuminated
          </span>
          <span className="hidden sm:inline text-xs text-[#a3b0c2] truncate">
            {stageTitle}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {hasNextStarter ? (
            <button
              type="button"
              onClick={onNextStarter}
              className="solid-success text-xs font-bold whitespace-nowrap shrink-0"
            >
              Next Stage
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCreator}
              className="solid-accent text-xs font-bold whitespace-nowrap shrink-0"
            >
              Create Stage
            </button>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'test') {
    return (
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t-2 border-[#2a3240] bg-[#171c24] px-4 py-2">
        <div className="flex items-center gap-2.5 text-xs">
          <span className={testSolved ? 'font-pixel font-bold text-[#22e584]' : 'font-pixel font-bold text-[#f2f5f9]'}>
            {testSolved ? 'Verified solvable' : 'Test Play'}
          </span>
          <span className="text-[#a3b0c2]">
            {testSolved
              ? 'Ready to share.'
              : 'Illuminate all receivers to unlock sharing.'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackToEdit}
            className="solid-ctrl flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
            <span>Edit</span>
          </button>

          {testSolved && (
            <>
              <button
                type="button"
                onClick={() => onCopyShare('code')}
                className="solid-ctrl text-xs font-bold whitespace-nowrap shrink-0"
              >
                {copiedKind === 'code' ? 'Code Copied' : 'Copy Code'}
              </button>
              <button
                type="button"
                onClick={() => onCopyShare('link')}
                className="solid-success flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0"
              >
                {copiedKind === 'link' ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{copiedKind === 'link' ? 'Copied' : 'Copy Link'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return null;
}
