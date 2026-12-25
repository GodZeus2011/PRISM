import { AlertTriangle } from 'lucide-react';

interface ResizeConfirmModalProps {
  pendingSize: 50 | 100 | null;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ResizeConfirmModal({
  pendingSize,
  onConfirm,
  onCancel,
}: ResizeConfirmModalProps) {
  if (!pendingSize) return null;
  const isExperimental = pendingSize === 100;

  return (
    <div
      className="modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="resize-confirm-title"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="solid-modal flex w-full flex-col gap-4">
        <div className="flex items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center border-2 ${
              isExperimental
                ? 'border-[#e05263] bg-[#3a191f] text-[#ff8fa0]'
                : 'border-[#d99b26] bg-[#3a2b12] text-[#ffd166]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h2 id="resize-confirm-title" className="font-pixel text-xs sm:text-sm font-bold text-[#f2f5f9]">
              Resize to {pendingSize}×{pendingSize} {isExperimental ? '(Experimental)' : '(Heavy)'}?
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#a3b0c2]">
              {isExperimental
                ? 'High CPU usage on mobile/iPad; very long share links. Switch to 100×100 anyway?'
                : 'Slower ray-tracing & longer share codes on large maps. Switch to 50×50 anyway?'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="solid-ctrl text-xs font-medium text-[#a3b0c2] hover:text-[#f2f5f9]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`${isExperimental ? 'solid-danger' : 'solid-warn'} text-xs font-semibold`}
          >
            Resize to {pendingSize}×{pendingSize}
          </button>
        </div>
      </div>
    </div>
  );
}
