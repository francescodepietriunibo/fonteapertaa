import React from 'react';
import { BrandIcon } from './BrandMark';

interface MastheadLogoProps {
  onClick?: () => void;
}

export const MastheadLogo: React.FC<MastheadLogoProps> = ({ onClick }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Fonte Aperta — Torna a Prima Pagina"
      className="min-h-[44px] inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group active:scale-[0.97] ios-spring-nav transition-transform duration-150 text-left"
    >
      <BrandIcon size={30} roundedClassName="rounded-[9px]" />
      <span className="text-[19px] sm:text-[20px] tracking-[-0.02em] leading-none text-[#111111] dark:text-[#F5F5F5]">
        <span className="font-bold">Fonte</span>
        <span className="font-normal opacity-85"> Aperta</span>
      </span>
    </button>
  );
};
