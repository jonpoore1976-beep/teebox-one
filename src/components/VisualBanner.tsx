import React from 'react';
import { Camera, ExternalLink, Flag, Play } from 'lucide-react';

type BannerTheme = 'sandbelt' | 'links' | 'sunrise' | 'academy' | 'peninsula' | 'clubhouse';

const THEME_STYLES: Record<
  BannerTheme,
  {
    bg: string;
    hill1: string;
    hill2: string;
    sun: string;
    bunker: string;
    label: string;
  }
> = {
  sandbelt: {
    bg: 'from-[#123A2D] via-[#1E5945] to-[#2B6E53]',
    hill1: '#184A39',
    hill2: '#103327',
    sun: '#E8BE75',
    bunker: '#EDE4CE',
    label: 'Melbourne Sandbelt',
  },
  links: {
    bg: 'from-[#1D4742] via-[#2F6A5F] to-[#5B8D78]',
    hill1: '#23534A',
    hill2: '#173A34',
    sun: '#F2C98A',
    bunker: '#F2EAD7',
    label: 'Victorian Links Turf',
  },
  sunrise: {
    bg: 'from-[#183834] via-[#2B5D4D] to-[#C89452]',
    hill1: '#1F4B3E',
    hill2: '#133128',
    sun: '#FCE0A6',
    bunker: '#EFE4CC',
    label: 'Early Tee-Time Light',
  },
  academy: {
    bg: 'from-[#0F2C23] via-[#164234] to-[#265E4B]',
    hill1: '#1B4F3E',
    hill2: '#0D261E',
    sun: '#D4A359',
    bunker: '#E9DFC9',
    label: 'PGA Practice Academy',
  },
  peninsula: {
    bg: 'from-[#1B3F46] via-[#2C6162] to-[#7DA082]',
    hill1: '#224E50',
    hill2: '#16373B',
    sun: '#F5D59C',
    bunker: '#EFE6D1',
    label: 'Mornington Peninsula Dunes',
  },
  clubhouse: {
    bg: 'from-[#164234] via-[#1C4E3E] to-[#123227]',
    hill1: '#1C5240',
    hill2: '#0E2B22',
    sun: '#D4A359',
    bunker: '#E8DFC8',
    label: 'Verified Club Hub',
  },
};

export const CourseVisualCard: React.FC<{
  theme?: BannerTheme;
  caption?: string;
  courseLabel?: string;
  scoreBadge?: string;
}> = ({ theme = 'sandbelt', caption, courseLabel, scoreBadge }) => {
  const palette = THEME_STYLES[theme];

  return (
    <div className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${palette.bg} text-white`}>
      <svg
        viewBox="0 0 640 220"
        className="h-44 w-full object-cover sm:h-52"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="530" cy="54" r="36" fill={palette.sun} fillOpacity="0.28" />
        <circle cx="530" cy="54" r="20" fill={palette.sun} fillOpacity="0.7" />
        <path
          d="M0 155 Q 150 110 310 142 T 640 128 L 640 220 L 0 220 Z"
          fill={palette.hill1}
        />
        <ellipse cx="445" cy="158" rx="68" ry="16" fill={palette.bunker} fillOpacity="0.88" />
        <path
          d="M0 176 Q 210 146 410 178 T 640 162 L 640 220 L 0 220 Z"
          fill={palette.hill2}
        />
        {/* Flagstick */}
        <line x1="215" y1="88" x2="215" y2="152" stroke="#FFFFFF" strokeWidth="2.5" />
        <path d="M215 88 L244 97 L215 106 Z" fill="#D4A359" />
        <ellipse cx="215" cy="153" rx="18" ry="4" fill="#FFFFFF" fillOpacity="0.25" />
      </svg>

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 via-black/30 to-transparent p-3.5">
        <div className="min-w-0">
          {courseLabel && (
            <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#F2D399]">
              <Flag className="h-3 w-3" />
              <span className="truncate">{courseLabel}</span>
            </div>
          )}
          <p className="truncate text-xs font-medium text-white/95">
            {caption || palette.label}
          </p>
        </div>
        {scoreBadge && (
          <span className="font-mono-num shrink-0 rounded-lg bg-white/15 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-xs ring-1 ring-white/25">
            {scoreBadge}
          </span>
        )}
      </div>
    </div>
  );
};

const DEMO_IG_SHORTCODES = new Set([
  'C9SandbeltWedge84',
  'C9MorningtonLinks18',
  'C9SandyGoldenHour',
  'C9SandbeltFlightDrill',
  'C9ThirteenthBeachDunes',
  'C9StAndrews12thIron',
]);

function parseInstagramEmbedUrl(rawUrl: string): string | null {
  try {
    const clean = rawUrl.trim();
    const match = clean.match(
      /instagram\.com\/(?:[^/]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/i
    );
    if (!match) return null;
    const rawKind = match[1].toLowerCase();
    const shortcode = match[2];
    if (DEMO_IG_SHORTCODES.has(shortcode)) return null;
    const kind = rawKind === 'reels' ? 'reel' : rawKind;
    return `https://www.instagram.com/${kind}/${shortcode}/embed/`;
  } catch {
    return null;
  }
}

export const InstagramEmbedCard: React.FC<{
  url: string;
  handle: string;
  category: string;
  isReel: boolean;
  thumbnailTheme: 'sandbelt' | 'links' | 'sunrise' | 'academy' | 'peninsula';
  duration?: string;
  likesHint?: string;
  courseLabel?: string;
  customPhotoUrl?: string;
}> = ({
  url,
  handle,
  category,
  isReel,
  thumbnailTheme,
  duration,
  likesHint,
  courseLabel,
  customPhotoUrl,
}) => {
  const palette = THEME_STYLES[thumbnailTheme];
  const liveEmbedUrl = parseInstagramEmbedUrl(url);

  return (
    <div className="overflow-hidden rounded-xl border border-[#E2E8E4] bg-white shadow-xs">
      {/* Subtle Instagram header bar */}
      <div className="flex items-center justify-between border-b border-[#F0F3F1] bg-[#FAFBF9] px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white">
            <Camera className="h-3.5 w-3.5" />
          </span>
          <div className="leading-tight">
            <span className="text-xs font-bold text-[#1E292B]">@{handle.replace(/^@/, '')}</span>
            <span className="ml-1.5 rounded-full bg-[#EDF4F1] px-2 py-0.5 text-[10px] font-semibold text-[#164234]">
              {category}
            </span>
          </div>
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#164234] hover:bg-[#EDF4F1] transition-colors"
        >
          View on Instagram
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* 1. User-uploaded custom photo cover (works even for Private IG accounts!) */}
      {customPhotoUrl ? (
        <div className="relative bg-black/5">
          <img
            src={customPhotoUrl}
            alt={courseLabel || `Instagram post by @${handle}`}
            className="max-h-[420px] w-full object-cover"
          />
          {courseLabel && (
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3.5 py-2.5 text-white">
              <span className="inline-flex items-center gap-1 truncate text-xs font-medium text-white/95">
                <Flag className="h-3.5 w-3.5 shrink-0 text-[#D4A359]" />
                <span className="truncate">{courseLabel}</span>
              </span>
              <span className="text-[11px] font-medium text-white/85">Shared from IG</span>
            </div>
          )}
        </div>
      ) : liveEmbedUrl ? (
        /* 2. Real Official Instagram Embed (Public IG Posts & Reels!) */
        <div className="bg-white">
          <iframe
            src={liveEmbedUrl}
            title={`Instagram post by @${handle}`}
            className="h-[460px] w-full border-0"
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
            loading="lazy"
          />
          {courseLabel && (
            <div className="flex items-center justify-between border-t border-[#F0F3F1] bg-[#FAFBF9] px-3.5 py-2 text-xs text-[#164234]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Flag className="h-3.5 w-3.5 text-[#D4A359]" />
                {courseLabel}
              </span>
              <span className="text-[10px] text-[#5A6B6E]">
                Private IG accounts require “View on Instagram”
              </span>
            </div>
          )}
        </div>
      ) : (
        /* 3. Stylized Demo Card for Sample IG URLs */
        <div className={`relative bg-gradient-to-br ${palette.bg}`}>
          <svg
            viewBox="0 0 640 260"
            className="h-48 w-full object-cover sm:h-56"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <circle cx="115" cy="64" r="42" fill={palette.sun} fillOpacity="0.22" />
            <circle cx="115" cy="64" r="22" fill={palette.sun} fillOpacity="0.65" />
            {isReel && (
              <path
                d="M 245 210 C 220 95, 365 45, 445 128"
                fill="none"
                stroke="#D4A359"
                strokeWidth="3.5"
                strokeDasharray="7 7"
                strokeOpacity="0.85"
              />
            )}
            <path
              d="M0 185 Q 190 135 380 172 T 640 156 L 640 260 L 0 260 Z"
              fill={palette.hill1}
            />
            <ellipse cx="475" cy="195" rx="74" ry="18" fill={palette.bunker} fillOpacity="0.85" />
            <path
              d="M0 212 Q 220 184 440 214 T 640 198 L 640 260 L 0 260 Z"
              fill={palette.hill2}
            />
          </svg>

          {isReel && (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Play Instagram Reel"
              className="absolute inset-0 flex items-center justify-center group"
            >
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-black/55 text-white ring-2 ring-white/80 backdrop-blur-xs transition-transform group-hover:scale-105">
                <Play className="ml-0.5 h-6 w-6 fill-white" />
              </div>
            </a>
          )}

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span className="rounded-full bg-black/55 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase backdrop-blur-xs">
              {isReel ? 'Instagram Reel' : 'Instagram Photo'}
            </span>
            {duration && (
              <span className="font-mono-num rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                {duration}
              </span>
            )}
          </div>

          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3.5 py-2.5 text-white">
            <span className="inline-flex items-center gap-1 truncate text-xs font-medium text-white/95">
              <Flag className="h-3.5 w-3.5 shrink-0 text-[#D4A359]" />
              <span className="truncate">{courseLabel || palette.label}</span>
            </span>
            {likesHint && (
              <span className="shrink-0 text-[11px] font-medium text-white/80">{likesHint}</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
