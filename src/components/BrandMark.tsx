import React, { useState } from 'react';

interface BrandIconProps {
  size?: number;
  roundedClassName?: string;
  className?: string;
  alt?: string;
}

export const BrandIconSvg: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 512 512"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="512" height="512" fill="#D1F98E" />
    <path
      d="M196 154c19-10 38 7 25 27-14 22-31 40-35 52-3 9 2 14 14 16 25 4 42 23 42 52v14c0 29-22 50-51 50h-53c-28 0-48-20-48-48v-47c0-54 32-89 106-116Z"
      fill="#111111"
    />
    <path
      d="M316 358c-19 10-38-7-25-27 14-22 31-40 35-52 3-9-2-14-14-16-25-4-42-23-42-52v-14c0-29 22-50 51-50h53c28 0 48 20 48 48v47c0 54-32 89-106 116Z"
      fill="#111111"
    />
  </svg>
);

export const BrandIcon: React.FC<BrandIconProps> = ({
  size = 30,
  roundedClassName = 'rounded-[8px]',
  className = '',
  alt = 'Logo Fonte Aperta',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <span
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center overflow-hidden bg-[#D1F98E] shrink-0 select-none ring-1 ring-inset ring-black/8 dark:ring-white/12 ${roundedClassName} ${className}`}
    >
      {imgFailed ? (
        <BrandIconSvg className="w-full h-full" />
      ) : (
        <img
          src="/app-icon.png"
          alt={alt}
          width={size}
          height={size}
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover block"
        />
      )}
    </span>
  );
};
