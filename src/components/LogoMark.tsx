import React from 'react';

interface LogoMarkProps {
  size?: number;
  className?: string;
}

/** Fixed-colour GOMILENZ brand mark. */
export function LogoMark({ size = 40, className }: LogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="GOMILENZ logo"
      className={className}
    >
      <rect width="64" height="64" rx="14" fill="#FFC531" />
      <circle cx="32" cy="32" r="22" fill="#111318" />
      <g fill="none" stroke="#FFC531" strokeWidth="2.4" strokeLinecap="round">
        <path d="M44 32L37.4 52.3M38 42.4L17.2 46.9M26 42.4L11.7 26.6M20 32L26.6 11.7M26 21.6L46.9 17.2M38 21.6L52.3 37.4" />
      </g>
      <rect x="25.5" y="23.8" width="13" height="2.6" rx="1" fill="#FFC531" />
      <rect x="30" y="21.8" width="4" height="2.4" rx="0.8" fill="#FFC531" />
      <path d="M27 27.5h10l-1 10.5h-8z" fill="#FFC531" />
    </svg>
  );
}
