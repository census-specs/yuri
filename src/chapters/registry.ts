import { ChapterModule } from '../types/yori';
import { ACTE1_CHAPITRE1 } from './acte1_chapitre1';
import { ASSETS } from '../data/cards';

export interface ChapterRoadmapSlot {
  id: string;
  actNumber: number;
  chapterNumber: number;
  title: string;
  region: string;
  summary: string;
  isPlayable: boolean;
  module?: ChapterModule;
}

export const ACTE_1_ROADMAP: ChapterRoadmapSlot[] = [
  {
    id: ACTE1_CHAPITRE1.id,
    actNumber: 1,
    chapterNumber: 1,
    title: ACTE1_CHAPITRE1.title,
    region: ACTE1_CHAPITRE1.region,
    summary: ACTE1_CHAPITRE1.summary,
    isPlayable: true,
    module: ACTE1_CHAPITRE1,
  },
  {
    id: 'acte1_chapitre2',
    actNumber: 1,
    chapterNumber: 2,
    title: 'Les Eaux du Ngondo',
    region: 'Littoral · Île Jebale',
    summary: 'Affrontez les messagers des Miengu et découvrez l’histoire des pactes côtiers.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre3',
    actNumber: 1,
    chapterNumber: 3,
    title: 'La Caverne de Ngog Lituba',
    region: 'Centre · Terre Bassa',
    summary: 'Percez le secret du rocher originel où les lignées se sont séparées.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre4',
    actNumber: 1,
    chapterNumber: 4,
    title: 'Les Cordes du Mvet',
    region: 'Sud · Forêt d’Engong',
    summary: 'Un duel d’endurance rythmique contre un barde détenteur de mémoires anciennes.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre5',
    actNumber: 1,
    chapterNumber: 5,
    title: 'Le Bronze des Forgerons Tikar',
    region: 'Centre-Ouest · Plaine Tikar',
    summary: 'Quand l’acier rencontre les serments : maîtrisez les offrandes en chaîne.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre6',
    actNumber: 1,
    chapterNumber: 6,
    title: 'L’Étoffe du Ndop',
    region: 'Ouest · Chefferie Bamileke',
    summary: 'Déchiffrez les sceaux géométriques cachés avant que le piège ne se referme.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre7',
    actNumber: 1,
    chapterNumber: 7,
    title: 'Le Rugissement du Léopard Royal',
    region: 'Nord-Ouest · Bafut',
    summary: 'Épreuve de légitimité face au gardien des insignes royaux des Grassfields.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre8',
    actNumber: 1,
    chapterNumber: 8,
    title: 'Les Cendres du Mont Fako',
    region: 'Sud-Ouest · Char des Dieux',
    summary: 'Le terrain change sous les nuées volcaniques : adaptez chaque posture.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre9',
    actNumber: 1,
    chapterNumber: 9,
    title: 'Les Cavaliers des Monts Mandara',
    region: 'Extrême-Nord · Citadelles de Pierre',
    summary: 'Percée fulgurante et défense des cimes dans un duel à haute tension.',
    isPlayable: false,
  },
  {
    id: 'acte1_chapitre10',
    actNumber: 1,
    chapterNumber: 10,
    title: 'Le Jugement de Nyambe',
    region: 'Sanctuaire des Origines',
    summary: 'Dénouement de l’Acte I : vos choix passés déterminent l’issue finale du Cameroun.',
    isPlayable: false,
  },
];

export const PLAYABLE_CHAPTERS: Record<string, ChapterModule> = {
  [ACTE1_CHAPITRE1.id]: ACTE1_CHAPITRE1,
};

export const FREE_DUEL_PRESET = {
  opponentName: 'Esprit des Grassfields',
  opponentTitle: 'Duelliste Tactique · Mode Libre',
  opponentAvatarUrl: ASSETS.ngangCard,
  opponentHp: 8000,
};
