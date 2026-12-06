import {
  AdventureMapEdge,
  AdventureMapNode,
  AdventureNodeStatus,
  CampaignProgress,
} from '../types/yori';
import { CAMEROON_SUBREGIONS } from './origins';

export const STORY_CHOICE_KEYS = {
  C1_SERMENT: 'c1_serment',
  C1_SACRIFICE: 'c1_sacrifice',
  C2_ALLIANCE: 'c2_alliance',
} as const;

export const STORY_CHOICE_LABELS: Record<string, Record<string, string>> = {
  [STORY_CHOICE_KEYS.C1_SERMENT]: {
    ecoute: 'Écoute des Anciens (Sagesse du Wouri)',
    audace: 'Élan de Rupture (Mains libres)',
  },
  [STORY_CHOICE_KEYS.C1_SACRIFICE]: {
    lignee: 'Mémoire de la Lignée',
    destin: 'Ferveur du Destin',
  },
  [STORY_CHOICE_KEYS.C2_ALLIANCE]: {
    jebale: 'Voie des Eaux · Pacte de l’Île Jebale',
    lituba: 'Voie de la Terre · Appel de Ngog Lituba',
  },
};

export function getSubRegionNarrativeName(subRegionId: string): string {
  const found = CAMEROON_SUBREGIONS.find((sr) => sr.id === subRegionId);
  if (!found) return 'l’Estuaire du Wouri';
  switch (found.id) {
    case 'littoral':
      return 'les rives Sawa du Littoral';
    case 'grassfields':
      return 'les hauts plateaux des Grassfields';
    case 'foret':
      return 'la grande forêt de la Sanaga';
    case 'nord':
      return 'les cimes du Grand Nord';
    default:
      return found.name;
  }
}

export function getHeroDisplayName(progress: CampaignProgress): string {
  const raw = (progress.heroName || '').trim();
  return raw.length > 0 ? raw : 'Initié';
}

/**
 * Migre et réconcilie une sauvegarde existante (rétrocompatibilité v1/v2 -> embranchements).
 */
export function reconcileCampaignProgress(
  parsed: Partial<CampaignProgress>,
  defaults: CampaignProgress
): CampaignProgress {
  const completedChapterIds = Array.isArray(parsed.completedChapterIds)
    ? parsed.completedChapterIds
    : defaults.completedChapterIds;

  const unlockedEndings = Array.isArray(parsed.unlockedEndings)
    ? parsed.unlockedEndings
    : defaults.unlockedEndings;

  const existingChoices: Record<string, string> =
    parsed.storyChoices && typeof parsed.storyChoices === 'object'
      ? { ...parsed.storyChoices }
      : {};

  // Rétrocompatibilité avec les anciennes sauvegardes ayant déjà fini le Ch.1 sans storyChoices
  if (completedChapterIds.includes('acte1_chapitre1') && !existingChoices[STORY_CHOICE_KEYS.C1_SERMENT]) {
    const sagesse = parsed.destiny?.sagesse ?? 0;
    const rupture = parsed.destiny?.rupture ?? 0;
    existingChoices[STORY_CHOICE_KEYS.C1_SERMENT] = sagesse >= rupture ? 'ecoute' : 'audace';
  }

  const seenUnlockedChapterIds = Array.isArray(parsed.seenUnlockedChapterIds)
    ? parsed.seenUnlockedChapterIds
    : ['acte1_chapitre1', ...completedChapterIds];

  return {
    ...defaults,
    ...parsed,
    destiny: { ...defaults.destiny, ...(parsed.destiny ?? {}) },
    duelConfig: { ...defaults.duelConfig, ...(parsed.duelConfig ?? {}) },
    completedChapterIds,
    unlockedEndings,
    storyChoices: existingChoices,
    seenUnlockedChapterIds,
    customDeckIds:
      Array.isArray(parsed.customDeckIds) && parsed.customDeckIds.length === 30
        ? parsed.customDeckIds
        : defaults.customDeckIds,
  };
}

/**
 * Évalue si un nœud de la carte est complété, actuel, disponible, voie alternative ou verrouillé.
 */
export function evaluateMapNodeStatus(
  node: AdventureMapNode,
  progress: CampaignProgress
): AdventureNodeStatus {
  const completed = progress.completedChapterIds.includes(node.id);
  if (completed) {
    return 'COMPLETED';
  }

  const cond = node.unlockCondition;

  if (cond.isStartNode) {
    return 'CURRENT';
  }

  // Vérifier les prérequis de chapitres complétés
  const hasAllRequired =
    !cond.requiredCompletedAll ||
    cond.requiredCompletedAll.every((id) => progress.completedChapterIds.includes(id));

  const hasAnyRequired =
    !cond.requiredCompletedAny ||
    cond.requiredCompletedAny.some((id) => progress.completedChapterIds.includes(id));

  if (!hasAllRequired || !hasAnyRequired) {
    return 'LOCKED';
  }

  // Vérifier si un choix d'embranchement exclusif s'applique
  if (cond.requiredChoice) {
    const chosen = progress.storyChoices[cond.requiredChoice.key];
    if (!chosen) {
      return 'LOCKED';
    }
    if (chosen !== cond.requiredChoice.value) {
      return 'ALTERNATIVE';
    }
  }

  // Si les prérequis sont remplis : soit jouable maintenant (CURRENT), soit future étape ouverte
  return node.isPlayable ? 'CURRENT' : 'AVAILABLE';
}

export function isMapEdgeUnlocked(
  edge: AdventureMapEdge,
  nodesById: Record<string, AdventureMapNode>,
  progress: CampaignProgress
): { active: boolean; traversed: boolean; alternative: boolean } {
  const fromCompleted = progress.completedChapterIds.includes(edge.fromId);
  const toNode = nodesById[edge.toId];
  if (!toNode) {
    return { active: false, traversed: false, alternative: false };
  }
  const toStatus = evaluateMapNodeStatus(toNode, progress);

  if (toStatus === 'COMPLETED') {
    return { active: true, traversed: true, alternative: false };
  }

  if (edge.branchChoice) {
    const chosen = progress.storyChoices[edge.branchChoice.key];
    if (fromCompleted && chosen && chosen !== edge.branchChoice.value) {
      return { active: false, traversed: false, alternative: true };
    }
  }

  const active = fromCompleted && (toStatus === 'CURRENT' || toStatus === 'AVAILABLE');
  return { active, traversed: false, alternative: toStatus === 'ALTERNATIVE' };
}
