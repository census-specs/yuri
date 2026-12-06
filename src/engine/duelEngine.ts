import { ElementalRelation, applyElementalAttackModifier } from '../data/affinities';
import { CARD_MAP } from '../data/cards';
import {
  TUTORIAL_AI_DRAW_IDS,
  TUTORIAL_AI_OPENING_IDS,
  TUTORIAL_PLAYER_DRAW_IDS,
  TUTORIAL_PLAYER_OPENING_IDS,
} from './guidedTutorial';
import {
  Affinity,
  AiDifficulty,
  BoardFighter,
  CardInstance,
  DuelLogEntry,
  DuelState,
  DuelistState,
  ImpactTier,
  Posture,
  RandomDuelEvent,
  ShakeIntensity,
  TutorialStep,
  VisualVfx,
} from '../types/yori';

export interface AttackVisualInfo {
  attackerSide: 'player' | 'ai';
  attackerSlot: number;
  attackerCardId: string;
  attackerAffinity: Affinity;
  targetSlot: number | null;
  targetCardId?: string;
  targetAffinity?: Affinity;
  baseAtk: number;
  effectiveAtk: number;
  elementalRelation: ElementalRelation;
  elementalPercentDelta: number;
  impactTier: ImpactTier;
  damagedSide: 'player' | 'ai' | 'none';
  damageAmount: number;
  outcomeText: string;
  subLabel: string;
  targetWasDefense?: boolean;
  blockedByDefense?: boolean;
  targetSurvived?: boolean;
  attackerDestroyed?: boolean;
  bigHpDrop?: boolean;
  trapTriggeredName?: string;
  destroyedSlots?: { side: 'player' | 'ai'; slot: number; affinity: Affinity }[];
}

export interface EngineActionOutcome {
  state: DuelState;
  shake: ShakeIntensity;
  sound: 'none' | 'card' | 'drum_light' | 'drum_medium' | 'drum_heavy' | 'seal' | 'victory';
  haptic: 'none' | 'light' | 'medium' | 'heavy' | 'trap';
  vfx: VisualVfx[];
  attackInfo?: AttackVisualInfo;
}

let uidCounter = 1;
function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}`;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Poids de pioche commun au joueur et à l'IA.
 * Les valeurs sont des poids relatifs, pas des pourcentages fixes :
 * le nombre d'exemplaires présents dans le deck entre aussi dans la probabilité.
 * Les decks sont tirés sans remise : une carte sortie ne peut pas ressortir.
 */
function getCardDrawWeight(cardId: string): number {
  const card = CARD_MAP[cardId];
  if (!card) return 1;
  if (Number.isFinite(card.drawWeight) && (card.drawWeight ?? 0) > 0) {
    return card.drawWeight as number;
  }

  const sacrificeCount = card.requiresSacrificeCount ?? 0;
  const totalStats = (card.atk ?? 0) + (card.def ?? 0);

  // Les Divinités, cartes à sacrifice multiple et cartes de très haute puissance
  // doivent rester des tirages exceptionnels.
  if (
    card.family === 'DIVINITE' ||
    sacrificeCount >= 2 ||
    card.cost >= 8 ||
    totalStats >= 5000
  ) return 0.18;

  // Cartes de haut niveau : puissantes, coûteuses ou nécessitant un sacrifice.
  if (
    card.cost >= 6 ||
    sacrificeCount >= 1 ||
    totalStats >= 3900
  ) return 0.42;

  // Cartes intermédiaires.
  if (card.cost >= 4 || totalStats >= 2600) return 0.85;

  // Cartes accessibles : elles constituent le socle le plus fréquent des mains.
  return 1.6;
}

/**
 * Mélange pondéré sans remise : à chaque position, le prochain exemplaire
 * est choisi proportionnellement à son poids de pioche.
 */
function weightedShuffle<T extends { cardId: string }>(items: T[]): T[] {
  const pool = [...items];
  const result: T[] = [];

  while (pool.length > 0) {
    const weights = pool.map((item) => getCardDrawWeight(item.cardId));
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let roll = Math.random() * totalWeight;
    let selectedIndex = pool.length - 1;

    for (let i = 0; i < pool.length; i += 1) {
      roll -= weights[i];
      if (roll <= 0) {
        selectedIndex = i;
        break;
      }
    }

    result.push(pool.splice(selectedIndex, 1)[0]);
  }

  return result;
}

/**
 * Construit une main de départ équilibrée (5 cartes dont au moins 1-2 combattants
 * jouables rapidement et au plus 1 carte lourde) puis répartit le reste du deck
 * par vagues stratifiées pour éviter les séries bloquées de cartes à coût élevé.
 */
function buildBalancedOpeningAndDeck(cardIds: string[]): {
  hand: CardInstance[];
  deck: CardInstance[];
} {
  const all = weightedShuffle(
    cardIds
      .filter((id) => Boolean(CARD_MAP[id]))
      .map((cardId) => ({
        uid: nextUid('c'),
        cardId,
      }))
  );

  if (all.length <= 5) {
    return { hand: all, deck: [] };
  }

  const isLowFighter = (inst: CardInstance) => {
    const c = CARD_MAP[inst.cardId];
    return c?.slotRole === 'COMBATTANT' && c.cost <= 3 && (c.requiresSacrificeCount ?? 0) === 0;
  };
  const isEarlyUtility = (inst: CardInstance) => {
    const c = CARD_MAP[inst.cardId];
    return c && c.slotRole !== 'COMBATTANT' && c.slotRole !== 'EVENEMENT' && c.cost <= 3;
  };
  const isHeavyCard = (inst: CardInstance) => {
    const c = CARD_MAP[inst.cardId];
    return Boolean(c && (c.cost >= 6 || (c.requiresSacrificeCount ?? 0) > 0));
  };

  const hand: CardInstance[] = [];
  const usedUids = new Set<string>();

  const pickFirst = (predicate: (inst: CardInstance) => boolean) => {
    const found = all.find((inst) => !usedUids.has(inst.uid) && predicate(inst));
    if (found) {
      usedUids.add(found.uid);
      hand.push(found);
      return true;
    }
    return false;
  };

  // Garantir jusqu'à 2 combattants rapides et 1 utilitaire léger en main initiale
  pickFirst(isLowFighter);
  pickFirst(isLowFighter);
  pickFirst(isEarlyUtility);

  let heavyCountInHand = hand.filter(isHeavyCard).length;
  for (const inst of all) {
    if (hand.length >= 5) break;
    if (usedUids.has(inst.uid)) continue;
    if (isHeavyCard(inst) && heavyCountInHand >= 1) continue;
    usedUids.add(inst.uid);
    hand.push(inst);
    if (isHeavyCard(inst)) heavyCountInHand += 1;
  }

  // Compléter si le deck ne contient presque que des cartes lourdes
  for (const inst of all) {
    if (hand.length >= 5) break;
    if (usedUids.has(inst.uid)) continue;
    usedUids.add(inst.uid);
    hand.push(inst);
  }

  // Répartir le reste en 3 vagues équilibrées (légères / moyennes / lourdes)
  const remaining = all.filter((inst) => !usedUids.has(inst.uid));
  const lightPool = shuffle(remaining.filter((i) => !isHeavyCard(i) && (CARD_MAP[i.cardId]?.cost ?? 0) <= 3));
  const midPool = shuffle(remaining.filter((i) => !isHeavyCard(i) && (CARD_MAP[i.cardId]?.cost ?? 0) > 3));
  const heavyPool = shuffle(remaining.filter(isHeavyCard));

  const waves: [CardInstance[], CardInstance[], CardInstance[]] = [[], [], []];
  const distributeRoundRobin = (pool: CardInstance[], startWave: number) => {
    pool.forEach((inst, idx) => {
      waves[(startWave + idx) % 3].push(inst);
    });
  };
  distributeRoundRobin(lightPool, 0);
  distributeRoundRobin(midPool, 1);
  distributeRoundRobin(heavyPool, 2);

  // L'ordre de pioche est pondéré sur tout le reste du deck, sans remise.
  // On ne regroupe plus les cartes fortes dans une vague susceptible d'arriver trop tôt.
  const deck = weightedShuffle(remaining);
  return { hand: shuffle(hand), deck };
}

/**
 * Construit une main et un deck 100% déterministes (sans aucun aléa) pour le tutoriel guidé.
 */
function buildDeterministicTutorialOpeningAndDeck(
  cardIds: string[],
  openingIds: string[],
  topDrawIds: string[]
): { hand: CardInstance[]; deck: CardInstance[] } {
  const pool: CardInstance[] = cardIds
    .filter((id) => Boolean(CARD_MAP[id]))
    .map((cardId) => ({ uid: nextUid('tut'), cardId }));

  const takeOrCreate = (cardId: string): CardInstance => {
    const idx = pool.findIndex((c) => c.cardId === cardId);
    if (idx >= 0) {
      const [found] = pool.splice(idx, 1);
      return found;
    }
    return { uid: nextUid('tut'), cardId };
  };

  const hand = openingIds.filter((id) => Boolean(CARD_MAP[id])).map(takeOrCreate);
  const topDraws = topDrawIds.filter((id) => Boolean(CARD_MAP[id])).map(takeOrCreate);
  const targetDeckSize = Math.max(0, 30 - hand.length);
  const deck = [...topDraws, ...pool].slice(0, targetDeckSize);

  return { hand, deck };
}

function addLog(
  log: DuelLogEntry[],
  turn: number,
  actor: 'player' | 'ai' | 'system',
  text: string
): DuelLogEntry[] {
  return [{ id: nextUid('log'), turn, actor, text }, ...log].slice(0, 50);
}

function getControlledAffinities(state: DuelState, side: 'player' | 'ai'): Set<Affinity> {
  const duelist = state[side];
  const set = new Set<Affinity>();
  duelist.fighters.forEach((f) => {
    if (f) set.add(f.affinity);
  });
  duelist.supports.forEach((s) => {
    if (s) set.add(s.affinity);
  });
  if (duelist.artifact) {
    const c = CARD_MAP[duelist.artifact.cardId];
    if (c) set.add(c.affinity);
  }
  if (state.activeEvent && state.activeEvent.ownerSide === side) {
    const c = CARD_MAP[state.activeEvent.cardId];
    if (c) set.add(c.affinity);
  }
  return set;
}

export function isConvergenceConditionMet(state: DuelState, side: 'player' | 'ai'): boolean {
  if (!state.allowSpecialVictory) return false;
  if (!state.activeEvent) return false;
  if (state.activeEvent.cardId !== 'evt_convergence_originelle') return false;
  if (state.activeEvent.ownerSide !== side) return false;

  const duelist = state[side];
  const hasDivinity = duelist.fighters.some(
    (f) => f !== null && CARD_MAP[f.cardId]?.family === 'DIVINITE'
  );
  if (!hasDivinity) return false;

  return getControlledAffinities(state, side).size >= 3;
}

export function getEffectiveStats(
  state: DuelState,
  side: 'player' | 'ai',
  slotIndex: number
): { atk: number; def: number } {
  const duelist = state[side];
  const fighter = duelist.fighters[slotIndex];
  if (!fighter) return { atk: 0, def: 0 };

  const card = CARD_MAP[fighter.cardId];
  let atk = fighter.currentAtk;
  let def = fighter.currentDef;

  // Auras des alliés sur le front
  duelist.fighters.forEach((ally, idx) => {
    if (!ally || idx === slotIndex) return;
    if (ally.cardId === 'anc_fon_bafut') {
      atk += 250;
      def += 250;
    }
    if (ally.cardId === 'div_ngog_terre') {
      def += 300;
    }
    if (ally.cardId === 'anc_mbombog' && ally.posture === 'DEFENSE') {
      def += 250;
    }
    if (ally.cardId === 'gue_colosse_bamileke' && ally.posture === 'DEFENSE') {
      def += 250;
    }
  });

  // Passifs individuels
  if (fighter.cardId === 'gue_sentinelle_ndop' && fighter.posture === 'DEFENSE') {
    def += 350;
  }
  if (fighter.cardId === 'gue_soigneur_tiko') {
    const hasWaterOrVegAlly = duelist.fighters.some(
      (ally, idx) =>
        ally !== null && idx !== slotIndex && (ally.affinity === 'EAU' || ally.affinity === 'VEGETATION')
    );
    if (hasWaterOrVegAlly) {
      atk += 300;
      def += 250;
    }
  }
  if (fighter.cardId === 'gue_initie_kungang') {
    atk += Math.min(450, duelist.ancestorsWorld.length * 150);
  }
  if (fighter.affinity === 'ETHER' && getControlledAffinities(state, side).size >= 2) {
    atk += 200;
  }

  // Soutiens passifs
  duelist.supports.forEach((sup) => {
    if (!sup) return;
    if (sup.cardId === 'anc_racine_baobab') {
      def += 250;
    }
  });

  // Artefact actif
  if (duelist.artifact) {
    const artId = duelist.artifact.cardId;
    if (artId === 'art_tambour_royal') {
      atk += 300;
      def += 300;
    } else if (artId === 'art_lance_benoue' && fighter.posture === 'ATTAQUE') {
      atk += 450;
    } else if (
      artId === 'art_masque_ether' &&
      card &&
      (card.family === 'DIVINITE' || card.family === 'ANCETRE')
    ) {
      atk += 300;
      def += 300;
    } else if (artId === 'art_amulette_bamoun') {
      atk += 250;
      def += 250;
    }
  }

  // Événement actif partagé
  if (state.activeEvent) {
    const evtId = state.activeEvent.cardId;
    if (evtId === 'evt_crue_wouri') {
      if (fighter.affinity === 'EAU' || fighter.affinity === 'VEGETATION') {
        atk += 400;
        def += 400;
      } else if (fighter.affinity === 'FEU') {
        atk -= 300;
      }
    } else if (evtId === 'evt_eruption_fako') {
      if (fighter.affinity === 'FEU' || fighter.affinity === 'FOUDRE') {
        atk += 450;
      }
    } else if (evtId === 'evt_harmattan_nord') {
      if (fighter.affinity === 'AIR' || fighter.affinity === 'TERRE') {
        atk += 350;
      } else if (fighter.affinity === 'EAU') {
        atk -= 300;
      }
    } else if (evtId === 'evt_foret_sacree') {
      if (fighter.affinity === 'VEGETATION' || fighter.affinity === 'TERRE') {
        def += 350;
      }
    } else if (
      evtId === 'evt_nuit_ancetres' &&
      card &&
      (card.family === 'DIVINITE' || card.family === 'ANCETRE')
    ) {
      atk += 350;
      def += 350;
    }
  }

  return { atk: Math.max(0, atk), def: Math.max(0, def) };
}

export function createInitialDuelState(params: {
  mode: 'STORY' | 'FREE';
  chapterId?: string;
  difficulty?: AiDifficulty;
  startingHp?: number;
  breathPerTurn?: number;
  allowSpecialVictory?: boolean;
  playerName: string;
  playerAvatarUrl: string;
  playerDeckIds: string[];
  opponentName: string;
  opponentTitle: string;
  opponentAvatarUrl: string;
  opponentHp: number;
  opponentDeckIds: string[];
  tutorialEnabled: boolean;
  extraPlayerHp?: number;
  extraStartBreath?: number;
  bonusStartCardIds?: string[];
}): DuelState {
  const baseHp = params.startingHp ?? 8000;
  const breathPerTurn = params.breathPerTurn ?? 2;
  const playerSetup = params.tutorialEnabled
    ? buildDeterministicTutorialOpeningAndDeck(
        params.playerDeckIds,
        TUTORIAL_PLAYER_OPENING_IDS,
        TUTORIAL_PLAYER_DRAW_IDS
      )
    : buildBalancedOpeningAndDeck(params.playerDeckIds);
  const aiSetup = params.tutorialEnabled
    ? buildDeterministicTutorialOpeningAndDeck(
        params.opponentDeckIds,
        TUTORIAL_AI_OPENING_IDS,
        TUTORIAL_AI_DRAW_IDS
      )
    : buildBalancedOpeningAndDeck(params.opponentDeckIds);

  const playerHand = [...playerSetup.hand];
  const playerDeck = playerSetup.deck;
  const aiHand = aiSetup.hand;
  const aiDeck = aiSetup.deck;

  if (params.bonusStartCardIds?.length) {
    params.bonusStartCardIds.forEach((cid) => {
      if (CARD_MAP[cid]) {
        playerHand.push({ uid: nextUid('boon'), cardId: cid });
      }
    });
  }

  const playerMaxHp = baseHp + (params.extraPlayerHp ?? 0);
  const aiMaxHp = params.mode === 'STORY' ? params.opponentHp : baseHp;

  return {
    mode: params.mode,
    chapterId: params.chapterId,
    difficulty: params.difficulty ?? 'NORMAL',
    allowSpecialVictory: params.allowSpecialVictory ?? true,
    turn: 1,
    activeSide: 'player',
    phase: 'ACTION',
    activeEvent: null,
    activeRandomEvent: null,
    lastRandomEventTurn: 0,
    stats: {
      cardsPlayed: 0,
      fightersDefeated: 0,
      trapsTriggered: 0,
      totalDamageDealt: 0,
      randomEventsCount: 0,
    },
    player: {
      id: 'player',
      name: params.playerName,
      title: 'Initié du Destin',
      avatarUrl: params.playerAvatarUrl,
      hp: playerMaxHp,
      maxHp: playerMaxHp,
      breath: 3 + (params.extraStartBreath ?? 0),
      breathPerTurn,
      deck: playerDeck,
      hand: playerHand,
      ancestorsWorld: [],
      exileZone: [],
      fighters: [null, null, null],
      supports: [null, null],
      traps: [null, null],
      artifact: null,
      usedAncestorUids: [],
      convergenceCountdown: null,
    },
    ai: {
      id: 'ai',
      name: params.opponentName,
      title: params.opponentTitle,
      avatarUrl: params.opponentAvatarUrl,
      hp: aiMaxHp,
      maxHp: aiMaxHp,
      breath: 3,
      breathPerTurn,
      deck: aiDeck,
      hand: aiHand,
      ancestorsWorld: [],
      exileZone: [],
      fighters: [null, null, null],
      supports: [null, null],
      traps: [null, null],
      artifact: null,
      usedAncestorUids: [],
      convergenceCountdown: null,
    },
    winner: null,
    tutorialEnabled: params.tutorialEnabled,
    tutorialDismissedIds: [],
    log: [
      {
        id: nextUid('log'),
        turn: 1,
        actor: 'system',
        text: `Le duel commence (${playerMaxHp} PV · 5 cartes en main). Le Souffle non dépensé s’accumule à chaque tour.`,
      },
    ],
  };
}

function checkWinner(state: DuelState): DuelState {
  if (state.winner) return state;
  if (state.ai.hp <= 0) {
    return {
      ...state,
      ai: { ...state.ai, hp: 0 },
      winner: 'player',
      victoryType: 'HP_ZERO',
      victoryReason: `${state.ai.name} a vu ses points de vie tomber à zéro.`,
      phase: 'FIN',
    };
  }
  if (state.player.hp <= 0) {
    return {
      ...state,
      player: { ...state.player, hp: 0 },
      winner: 'ai',
      victoryType: 'HP_ZERO',
      victoryReason: 'Votre Volonté s’est effondrée à zéro PV.',
      phase: 'FIN',
    };
  }
  return state;
}

function sendFighterToAncestors(
  duelist: DuelistState,
  slotIndex: number,
  wasSacrificed = false
): { duelist: DuelistState; amuletBurnDamage: number } {
  const fighter = duelist.fighters[slotIndex];
  if (!fighter) return { duelist, amuletBurnDamage: 0 };
  const nextFighters = [...duelist.fighters];
  nextFighters[slotIndex] = null;
  let extraBreath = fighter.cardId === 'gue_porteur_mvet' ? 1 : 0;
  let extraHp = wasSacrificed && fighter.cardId === 'gue_soigneur_tiko' ? 550 : 0;
  let amuletBurnDamage = 0;

  if (duelist.artifact?.cardId === 'art_amulette_bamoun') {
    extraBreath += 1;
    amuletBurnDamage = 250;
  }

  return {
    duelist: {
      ...duelist,
      fighters: nextFighters,
      breath: duelist.breath + extraBreath,
      hp: Math.min(duelist.maxHp, duelist.hp + extraHp),
      ancestorsWorld: [...duelist.ancestorsWorld, { uid: fighter.uid, cardId: fighter.cardId }],
    },
    amuletBurnDamage,
  };
}

export function getActiveTutorialStep(
  state: DuelState,
  steps: TutorialStep[]
): TutorialStep | null {
  if (!state.tutorialEnabled || state.winner) return null;
  for (const step of steps) {
    if (state.tutorialDismissedIds.includes(step.id)) continue;
    if (state.turn < step.minTurn) continue;
    if (step.requiredPhase && state.phase !== step.requiredPhase) continue;
    return step;
  }
  return null;
}

export function getEffectiveBreathCost(
  state: DuelState,
  side: 'player' | 'ai',
  cardId: string,
  sacrificeCount: number
): number {
  const card = CARD_MAP[cardId];
  if (!card) return 0;
  // Chaque sacrifice réduit de 3 le Souffle requis
  const discount = sacrificeCount * 3;
  return Math.max(0, card.cost - discount);
}

export function canEvolveFighter(
  state: DuelState,
  side: 'player' | 'ai',
  slotIndex: number
): { eligible: boolean; reason: string; targetCardId?: string; cost?: number } {
  const duelist = state[side];
  const fighter = duelist.fighters[slotIndex];
  if (!fighter) return { eligible: false, reason: 'Aucun combattant.' };
  const card = CARD_MAP[fighter.cardId];
  if (!card?.evolution) return { eligible: false, reason: 'Aucune évolution disponible.' };
  const evo = card.evolution;
  if (duelist.breath < evo.cost) {
    return { eligible: false, reason: `Nécessite ${evo.cost} Souffle.` };
  }

  let condMet = false;
  switch (evo.requirementId) {
    case 'EVENT_OR_WATER':
      condMet =
        state.activeEvent !== null ||
        duelist.fighters.some((f, i) => f !== null && i !== slotIndex && f.affinity === 'EAU');
      break;
    case 'ANCESTORS_2':
      condMet = duelist.ancestorsWorld.length >= 2;
      break;
    case 'SURVIVED_1_TURN':
      condMet = state.turn > fighter.summonedTurn;
      break;
    case 'ALLIES_2':
      condMet = duelist.fighters.filter(Boolean).length >= 2;
      break;
    case 'HP_UNDER_5000':
      condMet = duelist.hp <= Math.round(duelist.maxHp * 0.68);
      break;
  }

  if (!condMet) {
    return { eligible: false, reason: evo.requirementLabel };
  }

  return {
    eligible: true,
    reason: evo.narrativeReason,
    targetCardId: evo.targetCardId,
    cost: evo.cost,
  };
}

export function evolveFighter(
  state: DuelState,
  side: 'player' | 'ai',
  slotIndex: number
): EngineActionOutcome {
  const check = canEvolveFighter(state, side, slotIndex);
  if (!check.eligible || !check.targetCardId || check.cost === undefined) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const targetDef = CARD_MAP[check.targetCardId];
  const duelist = state[side];
  const oldFighter = duelist.fighters[slotIndex];
  if (!targetDef || !oldFighter) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const nextFighters = [...duelist.fighters];
  nextFighters[slotIndex] = {
    uid: oldFighter.uid,
    cardId: targetDef.id,
    affinity: targetDef.affinity,
    posture: oldFighter.posture,
    currentAtk: targetDef.atk ?? oldFighter.currentAtk,
    currentDef: targetDef.def ?? oldFighter.currentDef,
    hasAttackedThisTurn: false,
    summonedTurn: state.turn,
    postureChangedThisTurn: false,
    awakened: true,
  };

  let nextDuelist: DuelistState = {
    ...duelist,
    breath: duelist.breath - check.cost,
    fighters: nextFighters,
  };

  const enemySide = side === 'player' ? 'ai' : 'player';
  let nextEnemy = state[enemySide];
  const vfx: VisualVfx[] = [
    {
      id: nextUid('vfx'),
      kind: 'EVOLUTION',
      targetSide: side,
      slotIndex,
      affinity: targetDef.affinity,
      label: `Évolution · ${targetDef.name}`,
    },
  ];

  let evoFightersDefeated = 0;
  let evoDmgToAi = 0;

  if (targetDef.id === 'gue_amiral_sawa') {
    nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 400);
    const eIdx = nextEnemy.fighters.findIndex((f) => f !== null);
    if (eIdx >= 0 && nextEnemy.fighters[eIdx]) {
      const copy = [...nextEnemy.fighters];
      copy[eIdx] = {
        ...copy[eIdx]!,
        currentAtk: Math.max(0, copy[eIdx]!.currentAtk - 350),
      };
      nextEnemy = { ...nextEnemy, fighters: copy };
    }
  } else if (targetDef.id === 'gue_gardien_nyong') {
    let bestIdx = -1;
    let bestAtk = -1;
    nextEnemy.fighters.forEach((f, idx) => {
      if (f && f.currentAtk > bestAtk) {
        bestAtk = f.currentAtk;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
      const copy = [...nextEnemy.fighters];
      copy[bestIdx] = {
        ...copy[bestIdx]!,
        currentAtk: Math.max(0, copy[bestIdx]!.currentAtk - 400),
        currentDef: Math.max(0, copy[bestIdx]!.currentDef - 400),
      };
      nextEnemy = { ...nextEnemy, fighters: copy };
    }
  } else if (targetDef.id === 'gue_lion_benoue') {
    nextEnemy = { ...nextEnemy, hp: Math.max(0, nextEnemy.hp - 500) };
    if (side === 'player') evoDmgToAi += 500;
    vfx.push({
      id: nextUid('vfx'),
      kind: 'DAMAGE',
      targetSide: enemySide,
      affinity: 'FOUDRE',
      label: '-500 PV',
    });
  } else if (targetDef.id === 'gue_ngang_leopard') {
    const weakDefIdx = nextEnemy.fighters.findIndex(
      (f) => f !== null && f.posture === 'DEFENSE' && f.currentDef < 1400
    );
    if (weakDefIdx >= 0) {
      const fallen = sendFighterToAncestors(nextEnemy, weakDefIdx, false);
      nextEnemy = fallen.duelist;
      if (fallen.amuletBurnDamage > 0) {
        nextDuelist = {
          ...nextDuelist,
          hp: Math.max(0, nextDuelist.hp - fallen.amuletBurnDamage),
        };
      }
      if (side === 'player') evoFightersDefeated += 1;
    } else if (nextFighters[slotIndex]) {
      nextFighters[slotIndex] = {
        ...nextFighters[slotIndex]!,
        currentAtk: nextFighters[slotIndex]!.currentAtk + 300,
      };
      nextDuelist = { ...nextDuelist, fighters: nextFighters };
    }
  }

  let nextState: DuelState = {
    ...state,
    [side]: nextDuelist,
    [enemySide]: nextEnemy,
    stats: {
      ...state.stats,
      cardsPlayed: state.stats.cardsPlayed + (side === 'player' ? 1 : 0),
      fightersDefeated: state.stats.fightersDefeated + evoFightersDefeated,
      totalDamageDealt: state.stats.totalDamageDealt + evoDmgToAi,
    },
    log: addLog(
      state.log,
      state.turn,
      side,
      `${nextDuelist.name} accomplit une Évolution volontaire : ${targetDef.name} !`
    ),
  };
  nextState = checkWinner(nextState);

  return {
    state: nextState,
    shake: 'medium',
    sound: nextState.winner ? 'victory' : 'drum_heavy',
    haptic: 'heavy',
    vfx,
  };
}

function triggerEnemyTrapIfReady(
  state: DuelState,
  triggerType: 'ON_ENEMY_SUMMON' | 'ON_ENEMY_EVENT_OR_SUPPORT',
  actingSide: 'player' | 'ai',
  summonedSlot?: number
): { state: DuelState; triggeredName?: string } {
  const defenderSide = actingSide === 'player' ? 'ai' : 'player';
  let defender = state[defenderSide];
  let actor = state[actingSide];

  const trapIdx = defender.traps.findIndex((t) => {
    if (!t || t.setTurn >= state.turn) return false;
    const def = CARD_MAP[t.cardId];
    return def?.trapTrigger === triggerType;
  });

  if (trapIdx < 0) return { state };
  const trap = defender.traps[trapIdx]!;
  const trapDef = CARD_MAP[trap.cardId]!;

  const nextTraps = [...defender.traps];
  nextTraps[trapIdx] = null;

  let dmgToAi = 0;
  if (trapDef.id === 'pie_ronce_foret' && summonedSlot !== undefined && actor.fighters[summonedSlot]) {
    const fightersCopy = [...actor.fighters];
    fightersCopy[summonedSlot] = {
      ...fightersCopy[summonedSlot]!,
      currentAtk: Math.max(0, fightersCopy[summonedSlot]!.currentAtk - 400),
    };
    actor = {
      ...actor,
      fighters: fightersCopy,
      hp: Math.max(0, actor.hp - 300),
    };
    if (actingSide === 'ai') dmgToAi += 300;
  } else if (trapDef.id === 'pie_exil_ancestral') {
    if (actor.ancestorsWorld.length > 0) {
      const exiled = actor.ancestorsWorld[actor.ancestorsWorld.length - 1];
      actor = {
        ...actor,
        ancestorsWorld: actor.ancestorsWorld.slice(0, -1),
        exileZone: [...actor.exileZone, exiled],
        hp: Math.max(0, actor.hp - 450),
      };
    } else {
      actor = { ...actor, hp: Math.max(0, actor.hp - 450) };
    }
    if (actingSide === 'ai') dmgToAi += 450;
  } else if (trapDef.id === 'pie_serment_ancetres') {
    let recalledAncestors = defender.ancestorsWorld;
    let nextHand = defender.hand;
    let nextUsed = defender.usedAncestorUids;
    let extraHeal = 0;
    if (recalledAncestors.length > 0) {
      const revived = recalledAncestors[recalledAncestors.length - 1];
      recalledAncestors = recalledAncestors.slice(0, -1);
      nextUsed = nextUsed.filter((u) => u !== revived.uid);
      nextHand = [...nextHand, revived];
    } else {
      extraHeal = 350;
    }
    defender = {
      ...defender,
      breath: defender.breath + 1,
      hp: Math.min(defender.maxHp, defender.hp + extraHeal),
      hand: nextHand,
      usedAncestorUids: nextUsed,
      ancestorsWorld: recalledAncestors,
      fighters: defender.fighters.map((f) =>
        f ? { ...f, currentDef: f.currentDef + 250 } : null
      ),
    };
  }

  defender = {
    ...defender,
    traps: nextTraps,
    ancestorsWorld: [...defender.ancestorsWorld, { uid: trap.uid, cardId: trap.cardId }],
  };

  let nextState: DuelState = {
    ...state,
    [defenderSide]: defender,
    [actingSide]: actor,
    stats: {
      ...state.stats,
      trapsTriggered: state.stats.trapsTriggered + 1,
      totalDamageDealt: state.stats.totalDamageDealt + dmgToAi,
    },
    log: addLog(
      state.log,
      state.turn,
      defenderSide,
      `Piège déclenché : ${trapDef.name} frappe ${actor.name} !`
    ),
  };
  nextState = checkWinner(nextState);
  return { state: nextState, triggeredName: trapDef.name };
}

export function playCardFromHand(params: {
  state: DuelState;
  side: 'player' | 'ai';
  handIndex: number;
  slotIndex?: number;
  posture?: Posture;
  sacrificeFighterSlots?: number[];
}): EngineActionOutcome {
  const { state, side, handIndex, slotIndex, posture = 'ATTAQUE', sacrificeFighterSlots = [] } = params;
  if (state.winner || state.activeSide !== side || state.phase !== 'ACTION') {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const duelist = state[side];
  const cardInst = duelist.hand[handIndex];
  if (!cardInst) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  const card = CARD_MAP[cardInst.cardId];
  if (!card) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };

  const uniqueSacrifices = Array.from(new Set(sacrificeFighterSlots)).filter(
    (s) => s >= 0 && s < 3 && duelist.fighters[s] !== null
  );

  const requiredSacs = card.requiresSacrificeCount ?? 0;
  // Si la carte exige un sacrifice et que le joueur n'en fournit pas, seul un excédent de Souffle ou sacrifice valide fonctionne
  if (requiredSacs > 0 && uniqueSacrifices.length < requiredSacs && duelist.breath < card.cost) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const effectiveCost = getEffectiveBreathCost(state, side, card.id, uniqueSacrifices.length);
  if (duelist.breath < effectiveCost) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const enemySide = side === 'player' ? 'ai' : 'player';
  let nextDuelist: DuelistState = {
    ...duelist,
    breath: duelist.breath - effectiveCost,
    hand: duelist.hand.filter((_, i) => i !== handIndex),
  };
  let nextEnemy: DuelistState = { ...state[enemySide] };
  const vfx: VisualVfx[] = [];
  let logText = `${nextDuelist.name} joue ${card.name}`;
  let shake: ShakeIntensity = 'light';
  let sound: EngineActionOutcome['sound'] = 'card';

  // Appliquer les sacrifices + leurs conséquences
  let sacrificeAmuletDmg = 0;
  if (uniqueSacrifices.length > 0) {
    uniqueSacrifices.forEach((sIdx) => {
      const sacRes = sendFighterToAncestors(nextDuelist, sIdx, true);
      nextDuelist = sacRes.duelist;
      sacrificeAmuletDmg += sacRes.amuletBurnDamage;
    });
    const baseHpPenalty = card.sacrificeConsequence?.hpCost ?? 250 * uniqueSacrifices.length;
    const forgeDiscount = nextDuelist.supports.some((s) => s?.cardId === 'esp_forge_mandara')
      ? 150
      : 0;
    const afterForgePenalty = Math.max(0, baseHpPenalty - forgeDiscount);
    const finalHpPenalty =
      nextDuelist.artifact?.cardId === 'art_masque_ether'
        ? Math.round(afterForgePenalty / 2)
        : afterForgePenalty;
    nextDuelist.hp = Math.max(0, nextDuelist.hp - finalHpPenalty);
    if (sacrificeAmuletDmg > 0) {
      nextEnemy.hp = Math.max(0, nextEnemy.hp - sacrificeAmuletDmg);
      vfx.push({
        id: nextUid('vfx'),
        kind: 'DAMAGE',
        targetSide: enemySide,
        affinity: 'FOUDRE',
        label: `-${sacrificeAmuletDmg} PV`,
      });
    }
    if (card.sacrificeConsequence?.opponentBreathGain) {
      nextEnemy.breath += card.sacrificeConsequence.opponentBreathGain;
    }
    logText += ` (Sacrifice : -${finalHpPenalty} PV)`;
  }

  // Placement selon le rôle de la carte
  if (card.slotRole === 'COMBATTANT') {
    const chosenSlot =
      slotIndex !== undefined && nextDuelist.fighters[slotIndex] === null
        ? slotIndex
        : nextDuelist.fighters.findIndex((f) => f === null);

    if (chosenSlot < 0) {
      return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
    }

    const newFighter: BoardFighter = {
      uid: cardInst.uid,
      cardId: card.id,
      affinity: card.affinity,
      posture,
      currentAtk: card.atk ?? 500,
      currentDef: card.def ?? 500,
      hasAttackedThisTurn: false,
      summonedTurn: state.turn,
      postureChangedThisTurn: false,
      awakened: uniqueSacrifices.length > 0,
    };

    const fightersCopy = [...nextDuelist.fighters];
    fightersCopy[chosenSlot] = newFighter;
    nextDuelist = { ...nextDuelist, fighters: fightersCopy };

    vfx.push({
      id: nextUid('vfx'),
      kind: 'SHOCKWAVE',
      targetSide: side,
      slotIndex: chosenSlot,
      affinity: card.affinity,
      label: card.name,
    });

    let summonKills = 0;
    let summonBurnToAi = 0;

    // Effets d'invocation
    if (card.id === 'div_nyambe') {
      nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 600);
      let bestIdx = -1;
      let bestAtk = -1;
      nextEnemy.fighters.forEach((f, i) => {
        if (f && f.currentAtk > bestAtk) {
          bestAtk = f.currentAtk;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0) {
        const nyRes = sendFighterToAncestors(nextEnemy, bestIdx, false);
        nextEnemy = nyRes.duelist;
        if (nyRes.amuletBurnDamage > 0) {
          nextDuelist.hp = Math.max(0, nextDuelist.hp - nyRes.amuletBurnDamage);
        }
        if (side === 'player') summonKills += 1;
      }
      shake = 'heavy';
      sound = 'drum_heavy';
    } else if (card.id === 'div_mami_wata') {
      nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 400);
      let bestIdx = -1;
      let bestAtk = -1;
      nextEnemy.fighters.forEach((f, i) => {
        if (f && f.currentAtk > bestAtk) {
          bestAtk = f.currentAtk;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
        const bounced = nextEnemy.fighters[bestIdx]!;
        const copy = [...nextEnemy.fighters];
        copy[bestIdx] = null;
        nextEnemy = {
          ...nextEnemy,
          fighters: copy,
          hand: [...nextEnemy.hand, { uid: bounced.uid, cardId: bounced.cardId }],
        };
      }
      shake = 'medium';
      sound = 'drum_heavy';
    } else if (card.id === 'div_fako_char') {
      nextEnemy.hp = Math.max(0, nextEnemy.hp - 600);
      if (side === 'player') summonBurnToAi += 600;
      nextEnemy = {
        ...nextEnemy,
        fighters: nextEnemy.fighters.map((f) =>
          f ? { ...f, currentAtk: Math.max(0, f.currentAtk - 300) } : null
        ),
      };
      vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FEU', label: '-600 PV' });
      shake = 'heavy';
      sound = 'drum_heavy';
    } else if (card.id === 'div_ngol_foudre') {
      nextEnemy.hp = Math.max(0, nextEnemy.hp - 450);
      if (side === 'player') summonBurnToAi += 450;
      nextEnemy = {
        ...nextEnemy,
        fighters: nextEnemy.fighters.map((f) => (f ? { ...f, posture: 'DEFENSE' } : null)),
      };
      vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FOUDRE', label: '-450 PV' });
      shake = 'heavy';
      sound = 'drum_heavy';
    } else if (card.id === 'anc_griot_faro' && nextDuelist.deck.length > 0) {
      const [drawn, ...rest] = nextDuelist.deck;
      nextDuelist = { ...nextDuelist, deck: rest, hand: [...nextDuelist.hand, drawn] };
    } else if (card.id === 'anc_forgeron_tikar') {
      nextDuelist = {
        ...nextDuelist,
        fighters: nextDuelist.fighters.map((f, idx) =>
          f && idx !== chosenSlot
            ? { ...f, currentAtk: f.currentAtk + 250, currentDef: f.currentDef + 200 }
            : f
        ),
      };
    } else if (
      card.id === 'gue_eclaireur_wouri' &&
      (nextDuelist.supports.some(Boolean) || nextDuelist.traps.some(Boolean))
    ) {
      fightersCopy[chosenSlot] = { ...newFighter, currentAtk: newFighter.currentAtk + 250 };
      nextDuelist = { ...nextDuelist, fighters: fightersCopy };
    } else if (card.id === 'gue_danseur_so') {
      const backCount =
        nextDuelist.supports.filter(Boolean).length + nextDuelist.traps.filter(Boolean).length;
      const dmg = backCount * 250;
      if (dmg > 0) {
        nextEnemy.hp = Math.max(0, nextEnemy.hp - dmg);
        if (side === 'player') summonBurnToAi += dmg;
        vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FOUDRE', label: `-${dmg} PV` });
      }
    } else if (card.id === 'gue_lancier_logone' && nextDuelist.breath >= 2) {
      fightersCopy[chosenSlot] = { ...newFighter, currentAtk: newFighter.currentAtk + 250 };
      nextDuelist = { ...nextDuelist, fighters: fightersCopy };
    } else if (card.id === 'gue_pyromancien_bamoun') {
      nextEnemy.hp = Math.max(0, nextEnemy.hp - 350);
      if (side === 'player') summonBurnToAi += 350;
      vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FEU', label: '-350 PV' });
      shake = 'medium';
    } else if (card.id === 'gue_sentinelle_vent') {
      nextDuelist = {
        ...nextDuelist,
        fighters: nextDuelist.fighters.map((f, idx) =>
          f && idx !== chosenSlot && (f.affinity === 'AIR' || f.affinity === 'FOUDRE')
            ? { ...f, currentAtk: f.currentAtk + 200 }
            : f
        ),
      };
    } else if (card.id === 'gue_lion_benoue') {
      nextEnemy.hp = Math.max(0, nextEnemy.hp - 500);
      if (side === 'player') summonBurnToAi += 500;
      vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FOUDRE', label: '-500 PV' });
      shake = 'heavy';
    } else if (card.id === 'gue_amiral_sawa') {
      nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 400);
      let bestIdx = -1;
      let bestAtk = -1;
      nextEnemy.fighters.forEach((f, i) => {
        if (f && f.currentAtk > bestAtk) {
          bestAtk = f.currentAtk;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
        const copy = [...nextEnemy.fighters];
        copy[bestIdx] = {
          ...copy[bestIdx]!,
          currentAtk: Math.max(0, copy[bestIdx]!.currentAtk - 350),
        };
        nextEnemy = { ...nextEnemy, fighters: copy };
      }
    } else if (card.id === 'gue_gardien_nyong') {
      let bestIdx = -1;
      let bestAtk = -1;
      nextEnemy.fighters.forEach((f, i) => {
        if (f && f.currentAtk > bestAtk) {
          bestAtk = f.currentAtk;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
        const copy = [...nextEnemy.fighters];
        copy[bestIdx] = {
          ...copy[bestIdx]!,
          currentAtk: Math.max(0, copy[bestIdx]!.currentAtk - 400),
          currentDef: Math.max(0, copy[bestIdx]!.currentDef - 400),
        };
        nextEnemy = { ...nextEnemy, fighters: copy };
      }
    } else if (card.id === 'gue_colosse_bamileke') {
      let bestIdx = -1;
      let bestScore = -1;
      nextEnemy.fighters.forEach((f, i) => {
        if (!f) return;
        const score = f.currentAtk + (f.posture === 'ATTAQUE' ? 1000 : 0);
        if (score > bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      });
      if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
        const targetF = nextEnemy.fighters[bestIdx]!;
        const copy = [...nextEnemy.fighters];
        copy[bestIdx] =
          targetF.posture === 'ATTAQUE'
            ? { ...targetF, posture: 'DEFENSE' }
            : { ...targetF, currentAtk: Math.max(0, targetF.currentAtk - 200) };
        nextEnemy = { ...nextEnemy, fighters: copy };
        vfx.push({
          id: nextUid('vfx'),
          kind: 'SHIELD_BLOCK',
          targetSide: enemySide,
          slotIndex: bestIdx,
          affinity: 'TERRE',
          label: 'Posture figée',
        });
      }
    } else if (card.id === 'anc_tisseur_kuba' && nextDuelist.ancestorsWorld.length > 0) {
      const revived = nextDuelist.ancestorsWorld[nextDuelist.ancestorsWorld.length - 1];
      nextDuelist = {
        ...nextDuelist,
        hp: Math.max(0, nextDuelist.hp - 300),
        ancestorsWorld: nextDuelist.ancestorsWorld.slice(0, -1),
        usedAncestorUids: nextDuelist.usedAncestorUids.filter((u) => u !== revived.uid),
        hand: [...nextDuelist.hand, revived],
      };
      vfx.push({
        id: nextUid('vfx'),
        kind: 'ANCESTOR',
        targetSide: side,
        slotIndex: chosenSlot,
        affinity: 'ETHER',
        label: 'Rappel · -300 PV',
      });
    }

    let builtState: DuelState = {
      ...state,
      [side]: nextDuelist,
      [enemySide]: nextEnemy,
      stats: {
        ...state.stats,
        cardsPlayed: state.stats.cardsPlayed + (side === 'player' ? 1 : 0),
        fightersDefeated: state.stats.fightersDefeated + summonKills,
        totalDamageDealt:
          state.stats.totalDamageDealt +
          summonBurnToAi +
          (side === 'player' ? sacrificeAmuletDmg : 0),
      },
      log: addLog(state.log, state.turn, side, `${logText} (${posture}).`),
    };
    const trapResult = triggerEnemyTrapIfReady(builtState, 'ON_ENEMY_SUMMON', side, chosenSlot);
    builtState = checkWinner(trapResult.state);
    if (trapResult.triggeredName) {
      sound = 'seal';
      shake = 'medium';
      vfx.push({ id: nextUid('vfx'), kind: 'TRAP_FLASH', targetSide: enemySide, label: trapResult.triggeredName });
    }
    return {
      state: builtState,
      shake,
      sound: builtState.winner ? 'victory' : sound,
      haptic: trapResult.triggeredName ? 'trap' : 'medium',
      vfx,
    };
  }

  if (card.slotRole === 'SOUTIEN') {
    const sSlot =
      slotIndex !== undefined && nextDuelist.supports[slotIndex] === null
        ? slotIndex
        : nextDuelist.supports.findIndex((s) => s === null);
    if (sSlot < 0) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };

    const supCopy = [...nextDuelist.supports];
    supCopy[sSlot] = {
      uid: cardInst.uid,
      cardId: card.id,
      affinity: card.affinity,
      activatedThisTurn: false,
    };
    nextDuelist = { ...nextDuelist, supports: supCopy };
    vfx.push({
      id: nextUid('vfx'),
      kind: 'SUPPORT',
      targetSide: side,
      slotIndex: sSlot,
      affinity: card.affinity,
      label: card.name,
    });

    let builtState: DuelState = {
      ...state,
      [side]: nextDuelist,
      [enemySide]: nextEnemy,
      stats: {
        ...state.stats,
        cardsPlayed: state.stats.cardsPlayed + (side === 'player' ? 1 : 0),
      },
      log: addLog(state.log, state.turn, side, `${logText} en zone Soutien.`),
    };
    const trapRes = triggerEnemyTrapIfReady(builtState, 'ON_ENEMY_EVENT_OR_SUPPORT', side);
    builtState = checkWinner(trapRes.state);
    if (trapRes.triggeredName) {
      vfx.push({ id: nextUid('vfx'), kind: 'TRAP_FLASH', targetSide: enemySide, label: trapRes.triggeredName });
    }
    return {
      state: builtState,
      shake: trapRes.triggeredName ? 'medium' : 'light',
      sound: trapRes.triggeredName ? 'seal' : 'card',
      haptic: trapRes.triggeredName ? 'trap' : 'light',
      vfx,
    };
  }

  if (card.slotRole === 'PIEGE') {
    const tSlot =
      slotIndex !== undefined && nextDuelist.traps[slotIndex] === null
        ? slotIndex
        : nextDuelist.traps.findIndex((t) => t === null);
    if (tSlot < 0) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };

    const trapsCopy = [...nextDuelist.traps];
    trapsCopy[tSlot] = {
      uid: cardInst.uid,
      cardId: card.id,
      revealed: false,
      setTurn: state.turn,
    };
    nextDuelist = { ...nextDuelist, traps: trapsCopy };

    return {
      state: {
        ...state,
        [side]: nextDuelist,
        [enemySide]: nextEnemy,
        stats: {
          ...state.stats,
          cardsPlayed: state.stats.cardsPlayed + (side === 'player' ? 1 : 0),
        },
        log: addLog(state.log, state.turn, side, `${nextDuelist.name} pose un Piège face cachée.`),
      },
      shake: 'none',
      sound: 'seal',
      haptic: 'light',
      vfx: [],
    };
  }

  if (card.slotRole === 'ARTEFACT') {
    if (nextDuelist.artifact) {
      nextDuelist.ancestorsWorld = [
        ...nextDuelist.ancestorsWorld,
        { uid: nextDuelist.artifact.uid, cardId: nextDuelist.artifact.cardId },
      ];
    }
    nextDuelist.artifact = {
      uid: cardInst.uid,
      cardId: card.id,
      turnsRemaining: card.durationTurns ?? 3,
      ownerSide: side,
    };

    return {
      state: checkWinner({
        ...state,
        [side]: nextDuelist,
        [enemySide]: nextEnemy,
        stats: {
          ...state.stats,
          cardsPlayed: state.stats.cardsPlayed + (side === 'player' ? 1 : 0),
        },
        log: addLog(
          state.log,
          state.turn,
          side,
          `${nextDuelist.name} équipe l’Artefact ${card.name} (${card.durationTurns ?? 3} tours).`
        ),
      }),
      shake: 'light',
      sound: 'drum_light',
      haptic: 'medium',
      vfx: [
        { id: nextUid('vfx'), kind: 'ARTIFACT', targetSide: side, affinity: card.affinity, label: card.name },
      ],
    };
  }

  if (card.slotRole === 'EVENEMENT') {
    // Remplacer l'ancien événement s'il existe
    let nextPlayer = side === 'player' ? nextDuelist : nextEnemy;
    let nextAi = side === 'ai' ? nextDuelist : nextEnemy;
    if (state.activeEvent) {
      const oldOwner = state.activeEvent.ownerSide;
      if (oldOwner === 'player') {
        nextPlayer = {
          ...nextPlayer,
          ancestorsWorld: [
            ...nextPlayer.ancestorsWorld,
            { uid: state.activeEvent.uid, cardId: state.activeEvent.cardId },
          ],
          convergenceCountdown: null,
        };
      } else {
        nextAi = {
          ...nextAi,
          ancestorsWorld: [
            ...nextAi.ancestorsWorld,
            { uid: state.activeEvent.uid, cardId: state.activeEvent.cardId },
          ],
          convergenceCountdown: null,
        };
      }
    }

    let builtState: DuelState = {
      ...state,
      player: nextPlayer,
      ai: nextAi,
      stats: {
        ...state.stats,
        cardsPlayed: state.stats.cardsPlayed + (side === 'player' ? 1 : 0),
      },
      activeEvent: {
        uid: cardInst.uid,
        cardId: card.id,
        ownerSide: side,
        playedTurn: state.turn,
      },
      log: addLog(
        state.log,
        state.turn,
        side,
        `Événement activé : ${card.name} remplace les conditions du terrain !`
      ),
    };

    const trapRes = triggerEnemyTrapIfReady(builtState, 'ON_ENEMY_EVENT_OR_SUPPORT', side);
    builtState = checkWinner(trapRes.state);

    const eventVfx: VisualVfx[] = [
      {
        id: nextUid('vfx'),
        kind: 'EVENT',
        targetSide: 'center',
        affinity: card.affinity,
        label: card.name,
      },
    ];
    if (trapRes.triggeredName) {
      eventVfx.push({
        id: nextUid('vfx'),
        kind: 'TRAP_FLASH',
        targetSide: enemySide,
        label: trapRes.triggeredName,
      });
    }

    return {
      state: builtState,
      shake: 'medium',
      sound: trapRes.triggeredName ? 'seal' : 'drum_medium',
      haptic: 'medium',
      vfx: eventVfx,
    };
  }

  return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
}

export function activateSupport(
  state: DuelState,
  side: 'player' | 'ai',
  slotIndex: number
): EngineActionOutcome {
  if (state.winner || state.activeSide !== side || state.phase !== 'ACTION') {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }
  const duelist = state[side];
  const sup = duelist.supports[slotIndex];
  if (!sup || sup.activatedThisTurn) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const card = CARD_MAP[sup.cardId];
  if (!card) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };

  if ((sup.cardId === 'esp_mvet_sagesse' || sup.cardId === 'esp_souffle_korup') && duelist.breath < 1) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const enemySide = side === 'player' ? 'ai' : 'player';
  let nextDuelist: DuelistState = {
    ...duelist,
    supports: duelist.supports.map((s, i) => (i === slotIndex && s ? { ...s, activatedThisTurn: true } : s)),
  };
  let nextEnemy = state[enemySide];
  const vfx: VisualVfx[] = [
    {
      id: nextUid('vfx'),
      kind: 'SUPPORT',
      targetSide: side,
      slotIndex,
      affinity: card.affinity,
      label: card.name,
    },
  ];
  let supDmgToAi = 0;

  if (sup.cardId === 'anc_pretresse_ngondo') {
    nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 400);
    vfx.push({ id: nextUid('vfx'), kind: 'HEAL', targetSide: side, affinity: 'EAU', label: '+400 PV' });
  } else if (sup.cardId === 'anc_racine_baobab') {
    nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 250);
    vfx.push({ id: nextUid('vfx'), kind: 'HEAL', targetSide: side, affinity: 'VEGETATION', label: '+250 PV' });
  } else if (sup.cardId === 'esp_tamtam_appel') {
    let bestIdx = -1;
    let bestAtk = -1;
    nextDuelist.fighters.forEach((f, idx) => {
      if (f && f.currentAtk > bestAtk) {
        bestAtk = f.currentAtk;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && nextDuelist.fighters[bestIdx]) {
      const fCopy = [...nextDuelist.fighters];
      fCopy[bestIdx] = {
        ...fCopy[bestIdx]!,
        currentAtk: fCopy[bestIdx]!.currentAtk + 400,
        currentDef: fCopy[bestIdx]!.currentDef + 150,
      };
      nextDuelist.fighters = fCopy;
    }
  } else if (sup.cardId === 'esp_cola_paix') {
    nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 300);
    nextDuelist.breath += 1;
    vfx.push({ id: nextUid('vfx'), kind: 'BREATH', targetSide: side, affinity: 'VEGETATION', label: '+1 Souffle · +300 PV' });
  } else if (sup.cardId === 'esp_mvet_sagesse') {
    nextDuelist.breath -= 1;
    if (nextDuelist.deck.length > 0) {
      const [drawn, ...rest] = nextDuelist.deck;
      nextDuelist.deck = rest;
      nextDuelist.hand = [...nextDuelist.hand, drawn];
    }
    nextDuelist.fighters = nextDuelist.fighters.map((f) =>
      f ? { ...f, currentAtk: f.currentAtk + 150 } : null
    );
  } else if (sup.cardId === 'esp_eclair_orisha') {
    let bestIdx = -1;
    let bestAtk = -1;
    nextEnemy.fighters.forEach((f, idx) => {
      if (f && f.currentAtk > bestAtk) {
        bestAtk = f.currentAtk;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
      const eCopy = [...nextEnemy.fighters];
      eCopy[bestIdx] = {
        ...eCopy[bestIdx]!,
        currentAtk: Math.max(0, eCopy[bestIdx]!.currentAtk - 350),
      };
      nextEnemy = { ...nextEnemy, fighters: eCopy };
    }
    nextEnemy.hp = Math.max(0, nextEnemy.hp - 150);
    if (side === 'player') supDmgToAi += 150;
    vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FOUDRE', label: '-150 PV' });
  } else if (sup.cardId === 'esp_alize_transmut') {
    let leadDone = false;
    nextDuelist.fighters = nextDuelist.fighters.map((f) => {
      if (!f) return null;
      const updated: BoardFighter = {
        ...f,
        currentAtk: f.currentAtk + 250,
        currentDef: f.currentDef + 250,
        affinity: !leadDone ? 'AIR' : f.affinity,
      };
      leadDone = true;
      return updated;
    });
  } else if (sup.cardId === 'esp_souffle_korup') {
    nextDuelist.breath -= 1;
    let bestIdx = -1;
    let bestScore = -1;
    nextEnemy.fighters.forEach((f, idx) => {
      if (!f) return;
      const score = f.currentAtk + (f.posture === 'ATTAQUE' ? 900 : 0);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && nextEnemy.fighters[bestIdx]) {
      const eCopy = [...nextEnemy.fighters];
      eCopy[bestIdx] = {
        ...eCopy[bestIdx]!,
        posture: 'DEFENSE',
        currentDef: Math.max(0, eCopy[bestIdx]!.currentDef - 300),
      };
      nextEnemy = { ...nextEnemy, fighters: eCopy };
      vfx.push({
        id: nextUid('vfx'),
        kind: 'SHIELD_BLOCK',
        targetSide: enemySide,
        slotIndex: bestIdx,
        affinity: 'AIR',
        label: '-300 DEF',
      });
    }
    if (nextDuelist.hp < nextEnemy.hp) {
      nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 250);
      vfx.push({ id: nextUid('vfx'), kind: 'HEAL', targetSide: side, affinity: 'AIR', label: '+250 PV' });
    }
  } else if (sup.cardId === 'esp_forge_mandara') {
    let weakIdx = -1;
    let lowAtk = 999999;
    nextDuelist.fighters.forEach((f, idx) => {
      if (f && f.currentAtk < lowAtk) {
        lowAtk = f.currentAtk;
        weakIdx = idx;
      }
    });
    if (weakIdx >= 0 && nextDuelist.fighters[weakIdx]) {
      const fCopy = [...nextDuelist.fighters];
      fCopy[weakIdx] = { ...fCopy[weakIdx]!, currentAtk: fCopy[weakIdx]!.currentAtk + 300 };
      nextDuelist.fighters = fCopy;
    }
    if (nextDuelist.ancestorsWorld.length >= 2) {
      nextDuelist.breath += 1;
      vfx.push({ id: nextUid('vfx'), kind: 'BREATH', targetSide: side, affinity: 'FEU', label: '+1 Souffle' });
    } else {
      nextEnemy.hp = Math.max(0, nextEnemy.hp - 150);
      if (side === 'player') supDmgToAi += 150;
      vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: enemySide, affinity: 'FEU', label: '-150 PV' });
    }
  }

  const nextState = checkWinner({
    ...state,
    [side]: nextDuelist,
    [enemySide]: nextEnemy,
    stats: {
      ...state.stats,
      totalDamageDealt: state.stats.totalDamageDealt + supDmgToAi,
    },
    log: addLog(state.log, state.turn, side, `${nextDuelist.name} active le Soutien ${card.name}.`),
  });

  return {
    state: nextState,
    shake: 'light',
    sound: nextState.winner ? 'victory' : 'drum_light',
    haptic: 'light',
    vfx,
  };
}

export function activateAncestorFromGraveyard(
  state: DuelState,
  side: 'player' | 'ai',
  ancestorUid: string
): EngineActionOutcome {
  if (state.winner || state.activeSide !== side || state.phase !== 'ACTION') {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }
  const duelist = state[side];
  if (duelist.usedAncestorUids.includes(ancestorUid)) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }
  const inst = duelist.ancestorsWorld.find((a) => a.uid === ancestorUid);
  if (!inst) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  const card = CARD_MAP[inst.cardId];
  if (!card || card.family !== 'ANCETRE' || !card.ancestorPowerCost) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }
  if (duelist.breath < card.ancestorPowerCost) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  let nextDuelist: DuelistState = {
    ...duelist,
    breath: duelist.breath - card.ancestorPowerCost,
    usedAncestorUids: [...duelist.usedAncestorUids, ancestorUid],
  };
  const vfx: VisualVfx[] = [
    {
      id: nextUid('vfx'),
      kind: 'ANCESTOR',
      targetSide: side,
      affinity: card.affinity,
      label: `Ancêtre · ${card.name}`,
    },
  ];

  if (card.id === 'anc_mbombog') {
    nextDuelist.fighters = nextDuelist.fighters.map((f) =>
      f ? { ...f, currentDef: f.currentDef + 400 } : null
    );
  } else if (card.id === 'anc_fon_bafut') {
    nextDuelist.fighters = nextDuelist.fighters.map((f) =>
      f ? { ...f, currentAtk: f.currentAtk + 350 } : null
    );
  } else if (card.id === 'anc_griot_faro' && nextDuelist.deck.length > 0) {
    const [drawn, ...rest] = nextDuelist.deck;
    nextDuelist.deck = rest;
    nextDuelist.hand = [...nextDuelist.hand, drawn];
  } else if (card.id === 'anc_forgeron_tikar') {
    let bestIdx = -1;
    let bestAtk = -1;
    nextDuelist.fighters.forEach((f, idx) => {
      if (f && f.currentAtk > bestAtk) {
        bestAtk = f.currentAtk;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && nextDuelist.fighters[bestIdx]) {
      const fCopy = [...nextDuelist.fighters];
      fCopy[bestIdx] = { ...fCopy[bestIdx]!, currentAtk: fCopy[bestIdx]!.currentAtk + 400 };
      nextDuelist.fighters = fCopy;
    }
  } else if (card.id === 'anc_pretresse_ngondo') {
    nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 550);
    vfx.push({ id: nextUid('vfx'), kind: 'HEAL', targetSide: side, affinity: 'EAU', label: '+550 PV' });
  } else if (card.id === 'anc_racine_baobab') {
    nextDuelist.hp = Math.min(nextDuelist.maxHp, nextDuelist.hp + 250);
    nextDuelist.fighters = nextDuelist.fighters.map((f) =>
      f ? { ...f, currentAtk: f.currentAtk + 300, currentDef: f.currentDef + 300 } : null
    );
  } else if (card.id === 'anc_serment_actes') {
    nextDuelist.breath += 2;
    if (nextDuelist.deck.length > 0) {
      const [drawn, ...rest] = nextDuelist.deck;
      nextDuelist.deck = rest;
      nextDuelist.hand = [...nextDuelist.hand, drawn];
    }
  } else if (card.id === 'anc_tisseur_kuba') {
    const fighterIdx = [...nextDuelist.ancestorsWorld]
      .reverse()
      .findIndex((a) => a.uid !== ancestorUid && CARD_MAP[a.cardId]?.slotRole === 'COMBATTANT');
    if (fighterIdx >= 0) {
      const realIdx = nextDuelist.ancestorsWorld.length - 1 - fighterIdx;
      const recalled = nextDuelist.ancestorsWorld[realIdx];
      nextDuelist.ancestorsWorld = nextDuelist.ancestorsWorld.filter((_, i) => i !== realIdx);
      nextDuelist.usedAncestorUids = nextDuelist.usedAncestorUids.filter((u) => u !== recalled.uid);
      nextDuelist.hand = [...nextDuelist.hand, recalled];
    }
    nextDuelist.fighters = nextDuelist.fighters.map((f) =>
      f ? { ...f, currentAtk: f.currentAtk + 200 } : null
    );
  }

  return {
    state: {
      ...state,
      [side]: nextDuelist,
      log: addLog(
        state.log,
        state.turn,
        side,
        `${nextDuelist.name} invoque l’influence de ${card.name} depuis le Monde des Ancêtres !`
      ),
    },
    shake: 'light',
    sound: 'drum_medium',
    haptic: 'medium',
    vfx,
  };
}

export function toggleFighterPosture(
  state: DuelState,
  side: 'player' | 'ai',
  slotIndex: number
): EngineActionOutcome {
  if (state.winner || state.activeSide !== side || state.phase !== 'ACTION') {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }
  const duelist = state[side];
  const fighter = duelist.fighters[slotIndex];
  if (!fighter || fighter.postureChangedThisTurn) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const nextPosture: Posture = fighter.posture === 'ATTAQUE' ? 'DEFENSE' : 'ATTAQUE';
  const copy = [...duelist.fighters];
  copy[slotIndex] = { ...fighter, posture: nextPosture, postureChangedThisTurn: true };

  const card = CARD_MAP[fighter.cardId];
  return {
    state: {
      ...state,
      [side]: { ...duelist, fighters: copy },
      log: addLog(
        state.log,
        state.turn,
        side,
        `${card?.name ?? 'Combattant'} passe en posture ${nextPosture}.`
      ),
    },
    shake: 'none',
    sound: 'card',
    haptic: 'light',
    vfx: [],
  };
}

export function declareAttack(params: {
  state: DuelState;
  attackerSide: 'player' | 'ai';
  attackerSlot: number;
  targetSlot: number | null;
}): EngineActionOutcome {
  const { state, attackerSide, attackerSlot, targetSlot } = params;
  if (state.winner || state.activeSide !== attackerSide || state.phase !== 'COMBAT') {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const defenderSide = attackerSide === 'player' ? 'ai' : 'player';
  let attackerDuelist = state[attackerSide];
  let defenderDuelist = state[defenderSide];

  const attacker = attackerDuelist.fighters[attackerSlot];
  if (!attacker || attacker.posture !== 'ATTAQUE' || attacker.hasAttackedThisTurn) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const attackerDef = CARD_MAP[attacker.cardId];
  if (!attackerDef) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };

  // Une attaque consomme toujours l'action du combattant, même si elle est
  // interceptée par un piège ou frappe directement les PV. Sans ce verrou,
  // l'IA pouvait sélectionner le même attaquant à chaque étape automatique.
  attackerDuelist = {
    ...attackerDuelist,
    fighters: attackerDuelist.fighters.map((fighter, index) =>
      index === attackerSlot && fighter
        ? { ...fighter, hasAttackedThisTurn: true }
        : fighter
    ),
  };

  const enemyHasFighters = defenderDuelist.fighters.some((f) => f !== null);
  if (targetSlot === null && enemyHasFighters && !attackerDef.canDirectAttack) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }
  if (targetSlot !== null && !defenderDuelist.fighters[targetSlot]) {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  const baseAtkStats = getEffectiveStats(state, attackerSide, attackerSlot);

  // 1. Vérifier les Pièges ennemis (ON_DIRECT_ATTACK ou ON_ENEMY_ATTACK)
  const trapIdx = defenderDuelist.traps.findIndex((t) => {
    if (!t || t.setTurn >= state.turn) return false;
    const td = CARD_MAP[t.cardId];
    if (!td) return false;
    if (targetSlot === null && td.trapTrigger === 'ON_DIRECT_ATTACK') return true;
    return td.trapTrigger === 'ON_ENEMY_ATTACK';
  });

  if (trapIdx >= 0) {
    const trap = defenderDuelist.traps[trapIdx]!;
    const trapDef = CARD_MAP[trap.cardId]!;
    const tCopy = [...defenderDuelist.traps];
    tCopy[trapIdx] = null;
    defenderDuelist = {
      ...defenderDuelist,
      traps: tCopy,
      ancestorsWorld: [...defenderDuelist.ancestorsWorld, { uid: trap.uid, cardId: trap.cardId }],
    };

    const trapDestroyedSlots: { side: 'player' | 'ai'; slot: number; affinity: Affinity }[] = [];
    let attackerDestroyedByTrap = false;

    if (trapDef.id === 'pie_ngondo') {
      const fCopy = [...attackerDuelist.fighters];
      if (fCopy[attackerSlot]) {
        fCopy[attackerSlot] = {
          ...fCopy[attackerSlot]!,
          posture: 'DEFENSE',
          currentAtk: Math.max(0, fCopy[attackerSlot]!.currentAtk - 400),
        };
      }
      attackerDuelist = { ...attackerDuelist, fighters: fCopy };
    } else if (trapDef.id === 'pie_miroir_bamendjou') {
      const effAtk = baseAtkStats.atk;
      if (effAtk >= 1300) {
        const mirRes = sendFighterToAncestors(attackerDuelist, attackerSlot, false);
        attackerDuelist = mirRes.duelist;
        attackerDestroyedByTrap = true;
        trapDestroyedSlots.push({
          side: attackerSide,
          slot: attackerSlot,
          affinity: attacker.affinity,
        });
        if (mirRes.amuletBurnDamage > 0) {
          defenderDuelist = {
            ...defenderDuelist,
            hp: Math.max(0, defenderDuelist.hp - mirRes.amuletBurnDamage),
          };
        }
      }
      attackerDuelist = { ...attackerDuelist, hp: Math.max(0, attackerDuelist.hp - 400) };
    } else if (trapDef.id === 'anc_serment_actes') {
      defenderDuelist = {
        ...defenderDuelist,
        hp: Math.min(defenderDuelist.maxHp, defenderDuelist.hp + 500),
      };
      if (defenderDuelist.deck.length > 0) {
        const [d, ...rest] = defenderDuelist.deck;
        defenderDuelist = { ...defenderDuelist, deck: rest, hand: [...defenderDuelist.hand, d] };
      }
    } else if (trapDef.id === 'pie_sable_benoue') {
      const fCopy = [...attackerDuelist.fighters];
      if (fCopy[attackerSlot]) {
        fCopy[attackerSlot] = {
          ...fCopy[attackerSlot]!,
          posture: 'DEFENSE',
          currentAtk: Math.max(0, fCopy[attackerSlot]!.currentAtk - 300),
        };
      }
      attackerDuelist = {
        ...attackerDuelist,
        fighters: fCopy,
        breath: Math.max(0, attackerDuelist.breath - 1),
      };
    }

    const trapState = checkWinner({
      ...state,
      [attackerSide]: attackerDuelist,
      [defenderSide]: defenderDuelist,
      stats: {
        ...state.stats,
        trapsTriggered: state.stats.trapsTriggered + 1,
        totalDamageDealt:
          state.stats.totalDamageDealt +
          (defenderSide === 'player' && trapDef.id === 'pie_miroir_bamendjou' ? 400 : 0),
      },
      log: addLog(
        state.log,
        state.turn,
        defenderSide,
        `Piège déclenché : ${trapDef.name} contre l’assaut de ${attackerDef.name} !`
      ),
    });

    const trapDmg = trapDef.id === 'pie_miroir_bamendjou' ? 400 : 0;

    return {
      state: trapState,
      shake: 'heavy',
      sound: 'seal',
      haptic: 'trap',
      vfx: [
        {
          id: nextUid('vfx'),
          kind: 'TRAP_FLASH',
          targetSide: defenderSide,
          affinity: trapDef.affinity,
          label: trapDef.name,
        },
      ],
      attackInfo: {
        attackerSide,
        attackerSlot,
        attackerCardId: attacker.cardId,
        attackerAffinity: attacker.affinity,
        targetSlot,
        targetCardId: targetSlot !== null ? defenderDuelist.fighters[targetSlot]?.cardId : undefined,
        targetAffinity: targetSlot !== null ? defenderDuelist.fighters[targetSlot]?.affinity : undefined,
        baseAtk: baseAtkStats.atk,
        effectiveAtk: baseAtkStats.atk,
        elementalRelation: 'NEUTRAL',
        elementalPercentDelta: 0,
        impactTier: attackerDestroyedByTrap ? 'HEAVY' : 'NORMAL',
        damagedSide: trapDmg > 0 ? attackerSide : 'none',
        damageAmount: trapDmg,
        outcomeText: trapDef.name,
        subLabel: 'Attaque interceptée par un Piège !',
        blockedByDefense: true,
        attackerDestroyed: attackerDestroyedByTrap,
        trapTriggeredName: trapDef.name,
        destroyedSlots: trapDestroyedSlots,
      },
    };
  }

  // 2. Attaque directe sur les PV
  if (targetSlot === null) {
    const dmg = baseAtkStats.atk;
    const nextHp = Math.max(0, defenderDuelist.hp - dmg);
    defenderDuelist = { ...defenderDuelist, hp: nextHp };
    const nextState = checkWinner({
      ...state,
      [attackerSide]: attackerDuelist,
      [defenderSide]: defenderDuelist,
      stats: {
        ...state.stats,
        totalDamageDealt: state.stats.totalDamageDealt + (attackerSide === 'player' ? dmg : 0),
      },
      log: addLog(
        state.log,
        state.turn,
        attackerSide,
        `${attackerDef.name} frappe directement ${defenderDuelist.name} (-${dmg} PV) !`
      ),
    });

    const directTier: ImpactTier =
      nextState.winner || dmg >= 1800
        ? 'CRITICAL'
        : dmg >= 1100
        ? 'HEAVY'
        : dmg >= 550
        ? 'NORMAL'
        : 'LIGHT';
    const bigHpDrop =
      Boolean(nextState.winner) ||
      dmg >= 1500 ||
      nextHp <= Math.round(defenderDuelist.maxHp * 0.3);

    return {
      state: nextState,
      shake: directTier === 'CRITICAL' || directTier === 'HEAVY' ? 'heavy' : directTier === 'NORMAL' ? 'medium' : 'light',
      sound: nextState.winner ? 'victory' : 'drum_heavy',
      haptic: 'heavy',
      vfx: [
        {
          id: nextUid('vfx'),
          kind: 'DAMAGE',
          targetSide: defenderSide,
          affinity: attacker.affinity,
          label: `-${dmg} PV`,
        },
      ],
      attackInfo: {
        attackerSide,
        attackerSlot,
        attackerCardId: attacker.cardId,
        attackerAffinity: attacker.affinity,
        targetSlot: null,
        baseAtk: dmg,
        effectiveAtk: dmg,
        elementalRelation: 'NEUTRAL',
        elementalPercentDelta: 0,
        impactTier: directTier,
        damagedSide: defenderSide,
        damageAmount: dmg,
        outcomeText: `-${dmg} PV`,
        subLabel: `${attackerDef.name} · Frappe directe`,
        bigHpDrop,
      },
    };
  }

  // 3. Duel Combattant vs Combattant avec modificateur élémentaire (+25 % / -20 %)
  const defender = defenderDuelist.fighters[targetSlot]!;
  const defenderDef = CARD_MAP[defender.cardId]!;
  const defStats = getEffectiveStats(state, defenderSide, targetSlot);

  const elemental = applyElementalAttackModifier(
    baseAtkStats.atk,
    attacker.affinity,
    defender.affinity
  );
  const effectiveAtk = elemental.effectiveAtk;
  const affinityTag =
    elemental.relation === 'ADVANTAGE'
      ? ` (+${elemental.percentDelta}% Faiblesse)`
      : elemental.relation === 'RESISTED'
      ? ` (${elemental.percentDelta}% Résisté)`
      : '';

  let damagedSide: 'player' | 'ai' | 'none' = 'none';
  let damageAmount = 0;
  let outcomeText = '';
  let subLabel = `${attackerDef.name} vs ${defenderDef.name}${affinityTag}`;
  const vfx: VisualVfx[] = [];
  let shake: ShakeIntensity = 'medium';
  let aiDefeated = 0;
  let playerDealtDmg = 0;
  const targetWasDefense = defender.posture === 'DEFENSE';
  let blockedByDefense = false;
  let targetSurvived = false;
  let attackerDestroyed = false;
  const destroyedSlots: { side: 'player' | 'ai'; slot: number; affinity: Affinity }[] = [];

  if (defender.posture === 'ATTAQUE') {
    if (effectiveAtk > defStats.atk) {
      const diff = effectiveAtk - defStats.atk;
      const defFallen = sendFighterToAncestors(defenderDuelist, targetSlot, false);
      defenderDuelist = defFallen.duelist;
      destroyedSlots.push({ side: defenderSide, slot: targetSlot, affinity: defender.affinity });
      vfx.push({ id: nextUid('vfx'), kind: 'SHATTER', targetSide: defenderSide, slotIndex: targetSlot, affinity: defender.affinity });
      if (defFallen.amuletBurnDamage > 0) {
        attackerDuelist = { ...attackerDuelist, hp: Math.max(0, attackerDuelist.hp - defFallen.amuletBurnDamage) };
        if (defenderSide === 'player') playerDealtDmg += defFallen.amuletBurnDamage;
      }
      if (attacker.cardId === 'gue_champion_makossa') {
        attackerDuelist = { ...attackerDuelist, breath: attackerDuelist.breath + 1 };
        vfx.push({ id: nextUid('vfx'), kind: 'BREATH', targetSide: attackerSide, slotIndex: attackerSlot, affinity: 'FOUDRE', label: '+1 Souffle' });
      }
      if (defenderSide === 'ai') aiDefeated += 1;
      if (diff > 0) {
        defenderDuelist = { ...defenderDuelist, hp: Math.max(0, defenderDuelist.hp - diff) };
        damagedSide = defenderSide;
        damageAmount = diff;
        if (attackerSide === 'player') playerDealtDmg += diff;
      }
      outcomeText = diff > 0 ? `-${diff} PV` : 'Détruit !';
      subLabel = `${defenderDef.name} vaincu${affinityTag}`;
      vfx.push({ id: nextUid('vfx'), kind: 'SLASH', targetSide: defenderSide, slotIndex: targetSlot, affinity: attacker.affinity });
      if (diff > 0) {
        vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: defenderSide, affinity: attacker.affinity, label: `-${diff} PV` });
      }
      shake = diff >= 800 || elemental.relation === 'ADVANTAGE' ? 'heavy' : 'medium';
    } else if (effectiveAtk === defStats.atk) {
      const atkFallen = sendFighterToAncestors(attackerDuelist, attackerSlot, false);
      const defFallen = sendFighterToAncestors(defenderDuelist, targetSlot, false);
      attackerDuelist = atkFallen.duelist;
      defenderDuelist = defFallen.duelist;
      attackerDestroyed = true;
      if (atkFallen.amuletBurnDamage > 0) {
        defenderDuelist = { ...defenderDuelist, hp: Math.max(0, defenderDuelist.hp - atkFallen.amuletBurnDamage) };
        if (attackerSide === 'player') playerDealtDmg += atkFallen.amuletBurnDamage;
      }
      if (defFallen.amuletBurnDamage > 0) {
        attackerDuelist = { ...attackerDuelist, hp: Math.max(0, attackerDuelist.hp - defFallen.amuletBurnDamage) };
        if (defenderSide === 'player') playerDealtDmg += defFallen.amuletBurnDamage;
      }
      destroyedSlots.push(
        { side: attackerSide, slot: attackerSlot, affinity: attacker.affinity },
        { side: defenderSide, slot: targetSlot, affinity: defender.affinity }
      );
      aiDefeated += 1;
      outcomeText = 'Double Destruction';
      subLabel = `Égalité d’ATK (${effectiveAtk})${affinityTag}`;
      shake = 'heavy';
      vfx.push(
        { id: nextUid('vfx'), kind: 'SLASH', targetSide: defenderSide, slotIndex: targetSlot, affinity: attacker.affinity },
        { id: nextUid('vfx'), kind: 'SHATTER', targetSide: defenderSide, slotIndex: targetSlot, affinity: defender.affinity },
        { id: nextUid('vfx'), kind: 'SHATTER', targetSide: attackerSide, slotIndex: attackerSlot, affinity: attacker.affinity }
      );
    } else {
      const diff = defStats.atk - effectiveAtk;
      const atkFallen = sendFighterToAncestors(attackerDuelist, attackerSlot, false);
      attackerDuelist = atkFallen.duelist;
      attackerDestroyed = true;
      targetSurvived = true;
      if (atkFallen.amuletBurnDamage > 0) {
        defenderDuelist = { ...defenderDuelist, hp: Math.max(0, defenderDuelist.hp - atkFallen.amuletBurnDamage) };
        if (attackerSide === 'player') playerDealtDmg += atkFallen.amuletBurnDamage;
      }
      destroyedSlots.push({ side: attackerSide, slot: attackerSlot, affinity: attacker.affinity });
      attackerDuelist = { ...attackerDuelist, hp: Math.max(0, attackerDuelist.hp - diff) };
      damagedSide = attackerSide;
      damageAmount = diff;
      if (attackerSide === 'ai') {
        aiDefeated += 1;
        playerDealtDmg += diff;
      }
      outcomeText = `-${diff} PV`;
      subLabel = `${attackerDef.name} brisé par la riposte${affinityTag}`;
      shake = diff >= 800 ? 'heavy' : 'medium';
      vfx.push(
        { id: nextUid('vfx'), kind: 'SHATTER', targetSide: attackerSide, slotIndex: attackerSlot, affinity: attacker.affinity },
        { id: nextUid('vfx'), kind: 'DAMAGE', targetSide: attackerSide, affinity: defender.affinity, label: `-${diff} PV` }
      );
    }
  } else {
    if (effectiveAtk > defStats.def) {
      const defFallen = sendFighterToAncestors(defenderDuelist, targetSlot, false);
      defenderDuelist = defFallen.duelist;
      destroyedSlots.push({ side: defenderSide, slot: targetSlot, affinity: defender.affinity });
      if (defFallen.amuletBurnDamage > 0) {
        attackerDuelist = { ...attackerDuelist, hp: Math.max(0, attackerDuelist.hp - defFallen.amuletBurnDamage) };
        if (defenderSide === 'player') playerDealtDmg += defFallen.amuletBurnDamage;
      }
      if (defenderSide === 'ai') aiDefeated += 1;
      const hasPierce =
        attacker.cardId === 'gue_faucon_mandara' ||
        attackerDuelist.artifact?.cardId === 'art_lance_benoue';
      const pierceDmg = hasPierce
        ? effectiveAtk - defStats.def
        : attacker.cardId === 'gue_champion_makossa'
        ? 350
        : attacker.cardId === 'gue_pisteur_bassa'
        ? 250
        : 0;

      if (pierceDmg > 0) {
        defenderDuelist = { ...defenderDuelist, hp: Math.max(0, defenderDuelist.hp - pierceDmg) };
        damagedSide = defenderSide;
        damageAmount = pierceDmg;
        if (attackerSide === 'player') playerDealtDmg += pierceDmg;
        outcomeText = `Percée -${pierceDmg} PV`;
        vfx.push({ id: nextUid('vfx'), kind: 'DAMAGE', targetSide: defenderSide, affinity: attacker.affinity, label: `-${pierceDmg} PV` });
      } else {
        outcomeText = 'Garde Brisée';
      }
      subLabel = `${defenderDef.name} détruit en Défense${affinityTag}`;
      shake = pierceDmg >= 700 || elemental.relation === 'ADVANTAGE' ? 'heavy' : 'medium';
      vfx.push(
        { id: nextUid('vfx'), kind: 'SLASH', targetSide: defenderSide, slotIndex: targetSlot, affinity: attacker.affinity },
        { id: nextUid('vfx'), kind: 'SHATTER', targetSide: defenderSide, slotIndex: targetSlot, affinity: defender.affinity }
      );
    } else {
      blockedByDefense = true;
      targetSurvived = true;
      outcomeText = elemental.relation === 'RESISTED' ? 'Résisté & Bloqué' : 'Défense Solide';
      subLabel = `${defenderDef.name} résiste (${defStats.def} DEF)${affinityTag}`;
      shake = 'light';
      vfx.push({ id: nextUid('vfx'), kind: 'SHIELD_BLOCK', targetSide: defenderSide, slotIndex: targetSlot, affinity: defender.affinity, label: 'Bloqué' });
    }
  }

  const nextState = checkWinner({
    ...state,
    [attackerSide]: attackerDuelist,
    [defenderSide]: defenderDuelist,
    stats: {
      ...state.stats,
      fightersDefeated: state.stats.fightersDefeated + aiDefeated,
      totalDamageDealt: state.stats.totalDamageDealt + playerDealtDmg,
    },
    log: addLog(state.log, state.turn, attackerSide, `${outcomeText} · ${subLabel}.`),
  });

  const targetWasKilled = destroyedSlots.some((d) => d.side === defenderSide && d.slot === targetSlot);
  const impactTier: ImpactTier =
    elemental.relation === 'ADVANTAGE' && (targetWasKilled || damageAmount >= 600)
      ? 'CRITICAL'
      : nextState.winner || damageAmount >= 1500
      ? 'CRITICAL'
      : damageAmount >= 850 || (targetWasKilled && attackerDestroyed)
      ? 'HEAVY'
      : blockedByDefense || (damageAmount > 0 && damageAmount <= 350 && !targetWasKilled)
      ? 'LIGHT'
      : 'NORMAL';

  const bigHpDrop =
    Boolean(nextState.winner) ||
    damageAmount >= 1500 ||
    (damagedSide !== 'none' &&
      nextState[damagedSide].hp <= Math.round(nextState[damagedSide].maxHp * 0.3));

  return {
    state: nextState,
    shake,
    sound: nextState.winner ? 'victory' : damageAmount > 0 ? 'drum_heavy' : 'drum_medium',
    haptic: damageAmount > 0 ? 'heavy' : blockedByDefense ? 'light' : 'medium',
    vfx,
    attackInfo: {
      attackerSide,
      attackerSlot,
      attackerCardId: attacker.cardId,
      attackerAffinity: attacker.affinity,
      targetSlot,
      targetCardId: defender.cardId,
      targetAffinity: defender.affinity,
      baseAtk: baseAtkStats.atk,
      effectiveAtk,
      elementalRelation: elemental.relation,
      elementalPercentDelta: elemental.percentDelta,
      impactTier,
      damagedSide,
      damageAmount,
      outcomeText,
      subLabel,
      targetWasDefense,
      blockedByDefense,
      targetSurvived,
      attackerDestroyed,
      bigHpDrop,
      destroyedSlots,
    },
  };
}

// ==========================================
// ÉVÉNEMENTS ALÉATOIRES DU DESTIN
// ==========================================
interface RandomEventSpec {
  id: string;
  title: string;
  description: string;
  impactSummary: string;
  affinity: Affinity;
  apply: (state: DuelState) => DuelState;
}

const RANDOM_EVENTS_CATALOG: RandomEventSpec[] = [
  {
    id: 're_eclipse_nyambe',
    title: 'Éclipse de Nyambe',
    description: 'Le soleil et la lune s’alignent un instant au-dessus de l’arène.',
    impactSummary: '+2 Souffle et 1 carte piochée pour chaque duelliste.',
    affinity: 'ETHER',
    apply: (s) => {
      const drawOne = (d: DuelistState): DuelistState => {
        if (d.deck.length === 0) return { ...d, breath: d.breath + 2 };
        const [top, ...rest] = d.deck;
        return { ...d, breath: d.breath + 2, deck: rest, hand: [...d.hand, top] };
      };
      return { ...s, player: drawOne(s.player), ai: drawOne(s.ai) };
    },
  },
  {
    id: 're_orage_plateaux',
    title: 'Orage des Hauts Plateaux',
    description: 'Des éclairs zèbrent la table et éprouvent la solidité des guerriers.',
    impactSummary: 'Combattants Foudre : +300 ATK · Autres (hors Terre) : -200 ATK.',
    affinity: 'FOUDRE',
    apply: (s) => {
      const modFighters = (d: DuelistState): DuelistState => ({
        ...d,
        fighters: d.fighters.map((f) => {
          if (!f) return null;
          if (f.affinity === 'FOUDRE') return { ...f, currentAtk: f.currentAtk + 300 };
          if (f.affinity === 'TERRE') return f;
          return { ...f, currentAtk: Math.max(0, f.currentAtk - 200) };
        }),
      });
      return { ...s, player: modFighters(s.player), ai: modFighters(s.ai) };
    },
  },
  {
    id: 're_benediction_ancetres',
    title: 'Souffle des Ancêtres',
    description: 'Une brume bienveillante venue du fleuve apaise les blessures du duel.',
    impactSummary: '+450 PV aux deux camps · +200 DEF aux cartes Eau et Végétation.',
    affinity: 'EAU',
    apply: (s) => {
      const bless = (d: DuelistState): DuelistState => ({
        ...d,
        hp: Math.min(d.maxHp, d.hp + 450),
        fighters: d.fighters.map((f) =>
          f && (f.affinity === 'EAU' || f.affinity === 'VEGETATION')
            ? { ...f, currentDef: f.currentDef + 200 }
            : f
        ),
      });
      return { ...s, player: bless(s.player), ai: bless(s.ai) };
    },
  },
  {
    id: 're_vent_harmattan',
    title: 'Rafale de l’Harmattan',
    description: 'Un vent brûlant balaye la savane et attise les élans offensifs.',
    impactSummary: 'Combattants Air & Feu : +250 ATK · +1 Souffle pour chaque joueur.',
    affinity: 'AIR',
    apply: (s) => {
      const gust = (d: DuelistState): DuelistState => ({
        ...d,
        breath: d.breath + 1,
        fighters: d.fighters.map((f) =>
          f && (f.affinity === 'AIR' || f.affinity === 'FEU')
            ? { ...f, currentAtk: f.currentAtk + 250 }
            : f
        ),
      });
      return { ...s, player: gust(s.player), ai: gust(s.ai) };
    },
  },
  {
    id: 're_ferveur_tamtam',
    title: 'Ferveur du Tam-Tam Sacré',
    description: 'Le battement des tambours galvanise tous les combattants présents.',
    impactSummary: 'Tous les combattants en jeu gagnent +250 ATK et +150 DEF.',
    affinity: 'FEU',
    apply: (s) => {
      const rally = (d: DuelistState): DuelistState => ({
        ...d,
        fighters: d.fighters.map((f) =>
          f ? { ...f, currentAtk: f.currentAtk + 250, currentDef: f.currentDef + 150 } : null
        ),
      });
      return { ...s, player: rally(s.player), ai: rally(s.ai) };
    },
  },
  {
    id: 're_murmure_ngog',
    title: 'Murmure de Ngog Lituba',
    description: 'La caverne sacrée rappelle un ancien du Monde des Ancêtres.',
    impactSummary: 'Chaque camp récupère sa dernière carte tombée en main (+200 DEF en jeu).',
    affinity: 'TERRE',
    apply: (s) => {
      const recall = (d: DuelistState): DuelistState => {
        const nextFighters = d.fighters.map((f) =>
          f ? { ...f, currentDef: f.currentDef + 200 } : null
        );
        if (d.ancestorsWorld.length === 0) return { ...d, fighters: nextFighters };
        const revived = d.ancestorsWorld[d.ancestorsWorld.length - 1];
        return {
          ...d,
          fighters: nextFighters,
          ancestorsWorld: d.ancestorsWorld.slice(0, -1),
          usedAncestorUids: d.usedAncestorUids.filter((u) => u !== revived.uid),
          hand: [...d.hand, revived],
        };
      };
      return { ...s, player: recall(s.player), ai: recall(s.ai) };
    },
  },
];

export function dismissRandomEvent(state: DuelState): DuelState {
  if (!state.activeRandomEvent) return state;
  return { ...state, activeRandomEvent: null };
}

function maybeTriggerRandomEvent(
  state: DuelState,
  turnNumber: number
): { state: DuelState; triggered: RandomDuelEvent | null } {
  if (state.tutorialEnabled) return { state, triggered: null };
  const minTurn = 3;
  if (turnNumber < minTurn) return { state, triggered: null };

  const sinceLast = turnNumber - state.lastRandomEventTurn;
  if (sinceLast < 2) return { state, triggered: null };

  const chance = sinceLast >= 4 ? 1 : sinceLast === 3 ? 0.65 : 0.4;
  if (Math.random() > chance) return { state, triggered: null };

  const prevId = state.activeRandomEvent?.id;
  const candidates = RANDOM_EVENTS_CATALOG.filter((e) => e.id !== prevId);
  const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? RANDOM_EVENTS_CATALOG[0];

  const applied = picked.apply(state);
  const eventPayload: RandomDuelEvent = {
    id: picked.id,
    title: picked.title,
    description: picked.description,
    impactSummary: picked.impactSummary,
    affinity: picked.affinity,
    turn: turnNumber,
  };

  return {
    triggered: eventPayload,
    state: {
      ...applied,
      activeRandomEvent: eventPayload,
      lastRandomEventTurn: turnNumber,
      stats: {
        ...applied.stats,
        randomEventsCount: applied.stats.randomEventsCount + 1,
      },
      log: addLog(
        applied.log,
        turnNumber,
        'system',
        `Événement aléatoire · ${picked.title} : ${picked.impactSummary}`
      ),
    },
  };
}

function startTurnForSide(state: DuelState, side: 'player' | 'ai', nextTurnNumber: number): EngineActionOutcome {
  let duelist = state[side];
  const enemySide = side === 'player' ? 'ai' : 'player';
  const enemy = state[enemySide];
  const vfx: VisualVfx[] = [];
  const logs: string[] = [];

  // 1. Durée de l'Artefact
  if (duelist.artifact) {
    const currentArtifact = duelist.artifact;
    const nextTurns = currentArtifact.turnsRemaining - 1;
    const artDef = CARD_MAP[currentArtifact.cardId];
    if (currentArtifact.cardId === 'art_calebasse_eau') {
      duelist = {
        ...duelist,
        hp: Math.min(duelist.maxHp, duelist.hp + 350),
        breath: duelist.breath + 1,
      };
      logs.push(`Calebasse des Miengu : +350 PV et +1 Souffle.`);
    }
    if (nextTurns <= 0) {
      duelist = {
        ...duelist,
        artifact: null,
        ancestorsWorld: [
          ...duelist.ancestorsWorld,
          { uid: currentArtifact.uid, cardId: currentArtifact.cardId },
        ],
      };
      logs.push(`L’Artefact ${artDef?.name ?? ''} rejoint le Monde des Ancêtres.`);
    } else {
      duelist = {
        ...duelist,
        artifact: { ...currentArtifact, turnsRemaining: nextTurns },
      };
    }
  }

  // 2. Effet de l'Événement actif au début du tour
  if (state.activeEvent) {
    if (state.activeEvent.cardId === 'evt_eruption_fako') {
      duelist = { ...duelist, hp: Math.max(0, duelist.hp - 250) };
      logs.push(`Éruption du Mont Fako : -250 PV.`);
    } else if (
      state.activeEvent.cardId === 'evt_foret_sacree' &&
      state.activeEvent.ownerSide === side
    ) {
      duelist = { ...duelist, hp: Math.min(duelist.maxHp, duelist.hp + 250) };
    } else if (
      state.activeEvent.cardId === 'evt_nuit_ancetres' &&
      duelist.ancestorsWorld.length >= 2
    ) {
      duelist = {
        ...duelist,
        breath: duelist.breath + 1,
        hp: Math.min(duelist.maxHp, duelist.hp + 200),
      };
      logs.push(`Nuit des Masques Ancestraux : +1 Souffle et +200 PV.`);
    }
  }

  // 3. Souffle accumulable + Pioche de 1 carte
  duelist = {
    ...duelist,
    breath: duelist.breath + duelist.breathPerTurn,
    fighters: duelist.fighters.map((f) =>
      f ? { ...f, hasAttackedThisTurn: false, postureChangedThisTurn: false } : null
    ),
    supports: duelist.supports.map((s) => (s ? { ...s, activatedThisTurn: false } : null)),
  };

  if (duelist.deck.length > 0) {
    const [drawn, ...rest] = duelist.deck;
    duelist = { ...duelist, deck: rest, hand: [...duelist.hand, drawn] };
  } else {
    duelist = { ...duelist, hp: Math.max(0, duelist.hp - 500) };
    logs.push(`${duelist.name} n’a plus de cartes (-500 PV d’épuisement).`);
  }

  let builtState: DuelState = {
    ...state,
    turn: nextTurnNumber,
    activeSide: side,
    phase: 'ACTION',
    activeRandomEvent: side === 'player' ? null : state.activeRandomEvent,
    [side]: duelist,
    [enemySide]: enemy,
  };

  // 4. Vérification Victoire Spéciale (Convergence des Origines)
  if (isConvergenceConditionMet(builtState, side)) {
    const prevCount = builtState[side].convergenceCountdown;
    const nextCount = prevCount === null ? 2 : prevCount - 1;
    if (nextCount <= 0) {
      builtState = {
        ...builtState,
        [side]: { ...builtState[side], convergenceCountdown: 0 },
        winner: side,
        victoryType: 'SPECIAL_CONVERGENCE',
        victoryReason: `${duelist.name} a accompli la Convergence des Origines !`,
        phase: 'FIN',
        log: addLog(builtState.log, nextTurnNumber, side, `Victoire par Convergence des Origines !`),
      };
      return {
        state: builtState,
        shake: 'heavy',
        sound: 'victory',
        haptic: 'heavy',
        vfx,
      };
    } else {
      builtState = {
        ...builtState,
        [side]: { ...builtState[side], convergenceCountdown: nextCount },
      };
      logs.push(`Convergence des Origines : plus que ${nextCount} tour(s) !`);
    }
  } else if (builtState[side].convergenceCountdown !== null) {
    builtState = {
      ...builtState,
      [side]: { ...builtState[side], convergenceCountdown: null },
    };
    logs.push(`Convergence interrompue pour ${duelist.name}.`);
  }

  const finalText =
    logs.length > 0
      ? logs.join(' ')
      : `Tour ${nextTurnNumber} · ${duelist.name} pioche 1 carte (+${duelist.breathPerTurn} Souffle → ${duelist.breath}).`;

  builtState = {
    ...builtState,
    log: addLog(builtState.log, nextTurnNumber, side, finalText),
  };

  // 5. Événement aléatoire éventuel au début du tour du joueur
  let randomEventTriggered: RandomDuelEvent | null = null;
  if (side === 'player') {
    const randomOutcome = maybeTriggerRandomEvent(builtState, nextTurnNumber);
    builtState = randomOutcome.state;
    randomEventTriggered = randomOutcome.triggered;
    if (randomEventTriggered) {
      vfx.push({
        id: nextUid('vfx'),
        kind: 'SHOCKWAVE',
        targetSide: 'center',
        affinity: randomEventTriggered.affinity,
        label: randomEventTriggered.title,
      });
    }
  }

  builtState = checkWinner(builtState);

  return {
    state: builtState,
    shake: randomEventTriggered ? 'light' : 'none',
    sound: builtState.winner ? 'victory' : randomEventTriggered ? 'drum_medium' : 'card',
    haptic: randomEventTriggered ? 'medium' : 'light',
    vfx,
  };
}

export function advancePhase(state: DuelState): EngineActionOutcome {
  if (state.winner) return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };

  if (state.phase === 'ACTION') {
    return {
      state: {
        ...state,
        phase: 'COMBAT',
        log: addLog(state.log, state.turn, state.activeSide, `Phase de Combat.`),
      },
      shake: 'none',
      sound: 'drum_light',
      haptic: 'light',
      vfx: [],
    };
  }

  const nextSide = state.activeSide === 'player' ? 'ai' : 'player';
  const nextTurn = nextSide === 'player' ? state.turn + 1 : state.turn;
  return startTurnForSide(state, nextSide, nextTurn);
}

// ==========================================
// INTELLIGENCE ARTIFICIELLE CALCULÉE (3 NIVEAUX)
// ==========================================
function evaluateFighterPower(state: DuelState, side: 'player' | 'ai', slotIdx: number): number {
  const f = state[side].fighters[slotIdx];
  if (!f) return 0;
  const eff = getEffectiveStats(state, side, slotIdx);
  const def = CARD_MAP[f.cardId];
  let score = eff.atk * 1.0 + eff.def * 0.65;
  if (def?.family === 'DIVINITE') score += 450;
  if (def?.canDirectAttack) score += 260;
  if (def?.evolution) score += 120;
  if (f.cardId === 'anc_fon_bafut' || f.cardId === 'div_ngog_terre' || f.cardId === 'gue_colosse_bamileke') score += 300;
  if (f.cardId === 'gue_champion_makossa' || f.cardId === 'anc_tisseur_kuba') score += 220;
  return score;
}

function getMaxEnemyThreatAtk(state: DuelState, enemySide: 'player' | 'ai'): number {
  let maxAtk = 0;
  state[enemySide].fighters.forEach((f, idx) => {
    if (!f) return;
    const eff = getEffectiveStats(state, enemySide, idx);
    if (eff.atk > maxAtk) maxAtk = eff.atk;
  });
  return maxAtk;
}

function evaluateBoardControl(state: DuelState): number {
  let score = (state.ai.hp - state.player.hp) * 0.6;
  state.ai.fighters.forEach((f, i) => {
    if (f) score += evaluateFighterPower(state, 'ai', i);
  });
  state.player.fighters.forEach((f, i) => {
    if (f) score -= evaluateFighterPower(state, 'player', i);
  });
  score += (state.ai.hand.length - state.player.hand.length) * 140;
  score += state.ai.supports.filter(Boolean).length * 160;
  score -= state.player.supports.filter(Boolean).length * 160;
  if (state.ai.convergenceCountdown !== null) score += 1200;
  if (state.player.convergenceCountdown !== null) score -= 1400;
  if (state.ai.hp <= 0) score -= 100000;
  if (state.player.hp <= 0) score += 100000;
  return score;
}

function computeBestPosture(state: DuelState, atk: number, def: number, affinity: Affinity): Posture {
  const playerFighters = state.player.fighters
    .map((f, idx) => ({ f, idx }))
    .filter((x) => x.f !== null);

  if (playerFighters.length === 0) {
    return atk >= 400 ? 'ATTAQUE' : 'DEFENSE';
  }

  let canWinAny = false;
  let playerMaxThreat = 0;
  playerFighters.forEach(({ f, idx }) => {
    if (!f) return;
    const pStats = getEffectiveStats(state, 'player', idx);
    playerMaxThreat = Math.max(playerMaxThreat, pStats.atk);
    const effAtk = applyElementalAttackModifier(atk, affinity, f.affinity).effectiveAtk;
    const targetStat = f.posture === 'ATTAQUE' ? pStats.atk : pStats.def;
    if (effAtk > targetStat) {
      canWinAny = true;
    }
  });

  if (canWinAny || atk >= playerMaxThreat) {
    return 'ATTAQUE';
  }
  return def > atk ? 'DEFENSE' : 'ATTAQUE';
}

function canFighterWinAnyMatchup(state: DuelState, aiSlot: number): boolean {
  const f = state.ai.fighters[aiSlot];
  if (!f) return false;
  const aiStats = getEffectiveStats(state, 'ai', aiSlot);
  const def = CARD_MAP[f.cardId];
  const playerFighters = state.player.fighters
    .map((pf, idx) => ({ pf, idx }))
    .filter((x) => x.pf !== null);

  if (playerFighters.length === 0) return aiStats.atk > 0;
  if (def?.canDirectAttack && state.player.hp <= aiStats.atk) return true;

  return playerFighters.some(({ pf, idx }) => {
    if (!pf) return false;
    const pStats = getEffectiveStats(state, 'player', idx);
    const effAtk = applyElementalAttackModifier(aiStats.atk, f.affinity, pf.affinity).effectiveAtk;
    const targetStat = pf.posture === 'ATTAQUE' ? pStats.atk : pStats.def;
    return effAtk > targetStat;
  });
}

function runTutorialAiStep(state: DuelState): EngineActionOutcome {
  if (state.phase === 'ACTION') {
    const emptySlot = state.ai.fighters.findIndex((f) => f === null);

    if (state.turn === 1 && emptySlot >= 0) {
      const ndopIdx = state.ai.hand.findIndex((c) => c.cardId === 'gue_sentinelle_ndop');
      if (ndopIdx >= 0) {
        return playCardFromHand({
          state,
          side: 'ai',
          handIndex: ndopIdx,
          slotIndex: emptySlot,
          posture: 'DEFENSE',
        });
      }
    }

    if (state.turn === 2 && emptySlot >= 0) {
      const braiseIdx = state.ai.hand.findIndex((c) => c.cardId === 'gue_pyromancien_bamoun');
      if (braiseIdx >= 0) {
        return playCardFromHand({
          state,
          side: 'ai',
          handIndex: braiseIdx,
          slotIndex: emptySlot,
          posture: 'ATTAQUE',
        });
      }
    }

    if (state.turn === 3 && emptySlot >= 0) {
      const fauconIdx = state.ai.hand.findIndex((c) => c.cardId === 'gue_faucon_mandara');
      if (fauconIdx >= 0) {
        return playCardFromHand({
          state,
          side: 'ai',
          handIndex: fauconIdx,
          slotIndex: emptySlot,
          posture: 'ATTAQUE',
        });
      }
    }

    return advancePhase(state);
  }

  return advancePhase(state);
}

export function runAiSingleStep(state: DuelState): EngineActionOutcome {
  if (state.winner || state.activeSide !== 'ai') {
    return { state, shake: 'none', sound: 'none', haptic: 'none', vfx: [] };
  }

  if (state.tutorialEnabled) {
    return runTutorialAiStep(state);
  }

  const diff = state.difficulty;
  const aiFightersCount = state.ai.fighters.filter(Boolean).length;
  const baseBoardScore = evaluateBoardControl(state);

  if (state.phase === 'ACTION') {
    // 1. Contre immédiat de Convergence ou Événement nettement avantageux
    const playerHasConvergence = state.player.convergenceCountdown !== null;
    let bestEventIdx = -1;
    let bestEventGain = 0;
    state.ai.hand.forEach((h, idx) => {
      const c = CARD_MAP[h.cardId];
      if (!c || c.slotRole !== 'EVENEMENT' || state.ai.breath < c.cost) return;
      if (state.activeEvent?.cardId === c.id) return;
      if (state.activeEvent?.cardId === 'evt_convergence_originelle' && state.activeEvent.ownerSide === 'ai') return;

      if (c.id === 'evt_convergence_originelle') {
        const hasDiv = state.ai.fighters.some((f) => f && CARD_MAP[f.cardId]?.family === 'DIVINITE');
        if (hasDiv && getControlledAffinities(state, 'ai').size >= 2) {
          bestEventIdx = idx;
          bestEventGain = 2000;
        }
        return;
      }

      const simulatedEvent = playCardFromHand({ state, side: 'ai', handIndex: idx });
      if (simulatedEvent.state === state) return; // Le moteur reste l'arbitre final de la légalité.
      const sim = simulatedEvent.state;
      const gain = evaluateBoardControl(sim) - baseBoardScore;
      if (playerHasConvergence) {
        if (gain + 1500 > bestEventGain) {
          bestEventGain = gain + 1500;
          bestEventIdx = idx;
        }
      } else if (diff !== 'FACILE' && gain >= 260 && gain > bestEventGain) {
        bestEventGain = gain;
        bestEventIdx = idx;
      }
    });
    if (bestEventIdx >= 0) {
      return playCardFromHand({ state, side: 'ai', handIndex: bestEventIdx });
    }

    // 2. Débloquer du Souffle si cela permet immédiatement de jouer une meilleure carte en main
    const needsBreathForBetterCard = state.ai.hand.some((h) => {
      const c = CARD_MAP[h.cardId];
      return c && c.cost > state.ai.breath && c.cost <= state.ai.breath + 2;
    });
    if (needsBreathForBetterCard) {
      const colaIdx = state.ai.supports.findIndex((s) => s && !s.activatedThisTurn && s.cardId === 'esp_cola_paix');
      if (colaIdx >= 0) {
        return activateSupport(state, 'ai', colaIdx);
      }
      if (diff !== 'FACILE') {
        const oathAnc = state.ai.ancestorsWorld.find(
          (a) => a.cardId === 'anc_serment_actes' && !state.ai.usedAncestorUids.includes(a.uid) && state.ai.breath >= 3
        );
        if (oathAnc) {
          return activateAncestorFromGraveyard(state, 'ai', oathAnc.uid);
        }
      }
    }

    // 3. Évaluer la meilleure Évolution volontaire ou Invocation (avec/sans sacrifice)
    let bestPlay:
      | { kind: 'EVOLVE'; slot: number; gain: number }
      | { kind: 'SUMMON'; handIdx: number; slot?: number; posture: Posture; sacrifices: number[]; gain: number }
      | null = null;

    if (diff !== 'FACILE') {
      for (let i = 0; i < 3; i += 1) {
        if (!canEvolveFighter(state, 'ai', i).eligible) continue;
        const sim = evolveFighter(state, 'ai', i).state;
        const gain = evaluateBoardControl(sim) - baseBoardScore;
        if (!bestPlay || gain > bestPlay.gain) {
          bestPlay = { kind: 'EVOLVE', slot: i, gain };
        }
      }
    }

    // Invocations sans sacrifice
    const emptySlot = state.ai.fighters.findIndex((f) => f === null);
    if (emptySlot >= 0) {
      for (let handIdx = 0; handIdx < state.ai.hand.length; handIdx += 1) {
        const h = state.ai.hand[handIdx];
        const c = CARD_MAP[h.cardId];
        if (!c || c.slotRole !== 'COMBATTANT') continue;
        const reqSacs = c.requiresSacrificeCount ?? 0;
        if (reqSacs > 0 && state.ai.breath < c.cost) continue;
        if (state.ai.breath < c.cost) continue;

        const posture = computeBestPosture(state, c.atk ?? 500, c.def ?? 500, c.affinity);
        const simulatedSummon = playCardFromHand({
          state,
          side: 'ai',
          handIndex: handIdx,
          slotIndex: emptySlot,
          posture,
        });
        if (simulatedSummon.state === state) continue;
        const sim = simulatedSummon.state;
        let gain = evaluateBoardControl(sim) - baseBoardScore;
        if (diff === 'FACILE') {
          gain = (c.atk ?? 500) + (sim.player.hp < state.player.hp ? 300 : 0);
        }
        if (!bestPlay || gain > bestPlay.gain) {
          bestPlay = { kind: 'SUMMON', handIdx, slot: emptySlot, posture, sacrifices: [], gain };
        }
      }
    }

    // Invocations avec sacrifice calculé (NORMAL / DIFFICILE)
    if (diff !== 'FACILE' && aiFightersCount >= 1) {
      const sortedAllySlots = state.ai.fighters
        .map((f, idx) => ({ f, idx, power: f ? evaluateFighterPower(state, 'ai', idx) : 99999 }))
        .filter((x) => x.f !== null)
        .sort((a, b) => a.power - b.power);

      for (let handIdx = 0; handIdx < state.ai.hand.length; handIdx += 1) {
        const h = state.ai.hand[handIdx];
        const c = CARD_MAP[h.cardId];
        if (!c || c.slotRole !== 'COMBATTANT') continue;
        const minSacs = Math.max(1, c.requiresSacrificeCount ?? 1);
        if (sortedAllySlots.length < minSacs) continue;

        const sacSlots = sortedAllySlots.slice(0, minSacs).map((s) => s.idx);
        const effCost = getEffectiveBreathCost(state, 'ai', c.id, sacSlots.length);
        if (state.ai.breath < effCost) continue;

        const hpPenalty = c.sacrificeConsequence?.hpCost ?? 250 * sacSlots.length;
        if (state.ai.hp - hpPenalty <= 700 && c.family !== 'DIVINITE') continue;

        const posture = computeBestPosture(state, c.atk ?? 500, c.def ?? 500, c.affinity);
        const simulatedSummon = playCardFromHand({
          state,
          side: 'ai',
          handIndex: handIdx,
          slotIndex: sacSlots[0],
          posture,
          sacrificeFighterSlots: sacSlots,
        });
        if (simulatedSummon.state === state) continue;
        const sim = simulatedSummon.state;
        const gain = evaluateBoardControl(sim) - baseBoardScore;
        if (gain >= 450 && (!bestPlay || gain > bestPlay.gain)) {
          bestPlay = { kind: 'SUMMON', handIdx, slot: sacSlots[0], posture, sacrifices: sacSlots, gain };
        }
      }
    }

    if (bestPlay) {
      if (bestPlay.kind === 'EVOLVE') {
        return evolveFighter(state, 'ai', bestPlay.slot);
      }
      return playCardFromHand({
        state,
        side: 'ai',
        handIndex: bestPlay.handIdx,
        slotIndex: bestPlay.slot,
        posture: bestPlay.posture,
        sacrificeFighterSlots: bestPlay.sacrifices,
      });
    }

    // 4. Équiper un Artefact utile (uniquement si un combattant existe ou Calebasse régénérante)
    if (!state.ai.artifact) {
      const artIdx = state.ai.hand.findIndex((h) => {
        const c = CARD_MAP[h.cardId];
        if (!c || c.slotRole !== 'ARTEFACT' || state.ai.breath < c.cost) return false;
        if (c.id === 'art_calebasse_eau') return true;
        return aiFightersCount > 0;
      });
      if (artIdx >= 0) {
        return playCardFromHand({ state, side: 'ai', handIndex: artIdx });
      }
    }

    // 5. Poser un Soutien ou un Piège si emplacement libre
    const emptySup = state.ai.supports.findIndex((s) => s === null);
    if (emptySup >= 0) {
      const supHandIdx = state.ai.hand.findIndex((h) => {
        const c = CARD_MAP[h.cardId];
        return c?.slotRole === 'SOUTIEN' && state.ai.breath >= c.cost;
      });
      if (supHandIdx >= 0) {
        return playCardFromHand({ state, side: 'ai', handIndex: supHandIdx, slotIndex: emptySup });
      }
    }

    const emptyTrap = state.ai.traps.findIndex((t) => t === null);
    if (emptyTrap >= 0) {
      const trapHandIdx = state.ai.hand.findIndex((h) => {
        const c = CARD_MAP[h.cardId];
        return c?.slotRole === 'PIEGE' && state.ai.breath >= c.cost;
      });
      if (trapHandIdx >= 0) {
        return playCardFromHand({ state, side: 'ai', handIndex: trapHandIdx, slotIndex: emptyTrap });
      }
    }

    // 6. Activer un Soutien uniquement quand son effet est réellement utile
    const usefulSupIdx = state.ai.supports.findIndex((s) => {
      if (!s || s.activatedThisTurn) return false;
      if (s.cardId === 'anc_pretresse_ngondo') return state.ai.hp < state.ai.maxHp;
      if (s.cardId === 'anc_racine_baobab') return state.ai.hp < state.ai.maxHp;
      if (s.cardId === 'esp_cola_paix') return true;
      if (s.cardId === 'esp_tamtam_appel' || s.cardId === 'esp_alize_transmut') return aiFightersCount > 0;
      if (s.cardId === 'esp_eclair_orisha') return state.player.fighters.some(Boolean) || state.player.hp <= 400;
      if (s.cardId === 'esp_mvet_sagesse') return state.ai.breath >= 1 && state.ai.deck.length > 0 && (aiFightersCount > 0 || state.ai.hand.length <= 3);
      if (s.cardId === 'esp_souffle_korup') return state.ai.breath >= 1 && state.player.fighters.some((pf) => pf?.posture === 'ATTAQUE');
      if (s.cardId === 'esp_forge_mandara') return aiFightersCount > 0 || state.ai.ancestorsWorld.length >= 2;
      return false;
    });
    if (usefulSupIdx >= 0) {
      return activateSupport(state, 'ai', usefulSupIdx);
    }

    // 7. Activer un pouvoir depuis le Monde des Ancêtres si utile (NORMAL / DIFFICILE)
    if (diff !== 'FACILE') {
      const usefulAnc = state.ai.ancestorsWorld.find((a) => {
        if (state.ai.usedAncestorUids.includes(a.uid)) return false;
        const c = CARD_MAP[a.cardId];
        if (!c || c.family !== 'ANCETRE' || !c.ancestorPowerCost || state.ai.breath < c.ancestorPowerCost) {
          return false;
        }
        if (c.id === 'anc_pretresse_ngondo') return state.ai.hp <= state.ai.maxHp - 400;
        if (c.id === 'anc_griot_faro' || c.id === 'anc_serment_actes') return state.ai.deck.length > 0;
        if (c.id === 'anc_tisseur_kuba') {
          return state.ai.ancestorsWorld.some(
            (other) => other.uid !== a.uid && CARD_MAP[other.cardId]?.slotRole === 'COMBATTANT'
          );
        }
        return aiFightersCount > 0;
      });
      if (usefulAnc && (diff === 'DIFFICILE' || Math.random() > 0.3)) {
        return activateAncestorFromGraveyard(state, 'ai', usefulAnc.uid);
      }
    }

    // 8. Audit calculé des postures avant la phase de combat
    if (diff !== 'FACILE') {
      const playerMaxThreat = getMaxEnemyThreatAtk(state, 'player');
      for (let i = 0; i < 3; i += 1) {
        const f = state.ai.fighters[i];
        if (!f || f.postureChangedThisTurn) continue;
        const eff = getEffectiveStats(state, 'ai', i);
        const canWin = canFighterWinAnyMatchup(state, i);

        if (f.posture === 'DEFENSE' && canWin && (eff.atk >= playerMaxThreat || state.player.fighters.every((pf) => pf === null))) {
          return toggleFighterPosture(state, 'ai', i);
        }
        if (f.posture === 'ATTAQUE' && !canWin && playerMaxThreat > eff.atk && eff.def >= eff.atk) {
          return toggleFighterPosture(state, 'ai', i);
        }
      }
    }

    return advancePhase(state);
  }

  if (state.phase === 'COMBAT') {
    const readyAttackers = state.ai.fighters
      .map((f, idx) => ({ f, idx }))
      .filter((x) => x.f !== null && x.f.posture === 'ATTAQUE' && !x.f.hasAttackedThisTurn);

    if (readyAttackers.length === 0) {
      return advancePhase(state);
    }

    const playerFighters = state.player.fighters
      .map((f, idx) => ({ f, idx }))
      .filter((x) => x.f !== null);

    // Cas A : plateau adverse vide -> frapper directement avec le plus fort
    if (playerFighters.length === 0) {
      const strongest = [...readyAttackers].sort(
        (a, b) => getEffectiveStats(state, 'ai', b.idx).atk - getEffectiveStats(state, 'ai', a.idx).atk
      )[0];
      const attack = declareAttack({
        state,
        attackerSide: 'ai',
        attackerSlot: strongest.idx,
        targetSlot: null,
      });
      return attack.state === state ? advancePhase(state) : attack;
    }

    // Cas B : frappe furtive létale immédiate (Rôdeur d'Ébène)
    for (const { f, idx } of readyAttackers) {
      if (f && CARD_MAP[f.cardId]?.canDirectAttack) {
        const eff = getEffectiveStats(state, 'ai', idx);
        if (state.player.hp <= eff.atk) {
          const attack = declareAttack({ state, attackerSide: 'ai', attackerSlot: idx, targetSlot: null });
          return attack.state === state ? advancePhase(state) : attack;
        }
      }
    }

    // Cas C : calculer le meilleur couple (attaquant, cible) sans suicide ni sur-gaspillage
    let bestPair: { attackerSlot: number; targetSlot: number | null; score: number } | null = null;

    readyAttackers.forEach(({ f: attacker, idx: aSlot }) => {
      if (!attacker) return;
      const aDef = CARD_MAP[attacker.cardId];
      const aStats = getEffectiveStats(state, 'ai', aSlot);
      const aPower = evaluateFighterPower(state, 'ai', aSlot);

      // Option attaque directe furtive si disponible
      if (aDef?.canDirectAttack) {
        const directScore = aStats.atk * 0.92;
        if (!bestPair || directScore > bestPair.score) {
          bestPair = { attackerSlot: aSlot, targetSlot: null, score: directScore };
        }
      }

      playerFighters.forEach(({ f: defender, idx: tSlot }) => {
        if (!defender) return;
        const pStats = getEffectiveStats(state, 'player', tSlot);
        const dPower = evaluateFighterPower(state, 'player', tSlot);
        const effAtk = applyElementalAttackModifier(
          aStats.atk,
          attacker.affinity,
          defender.affinity
        ).effectiveAtk;

        let pairScore = -10000;
        if (defender.posture === 'ATTAQUE') {
          if (effAtk > pStats.atk) {
            const dmg = effAtk - pStats.atk;
            // Préférer l'attaquant juste suffisant si plusieurs peuvent gagner, pour garder le plus fort en réserve
            const canSmallerWin = readyAttackers.some((other) => {
              if (other.idx === aSlot || !other.f) return false;
              const oStats = getEffectiveStats(state, 'ai', other.idx);
              const oAtk = applyElementalAttackModifier(
                oStats.atk,
                other.f.affinity,
                defender.affinity
              ).effectiveAtk;
              return oAtk > pStats.atk && oAtk < effAtk;
            });
            pairScore = dPower + dmg * 0.7 - (canSmallerWin && diff !== 'FACILE' ? dmg * 0.35 : 0);
            if (dmg >= state.player.hp) pairScore += 50000;
          } else if (effAtk === pStats.atk && diff !== 'FACILE' && dPower > aPower + 280) {
            // Échange favorable uniquement contre une carte adverse nettement plus menaçante
            pairScore = dPower - aPower;
          }
        } else {
          // Défenseur en posture DEFENSE
          if (effAtk > pStats.def) {
            const hasPierce =
              attacker.cardId === 'gue_faucon_mandara' ||
              state.ai.artifact?.cardId === 'art_lance_benoue';
            const pierceDmg = hasPierce
              ? effAtk - pStats.def
              : attacker.cardId === 'gue_champion_makossa'
              ? 350
              : attacker.cardId === 'gue_pisteur_bassa'
              ? 250
              : 0;
            const canSmallerBreak = readyAttackers.some((other) => {
              if (other.idx === aSlot || !other.f) return false;
              const oStats = getEffectiveStats(state, 'ai', other.idx);
              const oAtk = applyElementalAttackModifier(
                oStats.atk,
                other.f.affinity,
                defender.affinity
              ).effectiveAtk;
              return oAtk > pStats.def && oAtk < effAtk;
            });
            pairScore = dPower * 0.9 + pierceDmg * 0.7 - (canSmallerBreak && diff !== 'FACILE' ? 220 : 0);
          }
        }

        if (pairScore > 0 && (!bestPair || pairScore > bestPair.score)) {
          bestPair = { attackerSlot: aSlot, targetSlot: tSlot, score: pairScore };
        }
      });
    });

    if (bestPair && (bestPair as { score: number }).score > 0) {
      const chosen = bestPair as { attackerSlot: number; targetSlot: number | null };
      const attack = declareAttack({
        state,
        attackerSide: 'ai',
        attackerSlot: chosen.attackerSlot,
        targetSlot: chosen.targetSlot,
      });
      return attack.state === state ? advancePhase(state) : attack;
    }

    return advancePhase(state);
  }

  return advancePhase(state);
}
