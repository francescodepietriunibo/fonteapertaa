import React from 'react';
import { Award, CheckCircle2, Shield, User } from 'lucide-react';
import { UserRole } from '../types';

export function normalizeUserRole(raw: unknown): UserRole {
  if (typeof raw !== 'string') return 'reader';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'admin') return 'admin';
  if (normalized === 'editor') return 'editor';
  if (normalized === 'contributor') return 'contributor';
  return 'reader';
}

export function isSystemRoleValue(raw: unknown): boolean {
  if (typeof raw !== 'string') return false;
  const normalized = raw.trim().toLowerCase();
  return (
    normalized === 'reader' ||
    normalized === 'contributor' ||
    normalized === 'editor' ||
    normalized === 'admin'
  );
}

export function isModeratorRole(role: UserRole | null | undefined): boolean {
  return role === 'editor' || role === 'admin';
}

export function canPublishDirectly(role: UserRole | null | undefined): boolean {
  return role === 'contributor' || role === 'editor' || role === 'admin';
}

export interface RoleMeta {
  role: UserRole;
  label: string;
  className: string;
}

export function getRoleMeta(rawRole?: UserRole | string | null): RoleMeta {
  const role = normalizeUserRole(rawRole);
  switch (role) {
    case 'admin':
      return {
        role: 'admin',
        label: 'Admin',
        className:
          'bg-amber-400/20 dark:bg-amber-400/18 text-amber-800 dark:text-amber-300 border border-amber-500/40 dark:border-amber-400/40',
      };
    case 'editor':
      return {
        role: 'editor',
        label: 'Editor',
        className:
          'bg-[#c4f82a] text-[#111111] border border-[#a3d919] shadow-[0_1px_4px_rgba(196,248,42,0.22)]',
      };
    case 'contributor':
      return {
        role: 'contributor',
        label: 'Autore Verificato',
        className:
          'bg-emerald-500/15 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 dark:border-emerald-400/30',
      };
    case 'reader':
    default:
      return {
        role: 'reader',
        label: 'Lettore',
        className:
          'bg-black/[0.06] dark:bg-white/[0.09] text-[#525252] dark:text-[#C4C4C4] border border-black/10 dark:border-white/12',
      };
  }
}

interface RoleBadgeProps {
  role?: UserRole | string | null;
  size?: 'xs' | 'sm';
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  size = 'xs',
  className = '',
}) => {
  const meta = getRoleMeta(role);

  const sizeClasses =
    size === 'sm'
      ? 'px-2.5 py-0.5 text-[11px] gap-1'
      : 'px-2 py-[2px] text-[10px] gap-1';

  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-2.5 h-2.5';

  const Icon =
    meta.role === 'admin'
      ? Shield
      : meta.role === 'editor'
      ? Award
      : meta.role === 'contributor'
      ? CheckCircle2
      : User;

  return (
    <span
      className={`inline-flex items-center rounded-full font-bold tracking-[0.01em] leading-none whitespace-nowrap shrink-0 ${sizeClasses} ${meta.className} ${className}`}
    >
      <Icon className={`${iconSize} shrink-0`} strokeWidth={2.4} />
      <span>{meta.label}</span>
    </span>
  );
};
