import { ASSETS, DEFAULT_PLAYER_DECK_IDS } from '../data/cards';
import {
  getHeroDisplayName,
  getSubRegionNarrativeName,
  STORY_CHOICE_KEYS,
} from '../data/storyChoices';
import { CampaignProgress, ChapterModule, DialogueNode } from '../types/yori';

function buildChapter1Intro(progress?: CampaignProgress): DialogueNode[] {
  const hero = progress ? getHeroDisplayName(progress) : 'Initié';
  const subRegion = progress
    ? getSubRegionNarrativeName(progress.cameroonSubRegion)
    : 'les rives du Wouri';

  return [
    {
      id: 'c1_n1',
      speaker: 'Voix du Récit',
      speakerRole: 'L’Aube sur le Wouri',
      portraitUrl: ASSETS.storyWouriDawn,
      sceneMotion: 'zoom_in',
      ambientMood: 'dawn',
      text: 'Avant même que le soleil ne perce la brume du Wouri, les eaux portent la mémoire d’un pacte fissuré. Jadis, les gardiens des côtes, les forgerons des plateaux et les veilleurs de la grande forêt parlaient d’une seule voix.',
      philosophicalNote: 'Ce qui fut brisé par orgueil ne se répare que par des actes lucides.',
      nextNodeId: 'c1_n2',
    },
    {
      id: 'c1_n2',
      speaker: 'Maître Njoh',
      speakerRole: 'Gardien du Seuil',
      portraitUrl: ASSETS.storyNjohThreshold,
      sceneMotion: 'pan_right',
      ambientMood: 'embers',
      text: `Approche du foyer, ${hero}. Tu portes encore sur tes pas la poussière de ${subRegion}. Moi, je veille sur cette table d’argile depuis la nuit où le Conseil des Lignées s’est dispersé dans le silence.`,
      nextNodeId: 'c1_n3',
    },
    {
      id: 'c1_n3',
      speaker: hero,
      speakerRole: 'Jeune Initié',
      portraitUrl: ASSETS.heroInitiate,
      sceneMotion: 'float_focus',
      ambientMood: 'dawn',
      text: 'Dans nos villages, on murmure que l’Île Jebale retient une tablette engloutie depuis deux générations. Si le fleuve et la forêt se déchirent encore aujourd’hui, pourquoi les Anciens refusent-ils d’ouvrir ce dossier ?',
      nextNodeId: 'c1_n4',
    },
    {
      id: 'c1_n4',
      speaker: 'Maître Njoh',
      speakerRole: 'Gardien du Seuil',
      portraitUrl: ASSETS.guardianElder,
      sceneMotion: 'zoom_in',
      ambientMood: 'embers',
      text: 'Parce qu’une vérité jetée sans discernement devient une torche dans un grenier sec. Avant que ta pirogue ne quitte cette rive pour Jebale, dis-moi quelle intention gouverne ta main.',
      choices: [
        {
          id: 'c1_choice_sagesse_1',
          label: '« Comprendre ce que les Anciens ont voulu protéger avant de juger. »',
          consequenceHint: '+2 Sagesse · +600 PV initiaux · Respect des Anciens',
          sagesseDelta: 2,
          ruptureDelta: 0,
          choiceKey: STORY_CHOICE_KEYS.C1_SERMENT,
          choiceValue: 'ecoute',
          nextNodeId: 'c1_n5_sagesse',
          boon: {
            id: 'boon_patience',
            label: 'Sérénité du Ngondo (+600 PV initiaux)',
            extraHp: 600,
          },
        },
        {
          id: 'c1_choice_rupture_1',
          label: '« Le silence des Anciens étouffe l’avenir : je veux des actes francs. »',
          consequenceHint: '+2 Rupture · +2 Souffle initial · Voie audacieuse',
          sagesseDelta: 0,
          ruptureDelta: 2,
          choiceKey: STORY_CHOICE_KEYS.C1_SERMENT,
          choiceValue: 'audace',
          nextNodeId: 'c1_n5_rupture',
          boon: {
            id: 'boon_rupture',
            label: 'Élan de Rupture (+2 Souffle dès le tour 1)',
            extraStartBreath: 2,
          },
        },
      ],
    },
    {
      id: 'c1_n5_sagesse',
      speaker: 'Maître Njoh',
      speakerRole: 'Gardien du Seuil',
      portraitUrl: ASSETS.jenguCard,
      sceneMotion: 'pan_left',
      ambientMood: 'water',
      text: `Voilà une parole rare, ${hero}. L’eau du Wouri semble docile sous la rame, pourtant elle déplace des troncs entiers quand vient la crue. Prêtresse Ekambi saura entendre une telle patience — si tu sais aussi tenir bon dans la tempête.`,
      nextNodeId: 'c1_n6_caverne',
    },
    {
      id: 'c1_n5_rupture',
      speaker: 'Maître Njoh',
      speakerRole: 'Gardien du Seuil',
      portraitUrl: ASSETS.ngangCard,
      sceneMotion: 'pan_left',
      ambientMood: 'embers',
      text: `Quelle flamme dans ton regard, ${hero} ! Je retrouve l’ardeur des émissaires de la grande forêt. Mais rappelle-toi la panthère : celle qui bondit sans sonder les fourrés s’empale sur ses propres ronces.`,
      nextNodeId: 'c1_n6_caverne',
    },
    {
      id: 'c1_n6_caverne',
      speaker: 'Maître Njoh',
      speakerRole: 'Mémoire des Tablettes',
      portraitUrl: ASSETS.storyNgogCavern,
      sceneMotion: 'zoom_out',
      ambientMood: 'ether',
      text: 'Regarde ces tablettes devant toi. Aucun combattant n’est un simple pion : lorsqu’il tombe ou que tu le sacrifies pour appeler une divinité, son souffle rejoint le Monde des Ancêtres. La victoire a toujours un coût.',
      nextNodeId: 'c1_n7_nyambe',
    },
    {
      id: 'c1_n7_nyambe',
      speaker: 'Écho de Nyambe',
      speakerRole: 'L’Épreuve du Sacrifice',
      portraitUrl: ASSETS.nyambeCard,
      sceneMotion: 'float_focus',
      ambientMood: 'ether',
      text: 'Quand l’étau se resserrera sur le plateau et qu’il faudra livrer un allié au feu du rituel pour inverser le cours du destin, quel serment guidera ton geste ?',
      choices: [
        {
          id: 'c1_choice_sagesse_2',
          label: '« Ne sacrifier qu’en dernier recours, en honorant ceux qui tombent. »',
          consequenceHint: '+1 Sagesse · Sceau du Ngondo en main',
          sagesseDelta: 1,
          ruptureDelta: 0,
          choiceKey: STORY_CHOICE_KEYS.C1_SACRIFICE,
          choiceValue: 'lignee',
          nextNodeId: 'c1_n8_ready',
          boon: {
            id: 'boon_sceau',
            label: 'Prudence Sacrée (Sceau du Ngondo en main)',
            bonusStartCardId: 'pie_ngondo',
          },
        },
        {
          id: 'c1_choice_rupture_2',
          label: '« J’assumerai chaque tribut sans trembler si l’avenir l’exige. »',
          consequenceHint: '+1 Rupture · Tam-Tam Parleur en main',
          sagesseDelta: 0,
          ruptureDelta: 1,
          choiceKey: STORY_CHOICE_KEYS.C1_SACRIFICE,
          choiceValue: 'destin',
          nextNodeId: 'c1_n8_ready',
          boon: {
            id: 'boon_tamtam',
            label: 'Ferveur du Tambour (Tam-Tam Parleur en main)',
            bonusStartCardId: 'esp_tamtam_appel',
          },
        },
      ],
    },
    {
      id: 'c1_n8_ready',
      speaker: 'Maître Njoh',
      speakerRole: 'Table du Seuil',
      portraitUrl: ASSETS.arenaTable,
      sceneMotion: 'zoom_in',
      ambientMood: 'embers',
      tutorialBadge: 'Rite d’Initiation · Duel Guidé',
      text: `Ton serment est scellé dans l’argile, ${hero}. Assieds-toi face à moi : durant ce premier duel, je guiderai chacun de tes gestes afin que tu comprennes le poids réel de tes décisions avant d’affronter l’Île Jebale.`,
      nextNodeId: null,
    },
  ];
}

function buildChapter1Epilogue(
  winner: 'player' | 'ai',
  progress?: CampaignProgress
): DialogueNode[] {
  const hero = progress ? getHeroDisplayName(progress) : 'Initié';
  const serment = progress?.storyChoices?.[STORY_CHOICE_KEYS.C1_SERMENT] ?? 'ecoute';
  const sacrifice = progress?.storyChoices?.[STORY_CHOICE_KEYS.C1_SACRIFICE] ?? 'lignee';

  if (winner === 'ai') {
    return [
      {
        id: 'epi_d1',
        speaker: 'Maître Njoh',
        speakerRole: 'Gardien du Seuil',
        portraitUrl: ASSETS.guardianElder,
        sceneMotion: 'zoom_in',
        ambientMood: 'embers',
        text: `Ta main a cédé aujourd’hui, ${hero}, mais l’argile humide se pétrit de nouveau. Observe où ton Souffle s’est dispersé et reprends place devant la table : l’Île Jebale exige une maîtrise sans faille.`,
        philosophicalNote: 'La défaite n’est une honte que pour celui qui refuse d’en lire la trace.',
        nextNodeId: null,
      },
    ];
  }

  if (serment === 'ecoute') {
    return [
      {
        id: 'epi_s1',
        speaker: 'Maître Njoh',
        speakerRole: 'Gardien du Seuil',
        portraitUrl: ASSETS.storyNjohThreshold,
        sceneMotion: 'zoom_in',
        ambientMood: 'dawn',
        text: `Tu as tenu ta parole, ${hero}. Même à l’instant d’appeler Nyambe sur la table, tu n’as jamais frappé par simple vanité. Prends cette marque de passage : Prêtresse Ekambi reconnaîtra en toi celui qui sait écouter les eaux.`,
        philosophicalNote:
          sacrifice === 'lignee'
            ? 'Chapitre 1 accompli · Votre prudence et votre respect des lignées vous précèdent à Jebale.'
            : 'Chapitre 1 accompli · Votre retenue s’allie à une volonté ferme d’assumer le coût du rite.',
        nextNodeId: 'epi_s2',
      },
      {
        id: 'epi_s2',
        speaker: 'Voix du Récit',
        speakerRole: 'Cap sur l’Île Jebale',
        portraitUrl: ASSETS.storyJebaleSanctuary,
        sceneMotion: 'pan_right',
        ambientMood: 'water',
        text: 'Déjà la brume du soir se lève sur les mangroves du Wouri. Là-bas, sur l’Île Jebale, une querelle vieille de deux générations vient d’éclater autour de la Tablette Engloutie.',
        nextNodeId: null,
      },
    ];
  }

  return [
    {
      id: 'epi_r1',
      speaker: 'Maître Njoh',
      speakerRole: 'Gardien du Seuil',
      portraitUrl: ASSETS.storyNjohThreshold,
      sceneMotion: 'zoom_in',
      ambientMood: 'embers',
      text: `Quelle résolution, ${hero} ! Tu as prouvé que ton audace n’était pas vaine : tu sais désormais ce qu’il en coûte d’éveiller les puissances anciennes. Va vers l’Île Jebale, mais prends garde : Ekambi se méfie de ceux qui bousculent les serments.`,
      philosophicalNote:
        sacrifice === 'destin'
          ? 'Chapitre 1 accompli · Votre fougue et votre acceptation du tribut éveilleront des alliés comme des rivaux.'
          : 'Chapitre 1 accompli · Vous refusez les faux-semblants, mais gardez la mesure face aux lignées.',
      nextNodeId: 'epi_r2',
    },
    {
      id: 'epi_r2',
      speaker: 'Voix du Récit',
      speakerRole: 'Cap sur l’Île Jebale',
      portraitUrl: ASSETS.storyJebaleSanctuary,
      sceneMotion: 'pan_right',
      ambientMood: 'water',
      text: 'Une pirogue sans fanal t’attend au pied de la berge. À l’horizon, les tambours de Jebale résonnent plus fort que de coutume : un émissaire venu des terres intérieures défie déjà la prêtresse du Ngondo.',
      nextNodeId: null,
    },
  ];
}

export const ACTE1_CHAPITRE1: ChapterModule = {
  id: 'acte1_chapitre1',
  actNumber: 1,
  actTitle: 'Acte I · Cameroun — Les Racines du Destin',
  chapterNumber: 1,
  chapterCode: '01',
  title: 'Le Seuil du Wouri',
  region: 'Estuaire du Wouri · Sanctuaire de l’Argile',
  summary:
    'Votre premier rite de passage face à Maître Njoh. Scellez votre serment d’initié et maîtrisez le Souffle, les postures, les Pièges et le sacrifice ancestral.',
  estimatedMinutes: '10 - 15 min',
  isPlayable: true,
  opponentName: 'Maître Njoh',
  opponentTitle: 'Gardien du Seuil · Ancien du Wouri',
  opponentAvatarUrl: ASSETS.guardianElder,
  opponentHp: 8000,
  playerRecommendedDeckIds: DEFAULT_PLAYER_DECK_IDS,
  opponentDeckIds: [
    'gue_eclaireur_wouri',
    'gue_eclaireur_wouri',
    'gue_porteur_mvet',
    'gue_sentinelle_vent',
    'gue_initie_kungang',
    'gue_pisteur_bassa',
    'gue_cavalier_adamawa',
    'gue_sentinelle_ndop',
    'gue_sentinelle_ndop',
    'gue_danseur_so',
    'gue_lancier_logone',
    'gue_pyromancien_bamoun',
    'gue_amiral_sawa',
    'gue_gardien_nyong',
    'gue_faucon_mandara',
    'gue_ngang_leopard',
    'anc_griot_faro',
    'anc_forgeron_tikar',
    'anc_mbombog',
    'anc_pretresse_ngondo',
    'anc_racine_baobab',
    'div_mami_wata',
    'div_ngog_terre',
    'esp_cola_paix',
    'esp_tamtam_appel',
    'pie_ngondo',
    'pie_ronce_foret',
    'art_tambour_royal',
    'evt_crue_wouri',
    'evt_foret_sacree',
  ],
  introNodes: buildChapter1Intro(),
  buildIntroNodes: (progress) => buildChapter1Intro(progress),
  tutorialSteps: [
    {
      id: 'tuto_1_summon',
      minTurn: 1,
      requiredPhase: 'ACTION',
      title: 'Leçon 1 · Le Souffle & Les 9 Emplacements',
      instruction:
        'Touchez une carte de votre main (5 cartes au départ). Le Souffle non dépensé s’accumule de tour en tour !',
      hint: 'Affinités : Eau > Feu > Végétation > Eau, et Terre > Foudre > Air > Terre.',
    },
    {
      id: 'tuto_2_combat',
      minTurn: 2,
      requiredPhase: 'COMBAT',
      title: 'Leçon 2 · Affrontement, Défense & Affinités',
      instruction:
        'En phase Combat, touchez votre Combattant en Attaque puis sa cible.',
      hint: 'Un avantage élémentaire confère +25 % de puissance (+25 %) et une résistance -20 %.',
    },
    {
      id: 'tuto_3_ancestors',
      minTurn: 3,
      requiredPhase: 'ACTION',
      title: 'Leçon 3 · Sacrifices, Évolution & Monde des Ancêtres',
      instruction:
        'Sacrifiez un combattant allié si nécessaire pour appeler une Divinité.',
      hint: 'Consultez aussi le Monde des Ancêtres et les évolutions volontaires.',
    },
  ],
  epilogues: {
    sagesseVictory: buildChapter1Epilogue('player'),
    ruptureVictory: buildChapter1Epilogue('player'),
    defeatLesson: buildChapter1Epilogue('ai'),
  },
  buildEpilogueNodes: (winner, progress) => buildChapter1Epilogue(winner, progress),
};
