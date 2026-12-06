import React from 'react';
import { Flame, Shield, Sparkles, Swords, Zap } from 'lucide-react';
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

  if (faceDown) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative flex h-full w-full items-center justify-center gap-1 rounded-lg border border-[#4D78B8]/55 bg-gradient-to-b from-[#1C2535] to-[#121720] px-1 text-center shadow-sm active:scale-95 ${animClass}`}
      >
        <svg viewBox="0 0 48 48" className="h-3.5 w-3.5 shrink-0 opacity-85" aria-hidden="true">
          <polygon points="24,4 44,24 24,44 4,24" fill="none" stroke="#D4A853" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="5" fill="#4D78B8" stroke="#D4A853" strokeWidth="1.5" />
        </svg>
        <span className="truncate text-[8px] font-semibold text-[#B9CCE8]">Piège</span>
      </button>
    );
  }

  const shownAtk = effectiveAtk ?? card.atk ?? 0;
  const shownDef = effectiveDef ?? card.def ?? 0;

  if (size === 'board') {
    const isDefense = posture === 'DEFENSE';
    return (
      <button
        type="button"
        disabled={guidedDimmed}
        onClick={onClick}
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border bg-[#221915] p-1 text-left transition-transform duration-150 active:scale-95 ${
          guidedHighlight
            ? 'border-[#FFD561] ring-2 ring-[#FFD561] shadow-[0_0_20px_rgba(255,213,97,0.55)] animate-pulse'
            : guidedDimmed
            ? 'border-white/10 opacity-35 pointer-events-none'
            : selected
            ? 'border-[#D4A853] ring-2 ring-[#D4A853]/85 -translate-y-0.5'
            : isTargetable
            ? 'border-[#C85A32] ring-2 ring-[#C85A32]/90 animate-pulse'
            : canAttack
            ? 'border-[#E85D2A] shadow-[0_0_12px_rgba(232,93,42,0.4)]'
            : isDefense
            ? 'border-[#3B82C4]/75 bg-[#17202B]'
            : aff.borderClass
        } ${animClass}`}
      >
        <div className="flex items-center justify-between gap-0.5">
          <span className="truncate font-display text-[9px] font-semibold leading-tight text-[#F2E8D5]">
            {card.name}
          </span>
          <div className="flex shrink-0 items-center gap-0.5">
            {canEvolve ? <Zap className="h-2.5 w-2.5 text-[#FFD561] animate-pulse" /> : null}
            {awakened ? <Sparkles className="h-2.5 w-2.5 text-[#D4A853]" /> : null}
          </div>
        </div>

        <div className="relative my-0.5 flex-1 min-h-0 overflow-hidden rounded-md border border-white/10">
          <CardArt card={card} affinityOverride={activeAffinity} className="h-full w-full" />
          <div className="absolute bottom-0.5 right-0.5 flex items-center gap-0.5 rounded bg-[#14100E]/90 px-1 py-0.5 text-[8px] font-semibold text-[#F2E8D5]">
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

        <div className="flex items-center justify-between font-mono-num text-[9px] font-bold leading-none">
          <span className={isDefense ? 'text-[#B6A68E]' : 'text-[#FF8C5A]'}>{shownAtk}</span>
          <span className="text-white/20">/</span>
          <span className={isDefense ? 'text-[#7CC0FF]' : 'text-[#B6A68E]'}>{shownDef}</span>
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
        className={`relative flex h-[96px] w-[72px] shrink-0 flex-col justify-between overflow-hidden rounded-xl border bg-[#241B17] p-1 text-left transition-transform duration-150 active:scale-95 ${
          guidedHighlight
            ? 'border-[#FFD561] -translate-y-1.5 ring-2 ring-[#FFD561] shadow-[0_0_18px_rgba(255,213,97,0.55)] animate-pulse'
            : guidedDimmed
            ? 'border-white/10 opacity-35 pointer-events-none'
            : selected
            ? 'border-[#D4A853] -translate-y-1.5 ring-2 ring-[#D4A853]/80 shadow-lg'
            : canPlay
            ? `${aff.borderClass} shadow-md`
            : 'border-white/10 opacity-55'
        }`}
      >
        <div className="flex items-center justify-between gap-0.5 leading-none">
          <span className="inline-flex items-center gap-0.5 font-mono-num text-[10px] font-bold text-[#D4A853]">
            <Flame className="h-2.5 w-2.5 text-[#C85A32]" />
            {card.cost}
          </span>
          <span className={`truncate text-[8px] font-semibold ${aff.textClass}`}>
            {aff.label}
          </span>
        </div>

        <div className="relative my-0.5 flex-1 min-h-0 w-full overflow-hidden rounded-md border border-white/10">
          <CardArt card={card} className="h-full w-full" />
        </div>

        <div>
          <p className="truncate font-display text-[9px] font-semibold leading-tight text-[#F2E8D5]">
            {card.name}
          </p>
          {card.slotRole === 'COMBATTANT' ? (
            <p className="font-mono-num text-[8px] leading-tight text-[#B6A68E]">
              {shownAtk}/{shownDef}
            </p>
          ) : (
            <p className={`truncate text-[8px] leading-tight ${aff.textClass}`}>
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
        className={`relative flex h-full w-full flex-col justify-between overflow-hidden rounded-xl border bg-[#241B17] p-1.5 text-left active:scale-95 ${
          selected ? 'border-[#D4A853] ring-2 ring-[#D4A853]/75' : aff.borderClass
        }`}
      >
        <div className="flex items-center justify-between text-[10px]">
          <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-[#D4A853]">
            <Flame className="h-2.5 w-2.5 text-[#C85A32]" />
            {card.cost}
          </span>
          {inDeckCount !== undefined && inDeckCount > 0 ? (
            <span className="font-mono-num text-[10px] font-bold text-[#9AB87A]">
              ×{inDeckCount}
            </span>
          ) : (
            <span className={`truncate text-[9px] font-medium ${aff.textClass}`}>
              {aff.label}
            </span>
          )}
        </div>

        <div className="my-1 flex-1 min-h-0 w-full overflow-hidden rounded-lg border border-white/10">
          <CardArt card={card} className="h-full w-full" />
        </div>

        <div>
          <p className="truncate font-display text-[10px] font-bold text-[#F2E8D5]">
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
      className={`flex flex-col justify-between overflow-hidden rounded-2xl border bg-[#241B17] p-3 text-left ${aff.borderClass}`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-[#B6A68E]">
        <span className={aff.textClass}>{FAMILY_LABELS[card.family]}</span>
        <span>· {aff.label}</span>
        {card.slotRole === 'COMBATTANT' ? (
          <span className="font-mono-num text-[11px] font-semibold text-[#F2E8D5]">
            · {shownAtk}/{shownDef}
          </span>
        ) : null}
        <span className="ml-auto flex items-center gap-1 font-mono-num font-bold text-[#D4A853]">
          <Flame className="h-3.5 w-3.5 text-[#C85A32]" />
          {card.cost}
        </span>
      </div>
      <h3 className="mt-1 font-display text-base font-bold text-[#F2E8D5]">{card.name}</h3>
      <div className="mt-2 h-24 w-full overflow-hidden rounded-xl border border-white/10">
        <CardArt card={card} className="h-full w-full" />
      </div>
      <p className="mt-2 text-xs leading-snug text-[#F2E8D5]/90">{card.effectSummary}</p>
    </div>
  );
};
