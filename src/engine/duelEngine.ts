import { ElementalRelation, applyElementalAttackModifier } from '../data/affinities';
import { ACTIVATABLE_SUPPORT_IDS, CARD_MAP } from '../data/cards';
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
 * Construit une main de départ équilibrée (5 cartes dont jusqu'à 2 combattants
 * jouables rapidement et au plus 1 carte de haut niveau), puis ordonne le reste
 * du deck avec les mêmes poids de pioche pour éviter les séries de cartes fortes.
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
  const isHeavyCard = (inst: CardInstance) => getCardDrawWeight(inst.cardId) <= 0.42;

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

  const remaining = all.filter((inst) => !usedUids.has(inst.uid));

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
  // NB (choix de design) : les pièges posés sur le plateau ne contribuent PAS
  // aux auras calculées ici. Ils n'agissent qu'au moment de leur déclenchement
  // (triggerEnemyTrapIfReady). Si un futur piège doit conférer une aura,
  // il faudra l'ajouter explicitement dans cette fonction.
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

  if (ACTIVATABLE_SUPPORT_IDS.includes(sup.cardId) && duelist.breath < 1) {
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
