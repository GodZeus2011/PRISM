import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  playDetent,
  playGateTick,
  playMutedKnock,
  playPickup,
  playPlace,
  playPop,
  playReceiverChime,
  playSolvedChord,
  unlockAudio,
} from './audio';
import {
  CAMPAIGN_LEVELS,
  findChapterIndexForGlobalStage,
  formatCampaignNodeSnippet,
  type ExportNodeMeta,
} from './campaignLevels';
import { buildShareCode, buildShareUrl, decodeLevel, loadLevelFromHash } from './codec';
import {
  applyEditorCellAction,
  eraseEditorCell,
  moveEditorCell,
  normalizeColorForTool,
  paintEditorCell,
  validateBoardForTest,
} from './editor';
import {
  cloneGrid,
  createEmptyGrid,
  getGridDims,
  gridToCells,
  levelToGrid,
  resizeGrid,
  traceGrid,
} from './engine';
import { TUTORIAL_LEVELS } from './levels';
import { interactPiece } from './pieces';
import { clearProgress, loadProgress, markCompleted, type PrismProgress } from './progress';
import {
  applySettingsToAudio,
  beamSpeedMultiplier,
  loadSettings,
  saveSettings,
  type PrismSettings,
} from './settings';
import type {
  AppMode,
  BeamColor,
  EditorTool,
  FiberVariant,
  Grid,
  LevelData,
  PortalChannel,
} from './types';

export type ScreenView = 'home' | 'roadmap' | 'tutorial' | 'play';
export type PlayTrack = 'campaign' | 'tutorial' | 'custom';

function copyText(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

export function usePrismGame() {
  const [view, setView] = useState<ScreenView>('home');
  const [playTrack, setPlayTrack] = useState<PlayTrack>('campaign');
  const [mode, setMode] = useState<AppMode>('play');
  const [activeChapterIndex, setActiveChapterIndex] = useState<number>(0);
  const [campaignIndex, setCampaignIndex] = useState<number>(0);
  const [tutorialIndex, setTutorialIndex] = useState<number>(0);
  const [customPlayLevel, setCustomPlayLevel] = useState<LevelData | null>(null);
  const [grid, setGrid] = useState<Grid>(() => levelToGrid(CAMPAIGN_LEVELS[0].level));
  const [initialGrid, setInitialGrid] = useState<Grid>(() => levelToGrid(CAMPAIGN_LEVELS[0].level));

  const [progress, setProgress] = useState<PrismProgress>(() => loadProgress());
  const [settings, setSettings] = useState<PrismSettings>(() => {
    const s = loadSettings();
    applySettingsToAudio(s);
    return s;
  });
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);

  const [creatorTitle, setCreatorTitle] = useState('Custom Stage');
  const [creatorDraftGrid, setCreatorDraftGrid] = useState<Grid>(() => createEmptyGrid(12, 12));
  const [selectedTool, setSelectedTool] = useState<EditorTool>('mirror');
  const [selectedColor, setSelectedColor] = useState<BeamColor>('W');
  const [selectedChannel, setSelectedChannel] = useState<PortalChannel>('A');
  const [fiberVariant, setFiberVariant] = useState<FiberVariant>('corner');
  const [testSolved, setTestSolved] = useState<boolean>(false);

  const [moves, setMoves] = useState<number>(0);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [completeOpen, setCompleteOpen] = useState<boolean>(false);
  const [fitVersion, setFitVersion] = useState<number>(0);

  const [loadOpen, setLoadOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedKind, setCopiedKind] = useState<'link' | 'code' | null>(null);
  const [devCopied, setDevCopied] = useState<boolean>(false);

  const prevLitCountRef = useRef<number>(0);
  const prevGateCountRef = useRef<number>(0);
  const prevSolvedRef = useRef<boolean>(false);
  const startTimeRef = useRef<number>(Date.now());
  const gridRef = useRef<Grid>(grid);
  gridRef.current = grid;

  const trace = useMemo(() => traceGrid(grid), [grid]);
  const dims = useMemo(() => getGridDims(grid), [grid]);
  const receiverEntries = Object.values(trace.receiverHits);
  const litCount = receiverEntries.filter((h) => h.satisfied).length;
  const totalReceivers = receiverEntries.length;
  const activeGateCount = Object.values(trace.gateStates).filter((g) => g.active).length;

  const resetStats = useCallback(() => {
    setMoves(0);
    setElapsedSec(0);
    setCompleteOpen(false);
    startTimeRef.current = Date.now();
    prevLitCountRef.current = 0;
    prevGateCountRef.current = 0;
    prevSolvedRef.current = false;
  }, []);

  useEffect(() => {
    if (view !== 'play' || mode === 'create' || trace.solved) return;
    const id = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 500);
    return () => window.clearInterval(id);
  }, [mode, trace.solved, view]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(id);
  }, [notice]);

  // Shared URL hash auto-loads directly into Play view
  useEffect(() => {
    const applyHash = () => {
      const res = loadLevelFromHash();
      if (!res) return;
      if (res.ok) {
        const loaded = levelToGrid(res.level);
        setCustomPlayLevel(res.level);
        setPlayTrack('custom');
        setMode('play');
        setView('play');
        setGrid(loaded);
        setInitialGrid(cloneGrid(loaded));
        resetStats();
        setFitVersion((v) => v + 1);
        setNotice(`Loaded shared stage: ${res.level.title}`);
      } else {
        setNotice(res.error);
      }
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [resetStats]);

  // Completion fanfare, localStorage progress unlock, and 350ms delayed modal
  useEffect(() => {
    let modalTimer: number | undefined;
    if (view === 'play' && mode !== 'create') {
      if (trace.solved && !prevSolvedRef.current) {
        setElapsedSec(Math.floor((Date.now() - startTimeRef.current) / 1000));
        playSolvedChord();
        if (mode === 'test') {
          setTestSolved(true);
        } else if (playTrack === 'campaign') {
          const id = CAMPAIGN_LEVELS[campaignIndex]?.id;
          if (id) setProgress((p) => markCompleted(p, 'campaign', id));
        } else if (playTrack === 'tutorial') {
          const id = `t${String(tutorialIndex + 1).padStart(2, '0')}`;
          setProgress((p) => markCompleted(p, 'tutorial', id));
        }
        modalTimer = window.setTimeout(() => setCompleteOpen(true), 350);
      } else if (litCount > prevLitCountRef.current && !trace.solved) {
        playReceiverChime(litCount - 1);
      } else if (activeGateCount !== prevGateCountRef.current && prevGateCountRef.current > 0) {
        playGateTick();
      }
    }
    prevLitCountRef.current = litCount;
    prevGateCountRef.current = activeGateCount;
    prevSolvedRef.current = trace.solved;
    return () => {
      if (modalTimer) window.clearTimeout(modalTimer);
    };
  }, [activeGateCount, campaignIndex, litCount, mode, playTrack, trace.solved, tutorialIndex, view]);

  const playCampaignStage = useCallback(
    (idx: number) => {
      unlockAudio();
      const clamped = Math.max(0, Math.min(CAMPAIGN_LEVELS.length - 1, idx));
      const nextGrid = levelToGrid(CAMPAIGN_LEVELS[clamped].level);
      setCustomPlayLevel(null);
      setPlayTrack('campaign');
      setCampaignIndex(clamped);
      setActiveChapterIndex(findChapterIndexForGlobalStage(clamped));
      setMode('play');
      setView('play');
      setGrid(nextGrid);
      setInitialGrid(cloneGrid(nextGrid));
      resetStats();
      setFitVersion((v) => v + 1);
    },
    [resetStats]
  );

  const playTutorialStage = useCallback(
    (idx: number) => {
      unlockAudio();
      const clamped = Math.max(0, Math.min(TUTORIAL_LEVELS.length - 1, idx));
      const nextGrid = levelToGrid(TUTORIAL_LEVELS[clamped]);
      setCustomPlayLevel(null);
      setPlayTrack('tutorial');
      setTutorialIndex(clamped);
      setMode('play');
      setView('play');
      setGrid(nextGrid);
      setInitialGrid(cloneGrid(nextGrid));
      resetStats();
      setFitVersion((v) => v + 1);
    },
    [resetStats]
  );

  const openCreateFromHome = () => {
    unlockAudio();
    setMode('create');
    setView('play');
    setGrid(cloneGrid(creatorDraftGrid));
    setCompleteOpen(false);
    setFitVersion((v) => v + 1);
  };

  const goBackFromGame = () => {
    unlockAudio();
    if (mode === 'create') {
      setCreatorDraftGrid(cloneGrid(gridRef.current));
      setView('home');
      return;
    }
    if (mode === 'test') {
      setCompleteOpen(false);
      setGrid(cloneGrid(creatorDraftGrid));
      setMode('create');
      return;
    }
    if (playTrack === 'campaign') setView('roadmap');
    else if (playTrack === 'tutorial') setView('tutorial');
    else setView('home');
  };

  const switchMode = (target: 'play' | 'create') => {
    unlockAudio();
    if (target === mode) return;
    if (target === 'create') {
      setMode('create');
      setGrid(cloneGrid(creatorDraftGrid));
      setCompleteOpen(false);
    } else {
      if (mode === 'create') setCreatorDraftGrid(cloneGrid(gridRef.current));
      const activeLevel =
        customPlayLevel ??
        (playTrack === 'tutorial'
          ? TUTORIAL_LEVELS[tutorialIndex]
          : CAMPAIGN_LEVELS[campaignIndex].level);
      const nextGrid = levelToGrid(activeLevel);
      setMode('play');
      setGrid(nextGrid);
      setInitialGrid(cloneGrid(nextGrid));
      resetStats();
    }
    setFitVersion((v) => v + 1);
  };

  const resetBoard = () => {
    unlockAudio();
    playDetent(0);
    if (mode === 'create') {
      const empty = createEmptyGrid(dims.width, dims.height);
      gridRef.current = empty;
      setGrid(empty);
      setCreatorDraftGrid(empty);
      setTestSolved(false);
    } else {
      const restored = cloneGrid(initialGrid);
      gridRef.current = restored;
      setGrid(restored);
      resetStats();
    }
  };

  const resizeCreatorBoard = (size: number) => {
    unlockAudio();
    playDetent(2);
    const resized = resizeGrid(gridRef.current, size, size);
    gridRef.current = resized;
    setGrid(resized);
    setCreatorDraftGrid(cloneGrid(resized));
    setTestSolved(false);
    setFitVersion((v) => v + 1);
  };

  const startTestPlay = () => {
    unlockAudio();
    const check = validateBoardForTest(gridRef.current);
    if (!check.valid) {
      playMutedKnock();
      setNotice(check.message ?? 'Cannot test this board yet.');
      return;
    }
    const snapshot = cloneGrid(gridRef.current);
    setCreatorDraftGrid(snapshot);
    setInitialGrid(cloneGrid(snapshot));
    setGrid(cloneGrid(snapshot));
    setMode('test');
    resetStats();
    const initialTrace = traceGrid(snapshot);
    setTestSolved(initialTrace.solved);
    if (initialTrace.solved) {
      playSolvedChord();
      window.setTimeout(() => setCompleteOpen(true), 350);
    } else {
      playDetent(2);
    }
  };

  const backToEdit = () => {
    unlockAudio();
    playDetent(1);
    setCompleteOpen(false);
    setGrid(cloneGrid(creatorDraftGrid));
    setMode('create');
  };

  const copyShare = async (kind: 'link' | 'code') => {
    unlockAudio();
    const draftDims = getGridDims(creatorDraftGrid);
    const level: LevelData = {
      title: creatorTitle.trim() || 'Custom Stage',
      width: draftDims.width,
      height: draftDims.height,
      cells: gridToCells(creatorDraftGrid),
    };
    const payload = kind === 'link' ? buildShareUrl(level) : buildShareCode(level);
    const ok = await copyText(payload);
    if (ok) {
      playDetent(3);
      setCopiedKind(kind);
      window.setTimeout(() => setCopiedKind(null), 2200);
    } else {
      setNotice(`Clipboard unavailable. Code: ${buildShareCode(level)}`);
    }
  };

  const copyDevSnippet = async (meta: ExportNodeMeta) => {
    unlockAudio();
    const sourceGrid = mode === 'create' ? gridRef.current : creatorDraftGrid;
    const draftDims = getGridDims(sourceGrid);
    const level: LevelData = {
      title: meta.title.trim() || creatorTitle.trim() || 'Custom Stage',
      width: draftDims.width,
      height: draftDims.height,
      cells: gridToCells(sourceGrid),
    };
    const snippet = formatCampaignNodeSnippet(level, meta);
    const ok = await copyText(snippet);
    if (ok) {
      playDetent(3);
      setDevCopied(true);
      setNotice(`Copied TS stage "${meta.id}" — paste into src/chapters/sector02.ts`);
      window.setTimeout(() => setDevCopied(false), 2400);
    } else {
      setNotice('Clipboard unavailable — copy permission blocked by browser.');
    }
  };

  const importCode = (rawInput: string): string | null => {
    const res = decodeLevel(rawInput);
    if (!res.ok) return res.error;
    const loaded = levelToGrid(res.level);
    setCustomPlayLevel(res.level);
    setPlayTrack('custom');
    setMode('play');
    setView('play');
    setGrid(loaded);
    setInitialGrid(cloneGrid(loaded));
    resetStats();
    setFitVersion((v) => v + 1);
    setNotice(`Loaded stage: ${res.level.title}`);
    return null;
  };

  const handleCellTap = (r: number, c: number) => {
    unlockAudio();
    if (mode === 'create') {
      const res = applyEditorCellAction(gridRef.current, r, c, {
        tool: selectedTool,
        color: selectedColor,
        channel: selectedChannel,
        fiberVariant,
      });
      if (res.changed) {
        gridRef.current = res.grid;
        setGrid(res.grid);
        setCreatorDraftGrid(cloneGrid(res.grid));
        setTestSolved(false);
        if (res.sound === 'place') playPlace();
        else if (res.sound === 'erase') playPop(false);
        else if (res.sound === 'detent') playDetent(r + c);
      }
      return;
    }

    const cell = gridRef.current[r]?.[c];
    if (!cell || cell.type === 'void') return;
    const updated = interactPiece(cell, false);
    if (!updated) {
      if (cell.type !== 'wall') playMutedKnock();
      return;
    }
    playDetent(updated.dir);
    setMoves((m) => m + 1);
    const next = cloneGrid(gridRef.current);
    next[r][c] = updated;
    gridRef.current = next;
    setGrid(next);
  };

  const handleCellMove = (fromR: number, fromC: number, toR: number, toC: number): boolean => {
    if (mode !== 'create') return false;
    const res = moveEditorCell(gridRef.current, fromR, fromC, toR, toC);
    if (!res.moved) return false;
    gridRef.current = res.grid;
    setGrid(res.grid);
    setCreatorDraftGrid(cloneGrid(res.grid));
    setTestSolved(false);
    playDetent(toR + toC);
    return true;
  };

  const handleCellPaint = (r: number, c: number) => {
    if (mode !== 'create') return;
    unlockAudio();
    const res = paintEditorCell(gridRef.current, r, c, {
      tool: selectedTool,
      color: selectedColor,
      channel: selectedChannel,
      fiberVariant,
    });
    if (!res.changed) return;
    gridRef.current = res.grid;
    setGrid(res.grid);
    setCreatorDraftGrid(cloneGrid(res.grid));
    setTestSolved(false);
    if (res.sound === 'place') playPlace();
    else if (res.sound === 'erase') playPop(false);
    else if (res.sound === 'detent') playDetent(r + c);
  };

  const handleCellErase = (r: number, c: number) => {
    if (mode !== 'create') return;
    unlockAudio();
    const res = eraseEditorCell(gridRef.current, r, c);
    if (!res.changed) return;
    gridRef.current = res.grid;
    setGrid(res.grid);
    setCreatorDraftGrid(cloneGrid(res.grid));
    setTestSolved(false);
    playPop(false);
  };

  const updateSettings = (patch: Partial<PrismSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      if (next.audioEnabled) unlockAudio();
      return next;
    });
  };

  const handleResetProgress = () => {
    setProgress(clearProgress());
    setNotice('Campaign & tutorial progress reset.');
  };

  const selectTool = (tool: EditorTool) => {
    unlockAudio();
    setSelectedTool(tool);
    setSelectedColor((prev) => normalizeColorForTool(tool, prev));
  };

  const toggleMute = () => updateSettings({ audioEnabled: !settings.audioEnabled });

  return {
    view, setView, playTrack, mode, activeChapterIndex, setActiveChapterIndex,
    campaignIndex, tutorialIndex, customPlayLevel,
    progress, settings, settingsOpen, setSettingsOpen, updateSettings, handleResetProgress,
    beamSpeedMult: beamSpeedMultiplier(settings.beamSpeed),
    grid, dims, trace, litCount, totalReceivers,
    creatorTitle, setCreatorTitle, selectedTool, selectTool, selectedColor, setSelectedColor,
    selectedChannel, setSelectedChannel, fiberVariant, setFiberVariant, testSolved,
    moves, elapsedSec, completeOpen, setCompleteOpen,
    fitVersion, triggerFitView: () => setFitVersion((v) => v + 1),
    loadOpen, setLoadOpen, notice, copiedKind, devCopied, muted: !settings.audioEnabled,
    playCampaignStage, playTutorialStage, openCreateFromHome, goBackFromGame,
    switchMode, resetBoard, resizeCreatorBoard, startTestPlay, backToEdit,
    copyShare, copyDevSnippet, importCode, handleCellTap, handleCellMove, handleCellPaint, handleCellErase,
    handlePickup: () => { unlockAudio(); playPickup(); },
    handleDrop: () => { unlockAudio(); playPop(true); },
    toggleMute,
  };
}
