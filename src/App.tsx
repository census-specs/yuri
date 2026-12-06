import { useEffect, useState } from 'react';
import { ArrowLeft, Smartphone, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FREE_DUEL_PRESET, PLAYABLE_CHAPTERS } from './chapters/registry';
import { ADVENTURE_MAP_NODES } from './data/adventureMap';
import { ASSETS, DECK_PRESETS, DEFAULT_PLAYER_DECK_IDS, FREE_DUEL_AI_DECK_IDS } from './data/cards';
import { evaluateMapNodeStatus, reconcileCampaignProgress } from './data/storyChoices';
import { AdventureMapView } from './components/AdventureMapView';
import { DuelArena } from './components/DuelArena';
import { DuelSetupView } from './components/DuelSetupView';
import { GrimoireView } from './components/GrimoireView';
import { HomeView, OriginView } from './components/HomeAndOrigin';
import { SettingsView } from './components/SettingsView';
import { StoryView } from './components/StoryView';
import { OfflineIndicator } from './components/PWAInstallButton';
import { createInitialDuelState } from './engine/duelEngine';
import {
  CampaignProgress,
  DialogueChoice,
  DialogueNode,
  DuelConfig,
  DuelState,
  ScreenView,
} from './types/yori';

const STORAGE_KEY = 'yori_campaign_progress_v2';

const DEFAULT_DUEL_CONFIG: DuelConfig = {
  difficulty: 'NORMAL',
  startingHp: 8000,
  breathPerTurn: 2,
  deckPresetId: 'equilibre',
  allowSpecialVictory: true,
};

const DEFAULT_PROGRESS: CampaignProgress = {
  heroName: 'Initié',
  originId: null,
  cameroonSubRegion: 'littoral',
  destiny: { sagesse: 0, rupture: 0 },
  completedChapterIds: [],
  unlockedEndings: [],
  storyChoices: {},
  seenUnlockedChapterIds: ['acte1_chapitre1'],
  customDeckIds: DEFAULT_PLAYER_DECK_IDS,
  duelConfig: DEFAULT_DUEL_CONFIG,
  audioEnabled: true,
  hapticsEnabled: true,
};

function loadProgress(): CampaignProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<CampaignProgress>;
    return reconcileCampaignProgress(parsed, DEFAULT_PROGRESS);
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<CampaignProgress>(loadProgress);
  const [screen, setScreen] = useState<ScreenView>('HOME');
  const [grimoireReturnTo, setGrimoireReturnTo] = useState<'HOME' | 'DUEL_SETUP'>('HOME');
  const [activeChapterId, setActiveChapterId] = useState<string>('acte1_chapitre1');
  const [activeStoryNodes, setActiveStoryNodes] = useState<DialogueNode[]>([]);
  const [activeEpilogueNodes, setActiveEpilogueNodes] = useState<DialogueNode[]>([]);
  const [chapterBoons, setChapterBoons] = useState<{
    extraHp: number;
    extraStartBreath: number;
    bonusStartCardIds: string[];
  }>({ extraHp: 0, extraStartBreath: 0, bonusStartCardIds: [] });

  const [duelState, setDuelState] = useState<DuelState | null>(null);
  const [lastDuelWinner, setLastDuelWinner] = useState<'player' | 'ai' | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignorer
    }
  }, [progress]);

  const activeChapter = PLAYABLE_CHAPTERS[activeChapterId];

  const resolveDeckIdsForConfig = (cfg: DuelConfig): string[] => {
    if (cfg.deckPresetId === 'custom' && progress.customDeckIds.length === 30) {
      return progress.customDeckIds;
    }
    const preset = DECK_PRESETS.find((p) => p.id === cfg.deckPresetId);
    return preset ? preset.deckIds : DEFAULT_PLAYER_DECK_IDS;
  };

  const handleStartAdventure = () => {
    if (!progress.originId) {
      setScreen('ORIGIN');
    } else {
      setScreen('CHAPTER_SELECT');
    }
  };

  const handleConfirmOrigin = (heroName: string, originId: string, subRegionId: string) => {
    const nextProgress: CampaignProgress = {
      ...progress,
      heroName,
      originId,
      cameroonSubRegion: subRegionId,
    };
    setProgress(nextProgress);
    handleLaunchChapterStory('acte1_chapitre1', nextProgress);
  };

  const handleLaunchChapterStory = (
    chapterId: string,
    progressOverride?: CampaignProgress
  ) => {
    const effectiveProgress = progressOverride ?? progress;
    const chapter = PLAYABLE_CHAPTERS[chapterId];
    const mapNode = ADVENTURE_MAP_NODES.find((n) => n.id === chapterId);
    if (!chapter || !mapNode) return;

    const status = evaluateMapNodeStatus(mapNode, effectiveProgress);
    if (status === 'LOCKED' || status === 'ALTERNATIVE') {
      return;
    }

    const intro = chapter.buildIntroNodes
      ? chapter.buildIntroNodes(effectiveProgress)
      : chapter.introNodes;

    setActiveChapterId(chapterId);
    setActiveStoryNodes(intro);
    setChapterBoons({ extraHp: 0, extraStartBreath: 0, bonusStartCardIds: [] });
    setScreen('STORY');
  };

  const handleStoryChoice = (choice: DialogueChoice) => {
    setProgress((prev) => ({
      ...prev,
      destiny: {
        sagesse: prev.destiny.sagesse + choice.sagesseDelta,
        rupture: prev.destiny.rupture + choice.ruptureDelta,
      },
      storyChoices:
        choice.choiceKey && choice.choiceValue
          ? { ...prev.storyChoices, [choice.choiceKey]: choice.choiceValue }
          : prev.storyChoices,
    }));

    if (choice.boon) {
      setChapterBoons((prev) => ({
        extraHp: prev.extraHp + (choice.boon?.extraHp ?? 0),
        extraStartBreath: prev.extraStartBreath + (choice.boon?.extraStartBreath ?? 0),
        bonusStartCardIds: choice.boon?.bonusStartCardId
          ? [...prev.bonusStartCardIds, choice.boon.bonusStartCardId]
          : prev.bonusStartCardIds,
      }));
    }
  };

  const handleMarkChaptersSeen = (chapterIds: string[]) => {
    setProgress((prev) => {
      const merged = Array.from(new Set([...prev.seenUnlockedChapterIds, ...chapterIds]));
      if (merged.length === prev.seenUnlockedChapterIds.length) return prev;
      return {
        ...prev,
        seenUnlockedChapterIds: merged,
      };
    });
  };

  const startStoryDuel = () => {
    if (!activeChapter) return;
    const deckToUse =
      progress.customDeckIds.length === 30
        ? progress.customDeckIds
        : activeChapter.playerRecommendedDeckIds;

    const initial = createInitialDuelState({
      mode: 'STORY',
      chapterId: activeChapter.id,
      difficulty: 'NORMAL',
      startingHp: 8000,
      breathPerTurn: 2,
      allowSpecialVictory: true,
      playerName: progress.heroName || 'Initié',
      playerAvatarUrl: ASSETS.heroInitiate,
      playerDeckIds: deckToUse,
      opponentName: activeChapter.opponentName,
      opponentTitle: activeChapter.opponentTitle,
      opponentAvatarUrl: activeChapter.opponentAvatarUrl,
      opponentHp: activeChapter.opponentHp,
      opponentDeckIds: activeChapter.opponentDeckIds,
      tutorialEnabled: activeChapter.chapterNumber === 1,
      extraPlayerHp: chapterBoons.extraHp,
      extraStartBreath: chapterBoons.extraStartBreath,
      bonusStartCardIds: chapterBoons.bonusStartCardIds,
    });
    setDuelState(initial);
    setScreen('DUEL');
  };

  const startFreeDuel = () => {
    const cfg = progress.duelConfig;
    const initial = createInitialDuelState({
      mode: 'FREE',
      difficulty: cfg.difficulty,
      startingHp: cfg.startingHp,
      breathPerTurn: cfg.breathPerTurn,
      allowSpecialVictory: cfg.allowSpecialVictory,
      playerName: progress.heroName || 'Initié',
      playerAvatarUrl: ASSETS.heroInitiate,
      playerDeckIds: resolveDeckIdsForConfig(cfg),
      opponentName: FREE_DUEL_PRESET.opponentName,
      opponentTitle: `${FREE_DUEL_PRESET.opponentTitle} · ${cfg.difficulty}`,
      opponentAvatarUrl: FREE_DUEL_PRESET.opponentAvatarUrl,
      opponentHp: cfg.startingHp,
      opponentDeckIds: FREE_DUEL_AI_DECK_IDS,
      tutorialEnabled: false,
    });
    setDuelState(initial);
    setScreen('DUEL');
  };

  const handleDuelFinished = (winner: 'player' | 'ai') => {
    setLastDuelWinner(winner);
    let nextProgress = progress;

    if (winner === 'player' && activeChapter) {
      const endingKey =
        progress.destiny.sagesse >= progress.destiny.rupture
          ? `${activeChapter.id}_sagesse`
          : `${activeChapter.id}_rupture`;

      nextProgress = {
        ...progress,
        completedChapterIds: progress.completedChapterIds.includes(activeChapter.id)
          ? progress.completedChapterIds
          : [...progress.completedChapterIds, activeChapter.id],
        unlockedEndings: progress.unlockedEndings.includes(endingKey)
          ? progress.unlockedEndings
          : [...progress.unlockedEndings, endingKey],
      };
      setProgress(nextProgress);
    }

    if (activeChapter) {
      const epiNodes = activeChapter.buildEpilogueNodes
        ? activeChapter.buildEpilogueNodes(winner, nextProgress)
        : winner === 'player'
        ? nextProgress.destiny.sagesse >= nextProgress.destiny.rupture
          ? activeChapter.epilogues.sagesseVictory
          : activeChapter.epilogues.ruptureVictory
        : activeChapter.epilogues.defeatLesson;
      setActiveEpilogueNodes(epiNodes);
    }

    setScreen('EPILOGUE');
  };

  const containerWidthClass =
    screen === 'CHAPTER_SELECT'
      ? 'max-w-[430px] md:max-w-[780px] lg:max-w-[920px]'
      : 'max-w-[430px]';

  return (
    <div className="flex h-[100dvh] w-full justify-center overflow-hidden bg-[#0B0807] text-[#F2E8D5]">
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden bg-[#14100E] transition-[max-width] duration-300 sm:border-x sm:border-[#D4A853]/15 sm:shadow-2xl ${containerWidthClass}`}
      >
        <OfflineIndicator />
        {/* Barre supérieure affichée sur les écrans secondaires uniquement */}
        {screen !== 'HOME' ? (
          <header className="flex h-10 shrink-0 items-center justify-between border-b border-[#D4A853]/15 bg-[#14100E] px-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setScreen('HOME')}
                aria-label="Retour au Menu"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B6A68E] active:scale-95"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setScreen('HOME')}
                className="font-display text-sm font-bold tracking-wider text-[#F2E8D5]"
              >
                YORI
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setProgress((p) => ({ ...p, audioEnabled: !p.audioEnabled }))}
                aria-label={progress.audioEnabled ? 'Couper les sons' : 'Activer les sons'}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 text-[#B6A68E]"
              >
                {progress.audioEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#D4A853]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setProgress((p) => ({ ...p, hapticsEnabled: !p.hapticsEnabled }))}
                aria-label={
                  progress.hapticsEnabled ? 'Désactiver vibrations' : 'Activer vibrations'
                }
                className={`flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 ${
                  progress.hapticsEnabled ? 'text-[#D4A853]' : 'text-[#B6A68E]/40'
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>
        ) : null}

        <main className="flex-1 min-h-0 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={screen}
              initial={{ opacity: 0, y: 8, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.99 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="h-full w-full"
            >
              {screen === 'HOME' && (
                <HomeView
                  progress={progress}
                  onStartAdventure={handleStartAdventure}
                  onStartDuel={() => setScreen('DUEL_SETUP')}
                  onOpenSettings={() => setScreen('SETTINGS')}
                  onOpenGrimoire={() => {
                    setGrimoireReturnTo('HOME');
                    setScreen('GRIMOIRE');
                  }}
                />
              )}

              {screen === 'DUEL_SETUP' && (
                <DuelSetupView
                  config={progress.duelConfig}
                  customDeckCount={progress.customDeckIds.length}
                  onUpdateConfig={(next) =>
                    setProgress((prev) => ({ ...prev, duelConfig: next }))
                  }
                  onOpenGrimoire={() => {
                    setGrimoireReturnTo('DUEL_SETUP');
                    setScreen('GRIMOIRE');
                  }}
                  onLaunchDuel={startFreeDuel}
                  onBack={() => setScreen('HOME')}
                />
              )}

              {screen === 'SETTINGS' && (
                <SettingsView
                  progress={progress}
                  onToggleAudio={() => setProgress((p) => ({ ...p, audioEnabled: !p.audioEnabled }))}
                  onToggleHaptics={() =>
                    setProgress((p) => ({ ...p, hapticsEnabled: !p.hapticsEnabled }))
                  }
                  onOpenGrimoire={() => {
                    setGrimoireReturnTo('HOME');
                    setScreen('GRIMOIRE');
                  }}
                  onOpenOrigin={() => setScreen('ORIGIN')}
                  onResetProgress={() => {
                    setProgress(DEFAULT_PROGRESS);
                    setScreen('HOME');
                  }}
                  onBack={() => setScreen('HOME')}
                />
              )}

              {screen === 'ORIGIN' && (
                <OriginView
                  progress={progress}
                  onConfirmOrigin={handleConfirmOrigin}
                  onBack={() => setScreen('HOME')}
                />
              )}

              {screen === 'CHAPTER_SELECT' && (
                <AdventureMapView
                  progress={progress}
                  onPlayChapter={(chapterId) => handleLaunchChapterStory(chapterId)}
                  onMarkChaptersSeen={handleMarkChaptersSeen}
                  onBack={() => setScreen('HOME')}
                />
              )}

              {screen === 'STORY' && activeChapter && (
                <StoryView
                  key={`story_${activeChapter.id}`}
                  title={`Ch. ${activeChapter.chapterNumber} · ${activeChapter.title}`}
                  subtitle={activeChapter.actTitle}
                  nodes={
                    activeStoryNodes.length > 0
                      ? activeStoryNodes
                      : activeChapter.introNodes
                  }
                  actionLabelOnFinish="Ouvrir la Table de Duel"
                  onChoiceMade={handleStoryChoice}
                  onFinish={startStoryDuel}
                />
              )}

              {screen === 'DUEL' && duelState && (
                <DuelArena
                  initialState={duelState}
                  tutorialSteps={
                    duelState.mode === 'STORY' && activeChapter ? activeChapter.tutorialSteps : []
                  }
                  audioEnabled={progress.audioEnabled}
                  hapticsEnabled={progress.hapticsEnabled}
                  onDuelFinished={handleDuelFinished}
                  onRestartDuel={duelState.mode === 'STORY' ? startStoryDuel : startFreeDuel}
                  onExitDuel={() => setScreen('HOME')}
                />
              )}

              {screen === 'EPILOGUE' && activeChapter && (
                <StoryView
                  key={`epilogue_${activeChapter.id}_${lastDuelWinner ?? 'end'}`}
                  title={
                    lastDuelWinner === 'player'
                      ? `Dénouement · ${activeChapter.title}`
                      : `Méditation du Seuil`
                  }
                  subtitle={activeChapter.region}
                  nodes={activeEpilogueNodes}
                  actionLabelOnFinish="Carte d’Expédition"
                  onFinish={() => setScreen('CHAPTER_SELECT')}
                />
              )}

              {screen === 'GRIMOIRE' && (
                <GrimoireView
                  deckIds={progress.customDeckIds}
                  onSaveDeck={(nextDeckIds) =>
                    setProgress((prev) => ({ ...prev, customDeckIds: nextDeckIds }))
                  }
                  onBack={() => setScreen(grimoireReturnTo)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
