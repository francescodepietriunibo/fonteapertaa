import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from 'motion/react';

export interface LiquidGlassProps {
  children: React.ReactNode;
  className?: string;
  /** Target border radius in px (use 999 for pill/circle) */
  radius?: number;
  /** Width of refractive bezel band in px */
  bezelWidth?: number;
  /** SVG feDisplacementMap scale */
  displacementScale?: number;
  /** Force dark translucent glass tokens on always-dark surfaces (e.g. Landing) */
  darkSurface?: boolean;
  /** Render as button or div */
  as?: 'div' | 'button';
  type?: 'button' | 'submit' | 'reset';
  onClick?: React.MouseEventHandler<HTMLElement>;
  disabled?: boolean;
  title?: string;
  'aria-label'?: string;
  'aria-expanded'?: boolean;
  'aria-pressed'?: boolean;
}

/**
 * Detects Chromium desktop/Android engines where SVG url(#id) inside backdrop-filter
 * renders reliably. Safari, iOS WebKit (including CriOS/FxiOS), and Firefox receive
 * the crisp CSS backdrop-blur fallback.
 */
function supportsSvgBackdropFilter(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isChromium =
    /(Chrome|Chromium|Edg)\//.test(ua) &&
    !/(CriOS|FxiOS|Firefox|OPR|SamsungBrowser)/.test(ua);
  const isIosWebKit = /iPhone|iPad|iPod/.test(ua);
  if (!isChromium || isIosWebKit) return false;
  return typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
    ? CSS.supports('backdrop-filter', 'blur(2px)')
    : true;
}

/**
 * Signed distance field (SDF) for an axis-aligned rounded rectangle centered at (0, 0).
 * Negative values are inside the shape; 0 is the exact boundary.
 */
function sdRoundedBox(px: number, py: number, halfW: number, halfH: number, r: number): number {
  const qx = Math.abs(px) - (halfW - r);
  const qy = Math.abs(py) - (halfH - r);
  const outside = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return outside + inside - r;
}

/**
 * Generates an RGBA PNG data URL encoding SDF surface normals along the rounded bezel
 * so <feDisplacementMap> refracts light organically at the glass rim while keeping the
 * center crisp and legible.
 */
function generateSdfDisplacementDataUrl(
  width: number,
  height: number,
  radius: number,
  bezelWidth: number
): string | null {
  if (typeof document === 'undefined') return null;
  const safeW = Math.max(24, Math.min(240, Math.round(width)));
  const safeH = Math.max(24, Math.min(180, Math.round(height)));
  const scaleRatio = safeW / Math.max(1, width);
  const effectiveR = Math.min(safeW / 2, safeH / 2, Math.max(2, radius * scaleRatio));
  const effectiveBezel = Math.max(3, Math.min(Math.min(safeW, safeH) / 2.2, bezelWidth * scaleRatio));

  const canvas = document.createElement('canvas');
  canvas.width = safeW;
  canvas.height = safeH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(safeW, safeH);
  const data = img.data;
  const halfW = safeW / 2;
  const halfH = safeH / 2;
  const eps = 0.75;

  for (let y = 0; y < safeH; y += 1) {
    const py = y + 0.5 - halfH;
    for (let x = 0; x < safeW; x += 1) {
      const px = x + 0.5 - halfW;
      const d = sdRoundedBox(px, py, halfW, halfH, effectiveR);
      const idx = (y * safeW + x) * 4;

      if (d <= 0 && -d < effectiveBezel) {
        // Normalized bezel depth: 1 right at the glass edge -> 0 towards the flat center
        const t = 1 - -d / effectiveBezel;
        // Smooth cubic lens refraction profile
        const strength = t * t * (3 - 2 * t);

        const gx =
          sdRoundedBox(px + eps, py, halfW, halfH, effectiveR) -
          sdRoundedBox(px - eps, py, halfW, halfH, effectiveR);
        const gy =
          sdRoundedBox(px, py + eps, halfW, halfH, effectiveR) -
          sdRoundedBox(px, py - eps, halfW, halfH, effectiveR);
        const len = Math.hypot(gx, gy) || 1;
        const nx = gx / len;
        const ny = gy / len;

        data[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * strength * 127)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * strength * 127)));
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      } else {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 128;
        data[idx + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
  try {
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

/**
 * Reusable Liquid Glass component with dynamic SDF-based SVG <feDisplacementMap>
 * refraction on supported Chromium browsers, plus graceful CSS backdrop-blur fallback
 * on Safari/Firefox and reduced-motion environments.
 */
export const LiquidGlass: React.FC<LiquidGlassProps> = ({
  children,
  className = '',
  radius = 999,
  bezelWidth = 12,
  displacementScale = 16,
  darkSurface = false,
  as = 'div',
  type = 'button',
  onClick,
  disabled,
  title,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-pressed': ariaPressed,
}) => {
  const reactId = useId();
  const filterId = useMemo(
    () => `liquid-glass-${reactId.replace(/[^a-zA-Z0-9_-]/g, '')}`,
    [reactId]
  );

  const prefersReduced = useReducedMotion();
  const hostRef = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [svgSupported, setSvgSupported] = useState(false);

  useEffect(() => {
    setSvgSupported(supportsSvgBackdropFilter());
  }, []);

  useEffect(() => {
    const el = hostRef.current;
    if (!el || !svgSupported || prefersReduced) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const nextW = Math.round(rect.width);
      const nextH = Math.round(rect.height);
      if (nextW > 0 && nextH > 0) {
        setSize((prev) =>
          Math.abs(prev.w - nextW) <= 2 && Math.abs(prev.h - nextH) <= 2
            ? prev
            : { w: nextW, h: nextH }
        );
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, [svgSupported, prefersReduced]);

  const displacementMapUrl = useMemo(() => {
    if (!svgSupported || prefersReduced || size.w <= 0 || size.h <= 0) return null;
    return generateSdfDisplacementDataUrl(size.w, size.h, radius, bezelWidth);
  }, [svgSupported, prefersReduced, size.w, size.h, radius, bezelWidth]);

  const useSvgRefraction = Boolean(svgSupported && !prefersReduced && displacementMapUrl);

  const glassStyle: React.CSSProperties = useSvgRefraction
    ? {
        backdropFilter: `url(#${filterId}) blur(2px) saturate(1.3)`,
        WebkitBackdropFilter: 'blur(14px) saturate(1.3)',
      }
    : {};

  const surfaceTone = darkSurface
    ? `border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
        useSvgRefraction ? 'bg-white/[0.05]' : 'backdrop-blur-md bg-white/[0.05]'
      }`
    : `border border-black/10 dark:border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
        useSvgRefraction
          ? 'bg-black/[0.04] dark:bg-white/[0.05]'
          : 'backdrop-blur-md bg-black/[0.04] dark:bg-white/[0.05]'
      }`;

  const sharedClasses = `relative isolate overflow-hidden ${surfaceTone} ${className}`;

  const svgFilterNode = useSvgRefraction && displacementMapUrl ? (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      className="pointer-events-none absolute w-0 h-0 overflow-hidden"
    >
      <defs>
        <filter
          id={filterId}
          x="0%"
          y="0%"
          width="100%"
          height="100%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={displacementMapUrl}
            preserveAspectRatio="none"
            result="liquidMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="liquidMap"
            scale={displacementScale}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  ) : null;

  const specularSheen = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-b from-white/[0.14] via-transparent to-black/[0.06] dark:from-white/[0.11] dark:via-transparent dark:to-black/[0.18]"
    />
  );

  if (as === 'button') {
    return (
      <button
        ref={(node) => {
          hostRef.current = node;
        }}
        type={type}
        onClick={onClick}
        disabled={disabled}
        title={title}
        aria-label={ariaLabel}
        aria-expanded={ariaExpanded}
        aria-pressed={ariaPressed}
        style={glassStyle}
        className={sharedClasses}
      >
        {svgFilterNode}
        {specularSheen}
        <span className="relative z-10 inline-flex items-center justify-center gap-2 w-full h-full">
          {children}
        </span>
      </button>
    );
  }

  return (
    <div
      ref={(node) => {
        hostRef.current = node;
      }}
      title={title}
      aria-label={ariaLabel}
      style={glassStyle}
      className={sharedClasses}
    >
      {svgFilterNode}
      {specularSheen}
      <div className="relative z-10 w-full h-full flex items-center justify-center">
        {children}
      </div>
    </div>
  );
};
