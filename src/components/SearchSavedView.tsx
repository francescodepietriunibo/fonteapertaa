import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Cpu,
  Edit3,
  EyeOff,
  FileText,
  FlaskConical,
  Loader2,
  LogOut,
  Newspaper,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  Article,
  ArticleStatus,
  ReaderPreferences,
  UserAccount,
} from '../types';
import { formatFullTimestamp } from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';
import {
  fetchAuthorProfileStatsFromSupabase,
  isSupabaseConfigured,
} from '../lib/supabase';
import { RoleBadge, getRoleMeta, isModeratorRole } from './RoleBadge';
import { ModerationQueue } from './ModerationQueue';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';
import { PWAInstallCard } from './PWAInstallButton';
import { LiquidGlass } from './LiquidGlass';
import { Button, IconButton } from './Button';
import type { LegalTab } from './LegalModal';
import type { AuthActionResult } from '../hooks/useAuthStore';

const EASE_SILK = [0.16, 1, 0.3, 1] as const;

interface SearchSavedViewProps {
  articles: Article[];
  myArticles: Article[];
  myArticlesLoading?: boolean;
  savedIds: string[];
  currentUser: UserAccount;
  preferences: ReaderPreferences;
  onOpenArticle: (articleId: string, article?: Article) => void;
  onOpenPreferences: () => void;
  onOpenOnboarding?: () => void;
  onOpenEditProfile: () => void;
  onUploadAvatar?: (file: File) => Promise<AuthActionResult>;
  onSelectTagInFeed: (tag: string) => void;
  onRequestEditArticle?: (article: Article) => void;
  onRequestDeleteArticle?: (article: Article) => void;
  onArticleModerated?: (articleId: string, nextStatus: ArticleStatus) => void | Promise<void>;
  onOpenLegal?: (tab?: LegalTab) => void;
  onLogout: () => void;
  onRequestDeleteAccount?: () => void;
  onRequestWrite: () => void;
}

/**
 * Minimal translucent laurel branch framing the user's full name in the iOS identity hero.
 */
const LaurelBranch: React.FC<{ side: 'left' | 'right' }> = ({ side }) => (
  <svg
    viewBox="0 0 28 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`w-[22px] h-[36px] sm:w-[24px] sm:h-[40px] text-[#111111] dark:text-[#f4f4f5] opacity-50 shrink-0 select-none ${
      side === 'right' ? '-scale-x-100' : ''
    }`}
  >
    <path
      d="M19 42C12 34 9.5 24 12.5 12C13.4 8.6 15.2 6 17.5 4.2"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
    />
    <path
      d="M12.5 34.5C8 34.8 4.8 32 4.2 28.4C7.8 28.2 11.2 30.2 12.5 34.5Z"
      fill="currentColor"
      fillOpacity="0.65"
    />
    <path
      d="M11 26.2C6.4 25.8 3.6 22.5 3.6 18.8C7.2 19.2 10.2 21.8 11 26.2Z"
      fill="currentColor"
      fillOpacity="0.72"
    />
    <path
      d="M12.4 17.6C8.1 16.5 6 12.8 6.8 9.2C10.2 10.2 12.4 13.3 12.4 17.6Z"
      fill="currentColor"
      fillOpacity="0.78"
    />
    <path
      d="M16.2 10.2C13.6 7.4 13.4 4.2 15.4 1.8C17.8 3.8 18.2 7.1 16.2 10.2Z"
      fill="currentColor"
      fillOpacity="0.82"
    />
    <path
      d="M14.2 31.2C17.6 29.8 20.6 31.2 21.8 34.2C18.5 35.1 15.6 34 14.2 31.2Z"
      fill="currentColor"
      fillOpacity="0.5"
    />
    <path
      d="M13 22.4C16.6 21.2 19.6 22.8 20.4 26C17.2 26.6 14.3 25.2 13 22.4Z"
      fill="currentColor"
      fillOpacity="0.55"
    />
    <path
      d="M14.4 14C17.8 13.4 20.4 15.2 20.6 18.2C17.6 18.4 15.2 16.8 14.4 14Z"
      fill="currentColor"
      fillOpacity="0.58"
    />
  </svg>
);

function getPrimaryTopicIcon(topic: string | undefined) {
  const lower = (topic ?? '').toLowerCase();
  if (lower.includes('econom') || lower.includes('mercat') || lower.includes('finanz')) {
    return TrendingUp;
  }
  if (lower.includes('tecnolog') || lower.includes('ai') || lower.includes('digit')) {
    return Cpu;
  }
  if (lower.includes('sport') || lower.includes('calcio')) {
    return Trophy;
  }
  if (lower.includes('scienz') || lower.includes('ambiente') || lower.includes('salute')) {
    return FlaskConical;
  }
  if (lower.includes('cultur') || lower.includes('arte') || lower.includes('cinema')) {
    return BookOpen;
  }
  if (lower.includes('attual')) {
    return Newspaper;
  }
  return Compass;
}

export const SearchSavedView: React.FC<SearchSavedViewProps> = ({
  articles,
  myArticles,
  myArticlesLoading = false,
  currentUser,
  preferences,
  onOpenArticle,
  onOpenPreferences,
  onOpenOnboarding,
  onOpenEditProfile,
  onUploadAvatar,
  onRequestEditArticle,
  onRequestDeleteArticle,
  onArticleModerated,
  onOpenLegal,
  onLogout,
  onRequestDeleteAccount,
  onRequestWrite,
}) => {
  const prefersReduced = useReducedMotion();
  const [reputationExpanded, setReputationExpanded] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (avatarInputRef.current) avatarInputRef.current.value = '';
    if (!file || !onUploadAvatar || avatarUploading) return;

    setAvatarError(null);
    setAvatarUploading(true);
    try {
      const result = await onUploadAvatar(file);
      if (!result.ok) {
        setAvatarError(result.error);
      }
    } catch (err) {
      setAvatarError(
        err instanceof Error && err.message.trim()
          ? err.message.trim()
          : 'Errore imprevisto durante il caricamento della foto profilo.'
      );
    } finally {
      setAvatarUploading(false);
    }
  };

  // Author's own articles strictly matching author_id === user.id, sorted newest first
  const authoredArticles = useMemo(() => {
    const map = new Map<string, Article>();
    myArticles.forEach((a) => {
      if (a.authorId === currentUser.id) map.set(a.id, a);
    });
    articles.forEach((a) => {
      if (a.authorId === currentUser.id && !map.has(a.id)) {
        map.set(a.id, a);
      }
    });
    return Array.from(map.values()).sort((a, b) => b.publishedAt - a.publishedAt);
  }, [myArticles, articles, currentUser.id]);

  const authoredArticleIds = useMemo(
    () => authoredArticles.map((a) => a.id),
    [authoredArticles]
  );
  const authoredArticleIdsKey = authoredArticleIds.join(',');

  // Live Supabase aggregates for likes (article_likes) & reliable source votes (article_source_votes)
  const [remoteStats, setRemoteStats] = useState<{
    totalLikes: number | null;
    reliableSourceVotes: number | null;
  }>({ totalLikes: null, reliableSourceVotes: null });

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    if (authoredArticleIds.length === 0) {
      setRemoteStats({ totalLikes: 0, reliableSourceVotes: 0 });
      return;
    }

    let cancelled = false;
    void fetchAuthorProfileStatsFromSupabase(authoredArticleIds).then((stats) => {
      if (cancelled) return;
      setRemoteStats(stats);
    });

    return () => {
      cancelled = true;
    };
  }, [authoredArticleIdsKey]);

  const publishedCount = useMemo(
    () => authoredArticles.filter((a) => a.status === 'published').length,
    [authoredArticles]
  );

  const likesReceivedCount = useMemo(() => {
    if (remoteStats.totalLikes !== null) return remoteStats.totalLikes;
    return authoredArticles.reduce((sum, a) => sum + Math.max(0, a.upvotes ?? 0), 0);
  }, [remoteStats.totalLikes, authoredArticles]);

  const verifiedCount = Math.max(0, currentUser.verifiedArticlesCount ?? 0);

  const validatedSourcesCount = useMemo(() => {
    if (remoteStats.reliableSourceVotes !== null) return remoteStats.reliableSourceVotes;
    const localTrustSum = authoredArticles.reduce(
      (sum, a) => sum + Math.max(0, a.sourceTrustCount ?? 0),
      0
    );
    return Math.max(localTrustSum, verifiedCount);
  }, [remoteStats.reliableSourceVotes, authoredArticles, verifiedCount]);

  // Clean followed territories & topics (no "#" prefixes)
  const followedTerritories = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];

    const addIfValid = (raw?: string | null) => {
      const clean = stripHashPrefix(raw);
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      result.push(clean);
    };

    addIfValid(preferences.homeLocation);
    preferences.followedLocations.forEach(addIfValid);
    return result;
  }, [preferences.homeLocation, preferences.followedLocations]);

  const cleanTopics = useMemo(
    () =>
      preferences.followedTopics
        .map((t) => stripHashPrefix(t))
        .filter(Boolean),
    [preferences.followedTopics]
  );

  const primaryLocation =
    stripHashPrefix(preferences.homeLocation) || followedTerritories[0] || 'Italia';
  const roleMeta = getRoleMeta(currentUser.accountRole);
  const canModerate = isModeratorRole(currentUser.accountRole);

  const PrimaryTopicIcon = getPrimaryTopicIcon(cleanTopics[0]);

  const feedPreferencesSubtitle = useMemo(() => {
    const topicsPart =
      cleanTopics.length > 0
        ? cleanTopics.slice(0, 3).join(', ') +
          (cleanTopics.length > 3 ? ` +${cleanTopics.length - 3}` : '')
        : 'Tutti i temi';
    const locationsPart =
      followedTerritories.length > 0
        ? followedTerritories.slice(0, 2).join(', ')
        : 'Italia';
    return `${topicsPart} · ${locationsPart}`;
  }, [cleanTopics, followedTerritories]);

  // Dynamic reputation level label & progression data
  const roleProgression = useMemo(() => {
    const verifiedWord = verifiedCount === 1 ? 'verificato' : 'verificati';

    if (currentUser.accountRole === 'reader') {
      const target = 3;
      const pct = Math.min(100, Math.round((verifiedCount / target) * 100));
      return {
        kind: 'progress' as const,
        pillTitle: `Livello Lettore · ${verifiedCount} ${verifiedWord}`,
        current: verifiedCount,
        target,
        pct,
        label: `${verifiedCount}/${target} articoli approvati per Autore Verificato`,
        detail: 'Ogni articolo approvato dagli Editor aumenta la tua reputazione.',
      };
    }
    if (currentUser.accountRole === 'contributor') {
      const target = 10;
      const pct = Math.min(100, Math.round((verifiedCount / target) * 100));
      return {
        kind: 'progress' as const,
        pillTitle: `Livello Autore · ${verifiedCount} ${verifiedWord}`,
        current: verifiedCount,
        target,
        pct,
        label: `${verifiedCount}/${target} articoli approvati per Editor`,
        detail: 'Pubblicazione diretta attiva · Raggiungi 10 articoli verificati per moderare.',
      };
    }
    const staffLabel = currentUser.accountRole === 'admin' ? 'Admin' : 'Editor';
    return {
      kind: 'staff' as const,
      pillTitle: `Livello ${staffLabel} · ${verifiedCount} ${verifiedWord}`,
      current: verifiedCount,
      target: verifiedCount,
      pct: 100,
      label:
        currentUser.accountRole === 'admin'
          ? 'Amministratore · Pubblicazione diretta e moderazione completa'
          : 'Editor · Pubblicazione diretta e approvazione articoli attiva',
      detail: 'Puoi revisionare e approvare gli articoli nella Coda di Moderazione.',
    };
  }, [currentUser.accountRole, verifiedCount]);

  return (
    <div className="max-w-3xl mx-auto pb-28">
      {/* ================================================================
          1. IMMERSIVE ATMOSPHERIC HEADER (~260px) WITH LIQUID GLASS CONTROLS
         ================================================================ */}
      <section className="relative h-[256px] sm:h-[268px] w-full overflow-hidden sm:rounded-b-[32px]">
        {/* Base dark charcoal editorial surface */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#ECECE8] dark:bg-[#09090b]"
        />

        {/* Subtle editorial grid texture */}
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.22] dark:opacity-[0.16]"
          style={{
            backgroundImage:
              'radial-gradient(rgba(196, 248, 42, 0.22) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Slow animated radial pastel-lime atmospheric glows */}
        <motion.div
          aria-hidden="true"
          animate={
            prefersReduced
              ? undefined
              : {
                  x: [-18, 22, -18],
                  y: [-10, 14, -10],
                  scale: [1, 1.08, 1],
                }
          }
          transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-20 left-[12%] w-[320px] h-[240px] rounded-full blur-[90px] opacity-[0.18] dark:opacity-[0.14] will-change-transform"
          style={{
            background: 'radial-gradient(circle, #c4f82a 0%, transparent 72%)',
          }}
        />
        <motion.div
          aria-hidden="true"
          animate={
            prefersReduced
              ? undefined
              : {
                  x: [16, -20, 16],
                  y: [10, -12, 10],
                  scale: [1.04, 0.96, 1.04],
                }
          }
          transition={{ duration: 17, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-12 right-[8%] w-[280px] h-[220px] rounded-full blur-[95px] opacity-[0.14] dark:opacity-[0.1] will-change-transform"
          style={{
            background: 'radial-gradient(circle, #a3e635 0%, transparent 72%)',
          }}
        />

        {/* Soft bottom dissolve into app canvas (#09090b in dark, #F6F6F4 in light) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 dark:hidden"
          style={{
            background:
              'linear-gradient(to bottom, transparent 42%, #F6F6F4 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden dark:block"
          style={{
            background:
              'linear-gradient(to bottom, transparent 45%, #09090b 100%)',
          }}
        />

        {/* Top Left & Right Circular Liquid Glass Action IconButtons (40x40px) */}
        <div className="relative z-20 px-4 sm:px-6 pt-5 flex items-center justify-between">
          <IconButton
            variant="secondary"
            liquid
            size="md"
            onClick={onOpenEditProfile}
            aria-label="Modifica profilo"
            title="Modifica profilo"
          >
            <Edit3 className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
          </IconButton>

          <IconButton
            variant="secondary"
            liquid
            size="md"
            onClick={onLogout}
            aria-label="Esci dall'account"
            title="Esci"
            className="hover:text-red-500 dark:hover:text-red-400 hover:border-red-500/35"
          >
            <LogOut className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
          </IconButton>
        </div>
      </section>

      {/* Main Content Stack overlapping the atmospheric header */}
      <div className="relative z-10 px-4 sm:px-6">
        {/* ================================================================
            2. OVERLAPPED CENTERED USER IDENTITY (-mt-20)
           ================================================================ */}
        <motion.section
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_SILK }}
          className="-mt-20 flex flex-col items-center text-center"
        >
          {/* Hidden direct file input for instant avatar upload */}
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleAvatarFileChange(e)}
            className="hidden"
            aria-label="Seleziona nuova foto profilo"
          />

          {/* Liquid Glass Avatar Medallion with Pastel Lime Ring */}
          <button
            type="button"
            disabled={avatarUploading}
            onClick={() => {
              if (onUploadAvatar) {
                avatarInputRef.current?.click();
              } else {
                onOpenEditProfile();
              }
            }}
            aria-label="Cambia foto profilo"
            title="Cambia foto profilo"
            className="group relative rounded-full focus-visible:outline-2 focus-visible:outline-[#c4f82a] cursor-pointer active:scale-[0.97] transition-transform disabled:pointer-events-none"
          >
            <LiquidGlass
              radius={999}
              bezelWidth={12}
              displacementScale={16}
              className="w-[92px] h-[92px] rounded-full p-1.5 border-[#c4f82a]/60 dark:border-[#c4f82a]/55 shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
            >
              <div className="relative w-full h-full rounded-full overflow-hidden">
                <UserAvatar
                  name={currentUser.name}
                  avatarUrl={currentUser.avatarUrl}
                  avatarGradient={currentUser.avatarGradient}
                  sizeClassName="w-full h-full"
                  textClassName="text-2xl"
                  roundedClassName="rounded-full"
                />
                {avatarUploading && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 bg-[#09090b]/65 backdrop-blur-xs flex items-center justify-center"
                  >
                    <Loader2 className="w-6 h-6 text-[#c4f82a] animate-spin" />
                  </span>
                )}
              </div>
            </LiquidGlass>
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 right-0.5 w-7 h-7 rounded-full bg-white dark:bg-[#09090b] border border-black/10 dark:border-white/15 text-[#111111] dark:text-[#c4f82a] shadow-md flex items-center justify-center group-hover:scale-105 transition-transform"
            >
              <Camera className="w-3.5 h-3.5" strokeWidth={2.2} />
            </span>
          </button>

          {avatarError && (
            <div
              role="alert"
              className="mt-3 max-w-sm rounded-2xl bg-red-500/10 border border-red-500/25 px-3.5 py-2 text-xs font-medium text-red-600 dark:text-red-400 inline-flex items-start gap-2 text-left"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="leading-snug flex-1">{avatarError}</span>
              <button
                type="button"
                onClick={() => setAvatarError(null)}
                aria-label="Chiudi errore foto profilo"
                className="opacity-75 hover:opacity-100 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Full Name Flanked by Minimal Translucent Laurel Branches */}
          <div className="mt-4 flex items-center justify-center gap-2.5 sm:gap-3 max-w-full px-2">
            <LaurelBranch side="left" />
            <h1 className="text-[26px] font-medium tracking-tight leading-tight text-[#111111] dark:text-[#f4f4f5] truncate max-w-[240px] sm:max-w-[360px]">
              {currentUser.name}
            </h1>
            <LaurelBranch side="right" />
          </div>

          {/* Location · Role Subtitle */}
          <p className="mt-1.5 text-[14px] text-[#666666] dark:text-[#a1a1aa] flex items-center justify-center gap-1.5">
            <span>{primaryLocation}</span>
            <span aria-hidden="true" className="opacity-50">
              ·
            </span>
            <span className="font-medium text-[#3F6212] dark:text-[#d4d4d8]">
              {roleMeta.label}
            </span>
          </p>

          {/* ================================================================
              3. CENTERED REPUTATION / LEVEL LIQUID GLASS PILL (h-[50px])
             ================================================================ */}
          <div className="mt-6 w-full flex flex-col items-center">
            <Button
              variant="secondary"
              liquid
              size="lg"
              onClick={() => setReputationExpanded((prev) => !prev)}
              aria-expanded={reputationExpanded}
              className="h-[48px] px-5 max-w-full"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                {canModerate ? (
                  <ShieldCheck
                    className="w-[18px] h-[18px] text-[#65A30D] dark:text-[#c4f82a] shrink-0"
                    strokeWidth={2.2}
                  />
                ) : (
                  <Award
                    className="w-[18px] h-[18px] text-[#65A30D] dark:text-[#c4f82a] shrink-0"
                    strokeWidth={2.2}
                  />
                )}
                <span className="truncate tabular-nums-clean">
                  {roleProgression.pillTitle}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#71717a] dark:text-[#a1a1aa] transition-transform duration-250 shrink-0 ${
                    reputationExpanded ? 'rotate-180' : ''
                  }`}
                  strokeWidth={2}
                />
              </span>
            </Button>

            {/* Expandable Tier Progress Panel */}
            <AnimatePresence initial={false}>
              {reputationExpanded && (
                <motion.div
                  key="reputation-progress-drawer"
                  initial={{ opacity: 0, height: 0, y: -6 }}
                  animate={{ opacity: 1, height: 'auto', y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -6 }}
                  transition={{ duration: 0.28, ease: EASE_SILK }}
                  className="w-full max-w-md overflow-hidden"
                >
                  <div className="mt-3 rounded-[22px] bg-black/[0.035] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] p-4 text-left space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#111111] dark:text-[#f4f4f5] tabular-nums-clean">
                        {roleProgression.label}
                      </span>
                      {roleProgression.kind === 'progress' && (
                        <span className="font-bold text-[#4D7C0F] dark:text-[#c4f82a] tabular-nums-clean shrink-0">
                          {roleProgression.pct}%
                        </span>
                      )}
                    </div>

                    <div
                      role="progressbar"
                      aria-label={roleProgression.label}
                      aria-valuemin={0}
                      aria-valuemax={Math.max(1, roleProgression.target)}
                      aria-valuenow={Math.min(
                        roleProgression.current,
                        Math.max(1, roleProgression.target)
                      )}
                      className="h-2 w-full rounded-full bg-black/[0.08] dark:bg-white/[0.08] overflow-hidden"
                    >
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{
                          width: `${
                            roleProgression.kind === 'staff'
                              ? 100
                              : Math.max(roleProgression.pct > 0 ? 8 : 0, roleProgression.pct)
                          }%`,
                        }}
                        transition={{ duration: 0.6, ease: EASE_SILK }}
                        className="h-full rounded-full bg-[#84CC16] dark:bg-[#c4f82a]"
                      />
                    </div>

                    <p className="text-xs text-[#666666] dark:text-[#a1a1aa] leading-relaxed">
                      {roleProgression.detail}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.section>

        {/* ================================================================
            4. 3-COLUMN STATS GRID (grid-cols-3 gap-3 mt-6, staggered)
           ================================================================ */}
        <section
          aria-label="Statistiche del profilo"
          className="grid grid-cols-3 gap-3 mt-6"
        >
          {[
            {
              key: 'published',
              value: publishedCount,
              label: 'Articoli',
              ariaLabel: `${publishedCount} articoli`,
              delay: 0.1,
            },
            {
              key: 'likes',
              value: likesReceivedCount,
              label: 'Like',
              ariaLabel: `${likesReceivedCount} like`,
              delay: 0.16,
            },
            {
              key: 'sources',
              value: validatedSourcesCount,
              label: 'Fonti ok',
              ariaLabel: `${validatedSourcesCount} fonti ok`,
              delay: 0.22,
            },
          ].map((stat) => (
            <motion.div
              key={stat.key}
              initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.55, delay: stat.delay, ease: EASE_SILK }}
              aria-label={stat.ariaLabel}
              className="rounded-[24px] bg-black/[0.035] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] px-3 py-4 sm:p-5 flex flex-col items-center justify-center text-center gap-1"
            >
              <span className="text-[24px] sm:text-[28px] font-bold tracking-tight leading-none text-[#111111] dark:text-[#f4f4f5] tabular-nums-clean">
                {stat.value}
              </span>
              <span className="text-[12px] sm:text-[13px] text-[#666666] dark:text-[#a1a1aa] whitespace-nowrap">
                {stat.label}
              </span>
            </motion.div>
          ))}
        </section>

        {/* ================================================================
            5. HORIZONTAL "IL TUO FEED PER TE" CARD (mt-3 rounded-[24px])
           ================================================================ */}
        <motion.section
          initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.26, ease: EASE_SILK }}
          aria-label="Il tuo Feed Per Te"
          className="mt-3 rounded-[24px] bg-black/[0.035] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-3.5">
            <button
              type="button"
              onClick={onOpenPreferences}
              className="flex items-center gap-3.5 min-w-0 flex-1 text-left cursor-pointer group"
            >
              <span className="w-12 h-12 rounded-2xl bg-[#c4f82a]/18 dark:bg-[#c4f82a]/14 border border-[#c4f82a]/30 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
                <PrimaryTopicIcon className="w-5 h-5" strokeWidth={2.1} />
              </span>

              <div className="min-w-0 flex-1 space-y-0.5">
                <h2 className="text-[15px] sm:text-base font-semibold tracking-tight text-[#111111] dark:text-[#f4f4f5] group-hover:text-[#4D7C0F] dark:group-hover:text-[#c4f82a] transition-colors truncate">
                  Il tuo Feed Per Te
                </h2>
                <p className="text-[13px] text-[#666666] dark:text-[#a1a1aa] truncate">
                  {feedPreferencesSubtitle}
                </p>
              </div>
            </button>

            <IconButton
              variant="secondary"
              liquid
              size="md"
              onClick={onOpenPreferences}
              aria-label="Modifica preferenze del feed Per Te"
              title="Modifica preferenze"
            >
              <SlidersHorizontal className="w-[18px] h-[18px] shrink-0" strokeWidth={2} />
            </IconButton>
          </div>

          {onOpenOnboarding && (
            <div className="pt-3 border-t border-black/8 dark:border-white/[0.07] flex items-center justify-between gap-3">
              <span className="text-xs text-[#666666] dark:text-[#a1a1aa]">
                Vuoi rivedere i passaggi iniziali?
              </span>
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4D7C0F] dark:text-[#c4f82a] hover:underline underline-offset-4 active:scale-[0.97] transition-all cursor-pointer shrink-0"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" strokeWidth={2.1} />
                <span>Rivedi guida rapida</span>
              </button>
            </div>
          )}
        </motion.section>

        {/* ================================================================
            6. OPERATIONAL SECTIONS (MODERATION QUEUE, MY ARTICLES, DANGER ZONE)
           ================================================================ */}
        <div className="mt-5 space-y-4">
          {/* Autonomous Moderation Queue (renders only for Editors & Admins) */}
          <ModerationQueue
            profile={currentUser}
            onArticleModerated={onArticleModerated}
            onOpenArticle={onOpenArticle}
          />

          {/* I miei articoli */}
          <section
            aria-labelledby="my-articles-heading"
            className="rounded-[24px] bg-black/[0.035] dark:bg-white/[0.05] border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-9 h-9 rounded-2xl bg-[#c4f82a]/18 dark:bg-[#c4f82a]/14 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" strokeWidth={2.2} />
                </span>
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <h2
                      id="my-articles-heading"
                      className="text-base sm:text-lg font-bold tracking-tight text-[#111111] dark:text-[#f4f4f5]"
                    >
                      I miei articoli
                    </h2>
                    <span className="text-xs font-semibold text-[#666666] dark:text-[#a1a1aa] tabular-nums-clean">
                      {authoredArticles.length}
                    </span>
                  </div>
                  <p className="text-xs text-[#666666] dark:text-[#a1a1aa]">
                    Pubblicati e in revisione con il tuo account
                  </p>
                </div>
              </div>

              <Button variant="primary" size="md" onClick={onRequestWrite} className="shrink-0">
                <Plus className="w-4 h-4" strokeWidth={2.4} />
                <span>Nuovo articolo</span>
              </Button>
            </div>

            {myArticlesLoading && authoredArticles.length === 0 ? (
              <div className="py-10 flex items-center justify-center gap-2 text-sm text-[#666666] dark:text-[#a1a1aa]">
                <Loader2 className="w-4 h-4 animate-spin text-[#65A30D] dark:text-[#c4f82a]" />
                <span>Caricamento dei tuoi articoli...</span>
              </div>
            ) : authoredArticles.length === 0 ? (
              <div className="rounded-2xl bg-black/[0.025] dark:bg-[#141414]/70 border border-black/8 dark:border-white/[0.06] px-6 py-9 text-center space-y-1">
                <p className="text-sm font-medium text-[#666666] dark:text-[#a1a1aa]">
                  Non hai ancora pubblicato articoli
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {authoredArticles.map((article) => {
                  const primaryCategory = stripHashPrefix(article.tags[0]) || 'Attualità';
                  const primaryLoc =
                    stripHashPrefix(
                      article.localTags.find((loc) => loc.toLowerCase() !== 'italia') ??
                        article.localTags[0]
                    ) || 'Italia';

                  return (
                    <article
                      key={`my-${article.id}`}
                      className="rounded-2xl bg-white/60 dark:bg-[#141414]/85 border border-black/8 dark:border-white/[0.07] p-4 flex flex-col justify-between gap-3.5"
                    >
                      <div className="flex items-start gap-3.5">
                        {article.coverImage && (
                          <button
                            type="button"
                            onClick={() => onOpenArticle(article.id)}
                            className="w-16 h-16 rounded-xl overflow-hidden shrink-0 cursor-pointer block"
                          >
                            <SwissImage
                              src={article.coverImage}
                              alt={article.title}
                              aspectClassName="aspect-square"
                              className="rounded-xl"
                            />
                          </button>
                        )}

                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#666666] dark:text-[#a1a1aa] tabular-nums-clean">
                            {article.status === 'published' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4D7C0F] dark:text-[#c4f82a]">
                                <CheckCircle2 className="w-3 h-3" strokeWidth={2.3} />
                                <span>Pubblicato</span>
                              </span>
                            )}
                            {article.status === 'pending' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                <Clock className="w-3 h-3" strokeWidth={2.3} />
                                <span>In revisione</span>
                              </span>
                            )}
                            {article.status === 'under_review' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                                <AlertTriangle className="w-3 h-3" strokeWidth={2.3} />
                                <span>Segnalato · In revisione</span>
                              </span>
                            )}
                            {article.status === 'rejected' && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#DC2626] dark:text-[#F87171]">
                                <EyeOff className="w-3 h-3" strokeWidth={2.3} />
                                <span>Non approvato</span>
                              </span>
                            )}

                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span className="font-medium text-[#111111] dark:text-[#d4d4d8]">
                              {primaryCategory}
                            </span>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span>{primaryLoc}</span>
                            <span aria-hidden="true" className="opacity-45">
                              ·
                            </span>
                            <span>{formatFullTimestamp(article.publishedAt)}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenArticle(article.id)}
                            className="text-left group cursor-pointer block w-full"
                          >
                            <h3 className="text-sm sm:text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#f4f4f5] group-hover:underline decoration-[#84CC16] dark:decoration-[#c4f82a] decoration-2 underline-offset-2 leading-snug line-clamp-2">
                              {article.title}
                            </h3>
                          </button>

                          <div className="flex items-center gap-1.5 text-xs text-[#666666] dark:text-[#a1a1aa]">
                            <UserAvatar
                              name={article.authorName || currentUser.name}
                              avatarUrl={article.authorAvatarUrl ?? currentUser.avatarUrl}
                              avatarGradient={currentUser.avatarGradient}
                              sizeClassName="w-5 h-5"
                              textClassName="text-[9px]"
                              roundedClassName="rounded-full"
                            />
                            <span className="font-medium text-[#111111]/85 dark:text-[#e4e4e7] truncate">
                              {article.authorName || currentUser.name}
                            </span>
                            <RoleBadge
                              role={article.authorAccountRole || currentUser.accountRole}
                              size="xs"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Author Actions */}
                      <div className="pt-3 border-t border-black/8 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {currentUser.id === article.authorId && onRequestEditArticle && (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => onRequestEditArticle(article)}
                              aria-label={`Modifica ${article.title}`}
                            >
                              <Edit3 className="w-3.5 h-3.5" strokeWidth={2.2} />
                              <span>Modifica</span>
                            </Button>
                          )}

                          {currentUser.id === article.authorId && onRequestDeleteArticle && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => onRequestDeleteArticle(article)}
                              aria-label={`Elimina ${article.title}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" strokeWidth={2.1} />
                              <span>Elimina</span>
                            </Button>
                          )}
                        </div>

                        <Button
                          variant="secondary"
                          size="xs"
                          onClick={() => onOpenArticle(article.id)}
                        >
                          <span>Leggi</span>
                          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.2} />
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Install PWA Prompt (only renders when installable) */}
          <PWAInstallCard sectionLabel="Installa App sul Telefono" />

          {/* Account, Privacy e Termini + Eliminazione autonoma account (GDPR) */}
          {(onOpenLegal || onRequestDeleteAccount) && (
            <section
              aria-labelledby="account-privacy-heading"
              className="rounded-[24px] bg-black/[0.035] dark:bg-white/[0.05] backdrop-blur-md border border-black/8 dark:border-white/[0.08] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2
                    id="account-privacy-heading"
                    className="text-sm sm:text-base font-bold tracking-tight text-[#111111] dark:text-[#f4f4f5]"
                  >
                    Privacy e impostazioni account
                  </h2>
                  <p className="text-xs text-[#666666] dark:text-[#a1a1aa] mt-0.5">
                    Trasparenza GDPR, termini d&apos;uso e gestione dei tuoi dati
                  </p>
                </div>
              </div>

              {onOpenLegal && (
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="w-full rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] hover:bg-black/[0.05] dark:hover:bg-white/[0.07] border border-black/8 dark:border-white/[0.08] px-4 py-3.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-[#c4f82a]/18 border border-[#c4f82a]/35 text-[#4D7C0F] dark:text-[#c4f82a] flex items-center justify-center shrink-0">
                      <ShieldCheck className="w-4 h-4" strokeWidth={2.1} />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-[#111111] dark:text-[#f4f4f5] group-hover:text-[#4D7C0F] dark:group-hover:text-[#c4f82a] transition-colors">
                        Privacy e Termini
                      </span>
                      <span className="block text-xs text-[#666666] dark:text-[#a1a1aa] truncate">
                        Informativa Privacy GDPR e Termini di Servizio
                      </span>
                    </span>
                  </span>
                  <ArrowUpRight
                    className="w-4 h-4 text-[#666666] dark:text-[#a1a1aa] group-hover:text-[#4D7C0F] dark:group-hover:text-[#c4f82a] shrink-0 transition-colors"
                    strokeWidth={2}
                  />
                </button>
              )}

              {onRequestDeleteAccount && (
                <div className="pt-3 border-t border-black/8 dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="text-xs font-semibold uppercase tracking-[0.1em] text-red-500/90 dark:text-red-400">
                      Diritto all&apos;oblio
                    </h3>
                    <p className="text-xs text-[#666666] dark:text-[#a1a1aa] leading-relaxed">
                      Elimina in modo definitivo e autonomo il tuo profilo, le preferenze e i dati collegati.
                    </p>
                  </div>

                  <Button
                    variant="danger"
                    size="md"
                    onClick={onRequestDeleteAccount}
                    className="self-start sm:self-auto shrink-0"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={2} />
                    <span>Elimina account</span>
                  </Button>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
