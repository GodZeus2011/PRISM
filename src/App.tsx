import { unlockAudio } from './audio';
import { CAMPAIGN_LEVELS } from './campaignLevels';
import { CompleteModal } from './components/CompleteModal';
import { CreatorPalette } from './components/CreatorPalette';
import { HomeScreen } from './components/HomeScreen';
import { LoadModal } from './components/LoadModal';
import { OpticalCanvas } from './components/OpticalCanvas';
import { RoadmapScreen } from './components/RoadmapScreen';
import { SettingsModal } from './components/SettingsModal';
import { StatusStrip } from './components/StatusStrip';
import { TopBar, type StageOption } from './components/TopBar';
import { TutorialScreen } from './components/TutorialScreen';
import { TUTORIAL_LEVELS } from './levels';
import { isCampaignNodeUnlocked } from './progress';
import { usePrismGame } from './usePrismGame';

export default function App() {
  const game = usePrismGame();
  const campaignIds = CAMPAIGN_LEVELS.map((n) => n.id);

  const stageTitle =
    game.mode === 'test'
      ? game.creatorTitle.trim() || 'Custom Stage'
      : game.customPlayLevel
        ? game.customPlayLevel.title
        : game.playTrack === 'tutorial'
          ? TUTORIAL_LEVELS[game.tutorialIndex].title
          : CAMPAIGN_LEVELS[game.campaignIndex].level.title;

  const hasNextStage =
    game.mode === 'play' &&
    !game.customPlayLevel &&
    (game.playTrack === 'tutorial'
      ? game.tutorialIndex < TUTORIAL_LEVELS.length - 1
      : game.campaignIndex < CAMPAIGN_LEVELS.length - 1);

  const handleNextStage = () => {
    if (game.playTrack === 'tutorial') game.playTutorialStage(game.tutorialIndex + 1);
    else game.playCampaignStage(game.campaignIndex + 1);
  };

  const campaignCompletedCount = CAMPAIGN_LEVELS.filter((n) =>
    game.progress.completedCampaign.includes(n.id)
  ).length;

  const stageOptions: StageOption[] =
    game.playTrack === 'tutorial'
      ? TUTORIAL_LEVELS.map((lvl, index) => ({ index, label: lvl.title }))
      : CAMPAIGN_LEVELS.map((node, index) => ({
          index,
          label: node.level.title,
          locked: !game.settings.unlockAll && !isCampaignNodeUnlocked(index, campaignIds, game.progress),
        }));

  const backLabel =
    game.mode === 'create'
      ? 'Home'
      : game.mode === 'test'
        ? 'Edit'
        : game.playTrack === 'campaign'
          ? 'Map'
          : game.playTrack === 'tutorial'
            ? 'Tutorial'
            : 'Home';

  return (
    <>
      {game.view === 'home' && (
        <HomeScreen
          settings={game.settings}
          campaignCompletedCount={campaignCompletedCount}
          campaignTotalCount={CAMPAIGN_LEVELS.length}
          onStartCampaign={() => {
            unlockAudio();
            game.setView('roadmap');
          }}
          onOpenTutorial={() => {
            unlockAudio();
            game.setView('tutorial');
          }}
          onOpenCreate={game.openCreateFromHome}
          onOpenSettings={() => {
            unlockAudio();
            game.setSettingsOpen(true);
          }}
        />
      )}

      {game.view === 'roadmap' && (
        <RoadmapScreen
          activeChapterIndex={game.activeChapterIndex}
          progress={game.progress}
          settings={game.settings}
          onSelectChapter={game.setActiveChapterIndex}
          onSelectCampaignStage={game.playCampaignStage}
          onBackHome={() => game.setView('home')}
          onOpenSettings={() => game.setSettingsOpen(true)}
        />
      )}

      {game.view === 'tutorial' && (
        <TutorialScreen
          progress={game.progress}
          onSelectTutorialStage={game.playTutorialStage}
          onBackHome={() => game.setView('home')}
          onOpenSettings={() => game.setSettingsOpen(true)}
        />
      )}

      {game.view === 'play' && (
        <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#0d0f14] text-[#f2f5f9]">
          <TopBar
            mode={game.mode}
            backLabel={backLabel}
            stageOptions={stageOptions}
            activeStageIndex={
              game.playTrack === 'tutorial' ? game.tutorialIndex : game.campaignIndex
            }
            customPlayLevel={game.customPlayLevel}
            boardLabel={`${game.dims.width}×${game.dims.height}`}
            litCount={game.litCount}
            totalReceivers={game.totalReceivers}
            muted={game.muted}
            onBack={game.goBackFromGame}
            onSelectStage={(idx) => {
              if (game.playTrack === 'tutorial') game.playTutorialStage(idx);
              else game.playCampaignStage(idx);
            }}
            onSwitchMode={game.switchMode}
            onFitView={game.triggerFitView}
            onReset={game.resetBoard}
            onOpenLoad={() => {
              unlockAudio();
              game.setLoadOpen(true);
            }}
            onOpenSettings={() => {
              unlockAudio();
              game.setSettingsOpen(true);
            }}
            onToggleMute={game.toggleMute}
          />

          {game.notice && (
            <div className="border-b-2 border-[#2a3240] bg-[#141821] px-4 py-1.5 text-center text-[10px] text-[#f2f5f9]">
              {game.notice}
            </div>
          )}

          <OpticalCanvas
            grid={game.grid}
            trace={game.trace}
            isCreateMode={game.mode === 'create'}
            selectedTool={game.selectedTool}
            fitVersion={game.fitVersion}
            showGrid={game.settings.showGrid}
            beamSpeedMult={game.beamSpeedMult}
            onCellTap={game.handleCellTap}
            onCellMove={game.handleCellMove}
            onCellPaint={game.handleCellPaint}
            onCellErase={game.handleCellErase}
            onPickup={game.handlePickup}
            onDrop={game.handleDrop}
          />

          <StatusStrip
            mode={game.mode}
            stageTitle={stageTitle}
            solved={game.trace.solved}
            hasNextStarter={hasNextStage}
            testSolved={game.testSolved}
            copiedKind={game.copiedKind}
            onNextStarter={handleNextStage}
            onOpenCreator={() => game.switchMode('create')}
            onBackToEdit={game.backToEdit}
            onCopyShare={(kind) => void game.copyShare(kind)}
          />

          {game.mode === 'create' && (
            <CreatorPalette
              selectedTool={game.selectedTool}
              selectedColor={game.selectedColor}
              selectedChannel={game.selectedChannel}
              fiberVariant={game.fiberVariant}
              boardSize={game.dims.width}
              onSelectTool={game.selectTool}
              onSelectColor={(col) => {
                unlockAudio();
                game.setSelectedColor(col);
              }}
              onSelectChannel={(ch) => {
                unlockAudio();
                game.setSelectedChannel(ch);
              }}
              onSelectFiberVariant={(v) => {
                unlockAudio();
                game.setFiberVariant(v);
              }}
              onResizeBoard={game.resizeCreatorBoard}
              onTestPlay={game.startTestPlay}
            />
          )}

          <CompleteModal
            isOpen={game.completeOpen}
            mode={game.mode}
            stageTitle={stageTitle}
            moves={game.moves}
            elapsedSec={game.elapsedSec}
            litCount={game.litCount}
            totalReceivers={game.totalReceivers}
            hasNextStarter={hasNextStage}
            copiedKind={game.copiedKind}
            onNextPuzzle={handleNextStage}
            onReplay={game.resetBoard}
            onCopyShare={(kind) => void game.copyShare(kind)}
            onClose={() => game.setCompleteOpen(false)}
          />

          <LoadModal
            isOpen={game.loadOpen}
            isCreatorContext={game.mode === 'create' || game.mode === 'test'}
            canShareCustom={game.testSolved}
            creatorTitle={game.creatorTitle}
            copiedKind={game.copiedKind}
            devCopied={game.devCopied}
            onTitleChange={game.setCreatorTitle}
            onCopyShare={(kind) => void game.copyShare(kind)}
            onCopyDevSnippet={(meta) => void game.copyDevSnippet(meta)}
            onClose={() => game.setLoadOpen(false)}
            onImport={game.importCode}
          />
        </div>
      )}

      <SettingsModal
        isOpen={game.settingsOpen}
        settings={game.settings}
        onUpdateSettings={game.updateSettings}
        onResetProgress={game.handleResetProgress}
        onClose={() => game.setSettingsOpen(false)}
      />
    </>
  );
}
