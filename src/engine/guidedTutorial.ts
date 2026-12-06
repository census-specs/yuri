import { DuelState, DuelistState } from '../types/yori';

export const TUTORIAL_PLAYER_OPENING_IDS: string[] = [
  'esp_cola_paix',
  'gue_eclaireur_wouri',
  'pie_ronce_foret',
  'gue_porteur_mvet',
  'gue_initie_kungang',
];

export const TUTORIAL_PLAYER_DRAW_IDS: string[] = [
  'evt_crue_wouri',
  'div_nyambe',
  'anc_forgeron_tikar',
];

export const TUTORIAL_AI_OPENING_IDS: string[] = [
  'gue_sentinelle_ndop',
  'gue_pyromancien_bamoun',
  'gue_faucon_mandara',
  'gue_sentinelle_vent',
  'esp_tamtam_appel',
];

export const TUTORIAL_AI_DRAW_IDS: string[] = [
  'anc_mbombog',
  'gue_lancier_logone',
];

export type GuidedTarget =
  | {
      kind: 'HAND_CARD';
      cardId: string;
      requiredAction: 'PLAY_SUPPORT' | 'SUMMON_ATTACK' | 'SUMMON_DEFENSE' | 'SET_TRAP' | 'PLAY_EVENT';
    }
  | {
      kind: 'BOARD_SUPPORT';
      slotIndex: number;
    }
  | {
      kind: 'EVOLVE_FIGHTER';
      slotIndex: number;
    }
  | {
      kind: 'SACRIFICE_SUMMON';
      cardId: string;
      sacrificeSlots: number[];
    }
  | {
      kind: 'ADVANCE_PHASE';
    }
  | {
      kind: 'ATTACK_DIRECT';
      attackerSlot: number;
    }
  | {
      kind: 'ATTACK_FIGHTER';
      attackerSlot: number;
      targetSlot: number;
    };

export interface GuidedBriefing {
  lessonLabel: string;
  title: string;
  actionPrompt: string;
  impactExplanation: string;
  featuredCardId?: string;
}

export interface GuidedTutorialDirective {
  id: string;
  shortPrompt: string;
  impactCue: string;
  briefing?: GuidedBriefing;
  target: GuidedTarget;
}

function findHandIndex(duelist: DuelistState, cardId: string): number {
  return duelist.hand.findIndex((c) => c.cardId === cardId);
}

function findFighterSlot(duelist: DuelistState, cardId: string): number {
  return duelist.fighters.findIndex((f) => f !== null && f.cardId === cardId);
}

function findSupportSlot(duelist: DuelistState, cardId: string): number {
  return duelist.supports.findIndex((s) => s !== null && s.cardId === cardId);
}

function canSlotAttack(duelist: DuelistState, slotIndex: number): boolean {
  if (slotIndex < 0) return false;
  const f = duelist.fighters[slotIndex];
  return Boolean(f && f.posture === 'ATTAQUE' && !f.hasAttackedThisTurn);
}

export function getGuidedTutorialDirective(state: DuelState): GuidedTutorialDirective | null {
  if (!state.tutorialEnabled || state.winner || state.activeSide !== 'player') {
    return null;
  }

  const p = state.player;
  const ai = state.ai;
  const colaSlot = findSupportSlot(p, 'esp_cola_paix');
  const cola = colaSlot >= 0 ? p.supports[colaSlot] : null;

  // ==========================================
  // TOUR 1 : Soutien, Combattant, Piège, Frappe directe
  // ==========================================
  if (state.turn === 1) {
    if (state.phase === 'ACTION') {
      if (!cola && findHandIndex(p, 'esp_cola_paix') >= 0) {
        return {
          id: 't1_play_cola',
          shortPrompt: 'Touchez « Esprit de la Noix de Cola » en main et posez-le en Soutien.',
          impactCue: 'Coûte 1 Souffle · Offre +300 PV et +1 Souffle à chaque tour.',
          briefing: {
            lessonLabel: 'Leçon 1 sur 10 · Souffle & Soutien',
            title: 'Générer et Accumuler le Souffle',
            featuredCardId: 'esp_cola_paix',
            actionPrompt:
              'Touchez « Esprit de la Noix de Cola » dans votre main (en bas) puis choisissez « Poser en Soutien ».',
            impactExplanation:
              'Votre Souffle (actuellement à 3) augmente de +2 par tour et s’accumule si vous l’économisez. Ce Soutien reste en jeu et produira +1 Souffle et +300 PV à chaque cycle !',
          },
          target: { kind: 'HAND_CARD', cardId: 'esp_cola_paix', requiredAction: 'PLAY_SUPPORT' },
        };
      }

      if (cola && !cola.activatedThisTurn) {
        return {
          id: 't1_activate_cola',
          shortPrompt: 'Touchez votre Soutien « Noix de Cola » sur le plateau pour l’activer.',
          impactCue: 'Récupère aussitôt +1 Souffle et +300 PV (utilisable 1 fois par tour).',
          target: { kind: 'BOARD_SUPPORT', slotIndex: colaSlot },
        };
      }

      if (findHandIndex(p, 'gue_eclaireur_wouri') >= 0) {
        return {
          id: 't1_play_eclaireur',
          shortPrompt: 'Invoquez « Éclaireur du Wouri » en posture Attaque.',
          impactCue: 'Entre avec 1 000 ATK grâce à votre Soutien actif.',
          briefing: {
            lessonLabel: 'Leçon 2 sur 10 · Combattants & Postures',
            title: 'Choisir la Posture d’Attaque',
            featuredCardId: 'gue_eclaireur_wouri',
            actionPrompt:
              'Touchez « Éclaireur du Wouri » en main puis choisissez « Attaque (1) ».',
            impactExplanation:
              'En Attaque, il compare son ATK (750 + 250 grâce à votre Soutien = 1 000) pour attaquer l’ennemi. En Défense, il protège vos PV avec sa DEF mais ne peut pas attaquer.',
          },
          target: {
            kind: 'HAND_CARD',
            cardId: 'gue_eclaireur_wouri',
            requiredAction: 'SUMMON_ATTACK',
          },
        };
      }

      if (findHandIndex(p, 'pie_ronce_foret') >= 0) {
        return {
          id: 't1_play_ronces',
          shortPrompt: 'Posez « Ronces de la Forêt Sacrée » face cachée en Piège.',
          impactCue: 'Se déclenchera automatiquement quand Maître Njoh invoquera au prochain tour.',
          briefing: {
            lessonLabel: 'Leçon 3 sur 10 · Pièges Cachés',
            title: 'Tendre une Embuscade Invisible',
            featuredCardId: 'pie_ronce_foret',
            actionPrompt:
              'Touchez « Ronces de la Forêt Sacrée » en main puis sélectionnez « Poser Piège caché ».',
            impactExplanation:
              'Votre Piège reste secret et se déclenche seul pendant le tour adverse dès le cycle suivant : il retirera 400 ATK au prochain combattant ennemi et infligera 300 dégâts ! Il vous restera 1 Souffle économisé.',
          },
          target: { kind: 'HAND_CARD', cardId: 'pie_ronce_foret', requiredAction: 'SET_TRAP' },
        };
      }

      return {
        id: 't1_enter_combat',
        shortPrompt: 'Appuyez sur « Combat » pour passer à la phase d’affrontement.',
        impactCue: 'La ligne de Maître Njoh est vide : vous allez frapper directement ses PV !',
        briefing: {
          lessonLabel: 'Leçon 4 sur 10 · Phase de Combat',
          title: 'Frapper Directement l’Adversaire',
          featuredCardId: 'gue_eclaireur_wouri',
          actionPrompt:
            'Appuyez sur le bouton « Combat » au centre, puis sélectionnez l’Éclaireur et touchez la barre haute de Maître Njoh.',
          impactExplanation:
            'Tant que l’adversaire possède des combattants sur le plateau, vous devez les affronter. Ici sa ligne est vide : votre Éclaireur infligera directement -1 000 PV (8 000 → 7 000 PV) !',
        },
        target: { kind: 'ADVANCE_PHASE' },
      };
    }

    if (state.phase === 'COMBAT') {
      const eclSlot = findFighterSlot(p, 'gue_eclaireur_wouri');
      if (canSlotAttack(p, eclSlot)) {
        return {
          id: 't1_direct_attack',
          shortPrompt: 'Touchez votre Éclaireur du Wouri, puis la barre haute de Maître Njoh !',
          impactCue: 'Inflige -1 000 PV directs à Maître Njoh.',
          target: { kind: 'ATTACK_DIRECT', attackerSlot: eclSlot },
        };
      }
      return {
        id: 't1_end_turn',
        shortPrompt: 'Appuyez sur « Fin Tour » pour observer la réponse de Maître Njoh.',
        impactCue: 'Vous conservez 1 Souffle pour le tour suivant.',
        target: { kind: 'ADVANCE_PHASE' },
      };
    }
  }

  // ==========================================
  // TOUR 2 : Événement de terrain, Évolution volontaire, Garde brisée
  // ==========================================
  if (state.turn === 2) {
    if (state.phase === 'ACTION') {
      if (cola && !cola.activatedThisTurn) {
        return {
          id: 't2_activate_cola',
          shortPrompt: 'Activez votre Soutien « Noix de Cola » pour passer à 4 Souffle.',
          impactCue: 'Votre Souffle économisé (1) + tour (+2) + Cola (+1) = 4 Souffle.',
          target: { kind: 'BOARD_SUPPORT', slotIndex: colaSlot },
        };
      }

      if (findHandIndex(p, 'evt_crue_wouri') >= 0) {
        return {
          id: 't2_play_crue',
          shortPrompt: 'Activez l’Événement « Grande Crue du Wouri » depuis votre main.',
          impactCue: '+400 ATK/DEF aux cartes Eau & Végétation · Débloque l’Évolution !',
          briefing: {
            lessonLabel: 'Leçon 5 sur 10 · Événements de Terrain',
            title: 'Transformer les Règles du Terrain',
            featuredCardId: 'evt_crue_wouri',
            actionPrompt:
              'Touchez « Grande Crue du Wouri » en main puis appuyez sur « Activer l’Événement (2 Souffle) ».',
            impactExplanation:
              'Un seul Événement peut régner sur l’arène à la fois. La Crue renforce les combattants Eau et Végétation (+400 ATK/DEF), affaiblit le Feu (-300 ATK) et remplit la condition d’évolution de votre Éclaireur !',
          },
          target: { kind: 'HAND_CARD', cardId: 'evt_crue_wouri', requiredAction: 'PLAY_EVENT' },
        };
      }

      const eclSlot = findFighterSlot(p, 'gue_eclaireur_wouri');
      if (eclSlot >= 0) {
        return {
          id: 't2_evolve_eclaireur',
          shortPrompt: 'Touchez « Éclaireur du Wouri » sur le terrain et lancez son Évolution.',
          impactCue: 'Devient Amiral des Marées Sawa (2 250 ATK), restaure +400 PV et affaiblit l’ennemi !',
          briefing: {
            lessonLabel: 'Leçon 6 sur 10 · Évolution Volontaire',
            title: 'Éveiller l’Amiral des Marées Sawa',
            featuredCardId: 'gue_amiral_sawa',
            actionPrompt:
              'Touchez votre « Éclaireur du Wouri » sur le plateau puis appuyez sur « Évoluer → Amiral des Marées Sawa (2 Souffle) ».',
            impactExplanation:
              'Porté par la Crue du Wouri, votre Éclaireur évolue volontairement sans sacrifice ! Il monte à 2 250 ATK (avec la Crue), vous soigne de +400 PV et retire 350 ATK à la Sentinelle ennemie.',
          },
          target: { kind: 'EVOLVE_FIGHTER', slotIndex: eclSlot },
        };
      }

      return {
        id: 't2_enter_combat',
        shortPrompt: 'Passez en phase « Combat » pour briser la garde de Maître Njoh.',
        impactCue: 'Votre Amiral (2 250 ATK) dépasse largement les 1 750 DEF adverses.',
        target: { kind: 'ADVANCE_PHASE' },
      };
    }

    if (state.phase === 'COMBAT') {
      const amiralSlot = findFighterSlot(p, 'gue_amiral_sawa');
      const ndopSlot = findFighterSlot(ai, 'gue_sentinelle_ndop');
      if (canSlotAttack(p, amiralSlot) && ndopSlot >= 0) {
        return {
          id: 't2_attack_ndop',
          shortPrompt: 'Sélectionnez l’Amiral des Marées Sawa puis ciblez la Sentinelle Ndop.',
          impactCue: '2 250 ATK > 1 750 DEF : détruit la Sentinelle sans perdre de PV.',
          briefing: {
            lessonLabel: 'Leçon 7 sur 10 · Combat contre Défense',
            title: 'Briser une Posture de Défense',
            featuredCardId: 'gue_sentinelle_ndop',
            actionPrompt:
              'Touchez « Amiral des Marées Sawa » puis touchez « Sentinelle Ndop » en face.',
            impactExplanation:
              'En posture Défense, on compare votre ATK (2 250) à sa DEF (1 400 + 350 = 1 750). Comme votre ATK est supérieure, le défenseur est détruit et rejoint le Monde des Ancêtres — mais sans infliger de dégâts directs aux PV.',
          },
          target: { kind: 'ATTACK_FIGHTER', attackerSlot: amiralSlot, targetSlot: ndopSlot },
        };
      }

      return {
        id: 't2_end_turn',
        shortPrompt: 'Appuyez sur « Fin Tour » · Surveillez votre Piège caché au tour adverse !',
        impactCue: 'Votre Piège « Ronces de la Forêt Sacrée » est prêt à se déclencher.',
        target: { kind: 'ADVANCE_PHASE' },
      };
    }
  }

  // ==========================================
  // TOUR 3 : Préparer le double sacrifice + Avantage d'Affinité Eau > Feu
  // ==========================================
  if (state.turn === 3) {
    if (state.phase === 'ACTION') {
      if (cola && !cola.activatedThisTurn) {
        return {
          id: 't3_activate_cola',
          shortPrompt: 'Activez « Noix de Cola » pour obtenir 3 Souffle et +300 PV.',
          impactCue: 'Vous avez pioché la Divinité Nyambe ! Préparons 2 alliés pour son rite.',
          target: { kind: 'BOARD_SUPPORT', slotIndex: colaSlot },
        };
      }

      if (findHandIndex(p, 'gue_porteur_mvet') >= 0) {
        return {
          id: 't3_play_mvet',
          shortPrompt: 'Invoquez « Porteur de Mvet » en posture Défense (1 Souffle).',
          impactCue: 'Prépare le double sacrifice de Nyambe et vous rendra +1 Souffle en tombant.',
          briefing: {
            lessonLabel: 'Leçon 8 sur 10 · Préparer un Sacrifice',
            title: 'Préparer l’Éveil de Nyambe',
            featuredCardId: 'div_nyambe',
            actionPrompt:
              'Posez d’abord « Porteur de Mvet » en « Défense (1) », puis invoquez « Initié Ku’ngang » en « Attaque (2) ».',
            impactExplanation:
              'Nyambe coûte 8 Souffle — ou seulement 2 Souffle avec 2 sacrifices ! En posant deux alliés abordables ce tour-ci, vous préparez le rituel du tour 4, et Porteur de Mvet vous rendra +1 Souffle en rejoignant les Ancêtres.',
          },
          target: {
            kind: 'HAND_CARD',
            cardId: 'gue_porteur_mvet',
            requiredAction: 'SUMMON_DEFENSE',
          },
        };
      }

      if (findHandIndex(p, 'gue_initie_kungang') >= 0) {
        return {
          id: 't3_play_kungang',
          shortPrompt: 'Invoquez maintenant « Initié Ku’ngang » en posture Attaque (2 Souffle).',
          impactCue: 'Gagne +150 ATK grâce aux Ronces déjà dans le Monde des Ancêtres (1 200 ATK).',
          target: {
            kind: 'HAND_CARD',
            cardId: 'gue_initie_kungang',
            requiredAction: 'SUMMON_ATTACK',
          },
        };
      }

      return {
        id: 't3_enter_combat',
        shortPrompt: 'Passez en phase « Combat » pour exploiter l’avantage d’affinité.',
        impactCue: 'Votre Amiral (Eau) bénéficie d’un bonus décisif contre le Feu adverse.',
        target: { kind: 'ADVANCE_PHASE' },
      };
    }

    if (state.phase === 'COMBAT') {
      const amiralSlot = findFighterSlot(p, 'gue_amiral_sawa');
      const kungangSlot = findFighterSlot(p, 'gue_initie_kungang');
      const braiseSlot = findFighterSlot(ai, 'gue_pyromancien_bamoun');

      if (canSlotAttack(p, amiralSlot) && braiseSlot >= 0) {
        return {
          id: 't3_attack_braise',
          shortPrompt: 'Attaquez « Braise de Foumban » avec « Amiral des Marées Sawa ».',
          impactCue: 'Eau > Feu (+25 % puissance) = 2 813 ATK contre 750 ATK → -2 063 PV !',
          briefing: {
            lessonLabel: 'Leçon 9 sur 10 · Affinités & Attaque vs Attaque',
            title: 'L’Eau Domine le Feu (+25 %)',
            featuredCardId: 'gue_pyromancien_bamoun',
            actionPrompt:
              'Touchez « Amiral des Marées Sawa » puis ciblez « Braise de Foumban ».',
            impactExplanation:
              'Votre Piège a déjà réduit cette carte à 750 ATK (avec la Crue). En plus, l’affinité Eau domine le Feu (+25 % au choc → 2 813 ATK) ! En Attaque vs Attaque, le surplus (2 813 − 750 = 2 063) frappe directement les PV adverses !',
          },
          target: { kind: 'ATTACK_FIGHTER', attackerSlot: amiralSlot, targetSlot: braiseSlot },
        };
      }

      if (canSlotAttack(p, kungangSlot) && ai.fighters.every((f) => f === null)) {
        return {
          id: 't3_direct_kungang',
          shortPrompt: 'La voie est libre ! Frappez Maître Njoh directement avec « Initié Ku’ngang ».',
          impactCue: 'Inflige -1 200 PV directs (4 637 → 3 437 PV).',
          target: { kind: 'ATTACK_DIRECT', attackerSlot: kungangSlot },
        };
      }

      return {
        id: 't3_end_turn',
        shortPrompt: 'Appuyez sur « Fin Tour » pour entamer le dernier tour décisif.',
        impactCue: 'Maître Njoh n’a plus que 3 437 PV !',
        target: { kind: 'ADVANCE_PHASE' },
      };
    }
  }

  // ==========================================
  // TOUR 4 : Sacrifice Conscient, Nyambe & Coup de Grâce
  // ==========================================
  if (state.turn === 4) {
    if (state.phase === 'ACTION') {
      if (cola && !cola.activatedThisTurn) {
        return {
          id: 't4_activate_cola',
          shortPrompt: 'Activez « Noix de Cola » une dernière fois pour monter à 3 Souffle.',
          impactCue: 'Assez de Souffle pour éveiller Nyambe par double sacrifice !',
          target: { kind: 'BOARD_SUPPORT', slotIndex: colaSlot },
        };
      }

      if (findHandIndex(p, 'div_nyambe') >= 0) {
        const mvetSlot = findFighterSlot(p, 'gue_porteur_mvet');
        const kungangSlot = findFighterSlot(p, 'gue_initie_kungang');
        const sacSlots = [mvetSlot, kungangSlot].filter((s) => s >= 0);

        return {
          id: 't4_summon_nyambe',
          shortPrompt:
            'Touchez « Nyambe, Souffle Originel », choisissez le Sacrifice puis sélectionnez Porteur de Mvet et Initié Ku’ngang.',
          impactCue: '-400 PV de tribut, +1 Souffle adverse, mais détruit le Faucon et soigne +600 PV !',
          briefing: {
            lessonLabel: 'Leçon 10 sur 10 · Sacrifice & Monde des Ancêtres',
            title: 'Éveiller la Divinité Suprême',
            featuredCardId: 'div_nyambe',
            actionPrompt:
              'Touchez « Nyambe, Souffle Originel » en main, appuyez sur « Sacrifier 2 allié(s) · 2 Souffle », puis touchez « Porteur de Mvet » et « Initié Ku’ngang ».',
            impactExplanation:
              'Chaque sacrifice réduit le coût de 3 Souffle (8 → 2) mais entraîne une conséquence réelle (-400 PV et +1 Souffle adverse). Vos deux alliés rejoignent le Monde des Ancêtres (Porteur de Mvet vous rend +1 Souffle), Nyambe vous soigne de +600 PV et détruit aussitôt le Faucon ennemi !',
          },
          target: {
            kind: 'SACRIFICE_SUMMON',
            cardId: 'div_nyambe',
            sacrificeSlots: sacSlots,
          },
        };
      }

        return {
        id: 't4_enter_combat',
        shortPrompt: 'Appuyez sur « Combat » pour porter l’assaut final !',
        impactCue: 'Amiral (2 250) + Nyambe (2 800) = 5 050 dégâts contre 3 437 PV !',
        target: { kind: 'ADVANCE_PHASE' },
      };
    }

    if (state.phase === 'COMBAT') {
      const amiralSlot = findFighterSlot(p, 'gue_amiral_sawa');
      const nyambeSlot = findFighterSlot(p, 'div_nyambe');

      if (canSlotAttack(p, amiralSlot)) {
        return {
          id: 't4_final_amiral',
          shortPrompt: 'Touchez « Amiral des Marées Sawa » puis la barre haute de Maître Njoh (-2 250 PV) !',
          impactCue: 'Réduit Maître Njoh à 1 400 PV avant le coup de grâce de Nyambe.',
          target: { kind: 'ATTACK_DIRECT', attackerSlot: amiralSlot },
        };
      }

      if (canSlotAttack(p, nyambeSlot)) {
        return {
          id: 't4_final_nyambe',
          shortPrompt: 'Frappez directement avec « Nyambe, Souffle Originel » pour remporter le duel !',
          impactCue: 'Inflige -2 800 PV directs · Victoire totale sur la table !',
          target: { kind: 'ATTACK_DIRECT', attackerSlot: nyambeSlot },
        };
      }
    }
  }

  return null;
}
