import React, { useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, Pause, Play } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { DialogueChoice, DialogueNode } from '../types/yori';

interface StoryViewProps {
  title?: string;
  subtitle?: string;
  nodes: DialogueNode[];
  actionLabelOnFinish: string;
  onChoiceMade?: (choice: DialogueChoice) => void;
  onFinish: () => void;
}

const AUTO_ADVANCE_SECONDS = 7.5;

function getKenBurnsFrames(motionType: DialogueNode['sceneMotion']) {
  switch (motionType) {
    case 'zoom_out':
      return {
        initial: { scale: 1.12, x: 0, y: -6 },
        animate: { scale: 1.01, x: 0, y: 0 },
      };
    case 'pan_right':
      return {
        initial: { scale: 1.09, x: -14, y: 0 },
        animate: { scale: 1.09, x: 14, y: -4 },
      };
    case 'pan_left':
      return {
        initial: { scale: 1.09, x: 14, y: 0 },
        animate: { scale: 1.09, x: -14, y: -4 },
      };
    case 'float_focus':
      return {
        initial: { scale: 1.03, x: -4, y: 6 },
        animate: { scale: 1.09, x: 4, y: -8 },
      };
    case 'zoom_in':
    default:
      return {
        initial: { scale: 1.0, x: 0, y: 4 },
        animate: { scale: 1.09, x: 0, y: -6 },
      };
  }
}

function getMoodParticleColor(mood: DialogueNode['ambientMood']): string {
  switch (mood) {
    case 'water':
      return 'bg-[#7CC0FF]/65';
    case 'ether':
      return 'bg-[#D6A6FF]/70';
    case 'dawn':
      return 'bg-[#F5D07B]/70';
    case 'embers':
    default:
      return 'bg-[#FF944D]/75';
  }
}

const STORY_PARTICLES = [
  { id: 0, left: '14%', bottom: '32%', size: 'h-1.5 w-1.5', duration: 4.8, delay: 0.1 },
  { id: 1, left: '31%', bottom: '28%', size: 'h-1 w-1', duration: 5.4, delay: 0.9 },
  { id: 2, left: '48%', bottom: '36%', size: 'h-1.5 w-1.5', duration: 4.4, delay: 0.4 },
  { id: 3, left: '66%', bottom: '30%', size: 'h-1 w-1', duration: 5.9, delay: 1.2 },
  { id: 4, left: '82%', bottom: '34%', size: 'h-1.5 w-1.5', duration: 4.9, delay: 0.6 },
  { id: 5, left: '24%', bottom: '46%', size: 'h-1 w-1', duration: 5.2, delay: 1.7 },
  { id: 6, left: '72%', bottom: '48%', size: 'h-1 w-1', duration: 4.6, delay: 1.4 },
];

export const StoryView: React.FC<StoryViewProps> = ({
  nodes,
  actionLabelOnFinish,
  onChoiceMade,
  onFinish,
}) => {
  const nodesSignature = nodes.map((n) => n.id).join('|');
  const [currentNodeId, setCurrentNodeId] = useState<string>(nodes[0]?.id ?? '');
  const [history, setHistory] = useState<string[]>([]);
  const [autoPlay, setAutoPlay] = useState<boolean>(true);

  useEffect(() => {
    setCurrentNodeId(nodes[0]?.id ?? '');
    setHistory([]);
    setAutoPlay(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodesSignature]);

  const currentNode = nodes.find((n) => n.id === currentNodeId) ?? nodes[0];

  const hasChoices = Boolean(currentNode?.choices && currentNode.choices.length > 0);
  const canAutoAdvance = Boolean(autoPlay && currentNode && !hasChoices && currentNode.nextNodeId);

  useEffect(() => {
    if (!canAutoAdvance || !currentNode?.nextNodeId) return;
    const nextId = currentNode.nextNodeId;
    const timer = window.setTimeout(() => {
      setHistory((prev) => [...prev, currentNode.id]);
      setCurrentNodeId(nextId);
    }, AUTO_ADVANCE_SECONDS * 1000);
    return () => window.clearTimeout(timer);
  }, [canAutoAdvance, currentNode]);

  if (!currentNode) return null;

  const previousNodeId = history.length > 0 ? history[history.length - 1] : null;
  const previousNode = previousNodeId ? nodes.find((n) => n.id === previousNodeId) : null;
  const canGoBack = Boolean(previousNode && !(previousNode.choices && previousNode.choices.length > 0));

  const handleAdvance = () => {
    if (currentNode.nextNodeId) {
      setHistory((prev) => [...prev, currentNode.id]);
      setCurrentNodeId(currentNode.nextNodeId);
    } else {
      onFinish();
    }
  };

  const handleGoBack = () => {
    if (!canGoBack || !previousNodeId) return;
    setHistory((prev) => prev.slice(0, -1));
    setCurrentNodeId(previousNodeId);
  };

  const handleChoice = (choice: DialogueChoice) => {
    onChoiceMade?.(choice);
    if (choice.nextNodeId) {
      setHistory((prev) => [...prev, currentNode.id]);
      setCurrentNodeId(choice.nextNodeId);
    } else {
      onFinish();
    }
  };

  const kbFrames = getKenBurnsFrames(currentNode.sceneMotion);
  const particleClass = getMoodParticleColor(currentNode.ambientMood);
  const metaLabel = currentNode.tutorialBadge ?? currentNode.speakerRole;

  return (
    <div className="relative flex h-full w-full flex-col justify-end overflow-hidden bg-[#0E0A08]">
      {/* ARRIÈRE-PLAN ILLUSTRÉ PLEIN ÉCRAN (Ken Burns + Fondu enchaîné) */}
      <div className="absolute inset-0 overflow-hidden">
        <AnimatePresence mode="sync">
          <motion.div
            key={currentNode.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="absolute inset-0"
          >
            {currentNode.portraitUrl ? (
              <motion.img
                src={currentNode.portraitUrl}
                alt={currentNode.speaker}
                referrerPolicy="no-referrer"
                initial={kbFrames.initial}
                animate={kbFrames.animate}
                transition={{ duration: 9.5, ease: 'linear' }}
                className="h-full w-full object-cover object-[50%_25%]"
              />
            ) : (
              <div className="h-full w-full bg-gradient-to-b from-[#2A1D17] to-[#120D0B]" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Particules ambiantes légères */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {STORY_PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              style={{ left: p.left, bottom: p.bottom }}
              initial={{ opacity: 0, y: 12 }}
              animate={{
                opacity: [0, 0.75, 0],
                y: [-4, -76],
                x: [0, p.id % 2 === 0 ? 8 : -8],
              }}
              transition={{
                duration: p.duration,
                delay: p.delay,
                repeat: Infinity,
                ease: 'easeOut',
              }}
              className={`absolute rounded-full ${p.size} ${particleClass}`}
            />
          ))}
        </div>

        {/* Voile léger uniquement sur le bas pour laisser l'illustration pleinement visible */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(14,10,8,0) 0%, rgba(14,10,8,0) 50%, rgba(14,10,8,0.42) 68%, rgba(12,9,7,0.86) 84%, rgba(10,8,6,0.96) 100%)',
          }}
        />
      </div>

      {/* BOUTON PAUSE/LECTURE DISCRET EN HAUT À DROITE */}
      {!hasChoices && currentNode.nextNodeId ? (
        <button
          type="button"
          onClick={() => setAutoPlay((v) => !v)}
          aria-label={autoPlay ? 'Mettre en pause le défilement' : 'Reprendre le défilement'}
          className="absolute right-3 top-3 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0E0A08]/45 text-[#F2E8D5]/90 backdrop-blur-sm active:scale-95"
        >
          {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>
      ) : null}

      {/* ZONE NARRATIVE BASSE COMPACTE */}
      <div className="relative z-20 shrink-0 px-3 pb-3 pt-1">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentNode.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col gap-2"
          >
            <div className="rounded-xl border border-[#D4A853]/20 bg-[#120D0B]/78 px-3 py-2.5 shadow-xl backdrop-blur-md">
              <p className="truncate text-[11px]">
                <span className="font-display font-bold text-[#F2E8D5]">{currentNode.speaker}</span>
                {metaLabel ? (
                  <span className="font-medium text-[#D4A853]"> · {metaLabel}</span>
                ) : null}
              </p>

              <p className="mt-1 text-[12.5px] leading-snug text-[#F5ECDD]">
                {currentNode.text}
              </p>

              {currentNode.philosophicalNote ? (
                <p className="mt-1.5 text-[10.5px] italic leading-tight text-[#D4A853]/90">
                  {currentNode.philosophicalNote}
                </p>
              ) : null}
            </div>

            {currentNode.choices && currentNode.choices.length > 0 ? (
              <div className="flex flex-col gap-1.5">
                {currentNode.choices.map((choice, idx) => (
                  <motion.button
                    key={choice.id}
                    type="button"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * (idx + 1), duration: 0.18 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleChoice(choice)}
                    className="flex w-full flex-col items-start rounded-xl border border-[#D4A853]/35 bg-[#1D1511]/85 px-3 py-2 text-left backdrop-blur-sm"
                  >
                    <span className="text-[11.5px] font-medium leading-tight text-[#F2E8D5]">
                      {choice.label}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-[#D4A853]">
                      {choice.consequenceHint}
                    </span>
                  </motion.button>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-2">
                {canGoBack ? (
                  <button
                    type="button"
                    onClick={handleGoBack}
                    aria-label="Scène précédente"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-[#18120F]/85 text-[#B6A68E] backdrop-blur-sm active:scale-95"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                ) : null}

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={handleAdvance}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C85A32] to-[#B04924] px-4 text-xs font-semibold text-[#F2E8D5] shadow-lg"
                >
                  <span>{currentNode.nextNodeId ? 'Suivant' : actionLabelOnFinish}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </motion.button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
};
