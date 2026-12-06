export type ScreenView =
  | 'HOME'
  | 'ORIGIN'
  | 'CHAPTER_SELECT'
  | 'STORY'
  | 'DUEL_SETUP'
  | 'DUEL'
  | 'GRIMOIRE'
  | 'SETTINGS'
  | 'EPILOGUE';

export type CardFamily =
  | 'DIVINITE'
  | 'ANCETRE'
  | 'GUERRIER'
  | 'ESPRIT'
  | 'ARTEFACT'
  | 'EVENEMENT';

export type CardSlotRole =
  | 'COMBATTANT'
  | 'SOUTIEN'
  | 'PIEGE'
  | 'ARTEFACT'
  | 'EVENEMENT';

export type Affinity =
  | 'FEU'
  | 'EAU'
  | 'TERRE'
  | 'AIR'
  | 'FOUDRE'
  | 'VEGETATION'
  | 'ETHER';

export type CardLineage =
  | 'Sawa · Littoral'
  | 'Grassfields · Ouest'
  | 'Forêt · Fang-Beti-Bassa'
  | 'Savane · Grand Nord'
  | 'Ancestral · Origines';

export type Posture = 'ATTAQUE' | 'DEFENSE';

export type TurnPhase = 'PIOCHE' | 'ACTION' | 'COMBAT' | 'FIN';

export type AiDifficulty = 'FACILE' | 'NORMAL' | 'DIFFICILE';

export type CardMotif =
  | 'pirogue'
  | 'mvet'
  | 'ndop'
  | 'lance'
  | 'cavalier'
  | 'enclume'
  | 'tambour'
  | 'masque'
  | 'python'
  | 'vague'
  | 'faucon'
  | 'danse'
  | 'jengu'
  | 'leopard'
  | 'caverne'
  | 'lion'
  | 'couronne'
  | 'soleil'
  | 'cola'
  | 'brume'
  | 'foudre'
  | 'serment'
  | 'sceau_eau'
  | 'miroir'
  | 'ronce'
  | 'alerte'
  | 'balance'
  | 'ebene'
  | 'volcan'
  | 'baobab'
  | 'eclair'
  | 'vent'
  | 'etoile'
  | 'mangrove'
  | 'plume_vent'
  | 'enclume_feu'
  | 'sable_piege'
  | 'veille_ancetres';

export type TrapTrigger =
  | 'ON_ENEMY_ATTACK'
  | 'ON_DIRECT_ATTACK'
  | 'ON_ENEMY_SUMMON'
  | 'ON_ENEMY_EVENT_OR_SUPPORT';

export interface EvolutionSpec {
  targetCardId: string;
  cost: number;
  requirementId:
    | 'ANCESTORS_2'
    | 'SURVIVED_1_TURN'
    | 'EVENT_OR_WATER'
    | 'ALLIES_2'
    | 'HP_UNDER_5000';
  requirementLabel: string;
  narrativeReason: string;
}

export interface SacrificeConsequence {
  hpCost: number;
  opponentBreathGain?: number;
  label: string;
}

export interface CardDefinition {
  id: string;
  name: string;
  family: CardFamily;
  slotRole: CardSlotRole;
  affinity: Affinity;
  lineage: CardLineage;
  cost: number;
  /** Poids relatif de pioche (plus bas = carte plus rare). Si absent, calculé depuis la puissance/coût. */
  drawWeight?: number;
  requiresSacrificeCount?: number;
  sacrificeConsequence?: SacrificeConsequence;
  atk?: number;
  def?: number;
  durationTurns?: number; // Pour Artefacts
  effectSummary: string;
  wisdomLore: string;
  ancestorPowerSummary?: string; // Pouvoir activable depuis le Monde des Ancêtres
  ancestorPowerCost?: number;
  motif: CardMotif;
  artworkUrl?: string;
  trapTrigger?: TrapTrigger;
  canDirectAttack?: boolean;
  evolution?: EvolutionSpec;
}

export interface CardInstance {
  uid: string;
  cardId: string;
}

export interface BoardFighter {
  uid: string;
  cardId: string;
  affinity: Affinity;
  posture: Posture;
  currentAtk: number;
  currentDef: number;
  hasAttackedThisTurn: boolean;
  summonedTurn: number;
  postureChangedThisTurn: boolean;
  awakened: boolean;
}

export interface BoardSupport {
  uid: string;
  cardId: string;
  affinity: Affinity;
  activatedThisTurn: boolean;
}

export interface BoardTrap {
  uid: string;
  cardId: string;
  revealed: boolean;
  setTurn: number;
}

export interface BoardArtifact {
  uid: string;
  cardId: string;
  turnsRemaining: number;
  ownerSide: 'player' | 'ai';
}

export interface ActiveEventCard {
  uid: string;
  cardId: string;
  ownerSide: 'player' | 'ai';
  playedTurn: number;
}

export interface DuelistState {
  id: 'player' | 'ai';
  name: string;
  title: string;
  avatarUrl?: string;
  hp: number;
  maxHp: number;
  breath: number;
  breathPerTurn: number;
  deck: CardInstance[];
  hand: CardInstance[];
  ancestorsWorld: CardInstance[]; // Monde des Ancêtres (cimetière)
  exileZone: CardInstance[]; // Exil
  fighters: (BoardFighter | null)[]; // 3 emplacements de combattants
  supports: (BoardSupport | null)[]; // 2 emplacements de soutien
  traps: (BoardTrap | null)[]; // 2 emplacements de pièges
  artifact: BoardArtifact | null; // 1 emplacement d'artefact
  usedAncestorUids: string[];
  convergenceCountdown: number | null; // Victoire spéciale (2 -> 1 -> 0)
}

export type ShakeIntensity = 'none' | 'light' | 'medium' | 'heavy';

export interface VisualVfx {
  id: string;
  kind:
    | 'DAMAGE'
    | 'HEAL'
    | 'SHOCKWAVE'
    | 'SLASH'
    | 'TRAP_FLASH'
    | 'BREATH'
    | 'EVOLUTION'
    | 'SHIELD_BLOCK'
    | 'SHATTER'
    | 'SUPPORT'
    | 'ARTIFACT'
    | 'EVENT'
    | 'ANCESTOR';
  targetSide: 'player' | 'ai' | 'center';
  slotIndex?: number;
  affinity?: Affinity;
  label?: string;
}

export interface DuelLogEntry {
  id: string;
  turn: number;
  actor: 'player' | 'ai' | 'system';
  text: string;
}

export interface TutorialStep {
  id: string;
  minTurn: number;
  requiredPhase?: TurnPhase;
  title: string;
  instruction: string;
  hint: string;
}

export interface DuelConfig {
  difficulty: AiDifficulty;
  startingHp: number;
  breathPerTurn: number;
  deckPresetId: string;
  allowSpecialVictory: boolean;
}

export interface RandomDuelEvent {
  id: string;
  title: string;
  description: string;
  impactSummary: string;
  affinity: Affinity;
  turn: number;
}

export interface DuelMatchStats {
  cardsPlayed: number;
  fightersDefeated: number;
  trapsTriggered: number;
  totalDamageDealt: number;
  randomEventsCount: number;
}

export interface DuelState {
  mode: 'STORY' | 'FREE';
  chapterId?: string;
  difficulty: AiDifficulty;
  allowSpecialVictory: boolean;
  turn: number;
  activeSide: 'player' | 'ai';
  phase: TurnPhase;
  player: DuelistState;
  ai: DuelistState;
  activeEvent: ActiveEventCard | null; // 1 emplacement d'événement partagé
  activeRandomEvent: RandomDuelEvent | null;
  lastRandomEventTurn: number;
  stats: DuelMatchStats;
  winner: 'player' | 'ai' | null;
  victoryType?: 'HP_ZERO' | 'SPECIAL_CONVERGENCE';
  victoryReason?: string;
  tutorialEnabled: boolean;
  tutorialDismissedIds: string[];
  log: DuelLogEntry[];
}

export interface DestinyAxes {
  sagesse: number;
  rupture: number;
}

export interface DialogueChoice {
  id: string;
  label: string;
  consequenceHint: string;
  sagesseDelta: number;
  ruptureDelta: number;
  choiceKey?: string;
  choiceValue?: string;
  nextNodeId: string | null;
  boon?: {
    id: string;
    label: string;
    extraHp?: number;
    extraStartBreath?: number;
    bonusStartCardId?: string;
  };
}

export interface DialogueNode {
  id: string;
  speaker: string;
  speakerRole: string;
  portraitUrl?: string;
  sceneMotion?: 'zoom_in' | 'zoom_out' | 'pan_right' | 'pan_left' | 'float_focus';
  ambientMood?: 'dawn' | 'embers' | 'water' | 'ether';
  tutorialBadge?: string;
  text: string;
  philosophicalNote?: string;
  nextNodeId?: string | null;
  choices?: DialogueChoice[];
}

export interface ChapterModule {
  id: string;
  actNumber: number;
  actTitle: string;
  chapterNumber: number;
  chapterCode?: string;
  title: string;
  region: string;
  summary: string;
  estimatedMinutes: string;
  isPlayable: boolean;
  opponentName: string;
  opponentTitle: string;
  opponentAvatarUrl: string;
  opponentHp: number;
  opponentDeckIds: string[];
  playerRecommendedDeckIds: string[];
  introNodes: DialogueNode[];
  buildIntroNodes?: (progress: CampaignProgress) => DialogueNode[];
  tutorialSteps: TutorialStep[];
  epilogues: {
    sagesseVictory: DialogueNode[];
    ruptureVictory: DialogueNode[];
    defeatLesson: DialogueNode[];
  };
  buildEpilogueNodes?: (winner: 'player' | 'ai', progress: CampaignProgress) => DialogueNode[];
}

export interface OriginRegion {
  id: string;
  country: string;
  regionLabel: string;
  motto: string;
  description: string;
  isPlayable: boolean;
  actLabel: string;
  starterBonusLabel: string;
  portraitUrl: string;
}

export interface CampaignProgress {
  heroName: string;
  originId: string | null;
  cameroonSubRegion: string;
  destiny: DestinyAxes;
  completedChapterIds: string[];
  unlockedEndings: string[];
  storyChoices: Record<string, string>;
  seenUnlockedChapterIds: string[];
  customDeckIds: string[]; // 30 cartes
  duelConfig: DuelConfig;
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  reducedMotion?: boolean;
}

export type ImpactTier = 'LIGHT' | 'NORMAL' | 'HEAVY' | 'CRITICAL';

export type AdventureNodeStatus =
  | 'COMPLETED'
  | 'CURRENT'
  | 'AVAILABLE'
  | 'ALTERNATIVE'
  | 'LOCKED';

export type MapNodeSymbol =
  | 'wouri'
  | 'ngondo'
  | 'miengu'
  | 'cavern'
  | 'pirogue'
  | 'mvet'
  | 'anvil'
  | 'ndop'
  | 'volcano'
  | 'mandara'
  | 'nyambe';

export interface StoryUnlockCondition {
  isStartNode?: boolean;
  requiredCompletedAll?: string[];
  requiredCompletedAny?: string[];
  requiredChoice?: {
    key: string;
    value: string;
  };
  alternativeOfChoice?: {
    key: string;
    selectedValue: string;
  };
}

export interface AdventureMapNode {
  id: string;
  actNumber: number;
  chapterNumber: number;
  code: string;
  title: string;
  region: string;
  summary: string;
  estimatedMinutes: string;
  symbol: MapNodeSymbol;
  artworkUrl?: string;
  x: number; // Position sur la carte (0..1000)
  y: number; // Position sur la carte (0..1400)
  branchTag?: string;
  unlockCondition: StoryUnlockCondition;
  isPlayable: boolean;
}

export interface AdventureMapEdge {
  id: string;
  fromId: string;
  toId: string;
  controlX: number;
  controlY: number;
  isBranchSplit?: boolean;
  branchLabel?: string;
  branchChoice?: {
    key: string;
    value: string;
  };
}
