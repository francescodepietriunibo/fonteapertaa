import React from 'react';

interface MastheadLogoProps {
  onClick?: () => void;
}

export const MastheadLogo: React.FC<MastheadLogoProps> = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fonte Aperta — Torna a Prima Pagina"
      className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group text-left"
    >
      {/* Bespoke Editorial FA Seal Emblem with Double-Rule Border & Crimson Live Dot */}
      <span className="relative inline-flex items-center justify-center w-9 h-9 rounded-full liquid-glass transition-transform duration-150 group-active:scale-95 shrink-0">
        <svg
          viewBox="0 0 40 40"
          className="w-9 h-9"
          fill="none"
          aria-hidden="true"
        >
          {/* Outer hairline ring */}
          <circle
            cx="20"
            cy="20"
            r="18.25"
            className="stroke-[#1D1D1F]/20 dark:stroke-[#F5F5F7]/25"
            strokeWidth="1"
          />
          {/* Inner classic newspaper double-rule ring */}
          <circle
            cx="20"
            cy="20"
            r="15.25"
            className="stroke-[#1D1D1F]/65 dark:stroke-[#F5F5F7]/75"
            strokeWidth="0.9"
          />
          {/* Sharp Editorial Monogram "FA" */}
          <text
            x="19.8"
            y="24.5"
            textAnchor="middle"
            className="fill-[#1D1D1F] dark:fill-[#F5F5F7] font-masthead font-bold"
            style={{ fontSize: '14.5px', letterSpacing: '-0.04em' }}
          >
            FA
          </text>
        </svg>

        {/* Crimson Live-Edition Dot */}
        <span
          aria-hidden="true"
          className="absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-[#FF3B30] dark:bg-[#FF453A] ring-2 ring-white dark:ring-[#161618]"
        />
      </span>

      {/* Editorial Playfair Display Masthead Wordmark + Hairline Divider + Micro-Label */}
      <span className="inline-flex items-center gap-2.5">
        <span className="font-masthead text-[19px] sm:text-[21px] font-bold tracking-tight leading-none text-[#1D1D1F] dark:text-[#F5F5F7]">
          Fonte Aperta
        </span>

        <span
          aria-hidden="true"
          className="hidden sm:inline-block w-px h-4 bg-black/15 dark:bg-white/20"
        />

        <span className="hidden sm:inline-block text-[9.5px] font-semibold tracking-[0.16em] uppercase text-[#6E6E73] dark:text-[#8E8E93] leading-none pt-0.5">
          EDIZIONE APERTA
        </span>
      </span>
    </button>
  );
};
