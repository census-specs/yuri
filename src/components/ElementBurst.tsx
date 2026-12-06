import React from 'react';
import { motion } from 'motion/react';
import type { Affinity, ImpactTier } from '../types/yori';

/**
 * ELEMENT BURST — effets d'impact élémentaires en SVG animé.
 * Chaque affinité possède sa propre scène : langues de feu, gerbes d'eau,
 * éclats de roche, tourbillons d'air, éclairs, feuilles, étoiles d'éther.
 * Tout est déterministe (seed) pour rester stable entre deux rendus.
 */

type Tier = ImpactTier;

const TIER_SCALE: Record<Tier, number> = {
  LIGHT: 0.78,
  NORMAL: 1,
  HEAVY: 1.22,
  CRITICAL: 1.45,
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ElementBurstProps {
  affinity: Affinity;
  colorHex: string;
  glowHex: string;
  /** Teinte secondaire de l'affinité, pour alterner les particules. */
  secondaryHex?: string;
  tier?: Tier;
  /** Délai (ms) avant le déclenchement, pour synchroniser avec l'arrivée du projectile. */
  delayMs?: number;
  /** Graine déterministe (ex. clé de l'attaque) pour varier les angles. */
  seed?: number;
  /** Attaque bloquée par une défense : éclat réduit et bleuté. */
  blocked?: boolean;
  /** Version réduite pour les micro-effets (soins, souffle, soutiens). */
  compact?: boolean;
}

/* ---------- Scènes élémentaires (retournent des particules animées) ---------- */

function FeuParticles({ rng, d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      {[0, 1, 2].map((i) => {
        const x = (rng() - 0.5) * 46 * s;
        const rot = (rng() - 0.5) * 40;
        return (
          <motion.svg
            key={`flame-${i}`}
            viewBox="0 0 24 40"
            className="absolute left-1/2 top-1/2 h-14 w-9"
            style={{ x: -18 + x, y: -20 * s }}
            initial={{ opacity: 0, scaleY: 0.3, rotate: rot * 0.4 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [-20 * s, -20 * s - 30 * s, -20 * s - 52 * s],
              scaleY: [0.3, 1.2, 1, 0.1],
              scaleX: [0.5, 1, 0.85, 0.2],
              rotate: [rot * 0.4, rot, rot * 0.7],
            }}
            transition={{ duration: 0.78, delay: d + i * 0.06, ease: 'easeOut' }}
          >
            <path
              d="M12 1 C17 9, 21 13, 21 24 C21 32, 17 38, 12 39 C7 38, 3 32, 3 24 C3 16, 8 10, 12 1 Z"
              fill={color}
              opacity="0.9"
            />
            <path
              d="M12 12 C15 17, 17 20, 17 26 C17 31, 15 34, 12 35 C9 34, 7 31, 7 26 C7 21, 9 17, 12 12 Z"
              fill={secondary}
            />
            <path d="M12 22 C13.4 25, 14 26.5, 14 29 C14 31.5, 13 33, 12 33.5 C11 33, 10 31.5, 10 29 C10 26.5, 10.6 25, 12 22 Z" fill="#FFF6C8" />
          </motion.svg>
        );
      })}
      {[0, 1, 2, 3].map((i) => {
        const angle = rng() * Math.PI * 2;
        const dist = (26 + rng() * 30) * s;
        return (
          <motion.span
            key={`spark-${i}`}
            className="absolute left-1/2 top-1/2 block h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: i % 2 ? '#FFD561' : '#FFF4B0', boxShadow: `0 0 8px ${secondary}` }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist - 12,
              opacity: [0, 1, 1, 0],
              scale: [0.4, 1.2, 0.8, 0.2],
            }}
            transition={{ duration: 0.62, delay: d + 0.05 + i * 0.04, ease: 'easeOut' }}
          />
        );
      })}
    </>
  );
}

function EauParticles({ rng, d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      {[0, 1].map((i) => (
        <motion.span
          key={`ripple-${i}`}
          className="absolute left-1/2 top-1/2 block rounded-full border-2"
          style={{ borderColor: i ? secondary : color, width: 30 * s, height: 30 * s, x: '-50%', y: '-50%' }}
          initial={{ opacity: 0.95, scale: 0.25 }}
          animate={{ opacity: 0, scale: 2.6 }}
          transition={{ duration: 0.66, delay: d + i * 0.12, ease: 'easeOut' }}
        />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI * 2 + rng() * 0.5;
        const dist = (30 + rng() * 22) * s;
        return (
          <motion.svg
            key={`drop-${i}`}
            viewBox="0 0 16 20"
            className="absolute left-1/2 top-1/2 h-4 w-3.5"
            initial={{ x: -7, y: -10, opacity: 0, scale: 0.5, rotate: 0 }}
            animate={{
              x: -7 + Math.cos(angle) * dist,
              y: [-10, -10 - 22 * s, -10 + Math.sin(angle) * dist + 14],
              opacity: [0, 1, 1, 0],
              scale: [0.5, 1.1, 1, 0.6],
              rotate: [0, 180 * (rng() > 0.5 ? 1 : -1)],
            }}
            transition={{ duration: 0.72, delay: d + i * 0.035, ease: 'easeOut' }}
          >
            <path d="M8 1 C11 7, 14 10, 14 13.5 C14 17, 11 19, 8 19 C5 19, 2 17, 2 13.5 C2 10, 5 7, 8 1 Z" fill={i % 2 ? color : secondary} />
          </motion.svg>
        );
      })}
      <motion.svg
        viewBox="0 0 60 24"
        className="absolute left-1/2 top-1/2 h-6 w-14"
        style={{ x: '-50%', y: '-90%' }}
        initial={{ opacity: 0, scaleX: 0.3 }}
        animate={{ opacity: [0, 1, 0], scaleX: [0.3, 1.25, 1.5], y: ['-90%', '-130%', '-95%'] }}
        transition={{ duration: 0.6, delay: d, ease: 'easeOut' }}
      >
        <path d="M2 22 C14 4, 46 4, 58 22" fill="none" stroke={secondary} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      </motion.svg>
    </>
  );
}

function TerreParticles({ rng, d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      {[0, 1, 2, 3].map((i) => {
        const angle = (i / 4) * Math.PI * 2 + rng() * 0.7;
        const dist = (30 + rng() * 26) * s;
        const size = (10 + rng() * 10) * s;
        return (
          <motion.svg
            key={`rock-${i}`}
            viewBox="0 0 20 20"
            className="absolute left-1/2 top-1/2"
            style={{ width: size, height: size, x: -size / 2, y: -size / 2 }}
            initial={{ x: -size / 2, y: -size / 2, opacity: 0, scale: 0.4, rotate: 0 }}
            animate={{
              x: -size / 2 + Math.cos(angle) * dist,
              y: [-size / 2, -size / 2 - 26 * s, -size / 2 + 26 * s],
              opacity: [0, 1, 1, 0],
              rotate: [0, (rng() > 0.5 ? 1 : -1) * (120 + rng() * 160)],
              scale: [0.4, 1, 1, 0.7],
            }}
            transition={{ duration: 0.8, delay: d + i * 0.04, ease: 'easeOut' }}
          >
            <polygon points="10,1 18,6 19,14 12,19 3,17 1,8" fill={color} stroke={secondary} strokeWidth="1.4" />
            <polygon points="10,5 15,8 15,13 10,16 5,13 5,8" fill="rgba(255,255,255,0.18)" />
          </motion.svg>
        );
      })}
      {[0, 1].map((i) => (
        <motion.span
          key={`dust-${i}`}
          className="absolute left-1/2 top-1/2 block rounded-full bg-[#C9B48A]"
          style={{ width: 26 * s, height: 26 * s, filter: 'blur(4px)', x: '-50%', y: '-50%' }}
          initial={{ opacity: 0.7, scale: 0.3 }}
          animate={{ opacity: 0, scale: 2.2 + i * 0.5 }}
          transition={{ duration: 0.7, delay: d + 0.06 + i * 0.08, ease: 'easeOut' }}
        />
      ))}
    </>
  );
}

function AirParticles({ rng, d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <motion.svg
          key={`swirl-${i}`}
          viewBox="0 0 64 64"
          className="absolute left-1/2 top-1/2 h-16 w-16"
          style={{ x: '-50%', y: '-50%' }}
          initial={{ opacity: 0, rotate: 0, scale: 0.4 }}
          animate={{ opacity: [0, 0.95, 0], rotate: 140 + i * 60, scale: [0.4, 1.1 * s, 1.5 * s] }}
          transition={{ duration: 0.62, delay: d + i * 0.07, ease: 'easeOut' }}
        >
          <circle
            cx="32"
            cy="32"
            r="24"
            fill="none"
            stroke={i % 2 ? secondary : color}
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="46 105"
          />
        </motion.svg>
      ))}
      {[0, 1, 2, 3].map((i) => {
        const y = (rng() - 0.5) * 44 * s;
        const len = (30 + rng() * 26) * s;
        return (
          <motion.span
            key={`streak-${i}`}
            className="absolute left-1/2 top-1/2 block rounded-full"
            style={{
              height: 3,
              width: len,
              background: `linear-gradient(90deg, transparent, ${i % 2 ? secondary : color}, transparent)`,
              filter: 'blur(0.6px)',
            }}
            initial={{ x: -len / 2, y: -1.5, opacity: 0, scaleX: 0.2 }}
            animate={{
              x: [-len / 2 - 26, -len / 2 + 30],
              y: -1.5 + y,
              opacity: [0, 0.95, 0],
              scaleX: [0.2, 1, 0.5],
            }}
            transition={{ duration: 0.5, delay: d + i * 0.05, ease: 'easeOut' }}
          />
        );
      })}
    </>
  );
}

function FoudreParticles({ d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      <motion.span
        className="absolute left-1/2 top-1/2 block rounded-full"
        style={{
          width: 70 * s,
          height: 70 * s,
          background: 'radial-gradient(circle, #FFFFFF 0%, #FFF3A1 34%, transparent 72%)',
          x: '-50%',
          y: '-50%',
        }}
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0.35, 0.8, 0], scale: [0.2, 1.3, 0.9, 1.5, 1.9] }}
        transition={{ duration: 0.5, delay: d, ease: 'easeOut' }}
      />
      {[0, 1].map((i) => (
        <motion.svg
          key={`bolt-${i}`}
          viewBox="0 0 24 44"
          className="absolute left-1/2 top-1/2 h-16 w-9"
          style={{ x: i === 0 ? '-70%' : '10%', y: '-50%' }}
          initial={{ opacity: 0, scaleY: 0.3 }}
          animate={{ opacity: [0, 1, 0.25, 1, 0], scaleY: [0.3, 1.1, 1, 0.95, 0.4], rotate: [i ? 14 : -10, i ? 6 : -4] }}
          transition={{ duration: 0.48, delay: d + i * 0.09, ease: 'easeOut' }}
        >
          <polygon points="14,0 5,20 11,20 7,44 20,17 13,17 19,0" fill={i ? secondary : '#FFF3A1'} stroke={color} strokeWidth="1" />
        </motion.svg>
      ))}
      {[0, 1, 2].map((i) => (
        <motion.span
          key={`spark-${i}`}
          className="absolute left-1/2 top-1/2 block h-1 w-1 rounded-full bg-[#FFF6C8]"
          style={{ boxShadow: `0 0 7px ${secondary}` }}
          initial={{ x: 0, y: 0, opacity: 0 }}
          animate={{ x: (i - 1) * 42 * s, y: (i - 1) * -30 * s, opacity: [0, 1, 0], scale: [0.5, 1.4, 0.3] }}
          transition={{ duration: 0.45, delay: d + 0.1 + i * 0.05, ease: 'easeOut' }}
        />
      ))}
    </>
  );
}

function VegetationParticles({ rng, d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const angle = (i / 5) * Math.PI * 2 + rng() * 0.6;
        const dist = (32 + rng() * 24) * s;
        return (
          <motion.svg
            key={`leaf-${i}`}
            viewBox="0 0 20 20"
            className="absolute left-1/2 top-1/2 h-5 w-5"
            initial={{ x: -10, y: -10, opacity: 0, scale: 0.4, rotate: 0 }}
            animate={{
              x: -10 + Math.cos(angle) * dist,
              y: [-10, -10 - 18 * s, -10 + 26 * s],
              opacity: [0, 1, 1, 0],
              rotate: [0, 200 + rng() * 220],
              scale: [0.4, 1.1, 1, 0.8],
            }}
            transition={{ duration: 0.85, delay: d + i * 0.045, ease: 'easeOut' }}
          >
            <path d="M10 1 C16 5, 19 11, 10 19 C1 11, 4 5, 10 1 Z" fill={i % 2 ? color : secondary} stroke="#2F5D2A" strokeWidth="0.8" />
            <path d="M10 3 L10 17" stroke="#2F5D2A" strokeWidth="1" />
          </motion.svg>
        );
      })}
      {[0, 1].map((i) => (
        <motion.svg
          key={`vine-${i}`}
          viewBox="0 0 64 40"
          className="absolute left-1/2 top-1/2 h-10 w-16"
          style={{ x: '-50%', y: '-50%', scaleX: i ? -1 : 1 }}
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: [0, 0.9, 0], scale: [0.6, 1.1 * s, 1.3 * s] }}
          transition={{ duration: 0.66, delay: d + i * 0.08, ease: 'easeOut' }}
        >
          <motion.path
            d="M4 36 C18 34, 22 20, 34 18 C46 16, 54 10, 60 4"
            fill="none"
            stroke={i ? secondary : color}
            strokeWidth="2.6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: [0, 1, 1] }}
            transition={{ duration: 0.6, delay: d + i * 0.08, ease: 'easeOut' }}
          />
        </motion.svg>
      ))}
    </>
  );
}

function EtherParticles({ rng, d, s, color, secondary }: { rng: () => number; d: number; s: number; color: string; secondary: string }) {
  return (
    <>
      <motion.svg
        viewBox="0 0 40 40"
        className="absolute left-1/2 top-1/2 h-12 w-12"
        style={{ x: '-50%', y: '-50%' }}
        initial={{ opacity: 0, scale: 0.2, rotate: 0 }}
        animate={{ opacity: [0, 1, 0.6, 0], scale: [0.2, 1.35 * s, 1.1 * s, 0.4], rotate: [0, 60, 120] }}
        transition={{ duration: 0.7, delay: d, ease: 'easeOut' }}
      >
        <polygon
          points="20,0 24,14 38,16 26,24 30,38 20,29 10,38 14,24 2,16 16,14"
          fill={secondary}
          stroke={color}
          strokeWidth="1.2"
          opacity="0.95"
        />
      </motion.svg>
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const angle = (i / 6) * Math.PI * 2 + rng() * 0.4;
        const dist = (26 + rng() * 20) * s;
        return (
          <motion.span
            key={`mote-${i}`}
            className="absolute left-1/2 top-1/2 block h-2 w-2 rounded-full"
            style={{ backgroundColor: i % 2 ? secondary : '#F6EFD9', boxShadow: `0 0 9px ${secondary}` }}
            initial={{ x: 0, y: 0, opacity: 0, scale: 0.4 }}
            animate={{
              x: Math.cos(angle) * dist,
              y: Math.sin(angle) * dist,
              opacity: [0, 1, 0],
              scale: [0.4, 1.3, 0.4],
            }}
            transition={{ duration: 0.66, delay: d + i * 0.04, ease: 'easeOut' }}
          />
        );
      })}
      {[0, 1, 2].map((i) => (
        <motion.span
          key={`prism-${i}`}
          className="absolute left-1/2 top-1/2 block"
          style={{
            width: 5 * s,
            height: 16 * s,
            background: `linear-gradient(180deg, #F6EFD9, ${secondary})`,
            clipPath: 'polygon(50% 0, 100% 30%, 50% 100%, 0 30%)',
          }}
          initial={{ x: 0, y: 0, opacity: 0, rotate: i * 120 }}
          animate={{
            x: Math.cos(i * 2.1) * 40 * s,
            y: Math.sin(i * 2.1) * 40 * s,
            opacity: [0, 1, 0],
            rotate: [i * 120, i * 120 + 140],
            scale: [0.5, 1.1, 0.3],
          }}
          transition={{ duration: 0.72, delay: d + 0.04 + i * 0.05, ease: 'easeOut' }}
        />
      ))}
    </>
  );
}

/* ---------- Composant principal ---------- */

export function ElementBurst({
  affinity,
  colorHex,
  glowHex,
  secondaryHex,
  tier = 'NORMAL',
  delayMs = 0,
  seed = 1,
  blocked = false,
  compact = false,
}: ElementBurstProps) {
  const rng = mulberry32(seed * 7919 + 13);
  const s = TIER_SCALE[tier] * (compact ? 0.62 : 1);
  const d = delayMs / 1000;
  const color = blocked ? '#7CC0FF' : colorHex;
  const secondary = blocked ? '#B9E2FF' : secondaryHex ?? colorHex;

  const particles = (() => {
    switch (affinity) {
      case 'EAU':
        return <EauParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
      case 'TERRE':
        return <TerreParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
      case 'AIR':
        return <AirParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
      case 'FOUDRE':
        return <FoudreParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
      case 'VEGETATION':
        return <VegetationParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
      case 'ETHER':
        return <EtherParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
      case 'FEU':
      default:
        return <FeuParticles rng={rng} d={d} s={s} color={color} secondary={secondary} />;
    }
  })();

  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/2 z-36"
      style={{ width: 160 * s, height: 160 * s, transform: 'translate(-50%, -50%)' }}
      aria-hidden="true"
    >
      {/* Flash central */}
      <motion.span
        className="absolute left-1/2 top-1/2 block rounded-full"
        style={{
          width: 54 * s,
          height: 54 * s,
          background: `radial-gradient(circle, #FFFFFF 0%, ${color} 40%, transparent 74%)`,
          filter: 'blur(1px)',
          x: '-50%',
          y: '-50%',
        }}
        initial={{ opacity: 0, scale: 0.2 }}
        animate={{ opacity: [0, 1, 0.55, 0], scale: [0.2, 1.5, 1.2, 2] }}
        transition={{ duration: 0.5, delay: d, ease: 'easeOut' }}
      />
      {/* Onde de choc */}
      <motion.span
        className="absolute left-1/2 top-1/2 block rounded-full border-2"
        style={{ borderColor: color, width: 44 * s, height: 44 * s, x: '-50%', y: '-50%' }}
        initial={{ opacity: 0.9, scale: 0.2 }}
        animate={{ opacity: 0, scale: 3 }}
        transition={{ duration: 0.62, delay: d + 0.03, ease: 'easeOut' }}
      />
      {particles}
    </div>
  );
}

/* ---------- Étiquette flottante de dégâts / soins ---------- */

export function FloatLabel({
  label,
  colorHex,
  kind,
}: {
  label: string;
  colorHex: string;
  kind: 'damage' | 'heal' | 'breath';
}) {
  const palette =
    kind === 'heal'
      ? { border: 'rgba(174,232,136,0.55)', bg: 'rgba(24,41,26,0.96)', text: '#AEE888', glow: 'rgba(174,232,136,0.45)' }
      : kind === 'breath'
      ? { border: 'rgba(255,213,97,0.55)', bg: 'rgba(42,32,24,0.96)', text: '#FFD561', glow: 'rgba(255,213,97,0.45)' }
      : { border: `${colorHex}88`, bg: 'rgba(58,20,14,0.95)', text: '#FFB08A', glow: colorHex };
  return (
    <motion.div
      initial={{ opacity: 0, x: '-50%', y: 8, scale: 0.55 }}
      animate={{ opacity: [0, 1, 1, 0], x: '-50%', y: [8, -4, -14, -30], scale: [0.55, 1.22, 1, 0.92] }}
      transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1] }}
      className="pointer-events-none absolute left-1/2 top-1/3 z-40 whitespace-nowrap rounded-lg border px-2.5 py-1 font-mono-num text-sm font-black shadow-xl"
      style={{ borderColor: palette.border, backgroundColor: palette.bg, color: palette.text, boxShadow: `0 0 18px ${palette.glow}` }}
    >
      {label}
    </motion.div>
  );
}

/* ---------- Arc de lacération (SLASH) ---------- */

export function SlashArc({ colorHex, seed = 1 }: { colorHex: string; seed?: number }) {
  const rng = mulberry32(seed * 104729 + 7);
  const rot = -30 + rng() * 120;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-40" style={{ transform: 'translate(-50%,-50%)' }} aria-hidden="true">
      <motion.svg
        viewBox="0 0 120 48"
        className="h-12 w-32"
        style={{ filter: `drop-shadow(0 0 10px ${colorHex})` }}
        initial={{ opacity: 0, scale: 0.7, rotate: rot }}
        animate={{ opacity: [0, 1, 0], scale: [0.7, 1.15, 1.3], rotate: rot }}
        transition={{ duration: 0.55, ease: 'easeOut' }}
      >
        <defs>
          <linearGradient id={`slashg-${seed}`} x1="0" x2="1">
            <stop offset="0" stopColor="transparent" />
            <stop offset="0.5" stopColor={colorHex} />
            <stop offset="0.55" stopColor="#FFF4D9" />
            <stop offset="1" stopColor="transparent" />
          </linearGradient>
        </defs>
        <motion.path
          d="M4 38 C 40 6, 80 6, 116 30"
          fill="none"
          stroke={`url(#slashg-${seed})`}
          strokeWidth="4.5"
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: [0, 1, 1] }}
          transition={{ duration: 0.4, ease: 'easeOut' }}
        />
        <motion.path
          d="M8 44 C 44 16, 82 14, 112 40"
          fill="none"
          stroke={`url(#slashg-${seed})`}
          strokeWidth="2"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.7 }}
          animate={{ pathLength: [0, 1, 1], opacity: [0.7, 0.9, 0] }}
          transition={{ duration: 0.46, delay: 0.05, ease: 'easeOut' }}
        />
      </motion.svg>
    </div>
  );
}

/* ---------- Garde au bouclier (SHIELD_BLOCK) ---------- */

export function ShieldGuard({ colorHex }: { colorHex: string }) {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-40" style={{ transform: 'translate(-50%,-50%)' }} aria-hidden="true">
      <motion.svg
        viewBox="0 0 64 64"
        className="h-24 w-24"
        style={{ filter: `drop-shadow(0 0 14px ${colorHex})` }}
        initial={{ opacity: 0, scale: 0.4, rotate: -8 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.18, 1, 0.9], rotate: [-8, 3, 0, 0] }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
      >
        <polygon
          points="32,4 56,16 56,40 32,60 8,40 8,16"
          fill={`${colorHex}30`}
          stroke={colorHex}
          strokeWidth="2.5"
        />
        <path
          d="M32 16 C38 22, 44 25, 44 32 C44 42, 38 48, 32 51 C26 48, 20 42, 20 32 C20 25, 26 22, 32 16 Z"
          fill={`${colorHex}55`}
          stroke="#B9E2FF"
          strokeWidth="1.6"
        />
        <motion.circle
          cx="32"
          cy="34"
          r="20"
          fill="none"
          stroke="#B9E2FF"
          strokeWidth="1.5"
          initial={{ opacity: 0.8, scale: 0.5 }}
          animate={{ opacity: 0, scale: 1.5 }}
          transition={{ duration: 0.6, delay: 0.15, ease: 'easeOut' }}
          style={{ originX: '50%', originY: '50%' }}
        />
      </motion.svg>
    </div>
  );
}

/* ---------- Destruction de carte (SHATTER) ---------- */

export function ShatterShards({ colorHex, seed = 1 }: { colorHex: string; seed?: number }) {
  const rng = mulberry32(seed * 31337 + 3);
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-40" style={{ transform: 'translate(-50%,-50%)' }} aria-hidden="true">
      {Array.from({ length: 8 }).map((_, i) => {
        const angle = (i / 8) * Math.PI * 2 + rng() * 0.5;
        const dist = (30 + rng() * 34) * 1;
        const size = 8 + rng() * 12;
        return (
          <motion.svg
            key={i}
            viewBox="0 0 12 12"
            className="absolute left-1/2 top-1/2"
            style={{ width: size, height: size, x: -size / 2, y: -size / 2, filter: `drop-shadow(0 0 5px ${colorHex})` }}
            initial={{ x: -size / 2, y: -size / 2, opacity: 0, scale: 0.5, rotate: 0 }}
            animate={{
              x: -size / 2 + Math.cos(angle) * dist,
              y: [-size / 2, -size / 2 - 18, -size / 2 + 30],
              opacity: [0, 1, 1, 0],
              rotate: [0, (rng() > 0.5 ? 1 : -1) * (140 + rng() * 200)],
              scale: [0.5, 1, 1, 0.6],
            }}
            transition={{ duration: 0.78, delay: i * 0.025, ease: 'easeOut' }}
          >
            <polygon points="6,0 11,4 9,11 3,11 1,4" fill={colorHex} stroke="#FFF4D9" strokeWidth="0.8" />
          </motion.svg>
        );
      })}
      <motion.span
        className="absolute left-1/2 top-1/2 block rounded-full border-2 border-dashed"
        style={{ borderColor: colorHex, width: 46, height: 46, x: '-50%', y: '-50%' }}
        initial={{ opacity: 0.9, scale: 0.3, rotate: 0 }}
        animate={{ opacity: 0, scale: 2.2, rotate: 70 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      />
    </div>
  );
}

/* ---------- Sceau de piège (TRAP_FLASH) ---------- */

export function SealGlyph() {
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-40" style={{ transform: 'translate(-50%,-50%)' }} aria-hidden="true">
      <motion.svg
        viewBox="0 0 64 64"
        className="h-24 w-24"
        style={{ filter: 'drop-shadow(0 0 12px #7CC0FF)' }}
        initial={{ opacity: 0, scale: 0.35, rotate: -20 }}
        animate={{ opacity: [0, 1, 1, 0], scale: [0.35, 1.15, 1, 1.35], rotate: [-20, 4, 0, 8] }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
      >
        <circle cx="32" cy="32" r="26" fill="rgba(59,130,196,0.28)" stroke="#7CC0FF" strokeWidth="2.4" />
        <circle cx="32" cy="32" r="17" fill="none" stroke="#B9E2FF" strokeWidth="1.4" strokeDasharray="5 4" />
        <polygon points="32,18 44,32 32,46 20,32" fill="rgba(124,192,255,0.4)" stroke="#B9E2FF" strokeWidth="1.8" />
        <motion.circle
          cx="32"
          cy="32"
          r="24"
          fill="none"
          stroke="#B9E2FF"
          strokeWidth="1.2"
          initial={{ opacity: 0.9, scale: 0.6 }}
          animate={{ opacity: 0, scale: 1.45 }}
          transition={{ duration: 0.55, delay: 0.12, ease: 'easeOut' }}
          style={{ originX: '50%', originY: '50%' }}
        />
      </motion.svg>
    </div>
  );
}

/* ---------- Anneaux pour effets de zone (SHOCKWAVE, EVOLUTION, EVENT, SUPPORT...) ---------- */

export function ElementRings({
  colorHex,
  glowHex,
  compact = false,
  dashed = false,
}: {
  colorHex: string;
  glowHex: string;
  compact?: boolean;
  dashed?: boolean;
}) {
  const size = compact ? 40 : 60;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/2 z-40" style={{ transform: 'translate(-50%,-50%)' }} aria-hidden="true">
      {[0, 1].map((i) => (
        <motion.span
          key={i}
          className="absolute left-1/2 top-1/2 block rounded-full border-2"
          style={{
            borderColor: colorHex,
            borderStyle: dashed ? 'dashed' : 'solid',
            width: size,
            height: size,
            boxShadow: `0 0 18px ${glowHex}`,
            x: '-50%',
            y: '-50%',
          }}
          initial={{ opacity: 0.95, scale: 0.25 }}
          animate={{ opacity: 0, scale: i ? 2.9 : 2.2 }}
          transition={{ duration: 0.62, delay: i * 0.11, ease: 'easeOut' }}
        />
      ))}
      <motion.span
        className="absolute left-1/2 top-1/2 block rounded-full"
        style={{
          width: size * 0.7,
          height: size * 0.7,
          background: `radial-gradient(circle, #FFFFFF 0%, ${colorHex} 45%, transparent 75%)`,
          x: '-50%',
          y: '-50%',
        }}
        initial={{ opacity: 0, scale: 0.3 }}
        animate={{ opacity: [0, 1, 0], scale: [0.3, 1.1, 0.4] }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      />
    </div>
  );
}
