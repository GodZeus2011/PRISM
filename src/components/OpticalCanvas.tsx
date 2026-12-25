import { useEffect, useRef, useState } from 'react';
import { Hand, Minus, Paintbrush, Plus } from 'lucide-react';
import { computeFitCamera, renderBoard } from '../renderer';
import { MAX_ZOOM, MIN_ZOOM, type CameraState, type EditorTool, type Grid, type TraceResult } from '../types';
import { useCanvasInput } from '../useCanvasInput';

interface OpticalCanvasProps {
  grid: Grid;
  trace: TraceResult;
  isCreateMode: boolean;
  selectedTool: EditorTool;
  fitVersion: number;
  showGrid: boolean;
  beamSpeedMult: number;
  onCellTap: (r: number, c: number) => void;
  onCellMove: (fromR: number, fromC: number, toR: number, toC: number) => boolean;
  onCellPaint: (r: number, c: number) => void;
  onCellErase: (r: number, c: number) => void;
  onPickup: () => void;
  onDrop: () => void;
}

export function OpticalCanvas({
  grid,
  trace,
  isCreateMode,
  selectedTool,
  fitVersion,
  showGrid,
  beamSpeedMult,
  onCellTap,
  onCellMove,
  onCellPaint,
  onCellErase,
  onPickup,
  onDrop,
}: OpticalCanvasProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewSizeRef = useRef<{ w: number; h: number }>({ w: 640, h: 480 });
  const cameraRef = useRef<CameraState>({ cx: 120, cy: 120, zoom: 2 });
  const [zoomDisplay, setZoomDisplay] = useState<number>(2);
  const [panMode, setPanMode] = useState<boolean>(false);
  const [paintMode, setPaintMode] = useState<boolean>(false);

  const input = useCanvasInput({
    canvasRef,
    viewSizeRef,
    cameraRef,
    grid,
    isCreateMode,
    selectedTool,
    panMode,
    paintMode,
    onZoomChange: setZoomDisplay,
    onCellTap,
    onCellMove,
    onCellPaint,
    onCellErase,
    onPickup,
    onDrop,
  });

  useEffect(() => {
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    if (!stageEl || !canvas) return;

    const syncSize = (recenter: boolean) => {
      const rect = stageEl.getBoundingClientRect();
      const w = Math.max(240, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      viewSizeRef.current = { w, h };
      canvas.width = w;
      canvas.height = h;
      if (recenter) {
        const fit = computeFitCamera(grid, w, h);
        cameraRef.current = fit;
        setZoomDisplay(fit.zoom);
      }
    };

    syncSize(true);
    const ro = new ResizeObserver(() => syncSize(false));
    ro.observe(stageEl);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const { w, h } = viewSizeRef.current;
    const fit = computeFitCamera(grid, w, h);
    cameraRef.current = fit;
    setZoomDisplay(fit.zoom);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitVersion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const frame = (timeMs: number) => {
      const { w, h } = viewSizeRef.current;
      ctx.imageSmoothingEnabled = false;
      renderBoard(ctx, w, h, {
        grid,
        trace,
        camera: cameraRef.current,
        hoverCell: input.hoverCellRef.current,
        dragCell: input.dragCellRef.current,
        pulse: input.pulseRef.current,
        timeMs,
        isCreateMode,
        showGrid,
        beamSpeedMult,
      });
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [beamSpeedMult, grid, input.dragCellRef, input.hoverCellRef, input.pulseRef, isCreateMode, showGrid, trace]);

  const formattedZoom = `${zoomDisplay >= 1.95 ? Math.round(zoomDisplay * 10) / 10 : Math.round(zoomDisplay * 100) / 100}×`;
  const grabCursor = panMode || input.spacePressed;

  return (
    <main className="relative flex flex-1 min-h-0 w-full overflow-hidden bg-[#0e1116]">
      <div ref={stageRef} className="relative h-full w-full">
        <canvas
          ref={canvasRef}
          onPointerDown={input.handlePointerDown}
          onPointerMove={input.handlePointerMove}
          onPointerUp={input.handlePointerUp}
          onPointerCancel={input.handlePointerUp}
          onPointerLeave={() => {
            input.hoverCellRef.current = null;
          }}
          onContextMenu={(e) => e.preventDefault()}
          aria-label="PRISM pixel-art optical laboratory canvas"
          className={`pixel-canvas h-full w-full ${grabCursor ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
        />

        {/* Compact solid Navigation & Brush controls (bottom-right) */}
        <div className="solid-panel absolute bottom-3 right-3 flex items-center gap-1 p-1">
          <button
            type="button"
            onClick={() => {
              setPanMode((p) => !p);
              setPaintMode(false);
            }}
            title="Pan mode (or Space+Drag, Right-Drag, 2-finger scroll)"
            aria-label="Toggle pan mode"
            aria-pressed={panMode}
            className={`solid-ctrl-icon flex items-center justify-center ${
              panMode ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
            }`}
          >
            <Hand className="h-4 w-4" />
          </button>

          {isCreateMode && (
            <button
              type="button"
              onClick={() => {
                setPaintMode((p) => !p);
                setPanMode(false);
              }}
              title="Paint-drag mode for continuous walls, void, or fiber conduits"
              aria-label="Toggle paint-drag mode"
              aria-pressed={paintMode}
              className={`solid-ctrl-icon flex items-center justify-center ${
                paintMode ? 'solid-ctrl-selected' : 'text-[#a3b0c2]'
              }`}
            >
              <Paintbrush className="h-4 w-4" />
            </button>
          )}

          <div className="mx-0.5 h-5 w-px bg-[#2a3240]" aria-hidden="true" />
          <button
            type="button"
            onClick={() => input.stepZoom(-1)}
            disabled={zoomDisplay <= MIN_ZOOM + 0.01}
            aria-label="Zoom out"
            className="solid-ctrl-icon flex items-center justify-center text-[#a3b0c2] hover:text-[#f2f5f9] disabled:opacity-35"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="mono-code min-w-[44px] text-center text-xs font-medium text-[#f2f5f9]">
            {formattedZoom}
          </span>
          <button
            type="button"
            onClick={() => input.stepZoom(1)}
            disabled={zoomDisplay >= MAX_ZOOM - 0.01}
            aria-label="Zoom in"
            className="solid-ctrl-icon flex items-center justify-center text-[#a3b0c2] hover:text-[#f2f5f9] disabled:opacity-35"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
