import { useMemo, useState } from 'react';
import { Eraser, Lock, Play } from 'lucide-react';
import { getColorsForTool, PORTAL_CHANNELS } from '../editor';
import { buildSpriteSheet } from '../sprites';
import type { BeamColor, EditorTool, FiberVariant, PieceType, PortalChannel } from '../types';
import { ResizeConfirmModal } from './ResizeConfirmModal';

const SWATCH_BG: Record<BeamColor, string> = {
  R: 'bg-[#ff3b5c]',
  G: 'bg-[#22e584]',
  B: 'bg-[#3898ff]',
  C: 'bg-[#00f0ff]',
  M: 'bg-[#f042ff]',
  Y: 'bg-[#ffe14d]',
  W: 'bg-[#ffffff]',
};

const CHANNEL_DOT: Record<PortalChannel, string> = {
  A: 'bg-[#f59e0b]',
  B: 'bg-[#06b6d4]',
  C: 'bg-[#10b981]',
  D: 'bg-[#e879f9]',
  E: 'bg-[#fb7185]',
  F: 'bg-[#60a5fa]',
};

interface SizeOption {
  size: number;
  label: string;
  tag: string;
  tip: string;
  tone: 'normal' | 'warn' | 'danger';
}

const SIZE_OPTIONS: readonly SizeOption[] = [
  { size: 12, label: '12×12', tag: 'Standard', tip: 'Standard puzzle board (12×12)', tone: 'normal' },
  { size: 24, label: '24×24', tag: 'Large', tip: 'Large multi-chamber board (24×24)', tone: 'normal' },
  {
    size: 50,
    label: '50×50',
    tag: '⚠ Heavy',
    tip: 'Slower ray-tracing & longer share codes',
    tone: 'warn',
  },
  {
    size: 100,
    label: '100×100',
    tag: '⚠ Experimental',
    tip: 'High CPU usage on mobile/iPad; very long share links',
    tone: 'danger',
  },
];

interface CreatorPaletteProps {
  selectedTool: EditorTool;
  selectedColor: BeamColor;
  selectedChannel: PortalChannel;
  fiberVariant: FiberVariant;
  boardSize: number;
  onSelectTool: (tool: EditorTool) => void;
  onSelectColor: (color: BeamColor) => void;
  onSelectChannel: (channel: PortalChannel) => void;
  onSelectFiberVariant: (variant: FiberVariant) => void;
  onResizeBoard: (size: number) => void;
  onTestPlay: () => void;
}

const PIECE_TOOLS: ReadonlyArray<{ id: PieceType; label: string }> = [
  { id: 'emitter', label: 'Emitter' },
  { id: 'mirror', label: 'Mirror' },
  { id: 'one_way', label: 'One-Way' },
  { id: 'splitter', label: 'Splitter' },
  { id: 'prism', label: 'Prism' },
  { id: 'filter', label: 'Filter' },
  { id: 'gate_and', label: 'AND' },
  { id: 'gate_or', label: 'OR' },
  { id: 'gate_not', label: 'NOT' },
  { id: 'gate_xor', label: 'XOR' },
  { id: 'portal', label: 'Portal' },
  { id: 'fiber', label: 'Fiber' },
  { id: 'receiver', label: 'Receiver' },
  { id: 'wall', label: 'Wall' },
  { id: 'void', label: 'Void' },
];

export function CreatorPalette({
  selectedTool,
  selectedColor,
  selectedChannel,
  fiberVariant,
  boardSize,
  onSelectTool,
  onSelectColor,
  onSelectChannel,
  onSelectFiberVariant,
  onResizeBoard,
  onTestPlay,
}: CreatorPaletteProps) {
  const [pendingSize, setPendingSize] = useState<50 | 100 | null>(null);
  const allowedColors = getColorsForTool(selectedTool);
  const toolUrls = useMemo(() => buildSpriteSheet().toolUrls, []);

  const handleSizeClick = (sz: number) => {
    if (sz === boardSize) return;
    if ((sz === 50 || sz === 100) && boardSize < sz) {
      setPendingSize(sz);
      return;
    }
    onResizeBoard(sz);
  };

  return (
    <>
      <footer className="solid-dock flex shrink-0 flex-col gap-2 px-4 py-2">
        {/* Contextual options strip: size presets with inline warnings + piece color/channel/fiber */}
        <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto">
          <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Board size preset">
            {SIZE_OPTIONS.map((opt) => {
              const active = boardSize === opt.size;
              const toneClass =
                opt.tone === 'danger'
                  ? 'solid-danger'
                  : opt.tone === 'warn'
                    ? 'solid-warn'
                    : active
                      ? 'solid-ctrl solid-ctrl-selected'
                      : 'solid-ctrl text-[#a3b0c2]';
              return (
                <button
                  key={opt.size}
                  type="button"
                  title={opt.tip}
                  aria-pressed={active}
                  onClick={() => handleSizeClick(opt.size)}
                  className={`${toneClass} flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                    active && opt.tone !== 'normal' ? 'ring-1 ring-[#f2f5f9]' : ''
                  }`}
                >
                  <span className="mono-code font-semibold">{opt.label}</span>
                  <span className="text-[11px] opacity-90">{opt.tag}</span>
                </button>
              );
            })}
          </div>

          {(allowedColors || selectedTool === 'portal' || selectedTool === 'fiber') && (
            <div className="h-5 w-px shrink-0 bg-[#2a3240]" aria-hidden="true" />
          )}

          {allowedColors && (
            <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Piece color">
              {allowedColors.map((col) => {
                const active = selectedColor === col;
                return (
                  <button
                    key={col}
                    type="button"
                    onClick={() => onSelectColor(col)}
                    className={`solid-ctrl flex items-center justify-center gap-1.5 text-xs font-bold shrink-0 ${
                      active ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
                    }`}
                  >
                    <span className={`inline-block h-2.5 w-2.5 border border-[#090b10] ${SWATCH_BG[col]}`} />
                    {col}
                  </button>
                );
              })}
            </div>
          )}

          {selectedTool === 'portal' && (
            <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Portal channel">
              {PORTAL_CHANNELS.map((ch) => {
                const active = selectedChannel === ch;
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => onSelectChannel(ch)}
                    className={`solid-ctrl flex items-center gap-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                      active ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
                    }`}
                  >
                    <span className={`inline-block h-2.5 w-2.5 border border-[#090b10] ${CHANNEL_DOT[ch]}`} />
                    {ch}
                  </button>
                );
              })}
            </div>
          )}

          {selectedTool === 'fiber' && (
            <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="Fiber shape">
              {(['corner', 'straight'] as const).map((v) => {
                const active = fiberVariant === v;
                return (
                  <button
                    key={v}
                    type="button"
                    onClick={() => onSelectFiberVariant(v)}
                    className={`solid-ctrl text-xs font-medium capitalize whitespace-nowrap shrink-0 ${
                      active ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
                    }`}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Single-row horizontally scrollable solid sprite palette */}
        <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto">
          {PIECE_TOOLS.map((item) => {
            const active = selectedTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTool(item.id)}
                title={`Place or rotate ${item.label}`}
                className={`solid-ctrl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
                }`}
              >
                <img
                  src={toolUrls[item.id]}
                  alt=""
                  width={20}
                  height={20}
                  className="pixel-sprite h-5 w-5 shrink-0"
                />
                <span>{item.label}</span>
              </button>
            );
          })}

          <div className="mx-1 h-6 w-px shrink-0 bg-[#2a3240]" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onSelectTool('erase')}
            title="Erase cell"
            className={`${
              selectedTool === 'erase' ? 'solid-danger' : 'solid-ctrl text-[#a3b0c2]'
            } flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0`}
          >
            <Eraser className="h-4 w-4 shrink-0" />
            <span>Eraser</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTool('lock')}
            title="Toggle lock on tapped pieces"
            className={`${
              selectedTool === 'lock' ? 'solid-warn' : 'solid-ctrl text-[#a3b0c2]'
            } flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0`}
          >
            <Lock className="h-4 w-4 shrink-0" />
            <span>Lock</span>
          </button>

          <button
            type="button"
            onClick={onTestPlay}
            className="solid-accent ml-auto flex items-center gap-1.5 px-4 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-current shrink-0" />
            <span>Test Play</span>
          </button>
        </div>
      </footer>

      <ResizeConfirmModal
        pendingSize={pendingSize}
        onCancel={() => setPendingSize(null)}
        onConfirm={() => {
          if (pendingSize) onResizeBoard(pendingSize);
          setPendingSize(null);
        }}
      />
    </>
  );
}
