import React, { useEffect, useState } from 'react';
import { AVATAR_GRADIENT_PRESETS } from '../types';
import { getInitials } from '../utils/dateUtils';

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  avatarGradient?: string;
  sizeClassName?: string;
  textClassName?: string;
  roundedClassName?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  avatarUrl,
  avatarGradient,
  sizeClassName = 'w-10 h-10',
  textClassName = 'text-xs',
  roundedClassName = 'rounded-full',
}) => {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizeClassName} ${roundedClassName} object-cover shrink-0 border border-black/10 dark:border-white/15`}
      />
    );
  }

  const preset = AVATAR_GRADIENT_PRESETS.find((p) => p.id === avatarGradient);
  const bgClass = preset
    ? preset.className
    : 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000]';

  return (
    <span
      className={`${sizeClassName} ${roundedClassName} ${bgClass} ${textClassName} font-bold flex items-center justify-center shrink-0 select-none`}
    >
      {getInitials(name)}
    </span>
  );
};
