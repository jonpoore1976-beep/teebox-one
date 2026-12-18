import React from 'react';
import { Flag } from 'lucide-react';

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
