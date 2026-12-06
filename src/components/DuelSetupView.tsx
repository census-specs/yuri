import React, { useState } from 'react';
import { BookOpen, ChevronLeft, ChevronRight, SlidersHorizontal, Swords, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DECK_PRESETS } from '../data/cards';
import { AiDifficulty, DuelConfig } from '../types/yori';

interface DuelSetupViewProps {
  config: DuelConfig;
  customDeckCount: number;
  onUpdateConfig: (next: DuelConfig) => void;
  onOpenGrimoire: () => void;
  onLaunchDuel: () => void;
  onBack: () => void;
}

const DIFFICULTIES: { id: AiDifficulty; label: string; sub: string }[] = [
  { id: 'FACILE', label: 'Initié', sub: 'Accessible' },
  { id: 'NORMAL', label: 'Stratège', sub: 'Équilibré' },
  { id: 'DIFFICILE', label: 'Ancien', sub: 'Redoutable' },
];

export const DuelSetupView: React.FC<DuelSetupViewProps> = ({
  config,
  customDeckCount,
  onUpdateConfig,
  onOpenGrimoire,
  onLaunchDuel,
  onBack,
}) => {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const deckOptions = [
    ...DECK_PRESETS.map((p) => ({
      id: p.id,
      name: p.name,
      subtitle: p.subtitle,
      ready: true,
    })),
    {
      id: 'custom',
      name: 'Deck Personnalisé',
      subtitle: `${customDeckCount} / 30 cartes du Grimoire`,
      ready: customDeckCount === 30,
    },
  ];

  const currentDeckIdx = Math.max(
    0,
    deckOptions.findIndex((d) => d.id === config.deckPresetId)
  );
  const currentDeck = deckOptions[currentDeckIdx] ?? deckOptions[0];

  const cycleDeck = (dir: -1 | 1) => {
    let nextIdx = (currentDeckIdx + dir + deckOptions.length) % deckOptions.length;
    if (!deckOptions[nextIdx].ready) {
      nextIdx = (nextIdx + dir + deckOptions.length) % deckOptions.length;
    }
    onUpdateConfig({ ...config, deckPresetId: deckOptions[nextIdx].id });
  };

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#14100E] px-5 pb-6 pt-5">
      {/* Halo ambiant discret */}
      <div
        className="pointer-events-none absolute -top-20 left-1/2 h-64 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(212,168,83,0.12)_0%,transparent_70%)]"
        aria-hidden="true"
      />

      {/* En-tête épuré */}
      <div className="relative z-10 flex items-center justify-between">
        <div>
          <p className="text-[11px] font-medium text-[#D4A853]">Mode Libre</p>
          <h1 className="font-display text-2xl font-bold text-[#F2E8D5]">Préparer le Duel</h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="h-10 rounded-xl border border-white/10 px-3.5 text-xs font-medium text-[#B6A68E] active:scale-95"
        >
          Retour
        </button>
      </div>

      {/* Corps centré et aéré : 3 choix simples */}
      <div className="relative z-10 flex flex-1 flex-col justify-center gap-6">
        {/* 1. Niveau de l'Adversaire */}
        <section>
          <p className="mb-2.5 text-xs font-semibold text-[#B6A68E]">Adversaire</p>
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#1C1613] p-1.5">
            {DIFFICULTIES.map((d) => {
              const active = config.difficulty === d.id;
              return (
                <motion.button
                  key={d.id}
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={() => onUpdateConfig({ ...config, difficulty: d.id })}
                  className={`flex flex-col items-center justify-center rounded-xl py-3 transition-colors ${
                    active
                      ? 'bg-[#C85A32] text-[#F2E8D5] shadow-md'
                      : 'text-[#B6A68E] hover:text-[#F2E8D5]'
                  }`}
                >
                  <span className="text-sm font-bold">{d.label}</span>
                  <span className="mt-0.5 text-[10px] opacity-80">{d.sub}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        {/* 2. Sélecteur de Deck (1 carte simple avec flèches) */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#B6A68E]">Votre Deck</p>
            <button
              type="button"
              onClick={onOpenGrimoire}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#D4A853]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Grimoire</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#D4A853]/25 bg-[#1F1814] p-2.5">
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => cycleDeck(-1)}
              aria-label="Deck précédent"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14100E] text-[#F2E8D5]"
            >
              <ChevronLeft className="h-5 w-5" />
            </motion.button>

            <AnimatePresence mode="wait">
              <motion.div
                key={currentDeck.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="min-w-0 flex-1 text-center"
              >
                <p className="truncate font-display text-base font-bold text-[#F2E8D5]">
                  {currentDeck.name}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-[#D4A853]">
                  {currentDeck.subtitle}
                </p>
              </motion.div>
            </AnimatePresence>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={() => cycleDeck(1)}
              aria-label="Deck suivant"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#14100E] text-[#F2E8D5]"
            >
              <ChevronRight className="h-5 w-5" />
            </motion.button>
          </div>
        </section>

        {/* 3. Format simple + bouton discret Options avancées */}
        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <p className="text-xs font-semibold text-[#B6A68E]">Format de Duel</p>
            <button
              type="button"
              onClick={() => setShowAdvanced(true)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#B6A68E] underline decoration-white/20"
            >
              <SlidersHorizontal className="h-3 w-3" />
              <span>Options avancées</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#1C1613] p-1.5">
            <button
              type="button"
              onClick={() => onUpdateConfig({ ...config, startingHp: 8000, breathPerTurn: 2 })}
              className={`rounded-xl py-2.5 text-center transition-colors ${
                config.startingHp === 8000
                  ? 'bg-[#2E241E] font-bold text-[#F2E8D5] ring-1 ring-[#D4A853]/45'
                  : 'text-[#B6A68E]'
              }`}
            >
              <span className="block text-xs font-semibold">Classique</span>
              <span className="font-mono-num text-[10px] text-[#D4A853]">8 000 PV · 10-15 min</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateConfig({ ...config, startingHp: 4000, breathPerTurn: 3 })}
              className={`rounded-xl py-2.5 text-center transition-colors ${
                config.startingHp === 4000
                  ? 'bg-[#2E241E] font-bold text-[#F2E8D5] ring-1 ring-[#D4A853]/45'
                  : 'text-[#B6A68E]'
              }`}
            >
              <span className="block text-xs font-semibold">Rapide</span>
              <span className="font-mono-num text-[10px] text-[#D4A853]">4 000 PV · +3 Souffle</span>
            </button>
          </div>
        </section>
      </div>

      {/* Bouton principal unique */}
      <motion.button
        type="button"
        whileTap={{ scale: 0.97 }}
        onClick={onLaunchDuel}
        className="relative z-10 flex h-14 w-full shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#C85A32] to-[#D96B3E] text-base font-bold text-[#F2E8D5] shadow-[0_10px_28px_rgba(200,90,50,0.38)]"
      >
        <Swords className="h-5 w-5" />
        <span>Combattre</span>
      </motion.button>

      {/* Tiroir discret Options avancées */}
      <AnimatePresence>
        {showAdvanced ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex flex-col justify-end bg-black/70 backdrop-blur-[2px]"
            onClick={() => setShowAdvanced(false)}
          >
            <motion.div
              initial={{ y: 60, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 60, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-t-3xl border-t border-[#D4A853]/35 bg-[#1F1814] p-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <p className="font-display text-base font-bold text-[#F2E8D5]">Options avancées</p>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B6A68E]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#D4A853]">Points de Vie</p>
                  <div className="grid grid-cols-3 gap-2">
                    {[4000, 8000, 10000].map((hp) => (
                      <button
                        key={hp}
                        type="button"
                        onClick={() => onUpdateConfig({ ...config, startingHp: hp })}
                        className={`h-10 rounded-xl font-mono-num text-xs font-bold ${
                          config.startingHp === hp
                            ? 'bg-[#D4A853] text-[#14100E]'
                            : 'bg-[#14100E] text-[#B6A68E]'
                        }`}
                      >
                        {hp}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-xs font-semibold text-[#D4A853]">Souffle par tour</p>
                  <div className="grid grid-cols-2 gap-2">
                    {[2, 3].map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => onUpdateConfig({ ...config, breathPerTurn: b })}
                        className={`h-10 rounded-xl font-mono-num text-xs font-bold ${
                          config.breathPerTurn === b
                            ? 'bg-[#D4A853] text-[#14100E]'
                            : 'bg-[#14100E] text-[#B6A68E]'
                        }`}
                      >
                        +{b} Souffle
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({ ...config, allowSpecialVictory: !config.allowSpecialVictory })
                  }
                  className="flex h-12 w-full items-center justify-between rounded-xl bg-[#14100E] px-3.5"
                >
                  <span className="text-xs font-semibold text-[#F2E8D5]">
                    Victoire Spéciale (Convergence)
                  </span>
                  <span
                    className={`font-mono-num text-xs font-bold ${
                      config.allowSpecialVictory ? 'text-[#9AB87A]' : 'text-[#B6A68E]'
                    }`}
                  >
                    {config.allowSpecialVictory ? 'ACTIF' : 'OFF'}
                  </span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
