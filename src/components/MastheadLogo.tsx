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
      className="inline-flex items-baseline gap-1 whitespace-nowrap shrink-0 cursor-pointer group active:scale-[0.98] transition-transform duration-150 text-left"
    >
      <span className="text-[19px] sm:text-[20px] tracking-tight leading-none text-[#1D1D1F] dark:text-[#F5F5F7]">
        <span className="font-bold">Fonte</span>
        <span className="font-light opacity-85"> Aperta</span>
      </span>
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rounded-full bg-[#FF3B30] dark:bg-[#FF453A] shrink-0 self-center -translate-y-[3px]"
      />
    </button>
  );
};
