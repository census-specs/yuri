import { Affinity, CardFamily } from '../types/yori';

export type ElementalRelation = 'ADVANTAGE' | 'RESISTED' | 'NEUTRAL';

export interface AffinityVisual {
  id: Affinity;
  label: string;
  colorHex: string;
  secondaryHex: string;
  glowHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  strongAgainst: Affinity[];
  weakAgainst: Affinity[];
  synergyNote: string;
}

/**
 * Paramètres centralisés d'équilibrage élémentaire :
 * +25 % de puissance d'attaque contre une faiblesse, -20 % contre une résistance.
 */
export const ELEMENTAL_COMBAT_CONFIG = {
  advantageMultiplier: 1.25,
  resistanceMultiplier: 0.8,
  neutralMultiplier: 1.0,
  advantagePercent: 25,
  resistancePercent: -20,
} as const;

/**
 * Matrice équilibrée des 7 éléments (aucun élément ne domine les autres) :
 * - Cycle Vital : Eau > Feu > Végétation > Eau (1 force / 1 faiblesse chacun)
 * - Cycle Tellurique & Céleste : Terre > Foudre > Air > Terre (1 force / 1 faiblesse chacun)
 * - Éther : affinité primordiale neutre (dégâts normaux contre tous les éléments)
 */
export const AFFINITY_META: Record<Affinity, AffinityVisual> = {
  FEU: {
    id: 'FEU',
    label: 'Feu',
    colorHex: '#E85D2A',
    secondaryHex: '#FFB347',
    glowHex: 'rgba(232, 93, 42, 0.55)',
    bgClass: 'from-[#3E1810] via-[#27120D] to-[#14100E]',
    borderClass: 'border-[#E85D2A]/55',
    textClass: 'text-[#FF8C5A]',
    strongAgainst: ['VEGETATION'],
    weakAgainst: ['EAU'],
    synergyNote: 'Brûle la Végétation (+25 % dégâts). Redoute l’Eau (-20 %).',
  },
  EAU: {
    id: 'EAU',
    label: 'Eau',
    colorHex: '#3B82C4',
    secondaryHex: '#8CD4FF',
    glowHex: 'rgba(59, 130, 196, 0.55)',
    bgClass: 'from-[#13293D] via-[#101C29] to-[#14100E]',
    borderClass: 'border-[#3B82C4]/55',
    textClass: 'text-[#7CC0FF]',
    strongAgainst: ['FEU'],
    weakAgainst: ['VEGETATION'],
    synergyNote: 'Éteint le Feu (+25 % dégâts). Absorbée par la Végétation (-20 %).',
  },
  TERRE: {
    id: 'TERRE',
    label: 'Terre',
    colorHex: '#B87A44',
    secondaryHex: '#E2B47E',
    glowHex: 'rgba(184, 122, 68, 0.55)',
    bgClass: 'from-[#332114] via-[#221710] to-[#14100E]',
    borderClass: 'border-[#B87A44]/55',
    textClass: 'text-[#DBA26E]',
    strongAgainst: ['FOUDRE'],
    weakAgainst: ['AIR'],
    synergyNote: 'Absorbe la Foudre (+25 % dégâts). Érodée par l’Air (-20 %).',
  },
  AIR: {
    id: 'AIR',
    label: 'Air',
    colorHex: '#6EC4B8',
    secondaryHex: '#D8FFF8',
    glowHex: 'rgba(110, 196, 184, 0.55)',
    bgClass: 'from-[#142D2B] via-[#111E1D] to-[#14100E]',
    borderClass: 'border-[#6EC4B8]/55',
    textClass: 'text-[#8EE8DC]',
    strongAgainst: ['TERRE'],
    weakAgainst: ['FOUDRE'],
    synergyNote: 'Érode la Terre (+25 % dégâts). Fendue par la Foudre (-20 %).',
  },
  FOUDRE: {
    id: 'FOUDRE',
    label: 'Foudre',
    colorHex: '#E8B838',
    secondaryHex: '#B9EEFF',
    glowHex: 'rgba(232, 184, 56, 0.55)',
    bgClass: 'from-[#382C0E] via-[#241C0B] to-[#14100E]',
    borderClass: 'border-[#E8B838]/60',
    textClass: 'text-[#FFD561]',
    strongAgainst: ['AIR'],
    weakAgainst: ['TERRE'],
    synergyNote: 'Foudroie l’Air (+25 % dégâts). Isolée par la Terre (-20 %).',
  },
  VEGETATION: {
    id: 'VEGETATION',
    label: 'Végétation',
    colorHex: '#5FA85B',
    secondaryHex: '#B5EA8F',
    glowHex: 'rgba(95, 168, 91, 0.55)',
    bgClass: 'from-[#162C17] via-[#121E13] to-[#14100E]',
    borderClass: 'border-[#5FA85B]/55',
    textClass: 'text-[#8CD988]',
    strongAgainst: ['EAU'],
    weakAgainst: ['FEU'],
    synergyNote: 'Puise dans l’Eau (+25 % dégâts). Brûlée par le Feu (-20 %).',
  },
  ETHER: {
    id: 'ETHER',
    label: 'Éther',
    colorHex: '#C792EA',
    secondaryHex: '#FFD561',
    glowHex: 'rgba(199, 146, 234, 0.55)',
    bgClass: 'from-[#2B1B38] via-[#1C1424] to-[#14100E]',
    borderClass: 'border-[#C792EA]/55',
    textClass: 'text-[#E1B8FF]',
    strongAgainst: [],
    weakAgainst: [],
    synergyNote: 'Affinité primordiale neutre (+200 ATK avec 2+ affinités alliées différentes).',
  },
};

export const FAMILY_LABELS: Record<CardFamily, string> = {
  DIVINITE: 'Divinité',
  ANCETRE: 'Ancêtre',
  GUERRIER: 'Guerrier',
  ESPRIT: 'Esprit',
  ARTEFACT: 'Artefact',
  EVENEMENT: 'Événement',
};

export function getElementalMatchup(
  attacker: Affinity,
  defender: Affinity
): {
  relation: ElementalRelation;
  multiplier: number;
  percentDelta: number;
} {
  const meta = AFFINITY_META[attacker];
  if (meta.strongAgainst.includes(defender)) {
    return {
      relation: 'ADVANTAGE',
      multiplier: ELEMENTAL_COMBAT_CONFIG.advantageMultiplier,
      percentDelta: ELEMENTAL_COMBAT_CONFIG.advantagePercent,
    };
  }
  if (meta.weakAgainst.includes(defender)) {
    return {
      relation: 'RESISTED',
      multiplier: ELEMENTAL_COMBAT_CONFIG.resistanceMultiplier,
      percentDelta: ELEMENTAL_COMBAT_CONFIG.resistancePercent,
    };
  }
  return {
    relation: 'NEUTRAL',
    multiplier: ELEMENTAL_COMBAT_CONFIG.neutralMultiplier,
    percentDelta: 0,
  };
}

export function applyElementalAttackModifier(
  baseAtk: number,
  attacker: Affinity,
  defender: Affinity
): {
  effectiveAtk: number;
  bonusDelta: number;
  relation: ElementalRelation;
  multiplier: number;
  percentDelta: number;
} {
  const matchup = getElementalMatchup(attacker, defender);
  const effectiveAtk = Math.max(0, Math.round(baseAtk * matchup.multiplier));
  return {
    effectiveAtk,
    bonusDelta: effectiveAtk - baseAtk,
    ...matchup,
  };
}

export function getAffinityAdvantageBonus(attacker: Affinity, defender: Affinity): number {
  const matchup = getElementalMatchup(attacker, defender);
  if (matchup.relation === 'ADVANTAGE') return 350;
  if (matchup.relation === 'RESISTED') return -200;
  return 0;
}
