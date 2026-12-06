import React, { useState } from 'react';
import { AFFINITY_META } from '../data/affinities';
import { Affinity, CardDefinition, CardMotif } from '../types/yori';

interface CardArtProps {
  card: CardDefinition;
  affinityOverride?: Affinity;
  className?: string;
}

export function renderAffinitySymbol(affinity: Affinity, color: string) {
  switch (affinity) {
    case 'FEU':
      return (
        <g>
          <path
            d="M8 1.4 C11.4 5 13.2 7.8 12.4 11.2 C11.8 13.5 9.9 14.8 8 14.8 C6.1 14.8 4.2 13.5 3.6 11.2 C2.8 7.8 4.6 5 8 1.4 Z"
            fill={color}
          />
          <path
            d="M8 6.4 C9.6 8.2 10.2 9.8 9.6 11.6 C9.2 12.7 8.5 13.2 8 13.2 C7.5 13.2 6.8 12.7 6.4 11.6 C5.8 9.8 6.4 8.2 8 6.4 Z"
            fill="#FFF3D6"
            opacity="0.85"
          />
        </g>
      );
    case 'EAU':
      return (
        <g>
          <path
            d="M8 1.5 C11.2 6.2 12.8 8.8 12.8 11 C12.8 13.4 10.7 14.8 8 14.8 C5.3 14.8 3.2 13.4 3.2 11 C3.2 8.8 4.8 6.2 8 1.5 Z"
            fill={color}
          />
          <path
            d="M5.4 10.8 Q8 12.6 10.6 10.4"
            fill="none"
            stroke="#E5F4FF"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      );
    case 'TERRE':
      return (
        <g>
          <polygon points="8,2 14.2,13.4 1.8,13.4" fill={color} />
          <polygon points="8,5.8 11.2,11.8 4.8,11.8" fill="none" stroke="#18120F" strokeWidth="1" opacity="0.65" />
        </g>
      );
    case 'AIR':
      return (
        <g stroke={color} strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M2.2 5.2 H11.4 C13.2 5.2 13.2 3 11.4 3" />
          <path d="M1.8 8.2 H13.8" />
          <path d="M3.2 11.2 H10.6 C12.4 11.2 12.4 13.4 10.6 13.4" />
        </g>
      );
    case 'FOUDRE':
      return (
        <polygon
          points="9.4,1.2 3.8,8.4 7.7,8.4 6.2,14.8 12.4,6.8 8.3,6.8"
          fill={color}
          stroke="#FFF7D1"
          strokeWidth="0.45"
        />
      );
    case 'VEGETATION':
      return (
        <g>
          <path
            d="M13.2 2.6 C6.8 2.6 3.2 6.4 3.2 12.8 C9.6 12.8 13.2 9 13.2 2.6 Z"
            fill={color}
          />
          <path d="M4 12.2 L10.4 5.8" stroke="#14100E" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      );
    case 'ETHER':
      return (
        <g>
          <polygon
            points="8,1.2 9.8,6.1 14.8,8 9.8,9.9 8,14.8 6.2,9.9 1.2,8 6.2,6.1"
            fill={color}
          />
          <circle cx="8" cy="8" r="1.6" fill="#FAF0FF" />
        </g>
      );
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
    case 'mangrove':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M48 22 C36 22 26 30 28 40 C36 42 60 42 68 40 C70 30 60 22 48 22 Z" fill={accent} fillOpacity="0.2" />
          <path d="M48 40 V54 M42 42 C34 52 28 60 24 70 M54 42 C62 52 68 60 72 70 M48 54 C44 62 41 66 39 72 M48 54 C52 62 55 66 57 72" />
          <path d="M18 68 Q48 63 78 68" stroke={accent} opacity="0.85" />
        </g>
      );
    case 'plume_vent':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 64 C32 42 46 24 74 16 C66 42 52 56 22 64 Z" fill={accent} fillOpacity="0.18" />
          <path d="M22 64 C40 48 54 34 74 16" stroke={accent} />
          <path d="M16 32 Q30 26 42 32 M56 64 Q68 58 78 64" stroke={accent} opacity="0.7" />
        </g>
      );
    case 'enclume_feu':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 42 H70 L62 54 H34 Z" fill={accent} fillOpacity="0.22" />
          <path d="M38 54 L32 68 H64 L58 54" />
          <path d="M48 14 C54 22 57 28 54 34 C51 38 45 38 42 34 C39 28 42 22 48 14 Z" stroke={accent} fill={accent} fillOpacity="0.28" />
          <circle cx="30" cy="24" r="2" fill={accent} />
          <circle cx="66" cy="26" r="2" fill={accent} />
        </g>
      );
    case 'sable_piege':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="48" cy="46" rx="28" ry="16" fill={accent} fillOpacity="0.14" />
          <ellipse cx="48" cy="46" rx="18" ry="10" stroke={accent} />
          <ellipse cx="48" cy="46" rx="8" ry="4.5" fill={accent} fillOpacity="0.35" />
          <path d="M48 18 V34 M42 28 L48 35 L54 28" stroke={accent} />
        </g>
      );
    case 'veille_ancetres':
      return (
        <g fill="none" stroke={stroke} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="48" cy="44" r="24" stroke={accent} strokeDasharray="4 3" opacity="0.75" />
          <path d="M36 28 Q48 20 60 28 L58 54 Q48 66 38 54 Z" fill={accent} fillOpacity="0.18" />
          <path d="M41 38 L46 40 M50 40 L55 38" stroke={accent} strokeWidth="2.2" />
          <circle cx="24" cy="26" r="2.2" fill={accent} />
          <circle cx="72" cy="26" r="2.2" fill={accent} />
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
      <div className={`relative overflow-hidden bg-[#140F0D] ${className}`}>
        <img
          src={card.artworkUrl}
          alt={card.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover object-center scale-[1.22]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#120D0B]/80 via-transparent to-[#120D0B]/25" />
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            boxShadow: `inset 0 0 18px ${aff.colorHex}`,
          }}
        />
        <div
          title={aff.label}
          style={{ borderColor: `${aff.colorHex}88`, boxShadow: `0 0 8px ${aff.glowHex}` }}
          className="pointer-events-none absolute left-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border bg-[#120D0B]/90"
        >
          <svg viewBox="0 0 16 16" className="h-3 w-3">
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
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          background: `radial-gradient(circle at 50% 44%, ${aff.glowHex}, transparent 72%)`,
        }}
      />
      <svg
        viewBox="0 0 96 88"
        className="relative h-full w-full max-h-full max-w-full p-1.5"
        aria-hidden="true"
      >
        {/* Cadre ornemental géométrique d'inspiration Kuba/Ndop */}
        <rect
          x="4"
          y="4"
          width="88"
          height="80"
          rx="6"
          fill="none"
          stroke={aff.colorHex}
          strokeOpacity="0.32"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <path
          d="M8 14 V8 H14 M82 8 H88 V14 M8 74 V80 H14 M82 80 H88 V74"
          fill="none"
          stroke={aff.colorHex}
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
        <circle
          cx="48"
          cy="44"
          r="28"
          fill="none"
          stroke={aff.colorHex}
          strokeOpacity="0.16"
          strokeWidth="1"
        />
        {renderMotifSvg(card.motif, '#F2E8D5', aff.colorHex)}
      </svg>
      <div
        title={aff.label}
        style={{ borderColor: `${aff.colorHex}80`, boxShadow: `0 0 8px ${aff.glowHex}` }}
        className="pointer-events-none absolute left-1 top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full border bg-[#120D0B]/88"
      >
        <svg viewBox="0 0 16 16" className="h-3 w-3">
          {renderAffinitySymbol(effectiveAffinity, aff.colorHex)}
        </svg>
      </div>
    </div>
  );
};
