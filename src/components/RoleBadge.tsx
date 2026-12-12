import React from 'react';
import { motion } from 'motion/react';
import { Award, CheckCircle2, ShieldCheck, User } from 'lucide-react';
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
          'bg-[#c4f82a]/25 border border-[#c4f82a] text-[#4D7C0F] dark:text-[#c4f82a] shadow-[0_0_10px_rgba(196,248,42,0.25)] backdrop-blur-md',
      };
    case 'editor':
      return {
        role: 'editor',
        label: 'Editor',
        className:
          'bg-[#c4f82a]/20 border border-[#c4f82a]/50 text-[#4D7C0F] dark:text-[#c4f82a] backdrop-blur-md',
      };
    case 'contributor':
      return {
        role: 'contributor',
        label: 'Autore Verificato',
        className:
          'bg-emerald-500/15 border border-emerald-500/40 text-emerald-600 dark:text-emerald-400 backdrop-blur-md',
      };
    case 'reader':
    default:
      return {
        role: 'reader',
        label: 'Lettore',
        className:
          'bg-zinc-500/15 border border-zinc-500/30 text-zinc-600 dark:text-zinc-300 backdrop-blur-md',
      };
  }
}

interface RoleBadgeProps {
  role?: UserRole | string | null;
  size?: 'xs' | 'sm';
  showLabel?: boolean;
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  size = 'xs',
  showLabel = false,
  className = '',
}) => {
  const meta = getRoleMeta(role);

  // 18x18px in articles/cards (xs), 22x22px in Profile/Author headers (sm)
  const boxSizeClasses = size === 'sm' ? 'w-[22px] h-[22px]' : 'w-[18px] h-[18px]';
  const iconSizeClasses = size === 'sm' ? 'w-[13px] h-[13px]' : 'w-[11px] h-[11px]';

  const Icon =
    meta.role === 'admin'
      ? ShieldCheck
      : meta.role === 'editor'
      ? Award
      : meta.role === 'contributor'
      ? CheckCircle2
      : User;

  if (showLabel) {
    return (
      <span className={`inline-flex items-center gap-2 whitespace-nowrap shrink-0 ${className}`}>
        <motion.span
          title={meta.label}
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.88 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.08 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className={`inline-flex items-center justify-center rounded-full shrink-0 ${boxSizeClasses} ${meta.className}`}
        >
          <Icon className={`${iconSizeClasses} shrink-0`} strokeWidth={2.3} />
        </motion.span>
        <span className="text-xs font-bold tracking-[0.01em] text-[#F5F5F5]">
          {meta.label}
        </span>
      </span>
    );
  }

  return (
    <motion.span
      role="img"
      title={meta.label}
      aria-label={meta.label}
      initial={{ opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ scale: 1.1 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`inline-flex items-center justify-center rounded-full shrink-0 select-none ${boxSizeClasses} ${meta.className} ${className}`}
    >
      <Icon className={`${iconSizeClasses} shrink-0`} strokeWidth={2.3} />
    </motion.span>
  );
};
