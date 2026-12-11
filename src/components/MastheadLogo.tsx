import React, { useMemo } from 'react';
import { BrandIcon } from './BrandMark';
import { formatCompactItalianDate } from '../utils/dateUtils';

interface MastheadLogoProps {
  onClick?: () => void;
  showDate?: boolean;
}

export const MastheadLogo: React.FC<MastheadLogoProps> = ({
  onClick,
  showDate = true,
}) => {
  const compactDate = useMemo(() => formatCompactItalianDate(new Date()), []);

  return (
    <div className="inline-flex items-center gap-2.5 min-w-0 shrink-0">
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

      {showDate && (
        <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] font-medium text-[#666666] dark:text-[#9A9A9A] whitespace-nowrap select-none tabular-nums-clean">
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>{compactDate}</span>
        </span>
      )}
    </div>
  );
};
