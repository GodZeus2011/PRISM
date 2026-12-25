import { useMemo, useState, type FormEvent } from 'react';
import { Check, Code2, Copy, Link2 } from 'lucide-react';
import { getSuggestedNextStageMeta, type ExportNodeMeta } from '../campaignLevels';
import { isDevToolsEnabled } from '../devMode';
import { getPixelIcons } from '../pixelIcons';

interface LoadModalProps {
  isOpen: boolean;
  isCreatorContext: boolean;
  canShareCustom: boolean;
  creatorTitle: string;
  copiedKind: 'link' | 'code' | null;
  devCopied: boolean;
  onTitleChange: (title: string) => void;
  onCopyShare: (kind: 'link' | 'code') => void;
  onCopyDevSnippet: (meta: ExportNodeMeta) => void;
  onClose: () => void;
  onImport: (rawInput: string) => string | null;
}

export function LoadModal({
  isOpen,
  isCreatorContext,
  canShareCustom,
  creatorTitle,
  copiedKind,
  devCopied,
  onTitleChange,
  onCopyShare,
  onCopyDevSnippet,
  onClose,
  onImport,
}: LoadModalProps) {
  const icons = useMemo(() => getPixelIcons(), []);
  const suggested = useMemo(() => getSuggestedNextStageMeta(), []);
  const [stageId, setStageId] = useState(suggested.id);
  const [stageNum, setStageNum] = useState(suggested.number);
  const [mechanic, setMechanic] = useState('Portal + Logic');
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const showDevExport = isCreatorContext && isDevToolsEnabled();

  if (!isOpen) return null;

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const err = onImport(input);
    if (err) {
      setError(err);
    } else {
      setError(null);
      setInput('');
      onClose();
    }
  };

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="load-modal-title"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="solid-modal flex w-full flex-col gap-4 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4">
          <h2 id="load-modal-title" className="font-pixel text-[12px] sm:text-[16px] font-bold text-[#f2f5f9]">
            Share &amp; Load Stage
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="solid-ctrl-icon flex items-center justify-center"
          >
            <img src={icons.close} alt="" width={16} height={16} className="pixel-sprite h-4 w-4" />
          </button>
        </div>

        {canShareCustom && (
          <div className="border-b-2 border-[#2a3240] pb-4">
            <label htmlFor="custom-stage-title" className="mb-1.5 block text-[10px] font-bold text-[#22e584]">
              VERIFIED CUSTOM STAGE
            </label>
            <div className="flex items-center gap-2">
              <input
                id="custom-stage-title"
                type="text"
                maxLength={40}
                value={creatorTitle}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="Stage title"
                className="solid-ctrl flex-1 bg-[#0d0f14] text-[12px] focus:border-[#3b82f6] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => onCopyShare('link')}
                className="solid-success flex items-center gap-1.5 text-[10px] font-bold whitespace-nowrap shrink-0"
              >
                {copiedKind === 'link' ? <Check className="h-3.5 w-3.5" /> : <Link2 className="h-3.5 w-3.5" />}
                <span>{copiedKind === 'link' ? 'Copied' : 'Copy Link'}</span>
              </button>
              <button
                type="button"
                onClick={() => onCopyShare('code')}
                title="Copy PRISM code"
                aria-label="Copy PRISM code"
                className="solid-ctrl-icon flex items-center justify-center shrink-0"
              >
                {copiedKind === 'code' ? <Check className="h-4 w-4 text-[#22c55e]" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>
        )}

        {showDevExport && (
          <div className="border-b-2 border-[#2a3240] pb-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-pixel text-[10px] font-bold text-[#f042ff]">
                CREATOR DEV EXPORT (CHAPTER TS)
              </span>
              <span className="text-[10px] text-[#a3b0c2]">sector02.ts</span>
            </div>

            <div className="grid grid-cols-[1fr_72px] gap-2 mb-2">
              <input
                type="text"
                maxLength={32}
                value={creatorTitle}
                onChange={(e) => onTitleChange(e.target.value)}
                placeholder="Stage Title"
                aria-label="Export stage title"
                className="solid-ctrl bg-[#0d0f14] text-[10px] focus:border-[#f042ff] focus:outline-none"
              />
              <input
                type="text"
                maxLength={4}
                value={stageNum}
                onChange={(e) => setStageNum(e.target.value)}
                placeholder="04"
                aria-label="Stage cube number"
                className="solid-ctrl bg-[#0d0f14] text-center text-[10px] focus:border-[#f042ff] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-[96px_1fr] gap-2 mb-2.5">
              <input
                type="text"
                maxLength={12}
                value={stageId}
                onChange={(e) => setStageId(e.target.value)}
                placeholder="s2-04"
                aria-label="Unique stage ID"
                className="solid-ctrl bg-[#0d0f14] text-[10px] focus:border-[#f042ff] focus:outline-none"
              />
              <input
                type="text"
                maxLength={22}
                value={mechanic}
                onChange={(e) => setMechanic(e.target.value)}
                placeholder="Mechanic tag"
                aria-label="Stage mechanic label"
                className="solid-ctrl bg-[#0d0f14] text-[10px] focus:border-[#f042ff] focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                onCopyDevSnippet({
                  id: stageId,
                  number: stageNum,
                  title: creatorTitle,
                  mechanic,
                  prefix: suggested.prefix,
                })
              }
              className="solid-accent flex w-full items-center justify-center gap-2 text-[12px] font-bold"
            >
              {devCopied ? <Check className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
              <span>{devCopied ? 'Copied TS Level!' : 'Copy TS Level'}</span>
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label htmlFor="prism-import-input" className="text-[10px] leading-relaxed text-[#a3b0c2]">
            Paste a <span className="text-[#f2f5f9]">PRISM:...</span> code or{' '}
            <span className="text-[#f2f5f9]">#level=...</span> link to play:
          </label>
          <textarea
            id="prism-import-input"
            rows={3}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (error) setError(null);
            }}
            placeholder="PRISM:eyJ0aXRsZSI6..."
            className="share-code-raw w-full resize-none border-2 border-[#2a3240] bg-[#0d0f14] p-3 text-xs text-[#f2f5f9] placeholder:text-[#a3b0c2]/60 focus:border-[#3b82f6] focus:outline-none"
            autoFocus={!showDevExport}
          />

          {error && (
            <p className="border-2 border-[#e05263] bg-[#3a191f] px-3 py-2 text-[10px] text-[#ff8fa0]" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="solid-ctrl text-[12px] font-bold text-[#a3b0c2] hover:text-[#f2f5f9] whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="solid-accent text-[12px] font-bold whitespace-nowrap shrink-0"
            >
              Load Stage
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
