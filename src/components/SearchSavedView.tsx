import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Bookmark,
  Check,
  Edit3,
  Folder,
  FolderPlus,
  LogIn,
  LogOut,
  MapPin,
  PenSquare,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import {
  Article,
  BookmarkDossier,
  ReadHistoryEntry,
  ReaderPreferences,
  UserAccount,
} from '../types';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';
import { PWAInstallCard } from './PWAInstallButton';
import { WeeklyReadingCharts } from './WeeklyReadingCharts';

interface SearchSavedViewProps {
  articles: Article[];
  savedIds: string[];
  dossiers: BookmarkDossier[];
  readHistory: ReadHistoryEntry[];
  sourceVotesCount: number;
  currentUser: UserAccount | null;
  preferences: ReaderPreferences;
  onOpenArticle: (articleId: string) => void;
  onOpenPreferences: () => void;
  onOpenEditProfile: () => void;
  onToggleSaved: (articleId: string) => void;
  onCreateDossier: (name: string) => BookmarkDossier | null;
  onDeleteDossier: (dossierId: string) => void;
  onToggleArticleInDossier: (dossierId: string, articleId: string) => void;
  onSelectTagInFeed: (tag: string) => void;
  onRequestAuth: (reason?: string) => void;
  onLoginWithGoogle: () => void;
  onLoginDemo: () => void;
  onLogout: () => void;
  onRequestWrite: () => void;
  onResetDemo: () => void;
  onGoHome: () => void;
}

const RingGauge: React.FC<{
  progress: number;
  value: number;
  strokeClassName: string;
}> = ({ progress, value, strokeClassName }) => {
  const radius = 21;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(1, Math.max(0.06, progress));
  const dashOffset = circumference * (1 - clamped);

  return (
    <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
      <svg viewBox="0 0 52 52" className="w-14 h-14 -rotate-90" aria-hidden="true">
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="5"
          className="text-black/8 dark:text-white/10"
        />
        <circle
          cx="26"
          cy="26"
          r={radius}
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className={`${strokeClassName} transition-all duration-500`}
        />
      </svg>
      <span className="absolute text-sm font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean">
        {value}
      </span>
    </div>
  );
};

export const SearchSavedView: React.FC<SearchSavedViewProps> = ({
  articles,
  savedIds,
  dossiers,
  readHistory,
  sourceVotesCount,
  currentUser,
  preferences,
  onOpenArticle,
  onOpenPreferences,
  onOpenEditProfile,
  onToggleSaved,
  onCreateDossier,
  onDeleteDossier,
  onToggleArticleInDossier,
  onSelectTagInFeed,
  onRequestAuth,
  onLoginWithGoogle,
  onLoginDemo,
  onLogout,
  onRequestWrite,
  onResetDemo,
  onGoHome,
}) => {
  const [profileSection, setProfileSection] = useState<'salvati' | 'pubblicati'>('salvati');
  const [selectedDossierId, setSelectedDossierId] = useState<string>('ALL');
  const [creatingDossier, setCreatingDossier] = useState(false);
  const [newDossierName, setNewDossierName] = useState('');
  const [sharedDossierId, setSharedDossierId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDoneMessage, setResetDoneMessage] = useState(false);

  const savedArticles = useMemo(
    () => articles.filter((a) => savedIds.includes(a.id)),
    [articles, savedIds]
  );

  const authoredArticles = useMemo(() => {
    if (!currentUser) return [];
    return articles.filter(
      (a) => a.authorId === currentUser.id || a.coAuthor?.id === currentUser.id
    );
  }, [articles, currentUser]);

  const activeDossier = useMemo(
    () => dossiers.find((d) => d.id === selectedDossierId) ?? null,
    [dossiers, selectedDossierId]
  );

  const filteredSavedArticles = useMemo(() => {
    if (!activeDossier) return savedArticles;
    return savedArticles.filter((a) => activeDossier.articleIds.includes(a.id));
  }, [savedArticles, activeDossier]);

  // Weekly Reading Summary (Apple-Fitness-style stats for last 7 days)
  const weeklyStats = useMemo(() => {
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const recent = readHistory.filter((entry) => entry.readAt >= sevenDaysAgo);
    const topicCounts = new Map<string, number>();

    recent.forEach((entry) => {
      entry.tags.forEach((tag) => {
        topicCounts.set(tag, (topicCounts.get(tag) ?? 0) + 1);
      });
    });

    const topTopics = Array.from(topicCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);

    const verificationsCount = sourceVotesCount;

    return {
      articlesReadCount: recent.length,
      articlesGoal: 7,
      verificationsCount,
      verificationsGoal: 5,
      topTopics,
    };
  }, [readHistory, sourceVotesCount]);

  const activeEmailAlertsCount =
    preferences.emailAlertAuthorIds.length + preferences.emailAlertLocations.length;

  const handleCreateDossierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = onCreateDossier(newDossierName);
    if (created) {
      setSelectedDossierId(created.id);
      setNewDossierName('');
      setCreatingDossier(false);
    }
  };

  const handleShareDossier = async (dossier: BookmarkDossier) => {
    const ids = dossier.articleIds.filter((id) => savedIds.includes(id));
    const shareUrl = `${window.location.origin}${window.location.pathname}#dossier-${encodeURIComponent(
      dossier.name
    )}|${ids.join(',')}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Dossier Fonte Aperta · ${dossier.name}`,
          text: `Raccolta curata su Fonte Aperta: «${dossier.name}» (${ids.length} articoli)`,
          url: shareUrl,
        });
        setSharedDossierId(dossier.id);
        window.setTimeout(() => setSharedDossierId(null), 2400);
        return;
      } catch {
        // Fallback to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setSharedDossierId(dossier.id);
      window.setTimeout(() => setSharedDossierId(null), 2400);
    } catch {
      // Ignore clipboard restriction
    }
  };

  const handleConfirmReset = () => {
    onResetDemo();
    setSelectedDossierId('ALL');
    setConfirmReset(false);
    setResetDoneMessage(true);
    window.setTimeout(() => setResetDoneMessage(false), 3500);
  };

  const displayedList =
    profileSection === 'pubblicati' && currentUser ? authoredArticles : filteredSavedArticles;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-28 space-y-6">
      {/* Author Account Card */}
      {currentUser ? (
        <section className="rounded-3xl liquid-glass p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <UserAvatar
                name={currentUser.name}
                avatarUrl={currentUser.avatarUrl}
                avatarGradient={currentUser.avatarGradient}
                sizeClassName="w-16 h-16"
                textClassName="text-xl"
                roundedClassName="rounded-2xl shadow-sm"
              />
              <div className="space-y-0.5 min-w-0">
                <h1 className="text-2xl sm:text-[28px] font-bold tracking-[-0.02em] leading-tight text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 max-w-full">
                  <span className="truncate">{currentUser.name}</span>
                  {currentUser.verified && (
                    <BadgeCheck
                      className="w-5 h-5 text-[#84CC16] dark:text-[#A3E635] shrink-0"
                      strokeWidth={2.25}
                    />
                  )}
                </h1>
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A] truncate">
                  {currentUser.role} · {currentUser.handle}
                </p>
                <div className="flex items-center gap-3 pt-1 text-xs font-medium text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                  <span>
                    <strong className="text-[#111111] dark:text-[#F5F5F5]">
                      {authoredArticles.length}
                    </strong>{' '}
                    pubblicati
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#111111] dark:text-[#F5F5F5]">
                      {savedArticles.length}
                    </strong>{' '}
                    salvati
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    <strong className="text-[#111111] dark:text-[#F5F5F5]">
                      {dossiers.length}
                    </strong>{' '}
                    dossier
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenEditProfile}
                className="min-h-[42px] px-4 rounded-[14px] bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 hover:bg-black/10 dark:hover:bg-white/14 active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
                <span>Modifica profilo</span>
              </button>

              <button
                type="button"
                onClick={onRequestWrite}
                className="min-h-[42px] px-4 rounded-[14px] bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                <PenSquare className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Scrivi</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="min-h-[42px] px-3.5 rounded-[14px] bg-black/5 dark:bg-white/8 text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 hover:text-[#EF4444] active:scale-[0.98] transition-all duration-150 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={2.25} />
                <span>Esci</span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl liquid-glass p-6 sm:p-7 space-y-4">
          <div className="space-y-1.5">
            <h1 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-tight text-[#111111] dark:text-[#F5F5F5]">
              Profilo e Redazione
            </h1>
            <p className="text-sm sm:text-base text-[#666666] dark:text-[#9A9A9A] max-w-xl">
              Leggere su Fonte Aperta è sempre gratuito e aperto. Accedi per personalizzare foto profilo e bio, salvare dossier e pubblicare articoli.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onLoginWithGoogle}
              className="min-h-[46px] px-5 rounded-full bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/15 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>Continua con Google</span>
            </button>

            <button
              type="button"
              onClick={() => onRequestAuth('Accedi per pubblicare su Fonte Aperta')}
              className="min-h-[46px] px-5 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold inline-flex items-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <LogIn className="w-4 h-4" strokeWidth={2.25} />
              <span>Accedi con Email</span>
            </button>

            <button
              type="button"
              onClick={onLoginDemo}
              className="min-h-[46px] px-4 rounded-full bg-black/5 dark:bg-white/8 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all duration-150 cursor-pointer"
            >
              <UserCheck className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
              <span>Demo @g_ferretti</span>
            </button>
          </div>
        </section>
      )}

      {/* Apple-Fitness-Style Weekly Reading Summary Card */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[10px] bg-[#BEF264] text-[#111111] flex items-center justify-center shrink-0 shadow-sm">
              <Activity className="w-4 h-4" strokeWidth={2.3} />
            </span>
            <div>
              <h2 className="text-base font-bold text-[#111111] dark:text-[#F5F5F5] leading-tight">
                Riepilogo della Settimana
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Lettura consapevole e verifiche fonti degli ultimi 7 giorni
              </p>
            </div>
          </div>

          <span className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-[11px] font-semibold text-[#666666] dark:text-[#A1A1A6] whitespace-nowrap">
            Ultimi 7g
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Metric 1: Articles Read */}
          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8 p-3.5 flex items-center gap-3.5">
            <RingGauge
              progress={weeklyStats.articlesReadCount / weeklyStats.articlesGoal}
              value={weeklyStats.articlesReadCount}
              strokeClassName="stroke-[#84CC16] dark:stroke-[#BEF264]"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
                Articoli letti
              </p>
              <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean">
                {weeklyStats.articlesReadCount} / {weeklyStats.articlesGoal} questa settimana
              </p>
              <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                Senza pubblicità né interruzioni
              </p>
            </div>
          </div>

          {/* Metric 2: Primary Source Verifications */}
          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8 p-3.5 flex items-center gap-3.5">
            <RingGauge
              progress={weeklyStats.verificationsCount / weeklyStats.verificationsGoal}
              value={weeklyStats.verificationsCount}
              strokeClassName="stroke-[#111111] dark:stroke-[#F5F5F5]"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
                Fonti Verificate
              </p>
              <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean">
                {weeklyStats.verificationsCount}{' '}
                {weeklyStats.verificationsCount === 1 ? 'verifica' : 'verifiche'}
              </p>
              <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                Fonti primarie verificate
              </p>
            </div>
          </div>

          {/* Metric 3: Top Explored Topics */}
          <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/6 dark:border-white/8 p-3.5 flex flex-col justify-between gap-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Temi più esplorati
            </p>
            {weeklyStats.topTopics.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {weeklyStats.topTopics.map(([topic, count], idx) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => onSelectTagInFeed(topic)}
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer tabular-nums-clean ${
                      idx === 0
                        ? 'bg-[#BEF264] text-[#111111]'
                        : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <span>#{topic}</span>
                    <span className="opacity-65 text-[10px]">{count}</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Apri un articolo in Prima Pagina per popolare i tuoi temi della settimana.
              </p>
            )}
          </div>
        </div>

        {/* Native iOS-Style Reading Charts: Ritmo Settimanale (Lun–Dom) + Temi Approfonditi */}
        <WeeklyReadingCharts
          readHistory={readHistory}
          onSelectTopic={onSelectTagInFeed}
        />
      </section>

      {/* Reader Preferences & Active Email Alerts Summary Card */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-[9px] bg-[#BEF264]/35 dark:bg-[#BEF264]/15 flex items-center justify-center shrink-0">
                <SlidersHorizontal
                  className="w-4 h-4 text-[#111111] dark:text-[#BEF264]"
                  strokeWidth={2.25}
                />
              </span>
              <span>Le tue Preferenze · Città e Temi</span>
            </h2>
            {activeEmailAlertsCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#BEF264]/55 dark:bg-[#BEF264]/20 text-[11px] font-semibold text-[#111111] dark:text-[#BEF264] inline-flex items-center gap-1 tabular-nums-clean">
                <Bell className="w-3 h-3" strokeWidth={2.25} />
                <span>{activeEmailAlertsCount} alert email</span>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {preferences.homeLocation && (
              <span className="px-2.5 py-1 rounded-full bg-[#BEF264] text-[#111111] text-xs font-semibold inline-flex items-center gap-1">
                <MapPin className="w-3 h-3" strokeWidth={2.25} />
                <span>Città principale: #{preferences.homeLocation}</span>
              </span>
            )}
            {preferences.followedLocations
              .filter((loc) => loc !== preferences.homeLocation)
              .map((loc) => (
                <span
                  key={loc}
                  className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]"
                >
                  #{loc}
                </span>
              ))}
            {preferences.followedTopics.map((topic) => (
              <span
                key={topic}
                className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5]"
              >
                #{topic}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPreferences}
          className="self-start md:self-auto min-h-[42px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs sm:text-sm font-semibold hover:opacity-90 active:scale-[0.98] transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
        >
          Modifica preferenze
        </button>
      </section>

      {/* Segmented Switch: Salvati & Dossier vs I Miei Articoli (Sliding Liquid Glass Capsule) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Sezioni del profilo"
          className="relative inline-grid grid-cols-2 p-1 rounded-full liquid-glass-control self-start"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-full bg-[#111111] dark:bg-[#F5F5F5] shadow-[0_2px_10px_rgba(0,0,0,0.16)] transition-transform duration-300 ios-spring-capsule"
            style={{
              transform:
                profileSection === 'pubblicati'
                  ? 'translate3d(100%, 0, 0)'
                  : 'translate3d(0, 0, 0)',
            }}
          />

          <button
            type="button"
            role="tab"
            aria-selected={profileSection === 'salvati'}
            onClick={() => setProfileSection('salvati')}
            className={`relative z-10 min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.97] transition-colors duration-200 cursor-pointer tabular-nums-clean whitespace-nowrap ${
              profileSection === 'salvati'
                ? 'text-white dark:text-[#111111]'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            Salvati &amp; Dossier ({savedArticles.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={profileSection === 'pubblicati'}
            onClick={() => setProfileSection('pubblicati')}
            className={`relative z-10 min-h-[44px] px-4 rounded-full text-xs sm:text-sm font-semibold active:scale-[0.97] transition-colors duration-200 cursor-pointer tabular-nums-clean whitespace-nowrap ${
              profileSection === 'pubblicati'
                ? 'text-white dark:text-[#111111]'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            I miei articoli ({authoredArticles.length})
          </button>
        </div>
      </div>

      {/* Bookmark Collections ("Dossier Personali") Strip when viewing Salvati */}
      {profileSection === 'salvati' && (
        <div className="space-y-3">
          <div className="flex items-center flex-nowrap gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5">
            <button
              type="button"
              onClick={() => setSelectedDossierId('ALL')}
              className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums-clean ${
                selectedDossierId === 'ALL'
                  ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                  : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" strokeWidth={2.25} />
              <span>Tutti i salvati</span>
              <span className="opacity-65 text-[11px]">{savedArticles.length}</span>
            </button>

            {dossiers.map((dossier) => {
              const count = dossier.articleIds.filter((id) => savedIds.includes(id)).length;
              const isSelected = selectedDossierId === dossier.id;
              return (
                <button
                  key={dossier.id}
                  type="button"
                  onClick={() => setSelectedDossierId(dossier.id)}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums-clean ${
                    isSelected
                      ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                      : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5" strokeWidth={2.25} />
                  <span>{dossier.name}</span>
                  <span className="opacity-65 text-[11px]">{count}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setCreatingDossier((v) => !v)}
              className="min-h-[36px] px-3.5 rounded-full border border-dashed border-black/20 dark:border-white/25 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-black/5 dark:hover:bg-white/8 cursor-pointer"
            >
              <FolderPlus className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
              <span>Nuovo Dossier</span>
            </button>
          </div>

          {creatingDossier && (
            <form
              onSubmit={handleCreateDossierSubmit}
              className="rounded-2xl liquid-glass p-3 flex flex-wrap items-center gap-2"
            >
              <input
                type="text"
                value={newDossierName}
                onChange={(e) => setNewDossierName(e.target.value)}
                placeholder="Nome dossier (es. Inchieste trasporti, Da leggere nel weekend)..."
                aria-label="Nome nuovo dossier"
                className="flex-1 min-w-[200px] min-h-[40px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
              />
              <button
                type="submit"
                disabled={!newDossierName.trim()}
                className="min-h-[40px] px-4 rounded-full bg-[#BEF264] text-[#111111] text-xs font-semibold disabled:opacity-40 cursor-pointer"
              >
                Crea Dossier
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreatingDossier(false);
                  setNewDossierName('');
                }}
                aria-label="Annulla creazione dossier"
                className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}

          {activeDossier && (
            <div className="rounded-2xl liquid-glass px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-[10px] bg-[#BEF264]/45 dark:bg-[#BEF264]/18 text-[#111111] dark:text-[#BEF264] flex items-center justify-center shrink-0">
                  <Folder className="w-4 h-4" strokeWidth={2.25} />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] truncate">
                    {activeDossier.name}
                  </p>
                  <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                    {filteredSavedArticles.length}{' '}
                    {filteredSavedArticles.length === 1 ? 'articolo nel dossier' : 'articoli nel dossier'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleShareDossier(activeDossier)}
                  className={`min-h-[36px] px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                    sharedDossierId === activeDossier.id
                      ? 'bg-[#BEF264] text-[#111111]'
                      : 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] hover:opacity-90'
                  }`}
                >
                  {sharedDossierId === activeDossier.id ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={2.35} />
                      <span>Link dossier copiato</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" strokeWidth={2.25} />
                      <span>Condividi Dossier</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onDeleteDossier(activeDossier.id);
                    setSelectedDossierId('ALL');
                  }}
                  aria-label={`Elimina dossier ${activeDossier.name}`}
                  title="Elimina dossier"
                  className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" strokeWidth={2.25} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Article Cards Grid for Selected Profile Section */}
      {displayedList.length === 0 ? (
        <div className="rounded-3xl liquid-glass p-10 text-center space-y-3">
          <h2 className="text-lg font-bold text-[#111111] dark:text-[#F5F5F5]">
            {profileSection === 'pubblicati'
              ? currentUser
                ? 'Non hai ancora pubblicato articoli'
                : 'Accedi per gestire i tuoi articoli'
              : activeDossier
              ? `Il dossier «${activeDossier.name}» è vuoto`
              : 'Nessun articolo salvato'}
          </h2>
          <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-sm mx-auto">
            {profileSection === 'pubblicati'
              ? currentUser
                ? 'Scrivi un articolo con sezioni, foto e fonti primarie: apparirà subito in Prima Pagina.'
                : 'Accedi con Google, crea un account o usa l’Account Demo per iniziare a scrivere.'
              : activeDossier
              ? 'Torna a «Tutti i salvati» e tocca il chip di questo dossier su qualsiasi articolo per aggiungerlo qui.'
              : 'Tocca il segnalibro su qualsiasi articolo per conservarlo qui e organizzarlo nei tuoi dossier.'}
          </p>
          <div className="pt-2">
            {profileSection === 'pubblicati' ? (
              <button
                type="button"
                onClick={onRequestWrite}
                className="min-h-[44px] px-5 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold active:scale-[0.98] cursor-pointer"
              >
                Scrivi il primo articolo
              </button>
            ) : activeDossier ? (
              <button
                type="button"
                onClick={() => setSelectedDossierId('ALL')}
                className="min-h-[44px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-semibold active:scale-[0.98] cursor-pointer"
              >
                Mostra tutti i salvati
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoHome}
                className="min-h-[44px] px-5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-sm font-semibold active:scale-[0.98] cursor-pointer"
              >
                Torna a Prima Pagina
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedList.map((article) => (
            <article
              key={article.id}
              className="rounded-2xl liquid-glass p-4 flex flex-col justify-between gap-3.5 transition-transform duration-150"
            >
              <div className="flex items-start gap-4">
                <button
                  type="button"
                  onClick={() => onOpenArticle(article.id)}
                  className="w-22 h-22 rounded-xl overflow-hidden shrink-0 cursor-pointer block"
                >
                  <SwissImage
                    src={article.coverImage}
                    alt={article.title}
                    aspectClassName="aspect-square"
                    className="rounded-xl"
                  />
                </button>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenArticle(article.id)}
                      className="text-left group cursor-pointer"
                    >
                      <h3 className="text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5] group-hover:underline decoration-[#84CC16] dark:decoration-[#A3E635] decoration-2 underline-offset-2 transition-colors leading-snug line-clamp-2">
                        {article.title}
                      </h3>
                    </button>

                    {profileSection === 'salvati' && (
                      <button
                        type="button"
                        onClick={() => onToggleSaved(article.id)}
                        aria-label={`Rimuovi ${article.title} dai salvati`}
                        className="w-[34px] h-[34px] rounded-[10px] bg-[#BEF264] text-[#111111] flex items-center justify-center hover:opacity-85 active:scale-[0.95] transition-all cursor-pointer shrink-0 shadow-sm"
                      >
                        <Bookmark className="w-4 h-4" strokeWidth={2.25} fill="currentColor" />
                      </button>
                    )}
                  </div>

                  {profileSection === 'pubblicati' &&
                    currentUser &&
                    article.coAuthor?.id === currentUser.id && (
                      <span className="inline-flex px-2 py-0.5 rounded-md bg-[#BEF264]/45 dark:bg-[#BEF264]/18 text-[10px] font-semibold text-[#111111] dark:text-[#BEF264]">
                        Co-autore con {article.authorName}
                      </span>
                    )}

                  <p className="text-xs text-[#666666] dark:text-[#9A9A9A] line-clamp-2">
                    {article.summary}
                  </p>
                </div>
              </div>

              {/* Quick-Assign Dossier Chips inside Salvati */}
              {profileSection === 'salvati' && dossiers.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {dossiers.map((dossier) => {
                    const inDossier = dossier.articleIds.includes(article.id);
                    return (
                      <button
                        key={dossier.id}
                        type="button"
                        onClick={() => onToggleArticleInDossier(dossier.id, article.id)}
                        aria-pressed={inDossier}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                          inDossier
                            ? 'bg-[#BEF264] text-[#111111]'
                            : 'bg-black/[0.04] dark:bg-white/[0.06] text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                        }`}
                      >
                        {inDossier ? (
                          <Check className="w-3 h-3" strokeWidth={2.5} />
                        ) : (
                          <Folder className="w-3 h-3 opacity-70" strokeWidth={2.1} />
                        )}
                        <span>{dossier.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="pt-3 border-t border-black/8 dark:border-white/10 flex items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {article.localTags.map((loc) => (
                    <button
                      key={`loc-${loc}`}
                      type="button"
                      onClick={() => onSelectTagInFeed(loc)}
                      className="px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111] cursor-pointer"
                    >
                      #{loc}
                    </button>
                  ))}
                  {article.tags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => onSelectTagInFeed(tag)}
                      className="px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/8 text-xs font-medium text-[#666666] dark:text-[#A1A1A6] hover:bg-[#BEF264] hover:text-[#111111] cursor-pointer"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onOpenArticle(article.id)}
                  className="text-xs font-semibold text-[#111111] dark:text-[#BEF264] inline-flex items-center gap-1 hover:underline decoration-[#84CC16] cursor-pointer shrink-0"
                >
                  <span>Leggi</span>
                  <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2.25} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Dedicated "Installa App sul Telefono" Section */}
      <PWAInstallCard sectionLabel="Installa App sul Telefono" />

      {/* Profile Footer: Edizione locale & Ripristina Edizione Demo */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="space-y-1">
            <h2 className="text-base font-bold text-[#111111] dark:text-[#F5F5F5]">
              Edizione locale sul dispositivo
            </h2>
            <p className="text-sm text-[#666666] dark:text-[#9A9A9A] max-w-xl">
              Articoli, profilo, dossier personali, statistiche di lettura e preferenze sono salvati sul tuo dispositivo. Puoi ripristinare in qualsiasi momento l’edizione dimostrativa iniziale.
            </p>
            {resetDoneMessage && (
              <p role="status" className="pt-1 text-xs font-semibold text-[#3F6212] dark:text-[#A3E635]">
                Edizione Demo ripristinata correttamente.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] px-4 rounded-[14px] bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={2.25} />
                <span>Ripristina Edizione Demo</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-full bg-white/95 dark:bg-[#1E1E1E] border border-[#EF4444]/35 p-1.5 pl-4">
                <span className="text-xs font-semibold text-[#EF4444]">
                  Confermi?
                </span>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[34px] px-3.5 rounded-full bg-[#EF4444] text-white text-xs font-semibold cursor-pointer"
                >
                  Ripristina
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] cursor-pointer"
                >
                  Annulla
                </button>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
