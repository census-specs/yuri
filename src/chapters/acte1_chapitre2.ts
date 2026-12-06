import { ASSETS, DECK_PRESETS } from '../data/cards';
import {
  getHeroDisplayName,
  getSubRegionNarrativeName,
  STORY_CHOICE_KEYS,
} from '../data/storyChoices';
import { CampaignProgress, ChapterModule, DialogueNode } from '../types/yori';

function buildChapter2Intro(progress?: CampaignProgress): DialogueNode[] {
  const hero = progress ? getHeroDisplayName(progress) : 'Initié';
  const subRegion = progress
    ? getSubRegionNarrativeName(progress.cameroonSubRegion)
    : 'les rives du Wouri';
  const c1Serment = progress?.storyChoices?.[STORY_CHOICE_KEYS.C1_SERMENT] ?? 'ecoute';
  const c1Sacrifice = progress?.storyChoices?.[STORY_CHOICE_KEYS.C1_SACRIFICE] ?? 'lignee';

  return [
    {
      id: 'c2_n1',
      speaker: 'Voix du Récit',
      speakerRole: 'Île Jebale · Crépuscule',
      portraitUrl: ASSETS.storyJebaleSanctuary,
      sceneMotion: 'zoom_in',
      ambientMood: 'water',
      text: 'À la tombée du jour, ta pirogue glisse entre les racines palétuviers de l’Île Jebale. Des lanternes d’argile éclairent le sanctuaire sur pilotis, mais des voix tendues couvrent déjà le clapotis du fleuve.',
      nextNodeId: 'c2_n2',
    },
    {
      id: 'c2_n2',
      speaker: 'Prêtresse Ekambi',
      speakerRole: 'Gardienne des Pactes · Ngondo',
      portraitUrl: ASSETS.ch2JebalePriestess,
      sceneMotion: 'pan_left',
      ambientMood: 'water',
      text:
        c1Serment === 'ecoute'
          ? `Ainsi tu es ${hero}, l’initié venu de ${subRegion}. Maître Njoh m’a fait porter parole de ta retenue au Seuil : peu de jeunes porteurs de tablettes savent encore écouter le silence de l’eau avant de réclamer des comptes.`
          : `Ainsi tu es ${hero}, l’initié de ${subRegion}. Maître Njoh m’a prévenue de ta fougue : tu veux forcer les verrous des anciens sans même savoir quel feu dort derrière cette mangrove.`,
      nextNodeId: 'c2_n3',
    },
    {
      id: 'c2_n3',
      speaker: 'Kouma',
      speakerRole: 'Émissaire de Ngog Lituba',
      portraitUrl: ASSETS.storyCouncilConflict,
      sceneMotion: 'zoom_in',
      ambientMood: 'embers',
      text: 'Assez de salutations rituelles, Ekambi ! Trois lunes se sont écoulées depuis que les sources de la Sanaga faiblissent, et vous gardez toujours la Tablette Engloutie sous le limon de Jebale. Nos lignées réclament ce qui leur fut arraché !',
      nextNodeId: 'c2_n4',
    },
    {
      id: 'c2_n4',
      speaker: 'Prêtresse Ekambi',
      speakerRole: 'Gardienne des Pactes · Ngondo',
      portraitUrl: ASSETS.jenguCard,
      sceneMotion: 'pan_right',
      ambientMood: 'water',
      text: 'Ce que nos pères ont confié aux Miengu n’est pas un butin, Kouma : c’est l’acte d’un serment trahi entre la forêt et la côte. Si l’on brise ce sceau dans la colère, les chefferies s’embraseront avant même d’avoir lu la première ligne.',
      philosophicalNote:
        'Un secret gardé par peur devient poison ; un secret livré à la hâte devient incendie.',
      nextNodeId: 'c2_n5',
    },
    {
      id: 'c2_n5',
      speaker: hero,
      speakerRole: 'Témoin du Conseil',
      portraitUrl: ASSETS.heroInitiate,
      sceneMotion: 'float_focus',
      ambientMood: c1Sacrifice === 'lignee' ? 'water' : 'embers',
      text:
        c1Sacrifice === 'lignee'
          ? 'Au Seuil du Wouri, j’ai promis de ne sacrifier aucun allié sans honorer sa mémoire. Mais cacher la faute des anciens détruit déjà nos lignées : laissez-moi départager ce conflit selon la règle de Yori.'
          : 'Au Seuil, j’ai accepté que chaque geste laisse une cicatrice s’il fait avancer le destin. Ni la peur des eaux ni la colère des forêts ne décideront sans épreuve : posez vos tablettes, je relève le défi du Ngondo.',
      nextNodeId: 'c2_n6_branch',
    },
    {
      id: 'c2_n6_branch',
      speaker: 'Prêtresse Ekambi',
      speakerRole: 'Croisée des Chemins',
      portraitUrl: ASSETS.storyCouncilConflict,
      sceneMotion: 'zoom_out',
      ambientMood: 'ether',
      text: `Très bien, ${hero}. Mais avant que je ne retourne la première carte, choisis le serment que ton duel scellera pour l’Acte I : si tu l’emportes, c’est vers cette voie que s’ouvrira l’aube de demain.`,
      choices: [
        {
          id: 'c2_choice_jebale',
          label: '« Préserver l’Alliance des Eaux et explorer la Passe des Miengu avec Ekambi. »',
          consequenceHint: 'Embranchement 3A : Voie des Eaux · +1 Sagesse · +500 PV initiaux',
          sagesseDelta: 1,
          ruptureDelta: 0,
          choiceKey: STORY_CHOICE_KEYS.C2_ALLIANCE,
          choiceValue: 'jebale',
          nextNodeId: 'c2_n7_jebale',
          boon: {
            id: 'boon_ch2_jebale',
            label: 'Bénédiction de l’Estuaire (+500 PV initiaux)',
            extraHp: 500,
          },
        },
        {
          id: 'c2_choice_lituba',
          label: '« Briser le secret côtier et marcher avec Kouma vers Ngog Lituba. »',
          consequenceHint: 'Embranchement 3B : Voie de la Terre · +1 Rupture · +2 Souffle au tour 1',
          sagesseDelta: 0,
          ruptureDelta: 1,
          choiceKey: STORY_CHOICE_KEYS.C2_ALLIANCE,
          choiceValue: 'lituba',
          nextNodeId: 'c2_n7_lituba',
          boon: {
            id: 'boon_ch2_lituba',
            label: 'Ferveur de la Grande Forêt (+2 Souffle initial)',
            extraStartBreath: 2,
          },
        },
      ],
    },
    {
      id: 'c2_n7_jebale',
      speaker: 'Kouma',
      speakerRole: 'Émissaire de Ngog Lituba',
      portraitUrl: ASSETS.storyNgogCavern,
      sceneMotion: 'pan_right',
      ambientMood: 'embers',
      text: 'Ainsi tu choisis la prudence des îles ? Soit ! Prouve d’abord que tu peux résister aux marées d’Ekambi. Mais lorsque les eaux monteront, ne crois pas que la forêt oubliera ton silence.',
      nextNodeId: 'c2_n8_duel',
    },
    {
      id: 'c2_n7_lituba',
      speaker: 'Prêtresse Ekambi',
      speakerRole: 'Gardienne des Pactes',
      portraitUrl: ASSETS.ch2JebalePriestess,
      sceneMotion: 'zoom_in',
      ambientMood: 'water',
      text: 'Tu veux donc arracher le sceau et rejoindre la caverne originelle… Alors affronte la pleine force du Ngondo sans aucun guide : prouve que tes épaules supportent le poids des ancêtres que tu veux réveiller !',
      nextNodeId: 'c2_n8_duel',
    },
    {
      id: 'c2_n8_duel',
      speaker: 'Prêtresse Ekambi',
      speakerRole: 'Sanctuaire de Jebale',
      portraitUrl: ASSETS.arenaTable,
      sceneMotion: 'zoom_in',
      ambientMood: 'water',
      text: `Ici s’achève l’initiation, ${hero}. Gère ton Souffle, observe mes pièges sous l’argile et prends garde à la Crue : le duel du Ngondo commence maintenant.`,
      nextNodeId: null,
    },
  ];
}

function buildChapter2Epilogue(
  winner: 'player' | 'ai',
  progress?: CampaignProgress
): DialogueNode[] {
  const hero = progress ? getHeroDisplayName(progress) : 'Initié';
  const alliance = progress?.storyChoices?.[STORY_CHOICE_KEYS.C2_ALLIANCE] ?? 'jebale';

  if (winner === 'ai') {
    return [
      {
        id: 'c2_epi_defeat',
        speaker: 'Prêtresse Ekambi',
        speakerRole: 'Gardienne du Ngondo',
        portraitUrl: ASSETS.ch2JebalePriestess,
        sceneMotion: 'zoom_in',
        ambientMood: 'water',
        text: `Les vagues du Ngondo ont submergé ta ligne, ${hero}. Tu as laissé mes défenses s’installer ou négligé l’érosion de la Crue. Ajuste ton deck de 30 cartes dans le Grimoire si besoin, et reviens quand ton jeu sera prêt.`,
        philosophicalNote:
          'Astuce tactique : la Végétation puise dans l’Eau (+25 % de puissance au choc) et l’Événement adverse peut être remplacé par le vôtre.',
        nextNodeId: null,
      },
    ];
  }

  if (alliance === 'jebale') {
    return [
      {
        id: 'c2_epi_jebale_1',
        speaker: 'Prêtresse Ekambi',
        speakerRole: 'Gardienne du Ngondo',
        portraitUrl: ASSETS.ch2JebalePriestess,
        sceneMotion: 'zoom_out',
        ambientMood: 'water',
        text: `Tu as dompté les marées avec justesse, ${hero}. Puisque tu as choisi d’honorer le pacte des îles, je te confie la Conque des Miengu : elle seule ouvre les archives immergées au-delà de la Passe.`,
        philosophicalNote:
          'Embranchement ouvert : Chapitre 3A (La Passe des Miengu) est désormais tracé sur votre carte.',
        nextNodeId: 'c2_epi_jebale_2',
      },
      {
        id: 'c2_epi_jebale_2',
        speaker: 'Kouma',
        speakerRole: 'Sur le ponton de Jebale',
        portraitUrl: ASSETS.storyJebaleSanctuary,
        sceneMotion: 'pan_left',
        ambientMood: 'dawn',
        text: 'Je regagne les sous-bois avant l’aube, mais nos routes se croiseront de nouveau aux forges Tikar, quoi qu’il arrive. Puissent les esprits de l’océan ne pas te cacher le vrai visage du traité.',
        nextNodeId: null,
      },
    ];
  }

  return [
    {
      id: 'c2_epi_lituba_1',
      speaker: 'Prêtresse Ekambi',
      speakerRole: 'Gardienne du Ngondo',
      portraitUrl: ASSETS.ch2JebalePriestess,
      sceneMotion: 'zoom_in',
      ambientMood: 'embers',
      text: `Ta victoire est sans appel, ${hero}. Je brise devant toi le sceau de cire noire : voici l’éclat de pierre que réclamaient les terres intérieures. Mais souviens-toi : Ngog Lituba réveillera des vérités que personne n’a plus osé nommer.`,
      philosophicalNote:
        'Embranchement ouvert : Chapitre 3B (La Caverne de Ngog Lituba) est désormais tracé sur votre carte.',
      nextNodeId: 'c2_epi_lituba_2',
    },
    {
      id: 'c2_epi_lituba_2',
      speaker: 'Kouma',
      speakerRole: 'Émissaire de Ngog Lituba',
      portraitUrl: ASSETS.storyNgogCavern,
      sceneMotion: 'zoom_in',
      ambientMood: 'embers',
      text: `Enfin les deux moitiés de la mémoire vont se rejoindre ! En route vers Ngog Lituba, ${hero} : les anciens des cavernes attendent celui qui a osé briser le silence du fleuve.`,
      nextNodeId: null,
    },
  ];
}

export const ACTE1_CHAPITRE2: ChapterModule = {
  id: 'acte1_chapitre2',
  actNumber: 1,
  actTitle: 'Acte I · Cameroun — Les Racines du Destin',
  chapterNumber: 2,
  chapterCode: '02',
  title: 'Les Eaux du Ngondo',
  region: 'Littoral · Île Jebale — Sanctuaire des Miengu',
  summary:
    'Sur l’île brumeuse de Jebale, Prêtresse Ekambi et l’émissaire Kouma s’affrontent autour de la Tablette Engloutie. Votre décision ouvrira la Voie des Eaux (3A) ou celle de Ngog Lituba (3B).',
  estimatedMinutes: '10 - 15 min',
  isPlayable: true,
  opponentName: 'Prêtresse Ekambi',
  opponentTitle: 'Gardienne des Pactes · Île Jebale',
  opponentAvatarUrl: ASSETS.ch2JebalePriestess,
  opponentHp: 8000,
  playerRecommendedDeckIds: DECK_PRESETS[2].deckIds,
  opponentDeckIds: [
    'gue_eclaireur_wouri',
    'gue_eclaireur_wouri',
    'gue_porteur_mvet',
    'gue_porteur_mvet',
    'gue_sentinelle_ndop',
    'gue_sentinelle_ndop',
    'gue_pisteur_bassa',
    'gue_initie_kungang',
    'gue_gardien_nyong',
    'gue_gardien_nyong',
    'gue_amiral_sawa',
    'gue_amiral_sawa',
    'gue_sentinelle_vent',
    'gue_faucon_mandara',
    'anc_pretresse_ngondo',
    'anc_pretresse_ngondo',
    'anc_mbombog',
    'anc_racine_baobab',
    'anc_griot_faro',
    'div_mami_wata',
    'div_ngog_terre',
    'esp_cola_paix',
    'esp_mvet_sagesse',
    'pie_ngondo',
    'pie_ngondo',
    'pie_ronce_foret',
    'art_calebasse_eau',
    'evt_crue_wouri',
    'evt_crue_wouri',
    'evt_foret_sacree',
  ],
  introNodes: buildChapter2Intro(),
  buildIntroNodes: (progress) => buildChapter2Intro(progress),
  tutorialSteps: [],
  epilogues: {
    sagesseVictory: buildChapter2Epilogue('player'),
    ruptureVictory: buildChapter2Epilogue('player'),
    defeatLesson: buildChapter2Epilogue('ai'),
  },
  buildEpilogueNodes: (winner, progress) => buildChapter2Epilogue(winner, progress),
};
