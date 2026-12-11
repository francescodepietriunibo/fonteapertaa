import React from 'react';

interface IconProps {
  className?: string;
  active?: boolean;
}

/**
 * SF Symbols-proportioned Sun glyph (1.85px rounded strokes, optically centered)
 */
export const ThemeSunIcon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle
      cx="12"
      cy="12"
      r="4.25"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 2.75v2M12 19.25v2M4.75 12h-2M21.25 12h-2M5.46 5.46l1.42 1.42M17.12 17.12l1.42 1.42M18.54 5.46l-1.42 1.42M6.88 17.12l-1.42 1.42"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * SF Symbols-proportioned Crescent Moon glyph (1.85px rounded strokes, optically centered)
 */
export const ThemeMoonIcon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M20.2 14.85A8.45 8.45 0 0 1 9.15 3.8a8.95 8.95 0 1 0 11.05 11.05Z"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Bottom Dock: Prima Pagina (SF Symbols proportions: solid filled when active, 1.85px rounded stroke when inactive)
 */
export const DockHomeIcon: React.FC<IconProps> = ({
  className = 'w-[21px] h-[21px]',
  active = false,
}) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3.5" width="18" height="17" rx="4.5" fill="currentColor" />
      <rect
        x="6.5"
        y="7.2"
        width="5.8"
        height="5"
        rx="1.3"
        fill="var(--dock-cutout, #BEF264)"
      />
      <path
        d="M14.7 8.4h2.7M14.7 11.3h2.7M6.7 15.4h10.7"
        stroke="var(--dock-cutout, #BEF264)"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.25"
        y="3.75"
        width="17.5"
        height="16.5"
        rx="4.25"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="6.8"
        y="7.4"
        width="4.8"
        height="4.3"
        rx="1.1"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.3 8.5h2.9M14.3 11.4h2.9M6.9 15.4h10.3"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

/**
 * Bottom Dock: Esplora (SF Symbols compass, 1.85px stroke)
 */
export const DockExploreIcon: React.FC<IconProps> = ({
  className = 'w-[21px] h-[21px]',
  active = false,
}) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.2" fill="currentColor" />
      <path
        d="M15.8 8.2 14 14l-5.8 1.8L10 10l5.8-1.8Z"
        fill="var(--dock-cutout, #BEF264)"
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
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.3 8.7 13.7 13.7 8.7 15.3l1.6-5 5-1.6Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

/**
 * Bottom Dock: Scrivi (SF Symbols square.and.pencil, solid filled when active, 1.85px stroke when inactive)
 */
export const DockWriteIcon: React.FC<IconProps> = ({
  className = 'w-[21px] h-[21px]',
  active = false,
}) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="4.75" fill="currentColor" />
      <path
        d="M8.3 15.7 9.1 12.6l5.3-5.3a1.4 1.4 0 0 1 2 0l.3.3a1.4 1.4 0 0 1 0 2L11.4 14.9l-3.1.8Z"
        fill="var(--dock-cutout, #BEF264)"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12.5 4.25H7.6A3.35 3.35 0 0 0 4.25 7.6v8.8A3.35 3.35 0 0 0 7.6 19.75h8.8a3.35 3.35 0 0 0 3.35-3.35v-4.9"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16.95 4.45a1.85 1.85 0 0 1 2.6 2.6l-7.1 7.1-3.3.75.75-3.3 7.05-7.15Z"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

/**
 * Bottom Dock: Profilo (SF Symbols person, solid filled when active, 1.85px stroke when inactive)
 */
export const DockProfileIcon: React.FC<IconProps> = ({
  className = 'w-[21px] h-[21px]',
  active = false,
}) =>
  active ? (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="8.2" r="4.2" fill="currentColor" />
      <path
        d="M4.6 19.35c0-3.45 3.25-5.7 7.4-5.7s7.4 2.25 7.4 5.7c0 .9-.7 1.65-1.65 1.65H6.25c-.95 0-1.65-.75-1.65-1.65Z"
        fill="currentColor"
      />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle
        cx="12"
        cy="8.35"
        r="3.85"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.9 19.65c.45-3.25 3.3-5.3 7.1-5.3s6.65 2.05 7.1 5.3"
        stroke="currentColor"
        strokeWidth="1.85"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

/**
 * Authentic iOS Safari Share icon (1.85px SF Symbols rounded stroke)
 */
export const IOSShareIcon: React.FC<{ className?: string }> = ({
  className = 'w-[20px] h-[20px]',
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 3.25v11.25M12 3.25l-3.7 3.7M12 3.25l3.7 3.7"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 9.85H6.85A2.85 2.85 0 0 0 4 12.7v5.45A2.85 2.85 0 0 0 6.85 21h10.3A2.85 2.85 0 0 0 20 18.15V12.7a2.85 2.85 0 0 0-2.85-2.85H15.5"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);
