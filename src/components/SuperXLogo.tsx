import React, { useId } from 'react';

interface SuperXLogoProps {
  size?: 'xs' | 'sm' | 'chat' | 'md' | 'lg';
  shape?: 'rounded' | 'circle';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SuperXLogoProps['size']>, string> = {
  xs: 'w-8 h-8',
  sm: 'w-10 h-10',
  chat: 'w-12 h-12',
  md: 'w-14 h-14',
  lg: 'w-20 h-20',
};

export const SuperXLogo: React.FC<SuperXLogoProps> = ({
  size = 'lg',
  shape = 'rounded',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const bgId = `sx-bg-${uid}`;
  const arrowId = `sx-arrow-${uid}`;
  const neonId = `sx-neon-${uid}`;

  const dim = SIZE_CLASSES[size];
  const radiusClass =
    shape === 'circle'
      ? 'rounded-full'
      : size === 'xs' || size === 'sm'
        ? 'rounded-xl'
        : 'rounded-2xl';

  return (
    <div
      className={`${dim} ${radiusClass} overflow-hidden flex items-center justify-center shadow-md select-none shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" fill="none" className="w-full h-full">
        <defs>
          <linearGradient id={bgId} x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0c1b33" />
            <stop offset="100%" stopColor="#060d1b" />
          </linearGradient>
          <linearGradient id={arrowId} x1="14" y1="50" x2="50" y2="14" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0066ff" />
            <stop offset="55%" stopColor="#0099ff" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id={neonId} x1="15" y1="15" x2="49" y2="49" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#00f0ff" />
            <stop offset="55%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#00a8ff" />
          </linearGradient>
        </defs>

        <rect width="64" height="64" fill={`url(#${bgId})`} />
        <rect
          x="1.5"
          y="1.5"
          width="61"
          height="61"
          rx={shape === 'circle' ? '30.5' : '15'}
          stroke="#00d0ff"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />

        {/* Neon cyan glow + crisp line forming one arm of X */}
        <path
          d="M17 17L47 47"
          stroke="#00e5ff"
          strokeOpacity="0.28"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M17 17L47 47"
          stroke={`url(#${neonId})`}
          strokeWidth="5.2"
          strokeLinecap="round"
        />

        {/* Blue arrow-impulse forming the crossing arm of X */}
        <path
          d="M15 47L27.5 34.5L31 38L46.5 19"
          stroke={`url(#${arrowId})`}
          strokeWidth="5.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M36 17.5L48.5 16L47 28.5"
          stroke={`url(#${arrowId})`}
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
