import React from 'react';
import { LiquidGlass } from './LiquidGlass';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type IconButtonSize = 'sm' | 'md' | 'dock';

const BASE_INTERACTION =
  'rounded-full inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer select-none active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] disabled:opacity-50 disabled:pointer-events-none';

const ICON_BASE_INTERACTION =
  'p-0 rounded-full flex items-center justify-center shrink-0 cursor-pointer select-none active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] disabled:opacity-50 disabled:pointer-events-none';

const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-8 px-3 text-xs font-medium',
  sm: 'h-9 px-3.5 text-xs sm:text-[13px] font-semibold',
  md: 'h-10 px-4 text-xs sm:text-sm font-semibold',
  lg: 'h-11 px-5 text-sm font-semibold',
  xl: 'h-12 px-7 text-[15px] font-semibold',
};

const ICON_SIZE_CLASSES: Record<IconButtonSize, string> = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  dock: 'w-11 h-11',
};

export function getButtonVariantClasses(
  variant: ButtonVariant,
  darkSurface = false
): string {
  if (variant === 'primary') {
    return 'bg-[#c4f82a] text-[#09090b] font-semibold border border-transparent hover:brightness-95';
  }
  if (variant === 'danger') {
    return darkSurface
      ? 'bg-red-500/10 backdrop-blur-md border border-red-500/25 text-red-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-red-500/20 hover:border-red-500/35'
      : 'bg-red-500/10 backdrop-blur-md border border-red-500/25 text-red-600 dark:text-red-400 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-red-500/20 hover:border-red-500/35';
  }
  return darkSurface
    ? 'bg-white/[0.05] backdrop-blur-md border border-white/10 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-white/[0.09] hover:border-white/20'
    : 'bg-black/[0.04] dark:bg-white/[0.05] backdrop-blur-md border border-black/10 dark:border-white/10 text-[#111111] dark:text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-black/[0.08] hover:border-black/20 dark:hover:bg-white/[0.09] dark:hover:border-white/20';
}

export function getButtonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  darkSurface = false,
  extra = ''
): string {
  return `${BASE_INTERACTION} ${BUTTON_SIZE_CLASSES[size]} ${getButtonVariantClasses(
    variant,
    darkSurface
  )} ${extra}`.trim();
}

export function getIconButtonClasses(
  variant: ButtonVariant = 'secondary',
  size: IconButtonSize = 'md',
  darkSurface = false,
  extra = ''
): string {
  return `${ICON_BASE_INTERACTION} ${ICON_SIZE_CLASSES[size]} ${getButtonVariantClasses(
    variant,
    darkSurface
  )} ${extra}`.trim();
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Force dark glass styling on always-dark views (e.g., Landing Page) */
  darkSurface?: boolean;
  /** Apply real SDF SVG Liquid Glass bezel refraction when variant is secondary */
  liquid?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  darkSurface = false,
  liquid = false,
  type = 'button',
  className = '',
  children,
  onClick,
  disabled,
  title,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-pressed': ariaPressed,
  ...rest
}) => {
  if (liquid && variant === 'secondary') {
    const hoverTone = darkSurface
      ? 'text-zinc-100 hover:bg-white/[0.09] hover:border-white/20'
      : 'text-[#111111] dark:text-zinc-100 hover:bg-black/[0.08] hover:border-black/20 dark:hover:bg-white/[0.09] dark:hover:border-white/20';

    return (
      <LiquidGlass
        as="button"
        type={type}
        darkSurface={darkSurface}
        radius={999}
        bezelWidth={10}
        displacementScale={12}
        onClick={onClick}
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-expanded={typeof ariaExpanded === 'boolean' ? ariaExpanded : undefined}
        aria-pressed={typeof ariaPressed === 'boolean' ? ariaPressed : undefined}
        className={`${BASE_INTERACTION} ${BUTTON_SIZE_CLASSES[size]} ${hoverTone} ${className}`.trim()}
      >
        {children}
      </LiquidGlass>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-pressed={ariaPressed}
      className={getButtonClasses(variant, size, darkSurface, className)}
      {...rest}
    >
      {children}
    </button>
  );
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: IconButtonSize;
  darkSurface?: boolean;
  liquid?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  darkSurface = false,
  liquid = false,
  type = 'button',
  className = '',
  children,
  onClick,
  disabled,
  title,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-pressed': ariaPressed,
  ...rest
}) => {
  if (liquid && variant === 'secondary') {
    const hoverTone = darkSurface
      ? 'text-zinc-100 hover:bg-white/[0.09] hover:border-white/20'
      : 'text-[#111111] dark:text-zinc-100 hover:bg-black/[0.08] hover:border-black/20 dark:hover:bg-white/[0.09] dark:hover:border-white/20';

    return (
      <LiquidGlass
        as="button"
        type={type}
        darkSurface={darkSurface}
        radius={999}
        bezelWidth={9}
        displacementScale={12}
        onClick={onClick}
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-expanded={typeof ariaExpanded === 'boolean' ? ariaExpanded : undefined}
        aria-pressed={typeof ariaPressed === 'boolean' ? ariaPressed : undefined}
        className={`${ICON_BASE_INTERACTION} ${ICON_SIZE_CLASSES[size]} ${hoverTone} ${className}`.trim()}
      >
        {children}
      </LiquidGlass>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-expanded={ariaExpanded}
      aria-pressed={ariaPressed}
      className={getIconButtonClasses(variant, size, darkSurface, className)}
      {...rest}
    >
      {children}
    </button>
  );
};
