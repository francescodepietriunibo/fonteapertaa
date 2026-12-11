import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface SwissImageProps {
  src?: string;
  alt: string;
  indexLabel?: string;
  className?: string;
  aspectClassName?: string;
}

export const SwissImage: React.FC<SwissImageProps> = ({
  src,
  alt,
  className = '',
  aspectClassName = 'aspect-[4/3]',
}) => {
  const [failed, setFailed] = useState(!src);

  useEffect(() => {
    setFailed(!src || src.trim().length === 0);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`relative w-full ${aspectClassName} bg-gradient-to-br from-[#F7F7F5] via-[#EFEFEB] to-[#E6E6E1] dark:from-[#1E1E1E] dark:via-[#242424] dark:to-[#181818] overflow-hidden flex flex-col items-center justify-center p-6 text-center select-none ${className}`}
      >
        <div className="w-11 h-11 rounded-2xl bg-white/80 dark:bg-white/10 backdrop-blur-md border border-black/5 dark:border-white/10 flex items-center justify-center shadow-sm mb-3">
          <ImageIcon className="w-5 h-5 text-[#787774] dark:text-[#9B9A97]" strokeWidth={1.75} />
        </div>
        <p className="text-xs font-medium text-[#787774] dark:text-[#9B9A97] max-w-[220px] line-clamp-2">
          {alt}
        </p>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${aspectClassName} bg-[#F7F7F5] dark:bg-[#1F1F1F] overflow-hidden ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover block"
      />
    </div>
  );
};
