import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AFFINITY_META, FAMILY_LABELS } from '../data/affinities';
import { CARDS_V1, CARD_MAP, DEFAULT_PLAYER_DECK_IDS } from '../data/cards';
import { CardFamily } from '../types/yori';
import { CardArt } from './CardArt';
import { CardView } from './CardView';

interface GrimoireViewProps {
  deckIds: string[];
  onSaveDeck: (nextDeckIds: string[]) => void;
  onBack: () => void;
}

const PAGE_SIZE = 9;

const FAMILY_TABS: { id: 'ALL' | CardFamily; label: string }[] = [
  { id: 'ALL', label: 'Tout' },
  { id: 'DIVINITE', label: 'Divinités' },
  { id: 'ANCETRE', label: 'Ancêtres' },
  { id: 'GUERRIER', label: 'Guerriers' },
  { id: 'ESPRIT', label: 'Esprits' },
  { id: 'ARTEFACT', label: 'Artefacts' },
  { id: 'EVENEMENT', label: 'Événements' },
];

export const GrimoireView: React.FC<GrimoireViewProps> = ({
  deckIds,
  onSaveDeck,
  onBack,
}) => {
  const [familyFilter, setFamilyFilter] = useState<'ALL' | CardFamily>('ALL');
  const [page, setPage] = useState(0);
  const [inspectCardId, setInspectCardId] = useState<string | null>(null);

  const filteredCards = useMemo(() => {
    if (familyFilter === 'ALL') return CARDS_V1;
    return CARDS_V1.filter((c) => c.family === familyFilter);
  }, [familyFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredCards.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageCards = filteredCards.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const deckCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    deckIds.forEach((id) => {
      counts[id] = (counts[id] ?? 0) + 1;
    });
    return counts;
  }, [deckIds]);

  const inspectedIndex = inspectCardId
    ? filteredCards.findIndex((c) => c.id === inspectCardId)
    : -1;
  const inspectedCard = inspectCardId ? CARD_MAP[inspectCardId] : null;
  const inspectedCount = inspectedCard ? deckCounts[inspectedCard.id] ?? 0 : 0;

  const handleFilterChange = (next: 'ALL' | CardFamily) => {
    setFamilyFilter(next);
    setPage(0);
  };

  const handleAddCard = (cardId: string) => {
    if (deckIds.length >= 30 || (deckCounts[cardId] ?? 0) >= 2) return;
    onSaveDeck([...deckIds, cardId]);
  };

  const handleRemoveCard = (cardId: string) => {
    const idx = deckIds.indexOf(cardId);
    if (idx < 0) return;
    const copy = [...deckIds];
    copy.splice(idx, 1);
    onSaveDeck(copy);
  };

  const cycleInspectedCard = (dir: -1 | 1) => {
    if (filteredCards.length === 0) return;
    const baseIdx = inspectedIndex >= 0 ? inspectedIndex : 0;
    const nextIdx = (baseIdx + dir + filteredCards.length) % filteredCards.length;
    setInspectCardId(filteredCards[nextIdx].id);
  };

  return (
    <div className="relative flex h-full flex-col justify-between gap-2 overflow-hidden p-3">
      {/* En-tête compact */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#D4A853]/15 pb-2">
        <div>
          <h1 className="font-display text-base font-bold text-[#F2E8D5]">
            Grimoire · {CARDS_V1.length} Cartes
          </h1>
          <p
            className={`font-mono-num text-[11px] font-bold ${
              deckIds.length === 30 ? 'text-[#9AB87A]' : 'text-[#E38562]'
            }`}
          >
            Deck actif : {deckIds.length} / 30
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onSaveDeck(DEFAULT_PLAYER_DECK_IDS)}
            aria-label="Réinitialiser le deck à 30 cartes"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-[#B6A68E] active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-10 items-center gap-1 rounded-xl bg-[#C85A32] px-3 text-xs font-semibold text-[#F2E8D5] active:scale-95"
          >
            <Check className="h-3.5 w-3.5" />
            <span>OK</span>
          </button>
        </div>
      </div>

      {/* Filtres des 6 Familles */}
      <div className="flex shrink-0 gap-1 overflow-x-auto yori-scroll pb-0.5">
        {FAMILY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleFilterChange(tab.id)}
            className={`h-8 shrink-0 rounded-lg px-2.5 text-[11px] font-medium transition-colors ${
              familyFilter === tab.id
                ? 'bg-[#D4A853] font-semibold text-[#14100E]'
                : 'bg-[#1F1814] text-[#B6A68E]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Classeur 3x3 animé */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${familyFilter}_${safePage}`}
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.98 }}
          transition={{ duration: 0.16 }}
          className="grid flex-1 min-h-0 grid-cols-3 grid-rows-3 gap-2"
        >
          {pageCards.map((card) => (
            <CardView
              key={card.id}
              cardId={card.id}
              size="mini"
              inDeckCount={deckCounts[card.id] ?? 0}
              selected={inspectCardId === card.id}
              onClick={() => setInspectCardId(card.id)}
            />
          ))}
        </motion.div>
      </AnimatePresence>

      {/* Pagination */}
      <div className="flex h-10 shrink-0 items-center justify-between rounded-xl bg-[#1F1814] px-2">
        <button
          type="button"
          disabled={safePage === 0}
          onClick={() => setPage((p) => Math.max(0, p - 1))}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#F2E8D5] disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Préc.</span>
        </button>

        <span className="font-mono-num text-xs text-[#D4A853]">
          Page {safePage + 1} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages - 1}
          onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
          className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-[#F2E8D5] disabled:opacity-30"
        >
          <span>Suiv.</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* VUE PLEIN ÉCRAN DE LA CARTE AVEC TOUS LES DÉTAILS */}
      <AnimatePresence>
        {inspectedCard ? (
          <motion.div
            key="fullscreen-card-viewer"
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.94 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#120E0C] p-3.5"
          >
            {/* Lueur d'affinité en arrière-plan */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full opacity-35 blur-2xl"
              style={{ backgroundColor: AFFINITY_META[inspectedCard.affinity].glowHex }}
              aria-hidden="true"
            />

            {/* Barre haute plein écran */}
            <div className="relative z-10 flex shrink-0 items-center justify-between">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => cycleInspectedCard(-1)}
                  aria-label="Carte précédente"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#1F1814] text-[#F2E8D5] active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => cycleInspectedCard(1)}
                  aria-label="Carte suivante"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#1F1814] text-[#F2E8D5] active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <span className="ml-1 font-mono-num text-[11px] text-[#B6A68E]">
                  {inspectedIndex >= 0 ? `${inspectedIndex + 1} / ${filteredCards.length}` : ''}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setInspectCardId(null)}
                aria-label="Fermer la fiche"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-[#1F1814] text-[#F2E8D5] active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Contenu scrollable interne de la carte plein écran */}
            <AnimatePresence mode="wait">
              <motion.div
                key={inspectedCard.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.16 }}
                className="relative z-10 my-2.5 flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto yori-scroll pr-0.5"
              >
                {/* Grande Carte Visuelle */}
                <div
                  className={`rounded-2xl border bg-gradient-to-b from-[#261C17] to-[#1A1310] p-3 shadow-2xl ${AFFINITY_META[inspectedCard.affinity].borderClass}`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#D4A853]">
                      {FAMILY_LABELS[inspectedCard.family]} · {inspectedCard.slotRole}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono-num font-bold text-[#F2E8D5]">
                      <Flame className="h-3.5 w-3.5 text-[#C85A32]" />
                      {inspectedCard.cost} Souffle
                    </span>
                  </div>

                  <h2 className="mt-1 font-display text-xl font-bold text-[#F2E8D5]">
                    {inspectedCard.name}
                  </h2>
                  <p className="text-[11px] text-[#B6A68E]">
                    {inspectedCard.lineage} ·{' '}
                    <span className={AFFINITY_META[inspectedCard.affinity].textClass}>
                      Affinité {AFFINITY_META[inspectedCard.affinity].label}
                    </span>
                  </p>

                  <div className="mt-2.5 h-44 w-full overflow-hidden rounded-xl border border-white/10">
                    <CardArt card={inspectedCard} className="h-full w-full" />
                  </div>

                  {inspectedCard.slotRole === 'COMBATTANT' ? (
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      <div className="flex items-center justify-between rounded-xl bg-[#14100E] px-3 py-2">
                        <span className="inline-flex items-center gap-1 text-xs text-[#FF8C5A]">
                          <Swords className="h-3.5 w-3.5" />
                          ATK
                        </span>
                        <span className="font-mono-num text-base font-bold text-[#F2E8D5]">
                          {inspectedCard.atk}
                        </span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-[#14100E] px-3 py-2">
                        <span className="inline-flex items-center gap-1 text-xs text-[#7CC0FF]">
                          <Shield className="h-3.5 w-3.5" />
                          DEF
                        </span>
                        <span className="font-mono-num text-base font-bold text-[#F2E8D5]">
                          {inspectedCard.def}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                {/* Tous les détails tactiques et narratifs */}
                <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#1B1512] p-3.5">
                  <div>
                    <p className="text-[11px] font-semibold text-[#D4A853]">Effet en Duel</p>
                    <p className="mt-1 text-xs leading-relaxed text-[#F2E8D5]">
                      {inspectedCard.effectSummary}
                    </p>
                  </div>

                  <div>
                    <p className="text-[11px] font-semibold text-[#B6A68E]">Synergie Élémentaire</p>
                    <p className="mt-0.5 text-xs text-[#F2E8D5]/85">
                      {AFFINITY_META[inspectedCard.affinity].synergyNote}
                    </p>
                  </div>

                  {inspectedCard.sacrificeConsequence ? (
                    <div className="rounded-xl bg-[#2B1712] p-2.5">
                      <p className="text-[11px] font-semibold text-[#FF8C5A]">
                        Sacrifice ({inspectedCard.requiresSacrificeCount ?? 1} allié)
                      </p>
                      <p className="mt-0.5 text-xs text-[#F2E8D5]/90">
                        {inspectedCard.sacrificeConsequence.label}
                      </p>
                    </div>
                  ) : null}

                  {inspectedCard.ancestorPowerSummary ? (
                    <div className="rounded-xl bg-[#24182D] p-2.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-[#E1B8FF]">
                        <Sparkles className="h-3.5 w-3.5" />
                        <span>Pouvoir depuis le Monde des Ancêtres</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#F2E8D5]/90">
                        {inspectedCard.ancestorPowerSummary}
                      </p>
                    </div>
                  ) : null}

                  {inspectedCard.evolution ? (
                    <div className="rounded-xl bg-[#282014] p-2.5">
                      <p className="flex items-center gap-1 text-[11px] font-semibold text-[#FFD561]">
                        <Zap className="h-3.5 w-3.5" />
                        <span>Évolution Volontaire ({inspectedCard.evolution.cost} Souffle)</span>
                      </p>
                      <p className="mt-0.5 text-xs text-[#F2E8D5]/90">
                        Condition : {inspectedCard.evolution.requirementLabel}
                      </p>
                      <p className="mt-1 text-[11px] italic text-[#B6A68E]">
                        {inspectedCard.evolution.narrativeReason}
                      </p>
                      <button
                        type="button"
                        onClick={() => setInspectCardId(inspectedCard.evolution!.targetCardId)}
                        className="mt-2 inline-flex h-8 items-center rounded-lg bg-[#D4A853] px-3 text-[11px] font-bold text-[#14100E]"
                      >
                        Voir → {CARD_MAP[inspectedCard.evolution.targetCardId]?.name}
                      </button>
                    </div>
                  ) : null}

                  <p className="border-t border-white/10 pt-2.5 text-xs italic leading-relaxed text-[#B6A68E]">
                    « {inspectedCard.wisdomLore} »
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Barre d'ajout/retrait au deck fixée en bas */}
            <div className="relative z-10 flex shrink-0 items-center justify-between border-t border-white/10 pt-2.5">
              <div className="font-mono-num text-xs text-[#F2E8D5]">
                <span>Exemplaires : </span>
                <strong className="text-[#D4A853]">{inspectedCount} / 2</strong>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={inspectedCount === 0}
                  onClick={() => handleRemoveCard(inspectedCard.id)}
                  className="inline-flex h-11 items-center gap-1 rounded-xl border border-white/15 px-3.5 text-xs font-medium text-[#F2E8D5] disabled:opacity-30 active:scale-95"
                >
                  <Minus className="h-3.5 w-3.5" />
                  <span>Retirer</span>
                </button>
                <button
                  type="button"
                  disabled={inspectedCount >= 2 || deckIds.length >= 30}
                  onClick={() => handleAddCard(inspectedCard.id)}
                  className="inline-flex h-11 items-center gap-1 rounded-xl bg-[#D4A853] px-4 text-xs font-semibold text-[#14100E] disabled:opacity-30 active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Ajouter</span>
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
