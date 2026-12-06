import { CardDefinition } from '../types/yori';

export const ASSETS = {
  arenaTable: '/src/assets/images/arena_table_terracotta_1796551154651.jpg',
  heroInitiate: '/src/assets/images/hero_initiate_cameroon_1796551154520.jpg',
  guardianElder: '/src/assets/images/guardian_threshold_elder_1796551155506.jpg',
  jenguCard: '/src/assets/images/card_jengu_wouri_1796551155672.jpg',
  nyambeCard: '/src/assets/images/card_nyambe_creator_1796551156634.jpg',
  ngangCard: '/src/assets/images/card_ngang_leopard_1796551156073.jpg',
  storyWouriDawn: '/src/assets/images/story_wouri_dawn_1796560436490.jpg',
  storyNgogCavern: '/src/assets/images/story_ngog_cavern_1796560435520.jpg',
  storyNjohThreshold: '/src/assets/images/story_njoh_threshold_1796560436649.jpg',
  mapCameroonChronicles: '/src/assets/images/map_cameroon_chronicles_1796570034198.jpg',
  ch2JebalePriestess: '/src/assets/images/ch2_jebale_priestess_1796570034668.jpg',
  storyJebaleSanctuary: '/src/assets/images/story_jebale_sanctuary_1796570036431.jpg',
  storyCouncilConflict: '/src/assets/images/story_council_conflict_1796570037037.jpg',
  arenaBoardCarved: '/src/assets/images/arena_table_texture_1796570891243.jpg',
  colosseBamilekeCard: '/src/assets/images/card_colosse_bamileke_1796570891603.jpg',
  tisseurKubaCard: '/src/assets/images/card_tisseur_kuba_1796570893523.jpg',
  championMakossaCard: '/src/assets/images/card_champion_makossa_1796570893726.jpg',
  amuletteBamounCard: '/src/assets/images/card_amulette_bamoun_1796570894067.jpg',
  nuitAncetresCard: '/src/assets/images/card_nuit_ancetres_1796570893996.jpg',
};

export const CARDS_V1: CardDefinition[] = [
  // ==========================================
  // 1. DIVINITÉS (5)
  // ==========================================
  {
    id: 'div_nyambe',
    name: 'Nyambe, Souffle Originel',
    family: 'DIVINITE',
    slotRole: 'COMBATTANT',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 8,
    requiresSacrificeCount: 2,
    sacrificeConsequence: {
      hpCost: 400,
      opponentBreathGain: 1,
      label: 'Tribut du Créateur : -400 PV et +1 Souffle adverse',
    },
    atk: 2800,
    def: 2600,
    effectSummary:
      'Divinité Suprême (2 sacrifices ou Souffle plein). À l’invocation : restaure 600 PV et détruit le plus fort combattant ennemi.',
    wisdomLore:
      'Nyambe a façonné la terre mais laissé les mains humaines libres : le destin se grave dans les actes, jamais dans la pierre figée.',
    motif: 'soleil',
    artworkUrl: ASSETS.nyambeCard,
  },
  {
    id: 'div_mami_wata',
    name: 'Mami Wata des Abysses',
    family: 'DIVINITE',
    slotRole: 'COMBATTANT',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 7,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 350,
      label: 'Pacte de l’Estuaire : -350 PV',
    },
    atk: 2350,
    def: 2450,
    effectSummary:
      'Divinité Marine. À l’invocation : renvoie le plus fort combattant ennemi dans sa main et restaure 400 PV.',
    wisdomLore:
      'Les eaux profondes du Wouri bénissent la parole juste et engloutissent l’arrogance des serments brisés.',
    motif: 'jengu',
    artworkUrl: ASSETS.jenguCard,
  },
  {
    id: 'div_fako_char',
    name: 'Char des Dieux du Fako',
    family: 'DIVINITE',
    slotRole: 'COMBATTANT',
    affinity: 'FEU',
    lineage: 'Sawa · Littoral',
    cost: 7,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 500,
      label: 'Tribut Volcanique : -500 PV',
    },
    atk: 2650,
    def: 1850,
    effectSummary:
      'Divinité du Volcan. À l’invocation : inflige 600 dégâts directs et réduit de 300 l’ATK de chaque combattant ennemi.',
    wisdomLore:
      'Quand le Mont Fako gronde, la cendre rappelle aux rois que toute puissance mal employée se consume.',
    motif: 'volcan',
  },
  {
    id: 'div_ngol_foudre',
    name: 'Ngol, Souverain de l’Orage',
    family: 'DIVINITE',
    slotRole: 'COMBATTANT',
    affinity: 'FOUDRE',
    lineage: 'Savane · Grand Nord',
    cost: 7,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 300,
      opponentBreathGain: 1,
      label: 'Appel de l’Éclair : -300 PV et +1 Souffle adverse',
    },
    atk: 2500,
    def: 1950,
    effectSummary:
      'Divinité Céleste. À l’invocation : passe les combattants ennemis en Défense et inflige 450 dégâts directs.',
    wisdomLore:
      'L’éclair ne frappe jamais au hasard ; il trace entre ciel et terre la ligne droite de la décision.',
    motif: 'eclair',
  },
  {
    id: 'div_ngog_terre',
    name: 'Mère-Roc de Ngog Lituba',
    family: 'DIVINITE',
    slotRole: 'COMBATTANT',
    affinity: 'TERRE',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 6,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 250,
      label: 'Serment de la Caverne : -250 PV',
    },
    atk: 1950,
    def: 2800,
    effectSummary:
      'Divinité Protectrice. Aura : vos autres combattants gagnent +300 DEF et résistent mieux aux assauts.',
    wisdomLore:
      'Sous la voûte de Ngog Lituba, les lignées ont compris que la survie naît de l’abri offert à l’autre.',
    motif: 'caverne',
  },

  // ==========================================
  // 2. ANCÊTRES (8) — Peuvent agir depuis le Monde des Ancêtres
  // ==========================================
  {
    id: 'anc_mbombog',
    name: 'Mbombog de la Caverne',
    family: 'ANCETRE',
    slotRole: 'COMBATTANT',
    affinity: 'TERRE',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 5,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 200,
      label: 'Veillée des Sages : -200 PV',
    },
    atk: 1650,
    def: 2150,
    effectSummary:
      'Gardien ancestral : tant qu’il est en Défense, vos autres combattants gagnent +250 DEF.',
    ancestorPowerCost: 2,
    ancestorPowerSummary:
      'Monde des Ancêtres (2 Souffle) : octroie +400 DEF à tous vos combattants sur le plateau.',
    wisdomLore:
      'Le Mbombog porte le poids de la mémoire collective pour que les vivants ne marchent pas aveuglément.',
    motif: 'caverne',
  },
  {
    id: 'anc_fon_bafut',
    name: 'Fon Éternel des Grassfields',
    family: 'ANCETRE',
    slotRole: 'COMBATTANT',
    affinity: 'ETHER',
    lineage: 'Grassfields · Ouest',
    cost: 5,
    atk: 1850,
    def: 1800,
    effectSummary:
      'Aura royale : vos autres combattants gagnent +250 ATK et +250 DEF.',
    ancestorPowerCost: 2,
    ancestorPowerSummary:
      'Monde des Ancêtres (2 Souffle) : confère +350 ATK à tous vos combattants ce tour.',
    wisdomLore:
      'Un trône ne survit pas par la crainte, mais par la justice qui continue d’inspirer après sa mort.',
    motif: 'couronne',
  },
  {
    id: 'anc_griot_faro',
    name: 'Griot Immortel du Faro',
    family: 'ANCETRE',
    slotRole: 'COMBATTANT',
    affinity: 'AIR',
    lineage: 'Savane · Grand Nord',
    cost: 3,
    atk: 950,
    def: 1100,
    effectSummary: 'À l’invocation : vous fait piocher 1 carte.',
    ancestorPowerCost: 2,
    ancestorPowerSummary:
      'Monde des Ancêtres (2 Souffle) : vous fait piocher 1 carte depuis votre deck.',
    wisdomLore:
      'Tant qu’une voix récite le nom des anciens, aucune leçon n’est jamais perdue.',
    motif: 'tambour',
  },
  {
    id: 'anc_forgeron_tikar',
    name: 'Maître Forgeron Tikar',
    family: 'ANCETRE',
    slotRole: 'COMBATTANT',
    affinity: 'FEU',
    lineage: 'Grassfields · Ouest',
    cost: 4,
    atk: 1250,
    def: 1350,
    effectSummary:
      'À l’invocation : tous vos autres combattants gagnent +250 ATK et +200 DEF.',
    ancestorPowerCost: 2,
    ancestorPowerSummary:
      'Monde des Ancêtres (2 Souffle) : forge +400 ATK permanents à votre combattant le plus fort.',
    wisdomLore:
      'Le bronze gardera toujours l’empreinte du feu et de la main patiente qui l’a martelé.',
    motif: 'enclume',
  },
  {
    id: 'anc_pretresse_ngondo',
    name: 'Prêtresse du Ngondo',
    family: 'ANCETRE',
    slotRole: 'SOUTIEN',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 3,
    effectSummary:
      'Soutien (1/tour) : restaure 400 PV de Volonté et purifie votre ligne.',
    ancestorPowerCost: 2,
    ancestorPowerSummary:
      'Monde des Ancêtres (2 Souffle) : restaure immédiatement 550 PV.',
    wisdomLore:
      'Les messagères du fleuve rapportent des eaux une paix qui répare ce que la peur a brisé.',
    motif: 'vague',
  },
  {
    id: 'anc_racine_baobab',
    name: 'Ancien du Baobab Sacré',
    family: 'ANCETRE',
    slotRole: 'SOUTIEN',
    affinity: 'VEGETATION',
    lineage: 'Savane · Grand Nord',
    cost: 3,
    effectSummary:
      'Soutien (1/tour) : octroie +250 DEF à vos combattants et +250 PV.',
    ancestorPowerCost: 2,
    ancestorPowerSummary:
      'Monde des Ancêtres (2 Souffle) : octroie +300 ATK/+300 DEF à votre ligne et +250 PV.',
    wisdomLore:
      'Les racines invisibles du baobab retiennent la terre bien plus fermement que ses branches.',
    motif: 'baobab',
  },
  {
    id: 'anc_serment_actes',
    name: 'Gardien du Serment',
    family: 'ANCETRE',
    slotRole: 'PIEGE',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 2,
    trapTrigger: 'ON_DIRECT_ATTACK',
    effectSummary:
      'Piège (Attaque directe) : bloque l’assaut direct, restaure 500 PV et fait piocher 1 carte.',
    ancestorPowerCost: 3,
    ancestorPowerSummary:
      'Monde des Ancêtres (3 Souffle) : vous accorde +2 Souffle et pioche 1 carte.',
    wisdomLore:
      'Un serment sincère reste debout même lorsque tous les témoins ont disparu.',
    motif: 'serment',
  },
  {
    id: 'anc_tisseur_kuba',
    name: 'Tisseur des Songes Kuba',
    family: 'ANCETRE',
    slotRole: 'COMBATTANT',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 4,
    atk: 1400,
    def: 1200,
    effectSummary:
      'À l’invocation : si votre Monde des Ancêtres contient une carte, rappelle la plus récente en main (-300 PV de tribut spirituel).',
    ancestorPowerCost: 3,
    ancestorPowerSummary:
      'Monde des Ancêtres (3 Souffle) : rappelle le dernier combattant allié tombé en main et octroie +200 ATK à vos alliés.',
    wisdomLore:
      'Les fils d’étoffe tissent la mémoire des disparus pour qu’aucun savoir ne s’efface dans l’oubli.',
    motif: 'etoile',
    artworkUrl: ASSETS.tisseurKubaCard,
  },

  // ==========================================
  // 3. GUERRIERS (19) — Combat & Évolutions Volontaires
  // ==========================================
  {
    id: 'gue_eclaireur_wouri',
    name: 'Éclaireur du Wouri',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 1,
    atk: 750,
    def: 650,
    effectSummary:
      'À l’invocation : +250 ATK si un Piège ou Soutien allié est en jeu.',
    wisdomLore:
      'Celui qui lit la marée montante économise la force de dix rameurs.',
    motif: 'pirogue',
    evolution: {
      targetCardId: 'gue_amiral_sawa',
      cost: 2,
      requirementId: 'EVENT_OR_WATER',
      requirementLabel: 'Événement actif ou autre allié Eau sur le terrain',
      narrativeReason:
        'Baptisé par les courants du Wouri, le simple éclaireur reçoit la barre des flottes Sawa.',
    },
  },
  {
    id: 'gue_amiral_sawa',
    name: 'Amiral des Marées Sawa',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 5,
    atk: 1850,
    def: 1650,
    effectSummary:
      'À l’invocation/évolution : restaure 400 PV et affaiblit l’ennemi le plus fort de -350 ATK.',
    wisdomLore:
      'Maître des pirogues de guerre, il prouve que la maîtrise du courant vaut toutes les armures.',
    motif: 'jengu',
    artworkUrl: ASSETS.jenguCard,
  },
  {
    id: 'gue_initie_kungang',
    name: 'Initié Ku’ngang',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'TERRE',
    lineage: 'Grassfields · Ouest',
    cost: 2,
    atk: 1050,
    def: 950,
    effectSummary:
      'Gagne +150 ATK par carte dans votre Monde des Ancêtres (max +450).',
    wisdomLore:
      'L’initié porte le masque non pour se cacher, mais pour assumer le poids de son nom.',
    motif: 'masque',
    evolution: {
      targetCardId: 'gue_ngang_leopard',
      cost: 3,
      requirementId: 'ANCESTORS_2',
      requirementLabel: '2+ cartes dans le Monde des Ancêtres',
      narrativeReason:
        'Appuyé par la mémoire de deux anciens tombés, l’initié revêt la peau sacrée du Léopard.',
    },
  },
  {
    id: 'gue_ngang_leopard',
    name: 'Ngang, Léopard Royal',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'FEU',
    lineage: 'Grassfields · Ouest',
    cost: 6,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 300,
      label: 'Serment du Léopard : -300 PV',
    },
    atk: 2150,
    def: 1600,
    effectSummary:
      'Souverain du combat : à l’apparition, détruit un défenseur ennemi affaibli (< 1400 DEF) ou gagne +300 ATK.',
    wisdomLore:
      'Le léopard royal ne bondit jamais par vanité : chaque griffe scelle une décision mûrie.',
    motif: 'leopard',
    artworkUrl: ASSETS.ngangCard,
  },
  {
    id: 'gue_pisteur_bassa',
    name: 'Pisteur de la Sanaga',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'VEGETATION',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 2,
    atk: 1100,
    def: 700,
    effectSummary:
      'S’il détruit un ennemi en Défense, inflige 250 dégâts directs à l’adversaire.',
    wisdomLore:
      'La liane et la lance savent contourner l’armure la plus épaisse.',
    motif: 'lance',
    evolution: {
      targetCardId: 'gue_gardien_nyong',
      cost: 2,
      requirementId: 'SURVIVED_1_TURN',
      requirementLabel: 'A survécu au moins 1 tour sur le plateau',
      narrativeReason:
        'Ayant tenu la rive durant un cycle complet, le pisteur s’unit au serpent totem du Nyong.',
    },
  },
  {
    id: 'gue_gardien_nyong',
    name: 'Python-Gardien du Nyong',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'VEGETATION',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 5,
    atk: 1700,
    def: 1850,
    effectSummary:
      'À l’invocation/évolution : réduit de 400 ATK et 400 DEF le plus fort combattant ennemi.',
    wisdomLore:
      'La patience du python étouffe l’orgueil avant même que le premier coup ne parte.',
    motif: 'python',
  },
  {
    id: 'gue_cavalier_adamawa',
    name: 'Cavalier de l’Adamaoua',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'AIR',
    lineage: 'Savane · Grand Nord',
    cost: 2,
    atk: 1150,
    def: 650,
    effectSummary:
      'Charge vive : peut attaquer dès le tour où il entre en jeu.',
    wisdomLore:
      'Les vents des hauts plateaux portent les cavaliers là où l’ennemi croyait être à l’abri.',
    motif: 'cavalier',
    evolution: {
      targetCardId: 'gue_faucon_mandara',
      cost: 2,
      requirementId: 'ALLIES_2',
      requirementLabel: 'Contrôler au moins 2 combattants alliés',
      narrativeReason:
        'Porté par l’élan de ses compagnons d’armes, le cavalier s’élève comme le faucon des cimes.',
    },
  },
  {
    id: 'gue_faucon_mandara',
    name: 'Faucon des Monts Mandara',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'AIR',
    lineage: 'Savane · Grand Nord',
    cost: 4,
    atk: 1750,
    def: 1000,
    effectSummary:
      'Percée : s’il attaque un combattant en Défense avec une ATK supérieure à sa DEF, le surplus frappe les PV.',
    wisdomLore:
      'Depuis les rocs des Mandara, aucun bouclier ne dissimule une faille.',
    motif: 'faucon',
  },
  {
    id: 'gue_danseur_so',
    name: 'Danseur du So',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'FOUDRE',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 3,
    atk: 1350,
    def: 1000,
    effectSummary:
      'À l’invocation : inflige 250 dégâts directs par Piège ou Soutien que vous contrôlez.',
    wisdomLore:
      'Le rite du So enseigne à traverser la peur sans jamais reculer d’un pas.',
    motif: 'danse',
    evolution: {
      targetCardId: 'gue_lion_benoue',
      cost: 3,
      requirementId: 'HP_UNDER_5000',
      requirementLabel: 'Vos PV sont à 68 % de leur maximum ou moins',
      narrativeReason:
        'Quand l’épreuve devient critique, le danseur éveille la colère protectrice du Lion de la Bénoué.',
    },
  },
  {
    id: 'gue_lion_benoue',
    name: 'Lion Foudroyant de la Bénoué',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'FOUDRE',
    lineage: 'Savane · Grand Nord',
    cost: 6,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 350,
      label: 'Rugissement d’Orage : -350 PV',
    },
    atk: 2300,
    def: 1600,
    effectSummary:
      'À l’invocation/évolution : inflige 500 dégâts directs aux PV de l’adversaire.',
    wisdomLore:
      'Son rugissement traverse la savane sèche et force chaque chef à respecter sa parole.',
    motif: 'lion',
  },
  {
    id: 'gue_porteur_mvet',
    name: 'Porteur de Mvet',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'VEGETATION',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 1,
    atk: 650,
    def: 950,
    effectSummary:
      'Lorsqu’il rejoint le Monde des Ancêtres : vous confère +1 Souffle au tour suivant.',
    wisdomLore:
      'Même brisé, l’instrument continue de vibrer dans le cœur des survivants.',
    motif: 'mvet',
  },
  {
    id: 'gue_sentinelle_ndop',
    name: 'Sentinelle Ndop',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'TERRE',
    lineage: 'Grassfields · Ouest',
    cost: 2,
    atk: 750,
    def: 1400,
    effectSummary:
      'Rempart : gagne +350 DEF supplémentaires tant qu’elle est en posture de Défense.',
    wisdomLore:
      'Chaque motif du Ndop trace une frontière inviolable autour de la chefferie.',
    motif: 'ndop',
  },
  {
    id: 'gue_ombre_ebene',
    name: 'Rôdeur d’Ébène',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'ETHER',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 3,
    atk: 1150,
    def: 750,
    canDirectAttack: true,
    effectSummary:
      'Furtivité : peut attaquer directement les PV adverses même si des combattants ennemis défendent.',
    wisdomLore:
      'Il ne brise pas la muraille : il passe là où l’orgueil a laissé une ombre sans garde.',
    motif: 'ebene',
  },
  {
    id: 'gue_lancier_logone',
    name: 'Lancier du Logone',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'EAU',
    lineage: 'Savane · Grand Nord',
    cost: 3,
    atk: 1400,
    def: 950,
    effectSummary:
      'Maîtrise fluviale : gagne +250 ATK à l’invocation si votre Souffle restant est ≥ 2.',
    wisdomLore:
      'Sur les plaines inondées du Logone, la patience du pêcheur devient celle du guerrier.',
    motif: 'lance',
  },
  {
    id: 'gue_pyromancien_bamoun',
    name: 'Braise de Foumban',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'FEU',
    lineage: 'Grassfields · Ouest',
    cost: 3,
    atk: 1450,
    def: 850,
    effectSummary:
      'À l’invocation : inflige 350 dégâts directs à l’adversaire.',
    wisdomLore:
      'Dans les fonderies royales de Foumban, le feu révèle la valeur réelle du métal.',
    motif: 'volcan',
  },
  {
    id: 'gue_sentinelle_vent',
    name: 'Guetteur de l’Harmattan',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'AIR',
    lineage: 'Savane · Grand Nord',
    cost: 1,
    atk: 700,
    def: 850,
    effectSummary:
      'À l’invocation : octroie +200 ATK à tous vos autres combattants Air ou Foudre.',
    wisdomLore:
      'Le premier souffle du matin avertit toujours ceux qui savent écouter l’horizon.',
    motif: 'vent',
  },
  {
    id: 'gue_colosse_bamileke',
    name: 'Colosse du Bamiléké',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'TERRE',
    lineage: 'Grassfields · Ouest',
    cost: 3,
    atk: 1000,
    def: 1700,
    effectSummary:
      'À l’invocation : bascule le plus fort ennemi en Défense (ou -200 ATK). Tant qu’il est en Défense, vos autres alliés gagnent +250 DEF.',
    wisdomLore:
      'Taillé dans le basalte des hauts-plateaux, son bouclier brise l’élan des assauts précipités.',
    motif: 'ndop',
    artworkUrl: ASSETS.colosseBamilekeCard,
  },
  {
    id: 'gue_soigneur_tiko',
    name: 'Guérisseur des Mangroves',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'VEGETATION',
    lineage: 'Sawa · Littoral',
    cost: 2,
    atk: 850,
    def: 950,
    effectSummary:
      'Gagne +300 ATK/+250 DEF aux côtés d’un allié Eau ou Végétation. S’il est sacrifié, vous restaurez +550 PV.',
    wisdomLore:
      'Sous les racines de la mangrove, même l’offrande la plus humble nourrit la vie à venir.',
    motif: 'mangrove',
  },
  {
    id: 'gue_champion_makossa',
    name: 'Foudroyeur de Douala',
    family: 'GUERRIER',
    slotRole: 'COMBATTANT',
    affinity: 'FOUDRE',
    lineage: 'Sawa · Littoral',
    cost: 5,
    requiresSacrificeCount: 1,
    sacrificeConsequence: {
      hpCost: 300,
      label: 'Appel de la Tempête : -300 PV',
    },
    atk: 1900,
    def: 1000,
    effectSummary:
      'Inflige 350 dégâts de percée contre une posture Défense. Rend +1 Souffle lorsqu’il détruit un ennemi en Attaque.',
    wisdomLore:
      'Sa lance fend la houle sombre du Wouri avant même que le tonnerre ne gronde.',
    motif: 'foudre',
    artworkUrl: ASSETS.championMakossaCard,
  },

  // ==========================================
  // 4. ESPRITS (13) — Soutiens (7) & Pièges (6)
  // ==========================================
  {
    id: 'esp_tamtam_appel',
    name: 'Esprit du Tam-Tam Parleur',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'FEU',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 2,
    effectSummary:
      'Soutien (1/tour) : votre combattant le plus fort gagne +400 ATK et +150 DEF.',
    wisdomLore:
      'Le rythme du tambour unit les cœurs dispersés en une seule volonté.',
    motif: 'tambour',
  },
  {
    id: 'esp_cola_paix',
    name: 'Esprit de la Noix de Cola',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'VEGETATION',
    lineage: 'Ancestral · Origines',
    cost: 1,
    effectSummary:
      'Soutien (1/tour) : restaure 300 PV et génère +1 Souffle ce tour.',
    wisdomLore:
      'Partager la noix de cola, c’est reconnaître que la survie est toujours un pacte.',
    motif: 'cola',
  },
  {
    id: 'esp_mvet_sagesse',
    name: 'Esprit du Chant Mvet',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'ETHER',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 3,
    effectSummary:
      'Soutien (1/tour, 1 Souffle) : piochez 1 carte et donnez +150 ATK à vos alliés.',
    wisdomLore:
      'Chaque vers chanté sous la lune éclaire une sortie hors du labyrinthe.',
    motif: 'mvet',
  },
  {
    id: 'esp_eclair_orisha',
    name: 'Étincelle d’Orage',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'FOUDRE',
    lineage: 'Savane · Grand Nord',
    cost: 2,
    effectSummary:
      'Soutien (1/tour) : réduit de 350 l’ATK du plus fort combattant ennemi et inflige 150 dégâts.',
    wisdomLore:
      'Une seule étincelle suffit à briser l’élan d’une armée trop confiante.',
    motif: 'foudre',
  },
  {
    id: 'esp_alize_transmut',
    name: 'Esprit des Alizés',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'AIR',
    lineage: 'Sawa · Littoral',
    cost: 2,
    effectSummary:
      'Soutien (1/tour) : donne +250 ATK et +250 DEF à votre ligne et change l’affinité du combattant de tête en Air.',
    wisdomLore:
      'Le vent ne lutte pas contre la montagne : il la contourne et l’érode patiemment.',
    motif: 'vent',
  },
  {
    id: 'esp_souffle_korup',
    name: 'Alizé de Korup',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'AIR',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 2,
    effectSummary:
      'Soutien (1/tour, 1 Souffle) : force le plus fort ennemi en Défense (-300 DEF) ; restaure +250 PV si vos PV sont inférieurs à l’adversaire.',
    wisdomLore:
      'La brise qui traverse la canopée ancienne désarme la fureur sans briser une seule branche.',
    motif: 'plume_vent',
  },
  {
    id: 'esp_forge_mandara',
    name: 'Esprit de la Forge Mandara',
    family: 'ESPRIT',
    slotRole: 'SOUTIEN',
    affinity: 'FEU',
    lineage: 'Savane · Grand Nord',
    cost: 2,
    effectSummary:
      'Passif : -150 PV sur vos sacrifices. Soutien (1/tour) : +300 ATK à votre allié le plus faible et +1 Souffle (si ≥ 2 Ancêtres) ou 150 dégâts.',
    wisdomLore:
      'Dans les soufflets des monts Mandara, la perte passée forge la lame de la revanche.',
    motif: 'enclume_feu',
  },
  {
    id: 'pie_ngondo',
    name: 'Sceau du Ngondo',
    family: 'ESPRIT',
    slotRole: 'PIEGE',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 2,
    trapTrigger: 'ON_ENEMY_ATTACK',
    effectSummary:
      'Piège (Attaque ennemie) : annule l’attaque, passe l’assaillant en Défense et retire 400 ATK.',
    wisdomLore:
      'Les eaux du Ngondo retournent la violence contre celui qui l’a déclenchée.',
    motif: 'sceau_eau',
  },
  {
    id: 'pie_miroir_bamendjou',
    name: 'Masque Miroir de Bamendjou',
    family: 'ESPRIT',
    slotRole: 'PIEGE',
    affinity: 'FOUDRE',
    lineage: 'Grassfields · Ouest',
    cost: 3,
    trapTrigger: 'ON_ENEMY_ATTACK',
    effectSummary:
      'Piège (Attaque ennemie) : détruit l’assaillant si son ATK ≥ 1300 et inflige 400 dégâts directs.',
    wisdomLore:
      'Le masque renvoie à l’agresseur le reflet exact de sa propre brutalité.',
    motif: 'miroir',
  },
  {
    id: 'pie_ronce_foret',
    name: 'Ronces de la Forêt Sacrée',
    family: 'ESPRIT',
    slotRole: 'PIEGE',
    affinity: 'VEGETATION',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 1,
    trapTrigger: 'ON_ENEMY_SUMMON',
    effectSummary:
      'Piège (Invocation ennemie) : retire 400 ATK au nouvel arrivant et inflige 300 dégâts à l’adversaire.',
    wisdomLore:
      'Chaque racine de la forêt se souvient du pas imprudent de l’intrus.',
    motif: 'ronce',
  },
  {
    id: 'pie_exil_ancestral',
    name: 'Souffle d’Exil',
    family: 'ESPRIT',
    slotRole: 'PIEGE',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 3,
    trapTrigger: 'ON_ENEMY_EVENT_OR_SUPPORT',
    effectSummary:
      'Piège (Événement ou Soutien ennemi) : exile 1 carte du Monde des Ancêtres ennemi et inflige 450 dégâts.',
    wisdomLore:
      'Certains actes rompent si gravement l’harmonie qu’ils ferment la porte même du souvenir.',
    motif: 'balance',
  },
  {
    id: 'pie_sable_benoue',
    name: 'Sables Mouvants du Bénoué',
    family: 'ESPRIT',
    slotRole: 'PIEGE',
    affinity: 'TERRE',
    lineage: 'Savane · Grand Nord',
    cost: 2,
    trapTrigger: 'ON_ENEMY_ATTACK',
    effectSummary:
      'Piège (Attaque ennemie) : bloque l’attaque, passe l’assaillant en Défense (-300 ATK) et retire 1 Souffle à l’adversaire.',
    wisdomLore:
      'Celui qui charge sans sonder la berge s’enlise sous le poids de son propre élan.',
    motif: 'sable_piege',
  },
  {
    id: 'pie_serment_ancetres',
    name: 'Veille des Ancêtres',
    family: 'ESPRIT',
    slotRole: 'PIEGE',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 2,
    trapTrigger: 'ON_ENEMY_SUMMON',
    effectSummary:
      'Piège (Invocation ennemie) : +250 DEF à votre ligne, +1 Souffle et rappelle la dernière carte de vos Ancêtres (+350 PV si vide).',
    wisdomLore:
      'Lorsque l’ombre s’avance, les anciens se lèvent d’eux-mêmes pour veiller sur les vivants.',
    motif: 'veille_ancetres',
  },

  // ==========================================
  // 5. ARTEFACTS (5) — Bonus Temporaires
  // ==========================================
  {
    id: 'art_tambour_royal',
    name: 'Tambour Royal Bamileke',
    family: 'ARTEFACT',
    slotRole: 'ARTEFACT',
    affinity: 'TERRE',
    lineage: 'Grassfields · Ouest',
    cost: 2,
    durationTurns: 3,
    effectSummary:
      'Artefact (3 tours) : tous vos combattants gagnent +300 ATK et +300 DEF.',
    wisdomLore:
      'Tant que résonne le tambour royal, la garde ne rompt jamais sa cohésion.',
    motif: 'tambour',
  },
  {
    id: 'art_lance_benoue',
    name: 'Lance Forgée de la Bénoué',
    family: 'ARTEFACT',
    slotRole: 'ARTEFACT',
    affinity: 'FEU',
    lineage: 'Savane · Grand Nord',
    cost: 2,
    durationTurns: 2,
    effectSummary:
      'Artefact (2 tours) : +450 ATK à vos combattants en Attaque et perce-défense.',
    wisdomLore:
      'Sa pointe rougie au feu perce les boucliers les plus fiers.',
    motif: 'lance',
  },
  {
    id: 'art_calebasse_eau',
    name: 'Calebasse des Miengu',
    family: 'ARTEFACT',
    slotRole: 'ARTEFACT',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 2,
    durationTurns: 3,
    effectSummary:
      'Artefact (3 tours) : restaure 350 PV et +1 Souffle au début de chaque tour allié.',
    wisdomLore:
      'L’eau puisée avec respect dans l’estuaire ne tarit jamais pour le juste.',
    motif: 'vague',
  },
  {
    id: 'art_masque_ether',
    name: 'Masque Astral d’Origine',
    family: 'ARTEFACT',
    slotRole: 'ARTEFACT',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 3,
    durationTurns: 3,
    effectSummary:
      'Artefact (3 tours) : +300 ATK/DEF à vos Divinités & Ancêtres et coûts de sacrifice réduits de moitié.',
    wisdomLore:
      'Devant le Masque Astral, la frontière entre les vivants et les anciens s’éclaircit.',
    motif: 'masque',
  },
  {
    id: 'art_amulette_bamoun',
    name: 'Amulette du Double Serpent',
    family: 'ARTEFACT',
    slotRole: 'ARTEFACT',
    affinity: 'FOUDRE',
    lineage: 'Grassfields · Ouest',
    cost: 3,
    durationTurns: 3,
    effectSummary:
      'Artefact (3 tours) : +250 ATK/DEF à votre ligne. Chaque allié détruit ou sacrifié vous rend +1 Souffle et inflige 250 dégâts.',
    wisdomLore:
      'Le double serpent veille sur l’aller et le retour : nulle chute ne reste sans réponse.',
    motif: 'python',
    artworkUrl: ASSETS.amuletteBamounCard,
  },

  // ==========================================
  // 6. ÉVÉNEMENTS (6) — Un seul actif sur le terrain
  // ==========================================
  {
    id: 'evt_crue_wouri',
    name: 'Grande Crue du Wouri',
    family: 'EVENEMENT',
    slotRole: 'EVENEMENT',
    affinity: 'EAU',
    lineage: 'Sawa · Littoral',
    cost: 2,
    effectSummary:
      'Événement (Terrain) : +400 ATK/DEF aux cartes Eau & Végétation ; -300 ATK aux cartes Feu.',
    wisdomLore:
      'Lorsque le fleuve déborde, il oblige toute armée à respecter le rythme de l’eau.',
    motif: 'vague',
  },
  {
    id: 'evt_eruption_fako',
    name: 'Éruption du Mont Fako',
    family: 'EVENEMENT',
    slotRole: 'EVENEMENT',
    affinity: 'FEU',
    lineage: 'Sawa · Littoral',
    cost: 3,
    effectSummary:
      'Événement (Terrain) : +450 ATK aux cartes Feu & Foudre ; inflige 250 dégâts à chaque joueur par tour.',
    wisdomLore:
      'Le Char des Dieux embrase l’horizon et punit quiconque s’attarde sans bouger.',
    motif: 'volcan',
  },
  {
    id: 'evt_harmattan_nord',
    name: 'Souffle de l’Harmattan',
    family: 'EVENEMENT',
    slotRole: 'EVENEMENT',
    affinity: 'AIR',
    lineage: 'Savane · Grand Nord',
    cost: 2,
    effectSummary:
      'Événement (Terrain) : +350 ATK aux cartes Air & Terre ; réduit de 300 l’ATK des cartes Eau.',
    wisdomLore:
      'Le vent sec du Sahel balaie les brumes et révèle la véritable endurance des lignées.',
    motif: 'brume',
  },
  {
    id: 'evt_foret_sacree',
    name: 'Éveil de la Forêt Sacrée',
    family: 'EVENEMENT',
    slotRole: 'EVENEMENT',
    affinity: 'VEGETATION',
    lineage: 'Forêt · Fang-Beti-Bassa',
    cost: 3,
    effectSummary:
      'Événement (Terrain) : +350 DEF à tous les combattants Végétation/Terre et +250 PV par tour au contrôleur.',
    wisdomLore:
      'La forêt vivante protège ceux qui honorent la mesure et la patience.',
    motif: 'baobab',
  },
  {
    id: 'evt_convergence_originelle',
    name: 'Convergence des Origines',
    family: 'EVENEMENT',
    slotRole: 'EVENEMENT',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 4,
    effectSummary:
      'Victoire Spéciale (Contrable) : maintenez cet Événement + 1 Divinité + 3 affinités distinctes pendant 2 tours pour gagner immédiatement.',
    wisdomLore:
      'Quand les éléments, les ancêtres et les actes s’accordent enfin, nul combat n’est plus nécessaire : le destin est accompli.',
    motif: 'etoile',
  },
  {
    id: 'evt_nuit_ancetres',
    name: 'Nuit des Masques Ancestraux',
    family: 'EVENEMENT',
    slotRole: 'EVENEMENT',
    affinity: 'ETHER',
    lineage: 'Ancestral · Origines',
    cost: 3,
    effectSummary:
      'Événement (Terrain) : +350 ATK/DEF aux Ancêtres & Divinités ; au début du tour, si ≥ 2 cartes aux Ancêtres : +1 Souffle et +200 PV.',
    wisdomLore:
      'Sous l’éclipse sacrée, les vivants et les anciens marchent côte à côte sur la table du destin.',
    motif: 'masque',
    artworkUrl: ASSETS.nuitAncetresCard,
  },
];

export const CARD_MAP: Record<string, CardDefinition> = Object.fromEntries(
  CARDS_V1.map((card) => [card.id, card])
);

// Deck de 30 cartes équilibré par défaut
export const DEFAULT_PLAYER_DECK_IDS: string[] = [
  'gue_eclaireur_wouri',
  'gue_eclaireur_wouri',
  'gue_porteur_mvet',
  'gue_sentinelle_vent',
  'gue_initie_kungang',
  'gue_initie_kungang',
  'gue_pisteur_bassa',
  'gue_cavalier_adamawa',
  'gue_sentinelle_ndop',
  'gue_danseur_so',
  'gue_ombre_ebene',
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
  'div_mami_wata',
  'div_nyambe',
  'esp_cola_paix',
  'esp_tamtam_appel',
  'pie_ronce_foret',
  'pie_ngondo',
  'art_tambour_royal',
  'evt_crue_wouri',
  'evt_convergence_originelle',
];

export interface DeckPreset {
  id: string;
  name: string;
  subtitle: string;
  deckIds: string[];
}

export const DECK_PRESETS: DeckPreset[] = [
  {
    id: 'equilibre',
    name: 'Voie du Seuil',
    subtitle: '30 cartes · Équilibré · Évolutions & Nyambe',
    deckIds: DEFAULT_PLAYER_DECK_IDS,
  },
  {
    id: 'fureur',
    name: 'Orage & Volcan',
    subtitle: '30 cartes · Feu, Foudre & Assaut rapide',
    deckIds: [
      'gue_sentinelle_vent',
      'gue_sentinelle_vent',
      'gue_cavalier_adamawa',
      'gue_cavalier_adamawa',
      'gue_danseur_so',
      'gue_danseur_so',
      'gue_pyromancien_bamoun',
      'gue_pyromancien_bamoun',
      'gue_faucon_mandara',
      'gue_lion_benoue',
      'gue_ngang_leopard',
      'gue_ombre_ebene',
      'gue_initie_kungang',
      'anc_forgeron_tikar',
      'anc_forgeron_tikar',
      'anc_griot_faro',
      'anc_fon_bafut',
      'div_fako_char',
      'div_ngol_foudre',
      'esp_tamtam_appel',
      'esp_eclair_orisha',
      'esp_alize_transmut',
      'pie_miroir_bamendjou',
      'pie_ronce_foret',
      'pie_exil_ancestral',
      'art_lance_benoue',
      'art_tambour_royal',
      'evt_eruption_fako',
      'evt_harmattan_nord',
      'anc_serment_actes',
    ],
  },
  {
    id: 'convergence',
    name: 'Convergence Sacrée',
    subtitle: '30 cartes · Ancêtres, Eau/Terre & Victoire Spéciale',
    deckIds: [
      'gue_eclaireur_wouri',
      'gue_eclaireur_wouri',
      'gue_porteur_mvet',
      'gue_porteur_mvet',
      'gue_sentinelle_ndop',
      'gue_sentinelle_ndop',
      'gue_pisteur_bassa',
      'gue_initie_kungang',
      'gue_amiral_sawa',
      'gue_gardien_nyong',
      'anc_mbombog',
      'anc_fon_bafut',
      'anc_griot_faro',
      'anc_pretresse_ngondo',
      'anc_racine_baobab',
      'anc_serment_actes',
      'div_ngog_terre',
      'div_mami_wata',
      'div_nyambe',
      'esp_cola_paix',
      'esp_mvet_sagesse',
      'pie_ngondo',
      'pie_ronce_foret',
      'pie_exil_ancestral',
      'art_calebasse_eau',
      'art_masque_ether',
      'evt_foret_sacree',
      'evt_crue_wouri',
      'evt_convergence_originelle',
      'evt_convergence_originelle',
    ],
  },
  {
    id: 'strateges',
    name: 'Stratèges & Ancêtres',
    subtitle: '30 cartes · Nouvelles tactiques, postures & Monde des Ancêtres',
    deckIds: [
      'gue_soigneur_tiko',
      'gue_soigneur_tiko',
      'gue_eclaireur_wouri',
      'gue_porteur_mvet',
      'gue_colosse_bamileke',
      'gue_colosse_bamileke',
      'gue_sentinelle_ndop',
      'gue_initie_kungang',
      'gue_cavalier_adamawa',
      'gue_faucon_mandara',
      'gue_champion_makossa',
      'gue_champion_makossa',
      'anc_tisseur_kuba',
      'anc_tisseur_kuba',
      'anc_forgeron_tikar',
      'anc_mbombog',
      'anc_griot_faro',
      'div_nyambe',
      'div_ngol_foudre',
      'esp_souffle_korup',
      'esp_forge_mandara',
      'esp_cola_paix',
      'pie_sable_benoue',
      'pie_serment_ancetres',
      'pie_ngondo',
      'art_amulette_bamoun',
      'art_tambour_royal',
      'evt_nuit_ancetres',
      'evt_nuit_ancetres',
      'evt_crue_wouri',
    ],
  },
];

export const FREE_DUEL_AI_DECK_IDS: string[] = [
  'gue_eclaireur_wouri',
  'gue_soigneur_tiko',
  'gue_porteur_mvet',
  'gue_sentinelle_vent',
  'gue_initie_kungang',
  'gue_colosse_bamileke',
  'gue_cavalier_adamawa',
  'gue_sentinelle_ndop',
  'gue_danseur_so',
  'gue_ombre_ebene',
  'gue_lancier_logone',
  'gue_pyromancien_bamoun',
  'gue_amiral_sawa',
  'gue_champion_makossa',
  'gue_faucon_mandara',
  'gue_ngang_leopard',
  'anc_tisseur_kuba',
  'anc_mbombog',
  'anc_fon_bafut',
  'anc_forgeron_tikar',
  'anc_pretresse_ngondo',
  'div_fako_char',
  'div_ngol_foudre',
  'esp_souffle_korup',
  'esp_forge_mandara',
  'pie_sable_benoue',
  'pie_serment_ancetres',
  'pie_miroir_bamendjou',
  'art_amulette_bamoun',
  'evt_nuit_ancetres',
];

/**
 * Soutiens dont l'effet actif se déclenche manuellement (1 fois par tour, 1 Souffle).
 * Source unique de vérité partagée par le moteur (activateSupport) et l'UI (DuelArena).
 */
export const ACTIVATABLE_SUPPORT_IDS: string[] = ['esp_mvet_sagesse', 'esp_souffle_korup'];
