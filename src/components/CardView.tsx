import React from 'react';
import { Crown, Flame, Gem, Shield, Sparkles, Swords, Wind, Zap } from 'lucide-react';
import { AFFINITY_META, FAMILY_LABELS } from '../data/affinities';
import { CARD_MAP } from '../data/cards';
import { Affinity, CardDefinition, Posture } from '../types/yori';
import { CardArt } from './CardArt';

interface CardViewProps {
  cardId: string;
  size?: 'hand' | 'board' | 'mini' | 'grid';
  faceDown?: boolean;
  posture?: Posture;
  affinityOverride?: Affinity;
  effectiveAtk?: number;
  effectiveDef?: number;
  awakened?: boolean;
  canEvolve?: boolean;
  canPlay?: boolean;
  selected?: boolean;
  canAttack?: boolean;
  isTargetable?: boolean;
  inDeckCount?: number;
  animClass?: string;
  guidedHighlight?: boolean;
  guidedDimmed?: boolean;
  onClick?: () => void;
}

function getRoleShort(card: CardDefinition): string {
  switch (card.slotRole) {
    case 'COMBATTANT':
      return FAMILY_LABELS[card.family];
    case 'SOUTIEN':
      return 'Soutien';
    case 'PIEGE':
      return 'Piège';
    case 'ARTEFACT':
      return 'Artefact';
    case 'EVENEMENT':
      return 'Événement';
  }
}

function getFamilySurfaceClass(card: CardDefinition): string {
  switch (card.family) {
    case 'DIVINITE':
      return 'bg-gradient-to-b from-[#332316] via-[#221712] to-[#150E0C] shadow-[inset_0_1px_0_rgba(255,213,97,0.35)]';
    case 'ANCETRE':
      return 'bg-gradient-to-b from-[#2A1D31] via-[#1D1522] to-[#140F17] shadow-[inset_0_1px_0_rgba(199,146,234,0.28)]';
    case 'ARTEFACT':
      return 'bg-gradient-to-b from-[#2C2115] via-[#1F1711] to-[#14100D] shadow-[inset_0_1px_0_rgba(212,168,83,0.28)]';
    case 'EVENEMENT':
      return 'bg-gradient-to-b from-[#221A2F] via-[#191423] to-[#120E18]';
    case 'ESPRIT':
      return card.slotRole === 'PIEGE'
        ? 'bg-gradient-to-b from-[#1A2333] via-[#151B27] to-[#10141D]'
        : 'bg-gradient-to-b from-[#1A291C] via-[#152016] to-[#101611]';
    default:
      return 'bg-gradient-to-b from-[#281E18] via-[#1E1612] to-[#15100D]';
  }
}

function renderFamilyMark(card: CardDefinition) {
  if (card.family === 'DIVINITE') {
    return <Crown className="h-2.5 w-2.5 shrink-0 text-[#FFD561]" />;
  }
  if (card.family === 'ANCETRE') {
    return <Sparkles className="h-2.5 w-2.5 shrink-0 text-[#E1B8FF]" />;
  }
  if (card.family === 'ARTEFACT') {
    return <Gem className="h-2.5 w-2.5 shrink-0 text-[#D4A853]" />;
  }
  if (card.family === 'EVENEMENT') {
    return <Wind className="h-2.5 w-2.5 shrink-0 text-[#C792EA]" />;
  }
  return null;
}

export const CardView: React.FC<CardViewProps> = ({
  cardId,
  size = 'hand',
  faceDown = false,
  posture,
  affinityOverride,
  effectiveAtk,
  effectiveDef,
  awakened = false,
  canEvolve = false,
  canPlay = true,
  selected = false,
  canAttack = false,
  isTargetable = false,
  inDeckCount,
  animClass = '',
  guidedHighlight = false,
  guidedDimmed = false,
  onClick,
}) => {
  const card = CARD_MAP[cardId];
  if (!card) return null;

  const activeAffinity = affinityOverride ?? card.affinity;
  const aff = AFFINITY_META[activeAffinity];
  const isPrestige = card.family === 'DIVINITE' || card.family === 'ANCETRE';
  const surfaceClass = getFamilySurfaceClass(card);

  if (faceDown) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative flex h-full w-full items-center justify-center gap-1 overflow-hidden rounded-lg border border-[#D4A853]/45 bg-gradient-to-b from-[#1D273B] via-[#161D2C] to-[#10141F] px-1 text-center shadow-[0_2px_8px_rgba(0,0,0,0.45),inset_0_0_10px_rgba(77,120,184,0.22)] transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 ${animClass}`}
      >
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(45deg, rgba(212,168,83,0.35) 0 1px, transparent 1px 6px)',
          }}
          aria-hidden="true"
        />
        <svg viewBox="0 0 48 48" className="relative z-10 h-3.5 w-3.5 shrink-0" aria-hidden="true">
          <polygon points="24,4 44,24 24,44 4,24" fill="none" stroke="#D4A853" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="5" fill="#4D78B8" stroke="#FFD561" strokeWidth="1.5" />
        </svg>
        <span className="relative z-10 truncate text-[8px] font-semibold tracking-wide text-[#CFE0FA]">
          Piège
        </span>
      </button>
    );
  }

  const shownAtk = effectiveAtk ?? card.atk ?? 0;
  const shownDef = effectiveDef ?? card.def ?? 0;
  const baseAtk = card.atk ?? shownAtk;
  const baseDef = card.def ?? shownDef;
  const atkBuffed = shownAtk > baseAtk;
  const atkNerfed = shownAtk < baseAtk;
  const defBuffed = shownDef > baseDef;
  const defNerfed = shownDef < baseDef;

  if (size === 'board') {
    const isDefense = posture === 'DEFENSE';
    return (
      <button
        type="button"
        disabled={guidedDimmed}
        onClick={onClick}
        style={
          !guidedDimmed && !selected && !guidedHighlight
            ? {
                boxShadow: isDefense
                  ? '0 4px 12px rgba(0,0,0,0.55), inset 0 0 14px rgba(59,130,196,0.25)'
                  : `0 4px 12px rgba(0,0,0,0.55), 0 0 10px ${aff.glowHex}`,
              }
            : undefined
        }
        className={`group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border p-1 text-left transition-all duration-150 active:scale-95 ${
          isDefense ? 'bg-gradient-to-b from-[#1A2433] via-[#151D28] to-[#10151D]' : surfaceClass
        } ${
          guidedHighlight
            ? 'border-[#FFD561] ring-2 ring-[#FFD561] shadow-[0_0_22px_rgba(255,213,97,0.65)] animate-pulse'
            : guidedDimmed
            ? 'pointer-events-none border-white/10 opacity-35'
            : selected
            ? '-translate-y-1 border-[#FFD561] ring-2 ring-[#D4A853]/90 shadow-[0_10px_20px_rgba(212,168,83,0.3)]'
            : isTargetable
            ? 'border-[#E85D2A] ring-2 ring-[#E85D2A]/95 shadow-[0_0_16px_rgba(232,93,42,0.55)] animate-pulse'
            : canAttack
            ? 'border-[#FF8C5A] shadow-[0_0_14px_rgba(232,93,42,0.48)] hover:-translate-y-0.5'
            : isDefense
            ? 'border-[#5FA2E3]/80 hover:-translate-y-0.5'
            : `${aff.borderClass} hover:-translate-y-0.5`
        } ${animClass}`}
      >
        {/* Liseré d'or / rareté pour Divinités & Ancêtres */}
        {isPrestige ? (
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
              card.family === 'DIVINITE'
                ? 'bg-gradient-to-r from-transparent via-[#FFD561] to-transparent'
                : 'bg-gradient-to-r from-transparent via-[#C792EA] to-transparent'
            }`}
            aria-hidden="true"
          />
        ) : null}

        {/* En-tête carte plateau */}
        <div className="relative z-10 flex items-center justify-between gap-0.5">
          <div className="flex min-w-0 items-center gap-0.5">
            {renderFamilyMark(card)}
            <span className="truncate font-display text-[9.5px] font-bold leading-tight text-[#F6EFE2]">
              {card.name}
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            {canEvolve ? (
              <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FFD561]/20">
                <Zap className="h-2.5 w-2.5 text-[#FFD561] animate-pulse" />
              </span>
            ) : null}
            {awakened ? <Sparkles className="h-2.5 w-2.5 text-[#FFD561]" /> : null}
          </div>
        </div>

        {/* Cadre illustration + indicateur de posture */}
        <div
          className={`relative my-0.5 flex-1 min-h-0 overflow-hidden rounded-lg border ${
            isDefense ? 'border-[#5FA2E3]/45' : 'border-[#D4A853]/25'
          }`}
        >
          <CardArt card={card} affinityOverride={activeAffinity} className="h-full w-full" />

          {/* Voile de garde subtil en posture Défense */}
          {isDefense ? (
            <div
              className="pointer-events-none absolute inset-0 border border-[#7CC0FF]/40 bg-gradient-to-t from-[#2B4C7E]/40 via-transparent to-[#7CC0FF]/10"
              aria-hidden="true"
            />
          ) : null}

          <div
            className={`absolute bottom-0.5 right-0.5 flex items-center gap-0.5 rounded-md border px-1 py-0.5 text-[7.5px] font-bold tracking-wide shadow ${
              isDefense
                ? 'border-[#7CC0FF]/55 bg-[#121D2B]/92 text-[#A7D5FF]'
                : 'border-[#FF8C5A]/55 bg-[#24130D]/92 text-[#FFB08A]'
            }`}
          >
            {isDefense ? (
              <>
                <Shield className="h-2 w-2 text-[#7CC0FF]" />
                <span>DEF</span>
              </>
            ) : (
              <>
                <Swords className="h-2 w-2 text-[#FF8C5A]" />
                <span>ATK</span>
              </>
            )}
          </div>
        </div>

        {/* Barre ATK / DEF bien lisible */}
        <div className="relative z-10 grid grid-cols-2 gap-0.5 font-mono-num text-[9.5px] font-bold leading-none">
          <div
            className={`flex items-center justify-center gap-0.5 rounded px-1 py-0.5 ${
              !isDefense
                ? 'bg-[#2C1812]/90 text-[#FF9B6A]'
                : 'bg-[#14100E]/60 text-[#B6A68E]'
            }`}
          >
            <Swords className="h-2 w-2 shrink-0 opacity-85" />
            <span className={atkBuffed ? 'text-[#AEE888]' : atkNerfed ? 'text-[#FF7362]' : ''}>
              {shownAtk}
            </span>
          </div>
          <div
            className={`flex items-center justify-center gap-0.5 rounded px-1 py-0.5 ${
              isDefense
                ? 'bg-[#152538]/95 text-[#8ACBFF]'
                : 'bg-[#14100E]/60 text-[#B6A68E]'
            }`}
          >
            <Shield className="h-2 w-2 shrink-0 opacity-85" />
            <span className={defBuffed ? 'text-[#AEE888]' : defNerfed ? 'text-[#FF7362]' : ''}>
              {shownDef}
            </span>
          </div>
        </div>
      </button>
    );
  }

  if (size === 'hand') {
    return (
      <button
        type="button"
        disabled={guidedDimmed}
        onClick={onClick}
        style={
          canPlay && !guidedDimmed
            ? {
                boxShadow: selected
                  ? `0 12px 24px rgba(0,0,0,0.65), 0 0 18px ${aff.glowHex}`
                  : `0 4px 12px rgba(0,0,0,0.45), 0 0 8px ${aff.glowHex}`,
              }
            : undefined
        }
        className={`relative flex h-[100px] w-[76px] shrink-0 flex-col justify-between overflow-hidden rounded-xl border p-1 text-left transition-all duration-150 active:scale-95 ${surfaceClass} ${
          guidedHighlight
            ? '-translate-y-2 border-[#FFD561] ring-2 ring-[#FFD561] shadow-[0_0_20px_rgba(255,213,97,0.65)] animate-pulse'
            : guidedDimmed
            ? 'pointer-events-none border-white/10 opacity-35'
            : selected
            ? '-translate-y-2.5 scale-[1.04] border-[#FFD561] ring-2 ring-[#D4A853]/90'
            : canPlay
            ? `${aff.borderClass} hover:-translate-y-1.5`
            : 'border-white/10 opacity-55'
        }`}
      >
        {/* Bandeau de prestige sur Divinité / Ancêtre */}
        {isPrestige ? (
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
              card.family === 'DIVINITE'
                ? 'bg-gradient-to-r from-transparent via-[#FFD561] to-transparent'
                : 'bg-gradient-to-r from-transparent via-[#C792EA] to-transparent'
            }`}
            aria-hidden="true"
          />
        ) : null}

        {/* Gemme de Souffle & Rôle/Affinité */}
        <div className="relative z-10 flex items-center justify-between gap-0.5 leading-none">
          <span className="inline-flex h-4 min-w-[18px] items-center justify-center gap-0.5 rounded-md border border-[#D4A853]/45 bg-[#120D0B]/95 px-1 font-mono-num text-[10px] font-extrabold text-[#FFD561] shadow-sm">
            <Flame className="h-2.5 w-2.5 text-[#E85D2A]" />
            {card.cost}
          </span>
          <div className="flex min-w-0 items-center gap-0.5">
            {renderFamilyMark(card)}
            <span className={`truncate text-[8px] font-bold ${aff.textClass}`}>
              {aff.label}
            </span>
          </div>
        </div>

        {/* Cadre illustration */}
        <div className="relative my-0.5 flex-1 min-h-0 w-full overflow-hidden rounded-lg border border-[#D4A853]/25">
          <CardArt card={card} className="h-full w-full" />
        </div>

        {/* Nom & Stats */}
        <div className="relative z-10">
          <p className="truncate font-display text-[9px] font-bold leading-tight text-[#F6EFE2]">
            {card.name}
          </p>
          {card.slotRole === 'COMBATTANT' ? (
            <div className="mt-0.5 flex items-center justify-between font-mono-num text-[8.5px] font-bold leading-none">
              <span className="text-[#FF9B6A]">{shownAtk}</span>
              <span className="text-white/25">/</span>
              <span className="text-[#8ACBFF]">{shownDef}</span>
            </div>
          ) : (
            <p className={`mt-0.5 truncate text-[8px] font-semibold leading-none ${aff.textClass}`}>
              {getRoleShort(card)}
            </p>
          )}
        </div>
      </button>
    );
  }

  if (size === 'mini') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border p-1.5 text-left transition-transform duration-150 hover:-translate-y-0.5 active:scale-95 ${surfaceClass} ${
          selected ? 'border-[#FFD561] ring-2 ring-[#D4A853]/85' : aff.borderClass
        }`}
      >
        {isPrestige ? (
          <div
            className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
              card.family === 'DIVINITE'
                ? 'bg-gradient-to-r from-transparent via-[#FFD561] to-transparent'
                : 'bg-gradient-to-r from-transparent via-[#C792EA] to-transparent'
            }`}
            aria-hidden="true"
          />
        ) : null}

        <div className="flex items-center justify-between text-[10px]">
          <span className="inline-flex items-center gap-0.5 rounded-md border border-[#D4A853]/35 bg-[#120D0B]/90 px-1 py-0.5 font-mono-num font-bold text-[#FFD561]">
            <Flame className="h-2.5 w-2.5 text-[#E85D2A]" />
            {card.cost}
          </span>
          {inDeckCount !== undefined && inDeckCount > 0 ? (
            <span className="font-mono-num text-[10px] font-bold text-[#9AB87A]">
              ×{inDeckCount}
            </span>
          ) : (
            <span className={`inline-flex items-center gap-0.5 truncate text-[9px] font-semibold ${aff.textClass}`}>
              {renderFamilyMark(card)}
              {aff.label}
            </span>
          )}
        </div>

        <div className="my-1 flex-1 min-h-0 w-full overflow-hidden rounded-lg border border-[#D4A853]/20">
          <CardArt card={card} className="h-full w-full" />
        </div>

        <div>
          <p className="truncate font-display text-[10px] font-bold text-[#F6EFE2]">
            {card.name}
          </p>
          <p className="truncate font-mono-num text-[9px] text-[#B6A68E]">
            {card.slotRole === 'COMBATTANT'
              ? `${shownAtk} / ${shownDef}`
              : `${FAMILY_LABELS[card.family]} · ${getRoleShort(card)}`}
          </p>
        </div>
      </button>
    );
  }

  return (
    <div
      onClick={onClick}
      className={`relative flex flex-col justify-between overflow-hidden rounded-2xl border p-3 text-left ${surfaceClass} ${aff.borderClass}`}
    >
      {isPrestige ? (
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${
            card.family === 'DIVINITE'
              ? 'bg-gradient-to-r from-transparent via-[#FFD561] to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#C792EA] to-transparent'
          }`}
          aria-hidden="true"
        />
      ) : null}

      <div className="flex items-center justify-between gap-2 text-xs text-[#B6A68E]">
        <span className={`inline-flex items-center gap-1 font-semibold ${aff.textClass}`}>
          {renderFamilyMark(card)}
          {FAMILY_LABELS[card.family]}
        </span>
        <span>· {aff.label}</span>
        {card.slotRole === 'COMBATTANT' ? (
          <span className="font-mono-num text-[11px] font-bold text-[#F2E8D5]">
            · {shownAtk}/{shownDef}
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-1 rounded-md border border-[#D4A853]/40 bg-[#120D0B]/85 px-1.5 py-0.5 font-mono-num font-bold text-[#FFD561]">
          <Flame className="h-3.5 w-3.5 text-[#E85D2A]" />
          {card.cost}
        </span>
      </div>
      <h3 className="mt-1 font-display text-base font-bold text-[#F6EFE2]">{card.name}</h3>
      <div className="mt-2 h-24 w-full overflow-hidden rounded-xl border border-[#D4A853]/25">
        <CardArt card={card} className="h-full w-full" />
      </div>
      <p className="mt-2 text-xs leading-snug text-[#F2E8D5]/90">{card.effectSummary}</p>
    </div>
  );
};
