import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  Check,
  Compass,
  Flame,
  GitBranch,
  Hammer,
  Lock,
  Minus,
  Mountain,
  Music,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Waves,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ADVENTURE_MAP_DIMENSIONS,
  ADVENTURE_MAP_EDGES,
  ADVENTURE_MAP_NODES,
  MAP_REGION_LABELS,
} from '../data/adventureMap';
import { ASSETS } from '../data/cards';
import {
  evaluateMapNodeStatus,
  isMapEdgeUnlocked,
  STORY_CHOICE_KEYS,
  STORY_CHOICE_LABELS,
} from '../data/storyChoices';
import {
  AdventureMapNode,
  AdventureNodeStatus,
  CampaignProgress,
  MapNodeSymbol,
} from '../types/yori';

interface AdventureMapViewProps {
  progress: CampaignProgress;
  onPlayChapter: (chapterId: string) => void;
  onMarkChaptersSeen: (chapterIds: string[]) => void;
  onBack: () => void;
}

const MIN_ZOOM = 0.62;
const MAX_ZOOM = 1.75;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function renderNodeSymbol(symbol: MapNodeSymbol, className: string) {
  switch (symbol) {
    case 'wouri':
    case 'miengu':
      return <Waves className={className} />;
    case 'ngondo':
      return <Compass className={className} />;
    case 'cavern':
      return <Mountain className={className} />;
    case 'pirogue':
      return <Anchor className={className} />;
    case 'mvet':
      return <Music className={className} />;
    case 'anvil':
      return <Hammer className={className} />;
    case 'ndop':
      return <Shield className={className} />;
    case 'volcano':
      return <Flame className={className} />;
    case 'mandara':
      return <Mountain className={className} />;
    case 'nyambe':
    default:
      return <Sun className={className} />;
  }
}

function getStatusBadgeLabel(status: AdventureNodeStatus, node: AdventureMapNode): string {
  switch (status) {
    case 'COMPLETED':
      return 'Terminé';
    case 'CURRENT':
      return 'Actuel · Jouable';
    case 'AVAILABLE':
      return node.isPlayable ? 'Disponible' : 'Voie ouverte';
    case 'ALTERNATIVE':
      return 'Autre voie';
    case 'LOCKED':
    default:
      return 'Verrouillé';
  }
}

export const AdventureMapView: React.FC<AdventureMapViewProps> = ({
  progress,
  onPlayChapter,
  onMarkChaptersSeen,
  onBack,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const nodesById = useMemo(
    () => Object.fromEntries(ADVENTURE_MAP_NODES.map((n) => [n.id, n])),
    []
  );

  const nodeStatuses = useMemo(() => {
    const map: Record<string, AdventureNodeStatus> = {};
    ADVENTURE_MAP_NODES.forEach((node) => {
      map[node.id] = evaluateMapNodeStatus(node, progress);
    });
    return map;
  }, [progress]);

  // Identifier les nœuds nouvellement débloqués pour déclencher l'animation d'apparition
  const newlyUnlockedIds = useMemo(
    () =>
      ADVENTURE_MAP_NODES.filter((node) => {
        const st = nodeStatuses[node.id];
        return (
          (st === 'CURRENT' || st === 'AVAILABLE') &&
          !progress.seenUnlockedChapterIds.includes(node.id)
        );
      }).map((n) => n.id),
    [nodeStatuses, progress.seenUnlockedChapterIds]
  );

  const frontierNode = useMemo(() => {
    return (
      ADVENTURE_MAP_NODES.find((n) => nodeStatuses[n.id] === 'CURRENT') ??
      ADVENTURE_MAP_NODES.find((n) => nodeStatuses[n.id] === 'AVAILABLE') ??
      ADVENTURE_MAP_NODES[0]
    );
  }, [nodeStatuses]);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(frontierNode?.id ?? null);
  const [zoom, setZoom] = useState<number>(0.85);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    movedDistance: number;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
    movedDistance: 0,
  });

  const pinchRef = useRef<{
    active: boolean;
    initialDist: number;
    initialZoom: number;
  }>({
    active: false,
    initialDist: 0,
    initialZoom: 0.85,
  });

  const clampPan = useCallback(
    (nextPan: { x: number; y: number }, targetZoom: number) => {
      const vp = viewportRef.current;
      const vpW = vp?.clientWidth ?? 400;
      const vpH = vp?.clientHeight ?? 620;
      const mapW = ADVENTURE_MAP_DIMENSIONS.width * targetZoom;
      const mapH = ADVENTURE_MAP_DIMENSIONS.height * targetZoom;

      const minX = Math.min(vpW - mapW - 40, (vpW - mapW) / 2);
      const maxX = Math.max(40, (vpW - mapW) / 2);
      const minY = Math.min(vpH - mapH - 90, (vpH - mapH) / 2);
      const maxY = Math.max(56, (vpH - mapH) / 2);

      return {
        x: clamp(nextPan.x, minX, maxX),
        y: clamp(nextPan.y, minY, maxY),
      };
    },
    []
  );

  const centerOnNode = useCallback(
    (node: AdventureMapNode, targetZoom = zoom) => {
      const vp = viewportRef.current;
      const vpW = vp?.clientWidth ?? 400;
      const vpH = vp?.clientHeight ?? 620;
      const rawPan = {
        x: vpW / 2 - node.x * targetZoom,
        y: vpH * 0.44 - node.y * targetZoom,
      };
      setPan(clampPan(rawPan, targetZoom));
    },
    [clampPan, zoom]
  );

  // Centrage initial sur la destination actuelle du joueur
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp || !frontierNode) return;
    const initialZoom = vp.clientWidth >= 640 ? 0.78 : 0.72;
    setZoom(initialZoom);
    const rawPan = {
      x: vp.clientWidth / 2 - frontierNode.x * initialZoom,
      y: vp.clientHeight * 0.44 - frontierNode.y * initialZoom,
    };
    setPan(clampPan(rawPan, initialZoom));
    setSelectedNodeId(frontierNode.id);
  }, [frontierNode, clampPan]);

  // Marquer les nouveaux chapitres comme vus après l'animation d'ouverture
  useEffect(() => {
    if (newlyUnlockedIds.length === 0) return;
    const timer = window.setTimeout(() => {
      onMarkChaptersSeen(newlyUnlockedIds);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [newlyUnlockedIds, onMarkChaptersSeen]);

  const applyZoomDelta = (delta: number) => {
    const vp = viewportRef.current;
    const vpW = vp?.clientWidth ?? 400;
    const vpH = vp?.clientHeight ?? 620;
    const nextZoom = clamp(Number((zoom + delta).toFixed(2)), MIN_ZOOM, MAX_ZOOM);
    if (nextZoom === zoom) return;

    const worldCenterX = (vpW / 2 - pan.x) / zoom;
    const worldCenterY = (vpH / 2 - pan.y) / zoom;
    const rawPan = {
      x: vpW / 2 - worldCenterX * nextZoom,
      y: vpH / 2 - worldCenterY * nextZoom,
    };
    setZoom(nextZoom);
    setPan(clampPan(rawPan, nextZoom));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      movedDistance: 0,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pinchRef.current.active || !dragStateRef.current.active) return;
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    dragStateRef.current.movedDistance = Math.hypot(dx, dy);
    setPan(
      clampPan(
        {
          x: dragStateRef.current.origPanX + dx,
          y: dragStateRef.current.origPanY + dy,
        },
        zoom
      )
    );
  };

  const handlePointerUp = () => {
    dragStateRef.current.active = false;
    setIsDragging(false);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      dragStateRef.current.active = false;
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchRef.current = {
        active: true,
        initialDist: dist,
        initialZoom: zoom,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (pinchRef.current.active && e.touches.length === 2) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scale = dist / Math.max(1, pinchRef.current.initialDist);
      const nextZoom = clamp(pinchRef.current.initialZoom * scale, MIN_ZOOM, MAX_ZOOM);
      const vp = viewportRef.current;
      const vpW = vp?.clientWidth ?? 400;
      const vpH = vp?.clientHeight ?? 620;
      const worldCenterX = (vpW / 2 - pan.x) / zoom;
      const worldCenterY = (vpH / 2 - pan.y) / zoom;
      const rawPan = {
        x: vpW / 2 - worldCenterX * nextZoom,
        y: vpH / 2 - worldCenterY * nextZoom,
      };
      setZoom(nextZoom);
      setPan(clampPan(rawPan, nextZoom));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) {
      pinchRef.current.active = false;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 0.12 : -0.12;
    applyZoomDelta(delta);
  };

  const handleNodeTap = (node: AdventureMapNode) => {
    if (dragStateRef.current.movedDistance > 9) return;
    setSelectedNodeId(node.id);
    centerOnNode(node, zoom);
  };

  const selectedNode = selectedNodeId ? nodesById[selectedNodeId] ?? null : null;
  const selectedStatus = selectedNode ? nodeStatuses[selectedNode.id] : null;

  const completedCount = progress.completedChapterIds.length;
  const activeC2Choice = progress.storyChoices[STORY_CHOICE_KEYS.C2_ALLIANCE];
  const activeC1Choice = progress.storyChoices[STORY_CHOICE_KEYS.C1_SERMENT];

  return (
    <div className="relative flex h-full w-full flex-col overflow-hidden bg-[#0E0A08]">
      {/* BARRE SUPÉRIEURE FLOTTANTE COMPACTE */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-2.5">
        <div className="pointer-events-auto rounded-2xl border border-[#D4A853]/25 bg-[#16110E]/88 px-3 py-2 shadow-xl backdrop-blur-md">
          <p className="text-[10px] font-semibold text-[#D4A853]">
            Acte I · Cameroun · {completedCount} accompli{completedCount > 1 ? 's' : ''}
          </p>
          <h1 className="font-display text-sm font-bold text-[#F2E8D5]">
            Carte des Chroniques
          </h1>
          <p className="mt-0.5 font-mono-num text-[10px] text-[#B6A68E]">
            Sagesse {progress.destiny.sagesse} · Rupture {progress.destiny.rupture}
          </p>
        </div>

        {/* CONTRÔLES DE NAVIGATION SUR LA CARTE */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-[#D4A853]/25 bg-[#16110E]/88 p-1 shadow-xl backdrop-blur-md">
          <button
            type="button"
            onClick={() => applyZoomDelta(0.18)}
            aria-label="Zoomer sur la carte"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F2E8D5] hover:bg-white/5 active:scale-95"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => applyZoomDelta(-0.18)}
            aria-label="Dézoomer sur la carte"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#F2E8D5] hover:bg-white/5 active:scale-95"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => frontierNode && centerOnNode(frontierNode, zoom)}
            aria-label="Recentrer sur la destination actuelle"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#D4A853] hover:bg-white/5 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onBack}
            className="h-10 rounded-xl border border-white/10 px-3 text-xs font-medium text-[#B6A68E] active:scale-95"
          >
            Menu
          </button>
        </div>
      </div>

      {/* SURFACE EXPLORABLE (PAN + ZOOM FLUIDE MOBILE & PC) */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
        className={`relative flex-1 touch-none select-none overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            width: ADVENTURE_MAP_DIMENSIONS.width,
            height: ADVENTURE_MAP_DIMENSIONS.height,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
            transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="relative will-change-transform"
        >
          {/* FOND CARTOGRAPHIQUE ILLUSTRÉ */}
          <img
            src={ASSETS.mapCameroonChronicles}
            alt="Carte d’expédition narrative de Yori"
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-90"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(14,10,8,0.08) 35%, rgba(10,8,6,0.72) 100%)',
            }}
          />

          {/* ÉTIQUETTES RÉGIONALES DISCRÈTES */}
          {MAP_REGION_LABELS.map((reg) => (
            <div
              key={reg.id}
              style={{ left: reg.x, top: reg.y }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
            >
              <span className="whitespace-nowrap font-display text-[13px] font-semibold tracking-[0.18em] text-[#D4A853]/55 drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)]">
                {reg.label}
              </span>
            </div>
          ))}

          {/* COUCHE SVG DES CHEMINS ORGANIQUES & ANIMATIONS DE PROGRESSION */}
          <svg
            viewBox={`0 0 ${ADVENTURE_MAP_DIMENSIONS.width} ${ADVENTURE_MAP_DIMENSIONS.height}`}
            className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
          >
            <defs>
              <filter id="yoriGoldGlow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {ADVENTURE_MAP_EDGES.map((edge) => {
              const fromNode = nodesById[edge.fromId];
              const toNode = nodesById[edge.toId];
              if (!fromNode || !toNode) return null;

              const d = `M ${fromNode.x} ${fromNode.y} Q ${edge.controlX} ${edge.controlY} ${toNode.x} ${toNode.y}`;
              const edgeState = isMapEdgeUnlocked(edge, nodesById, progress);
              const isNew = newlyUnlockedIds.includes(edge.toId);

              // Point milieu de la courbe quadratique pour placer l'étiquette d'embranchement
              const midX = 0.25 * fromNode.x + 0.5 * edge.controlX + 0.25 * toNode.x;
              const midY = 0.25 * fromNode.y + 0.5 * edge.controlY + 0.25 * toNode.y;

              return (
                <g key={edge.id}>
                  {/* Halo de fond de piste */}
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(10, 8, 6, 0.85)"
                    strokeWidth={edgeState.traversed || edgeState.active ? 10 : 7}
                    strokeLinecap="round"
                  />

                  {/* Ligne de base */}
                  {edgeState.traversed ? (
                    <>
                      <path
                        d={d}
                        fill="none"
                        stroke="#D4A853"
                        strokeWidth={4.5}
                        strokeLinecap="round"
                        filter="url(#yoriGoldGlow)"
                      />
                      <motion.path
                        d={d}
                        fill="none"
                        stroke="#FFF3C4"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeDasharray="10 22"
                        animate={{ strokeDashoffset: [0, -64] }}
                        transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
                      />
                    </>
                  ) : edgeState.active ? (
                    <>
                      <motion.path
                        d={d}
                        fill="none"
                        stroke="#E68A4C"
                        strokeWidth={4.5}
                        strokeLinecap="round"
                        filter="url(#yoriGoldGlow)"
                        initial={isNew ? { pathLength: 0 } : { pathLength: 1 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
                      />
                      <motion.path
                        d={d}
                        fill="none"
                        stroke="#FFD561"
                        strokeWidth={2.5}
                        strokeLinecap="round"
                        strokeDasharray="8 18"
                        animate={{ strokeDashoffset: [0, -52] }}
                        transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
                      />
                    </>
                  ) : edgeState.alternative ? (
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(182, 166, 142, 0.32)"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeDasharray="8 8"
                    />
                  ) : (
                    <path
                      d={d}
                      fill="none"
                      stroke="rgba(212, 168, 83, 0.22)"
                      strokeWidth={3}
                      strokeLinecap="round"
                      strokeDasharray="6 10"
                    />
                  )}

                  {/* Étiquette sur les embranchements */}
                  {edge.branchLabel ? (
                    <g transform={`translate(${midX}, ${midY})`}>
                      <rect
                        x={-58}
                        y={-13}
                        width={116}
                        height={24}
                        rx={8}
                        fill="rgba(20, 16, 14, 0.9)"
                        stroke={
                          edgeState.active || edgeState.traversed
                            ? 'rgba(212, 168, 83, 0.7)'
                            : 'rgba(182, 166, 142, 0.25)'
                        }
                        strokeWidth={1.2}
                      />
                      <text
                        x={0}
                        y={3}
                        textAnchor="middle"
                        fill={
                          edgeState.active || edgeState.traversed
                            ? '#FFD561'
                            : edgeState.alternative
                            ? '#9B8C78'
                            : '#B6A68E'
                        }
                        fontSize={11}
                        fontWeight={600}
                      >
                        {edge.branchLabel}
                      </text>
                    </g>
                  ) : null}
                </g>
              );
            })}
          </svg>

          {/* MARQUEUR D'EMBRANCHEMENT SUR LE CARREFOUR DU NGONDO (CH. 2) */}
          {(() => {
            const ch2 = nodesById['acte1_chapitre2'];
            if (!ch2) return null;
            const ch2Done = progress.completedChapterIds.includes(ch2.id);
            return (
              <div
                style={{ left: ch2.x, top: ch2.y - 68 }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
              >
                <motion.div
                  animate={ch2Done ? { scale: [1, 1.12, 1], opacity: [0.85, 1, 0.85] } : {}}
                  transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                  className={`flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[10px] font-semibold shadow-lg ${
                    ch2Done
                      ? 'border-[#FFD561]/70 bg-[#2A1D12]/95 text-[#FFD561]'
                      : 'border-[#D4A853]/30 bg-[#18120F]/90 text-[#B6A68E]'
                  }`}
                >
                  <GitBranch className="h-3 w-3" />
                  <span>{ch2Done ? 'Embranchement tracé' : 'Embranchement'}</span>
                </motion.div>
              </div>
            );
          })()}

          {/* POINTS DE PASSAGE DES CHAPITRES */}
          {ADVENTURE_MAP_NODES.map((node) => {
            const status = nodeStatuses[node.id];
            const isSelected = selectedNodeId === node.id;
            const isNew = newlyUnlockedIds.includes(node.id);
            const isUnlocked =
              status === 'COMPLETED' || status === 'CURRENT' || status === 'AVAILABLE';

            return (
              <div
                key={node.id}
                style={{ left: node.x, top: node.y }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                <div className="relative flex flex-col items-center">
                  {/* Halo de déblocage ou de destination active */}
                  {status === 'CURRENT' || isNew ? (
                    <motion.div
                      animate={{ scale: [1, 1.32, 1], opacity: [0.75, 0.15, 0.75] }}
                      transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
                      className="pointer-events-none absolute -inset-2 rounded-full border-2 border-[#FFD561] bg-[#C85A32]/25"
                    />
                  ) : null}

                  <motion.button
                    type="button"
                    onClick={() => handleNodeTap(node)}
                    whileTap={{ scale: 0.94 }}
                    initial={isNew ? { scale: 0.5, opacity: 0 } : false}
                    animate={{ scale: isSelected ? 1.08 : 1, opacity: 1 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    aria-label={`Chapitre ${node.code} : ${node.title} (${getStatusBadgeLabel(status, node)})`}
                    className={`relative flex h-16 w-16 items-center justify-center rounded-full border-2 shadow-2xl transition-colors ${
                      status === 'COMPLETED'
                        ? 'border-[#D4A853] bg-[#261C12] shadow-[0_0_24px_rgba(212,168,83,0.42)]'
                        : status === 'CURRENT'
                        ? 'border-[#FFD561] bg-[#3B1E12] shadow-[0_0_28px_rgba(200,90,50,0.65)]'
                        : status === 'AVAILABLE'
                        ? 'border-[#9AB87A] bg-[#19261B] shadow-[0_0_22px_rgba(154,184,122,0.45)]'
                        : status === 'ALTERNATIVE'
                        ? 'border-[#7A6E5E]/50 bg-[#1B1613]/90 opacity-75'
                        : 'border-white/15 bg-[#161210]/90 opacity-65'
                    } ${isSelected ? 'ring-4 ring-[#F2E8D5]/45' : ''}`}
                  >
                    {/* Illustration miniature si disponible et débloqué */}
                    {node.artworkUrl && isUnlocked ? (
                      <>
                        <img
                          src={node.artworkUrl}
                          alt={node.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full rounded-full object-cover opacity-55"
                        />
                        <div className="absolute inset-0 rounded-full bg-gradient-to-t from-[#120D0B]/90 via-[#120D0B]/35 to-transparent" />
                      </>
                    ) : null}

                    {/* Symbole central */}
                    <div className="relative z-10 flex flex-col items-center justify-center">
                      {status === 'LOCKED' ? (
                        <Lock className="h-5 w-5 text-[#B6A68E]" />
                      ) : (
                        renderNodeSymbol(
                          node.symbol,
                          `h-5 w-5 ${
                            status === 'COMPLETED'
                              ? 'text-[#FFD561]'
                              : status === 'CURRENT'
                              ? 'text-[#F2E8D5]'
                              : status === 'AVAILABLE'
                              ? 'text-[#BFE399]'
                              : 'text-[#B6A68E]'
                          }`
                        )
                      )}
                      <span className="mt-0.5 font-mono-num text-[10px] font-bold text-[#F2E8D5]">
                        {node.code}
                      </span>
                    </div>

                    {/* Pastille d'état sur le bord supérieur droit */}
                    {status === 'COMPLETED' ? (
                      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#14100E] bg-[#D4A853] text-[#14100E] shadow">
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                      </span>
                    ) : status === 'CURRENT' ? (
                      <span className="absolute -right-1 -top-1 flex h-6 w-6 items-center justify-center rounded-full border border-[#14100E] bg-[#C85A32] text-[#F2E8D5] shadow">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                    ) : null}
                  </motion.button>

                  {/* Cartouche titre lisible sous le point */}
                  <button
                    type="button"
                    onClick={() => handleNodeTap(node)}
                    className={`mt-1.5 min-w-[144px] max-w-[186px] rounded-xl border px-2.5 py-1.5 text-center shadow-xl backdrop-blur-sm ${
                      isSelected
                        ? 'border-[#FFD561] bg-[#1E1612]/95'
                        : isUnlocked
                        ? 'border-[#D4A853]/35 bg-[#16110E]/92'
                        : 'border-white/10 bg-[#14100E]/85'
                    }`}
                  >
                    <p className="truncate font-display text-[11px] font-bold text-[#F2E8D5]">
                      {node.title}
                    </p>
                    <p
                      className={`mt-0.5 text-[9.5px] font-semibold ${
                        status === 'COMPLETED'
                          ? 'text-[#D4A853]'
                          : status === 'CURRENT'
                          ? 'text-[#FF9E5E]'
                          : status === 'AVAILABLE'
                          ? 'text-[#9AB87A]'
                          : status === 'ALTERNATIVE'
                          ? 'text-[#B6A68E]'
                          : 'text-[#8C7E6A]'
                      }`}
                    >
                      {getStatusBadgeLabel(status, node)}
                    </p>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* FICHE DE PRÉSENTATION DU CHAPITRE SÉLECTIONNÉ */}
      <AnimatePresence>
        {selectedNode && selectedStatus ? (
          <motion.div
            key={selectedNode.id}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-30 shrink-0 rounded-t-3xl border-t border-[#D4A853]/35 bg-[#191310]/96 px-4 pb-4 pt-3 shadow-[0_-14px_38px_rgba(0,0,0,0.75)] backdrop-blur-md"
          >
            <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[#D4A853]/25" />

            <div className="flex items-start gap-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#D4A853]/35 bg-[#241B17]">
                {selectedNode.artworkUrl ? (
                  <img
                    src={selectedNode.artworkUrl}
                    alt={selectedNode.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  renderNodeSymbol(selectedNode.symbol, 'h-6 w-6 text-[#D4A853]')
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-medium text-[#D4A853]">
                      Chapitre {selectedNode.code} · {getStatusBadgeLabel(selectedStatus, selectedNode)}
                      {selectedNode.estimatedMinutes ? ` · ${selectedNode.estimatedMinutes}` : ''}
                    </p>
                    <h2 className="truncate font-display text-base font-bold text-[#F2E8D5]">
                      {selectedNode.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedNodeId(null)}
                    aria-label="Fermer la fiche du chapitre"
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[#B6A68E] hover:bg-white/5"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="truncate text-[11px] text-[#B6A68E]">{selectedNode.region}</p>
              </div>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-[#F2E8D5]/90">
              {selectedNode.summary}
            </p>

            {/* Rappel narratif des choix liés */}
            {selectedNode.id === 'acte1_chapitre2' && activeC1Choice ? (
              <p className="mt-2 text-[11px] italic text-[#D4A853]">
                Mémoire active : {STORY_CHOICE_LABELS[STORY_CHOICE_KEYS.C1_SERMENT][activeC1Choice]}
              </p>
            ) : null}

            {(selectedNode.id === 'acte1_chapitre3a' || selectedNode.id === 'acte1_chapitre3b') &&
            activeC2Choice ? (
              <p className="mt-2 text-[11px] italic text-[#D4A853]">
                {selectedStatus === 'AVAILABLE'
                  ? `Voie ouverte par votre choix : ${STORY_CHOICE_LABELS[STORY_CHOICE_KEYS.C2_ALLIANCE][activeC2Choice]}`
                  : 'Chemin alternatif · Rejouez le Chapitre 2 et choisissez l’autre alliance pour ouvrir cette route.'}
              </p>
            ) : null}

            <div className="mt-3">
              {selectedNode.isPlayable &&
              (selectedStatus === 'CURRENT' || selectedStatus === 'COMPLETED') ? (
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onPlayChapter(selectedNode.id)}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C85A32] to-[#D96B3E] px-5 text-sm font-bold text-[#F2E8D5] shadow-lg"
                >
                  <Play className="h-4 w-4" />
                  <span>
                    {selectedStatus === 'COMPLETED'
                      ? `Rejouer le Chapitre ${selectedNode.code}`
                      : `Commencer le Chapitre ${selectedNode.code}`}
                  </span>
                </motion.button>
              ) : selectedStatus === 'AVAILABLE' && !selectedNode.isPlayable ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#9AB87A]/35 bg-[#1B261C] px-4 text-xs font-semibold text-[#BFE399] opacity-90"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Voie ouverte par votre choix · Prochainement jouable</span>
                </button>
              ) : selectedStatus === 'ALTERNATIVE' ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#1F1814] px-4 text-xs font-medium text-[#B6A68E] opacity-80"
                >
                  <GitBranch className="h-4 w-4" />
                  <span>Branche alternative non empruntée</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-[#191411] px-4 text-xs font-medium text-[#B6A68E] opacity-75"
                >
                  <Lock className="h-4 w-4" />
                  <span>Chapitre verrouillé · Terminez l’étape précédente</span>
                </button>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
