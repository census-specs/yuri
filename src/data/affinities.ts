import { Affinity, CardFamily } from '../types/yori';

export interface AffinityVisual {
  id: Affinity;
  label: string;
  colorHex: string;
  glowHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  strongAgainst: Affinity[];
  weakAgainst: Affinity[];
  synergyNote: string;
}

export const AFFINITY_META: Record<Affinity, AffinityVisual> = {
  FEU: {
    id: 'FEU',
    label: 'Feu',
    colorHex: '#E85D2A',
    glowHex: 'rgba(232, 93, 42, 0.55)',
    bgClass: 'from-[#3E1810] via-[#27120D] to-[#14100E]',
    borderClass: 'border-[#E85D2A]/55',
    textClass: 'text-[#FF8C5A]',
    strongAgainst: ['VEGETATION', 'AIR'],
    weakAgainst: ['EAU'],
    synergyNote: 'Brûle la Végétation et perce l’Air (+350 ATK). Redoute l’Eau.',
  },
  EAU: {
    id: 'EAU',
    label: 'Eau',
    colorHex: '#3B82C4',
    glowHex: 'rgba(59, 130, 196, 0.55)',
    bgClass: 'from-[#13293D] via-[#101C29] to-[#14100E]',
    borderClass: 'border-[#3B82C4]/55',
    textClass: 'text-[#7CC0FF]',
    strongAgainst: ['FEU'],
    weakAgainst: ['FOUDRE', 'VEGETATION'],
    synergyNote: 'Éteint le Feu (+350 ATK). Vulnérable à la Foudre et à la Végétation.',
  },
  TERRE: {
    id: 'TERRE',
    label: 'Terre',
    colorHex: '#B87A44',
    glowHex: 'rgba(184, 122, 68, 0.55)',
    bgClass: 'from-[#332114] via-[#221710] to-[#14100E]',
    borderClass: 'border-[#B87A44]/55',
    textClass: 'text-[#DBA26E]',
    strongAgainst: ['FOUDRE'],
    weakAgainst: ['VEGETATION', 'AIR'],
    synergyNote: 'Absorbe la Foudre (+350 ATK). Cède devant la Végétation et l’Air.',
  },
  AIR: {
    id: 'AIR',
    label: 'Air',
    colorHex: '#6EC4B8',
    glowHex: 'rgba(110, 196, 184, 0.55)',
    bgClass: 'from-[#142D2B] via-[#111E1D] to-[#14100E]',
    borderClass: 'border-[#6EC4B8]/55',
    textClass: 'text-[#8EE8DC]',
    strongAgainst: ['TERRE'],
    weakAgainst: ['FEU', 'FOUDRE'],
    synergyNote: 'Érode la Terre (+350 ATK). Dispersée par le Feu et la Foudre.',
  },
  FOUDRE: {
    id: 'FOUDRE',
    label: 'Foudre',
    colorHex: '#E8B838',
    glowHex: 'rgba(232, 184, 56, 0.55)',
    bgClass: 'from-[#382C0E] via-[#241C0B] to-[#14100E]',
    borderClass: 'border-[#E8B838]/60',
    textClass: 'text-[#FFD561]',
    strongAgainst: ['EAU', 'AIR'],
    weakAgainst: ['TERRE'],
    synergyNote: 'Foudroie l’Eau et l’Air (+350 ATK). Isolée par la Terre.',
  },
  VEGETATION: {
    id: 'VEGETATION',
    label: 'Végétation',
    colorHex: '#5FA85B',
    glowHex: 'rgba(95, 168, 91, 0.55)',
    bgClass: 'from-[#162C17] via-[#121E13] to-[#14100E]',
    borderClass: 'border-[#5FA85B]/55',
    textClass: 'text-[#8CD988]',
    strongAgainst: ['EAU', 'TERRE'],
    weakAgainst: ['FEU'],
    synergyNote: 'Puise dans l’Eau et la Terre (+350 ATK). Redoute le Feu.',
  },
  ETHER: {
    id: 'ETHER',
    label: 'Éther',
    colorHex: '#C792EA',
    glowHex: 'rgba(199, 146, 234, 0.55)',
    bgClass: 'from-[#2B1B38] via-[#1C1424] to-[#14100E]',
    borderClass: 'border-[#C792EA]/55',
    textClass: 'text-[#E1B8FF]',
    strongAgainst: [],
    weakAgainst: [],
    synergyNote: 'Affinité primordiale (+200 ATK contre les autres affinités si 2+ alliés différents).',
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

export function getAffinityAdvantageBonus(attacker: Affinity, defender: Affinity): number {
  const meta = AFFINITY_META[attacker];
  if (meta.strongAgainst.includes(defender)) return 350;
  if (meta.weakAgainst.includes(defender)) return -200;
  return 0;
}
