import { ChapterModule } from '../types/yori';
import { ACTE1_CHAPITRE1 } from './acte1_chapitre1';
import { ACTE1_CHAPITRE2 } from './acte1_chapitre2';
import { ASSETS } from '../data/cards';

export const PLAYABLE_CHAPTERS: Record<string, ChapterModule> = {
  [ACTE1_CHAPITRE1.id]: ACTE1_CHAPITRE1,
  [ACTE1_CHAPITRE2.id]: ACTE1_CHAPITRE2,
};

export const FREE_DUEL_PRESET = {
  opponentName: 'Esprit des Grassfields',
  opponentTitle: 'Duelliste Tactique · Mode Libre',
  opponentAvatarUrl: ASSETS.ngangCard,
  opponentHp: 8000,
};
