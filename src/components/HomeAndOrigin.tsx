import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  Lock,
  Play,
  Settings,
  Swords,
} from 'lucide-react';
import { motion } from 'motion/react';
import { ACTE_1_ROADMAP } from '../chapters/registry';
import { CAMEROON_SUBREGIONS, ORIGIN_REGIONS } from '../data/origins';
import { CampaignProgress } from '../types/yori';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeViewProps {
  progress: CampaignProgress;
  onStartAdventure: () => void;
  onStartDuel: () => void;
  onOpenSettings: () => void;
  onOpenGrimoire: () => void;
}

const EMBERS = [
  { left: '10%', delay: '0s', duration: '4.8s', drift: '22px', size: 'h-2 w-2', color: 'bg-[#FF9C42]' },
  { left: '18%', delay: '1.3s', duration: '5.6s', drift: '-18px', size: 'h-1.5 w-1.5', color: 'bg-[#FFD07B]' },
  { left: '26%', delay: '0.5s', duration: '4.4s', drift: '14px', size: 'h-1.5 w-1.5', color: 'bg-[#FF6E30]' },
  { left: '34%', delay: '2.1s', duration: '5.2s', drift: '-24px', size: 'h-2 w-2', color: 'bg-[#FFA94D]' },
  { left: '43%', delay: '0.2s', duration: '3.9s', drift: '12px', size: 'h-2 w-2', color: 'bg-[#FFE08A]' },
  { left: '49%', delay: '1.7s', duration: '4.6s', drift: '-15px', size: 'h-1.5 w-1.5', color: 'bg-[#FF7A38]' },
  { left: '54%', delay: '0.9s', duration: '5.1s', drift: '26px', size: 'h-2 w-2', color: 'bg-[#FFB347]' },
  { left: '62%', delay: '2.6s', duration: '4.5s', drift: '-20px', size: 'h-1.5 w-1.5', color: 'bg-[#FF632B]' },
  { left: '70%', delay: '1.1s', duration: '5.8s', drift: '16px', size: 'h-1.5 w-1.5', color: 'bg-[#FFD07B]' },
  { left: '79%', delay: '0.7s', duration: '4.9s', drift: '-22px', size: 'h-2 w-2', color: 'bg-[#FF9233]' },
  { left: '87%', delay: '1.9s', duration: '5.3s', drift: '14px', size: 'h-1 w-1', color: 'bg-[#FFE08A]' },
  { left: '40%', delay: '3.1s', duration: '4.2s', drift: '20px', size: 'h-1.5 w-1.5', color: 'bg-[#FF8533]' },
  { left: '58%', delay: '2.9s', duration: '4.7s', drift: '-18px', size: 'h-1.5 w-1.5', color: 'bg-[#FFD07B]' },
  { left: '24%', delay: '3.4s', duration: '5.0s', drift: '24px', size: 'h-1 w-1', color: 'bg-[#FF732E]' },
  { left: '66%', delay: '0.4s', duration: '4.3s', drift: '-16px', size: 'h-1.5 w-1.5', color: 'bg-[#FFC05C]' },
  { left: '50%', delay: '2.3s', duration: '3.7s', drift: '18px', size: 'h-2 w-2', color: 'bg-[#FFAE42]' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  progress,
  onStartAdventure,
  onStartDuel,
  onOpenSettings,
  onOpenGrimoire,
}) => {
  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden bg-[#100B09] px-5 pb-6 pt-8 pattern-ndop-subtle">
      <div className="absolute right-4 top-4 z-20">
        <PWAInstallButton variant="compact" />
      </div>

      {/* Arrière-plan animé : Foyer de feu allumé + braises montantes */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="animate-hearth-pulse absolute -bottom-20 left-1/2 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,112,36,0.36)_0%,rgba(200,90,50,0.16)_44%,transparent_72%)]" />
        <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#3B170A]/80 via-[#241009]/35 to-transparent" />

        {/* Flammes animées du foyer */}
        <div className="absolute -bottom-6 left-1/2 h-44 w-68 -translate-x-1/2 opacity-90">
          <svg
            viewBox="0 0 180 180"
            className="animate-flame-outer absolute bottom-0 left-1/2 h-44 w-44 blur-[2px]"
          >
            <path
              d="M90 12 C118 52 152 86 144 132 C138 164 114 176 90 176 C66 176 42 164 36 132 C28 86 62 52 90 12 Z"
              fill="url(#yoriFireOuter)"
            />
            <defs>
              <linearGradient id="yoriFireOuter" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#B83316" stopOpacity="0.95" />
                <stop offset="55%" stopColor="#EA6722" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#FFB84D" stopOpacity="0.15" />
              </linearGradient>
            </defs>
          </svg>

          <svg
            viewBox="0 0 160 160"
            className="animate-flame-inner absolute bottom-0 left-1/2 h-32 w-32 blur-[1px]"
          >
            <path
              d="M80 22 C106 58 128 84 122 122 C117 148 100 156 80 156 C60 156 43 148 38 122 C32 84 54 58 80 22 Z"
              fill="url(#yoriFireMid)"
            />
            <defs>
              <linearGradient id="yoriFireMid" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#FF7A26" stopOpacity="0.95" />
                <stop offset="65%" stopColor="#FFC145" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#FFF0A8" stopOpacity="0.1" />
              </linearGradient>
            </defs>
          </svg>

          <div className="absolute bottom-1 left-1/2 h-7 w-44 -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse,rgba(255,190,85,0.88)_0%,rgba(220,75,24,0.55)_55%,transparent_80%)] blur-[3px]" />
        </div>

        {/* Particules de braises */}
        {EMBERS.map((ember, idx) => (
          <span
            key={idx}
            style={
              {
                left: ember.left,
                bottom: '4%',
                animationDelay: ember.delay,
                '--dur': ember.duration,
                '--drift-x': ember.drift,
              } as React.CSSProperties
            }
            className={`animate-ember-float absolute rounded-full shadow-[0_0_8px_rgba(255,140,45,0.9)] ${ember.size} ${ember.color}`}
          />
        ))}
      </div>

      {/* Zone Emblème & Titre */}
      <div className="relative z-10 flex flex-1 flex-col items-center justify-center text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="relative flex h-20 w-20 items-center justify-center"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
            className="absolute inset-0 rounded-2xl border border-[#D4A853]/25"
          />
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#D4A853]/45 bg-[#1F1814]/95 shadow-[0_0_28px_rgba(212,168,83,0.18)]">
            <svg viewBox="0 0 48 48" className="h-9 w-9" aria-hidden="true">
              <polygon
                points="24,4 44,24 24,44 4,24"
                fill="none"
                stroke="#D4A853"
                strokeWidth="2"
              />
              <circle cx="24" cy="24" r="6" fill="#C85A32" stroke="#F2E8D5" strokeWidth="1.5" />
            </svg>
          </div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.3 }}
          className="mt-5 font-display text-5xl font-bold tracking-[0.22em] text-[#F2E8D5]"
        >
          YORI
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.14, duration: 0.3 }}
          className="mt-2 text-xs font-medium tracking-widest text-[#D4A853]"
        >
          Cartes · Mythes · Destin
        </motion.p>

        {progress.originId ? (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.3 }}
            className="mt-4 text-xs text-[#B6A68E]"
          >
            {progress.heroName} · Cameroun ·{' '}
            <span className="font-mono-num text-[#F2E8D5]">
              S {progress.destiny.sagesse} / R {progress.destiny.rupture}
            </span>
          </motion.p>
        ) : null}
      </div>

      {/* 3 Boutons Principaux + Grimoire */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16, duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 flex shrink-0 flex-col gap-3"
      >
        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onStartAdventure}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#C85A32] to-[#D96B3E] px-6 text-base font-bold text-[#F2E8D5] shadow-[0_8px_26px_rgba(200,90,50,0.38)]"
        >
          <Compass className="h-5 w-5" />
          <span>Aventure</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onStartDuel}
          className="flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl border border-[#D4A853]/45 bg-[#241B17]/95 px-6 text-base font-bold text-[#F2E8D5] shadow-lg"
        >
          <Swords className="h-5 w-5 text-[#D4A853]" />
          <span>Duel</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onOpenSettings}
          className="flex h-12 w-full items-center justify-center gap-2.5 rounded-2xl border border-white/10 bg-[#1B1411]/90 px-6 text-sm font-semibold text-[#B6A68E]"
        >
          <Settings className="h-4 w-4" />
          <span>Paramètres</span>
        </motion.button>

        <motion.button
          type="button"
          whileTap={{ scale: 0.97 }}
          onClick={onOpenGrimoire}
          className="mt-1 inline-flex h-10 items-center justify-center gap-1.5 text-xs font-medium text-[#D4A853]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Grimoire & Deck ({progress.customDeckIds.length}/30)</span>
        </motion.button>
      </motion.div>
    </div>
  );
};

interface OriginViewProps {
  progress: CampaignProgress;
  onConfirmOrigin: (heroName: string, originId: string, subRegionId: string) => void;
  onBack: () => void;
}

export const OriginView: React.FC<OriginViewProps> = ({
  progress,
  onConfirmOrigin,
  onBack,
}) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [heroName, setHeroName] = useState(progress.heroName || 'Kévin');
  const [selectedOrigin] = useState(progress.originId || 'cameroun');
  const [subRegion, setSubRegion] = useState(progress.cameroonSubRegion || 'littoral');

  const cameroon = ORIGIN_REGIONS[0];
  const upcomingRegions = ORIGIN_REGIONS.slice(1);

  const handleFinish = () => {
    const cleaned = heroName.trim() || 'Initié';
    onConfirmOrigin(cleaned, selectedOrigin, subRegion);
  };

  return (
    <div className="flex h-full flex-col justify-between gap-3 overflow-hidden p-3.5">
      <div className="flex shrink-0 items-center justify-between border-b border-[#D4A853]/15 pb-2.5">
        <div>
          <p className="text-[11px] font-medium text-[#D4A853]">Origine · Étape {step} sur 2</p>
          <h1 className="font-display text-lg font-bold text-[#F2E8D5]">
            {step === 1 ? 'Identité & Terre d’Origine' : 'Terroir au Cameroun'}
          </h1>
        </div>
        <button
          type="button"
          onClick={step === 2 ? () => setStep(1) : onBack}
          className="inline-flex h-10 items-center gap-1 rounded-xl border border-white/10 px-3 text-xs text-[#B6A68E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{step === 2 ? 'Étape 1' : 'Menu'}</span>
        </button>
      </div>

      {step === 1 ? (
        <>
          <div className="flex flex-1 min-h-0 flex-col justify-between gap-3">
            <div className="rounded-xl border border-[#D4A853]/20 bg-[#1F1814] p-3">
              <label
                htmlFor="heroNameInput"
                className="block text-[11px] font-semibold text-[#D4A853]"
              >
                Nom du jeune initié
              </label>
              <input
                id="heroNameInput"
                type="text"
                maxLength={22}
                value={heroName}
                onChange={(e) => setHeroName(e.target.value)}
                placeholder="Ex. Amadou, Ngono, Samuel..."
                className="mt-1.5 h-11 w-full rounded-xl border border-[#D4A853]/25 bg-[#14100E] px-3 text-sm text-[#F2E8D5] focus:border-[#D4A853] focus:outline-none"
              />
            </div>

            <div className="flex flex-1 min-h-0 flex-col justify-between rounded-2xl border border-[#D4A853] bg-[#241B17] p-3.5">
              <div className="flex gap-3">
                <img
                  src={cameroon.portraitUrl}
                  alt={cameroon.country}
                  referrerPolicy="no-referrer"
                  className="h-24 w-20 shrink-0 rounded-xl border border-white/10 object-cover object-top"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold text-[#F2E8D5]">
                      {cameroon.country}
                    </span>
                    <span className="text-[11px] font-semibold text-[#D4A853]">Acte I Actif</span>
                  </div>
                  <p className="text-[11px] text-[#B6A68E]">{cameroon.regionLabel}</p>
                  <p className="mt-1.5 text-xs leading-snug text-[#F2E8D5]/85">
                    {cameroon.description}
                  </p>
                </div>
              </div>
              <p className="mt-2 border-t border-white/10 pt-2 text-[11px] italic text-[#D4A853]">
                {cameroon.motto}
              </p>
            </div>

            <div className="grid shrink-0 grid-cols-3 gap-2">
              {upcomingRegions.map((reg) => (
                <div
                  key={reg.id}
                  className="flex flex-col items-center justify-center rounded-xl border border-white/5 bg-[#191411] p-2 text-center opacity-65"
                >
                  <Lock className="h-3.5 w-3.5 text-[#B6A68E]" />
                  <p className="mt-1 w-full truncate font-display text-[11px] font-bold text-[#F2E8D5]">
                    {reg.country}
                  </p>
                  <p className="text-[9px] text-[#B6A68E]">{reg.actLabel.split('·')[0]}</p>
                </div>
              ))}
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => setStep(2)}
            className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-6 text-sm font-semibold text-[#F2E8D5]"
          >
            <span>Choisir votre Terroir</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </>
      ) : (
        <>
          <div className="grid flex-1 min-h-0 grid-rows-4 gap-2">
            {CAMEROON_SUBREGIONS.map((sr, idx) => {
              const active = subRegion === sr.id;
              return (
                <motion.button
                  key={sr.id}
                  type="button"
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.04 * idx }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSubRegion(sr.id)}
                  className={`flex flex-col justify-center rounded-xl border px-3.5 py-2 text-left transition-colors ${
                    active ? 'border-[#C85A32] bg-[#2D1E18]' : 'border-white/10 bg-[#1F1814]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-display text-sm font-bold text-[#F2E8D5]">
                      {sr.name}
                    </p>
                    {active ? (
                      <span className="shrink-0 text-[10px] font-semibold text-[#E38562]">
                        Choisi
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-[#D4A853]">{sr.tradition}</p>
                  <p className="mt-0.5 truncate text-[11px] italic text-[#B6A68E]">« {sr.quote} »</p>
                </motion.button>
              );
            })}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={handleFinish}
            className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-[#C85A32] px-6 text-sm font-semibold text-[#F2E8D5]"
          >
            <span>Entrer dans le Chapitre 1</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </>
      )}
    </div>
  );
};

interface ChapterSelectViewProps {
  progress: CampaignProgress;
  onPlayChapter: (chapterId: string) => void;
  onBack: () => void;
}

export const ChapterSelectView: React.FC<ChapterSelectViewProps> = ({
  progress,
  onPlayChapter,
  onBack,
}) => {
  const ch1 = ACTE_1_ROADMAP[0];
  const upcoming = ACTE_1_ROADMAP.slice(1);
  const [selectedSlotId, setSelectedSlotId] = useState<string>(upcoming[0].id);
  const selectedSlot = upcoming.find((s) => s.id === selectedSlotId) ?? upcoming[0];
  const ch1Done = progress.completedChapterIds.includes(ch1.id);

  return (
    <div className="flex h-full flex-col justify-between gap-3 overflow-hidden p-3.5">
      <div className="flex shrink-0 items-center justify-between border-b border-[#D4A853]/15 pb-2">
        <div>
          <p className="text-[11px] text-[#D4A853]">Acte I · Cameroun (10 Chapitres)</p>
          <h1 className="font-display text-lg font-bold text-[#F2E8D5]">
            Les Chroniques du Seuil
          </h1>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="h-10 rounded-xl border border-white/10 px-3 text-xs text-[#B6A68E]"
        >
          Menu
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="shrink-0 rounded-2xl border border-[#D4A853]/40 bg-[#241B17] p-3.5"
      >
        <div className="flex items-center justify-between text-[11px] text-[#D4A853]">
          <span className="font-mono-num font-bold">Chapitre 01 · {ch1.region.split('·')[0]}</span>
          <span>{ch1Done ? 'Accompli' : 'Jouable · ~10-15 min'}</span>
        </div>
        <h2 className="mt-1 font-display text-lg font-bold text-[#F2E8D5]">{ch1.title}</h2>
        <p className="mt-1 text-xs leading-snug text-[#B6A68E]">{ch1.summary}</p>
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={() => onPlayChapter(ch1.id)}
          className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#C85A32] text-sm font-semibold text-[#F2E8D5]"
        >
          <Play className="h-4 w-4" />
          <span>{ch1Done ? 'Rejouer le Chapitre 1' : 'Commencer le Chapitre 1'}</span>
        </motion.button>
      </motion.div>

      <div className="flex flex-1 min-h-0 flex-col justify-between gap-2">
        <p className="shrink-0 text-[11px] font-medium text-[#B6A68E]">
          Suite de l’Acte I (Modules 02 à 10)
        </p>

        <div className="grid flex-1 min-h-0 grid-cols-3 grid-rows-3 gap-2">
          {upcoming.map((slot) => {
            const isSelected = slot.id === selectedSlotId;
            return (
              <motion.button
                key={slot.id}
                type="button"
                whileTap={{ scale: 0.96 }}
                onClick={() => setSelectedSlotId(slot.id)}
                className={`flex flex-col items-center justify-center rounded-xl border p-1.5 text-center transition-colors ${
                  isSelected
                    ? 'border-[#D4A853] bg-[#2A201B]'
                    : 'border-white/5 bg-[#191411] opacity-75'
                }`}
              >
                <span className="font-mono-num text-[11px] font-bold text-[#D4A853]">
                  Ch. {String(slot.chapterNumber).padStart(2, '0')}
                </span>
                <span className="mt-0.5 line-clamp-2 font-display text-[10px] leading-tight text-[#F2E8D5]">
                  {slot.title}
                </span>
              </motion.button>
            );
          })}
        </div>

        <div className="shrink-0 rounded-xl border border-white/10 bg-[#1F1814] p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-display font-bold text-[#F2E8D5]">
              {String(selectedSlot.chapterNumber).padStart(2, '0')}. {selectedSlot.title}
            </span>
            <span className="inline-flex items-center gap-1 text-[#B6A68E]">
              <Lock className="h-3 w-3" />
              <span>À forger</span>
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-[#D4A853]">{selectedSlot.region}</p>
          <p className="mt-0.5 line-clamp-2 text-[11px] text-[#B6A68E]">{selectedSlot.summary}</p>
        </div>
      </div>
    </div>
  );
};
