import React, { useState } from 'react';
import { AFFINITY_META } from '../data/affinities';
import { Affinity, CardDefinition, CardMotif } from '../types/yori';

interface CardArtProps {
  card: CardDefinition;
  affinityOverride?: Affinity;
  className?: string;
}

function renderAffinitySymbol(affinity: Affinity, color: string) {
  switch (affinity) {
    case 'FEU':
      return <path d="M8 2 C11 5.5 13 8 12.2 11.2 C11.6 13.4 9.8 14.5 8 14.5 C6.2 14.5 4.4 13.4 3.8 11.2 C3 8 5 5.5 8 2 Z" fill={color} />;
    case 'EAU':
      return <path d="M8 2 C11 6.5 12.5 9 12.5 11 C12.5 13.2 10.5 14.5 8 14.5 C5.5 14.5 3.5 13.2 3.5 11 C3.5 9 5 6.5 8 2 Z" fill={color} />;
    case 'TERRE':
      return <polygon points="8,2 14,13 2,13" fill={color} />;
    case 'AIR':
      return (
        <g stroke={color} strokeWidth="1.7" strokeLinecap="round" fill="none">
          <path d="M2.5 5.5 H11.5 C13 5.5 13 3.5 11.5 3.5" />
          <path d="M2 8.5 H13.5" />
          <path d="M3.5 11.5 H10.5 C12 11.5 12 13.5 10.5 13.5" />
        </g>
      );
    case 'FOUDRE':
      return <polygon points="9,1.5 4,8.5 8,8.5 6.5,14.5 12,7 8.2,7" fill={color} />;
    case 'VEGETATION':
      return <path d="M13 3 C7 3 3.5 6.5 3.5 12.5 C9.5 12.5 13 9 13 3 Z M4 12 L10 6" fill={color} stroke="#14100E" strokeWidth="0.9" />;
    case 'ETHER':
      return <polygon points="8,1.5 9.8,6 14.5,8 9.8,10 8,14.5 6.2,10 1.5,8 6.2,6" fill={color} />;
  }
}

function renderMotifSvg(motif: CardMotif, stroke: string, accent: string) {
  switch (motif) {
    case 'pirogue':
    case 'vague':
    case 'sceau_eau':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M16 58 Q32 48 48 58 T80 58" />
          <path d="M12 68 Q28 58 44 68 T76 68" stroke={accent} opacity="0.85" />
          <path d="M22 44 L48 22 L74 44 Q48 52 22 44 Z" fill={accent} fillOpacity="0.16" />
          <line x1="48" y1="16" x2="48" y2="48" />
        </g>
      );
    case 'mvet':
    case 'tambour':
    case 'alerte':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="48" cy="30" rx="18" ry="8" fill={accent} fillOpacity="0.18" />
          <path d="M30 30 L35 66 Q48 74 61 66 L66 30" />
          <path d="M32 36 L40 62 M48 38 L48 64 M64 36 L56 62" stroke={accent} />
          <circle cx="48" cy="20" r="3" fill={accent} />
        </g>
      );
    case 'ndop':
    case 'miroir':
    case 'balance':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="48,14 78,44 48,74 18,44" fill={accent} fillOpacity="0.14" />
          <polygon points="48,25 67,44 48,63 29,44" stroke={accent} />
          <circle cx="48" cy="44" r="6" fill={stroke} />
          <line x1="18" y1="44" x2="78" y2="44" opacity="0.5" />
          <line x1="48" y1="14" x2="48" y2="74" opacity="0.5" />
        </g>
      );
    case 'lance':
    case 'foudre':
    case 'eclair':
    case 'serment':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M52 14 L34 46 L48 46 L40 74 L64 40 L50 40 Z" fill={accent} fillOpacity="0.24" />
          <circle cx="48" cy="44" r="26" stroke={accent} strokeDasharray="4 4" opacity="0.6" />
        </g>
      );
    case 'volcan':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 70 L38 30 H58 L78 70 Z" fill={accent} fillOpacity="0.18" />
          <path d="M40 30 Q48 14 56 30" stroke={accent} />
          <path d="M44 22 L48 11 L52 22" stroke="#FFD07B" />
          <path d="M42 44 L48 56 L54 44" stroke={accent} />
        </g>
      );
    case 'baobab':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M41 72 L43 40 L30 28 M55 72 L53 40 L66 28 M48 40 V24" />
          <ellipse cx="48" cy="24" rx="26" ry="12" fill={accent} fillOpacity="0.18" />
          <path d="M28 72 H68" stroke={accent} />
        </g>
      );
    case 'vent':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 32 H62 C70 32 70 22 62 22" />
          <path d="M14 46 H74" stroke={accent} />
          <path d="M24 60 H60 C68 60 68 70 60 70" />
        </g>
      );
    case 'etoile':
    case 'soleil':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="44" r="14" fill={accent} fillOpacity="0.2" />
          <polygon points="48,14 54,36 76,44 54,52 48,74 42,52 20,44 42,36" stroke={accent} />
        </g>
      );
    case 'masque':
    case 'danse':
    case 'ebene':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M32 22 Q48 14 64 22 L62 56 Q48 74 34 56 Z" fill={accent} fillOpacity="0.16" />
          <path d="M37 36 L44 38 M52 38 L59 36" stroke={accent} strokeWidth="2.5" />
          <line x1="48" y1="36" x2="48" y2="52" />
          <path d="M41 58 Q48 63 55 58" />
        </g>
      );
    case 'leopard':
    case 'lion':
    case 'faucon':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 36 L34 20 L48 26 L62 20 L72 36 L64 62 L48 70 L32 62 Z" fill={accent} fillOpacity="0.18" />
          <circle cx="40" cy="40" r="2.5" fill={accent} />
          <circle cx="56" cy="40" r="2.5" fill={accent} />
          <path d="M43 53 L48 58 L53 53" stroke={accent} />
        </g>
      );
    case 'python':
    case 'ronce':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M24 64 C20 44, 42 48, 42 32 C42 20, 62 18, 66 30 C70 42, 52 46, 56 62" />
          <circle cx="64" cy="28" r="2.5" fill={accent} />
          <path d="M28 24 L36 32 M66 56 L74 64" stroke={accent} />
        </g>
      );
    case 'cavalier':
    case 'enclume':
    case 'caverne':
    case 'couronne':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 62 L28 34 L40 44 L48 22 L56 44 L68 34 L74 62 Z" fill={accent} fillOpacity="0.2" />
          <line x1="20" y1="68" x2="76" y2="68" stroke={accent} />
          <circle cx="48" cy="17" r="3" fill={accent} />
        </g>
      );
    case 'cola':
    case 'brume':
    default:
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="44" r="20" fill={accent} fillOpacity="0.16" />
          <path d="M48 24 Q58 44 48 64 Q38 44 48 24 Z" stroke={accent} />
          <path d="M28 44 Q48 34 68 44" />
        </g>
      );
  }
}

export const CardArt: React.FC<CardArtProps> = ({
  card,
  affinityOverride,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const effectiveAffinity = affinityOverride ?? card.affinity;
  const aff = AFFINITY_META[effectiveAffinity];

  if (card.artworkUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-[#16110F] ${className}`}>
        <img
          src={card.artworkUrl}
          alt={card.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-center scale-[1.46]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#14100E]/75 via-transparent to-[#14100E]/25" />
        <div
          title={aff.label}
          className="pointer-events-none absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#14100E]/85 shadow"
        >
          <svg viewBox="0 0 16 16" className="h-2.5 w-2.5">
            {renderAffinitySymbol(effectiveAffinity, aff.colorHex)}
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br ${aff.bgClass} ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${aff.glowHex}, transparent 72%)`,
        }}
      />
      <svg
        viewBox="0 0 96 88"
        className="relative h-full w-full max-h-full max-w-full p-2"
        aria-hidden="true"
      >
        <rect
          x="5"
          y="5"
          width="86"
          height="78"
          rx="6"
          fill="none"
          stroke={aff.colorHex}
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        {renderMotifSvg(card.motif, '#F2E8D5', aff.colorHex)}
      </svg>
      <div
        title={aff.label}
        className="pointer-events-none absolute left-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#14100E]/80"
      >
        <svg viewBox="0 0 16 16" className="h-2.5 w-2.5">
          {renderAffinitySymbol(effectiveAffinity, aff.colorHex)}
        </svg>
      </div>
    </div>
  );
};
