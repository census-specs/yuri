import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Crown,
  Flame,
  Gem,
  Ghost,
  Heart,
  HelpCircle,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AFFINITY_META, FAMILY_LABELS } from '../data/affinities';
import { ASSETS, CARD_MAP } from '../data/cards';
import {
  AttackVisualInfo,
  EngineActionOutcome,
  activateAncestorFromGraveyard,
  activateSupport,
  advancePhase,
  canEvolveFighter,
  declareAttack,
  dismissRandomEvent,
  evolveFighter,
  getActiveTutorialStep,
  getEffectiveBreathCost,
  getEffectiveStats,
  playCardFromHand,
  runAiSingleStep,
  toggleFighterPosture,
} from '../engine/duelEngine';
import { getGuidedTutorialDirective } from '../engine/guidedTutorial';
import { Affinity, DuelState, Posture, ShakeIntensity, TutorialStep, VisualVfx } from '../types/yori';
import {
  playCardSnapSound,
  playDrumSound,
  playSealChimeSound,
  playVictoryFanfare,
  triggerHaptic,
} from '../utils/feedback';
import { CardArt, renderAffinitySymbol } from './CardArt';
import { CardView } from './CardView';

interface DuelArenaProps {
  initialState: DuelState;
  tutorialSteps: TutorialStep[];
  audioEnabled: boolean;
  hapticsEnabled: boolean;
  onDuelFinished: (winner: 'player' | 'ai') => void;
  onRestartDuel: () => void;
  onExitDuel: () => void;
}

type PendingAction =
  | { type: 'NONE' }
  | {
      type: 'SACRIFICE_FIGHTERS';
      handIndex: number;
      cardId: string;
      posture: Posture;
      requiredCount: number;
      selectedSlots: number[];
    };

type SlotAnimMap = Record<string, string>;

interface StrikeOverlayState {
  key: number;
  info: AttackVisualInfo;
  fromX: string;
  fromY: string;
  toX: string;
  toY: string;
}

interface CenterDamageState {
  key: number;
  outcomeText: string;
  subLabel: string;
  isDamage: boolean;
  isCounter: boolean;
  isBlocked: boolean;
  affinity: Affinity;
  affinityColor: string;
  elementalRelation: AttackVisualInfo['elementalRelation'];
  elementalPercentDelta: number;
  impactTier: AttackVisualInfo['impactTier'];
}

interface DrawAnimState {
  key: number;
  side: 'player' | 'ai';
  cardId: string | null;
  cardUid: string | null;
}

const LANE_X = ['18%', '50%', '82%'] as const;

const AMBIENT_MOTES = [
  { left: '12%', top: '36%', dx: '12px', dur: '6.5s', delay: '0s', size: 3 },
  { left: '28%', top: '62%', dx: '-10px', dur: '7.4s', delay: '1.1s', size: 2.5 },
  { left: '48%', top: '48%', dx: '16px', dur: '8.2s', delay: '0.4s', size: 3.5 },
  { left: '66%', top: '58%', dx: '-14px', dur: '6.9s', delay: '2.2s', size: 2.5 },
  { left: '84%', top: '42%', dx: '10px', dur: '7.8s', delay: '1.6s', size: 3 },
  { left: '38%', top: '26%', dx: '-8px', dur: '8.6s', delay: '2.8s', size: 2.5 },
  { left: '72%', top: '72%', dx: '14px', dur: '7.1s', delay: '0.8s', size: 3 },
];

function buildLightningPoints(fromX: string, fromY: string, toX: string, toY: string): string {
  const fx = parseFloat(fromX);
  const fy = parseFloat(fromY);
  const tx = parseFloat(toX);
  const ty = parseFloat(toY);
  const mx1 = fx + (tx - fx) * 0.28 + (fx <= 50 ? 6 : -6);
  const my1 = fy + (ty - fy) * 0.28;
  const mx2 = fx + (tx - fx) * 0.56 - (fx <= 50 ? 7 : -7);
  const my2 = fy + (ty - fy) * 0.56;
  const mx3 = fx + (tx - fx) * 0.8 + (fx <= 50 ? 4 : -4);
  const my3 = fy + (ty - fy) * 0.8;
  return `${fx},${fy} ${mx1},${my1} ${mx2},${my2} ${mx3},${my3} ${tx},${ty}`;
}

export const DuelArena: React.FC<DuelArenaProps> = ({
  initialState,
  tutorialSteps,
  audioEnabled,
  hapticsEnabled,
  onDuelFinished,
  onRestartDuel,
  onExitDuel,
}) => {
  const [duel, setDuel] = useState<DuelState>(initialState);
  const duelRef = useRef<DuelState>(initialState);
  duelRef.current = duel;

  const [selectedHandIndex, setSelectedHandIndex] = useState<number | null>(null);
  const [inspectedCardId, setInspectedCardId] = useState<string | null>(null);
  const [selectedBoardFighterSlot, setSelectedBoardFighterSlot] = useState<number | null>(null);
  const [selectedBoardSupportSlot, setSelectedBoardSupportSlot] = useState<number | null>(null);
  const [selectedAttackerSlot, setSelectedAttackerSlot] = useState<number | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>({ type: 'NONE' });
  const [showLogSheet, setShowLogSheet] = useState(false);
  const [realmModalSide, setRealmModalSide] = useState<'player' | 'ai' | null>(null);

  const [shake, setShake] = useState<{ intensity: ShakeIntensity; key: number }>({
    intensity: 'none',
    key: 0,
  });
  const [vfxList, setVfxList] = useState<VisualVfx[]>([]);
  const [slotAnims, setSlotAnims] = useState<SlotAnimMap>({});
  const [trapBanner, setTrapBanner] = useState<string | null>(null);
  const [phaseBanner, setPhaseBanner] = useState<{ text: string; accent?: string; key: number } | null>(null);
  const [strikeOverlay, setStrikeOverlay] = useState<StrikeOverlayState | null>(null);
  const [centerDamage, setCenterDamage] = useState<CenterDamageState | null>(null);
  const [drawAnim, setDrawAnim] = useState<DrawAnimState | null>(null);
  const [ancestorPulseSide, setAncestorPulseSide] = useState<'player' | 'ai' | null>(null);
  const [acknowledgedBriefingIds, setAcknowledgedBriefingIds] = useState<string[]>([]);
  const lastStepDelayRef = useRef<number>(680);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    setDuel(initialState);
    duelRef.current = initialState;
    setSelectedHandIndex(null);
    setInspectedCardId(null);
    setSelectedBoardFighterSlot(null);
    setSelectedBoardSupportSlot(null);
    setSelectedAttackerSlot(null);
    setPendingAction({ type: 'NONE' });
    setShowLogSheet(false);
    setRealmModalSide(null);
    setVfxList([]);
    setSlotAnims({});
    setTrapBanner(null);
    setStrikeOverlay(null);
    setCenterDamage(null);
    setDrawAnim(null);
    setAncestorPulseSide(null);
    setAcknowledgedBriefingIds([]);
    lastStepDelayRef.current = 680;
    setPhaseBanner({ text: 'Que le Duel Commence !', accent: '#D4A853', key: Date.now() });
    const pt = window.setTimeout(() => setPhaseBanner(null), 1050);
    timersRef.current.push(pt);
  }, [initialState]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerSlotAnim = useCallback((key: string, animClass: string, durationMs = 450) => {
    setSlotAnims((prev) => ({ ...prev, [key]: animClass }));
    const t = window.setTimeout(() => {
      setSlotAnims((prev) => {
        if (prev[key] !== animClass) return prev;
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }, durationMs);
    timersRef.current.push(t);
  }, []);

  const applyOutcome = useCallback(
    (outcome: EngineActionOutcome) => {
      const prev = duelRef.current;
      const next = outcome.state;

      // Pioche animée des deux côtés : on identifie précisément la carte qui vient d'entrer en main.
      (['player', 'ai'] as const).forEach((side) => {
        const didDraw =
          next[side].deck.length < prev[side].deck.length &&
          next[side].hand.length > prev[side].hand.length;
        if (!didDraw) return;
        const drawnCard =
          next[side].hand.find((card) => !prev[side].hand.some((oldCard) => oldCard.uid === card.uid)) ??
          next[side].hand[next[side].hand.length - 1];
        const dKey = Date.now() + (side === 'player' ? 11 : 17);
        setDrawAnim({
          key: dKey,
          side,
          cardId: drawnCard?.cardId ?? null,
          cardUid: drawnCard?.uid ?? null,
        });
        const dt = window.setTimeout(() => {
          setDrawAnim((current) => (current?.key === dKey ? null : current));
        }, 1580);
        timersRef.current.push(dt);
      });

      // Impulsion Monde des Ancêtres si une carte rejoint/quitte ou un Ancêtre agit
      if (
        next.player.ancestorsWorld.length !== prev.player.ancestorsWorld.length ||
        next.player.usedAncestorUids.length !== prev.player.usedAncestorUids.length
      ) {
        setAncestorPulseSide('player');
        const at = window.setTimeout(() => setAncestorPulseSide(null), 820);
        timersRef.current.push(at);
      } else if (
        next.ai.ancestorsWorld.length !== prev.ai.ancestorsWorld.length ||
        next.ai.usedAncestorUids.length !== prev.ai.usedAncestorUids.length
      ) {
        setAncestorPulseSide('ai');
        const at = window.setTimeout(() => setAncestorPulseSide(null), 820);
        timersRef.current.push(at);
      }

      (['player', 'ai'] as const).forEach((side) => {
        for (let i = 0; i < 3; i += 1) {
          const prevF = prev[side].fighters[i];
          const nextF = next[side].fighters[i];

          if (nextF && (!prevF || prevF.uid !== nextF.uid)) {
            triggerSlotAnim(`${side}_f_${i}`, 'animate-card-summon', 1260);
          } else if (prevF && nextF && prevF.uid === nextF.uid) {
            if (prevF.cardId !== nextF.cardId) {
              triggerSlotAnim(`${side}_f_${i}`, 'animate-evolution-burst', 760);
            } else if (prevF.posture !== nextF.posture) {
              triggerSlotAnim(`${side}_f_${i}`, 'animate-posture-shift', 280);
            } else if (!prevF.hasAttackedThisTurn && nextF.hasAttackedThisTurn) {
              triggerSlotAnim(
                `${side}_f_${i}`,
                side === 'player' ? 'animate-attack-up' : 'animate-attack-down',
                400
              );
            } else if (
              nextF.currentAtk < prevF.currentAtk ||
              nextF.currentDef < prevF.currentDef
            ) {
              triggerSlotAnim(`${side}_f_${i}`, 'animate-hit-recoil', 380);
            }
          }
        }

        for (let i = 0; i < 2; i += 1) {
          if (!prev[side].traps[i] && next[side].traps[i]) {
            triggerSlotAnim(`${side}_t_${i}`, 'animate-seal-set', 300);
          }
        }
      });

      outcome.vfx.forEach((v) => {
        if (v.kind === 'SLASH' && v.slotIndex !== undefined && v.targetSide !== 'center') {
          triggerSlotAnim(`${v.targetSide}_f_${v.slotIndex}`, 'animate-hit-recoil', 380);
        }
      });

      if (outcome.attackInfo) {
        const info = outcome.attackInfo;
        const fromX = LANE_X[info.attackerSlot] ?? '50%';
        const fromY = info.attackerSide === 'player' ? '58%' : '27%';
        const targetSide = info.attackerSide === 'player' ? 'ai' : 'player';
        const toX = info.targetSlot !== null ? LANE_X[info.targetSlot] ?? '50%' : '50%';
        const toY =
          info.targetSlot !== null
            ? targetSide === 'ai'
              ? '27%'
              : '58%'
            : targetSide === 'ai'
            ? '6%'
            : '75%';

        const strikeKey = Date.now() + Math.floor(Math.random() * 1000);
        setStrikeOverlay({ key: strikeKey, info, fromX, fromY, toX, toY });
        lastStepDelayRef.current = 2420;

        const clearStrike = window.setTimeout(() => {
          setStrikeOverlay((curr) => (curr?.key === strikeKey ? null : curr));
        }, 1940);
        timersRef.current.push(clearStrike);

        const affHex = AFFINITY_META[info.attackerAffinity].colorHex;
        const impactTimer = window.setTimeout(() => {
          const dmgKey = Date.now() + Math.floor(Math.random() * 1000);
          setCenterDamage({
            key: dmgKey,
            outcomeText: info.outcomeText,
            subLabel: info.subLabel,
            isDamage: info.damageAmount > 0,
            isCounter: info.damagedSide === info.attackerSide && info.damageAmount > 0,
            isBlocked: Boolean(info.blockedByDefense),
            affinity: info.attackerAffinity,
            affinityColor: affHex,
            elementalRelation: info.elementalRelation,
            elementalPercentDelta: info.elementalPercentDelta,
            impactTier: info.impactTier,
          });
          setShake((p) => ({
            intensity: outcome.shake === 'none' ? 'medium' : outcome.shake,
            key: p.key + 1,
          }));

          const clearDmg = window.setTimeout(() => {
            setCenterDamage((curr) => (curr?.key === dmgKey ? null : curr));
          }, 1320);
          const clearShake = window.setTimeout(() => {
            setShake((p) => ({ ...p, intensity: 'none' }));
          }, 560);
          timersRef.current.push(clearDmg, clearShake);
        }, 1030);
        timersRef.current.push(impactTimer);
      } else {
        lastStepDelayRef.current = 680;
        if (outcome.shake !== 'none') {
          setShake((p) => ({ intensity: outcome.shake, key: p.key + 1 }));
          const t = window.setTimeout(() => {
            setShake((p) => ({ ...p, intensity: 'none' }));
          }, 500);
          timersRef.current.push(t);
        }
      }

      if (next.activeSide !== prev.activeSide) {
        const label =
          next.activeSide === 'player'
            ? `Tour ${next.turn} · À vous d’agir`
            : `Tour de ${next.ai.name}`;
        setPhaseBanner({
          text: label,
          accent: next.activeSide === 'player' ? '#D4A853' : '#E38562',
          key: Date.now(),
        });
        const pt = window.setTimeout(() => setPhaseBanner(null), 980);
        timersRef.current.push(pt);
      } else if (next.phase !== prev.phase && next.activeSide === 'player') {
        const label = next.phase === 'COMBAT' ? 'Phase de Combat' : 'Phase d’Action';
        setPhaseBanner({
          text: label,
          accent: next.phase === 'COMBAT' ? '#FF8C5A' : '#D4A853',
          key: Date.now(),
        });
        const pt = window.setTimeout(() => setPhaseBanner(null), 860);
        timersRef.current.push(pt);
      }

      setDuel(next);

      if (outcome.sound === 'card') playCardSnapSound(audioEnabled);
      else if (outcome.sound === 'drum_light') playDrumSound('light', audioEnabled);
      else if (outcome.sound === 'drum_medium') playDrumSound('medium', audioEnabled);
      else if (outcome.sound === 'drum_heavy') playDrumSound('heavy', audioEnabled);
      else if (outcome.sound === 'seal') playSealChimeSound(audioEnabled);
      else if (outcome.sound === 'victory') playVictoryFanfare(audioEnabled);

      if (outcome.haptic !== 'none') {
        triggerHaptic(outcome.haptic, hapticsEnabled);
      }

      if (outcome.vfx.length > 0) {
        setVfxList((p) => [...p, ...outcome.vfx]);
        const trapVfx = outcome.vfx.find((v) => v.kind === 'TRAP_FLASH');
        if (trapVfx?.label) {
          setTrapBanner(`Piège déclenché : ${trapVfx.label}`);
          const st = window.setTimeout(() => setTrapBanner(null), 1400);
          timersRef.current.push(st);
        }
        const vt = window.setTimeout(() => {
          const ids = new Set(outcome.vfx.map((v) => v.id));
          setVfxList((p) => p.filter((item) => !ids.has(item.id)));
        }, 1020);
        timersRef.current.push(vt);
      }
    },
    [audioEnabled, hapticsEnabled, triggerSlotAnim]
  );

  useEffect(() => {
    if (duel.winner || duel.activeSide !== 'ai') return;
    const delay = lastStepDelayRef.current;
    const timer = window.setTimeout(() => {
      const outcome = runAiSingleStep(duel);
      applyOutcome(outcome);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [duel, applyOutcome]);

  const guidedDirective = useMemo(() => getGuidedTutorialDirective(duel), [duel]);
  const activeBriefing = useMemo(() => {
    if (!guidedDirective?.briefing) return null;
    if (acknowledgedBriefingIds.includes(guidedDirective.id)) return null;
    if (strikeOverlay || centerDamage || duel.winner) return null;
    return { id: guidedDirective.id, ...guidedDirective.briefing };
  }, [guidedDirective, acknowledgedBriefingIds, strikeOverlay, centerDamage, duel.winner]);

  const activeTutorial = useMemo(
    () => (duel.tutorialEnabled ? null : getActiveTutorialStep(duel, tutorialSteps)),
    [duel, tutorialSteps]
  );

  const selectedHandCard = useMemo(() => {
    if (selectedHandIndex === null) return null;
    const inst = duel.player.hand[selectedHandIndex];
    return inst ? { idx: selectedHandIndex, inst, def: CARD_MAP[inst.cardId] } : null;
  }, [duel.player.hand, selectedHandIndex]);

  const sheetCard = useMemo(() => {
    if (selectedHandCard) return selectedHandCard.def;
    if (inspectedCardId && CARD_MAP[inspectedCardId]) return CARD_MAP[inspectedCardId];
    return null;
  }, [selectedHandCard, inspectedCardId]);

  const isPlayerTurn = duel.activeSide === 'player' && !duel.winner;
  const playerFighterCount = duel.player.fighters.filter(Boolean).length;
  const playerHasEmptyFighterSlot = duel.player.fighters.some((s) => s === null);
  const playerHasEmptySupportSlot = duel.player.supports.some((s) => s === null);
  const playerHasEmptyTrapSlot = duel.player.traps.some((s) => s === null);
  const aiHasAnyFighter = duel.ai.fighters.some((s) => s !== null);

  const clearSelections = () => {
    setSelectedHandIndex(null);
    setInspectedCardId(null);
    setSelectedBoardFighterSlot(null);
    setSelectedBoardSupportSlot(null);
    setSelectedAttackerSlot(null);
    setPendingAction({ type: 'NONE' });
  };

  const handlePlayFromHand = (posture: Posture = 'ATTAQUE', withSacrifice = false) => {
    if (!selectedHandCard || !isPlayerTurn || duel.phase !== 'ACTION') return;
    const def = selectedHandCard.def;

    if (withSacrifice) {
      const reqCount = Math.max(1, def.requiresSacrificeCount ?? 1);
      if (playerFighterCount < reqCount) return;
      setPendingAction({
        type: 'SACRIFICE_FIGHTERS',
        handIndex: selectedHandCard.idx,
        cardId: def.id,
        posture,
        requiredCount: reqCount,
        selectedSlots: [],
      });
      setSelectedHandIndex(null);
      setInspectedCardId(null);
      return;
    }

    const outcome = playCardFromHand({
      state: duel,
      side: 'player',
      handIndex: selectedHandCard.idx,
      posture,
    });
    applyOutcome(outcome);
    clearSelections();
  };

  const handleClickPlayerFighterSlot = (slotIdx: number) => {
    const fighter = duel.player.fighters[slotIdx];
    if (!fighter) return;

    if (pendingAction.type === 'SACRIFICE_FIGHTERS') {
      if (
        guidedDirective?.target.kind === 'SACRIFICE_SUMMON' &&
        !guidedDirective.target.sacrificeSlots.includes(slotIdx)
      ) {
        return;
      }
      const already = pendingAction.selectedSlots.includes(slotIdx);
      const nextSelected = already
        ? pendingAction.selectedSlots.filter((s) => s !== slotIdx)
        : [...pendingAction.selectedSlots, slotIdx];

      if (nextSelected.length >= pendingAction.requiredCount) {
        const outcome = playCardFromHand({
          state: duel,
          side: 'player',
          handIndex: pendingAction.handIndex,
          slotIndex: nextSelected[0],
          posture: pendingAction.posture,
          sacrificeFighterSlots: nextSelected,
        });
        applyOutcome(outcome);
        clearSelections();
      } else {
        setPendingAction({ ...pendingAction, selectedSlots: nextSelected });
      }
      return;
    }

    if (guidedDirective) {
      if (guidedDirective.target.kind === 'EVOLVE_FIGHTER') {
        if (slotIdx !== guidedDirective.target.slotIndex) return;
      } else if (
        guidedDirective.target.kind === 'ATTACK_DIRECT' ||
        guidedDirective.target.kind === 'ATTACK_FIGHTER'
      ) {
        if (slotIdx !== guidedDirective.target.attackerSlot) return;
      } else {
        return;
      }
    }

    if (isPlayerTurn && duel.phase === 'COMBAT') {
      if (fighter.posture === 'ATTAQUE' && !fighter.hasAttackedThisTurn) {
        setSelectedAttackerSlot((prev) => (prev === slotIdx ? null : slotIdx));
        setSelectedBoardFighterSlot(null);
        setSelectedBoardSupportSlot(null);
        setSelectedHandIndex(null);
        setInspectedCardId(null);
        return;
      }
    }

    setSelectedHandIndex(null);
    setSelectedBoardSupportSlot(null);
    setSelectedBoardFighterSlot(slotIdx);
    setInspectedCardId(fighter.cardId);
  };

  const handleClickAiFighterSlot = (slotIdx: number) => {
    const target = duel.ai.fighters[slotIdx];
    if (!target) return;

    if (guidedDirective) {
      if (
        guidedDirective.target.kind !== 'ATTACK_FIGHTER' ||
        slotIdx !== guidedDirective.target.targetSlot ||
        selectedAttackerSlot !== guidedDirective.target.attackerSlot
      ) {
        return;
      }
    }

    if (isPlayerTurn && duel.phase === 'COMBAT' && selectedAttackerSlot !== null) {
      const outcome = declareAttack({
        state: duel,
        attackerSide: 'player',
        attackerSlot: selectedAttackerSlot,
        targetSlot: slotIdx,
      });
      applyOutcome(outcome);
      setSelectedAttackerSlot(null);
      return;
    }

    setSelectedHandIndex(null);
    setSelectedBoardFighterSlot(null);
    setSelectedBoardSupportSlot(null);
    setInspectedCardId(target.cardId);
  };

  const handleDirectAttack = () => {
    if (!isPlayerTurn || duel.phase !== 'COMBAT' || selectedAttackerSlot === null) return;
    if (
      guidedDirective &&
      (guidedDirective.target.kind !== 'ATTACK_DIRECT' ||
        selectedAttackerSlot !== guidedDirective.target.attackerSlot)
    ) {
      return;
    }
    const attacker = duel.player.fighters[selectedAttackerSlot];
    const attackerDef = attacker ? CARD_MAP[attacker.cardId] : null;
    if (aiHasAnyFighter && !attackerDef?.canDirectAttack) return;

    const outcome = declareAttack({
      state: duel,
      attackerSide: 'player',
      attackerSlot: selectedAttackerSlot,
      targetSlot: null,
    });
    applyOutcome(outcome);
    setSelectedAttackerSlot(null);
  };

  const handleAdvancePhase = () => {
    if (!isPlayerTurn) return;
    if (guidedDirective && guidedDirective.target.kind !== 'ADVANCE_PHASE') return;
    clearSelections();
    const outcome = advancePhase(duel);
    applyOutcome(outcome);
  };

  const shakeClass =
    shake.intensity === 'heavy'
      ? 'animate-shake-heavy'
      : shake.intensity === 'medium'
      ? 'animate-shake-medium'
      : shake.intensity === 'light'
      ? 'animate-shake-light'
      : '';

  const renderVfxFor = (side: 'player' | 'ai' | 'center', slotIndex?: number) => {
    const matches = vfxList.filter(
      (v) =>
        v.targetSide === side &&
        (slotIndex === undefined ? v.slotIndex === undefined : v.slotIndex === slotIndex)
    );
    if (matches.length === 0) return null;

    return (
      <div className="pointer-events-none absolute inset-0 z-30 overflow-visible">
        {matches.map((v) => {
          const affColor = v.affinity ? AFFINITY_META[v.affinity].colorHex : '#D4A853';

          if (v.kind === 'SHIELD_BLOCK') {
            return (
              <div
                key={v.id}
                className="animate-shield-block absolute left-1/2 top-1/2 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#7CC0FF] bg-[#3B82C4]/25 shadow-[0_0_24px_rgba(124,192,255,0.65)]"
              >
                <Shield className="h-8 w-8 text-[#B9E2FF]" />
              </div>
            );
          }

          if (v.kind === 'SHATTER') {
            return (
              <div
                key={v.id}
                style={{
                  borderColor: affColor,
                  boxShadow: `0 0 24px ${affColor}`,
                }}
                className="animate-shatter-burst absolute left-1/2 top-1/2 h-16 w-16 rounded-lg border-2 border-dashed bg-white/15"
              />
            );
          }

          if (v.kind === 'SHOCKWAVE' || v.kind === 'EVOLUTION' || v.kind === 'EVENT') {
            return (
              <div
                key={v.id}
                style={{
                  borderColor: v.kind === 'EVOLUTION' ? '#FFD561' : affColor,
                  backgroundColor: `${affColor}2E`,
                  boxShadow: `0 0 26px ${affColor}70`,
                }}
                className="animate-shockwave absolute left-1/2 top-1/2 h-16 w-16 rounded-full border-2"
              />
            );
          }

          if (v.kind === 'SUPPORT' || v.kind === 'ARTIFACT' || v.kind === 'ANCESTOR') {
            return (
              <div
                key={v.id}
                style={{
                  borderColor: affColor,
                  backgroundColor: `${affColor}26`,
                }}
                className="animate-shockwave absolute left-1/2 top-1/2 h-12 w-12 rounded-full border-2"
              />
            );
          }

          if (v.kind === 'SLASH') {
            return (
              <div
                key={v.id}
                style={{
                  boxShadow: `0 0 22px ${affColor}`,
                  backgroundImage: `linear-gradient(90deg, transparent, ${affColor}, #FFF4D9)`,
                }}
                className="animate-slash absolute left-1/2 top-1/2 h-2.5 w-24 rounded-full"
              />
            );
          }

          if (v.kind === 'TRAP_FLASH') {
            return (
              <div
                key={v.id}
                className="animate-shockwave absolute left-1/2 top-1/2 h-16 w-16 rounded-full border-2 border-[#7CC0FF] bg-[#3B82C4]/35"
              />
            );
          }

          return (
            <div
              key={v.id}
              className={`animate-float-damage absolute left-1/2 top-1/3 rounded-md border px-2 py-0.5 font-mono-num text-xs font-bold shadow-lg ${
                v.kind === 'HEAL'
                  ? 'border-[#9AB87A]/50 bg-[#18291A]/95 text-[#AEE888]'
                  : v.kind === 'BREATH'
                  ? 'border-[#D4A853]/50 bg-[#2A2018]/95 text-[#FFD561]'
                  : 'border-[#FF8C5A]/50 bg-[#3A140E]/95 text-[#FF9E7D]'
              }`}
            >
              {v.label}
            </div>
          );
        })}
      </div>
    );
  };

  const strikeAttackerCard = strikeOverlay ? CARD_MAP[strikeOverlay.info.attackerCardId] : null;
  const strikeAff = strikeOverlay?.info.attackerAffinity ?? 'FEU';
  const strikeAffColor = AFFINITY_META[strikeAff].colorHex;

  const selectedAllyFighter =
    selectedBoardFighterSlot !== null ? duel.player.fighters[selectedBoardFighterSlot] : null;
  const selectedAllyEvolution =
    selectedBoardFighterSlot !== null && isPlayerTurn && duel.phase === 'ACTION'
      ? canEvolveFighter(duel, 'player', selectedBoardFighterSlot)
      : null;

  const selectedAllySupport =
    selectedBoardSupportSlot !== null ? duel.player.supports[selectedBoardSupportSlot] : null;

  const activeAttacker =
    selectedAttackerSlot !== null ? duel.player.fighters[selectedAttackerSlot] : null;
  const canDirectAttackNow =
    isPlayerTurn &&
    duel.phase === 'COMBAT' &&
    selectedAttackerSlot !== null &&
    (!aiHasAnyFighter || Boolean(activeAttacker && CARD_MAP[activeAttacker.cardId]?.canDirectAttack));

  const activeEventDef = duel.activeEvent ? CARD_MAP[duel.activeEvent.cardId] : null;
  const eventColor = activeEventDef ? AFFINITY_META[activeEventDef.affinity].colorHex : '#D4A853';
  const eventGlow = activeEventDef
    ? AFFINITY_META[activeEventDef.affinity].glowHex
    : 'rgba(200,90,50,0.12)';

  const aiHpRatio = Math.max(0, Math.min(100, (duel.ai.hp / Math.max(1, duel.ai.maxHp)) * 100));
  const playerHpRatio = Math.max(
    0,
    Math.min(100, (duel.player.hp / Math.max(1, duel.player.maxHp)) * 100)
  );

  return (
    <div
      key={shake.key}
      className={`relative flex h-full w-full flex-col justify-between gap-1 overflow-hidden bg-[#130D0A] px-2 py-1.5 ${shakeClass}`}
    >
      {/* TEXTURE DE PLATEAU SCULPTÉE + ORNEMENTS TRIBAUX */}
      <img
        src={ASSETS.arenaBoardCarved}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-32"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1A0E0C]/85 via-[#140F0C]/55 to-[#16100B]/88"
        aria-hidden="true"
      />

      {/* SÉPARATION TERRITORIALE SUBTILE (Adversaire en haut / Joueur en bas) */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[47%] bg-gradient-to-b from-[#5E1D14]/18 via-[#3B1711]/10 to-transparent"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[47%] bg-gradient-to-t from-[#6E491E]/18 via-[#3D2915]/10 to-transparent"
        aria-hidden="true"
      />

      {/* HALO AMBIANT RÉACTIF À L'ÉVÉNEMENT ACTIF */}
      <div
        className="pointer-events-none absolute inset-0 transition-all duration-700"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${eventGlow}, transparent 68%)`,
        }}
        aria-hidden="true"
      />

      {/* ANNEAU CÉRÉMONIEL ROTATIF AU CENTRE DE L'ARÈNE */}
      <svg
        viewBox="0 0 240 240"
        className="animate-arena-energy pointer-events-none absolute left-1/2 top-[43%] h-52 w-52 -translate-x-1/2 -translate-y-1/2 opacity-30"
        aria-hidden="true"
      >
        <circle
          cx="120"
          cy="120"
          r="98"
          fill="none"
          stroke={eventColor}
          strokeWidth="1"
          strokeDasharray="6 8"
        />
        <polygon
          points="120,16 224,120 120,224 16,120"
          fill="none"
          stroke={eventColor}
          strokeOpacity="0.45"
          strokeWidth="1"
        />
      </svg>

      {/* PARTICULES ATMOSPHÉRIQUES SUBTILES */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {AMBIENT_MOTES.map((m, idx) => (
          <span
            key={idx}
            style={
              {
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${m.size}px`,
                backgroundColor: eventColor,
                boxShadow: `0 0 8px ${eventColor}`,
                '--mote-dx': m.dx,
                '--mote-dur': m.dur,
                animationDelay: m.delay,
              } as React.CSSProperties
            }
            className="animate-arena-mote absolute rounded-full opacity-0"
          />
        ))}
      </div>

      {/* ATTAQUE CINÉMATIQUE : la carte quitte son emplacement, marque une pause au centre, puis percute sa cible. */}
      {strikeOverlay && strikeAttackerCard ? (
        <div
          key={strikeOverlay.key}
          className="pointer-events-none absolute inset-0 z-30 overflow-hidden"
        >
          {strikeAff === 'FOUDRE' ? (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
              <polyline
                points={buildLightningPoints(
                  strikeOverlay.fromX,
                  strikeOverlay.fromY,
                  strikeOverlay.toX,
                  strikeOverlay.toY
                )}
                fill="none"
                className="yori-strike-path"
                stroke="#FFF3A1"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          ) : null}

          {/* Explosion dessinée en silhouettes élémentaires, jamais en cercle générique. */}
          <div
            className={`yori-element-impact yori-impact-${strikeAff.toLowerCase()} yori-impact-${strikeOverlay.info.impactTier.toLowerCase()}`}
            style={{
              left: strikeOverlay.toX,
              top: strikeOverlay.toY,
              '--impact-color': strikeAffColor,
              '--impact-glow': AFFINITY_META[strikeAff].glowHex,
              '--impact-delay': '930ms',
              animationDelay: '930ms',
            } as React.CSSProperties}
            aria-hidden="true"
          >
            <span className="yori-impact-backblast" />
            <span className="yori-impact-core" />
            {strikeAff === 'FEU' ? (
              <>
                <span className="yori-impact-flame flame-one" />
                <span className="yori-impact-flame flame-two" />
                <span className="yori-impact-flame flame-three" />
                <span className="yori-impact-spark spark-one" />
                <span className="yori-impact-spark spark-two" />
              </>
            ) : strikeAff === 'EAU' ? (
              <>
                <span className="yori-impact-water water-one" />
                <span className="yori-impact-water water-two" />
                <span className="yori-impact-water water-three" />
                <span className="yori-impact-water water-four" />
                <span className="yori-impact-water water-five" />
                <span className="yori-impact-water water-six" />
              </>
            ) : strikeAff === 'TERRE' ? (
              <>
                <span className="yori-impact-rock rock-one" />
                <span className="yori-impact-rock rock-two" />
                <span className="yori-impact-rock rock-three" />
                <span className="yori-impact-rock rock-four" />
                <span className="yori-impact-dust" />
              </>
            ) : strikeAff === 'AIR' ? (
              <>
                <span className="yori-impact-wind wind-one" />
                <span className="yori-impact-wind wind-two" />
                <span className="yori-impact-wind wind-three" />
              </>
            ) : strikeAff === 'FOUDRE' ? (
              <>
                <span className="yori-impact-bolt bolt-one" />
                <span className="yori-impact-bolt bolt-two" />
                <span className="yori-impact-bolt bolt-three" />
              </>
            ) : strikeAff === 'VEGETATION' ? (
              <>
                <span className="yori-impact-leaf leaf-one" />
                <span className="yori-impact-leaf leaf-two" />
                <span className="yori-impact-leaf leaf-three" />
                <span className="yori-impact-leaf leaf-four" />
              </>
            ) : (
              <>
                <span className="yori-impact-ether ether-one" />
                <span className="yori-impact-ether ether-two" />
                <span className="yori-impact-ether ether-three" />
                <span className="yori-impact-ether ether-four" />
              </>
            )}
          </div>

          <div
            style={
              {
                '--from-x': strikeOverlay.fromX,
                '--from-y': strikeOverlay.fromY,
                '--to-x': strikeOverlay.toX,
                '--to-y': strikeOverlay.toY,
                '--projectile-glow': strikeAffColor,
                borderColor: strikeAffColor,
                boxShadow: `0 0 30px ${strikeAffColor}, 0 0 58px ${AFFINITY_META[strikeAff].glowHex}`,
              } as React.CSSProperties
            }
            className={`animate-strike-travel yori-strike-projectile absolute h-28 w-20 overflow-hidden rounded-xl border-2 bg-[#241B17] p-1.5 shadow-2xl ${
              strikeOverlay.info.elementalRelation === 'ADVANTAGE'
                ? 'yori-strike-advantage'
                : strikeOverlay.info.elementalRelation === 'RESISTED'
                ? 'yori-strike-resisted'
                : ''
            }`}
          >
            <CardArt
              card={strikeAttackerCard}
              affinityOverride={strikeAff}
              className="h-[82px] w-full rounded-md"
            />
            <p className="mt-1 truncate text-center font-display text-[9px] font-bold text-[#F2E8D5]">
              {strikeAttackerCard.name}
            </p>
          </div>
        </div>
      ) : null}

      {/* PIOCHE CINÉMATIQUE : une vraie carte traverse l'arène avant d'entrer dans la main. */}
      {drawAnim ? (
        <div
          key={drawAnim.key}
          className={`yori-draw-flight absolute z-30 flex h-[92px] w-[66px] items-center justify-center overflow-hidden rounded-xl border-2 border-[#D4A853]/80 bg-[#172033] p-1 shadow-2xl ${drawAnim.side === 'ai' ? 'yori-draw-ai' : 'yori-draw-player'}`}
          style={
            {
              '--draw-from-x': '10%',
              '--draw-from-y': drawAnim.side === 'ai' ? '10%' : '79%',
              '--draw-mid-x': '50%',
              '--draw-mid-y': '45%',
              '--draw-to-x': '50%',
              '--draw-to-y': drawAnim.side === 'ai' ? '10%' : '91%',
              '--draw-glow': drawAnim.side === 'ai' ? '#7CC0FF' : '#FFD561',
            } as React.CSSProperties
          }
          aria-hidden="true"
        >
          {drawAnim.side === 'player' && drawAnim.cardId && CARD_MAP[drawAnim.cardId] ? (
            <CardArt card={CARD_MAP[drawAnim.cardId]} className="h-full w-full rounded-md" />
          ) : (
            <svg viewBox="0 0 48 48" className="h-9 w-9 opacity-90" aria-hidden="true">
              <polygon points="24,4 44,24 24,44 4,24" fill="none" stroke="#D4A853" strokeWidth="2.5" />
              <circle cx="24" cy="24" r="5" fill="#4D78B8" stroke="#FFD561" strokeWidth="1.5" />
            </svg>
          )}
        </div>
      ) : null}

      {/* AFFICHAGE PLEIN ÉCRAN DES DÉGÂTS AU CENTRE */}
      <AnimatePresence>
        {centerDamage ? (
          <motion.div
            key={centerDamage.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center"
          >
            <div
              className="animate-impact-flash absolute inset-0"
              style={{
                backgroundColor: centerDamage.isBlocked
                  ? 'rgba(59, 130, 196, 0.24)'
                  : centerDamage.isDamage
                  ? `${centerDamage.affinityColor}38`
                  : 'rgba(212,168,83,0.2)',
              }}
            />
            <motion.div
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: [0.4, 1.16, 1], opacity: 1 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative flex flex-col items-center px-4 text-center"
            >
              <div
                style={{
                  borderColor: centerDamage.isBlocked
                    ? 'rgba(124,192,255,0.8)'
                    : `${centerDamage.affinityColor}AA`,
                  boxShadow: centerDamage.isBlocked
                    ? '0 0 38px rgba(59,130,196,0.65)'
                    : `0 0 44px ${centerDamage.affinityColor}78`,
                }}
                className="rounded-2xl border bg-[#120D0B]/95 px-7 py-4 backdrop-blur-sm"
              >
                <div className="mb-1 flex items-center justify-center gap-1.5">
                  <svg viewBox="0 0 16 16" className="h-4 w-4">
                    {renderAffinitySymbol(centerDamage.affinity, centerDamage.affinityColor)}
                  </svg>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#B6A68E]">
                    {AFFINITY_META[centerDamage.affinity].label}
                  </span>
                </div>
                <p
                  className={`font-mono-num text-4xl font-black tracking-tight sm:text-5xl ${
                    centerDamage.isBlocked
                      ? 'text-[#8ACBFF]'
                      : centerDamage.isCounter
                      ? 'text-[#FF6B52]'
                      : centerDamage.isDamage
                      ? 'text-[#FF9E5E]'
                      : 'text-[#F2E8D5]'
                  }`}
                >
                  {centerDamage.outcomeText}
                </p>
                {centerDamage.elementalRelation !== 'NEUTRAL' ? (
                  <p
                    className={`mt-2 rounded-full border px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] ${
                      centerDamage.elementalRelation === 'ADVANTAGE'
                        ? 'border-amber-300/50 bg-amber-400/15 text-amber-200'
                        : 'border-sky-300/40 bg-sky-400/10 text-sky-200'
                    }`}
                  >
                    {centerDamage.elementalRelation === 'ADVANTAGE'
                      ? `Faiblesse exploitée · +${centerDamage.elementalPercentDelta}%`
                      : `Résistance · ${centerDamage.elementalPercentDelta}%`}
                  </p>
                ) : null}
                <p className="mt-1 font-display text-xs font-semibold text-[#D4A853]">
                  {centerDamage.subLabel}
                </p>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Bannière animée Tour / Phase */}
      <AnimatePresence>
        {phaseBanner &&
        !trapBanner &&
        !centerDamage &&
        !duel.activeRandomEvent &&
        !activeBriefing ? (
          <motion.div
            key={phaseBanner.key}
            initial={{ opacity: 0, scale: 0.88, y: '-50%', x: '-50%' }}
            animate={{ opacity: 1, scale: 1, y: '-50%', x: '-50%' }}
            exit={{ opacity: 0, scale: 0.94, y: '-56%', x: '-50%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            style={{
              borderColor: `${phaseBanner.accent ?? '#D4A853'}88`,
              boxShadow: `0 12px 32px rgba(0,0,0,0.72), 0 0 22px ${phaseBanner.accent ?? '#D4A853'}44`,
            }}
            className="pointer-events-none absolute left-1/2 top-[44%] z-35 rounded-xl border bg-[#14100E]/95 px-5 py-2 text-center backdrop-blur-sm"
          >
            <p className="font-display text-sm font-bold tracking-wide text-[#F2E8D5]">
              {phaseBanner.text}
            </p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ANNONCE D'ÉVÉNEMENT ALÉATOIRE */}
      <AnimatePresence>
        {duel.activeRandomEvent && !duel.winner ? (
          <motion.div
            key={`${duel.activeRandomEvent.turn}_${duel.activeRandomEvent.id}`}
            initial={{ opacity: 0, y: -18, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="absolute left-3 right-3 top-14 z-40"
          >
            <div
              style={{
                borderColor: `${AFFINITY_META[duel.activeRandomEvent.affinity].colorHex}99`,
                boxShadow: `0 16px 40px rgba(0,0,0,0.72), 0 0 28px ${AFFINITY_META[duel.activeRandomEvent.affinity].glowHex}`,
              }}
              className="rounded-2xl border bg-[#191310]/96 p-3.5 backdrop-blur-md"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#D4A853]">
                    Événement Aléatoire · Tour {duel.activeRandomEvent.turn} ·{' '}
                    <span className={AFFINITY_META[duel.activeRandomEvent.affinity].textClass}>
                      {AFFINITY_META[duel.activeRandomEvent.affinity].label}
                    </span>
                  </p>
                  <h3 className="mt-0.5 font-display text-base font-bold text-[#F2E8D5]">
                    {duel.activeRandomEvent.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDuel((prev) => dismissRandomEvent(prev))}
                  aria-label="Fermer l’annonce"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 text-[#B6A68E] active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-1.5 text-xs leading-relaxed text-[#E7D8C3]/90">
                {duel.activeRandomEvent.description}
              </p>

              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#120D0B]/90 px-3 py-2">
                <p className="text-[11px] font-semibold leading-snug text-[#F2E8D5]">
                  {duel.activeRandomEvent.impactSummary}
                </p>
                <button
                  type="button"
                  onClick={() => setDuel((prev) => dismissRandomEvent(prev))}
                  className="h-8 shrink-0 rounded-lg bg-[#D4A853] px-3 text-[11px] font-bold text-[#14100E] active:scale-95"
                >
                  Compris
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* BANNIÈRE PIÈGE DÉCLENCHÉ */}
      <AnimatePresence>
        {trapBanner ? (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="pointer-events-none absolute left-1/2 top-[34%] z-40 w-[86%] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[#7CC0FF] bg-[#121C2B]/96 px-4 py-2.5 text-center shadow-[0_0_30px_rgba(59,130,196,0.55)]"
          >
            <p className="font-display text-xs font-bold text-[#E6F1FF]">{trapBanner}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* GUIDE INTERACTIF FLOTTANT (Mode Tutoriel Guidé) */}
      {guidedDirective && !activeBriefing && !duel.winner ? (
        <div className="pointer-events-none absolute left-2 right-2 top-[50px] z-30 flex items-center justify-between gap-2 rounded-xl border border-[#FFD561]/55 bg-[#1D1510]/94 px-3 py-2 text-[11px] shadow-xl backdrop-blur-sm">
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-snug text-[#F2E8D5]">
              {guidedDirective.shortPrompt}
            </p>
            <p className="mt-0.5 truncate text-[10px] text-[#FFD561]">
              {guidedDirective.impactCue}
            </p>
          </div>
          {guidedDirective.briefing ? (
            <button
              type="button"
              onClick={() =>
                setAcknowledgedBriefingIds((prev) =>
                  prev.filter((id) => id !== guidedDirective.id)
                )
              }
              className="pointer-events-auto flex h-8 shrink-0 items-center gap-1 rounded-lg border border-[#D4A853]/45 bg-[#2B2016] px-2.5 text-[10px] font-semibold text-[#FFD561] active:scale-95"
            >
              <BookOpen className="h-3 w-3" />
              <span>Leçon</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Tutoriel flottant passif */}
      {activeTutorial && !duel.activeRandomEvent ? (
        <div className="absolute left-2 right-2 top-12 z-30 flex items-start justify-between gap-2 rounded-xl border border-[#D4A853]/50 bg-[#261C17]/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur-sm">
          <div className="min-w-0">
            <p className="flex items-center gap-1 font-semibold text-[#D4A853]">
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{activeTutorial.title}</span>
            </p>
            <p className="mt-0.5 leading-snug text-[#F2E8D5]">{activeTutorial.instruction}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDuel((prev) => ({
                ...prev,
                tutorialDismissedIds: [...prev.tutorialDismissedIds, activeTutorial.id],
              }))
            }
            aria-label="Masquer"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#B6A68E]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* 1. BARRE ADVERSAIRE SCULPTÉE AVEC JAUGE PV DOUBLE COUCHE + DECK VISIBLES */}
      <div
        onClick={handleDirectAttack}
        className={`relative z-10 flex h-[44px] shrink-0 items-center justify-between gap-2 overflow-hidden rounded-xl border px-2.5 shadow-md transition-colors ${
          canDirectAttackNow
            ? guidedDirective?.target.kind === 'ATTACK_DIRECT' &&
              selectedAttackerSlot === guidedDirective.target.attackerSlot
              ? 'cursor-pointer border-[#FFD561] bg-[#462115] ring-2 ring-[#FFD561] shadow-[0_0_24px_rgba(255,213,97,0.65)] animate-pulse'
              : 'cursor-pointer border-[#C85A32] bg-[#381C14] ring-2 ring-[#C85A32]/75 animate-pulse'
            : 'border-[#C85A32]/30 bg-gradient-to-r from-[#1D1210]/95 via-[#171110]/95 to-[#1E1311]/95'
        }`}
      >
        {/* Jauge PV double couche (traînée de dégâts + jauge active) */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-black/50">
          <motion.div
            className="absolute inset-y-0 left-0 bg-[#FFD561]/65"
            animate={{ width: `${aiHpRatio}%` }}
            transition={{ duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#C85A32] to-[#FF8C5A]"
            animate={{ width: `${aiHpRatio}%` }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        {renderVfxFor('ai')}
        <div className="relative z-10 flex min-w-0 items-center gap-2">
          {duel.ai.avatarUrl ? (
            <img
              src={duel.ai.avatarUrl}
              alt={duel.ai.name}
              referrerPolicy="no-referrer"
              className="h-8 w-8 shrink-0 rounded-full border border-[#E38562]/55 object-cover object-top shadow"
            />
          ) : null}
          <div className="min-w-0">
            <p className="truncate font-display text-xs font-bold leading-tight text-[#F6EFE2]">
              {duel.ai.name}
            </p>
            <div className="mt-0.5 flex items-center gap-1.5 text-[9.5px] text-[#B6A68E]">
              <span>Main {duel.ai.hand.length}</span>
              <span>·</span>
              {/* Pile de Deck face cachée visible */}
              <span className="inline-flex items-center gap-1 font-mono-num">
                <span className="relative inline-flex h-3 w-2.5 items-center justify-center rounded-[2px] border border-[#D4A853]/65 bg-[#1D273B] shadow-[1px_-1px_0_#131926,2px_-2px_0_rgba(212,168,83,0.4)]" />
                <span>{duel.ai.deck.length}</span>
              </span>
              <span>·</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setRealmModalSide('ai');
                }}
                className={`inline-flex items-center gap-0.5 font-semibold text-[#E1B8FF] underline decoration-[#C792EA]/40 transition-transform ${
                  ancestorPulseSide === 'ai' ? 'scale-110 text-[#FFD561]' : ''
                }`}
              >
                <Ghost className="h-2.5 w-2.5" />
                <span>{duel.ai.ancestorsWorld.length}</span>
              </button>
            </div>
          </div>
        </div>

        {canDirectAttackNow ? (
          <span className="relative z-10 shrink-0 rounded-lg bg-[#C85A32] px-2.5 py-1 text-[11px] font-bold text-[#F2E8D5] shadow">
            Frapper directement !
          </span>
        ) : (
          <div className="relative z-10 flex items-center gap-2.5 font-mono-num text-xs font-bold">
            <span className="inline-flex items-center gap-0.5 rounded-md bg-[#120D0B]/70 px-1.5 py-0.5 text-[#FFD561]">
              <Flame className="h-3 w-3 text-[#C85A32]" />
              {duel.ai.breath}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[#FF9470]">
              <Heart className="h-3 w-3" />
              {duel.ai.hp}
            </span>
          </div>
        )}
      </div>

      {/* 2. LIGNE ARRIÈRE IA : 2 Pièges · 2 Soutiens · 1 Artefact (30px) */}
      <div className="relative z-10 grid h-[30px] shrink-0 grid-cols-5 gap-1">
        {duel.ai.traps.map((trap, idx) => (
          <div
            key={`ai_t_${idx}`}
            className="flex items-center justify-center rounded-lg border border-dashed border-[#4D78B8]/30 bg-[#121622]/65 p-0.5 shadow-inner"
          >
            {trap ? (
              <CardView
                cardId={trap.cardId}
                faceDown
                size="board"
                animClass={slotAnims[`ai_t_${idx}`] ?? ''}
              />
            ) : (
              <Shield className="h-3 w-3 text-[#4D78B8]/35" />
            )}
          </div>
        ))}
        {duel.ai.supports.map((sup, idx) => (
          <button
            key={`ai_s_${idx}`}
            type="button"
            disabled={!sup}
            onClick={() => sup && setInspectedCardId(sup.cardId)}
            className={`relative flex items-center justify-center rounded-lg border px-1 shadow-inner ${
              sup
                ? 'border-[#5FA85B]/60 bg-gradient-to-b from-[#1E311E] to-[#152215]'
                : 'border-dashed border-[#5FA85B]/30 bg-[#111912]/60'
            }`}
          >
            {renderVfxFor('ai', idx)}
            {sup ? (
              <span className="truncate text-[8px] font-semibold text-[#9DE699]">
                {CARD_MAP[sup.cardId]?.name}
              </span>
            ) : (
              <Sparkles className="h-3 w-3 text-[#5FA85B]/35" />
            )}
          </button>
        ))}
        <button
          type="button"
          disabled={!duel.ai.artifact}
          onClick={() => duel.ai.artifact && setInspectedCardId(duel.ai.artifact.cardId)}
          className={`flex items-center justify-center rounded-lg border px-1 shadow-inner ${
            duel.ai.artifact
              ? 'border-[#D4A853]/70 bg-gradient-to-b from-[#332615] to-[#21180E]'
              : 'border-dashed border-[#D4A853]/30 bg-[#17120D]/60'
          }`}
        >
          {duel.ai.artifact ? (
            <span className="truncate text-[8px] font-semibold text-[#FFD561]">
              {CARD_MAP[duel.ai.artifact.cardId]?.name} ({duel.ai.artifact.turnsRemaining})
            </span>
          ) : (
            <Gem className="h-3 w-3 text-[#D4A853]/35" />
          )}
        </button>
      </div>

      {/* 3. COMBATTANTS IA (3 emplacements sculptés) */}
      <div className="relative z-10 grid flex-1 min-h-0 grid-cols-3 gap-1.5">
        {duel.ai.fighters.map((fighter, idx) => {
          const canTargetAttack =
            isPlayerTurn &&
            duel.phase === 'COMBAT' &&
            selectedAttackerSlot !== null &&
            fighter !== null;
          const eff = fighter ? getEffectiveStats(duel, 'ai', idx) : null;
          const isGuidedAiTarget = Boolean(
            guidedDirective?.target.kind === 'ATTACK_FIGHTER' &&
              selectedAttackerSlot === guidedDirective.target.attackerSlot &&
              guidedDirective.target.targetSlot === idx
          );
          const isGuidedAiDimmed = Boolean(guidedDirective && fighter !== null && !isGuidedAiTarget);

          return (
            <div
              key={`ai_f_${idx}`}
              className={`relative flex h-full min-h-0 items-center justify-center rounded-xl p-1 transition-colors ${
                fighter
                  ? 'border border-[#C85A32]/30 bg-[#1B1210]/70 shadow-[inset_0_0_18px_rgba(0,0,0,0.65)]'
                  : 'border border-dashed border-[#C85A32]/25 bg-[#150F0D]/55 shadow-[inset_0_2px_12px_rgba(0,0,0,0.7)]'
              }`}
            >
              {/* Gravure géométrique d'emplacement vide */}
              {!fighter ? (
                <div className="pointer-events-none flex flex-col items-center justify-center opacity-25">
                  <div className="flex h-8 w-8 rotate-45 items-center justify-center rounded-md border border-[#E38562]/50">
                    <Swords className="-rotate-45 h-3.5 w-3.5 text-[#E38562]" />
                  </div>
                </div>
              ) : null}

              {renderVfxFor('ai', idx)}
              {fighter && eff ? (
                <CardView
                  cardId={fighter.cardId}
                  size="board"
                  posture={fighter.posture}
                  affinityOverride={fighter.affinity}
                  effectiveAtk={eff.atk}
                  effectiveDef={eff.def}
                  awakened={fighter.awakened}
                  isTargetable={canTargetAttack}
                  guidedHighlight={isGuidedAiTarget}
                  guidedDimmed={isGuidedAiDimmed}
                  animClass={slotAnims[`ai_f_${idx}`] ?? ''}
                  onClick={() => handleClickAiFighterSlot(idx)}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* 4. BANDE CENTRALE FOCALE : ÉVÉNEMENT ACTIF + PHASE + CHRONIQUE + CTA (44px) */}
      <div
        style={{
          borderColor: activeEventDef ? `${eventColor}66` : 'rgba(212,168,83,0.32)',
          boxShadow: activeEventDef
            ? `0 4px 18px rgba(0,0,0,0.55), 0 0 18px ${eventGlow}`
            : '0 4px 16px rgba(0,0,0,0.5)',
        }}
        className="relative z-10 flex h-[44px] shrink-0 items-center justify-between gap-1.5 rounded-xl border bg-gradient-to-r from-[#1D1512]/95 via-[#261B16]/95 to-[#1D1512]/95 px-2"
      >
        {renderVfxFor('center')}

        <button
          type="button"
          disabled={!activeEventDef}
          onClick={() => activeEventDef && setInspectedCardId(activeEventDef.id)}
          className={`flex h-8 max-w-[116px] shrink-0 items-center gap-1 rounded-lg border px-2 text-[9.5px] font-semibold transition-colors ${
            activeEventDef
              ? `${AFFINITY_META[activeEventDef.affinity].borderClass} bg-[#14100E] ${
                  AFFINITY_META[activeEventDef.affinity].textClass
                } shadow-sm`
              : 'border-white/10 bg-[#14100E]/65 text-[#B6A68E]/60'
          }`}
        >
          {activeEventDef ? (
            <svg viewBox="0 0 16 16" className="h-3 w-3 shrink-0">
              {renderAffinitySymbol(activeEventDef.affinity, eventColor)}
            </svg>
          ) : (
            <Wind className="h-3 w-3 shrink-0" />
          )}
          <span className="truncate">
            {activeEventDef ? activeEventDef.name : 'Terrain calme'}
          </span>
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="truncate text-[10.5px] font-bold text-[#F6EFE2]">
            <span className="font-mono-num text-[#FFD561]">T{duel.turn}</span>
            {' · '}
            {duel.activeSide === 'player'
              ? duel.phase === 'ACTION'
                ? 'Action'
                : 'Combat'
              : `${duel.ai.name}...`}
            {duel.player.convergenceCountdown !== null
              ? ` · Conv:${duel.player.convergenceCountdown}`
              : duel.ai.convergenceCountdown !== null
              ? ` · ConvIA:${duel.ai.convergenceCountdown}`
              : ''}
          </p>
          <p className="truncate text-[9px] text-[#CBBBA3]">{duel.log[0]?.text ?? ''}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => setShowLogSheet(true)}
            aria-label="Journal de duel"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#14100E] text-[#D4A853] active:scale-95"
          >
            <ScrollText className="h-3.5 w-3.5" />
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.94 }}
            disabled={!isPlayerTurn || Boolean(guidedDirective && guidedDirective.target.kind !== 'ADVANCE_PHASE')}
            onClick={handleAdvancePhase}
            className={`h-8 whitespace-nowrap rounded-lg bg-gradient-to-r from-[#C85A32] to-[#B04924] px-2.5 text-[11px] font-bold text-[#F2E8D5] shadow disabled:opacity-35 ${
              guidedDirective?.target.kind === 'ADVANCE_PHASE'
                ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.6)] animate-pulse'
                : ''
            }`}
          >
            {!isPlayerTurn ? 'Tour IA' : duel.phase === 'ACTION' ? 'Combat' : 'Fin Tour'}
          </motion.button>
        </div>
      </div>

      {/* 5. COMBATTANTS JOUEUR (3 emplacements sculptés) */}
      <div className="relative z-10 grid flex-1 min-h-0 grid-cols-3 gap-1.5">
        {duel.player.fighters.map((fighter, idx) => {
          const eff = fighter ? getEffectiveStats(duel, 'player', idx) : null;
          const readyToAttack =
            isPlayerTurn &&
            duel.phase === 'COMBAT' &&
            fighter !== null &&
            fighter.posture === 'ATTAQUE' &&
            !fighter.hasAttackedThisTurn;
          const evoReady =
            isPlayerTurn &&
            duel.phase === 'ACTION' &&
            fighter !== null &&
            canEvolveFighter(duel, 'player', idx).eligible;
          const isSacrificeCandidate =
            pendingAction.type === 'SACRIFICE_FIGHTERS' && fighter !== null;
          const isSacrificeChosen =
            pendingAction.type === 'SACRIFICE_FIGHTERS' &&
            pendingAction.selectedSlots.includes(idx);

          const isGuidedFighterHighlight = Boolean(
            fighter !== null &&
              ((guidedDirective?.target.kind === 'EVOLVE_FIGHTER' &&
                guidedDirective.target.slotIndex === idx) ||
                ((guidedDirective?.target.kind === 'ATTACK_DIRECT' ||
                  guidedDirective?.target.kind === 'ATTACK_FIGHTER') &&
                  selectedAttackerSlot === null &&
                  guidedDirective.target.attackerSlot === idx) ||
                (pendingAction.type === 'SACRIFICE_FIGHTERS' &&
                  guidedDirective?.target.kind === 'SACRIFICE_SUMMON' &&
                  guidedDirective.target.sacrificeSlots.includes(idx) &&
                  !isSacrificeChosen))
          );
          const isGuidedFighterDimmed = Boolean(
            guidedDirective && fighter !== null && !isGuidedFighterHighlight && !isSacrificeChosen
          );

          return (
            <div
              key={`pl_f_${idx}`}
              className={`relative flex h-full min-h-0 items-center justify-center rounded-xl p-1 transition-colors ${
                fighter
                  ? 'border border-[#D4A853]/35 bg-[#1C1611]/75 shadow-[inset_0_0_18px_rgba(0,0,0,0.6)]'
                  : 'border border-dashed border-[#D4A853]/28 bg-[#16110D]/60 shadow-[inset_0_2px_12px_rgba(0,0,0,0.7)]'
              }`}
            >
              {!fighter ? (
                <div className="pointer-events-none flex flex-col items-center justify-center opacity-25">
                  <div className="flex h-8 w-8 rotate-45 items-center justify-center rounded-md border border-[#D4A853]/55">
                    <Swords className="-rotate-45 h-3.5 w-3.5 text-[#D4A853]" />
                  </div>
                </div>
              ) : null}

              {renderVfxFor('player', idx)}
              {fighter && eff ? (
                <CardView
                  cardId={fighter.cardId}
                  size="board"
                  posture={fighter.posture}
                  affinityOverride={fighter.affinity}
                  effectiveAtk={eff.atk}
                  effectiveDef={eff.def}
                  awakened={fighter.awakened}
                  canEvolve={evoReady}
                  selected={
                    selectedAttackerSlot === idx ||
                    selectedBoardFighterSlot === idx ||
                    isSacrificeChosen
                  }
                  canAttack={readyToAttack}
                  isTargetable={isSacrificeCandidate && !isSacrificeChosen}
                  guidedHighlight={isGuidedFighterHighlight}
                  guidedDimmed={isGuidedFighterDimmed}
                  animClass={slotAnims[`player_f_${idx}`] ?? ''}
                  onClick={() => handleClickPlayerFighterSlot(idx)}
                />
              ) : null}
            </div>
          );
        })}
      </div>

      {/* 6. LIGNE ARRIÈRE JOUEUR : 2 Pièges · 2 Soutiens · 1 Artefact (30px) */}
      <div className="relative z-10 grid h-[30px] shrink-0 grid-cols-5 gap-1">
        {duel.player.traps.map((trap, idx) => (
          <button
            key={`pl_t_${idx}`}
            type="button"
            disabled={!trap || Boolean(guidedDirective)}
            onClick={() => trap && setInspectedCardId(trap.cardId)}
            className={`flex items-center justify-center rounded-lg border px-1 shadow-inner transition-colors ${
              trap
                ? `border-[#4D78B8]/70 bg-gradient-to-b from-[#1D283B] to-[#141C2B] ${slotAnims[`player_t_${idx}`] ?? ''}`
                : 'border-dashed border-[#4D78B8]/30 bg-[#121622]/60'
            } ${guidedDirective && trap ? 'opacity-45' : ''}`}
          >
            {trap ? (
              <span className="truncate text-[8px] font-semibold text-[#CFE0FA]">
                {CARD_MAP[trap.cardId]?.name}
              </span>
            ) : (
              <Shield className="h-3 w-3 text-[#4D78B8]/35" />
            )}
          </button>
        ))}

        {duel.player.supports.map((sup, idx) => {
          const isGuidedSupTarget = Boolean(
            sup &&
              guidedDirective?.target.kind === 'BOARD_SUPPORT' &&
              guidedDirective.target.slotIndex === idx
          );
          const isSupBlocked = Boolean(guidedDirective && !isGuidedSupTarget);
          return (
            <button
              key={`pl_s_${idx}`}
              type="button"
              disabled={!sup || isSupBlocked}
              onClick={() => {
                if (!sup) return;
                setSelectedHandIndex(null);
                setSelectedBoardFighterSlot(null);
                setSelectedBoardSupportSlot(idx);
                setInspectedCardId(sup.cardId);
              }}
              className={`relative flex items-center justify-center rounded-lg border px-1 shadow-inner transition-all ${
                isGuidedSupTarget
                  ? 'border-[#FFD561] bg-[#243D26] ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.6)] animate-pulse'
                  : sup
                  ? sup.activatedThisTurn
                    ? 'border-[#5FA85B]/35 bg-[#172117]'
                    : 'border-[#5FA85B]/85 bg-gradient-to-b from-[#1E341F] to-[#152416]'
                  : 'border-dashed border-[#5FA85B]/30 bg-[#111912]/60'
              } ${isSupBlocked && sup ? 'opacity-40' : ''}`}
            >
              {renderVfxFor('player', idx)}
              {sup ? (
                <span className="flex items-center gap-0.5 truncate text-[8px] font-semibold text-[#9DE699]">
                  {!sup.activatedThisTurn && isPlayerTurn && duel.phase === 'ACTION' ? (
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#AEE888]" />
                  ) : null}
                  <span className="truncate">{CARD_MAP[sup.cardId]?.name}</span>
                </span>
              ) : (
                <Sparkles className="h-3 w-3 text-[#5FA85B]/35" />
              )}
            </button>
          );
        })}

        <button
          type="button"
          disabled={!duel.player.artifact}
          onClick={() => duel.player.artifact && setInspectedCardId(duel.player.artifact.cardId)}
          className={`flex items-center justify-center rounded-lg border px-1 shadow-inner ${
            duel.player.artifact
              ? 'border-[#D4A853]/80 bg-gradient-to-b from-[#362816] to-[#23190E]'
              : 'border-dashed border-[#D4A853]/30 bg-[#17120D]/60'
          }`}
        >
          {duel.player.artifact ? (
            <span className="truncate text-[8px] font-semibold text-[#FFD561]">
              {CARD_MAP[duel.player.artifact.cardId]?.name} ({duel.player.artifact.turnsRemaining})
            </span>
          ) : (
            <Gem className="h-3 w-3 text-[#D4A853]/35" />
          )}
        </button>
      </div>

      {/* 7. BARRE JOUEUR AVEC JAUGE PV DOUBLE COUCHE + PILE DE DECK VISIBLE (38px) */}
      <div className="relative z-10 flex h-[38px] shrink-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-[#D4A853]/35 bg-gradient-to-r from-[#1A140F]/95 via-[#15110E]/95 to-[#1A1410]/95 px-2.5 shadow-md">
        {/* Jauge PV double couche */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[3px] bg-black/50">
          <motion.div
            className="absolute inset-y-0 left-0 bg-[#FFD561]/70"
            animate={{ width: `${playerHpRatio}%` }}
            transition={{ duration: 0.75, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
          />
          <motion.div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#5FA85B] to-[#9AB87A]"
            animate={{ width: `${playerHpRatio}%` }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        {renderVfxFor('player')}
        <div className="relative z-10 flex min-w-0 items-center gap-2 text-[10px] text-[#B6A68E]">
          {/* Pile de Deck face cachée stylisée */}
          <div className="inline-flex items-center gap-1.5 font-mono-num text-[#F2E8D5]">
            <span
              aria-hidden="true"
              className="relative inline-flex h-4 w-3 items-center justify-center rounded-[2px] border border-[#D4A853]/75 bg-gradient-to-b from-[#232F46] to-[#141B2B] shadow-[1px_-1px_0_#131926,2px_-2px_0_rgba(212,168,83,0.45)]"
            >
              <span className="h-1.5 w-1.5 rotate-45 border border-[#FFD561]/70" />
            </span>
            <span className="font-semibold">Deck {duel.player.deck.length}</span>
          </div>

          <span>·</span>

          <button
            type="button"
            onClick={() => setRealmModalSide('player')}
            className={`inline-flex items-center gap-1 font-semibold text-[#E1B8FF] underline decoration-[#C792EA]/40 transition-transform ${
              ancestorPulseSide === 'player' ? 'scale-110 text-[#FFD561]' : ''
            }`}
          >
            <Ghost className="h-3 w-3" />
            <span>Ancêtres {duel.player.ancestorsWorld.length}</span>
          </button>

          {duel.player.exileZone.length > 0 ? (
            <>
              <span>·</span>
              <span className="text-[#B6A68E]">Exil {duel.player.exileZone.length}</span>
            </>
          ) : null}
        </div>

        <div className="relative z-10 flex shrink-0 items-center gap-2.5 font-mono-num text-xs font-bold">
          <motion.span
            key={duel.player.breath}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.2 }}
            className="inline-flex items-center gap-0.5 rounded-md border border-[#D4A853]/35 bg-[#120D0B]/80 px-1.5 py-0.5 text-[#FFD561]"
          >
            <Flame className="h-3.5 w-3.5 text-[#E85D2A]" />
            {duel.player.breath}
          </motion.span>
          <span className="inline-flex items-center gap-0.5 text-[#AEE888]">
            <Heart className="h-3.5 w-3.5" />
            {duel.player.hp}
          </span>
        </div>
      </div>

      {/* 8. MAIN DU JOUEUR ANIMÉE & MISE EN VALEUR (104px) */}
      <div className="relative z-10 flex h-[104px] shrink-0 items-center gap-1.5 overflow-x-auto yori-scroll pt-1">
        <AnimatePresence initial={false}>
          {duel.player.hand.map((inst, idx) => {
            const def = CARD_MAP[inst.cardId];
            if (!def) return null;
            const maxPossibleSacs = Math.min(2, playerFighterCount);
            const minCost = getEffectiveBreathCost(duel, 'player', def.id, maxPossibleSacs);
            const affordable =
              isPlayerTurn &&
              duel.phase === 'ACTION' &&
              duel.player.breath >= minCost &&
              (def.slotRole !== 'COMBATTANT' ||
                playerHasEmptyFighterSlot ||
                playerFighterCount > 0) &&
              (def.slotRole !== 'SOUTIEN' || playerHasEmptySupportSlot) &&
              (def.slotRole !== 'PIEGE' || playerHasEmptyTrapSlot);

            const isGuidedHandTarget = Boolean(
              pendingAction.type === 'NONE' &&
                ((guidedDirective?.target.kind === 'HAND_CARD' &&
                  guidedDirective.target.cardId === inst.cardId) ||
                  (guidedDirective?.target.kind === 'SACRIFICE_SUMMON' &&
                    guidedDirective.target.cardId === inst.cardId))
            );
            const isGuidedHandDimmed = Boolean(guidedDirective && !isGuidedHandTarget);

            return (
              <motion.div
                key={inst.uid}
                layout
                initial={{ opacity: 0, y: 26, scale: 0.78, rotate: -7 }}
                animate={
                  drawAnim?.side === 'player' && drawAnim.cardUid === inst.uid
                    ? { opacity: 0, y: 18, scale: 0.82, rotate: -5 }
                    : { opacity: 1, y: 0, scale: 1, rotate: 0 }
                }
                exit={{ opacity: 0, y: -24, scale: 0.82 }}
                transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                className="shrink-0"
              >
                <CardView
                  cardId={inst.cardId}
                  size="hand"
                  canPlay={affordable}
                  selected={selectedHandIndex === idx}
                  guidedHighlight={isGuidedHandTarget}
                  guidedDimmed={isGuidedHandDimmed}
                  onClick={() => {
                    if (isGuidedHandDimmed) return;
                    setPendingAction({ type: 'NONE' });
                    setSelectedAttackerSlot(null);
                    setSelectedBoardFighterSlot(null);
                    setSelectedBoardSupportSlot(null);
                    setInspectedCardId(inst.cardId);
                    setSelectedHandIndex(idx);
                  }}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* BANNIÈRE FLOTTANTE DE CIBLAGE */}
      <AnimatePresence>
        {pendingAction.type !== 'NONE' || selectedAttackerSlot !== null ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-[112px] left-2 right-2 z-30 flex items-center justify-between gap-2 rounded-xl border border-[#C85A32] bg-[#2D1812]/95 px-3 py-2 text-[11px] shadow-xl backdrop-blur-sm"
          >
            <span className="font-medium text-[#F2E8D5]">
              {pendingAction.type === 'SACRIFICE_FIGHTERS'
                ? `Touchez ${pendingAction.requiredCount - pendingAction.selectedSlots.length} allié(s) surligné(s) à sacrifier.`
                : canDirectAttackNow && !aiHasAnyFighter
                ? 'Touchez la barre adverse en haut pour attaquer directement !'
                : 'Touchez la cible adverse surlignée.'}
            </span>
            {!guidedDirective ? (
              <button
                type="button"
                onClick={clearSelections}
                className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-[#F2E8D5]"
              >
                Annuler
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* TIROIR D'INSPECTION & ACTIONS EN SUPERPOSITION */}
      <AnimatePresence>
        {sheetCard ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-0 z-40 flex flex-col justify-end bg-black/65 backdrop-blur-[2px]"
            onClick={clearSelections}
          >
            <motion.div
              initial={{ y: 70, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 70, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-t-3xl border-t border-[#D4A853]/45 bg-[#1D1612] p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start gap-3">
                <div className="h-20 w-16 shrink-0 overflow-hidden rounded-xl border border-[#D4A853]/30">
                  <CardArt card={sheetCard} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11px] text-[#D4A853]">
                        {FAMILY_LABELS[sheetCard.family]} ·{' '}
                        <span className={AFFINITY_META[sheetCard.affinity].textClass}>
                          {AFFINITY_META[sheetCard.affinity].label}
                        </span>{' '}
                        · {sheetCard.cost} Souffle
                      </p>
                      <h3 className="font-display text-base font-bold text-[#F2E8D5]">
                        {sheetCard.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={clearSelections}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B6A68E]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {sheetCard.slotRole === 'COMBATTANT' ? (
                    <p className="mt-0.5 font-mono-num text-xs font-bold text-[#F2E8D5]">
                      ATK {sheetCard.atk} · DEF {sheetCard.def}
                    </p>
                  ) : null}
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-[#F2E8D5]/95">
                {sheetCard.effectSummary}
              </p>
              <p className="mt-1.5 text-[10px] text-[#B6A68E]">
                {AFFINITY_META[sheetCard.affinity].synergyNote}
              </p>

              {guidedDirective ? (
                <div className="mt-2.5 rounded-xl border border-[#FFD561]/45 bg-[#292013] px-3 py-2">
                  <p className="text-[10px] font-semibold text-[#FFD561]">
                    Impact guidé : {guidedDirective.impactCue}
                  </p>
                </div>
              ) : null}

              {/* ACTIONS CARTE EN MAIN */}
              {selectedHandCard && isPlayerTurn && duel.phase === 'ACTION' ? (
                <div className="mt-3 flex flex-col gap-2">
                  {selectedHandCard.def.slotRole === 'COMBATTANT' ? (
                    <>
                      {(selectedHandCard.def.requiresSacrificeCount ?? 0) === 0 ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            disabled={
                              duel.player.breath < selectedHandCard.def.cost ||
                              !playerHasEmptyFighterSlot ||
                              Boolean(
                                guidedDirective &&
                                  (guidedDirective.target.kind !== 'HAND_CARD' ||
                                    guidedDirective.target.requiredAction !== 'SUMMON_ATTACK')
                              )
                            }
                            onClick={() => handlePlayFromHand('ATTAQUE', false)}
                            className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#C85A32] px-3 text-xs font-semibold text-[#F2E8D5] disabled:opacity-30 ${
                              guidedDirective?.target.kind === 'HAND_CARD' &&
                              guidedDirective.target.requiredAction === 'SUMMON_ATTACK'
                                ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                                : ''
                            }`}
                          >
                            <Swords className="h-4 w-4" />
                            <span>Attaque ({selectedHandCard.def.cost})</span>
                          </button>
                          <button
                            type="button"
                            disabled={
                              duel.player.breath < selectedHandCard.def.cost ||
                              !playerHasEmptyFighterSlot ||
                              Boolean(
                                guidedDirective &&
                                  (guidedDirective.target.kind !== 'HAND_CARD' ||
                                    guidedDirective.target.requiredAction !== 'SUMMON_DEFENSE')
                              )
                            }
                            onClick={() => handlePlayFromHand('DEFENSE', false)}
                            className={`inline-flex h-11 items-center justify-center gap-1.5 rounded-xl bg-[#2B4C7E] px-3 text-xs font-semibold text-[#F2E8D5] disabled:opacity-30 ${
                              guidedDirective?.target.kind === 'HAND_CARD' &&
                              guidedDirective.target.requiredAction === 'SUMMON_DEFENSE'
                                ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                                : ''
                            }`}
                          >
                            <Shield className="h-4 w-4" />
                            <span>Défense ({selectedHandCard.def.cost})</span>
                          </button>
                        </div>
                      ) : null}

                      {playerFighterCount >=
                      Math.max(1, selectedHandCard.def.requiresSacrificeCount ?? 1) ? (
                        <button
                          type="button"
                          disabled={
                            duel.player.breath <
                              getEffectiveBreathCost(
                                duel,
                                'player',
                                selectedHandCard.def.id,
                                Math.max(1, selectedHandCard.def.requiresSacrificeCount ?? 1)
                              ) ||
                            Boolean(
                              guidedDirective &&
                                guidedDirective.target.kind !== 'SACRIFICE_SUMMON'
                            )
                          }
                          onClick={() => handlePlayFromHand('ATTAQUE', true)}
                          className={`flex flex-col items-center justify-center rounded-xl border border-[#D4A853] bg-[#362819] px-3 py-2 text-center disabled:opacity-30 ${
                            guidedDirective?.target.kind === 'SACRIFICE_SUMMON'
                              ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                              : ''
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4A853]">
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>
                              Sacrifier{' '}
                              {Math.max(1, selectedHandCard.def.requiresSacrificeCount ?? 1)}{' '}
                              allié(s) ·{' '}
                              {getEffectiveBreathCost(
                                duel,
                                'player',
                                selectedHandCard.def.id,
                                Math.max(1, selectedHandCard.def.requiresSacrificeCount ?? 1)
                              )}{' '}
                              Souffle
                            </span>
                          </span>
                          <span className="mt-0.5 text-[10px] text-[#FF9E5E]">
                            {selectedHandCard.def.sacrificeConsequence?.label ??
                              'Conséquence du sacrifice : -250 PV'}
                          </span>
                        </button>
                      ) : null}
                    </>
                  ) : selectedHandCard.def.slotRole === 'SOUTIEN' ? (
                    <button
                      type="button"
                      disabled={
                        duel.player.breath < selectedHandCard.def.cost || !playerHasEmptySupportSlot
                      }
                      onClick={() => handlePlayFromHand()}
                      className={`h-11 w-full rounded-xl bg-[#3D6E3B] text-xs font-semibold text-[#F2E8D5] disabled:opacity-35 ${
                        guidedDirective?.target.kind === 'HAND_CARD' &&
                        guidedDirective.target.requiredAction === 'PLAY_SUPPORT'
                          ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                          : ''
                      }`}
                    >
                      Poser en Soutien ({selectedHandCard.def.cost} Souffle)
                    </button>
                  ) : selectedHandCard.def.slotRole === 'PIEGE' ? (
                    <button
                      type="button"
                      disabled={
                        duel.player.breath < selectedHandCard.def.cost || !playerHasEmptyTrapSlot
                      }
                      onClick={() => handlePlayFromHand()}
                      className={`h-11 w-full rounded-xl bg-[#2B4C7E] text-xs font-semibold text-[#F2E8D5] disabled:opacity-35 ${
                        guidedDirective?.target.kind === 'HAND_CARD' &&
                        guidedDirective.target.requiredAction === 'SET_TRAP'
                          ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                          : ''
                      }`}
                    >
                      Poser Piège caché ({selectedHandCard.def.cost} Souffle)
                    </button>
                  ) : selectedHandCard.def.slotRole === 'ARTEFACT' ? (
                    <button
                      type="button"
                      disabled={duel.player.breath < selectedHandCard.def.cost}
                      onClick={() => handlePlayFromHand()}
                      className="h-11 w-full rounded-xl bg-[#9B7228] text-xs font-semibold text-[#F2E8D5] disabled:opacity-35"
                    >
                      Équiper Artefact ({selectedHandCard.def.cost} Souffle)
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={duel.player.breath < selectedHandCard.def.cost}
                      onClick={() => handlePlayFromHand()}
                      className={`h-11 w-full rounded-xl bg-[#6A3D9A] text-xs font-semibold text-[#F2E8D5] disabled:opacity-35 ${
                        guidedDirective?.target.kind === 'HAND_CARD' &&
                        guidedDirective.target.requiredAction === 'PLAY_EVENT'
                          ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                          : ''
                      }`}
                    >
                      {duel.activeEvent
                        ? `Remplacer l’Événement (${selectedHandCard.def.cost} Souffle)`
                        : `Activer l’Événement (${selectedHandCard.def.cost} Souffle)`}
                    </button>
                  )}
                </div>
              ) : null}

              {/* ACTIONS COMBATTANT ALLIÉ SUR LE PLATEAU */}
              {selectedAllyFighter &&
              selectedBoardFighterSlot !== null &&
              isPlayerTurn &&
              duel.phase === 'ACTION' ? (
                <div className="mt-3 flex flex-col gap-2">
                  {!selectedAllyFighter.postureChangedThisTurn && !guidedDirective ? (
                    <button
                      type="button"
                      onClick={() => {
                        applyOutcome(toggleFighterPosture(duel, 'player', selectedBoardFighterSlot));
                        clearSelections();
                      }}
                      className="h-11 w-full rounded-xl bg-[#2B4C7E] text-xs font-semibold text-[#F2E8D5]"
                    >
                      Passer en posture{' '}
                      {selectedAllyFighter.posture === 'ATTAQUE' ? 'Défense' : 'Attaque'}
                    </button>
                  ) : null}

                  {CARD_MAP[selectedAllyFighter.cardId]?.evolution && selectedAllyEvolution ? (
                    <button
                      type="button"
                      disabled={!selectedAllyEvolution.eligible}
                      onClick={() => {
                        applyOutcome(evolveFighter(duel, 'player', selectedBoardFighterSlot));
                        clearSelections();
                      }}
                      className={`flex flex-col items-center justify-center rounded-xl border border-[#D4A853] bg-[#2E2212] px-3 py-2 text-center disabled:opacity-45 ${
                        guidedDirective?.target.kind === 'EVOLVE_FIGHTER'
                          ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                          : ''
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD561]">
                        <Zap className="h-3.5 w-3.5" />
                        <span>
                          Évoluer →{' '}
                          {
                            CARD_MAP[
                              CARD_MAP[selectedAllyFighter.cardId]!.evolution!.targetCardId
                            ]?.name
                          }{' '}
                          ({CARD_MAP[selectedAllyFighter.cardId]!.evolution!.cost} Souffle)
                        </span>
                      </span>
                      <span className="mt-0.5 text-[10px] text-[#F2E8D5]/80">
                        {selectedAllyEvolution.reason}
                      </span>
                    </button>
                  ) : null}
                </div>
              ) : null}

              {/* ACTION SOUTIEN ALLIÉ */}
              {selectedAllySupport &&
              selectedBoardSupportSlot !== null &&
              isPlayerTurn &&
              duel.phase === 'ACTION' &&
              !selectedAllySupport.activatedThisTurn ? (
                <button
                  type="button"
                  disabled={
                    (selectedAllySupport.cardId === 'esp_mvet_sagesse' ||
                      selectedAllySupport.cardId === 'esp_souffle_korup') &&
                    duel.player.breath < 1
                  }
                  onClick={() => {
                    applyOutcome(activateSupport(duel, 'player', selectedBoardSupportSlot));
                    clearSelections();
                  }}
                  className={`mt-3 h-11 w-full rounded-xl bg-[#3D6E3B] text-xs font-semibold text-[#F2E8D5] disabled:opacity-35 ${
                    guidedDirective?.target.kind === 'BOARD_SUPPORT'
                      ? 'ring-2 ring-[#FFD561] shadow-[0_0_16px_rgba(255,213,97,0.55)] animate-pulse'
                      : ''
                  }`}
                >
                  {selectedAllySupport.cardId === 'esp_mvet_sagesse' ||
                  selectedAllySupport.cardId === 'esp_souffle_korup'
                    ? 'Activer ce Soutien (1 Souffle · 1/tour)'
                    : 'Activer ce Soutien (1/tour)'}
                </button>
              ) : null}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* MONDE DES ANCÊTRES & EXIL */}
      <AnimatePresence>
        {realmModalSide ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex flex-col justify-end bg-black/70 backdrop-blur-[2px]"
            onClick={() => setRealmModalSide(null)}
          >
            <motion.div
              initial={{ y: 70, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 70, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex max-h-[72%] flex-col rounded-t-3xl border-t border-[#C792EA]/40 bg-[#1B1520] p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <p className="font-display text-sm font-bold text-[#E1B8FF]">
                  Monde des Ancêtres · {duel[realmModalSide].name}
                </p>
                <button
                  type="button"
                  onClick={() => setRealmModalSide(null)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B6A68E]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-2.5 flex-1 space-y-2 overflow-y-auto yori-scroll">
                {duel[realmModalSide].ancestorsWorld.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#B6A68E]">
                    Aucune carte tombée dans le Monde des Ancêtres.
                  </p>
                ) : (
                  duel[realmModalSide].ancestorsWorld.map((inst) => {
                    const c = CARD_MAP[inst.cardId];
                    if (!c) return null;
                    const alreadyUsed = duel[realmModalSide].usedAncestorUids.includes(inst.uid);
                    const canInvokeAncestor =
                      realmModalSide === 'player' &&
                      isPlayerTurn &&
                      duel.phase === 'ACTION' &&
                      c.family === 'ANCETRE' &&
                      Boolean(c.ancestorPowerCost) &&
                      !alreadyUsed &&
                      duel.player.breath >= (c.ancestorPowerCost ?? 99);

                    return (
                      <div
                        key={inst.uid}
                        className="rounded-xl border border-white/10 bg-[#14100E]/80 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display text-xs font-bold text-[#F2E8D5]">{c.name}</p>
                          <span className="text-[10px] text-[#D4A853]">
                            {FAMILY_LABELS[c.family]} · {AFFINITY_META[c.affinity].label}
                          </span>
                        </div>
                        {c.ancestorPowerSummary ? (
                          <p className="mt-1 text-[11px] text-[#E1B8FF]">{c.ancestorPowerSummary}</p>
                        ) : null}
                        {realmModalSide === 'player' && c.family === 'ANCETRE' && c.ancestorPowerCost ? (
                          <button
                            type="button"
                            disabled={!canInvokeAncestor}
                            onClick={() => {
                              applyOutcome(activateAncestorFromGraveyard(duel, 'player', inst.uid));
                              setRealmModalSide(null);
                            }}
                            className="mt-2 h-9 w-full rounded-lg bg-[#6A3D9A] text-xs font-semibold text-[#F2E8D5] disabled:opacity-35"
                          >
                            {alreadyUsed
                              ? 'Influence déjà transmise'
                              : `Activer depuis l’Au-delà (${c.ancestorPowerCost} Souffle)`}
                          </button>
                        ) : null}
                      </div>
                    );
                  })
                )}

                {duel[realmModalSide].exileZone.length > 0 ? (
                  <div className="border-t border-white/10 pt-2">
                    <p className="text-[11px] font-bold text-[#B6A68E]">
                      Zone d’Exil ({duel[realmModalSide].exileZone.length})
                    </p>
                    {duel[realmModalSide].exileZone.map((inst) => (
                      <p key={inst.uid} className="mt-1 text-xs text-[#B6A68E]/80">
                        {CARD_MAP[inst.cardId]?.name}
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* JOURNAL DE DUEL */}
      <AnimatePresence>
        {showLogSheet ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex flex-col justify-end bg-black/60 backdrop-blur-[2px]"
            onClick={() => setShowLogSheet(false)}
          >
            <motion.div
              initial={{ y: 70, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 70, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="flex max-h-[65%] flex-col rounded-t-3xl border-t border-[#D4A853]/35 bg-[#1F1814] p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-2">
                <p className="font-display text-sm font-bold text-[#D4A853]">Chronique du Duel</p>
                <button
                  type="button"
                  onClick={() => setShowLogSheet(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#B6A68E]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto yori-scroll text-xs">
                {duel.log.map((entry) => (
                  <p key={entry.id} className="border-b border-white/5 pb-1 text-[#B6A68E]">
                    <span className="font-mono-num font-semibold text-[#D4A853]">T{entry.turn} · </span>
                    <span className={entry.actor === 'player' ? 'text-[#F2E8D5]' : ''}>
                      {entry.text}
                    </span>
                  </p>
                ))}
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ÉCRAN DE FIN DE PARTIE ENRICHI */}
      <AnimatePresence>
        {duel.winner ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#100C0A]/96 px-5 py-6 backdrop-blur-md"
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  duel.winner === 'player'
                    ? duel.victoryType === 'SPECIAL_CONVERGENCE'
                      ? 'radial-gradient(circle at 50% 24%, rgba(199,146,234,0.28), rgba(212,168,83,0.12) 45%, transparent 72%)'
                      : 'radial-gradient(circle at 50% 24%, rgba(212,168,83,0.26), rgba(200,90,50,0.12) 45%, transparent 72%)'
                    : 'radial-gradient(circle at 50% 24%, rgba(200,90,50,0.20), rgba(59,130,196,0.08) 48%, transparent 72%)',
              }}
              aria-hidden="true"
            />

            <motion.div
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex flex-col items-center pt-2 text-center"
            >
              <motion.div
                initial={{ scale: 0.65, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.06, type: 'spring', stiffness: 240, damping: 18 }}
                className={`flex h-16 w-16 items-center justify-center rounded-2xl border shadow-xl ${
                  duel.winner === 'player'
                    ? duel.victoryType === 'SPECIAL_CONVERGENCE'
                      ? 'border-[#C792EA]/60 bg-[#271834] text-[#E1B8FF]'
                      : 'border-[#D4A853]/65 bg-[#2A2013] text-[#FFD561]'
                    : 'border-[#C85A32]/50 bg-[#291713] text-[#FF8C5A]'
                }`}
              >
                {duel.winner === 'player' ? (
                  duel.victoryType === 'SPECIAL_CONVERGENCE' ? (
                    <Sparkles className="h-8 w-8" />
                  ) : (
                    <Crown className="h-8 w-8" />
                  )
                ) : (
                  <ShieldAlert className="h-8 w-8" />
                )}
              </motion.div>

              <p className="mt-3 text-xs font-semibold text-[#D4A853]">
                {duel.victoryType === 'SPECIAL_CONVERGENCE'
                  ? 'Victoire Spéciale · Convergence des Origines'
                  : duel.winner === 'player'
                  ? 'Épreuve Accomplie'
                  : 'Leçon du Seuil'}
              </p>

              <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-[#F2E8D5]">
                {duel.winner === 'player' ? 'Victoire sur la Table !' : 'Votre Volonté a Cédé'}
              </h2>

              <p className="mt-1.5 max-w-[320px] text-xs leading-relaxed text-[#E7D8C3]/85">
                {duel.victoryReason}
              </p>
            </motion.div>

            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.1, duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 space-y-3"
            >
              <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1A1411]/90 p-3">
                {duel.ai.avatarUrl ? (
                  <img
                    src={duel.ai.avatarUrl}
                    alt={duel.ai.name}
                    referrerPolicy="no-referrer"
                    className="h-11 w-11 shrink-0 rounded-full border border-[#D4A853]/40 object-cover object-top"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-[#F2E8D5]">
                    {duel.ai.name}
                  </p>
                  <p className="truncate text-[11px] text-[#B6A68E]">{duel.ai.title}</p>
                </div>
                <span
                  className={`shrink-0 font-mono-num text-xs font-bold ${
                    duel.winner === 'player' ? 'text-[#9AB87A]' : 'text-[#FF8C5A]'
                  }`}
                >
                  {duel.winner === 'player' ? 'Vaincu' : 'Victorieux'}
                </span>
              </div>

              <div className="rounded-2xl border border-[#D4A853]/25 bg-[#171210]/95 p-3.5">
                <div className="grid grid-cols-3 divide-x divide-white/10 text-center font-mono-num">
                  <div className="px-1">
                    <p className="text-[11px] text-[#B6A68E]">Vos PV</p>
                    <p className="mt-0.5 text-lg font-bold text-[#9AB87A]">{duel.player.hp}</p>
                  </div>
                  <div className="px-1">
                    <p className="text-[11px] text-[#B6A68E]">PV Adversaire</p>
                    <p className="mt-0.5 text-lg font-bold text-[#E38562]">{duel.ai.hp}</p>
                  </div>
                  <div className="px-1">
                    <p className="text-[11px] text-[#B6A68E]">Tours</p>
                    <p className="mt-0.5 text-lg font-bold text-[#D4A853]">{duel.turn}</p>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 pt-3 text-center font-mono-num">
                  <div className="px-1">
                    <p className="text-[10px] text-[#B6A68E]">Cartes jouées</p>
                    <p className="mt-0.5 text-sm font-bold text-[#F2E8D5]">
                      {duel.stats.cardsPlayed}
                    </p>
                  </div>
                  <div className="px-1">
                    <p className="text-[10px] text-[#B6A68E]">Vaincus</p>
                    <p className="mt-0.5 text-sm font-bold text-[#F2E8D5]">
                      {duel.stats.fightersDefeated}
                    </p>
                  </div>
                  <div className="px-1">
                    <p className="text-[10px] text-[#B6A68E]">Dégâts</p>
                    <p className="mt-0.5 text-sm font-bold text-[#F2E8D5]">
                      {duel.stats.totalDamageDealt}
                    </p>
                  </div>
                </div>

                {duel.stats.trapsTriggered > 0 || duel.stats.randomEventsCount > 0 ? (
                  <p className="mt-2.5 border-t border-white/5 pt-2 text-center text-[11px] text-[#B6A68E]">
                    Pièges activés : {duel.stats.trapsTriggered} · Événements aléatoires :{' '}
                    {duel.stats.randomEventsCount}
                  </p>
                ) : null}
              </div>

              <p className="px-2 text-center text-[11px] italic leading-relaxed text-[#B6A68E]">
                {duel.winner === 'player'
                  ? '« Le destin ne s’attend pas : il se grave dans l’acte accompli avec lucidité. »'
                  : '« Chaque échec révèle l’angle mort de la garde. Relève-toi et ajuste ton serment. »'}
              </p>
            </motion.div>

            <motion.div
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.14, duration: 0.25 }}
              className="relative z-10"
            >
              {duel.mode === 'STORY' ? (
                duel.winner === 'player' ? (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => onDuelFinished(duel.winner!)}
                      className="h-12 w-full rounded-xl bg-gradient-to-r from-[#C85A32] to-[#B04924] text-sm font-semibold text-[#F2E8D5] shadow-lg active:scale-[0.98]"
                    >
                      Poursuivre le Récit
                    </button>
                    <button
                      type="button"
                      onClick={onRestartDuel}
                      className="h-11 w-full rounded-xl border border-white/15 bg-[#1B1512] text-xs font-medium text-[#B6A68E] active:scale-[0.98]"
                    >
                      Rejouer ce duel
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={onRestartDuel}
                      className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C85A32] to-[#B04924] text-sm font-semibold text-[#F2E8D5] shadow-lg active:scale-[0.98]"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Rejouer le Duel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuelFinished(duel.winner!)}
                      className="h-11 w-full rounded-xl border border-white/15 bg-[#1B1512] text-xs font-medium text-[#B6A68E] active:scale-[0.98]"
                    >
                      Poursuivre vers l’Épilogue
                    </button>
                  </div>
                )
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onExitDuel}
                    className="h-12 rounded-xl border border-white/15 bg-[#1B1512] text-xs font-medium text-[#B6A68E] active:scale-[0.98]"
                  >
                    Menu
                  </button>
                  <button
                    type="button"
                    onClick={onRestartDuel}
                    className="inline-flex h-12 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C85A32] to-[#B04924] text-sm font-semibold text-[#F2E8D5] shadow-lg active:scale-[0.98]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Rejouer</span>
                  </button>
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* INSTRUCTIONS PLEIN ÉCRAN DU TUTORIEL GUIDÉ */}
      <AnimatePresence>
        {activeBriefing ? (
          <motion.div
            key={activeBriefing.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#100C0A]/96 px-5 py-5 backdrop-blur-md"
          >
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 22%, rgba(212,168,83,0.18), rgba(200,90,50,0.08) 48%, transparent 72%)',
              }}
              aria-hidden="true"
            />

            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10"
            >
              <p className="text-xs font-semibold text-[#D4A853]">
                {activeBriefing.lessonLabel}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold leading-tight text-[#F2E8D5]">
                {activeBriefing.title}
              </h2>
            </motion.div>

            <motion.div
              initial={{ y: 14, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.05, duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex flex-col gap-3"
            >
              {activeBriefing.featuredCardId ? (
                <CardView cardId={activeBriefing.featuredCardId} size="grid" />
              ) : null}

              <div className="space-y-2.5 rounded-2xl border border-[#D4A853]/25 bg-[#191310]/95 p-3.5">
                <div>
                  <p className="text-[11px] font-bold text-[#FFD561]">
                    Choix à effectuer
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#F2E8D5]">
                    {activeBriefing.actionPrompt}
                  </p>
                </div>

                <div className="border-t border-white/10 pt-2.5">
                  <p className="text-[11px] font-bold text-[#9AB87A]">
                    Impact de votre décision
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#E7D8C3]/90">
                    {activeBriefing.impactExplanation}
                  </p>
                </div>
              </div>
            </motion.div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() =>
                setAcknowledgedBriefingIds((prev) =>
                  prev.includes(activeBriefing.id) ? prev : [...prev, activeBriefing.id]
                )
              }
              className="relative z-10 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C85A32] to-[#B04924] px-5 text-sm font-semibold text-[#F2E8D5] shadow-lg"
            >
              <span>Compris · Exécuter sur le plateau</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
