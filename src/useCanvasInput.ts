import { useEffect, useRef, useState, type MutableRefObject, type RefObject } from 'react';
import { miniMapPointToWorld } from './minimap';
import { clampZoom, screenToCell, ZOOM_STOPS, type TapPulse } from './renderer';
import type { CameraState, EditorTool, Grid } from './types';

interface UseCanvasInputParams {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  viewSizeRef: MutableRefObject<{ w: number; h: number }>;
  cameraRef: MutableRefObject<CameraState>;
  grid: Grid;
  isCreateMode: boolean;
  selectedTool: EditorTool;
  panMode: boolean;
  paintMode: boolean;
  onZoomChange: (zoom: number) => void;
  onCellTap: (r: number, c: number) => void;
  onCellMove: (fromR: number, fromC: number, toR: number, toC: number) => boolean;
  onCellPaint: (r: number, c: number) => void;
  onCellErase: (r: number, c: number) => void;
  onPickup: () => void;
  onDrop: () => void;
}

type GestureKind =
  | 'pan'
  | 'minimap'
  | 'right_pending'
  | 'play_pending'
  | 'create_empty'
  | 'create_occupied'
  | 'drag_piece'
  | 'paint'
  | 'erased';

interface GestureState {
  kind: GestureKind;
  pointerId: number;
  startX: number;
  startY: number;
  startCx: number;
  startCy: number;
  cell: { r: number; c: number } | null;
  lastPaintKey: string | null;
}

const DRAG_THRESHOLD = 6;
const LONG_PRESS_MS = 420;

export function useCanvasInput({
  canvasRef,
  viewSizeRef,
  cameraRef,
  grid,
  isCreateMode,
  selectedTool,
  panMode,
  paintMode,
  onZoomChange,
  onCellTap,
  onCellMove,
  onCellPaint,
  onCellErase,
  onPickup,
  onDrop,
}: UseCanvasInputParams) {
  const hoverCellRef = useRef<{ r: number; c: number } | null>(null);
  const dragCellRef = useRef<{ r: number; c: number } | null>(null);
  const pulseRef = useRef<TapPulse | null>(null);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{ dist: number; midX: number; midY: number } | null>(null);
  const gestureRef = useRef<GestureState | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const spaceRef = useRef<boolean>(false);
  const [spacePressed, setSpacePressed] = useState(false);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const applyCamera = (next: CameraState) => {
    cameraRef.current = next;
    onZoomChange(next.zoom);
  };

  const zoomAround = (nextZoomRaw: number, anchorX: number, anchorY: number) => {
    const cam = cameraRef.current;
    const nextZoom = clampZoom(nextZoomRaw);
    if (Math.abs(nextZoom - cam.zoom) < 0.0005) return;
    const { w, h } = viewSizeRef.current;
    const wx = cam.cx + (anchorX - w / 2) / cam.zoom;
    const wy = cam.cy + (anchorY - h / 2) / cam.zoom;
    applyCamera({
      cx: wx - (anchorX - w / 2) / nextZoom,
      cy: wy - (anchorY - h / 2) / nextZoom,
      zoom: nextZoom,
    });
  };

  const stepZoom = (delta: 1 | -1) => {
    const cam = cameraRef.current;
    const { w, h } = viewSizeRef.current;
    let target = cam.zoom;
    if (delta > 0) {
      target = ZOOM_STOPS.find((z) => z > cam.zoom + 0.04) ?? ZOOM_STOPS[ZOOM_STOPS.length - 1];
    } else {
      for (let i = ZOOM_STOPS.length - 1; i >= 0; i--) {
        if (ZOOM_STOPS[i] < cam.zoom - 0.04) {
          target = ZOOM_STOPS[i];
          break;
        }
      }
      if (target === cam.zoom) target = 0.4;
    }
    zoomAround(target, w / 2, h / 2);
  };

  // Spacebar hold for desktop pan + native non-passive wheel listener for trackpad pinch & 2D scroll
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      if (!spaceRef.current) {
        spaceRef.current = true;
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      spaceRef.current = false;
      setSpacePressed(false);
    };
    const onBlur = () => {
      spaceRef.current = false;
      setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 120 : 1;
      const dx = e.deltaX * scale;
      const dy = e.deltaY * scale;

      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinch-to-zoom (macOS/Windows) locked around cursor focal point
        const factor = Math.exp(-dy * 0.01);
        zoomAround(cameraRef.current.zoom * factor, e.clientX - rect.left, e.clientY - rect.top);
      } else {
        // Two-finger trackpad 2D scroll pans smoothly across large maps
        const cam = cameraRef.current;
        cameraRef.current = {
          ...cam,
          cx: cam.cx + dx / cam.zoom,
          cy: cam.cy + dy / cam.zoom,
        };
      }
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const rect = canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    pointersRef.current.set(e.pointerId, { x: lx, y: ly });

    // Two-finger touch pinch-to-zoom + midpoint pan
    if (pointersRef.current.size === 2) {
      clearLongPress();
      dragCellRef.current = null;
      gestureRef.current = null;
      const pts = Array.from(pointersRef.current.values());
      pinchRef.current = {
        dist: Math.max(4, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
      };
      return;
    }

    // Mini-map tap / drag camera scrub
    if (e.button === 0) {
      const target = miniMapPointToWorld(lx, ly, viewSizeRef.current.w, viewSizeRef.current.h, grid);
      if (target) {
        cameraRef.current = { ...cameraRef.current, cx: target.cx, cy: target.cy };
        gestureRef.current = {
          kind: 'minimap',
          pointerId: e.pointerId,
          startX: lx,
          startY: ly,
          startCx: target.cx,
          startCy: target.cy,
          cell: null,
          lastPaintKey: null,
        };
        return;
      }
    }

    const hit = screenToCell(lx, ly, viewSizeRef.current.w, viewSizeRef.current.h, cameraRef.current, grid);
    const base: Omit<GestureState, 'kind'> = {
      pointerId: e.pointerId,
      startX: lx,
      startY: ly,
      startCx: cameraRef.current.cx,
      startCy: cameraRef.current.cy,
      cell: hit,
      lastPaintKey: null,
    };

    if (panMode || spaceRef.current || e.button === 1) {
      gestureRef.current = { ...base, kind: 'pan' };
      return;
    }
    if (e.button === 2) {
      gestureRef.current = { ...base, kind: 'right_pending' };
      return;
    }
    if (e.button !== 0) return;

    if (!isCreateMode) {
      gestureRef.current = { ...base, kind: 'play_pending' };
      return;
    }

    const cellObj = hit ? grid[hit.r]?.[hit.c] ?? null : null;
    const isDirectTool = selectedTool === 'erase' || selectedTool === 'void' || selectedTool === 'lock';
    const isOccupiedOptical = cellObj !== null && cellObj.type !== 'void';

    // 420ms Long-Press Instant Erase on occupied cells (great for iPad & phone)
    if (hit && cellObj !== null) {
      clearLongPress();
      const targetR = hit.r;
      const targetC = hit.c;
      longPressTimerRef.current = window.setTimeout(() => {
        longPressTimerRef.current = null;
        if (gestureRef.current && (gestureRef.current.kind === 'create_occupied' || gestureRef.current.kind === 'create_empty')) {
          gestureRef.current.kind = 'erased';
          pulseRef.current = { r: targetR, c: targetC, startedAt: performance.now() };
          onCellErase(targetR, targetC);
        }
      }, LONG_PRESS_MS);
    }

    if (isOccupiedOptical && !paintMode && !isDirectTool) {
      gestureRef.current = { ...base, kind: 'create_occupied' };
    } else {
      gestureRef.current = { ...base, kind: 'create_empty' };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: lx, y: ly });
    }

    // Continuous 2-finger pinch zoom + simultaneous midpoint pan
    if (pointersRef.current.size === 2 && pinchRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.max(4, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const prev = pinchRef.current;
      const cam = cameraRef.current;
      const { w, h } = viewSizeRef.current;

      const wx = cam.cx + (prev.midX - w / 2) / cam.zoom;
      const wy = cam.cy + (prev.midY - h / 2) / cam.zoom;
      const nextZoom = clampZoom(cam.zoom * (dist / prev.dist));
      applyCamera({
        cx: wx - (midX - w / 2) / nextZoom,
        cy: wy - (midY - h / 2) / nextZoom,
        zoom: nextZoom,
      });
      pinchRef.current = { dist, midX, midY };
      return;
    }

    const g = gestureRef.current;
    if (g && g.pointerId === e.pointerId) {
      const dx = lx - g.startX;
      const dy = ly - g.startY;
      const moved = Math.hypot(dx, dy) > DRAG_THRESHOLD;

      if (g.kind === 'minimap') {
        const target = miniMapPointToWorld(lx, ly, viewSizeRef.current.w, viewSizeRef.current.h, grid);
        if (target) cameraRef.current = { ...cameraRef.current, cx: target.cx, cy: target.cy };
        return;
      }

      if (g.kind === 'right_pending' && moved) g.kind = 'pan';
      if (g.kind === 'play_pending' && moved) g.kind = 'pan';

      if (g.kind === 'pan') {
        const zoom = cameraRef.current.zoom;
        cameraRef.current = {
          ...cameraRef.current,
          cx: g.startCx - dx / zoom,
          cy: g.startCy - dy / zoom,
        };
        return;
      }

      if (g.kind === 'create_occupied' && moved && g.cell) {
        clearLongPress();
        g.kind = 'drag_piece';
        dragCellRef.current = { ...g.cell };
        onPickup();
      }

      if (g.kind === 'drag_piece' && dragCellRef.current) {
        const over = screenToCell(lx, ly, viewSizeRef.current.w, viewSizeRef.current.h, cameraRef.current, grid);
        if (over && (over.r !== dragCellRef.current.r || over.c !== dragCellRef.current.c)) {
          if (onCellMove(dragCellRef.current.r, dragCellRef.current.c, over.r, over.c)) {
            dragCellRef.current = { r: over.r, c: over.c };
          }
        }
        return;
      }

      if (g.kind === 'create_empty' && moved) {
        clearLongPress();
        g.kind = 'paint';
        if (g.cell) {
          g.lastPaintKey = `${g.cell.r},${g.cell.c}`;
          onCellPaint(g.cell.r, g.cell.c);
        }
      }

      if (g.kind === 'paint') {
        const over = screenToCell(lx, ly, viewSizeRef.current.w, viewSizeRef.current.h, cameraRef.current, grid);
        if (over) {
          const key = `${over.r},${over.c}`;
          if (key !== g.lastPaintKey) {
            g.lastPaintKey = key;
            onCellPaint(over.r, over.c);
          }
        }
        return;
      }
    }

    hoverCellRef.current = screenToCell(lx, ly, viewSizeRef.current.w, viewSizeRef.current.h, cameraRef.current, grid);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;

    const g = gestureRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    clearLongPress();

    if (g.kind === 'right_pending' && isCreateMode && g.cell) {
      pulseRef.current = { r: g.cell.r, c: g.cell.c, startedAt: performance.now() };
      onCellErase(g.cell.r, g.cell.c);
    } else if ((g.kind === 'play_pending' || g.kind === 'create_empty' || g.kind === 'create_occupied') && g.cell) {
      pulseRef.current = { r: g.cell.r, c: g.cell.c, startedAt: performance.now() };
      onCellTap(g.cell.r, g.cell.c);
    } else if (g.kind === 'drag_piece') {
      if (dragCellRef.current) {
        pulseRef.current = { r: dragCellRef.current.r, c: dragCellRef.current.c, startedAt: performance.now() };
      }
      dragCellRef.current = null;
      onDrop();
    }

    gestureRef.current = null;
  };

  return {
    hoverCellRef,
    dragCellRef,
    pulseRef,
    spacePressed,
    stepZoom,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
