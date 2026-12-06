import { OriginRegion } from '../types/yori';
import { ASSETS } from './cards';

export const CAMEROON_SUBREGIONS = [
  {
    id: 'littoral',
    name: 'Littoral · Estuaire du Wouri',
    tradition: 'Tradition Sawa & Ngondo',
    quote: 'L’eau garde la trace de chaque pagaie, mais jamais elle ne retient la rivière immobile.',
  },
  {
    id: 'grassfields',
    name: 'Ouest · Hauts Plateaux des Grassfields',
    tradition: 'Chefferies Bamileke, Tikar & Bamoun',
    quote: 'Le bois sculpté n’oublie ni la main du maître, ni les cicatrices de la lame.',
  },
  {
    id: 'foret',
    name: 'Centre-Sud · Grande Forêt & Sanaga',
    tradition: 'Sagesse Mvet, Bassa & Fang-Beti',
    quote: 'Sous la canopée de Ngog Lituba, la parole prononcée engage toute une lignée.',
  },
  {
    id: 'nord',
    name: 'Grand Nord · Adamaoua & Monts Mandara',
    tradition: 'Cavaliers des plateaux & forgerons des cimes',
    quote: 'Entre l’argile et la pierre, seul celui qui choisit son pas traverse le désert.',
  },
];

export const ORIGIN_REGIONS: OriginRegion[] = [
  {
    id: 'cameroun',
    country: 'Cameroun',
    regionLabel: 'Afrique Centrale · Terre des Quatre Souffles',
    motto: '« Ce que les anciens ont noué, nos actes d’aujourd’hui peuvent le délier ou l’accomplir. »',
    description:
      'Des eaux sacrées du Wouri aux chefferies sculptées des Grassfields, de la caverne de Ngog Lituba aux sommets des Monts Mandara, découvrez la mémoire véritable et les mythes fondateurs.',
    isPlayable: true,
    actLabel: 'Acte I · 12 nœuds (Chapitres 1 et 2 jouables)',
    starterBonusLabel: 'Deck fondateur de 30 cartes · 4 lignées',
    portraitUrl: ASSETS.heroInitiate,
  },
  {
    id: 'kongo',
    country: 'Bassin du Congo',
    regionLabel: 'Afrique Centrale · Royaumes Kongo & Luba',
    motto: '« Le feu du foyer survit à celui qui l’a allumé. »',
    description:
      'L’éveil des forgerons royaux, des cosmogrammes Dikenga et des prophéties oubliées du fleuve.',
    isPlayable: false,
    actLabel: 'Acte II · À venir',
    starterBonusLabel: 'Extension modulaire prête',
    portraitUrl: ASSETS.nyambeCard,
  },
  {
    id: 'mali',
    country: 'Mandé & Sahel',
    regionLabel: 'Afrique de l’Ouest · Charte de Kouroukan Fouga',
    motto: '« La parole est un serment que le vent ne dissipe pas. »',
    description:
      'Les récits des griots, la transmission orale de Soundjata et les pactes de tolérance qui ont façonné l’Ouest.',
    isPlayable: false,
    actLabel: 'Acte III · À venir',
    starterBonusLabel: 'Extension modulaire prête',
    portraitUrl: ASSETS.ngangCard,
  },
  {
    id: 'ethiopie',
    country: 'Hauts Plateaux d’Abyssinie',
    regionLabel: 'Afrique de l’Est · Royaumes d’Aksoum & Lalibela',
    motto: '« Ce qui est taillé dans le roc défie l’oubli des siècles. »',
    description:
      'Les stèles astronomiques, les chroniques gravées dans la pierre rouge et l’héritage de la Corne.',
    isPlayable: false,
    actLabel: 'Acte IV · À venir',
    starterBonusLabel: 'Extension modulaire prête',
    portraitUrl: ASSETS.jenguCard,
  },
];
