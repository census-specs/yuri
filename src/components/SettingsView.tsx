import React, { useState } from 'react';
import { BookOpen, Compass, RotateCcw, Smartphone, Volume2 } from 'lucide-react';
import { CampaignProgress } from '../types/yori';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  progress: CampaignProgress;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
  onOpenGrimoire: () => void;
  onOpenOrigin: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  progress,
  onToggleAudio,
  onToggleHaptics,
  onOpenGrimoire,
  onOpenOrigin,
  onResetProgress,
  onBack,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="flex h-full flex-col justify-between gap-3 overflow-hidden p-4">
      <div className="shrink-0 border-b border-[#D4A853]/15 pb-2.5">
        <p className="text-[11px] font-medium text-[#D4A853]">Configuration</p>
        <h1 className="font-display text-xl font-bold text-[#F2E8D5]">Paramètres</h1>
      </div>

      <div className="flex flex-1 min-h-0 flex-col gap-2.5">
        {/* Audio */}
        <button
          type="button"
          onClick={onToggleAudio}
          className="flex h-14 items-center justify-between rounded-xl border border-white/10 bg-[#1F1814] px-4 text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <Volume2 className="h-5 w-5 text-[#D4A853]" />
            <div>
              <p className="text-sm font-semibold text-[#F2E8D5]">Tambours & Effets Sonores</p>
              <p className="text-[11px] text-[#B6A68E]">Percussions et carillons de sceaux</p>
            </div>
          </div>
          <span
            className={`font-mono-num text-xs font-bold ${
              progress.audioEnabled ? 'text-[#9AB87A]' : 'text-[#B6A68E]'
            }`}
          >
            {progress.audioEnabled ? 'ACTIF' : 'COUPÉ'}
          </span>
        </button>

        {/* Haptique */}
        <button
          type="button"
          onClick={onToggleHaptics}
          className="flex h-14 items-center justify-between rounded-xl border border-white/10 bg-[#1F1814] px-4 text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 text-[#D4A853]" />
            <div>
              <p className="text-sm font-semibold text-[#F2E8D5]">Vibrations Haptiques</p>
              <p className="text-[11px] text-[#B6A68E]">Secousses physiques lors des impacts</p>
            </div>
          </div>
          <span
            className={`font-mono-num text-xs font-bold ${
              progress.hapticsEnabled ? 'text-[#9AB87A]' : 'text-[#B6A68E]'
            }`}
          >
            {progress.hapticsEnabled ? 'ACTIF' : 'COUPÉ'}
          </span>
        </button>

        {/* Grimoire */}
        <button
          type="button"
          onClick={onOpenGrimoire}
          className="flex h-14 items-center justify-between rounded-xl border border-[#D4A853]/25 bg-[#241B17] px-4 text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-[#D4A853]" />
            <div>
              <p className="text-sm font-semibold text-[#F2E8D5]">Grimoire & Deck</p>
              <p className="text-[11px] text-[#B6A68E]">
                {progress.customDeckIds.length} / 30 cartes configurées
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#D4A853]">Ouvrir</span>
        </button>

        {/* Origine */}
        <button
          type="button"
          onClick={onOpenOrigin}
          className="flex h-14 items-center justify-between rounded-xl border border-white/10 bg-[#1F1814] px-4 text-left active:scale-[0.99]"
        >
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#D4A853]" />
            <div>
              <p className="text-sm font-semibold text-[#F2E8D5]">Origine du Héros</p>
              <p className="text-[11px] text-[#B6A68E]">
                {progress.originId ? `${progress.heroName} · Cameroun` : 'Non choisie'}
              </p>
            </div>
          </div>
          <span className="text-xs font-medium text-[#B6A68E]">Modifier</span>
        </button>

        <PWAInstallButton variant="card" />

        {/* Réinitialisation */}
        <div className="mt-auto rounded-xl border border-[#C85A32]/25 bg-[#191311] p-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex h-10 w-full items-center justify-center gap-2 text-xs font-medium text-[#E38562]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Réinitialiser la partie</span>
            </button>
          ) : (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#F2E8D5]">Effacer votre parcours ?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-9 rounded-lg border border-white/15 px-3 text-xs text-[#B6A68E]"
                >
                  Non
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="h-9 rounded-lg bg-[#C85A32] px-3 text-xs font-semibold text-[#F2E8D5]"
                >
                  Confirmer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="h-12 w-full shrink-0 rounded-xl border border-white/15 bg-[#1F1814] text-sm font-semibold text-[#F2E8D5]"
      >
        Retour au Menu
      </button>
    </div>
  );
};
