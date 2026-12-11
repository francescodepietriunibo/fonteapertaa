import React from 'react';

interface IconProps {
  className?: string;
  active?: boolean;
}

/**
 * Bold filled Sun glyph matching the organic rounded geometry of the Fonte Aperta logo
 */
export const ThemeSunIcon: React.FC<{ className?: string }> = ({ className = 'w-[18px] h-[18px]' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.8" fill="currentColor" />
    <path
      d="M12 2.4v2.1M12 19.5v2.1M4.5 12H2.4M21.6 12h-2.1M5.9 5.9l1.5 1.5M16.6 16.6l1.5 1.5M18.1 5.9l-1.5 1.5M7.4 16.6l-1.5 1.5"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Bold filled Crescent Moon glyph matching the organic rounded geometry of the Fonte Aperta logo
 */
export const ThemeMoonIcon: React.FC<{ className?: string }> = ({ className = 'w-[17px] h-[17px]' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M20.35 14.72A8.6 8.6 0 0 1 9.28 3.65a.75.75 0 0 0-.96-.93A9.55 9.55 0 1 0 21.28 15.68a.75.75 0 0 0-.93-.96Z"
      fill="currentColor"
    />
  </svg>
);

/**
 * Bottom Dock: Prima Pagina (Bold rounded newspaper squircle, solid filled when active)
 */
export const DockHomeIcon: React.FC<IconProps> = ({ className = 'w-[19px] h-[19px]', active = false }) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3.5" width="18" height="17" rx="4.5" fill="currentColor" />
      <rect x="6.5" y="7.2" width="6.2" height="5.2" rx="1.4" className="fill-[#111111] dark:fill-[#111111]" fill="currentColor" style={{ fill: 'var(--dock-cutout, #111111)' }} />
      <path
        d="M15 8.4h2.5M15 11.4h2.5M6.8 15.4h10.7"
        stroke="var(--dock-cutout, #111111)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.2"
        y="3.8"
        width="17.6"
        height="16.4"
        rx="4.2"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinejoin="round"
      />
      <rect x="6.7" y="7.5" width="4.8" height="4.4" rx="1.1" fill="currentColor" />
      <path
        d="M14.2 8.6h3M14.2 11.6h3M6.9 15.4h10.2"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  );

/**
 * Bottom Dock: Esplora (Bold rounded compass squircle, solid filled when active)
 */
export const DockExploreIcon: React.FC<IconProps> = ({ className = 'w-[19px] h-[19px]', active = false }) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="currentColor" />
      <path
        d="M15.8 8.2 14 14l-5.8 1.8L10 10l5.8-1.8Z"
        fill="var(--dock-cutout, #111111)"
      />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="12"
        r="8.8"
        stroke="currentColor"
        strokeWidth="2.25"
      />
      <path
        d="M15.4 8.6 13.7 13.7 8.6 15.4l1.7-5.1 5.1-1.7Z"
        fill="currentColor"
      />
    </svg>
  );

/**
 * Bottom Dock: Scrivi (Bold rounded compose squircle, solid filled when active)
 */
export const DockWriteIcon: React.FC<IconProps> = ({ className = 'w-[19px] h-[19px]', active = false }) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" fill="currentColor" />
      <path
        d="M8.2 15.8 9 12.6l5.4-5.4a1.45 1.45 0 0 1 2.05 0l.35.35a1.45 1.45 0 0 1 0 2.05L11.4 15l-3.2.8Z"
        fill="var(--dock-cutout, #111111)"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.5 4.2H7.6A3.4 3.4 0 0 0 4.2 7.6v8.8a3.4 3.4 0 0 0 3.4 3.4h8.8a3.4 3.4 0 0 0 3.4-3.4v-4.9"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.9 4.5a1.95 1.95 0 0 1 2.75 2.75l-7.2 7.2-3.45.8.8-3.45 7.1-7.3Z"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

/**
 * Bottom Dock: Profilo (Bold rounded person glyph, solid filled when active)
 */
export const DockProfileIcon: React.FC<IconProps> = ({ className = 'w-[19px] h-[19px]', active = false }) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="8.2" r="4.3" fill="currentColor" />
      <path
        d="M4.5 19.3c0-3.5 3.3-5.8 7.5-5.8s7.5 2.3 7.5 5.8c0 .9-.7 1.7-1.7 1.7H6.2c-1 0-1.7-.8-1.7-1.7Z"
        fill="currentColor"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="8.4" r="3.9" stroke="currentColor" strokeWidth="2.25" />
      <path
        d="M4.8 19.6c.4-3.3 3.3-5.4 7.2-5.4s6.8 2.1 7.2 5.4"
        stroke="currentColor"
        strokeWidth="2.25"
        strokeLinecap="round"
      />
    </svg>
  );

/**
 * Authentic iOS Safari Share icon (rounded square with upward arrow)
 */
export const IOSShareIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.2v11.3M12 3.2l-3.8 3.8M12 3.2l3.8 3.8"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 9.8H6.8A2.8 2.8 0 0 0 4 12.6v5.6A2.8 2.8 0 0 0 6.8 21h10.4a2.8 2.8 0 0 0 2.8-2.8v-5.6a2.8 2.8 0 0 0-2.8-2.8h-1.7"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
