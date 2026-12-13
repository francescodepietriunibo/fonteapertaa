import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Bookmark, Check, Loader2, RefreshCw, Search } from 'lucide-react';
import { useArchiveStore } from './hooks/useArchiveStore';
import { useAuthStore } from './hooks/useAuthStore';
import {
  markLocalOnboardingCompleted,
  usePreferencesStore,
} from './hooks/usePreferencesStore';
import { useTheme } from './hooks/useTheme';
import {
  notifyModerationUpdated,
  usePendingArticlesCount,
} from './hooks/usePendingArticlesCount';
import { Article, ArticleStatus, FeedSort, NavTab, NewArticleDraft } from './types';
import { MastheadLogo } from './components/MastheadLogo';
import { BrandIcon } from './components/BrandMark';
import { IconButton } from './components/Button';
import {
  DockHomeIcon,
  DockProfileIcon,
  DockWriteIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
} from './components/AppIcons';
import { AuthGateView } from './components/AuthGateView';
import { FeedView } from './components/FeedView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { ArticleEditorView } from './components/ArticleEditorView';
import { SavedArticlesView } from './components/SavedArticlesView';
import { SearchSavedView } from './components/SearchSavedView';
import { SpotlightSearchOverlay } from './components/SpotlightSearchOverlay';
import { AuthorProfileModal } from './components/AuthorProfileModal';
import { PreferencesModal } from './components/PreferencesModal';
import { OnboardingInterestsModal } from './components/OnboardingInterestsModal';
import { EditProfileModal } from './components/EditProfileModal';
import { DeleteArticleModal } from './components/DeleteArticleModal';
import { DeleteAccountModal } from './components/DeleteAccountModal';
import { LegalModal, LegalTab } from './components/LegalModal';
import { UserAvatar } from './components/UserAvatar';
import { isModeratorRole } from './components/RoleBadge';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { triggerMarketQuotesRefresh } from './services/marketDataService';

const PULL_REFRESH_THRESHOLD = 75;
const PULL_REFRESH_MAX = 112;

export default function App() {
  const {
    currentUser,
    users,
    authReady,
    authError,
    justRegistered,
    clearAuthError,
    clearJustRegistered,
    login,
    register,
    uploadCurrentUserAvatar,
    updateCurrentUserProfile,
    syncCurrentUserLocations,
    refreshCurrentUserProfile,
    logout,
    deleteOwnAccount,
  } = useAuthStore();

  const {
    articles,
    articlesLoading,
    myArticles,
    myArticlesLoading,
    moderationQueue,
    upvotedIds,
    savedIds,
    sourceVotes,
    pollVotes,
    recordArticleRead,
    toggleUseful,
    toggleSaved,
    voteSourceVerification,
    voteCivicPoll,
    addLiveUpdate,
    publishArticle,
    updateArticle,
    deleteArticle,
    refreshAllData,
    refreshModerationQueue,
    reportArticle,
    moderateArticle,
  } = useArchiveStore({ currentUser });

  const {
    preferences,
    setHomeLocation,
    toggleLocation,
    addLocations,
    saveLocationsToSupabase,
    applyOnboardingPreferences,
    toggleTopic,
    toggleFollowAuthor,
    toggleAuthorEmailAlert,
    toggleLocationEmailAlert,
  } = usePreferencesStore(currentUser, syncCurrentUserLocations);

  const { isDark, toggleTheme } = useTheme();

  const pendingModerationCount = usePendingArticlesCount(currentUser);

  const [activeTab, setActiveTab] = useState<NavTab>('prima-pagina');
  const [feedSort, setFeedSort] = useState<FeedSort>('recenti');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [openedModerationArticle, setOpenedModerationArticle] = useState<Article | null>(null);
  const [activeTag, setActiveTag] = useState<string>('TUTTI');

  const [searchOpen, setSearchOpen] = useState(false);

  const [selectedAuthorId, setSelectedAuthorId] = useState<string | null>(null);
  const [prefsModalOpen, setPrefsModalOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [onboardingFirstTime, setOnboardingFirstTime] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [editReturnTarget, setEditReturnTarget] = useState<{
    tab: NavTab;
    articleId: string | null;
  }>({ tab: 'prima-pagina', articleId: null });
  const [articleToDelete, setArticleToDelete] = useState<Article | null>(null);
  const [deleteAccountModalOpen, setDeleteAccountModalOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [legalInitialTab, setLegalInitialTab] = useState<LegalTab>('privacy');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [readingProgress, setReadingProgress] = useState(0);
  const [dockHidden, setDockHidden] = useState(false);
  const lastScrollYRef = useRef(0);
  const mainRef = useRef<HTMLElement | null>(null);

  // Pull-to-refresh state (mobile touch pull down at scrollY === 0 + desktop quick refresh)
  const [pullDistance, setPullDistance] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const pullDistanceRef = useRef(0);
  const isRefreshingRef = useRef(false);
  const pullStartYRef = useRef(0);
  const pullStartXRef = useRef(0);
  const pullArmedRef = useRef(false);
  const pullDirectionLockedRef = useRef<'vertical' | null>(null);

  const handleGlobalRefresh = useCallback(async () => {
    if (isRefreshingRef.current || !currentUser) return;
    isRefreshingRef.current = true;
    setIsRefreshing(true);
    pullDistanceRef.current = 0;
    setPullDistance(0);

    try {
      notifyModerationUpdated();
      await Promise.allSettled([
        refreshAllData(),
        refreshCurrentUserProfile(),
        triggerMarketQuotesRefresh(),
        new Promise<void>((resolve) => {
          window.setTimeout(resolve, 420);
        }),
      ]);
    } finally {
      isRefreshingRef.current = false;
      setIsRefreshing(false);
    }
  }, [currentUser, refreshAllData, refreshCurrentUserProfile]);

  // Show the 3-step onboarding tutorial automatically right after registration (onboarding_completed === false)
  const needsMandatoryOnboarding = useMemo(() => {
    if (!currentUser) return false;
    if (currentUser.onboardingCompleted === true) return false;
    if (currentUser.onboardingCompleted === false) return true;
    return justRegistered;
  }, [currentUser, justRegistered]);

  useEffect(() => {
    if (!currentUser) {
      setOnboardingOpen(false);
    }
  }, [currentUser]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  // Reload Moderation Queue every time an Editor/Admin opens or returns to the Profile tab
  useEffect(() => {
    if (
      activeTab === 'profilo' &&
      !selectedArticleId &&
      currentUser &&
      isModeratorRole(currentUser.accountRole)
    ) {
      void refreshModerationQueue();
    }
  }, [activeTab, selectedArticleId, currentUser, refreshModerationQueue]);

  // Global Cmd/Ctrl+K shortcut for Spotlight Search (active only when authenticated)
  useEffect(() => {
    if (!currentUser) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentUser]);

  // Support deep links like #articolo-<id> once authenticated
  useEffect(() => {
    if (!currentUser) return;
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#articolo-')) {
        const id = hash.replace('#articolo-', '');
        if (articles.some((a) => a.id === id)) {
          setSelectedArticleId(id);
        }
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [articles, currentUser]);

  const selectedArticle = useMemo(
    () =>
      articles.find((a) => a.id === selectedArticleId) ??
      myArticles.find((a) => a.id === selectedArticleId) ??
      (openedModerationArticle && openedModerationArticle.id === selectedArticleId
        ? openedModerationArticle
        : null) ??
      moderationQueue.find((item) => item.article.id === selectedArticleId)?.article ??
      null,
    [articles, myArticles, openedModerationArticle, moderationQueue, selectedArticleId]
  );

  // Reading Progress Bar + Adaptive Auto-Hide Bottom Dock (scroll down hides, scroll up shows)
  useEffect(() => {
    if (!currentUser) return;

    const getScrollMetrics = () => {
      const mainEl = mainRef.current;
      const mainScrollable = mainEl ? mainEl.scrollHeight - mainEl.clientHeight : 0;
      const useMainContainer = Boolean(mainEl && mainScrollable > 2 && mainEl.scrollTop > 0);
      const windowScrollTop = Math.max(
        window.scrollY || 0,
        document.documentElement.scrollTop || 0,
        document.body.scrollTop || 0
      );
      const scrollTop = useMainContainer ? mainEl!.scrollTop : windowScrollTop;
      const scrollable = useMainContainer
        ? mainScrollable
        : Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) -
          window.innerHeight;
      return { scrollTop, scrollable };
    };

    const initial = getScrollMetrics();
    lastScrollYRef.current = initial.scrollTop;
    setDockHidden(false);

    if (!selectedArticle) {
      setReadingProgress(0);
    }

    const SCROLL_THRESHOLD = 9;

    const handleScroll = () => {
      const { scrollTop, scrollable } = getScrollMetrics();

      if (selectedArticle) {
        const pct =
          scrollable > 0 ? Math.min(100, Math.max(0, (scrollTop / scrollable) * 100)) : 0;
        setReadingProgress(pct);
      }

      if (scrollTop <= 60) {
        setDockHidden(false);
        lastScrollYRef.current = scrollTop;
        return;
      }

      const delta = scrollTop - lastScrollYRef.current;
      if (Math.abs(delta) < SCROLL_THRESHOLD) {
        return;
      }

      if (delta > 0 && scrollTop > 60) {
        setDockHidden(true);
      } else if (delta < 0) {
        setDockHidden(false);
      }
      lastScrollYRef.current = scrollTop;
    };

    const mainEl = mainRef.current;
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    window.addEventListener('touchmove', handleScroll, { passive: true });
    mainEl?.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      window.removeEventListener('touchmove', handleScroll);
      mainEl?.removeEventListener('scroll', handleScroll);
    };
  }, [selectedArticle, activeTab, currentUser]);

  // Session restoration splash (prevents flashing login screen during OAuth redirect)
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-6 text-[#111111] dark:text-[#F5F5F5]">
        <BrandIcon size={52} roundedClassName="rounded-[14px] shadow-md" />
        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#666666] dark:text-[#9A9A9A]">
          <Loader2 className="w-4 h-4 animate-spin text-[#4D7C0F] dark:text-[#c4f82a]" />
          <span>Verifica accesso in corso...</span>
        </div>
      </div>
    );
  }

  // Mandatory Auth Gate: dark-mode Landing Page + Email/Password login
  if (!currentUser) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthGateView
          isDark={isDark}
          onToggleTheme={toggleTheme}
          externalError={authError}
          onClearExternalError={clearAuthError}
          onLogin={login}
          onRegister={register}
        />
      </MotionConfig>
    );
  }

  // Automatic 3-step interactive onboarding right after registration (onboarding_completed === false)
  if (needsMandatoryOnboarding) {
    return (
      <MotionConfig reducedMotion="user">
        <OnboardingInterestsModal
          open
          mandatory
          isFirstTime
          initialPreferences={preferences}
          onSave={async (input) => {
            const ok = await applyOnboardingPreferences(input);
            if (!ok && !input.skipped) return false;
            clearJustRegistered();
            setActiveTab('prima-pagina');
            setSelectedArticleId(null);
            setActiveTag('TUTTI');
            setFeedSort('per-te');
            window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
            setToastMessage(
              input.skipped
                ? 'Benvenuto su Fonte Aperta. Feed Per Te pronto.'
                : 'Feed Per Te personalizzato con le tue scelte.'
            );
            return true;
          }}
          onClose={() => {
            if (currentUser?.id) {
              markLocalOnboardingCompleted(currentUser.id);
            }
            clearJustRegistered();
          }}
        />
      </MotionConfig>
    );
  }

  const navigateToTab = (tab: NavTab) => {
    setSelectedArticleId(null);
    setOpenedModerationArticle(null);
    setEditingArticle(null);
    setDockHidden(false);
    setActiveTab(tab);
    if (tab === 'profilo' && isModeratorRole(currentUser.accountRole)) {
      void refreshModerationQueue();
    }
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openArticle = (articleId: string, fallbackArticle?: Article) => {
    const found =
      articles.find((a) => a.id === articleId) ??
      myArticles.find((a) => a.id === articleId) ??
      fallbackArticle ??
      moderationQueue.find((item) => item.article.id === articleId)?.article;
    if (fallbackArticle) {
      setOpenedModerationArticle(fallbackArticle);
    } else {
      setOpenedModerationArticle(null);
    }
    if (found) {
      recordArticleRead(found);
    }
    setSelectedArticleId(articleId);
    setEditingArticle(null);
    setReadingProgress(0);
    setDockHidden(false);
    window.history.replaceState(null, '', `#articolo-${articleId}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectTagAndHome = (tag: string) => {
    setActiveTag(tag);
    setSelectedArticleId(null);
    setEditingArticle(null);
    setActiveTab('prima-pagina');
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePublish = async (draft: NewArticleDraft) => {
    const created = await publishArticle(draft, currentUser);
    setEditingArticle(null);
    void refreshCurrentUserProfile();
    if (created.status === 'pending') {
      notifyModerationUpdated();
      setSelectedArticleId(null);
      setActiveTab('profilo');
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      setToastMessage(
        'Articolo inviato in revisione: sarà visibile in Prima Pagina dopo l’approvazione di un Editor.'
      );
      return;
    }
    setActiveTag('TUTTI');
    setActiveTab('prima-pagina');
    openArticle(created.id);
    setToastMessage('Articolo pubblicato in Prima Pagina.');
  };

  const handleStartEditArticle = (article: Article) => {
    if (!currentUser || currentUser.id !== article.authorId) return;
    setEditReturnTarget({
      tab: activeTab,
      articleId: selectedArticleId,
    });
    setEditingArticle(article);
    setSelectedArticleId(null);
    setActiveTab('scrivi');
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSaveEditArticle = async (article: Article, draft: NewArticleDraft) => {
    const updated = await updateArticle(article, draft, currentUser);
    setEditingArticle(null);
    if (editReturnTarget.articleId) {
      setActiveTab(editReturnTarget.tab);
      openArticle(updated.id);
    } else {
      setActiveTab(editReturnTarget.tab === 'profilo' ? 'profilo' : 'prima-pagina');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
    setToastMessage('Articolo aggiornato con successo');
  };

  const handleCancelEditor = () => {
    if (editingArticle) {
      const target = editReturnTarget;
      setEditingArticle(null);
      if (target.articleId) {
        setActiveTab(target.tab);
        setSelectedArticleId(target.articleId);
      } else {
        setActiveTab(target.tab === 'profilo' ? 'profilo' : 'prima-pagina');
      }
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      return;
    }
    navigateToTab('prima-pagina');
  };

  const handleLogout = async () => {
    setSelectedArticleId(null);
    setEditingArticle(null);
    setActiveTag('TUTTI');
    setActiveTab('prima-pagina');
    setSearchOpen(false);
    setPrefsModalOpen(false);
    setEditProfileOpen(false);
    setDeleteAccountModalOpen(false);
    setLegalModalOpen(false);
    setSelectedAuthorId(null);
    await logout();
  };

  const handleConfirmDeleteAccount = async (): Promise<void> => {
    const result = await deleteOwnAccount();
    if (!result.ok) {
      throw new Error(result.error);
    }
    setDeleteAccountModalOpen(false);
    setLegalModalOpen(false);
    setSelectedArticleId(null);
    setEditingArticle(null);
    setActiveTag('TUTTI');
    setActiveTab('prima-pagina');
    setSearchOpen(false);
    setPrefsModalOpen(false);
    setOnboardingOpen(false);
    setEditProfileOpen(false);
    setArticleToDelete(null);
    setSelectedAuthorId(null);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleUploadAvatar = async (file: File) => {
    const result = await uploadCurrentUserAvatar(file);
    if (result.ok) {
      setToastMessage('Foto profilo aggiornata');
    }
    return result;
  };

  const handleSaveProfile = async (
    patch: Parameters<typeof updateCurrentUserProfile>[0]
  ) => {
    const result = await updateCurrentUserProfile(patch);
    if (result.ok) {
      setToastMessage('Profilo aggiornato');
    }
    return result;
  };

  const handleSavePreferencesAndClose = async (): Promise<boolean> => {
    const ok = await saveLocationsToSupabase();
    if (activeTag !== 'TUTTI') {
      const needle = activeTag.toLowerCase();
      const stillInPrefs =
        preferences.homeLocation?.toLowerCase() === needle ||
        preferences.followedLocations.some((l) => l.toLowerCase() === needle) ||
        preferences.followedTopics.some((t) => t.toLowerCase() === needle);
      if (!stillInPrefs) {
        setActiveTag('TUTTI');
      }
    }
    setFeedSort('per-te');
    setPrefsModalOpen(false);
    return ok;
  };

  const handleSaveOnboardingPreferences = async (input: {
    followedTopics: string[];
    homeLocation: string | null;
    followedLocations: string[];
    skipped?: boolean;
  }): Promise<boolean> => {
    const ok = await applyOnboardingPreferences(input);
    if (!ok && !input.skipped) return false;
    clearJustRegistered();
    setOnboardingOpen(false);
    setActiveTab('prima-pagina');
    setSelectedArticleId(null);
    setActiveTag('TUTTI');
    setFeedSort('per-te');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    setToastMessage(
      input.skipped ? 'Feed Per Te pronto.' : 'Feed Per Te aggiornato con le tue scelte.'
    );
    return true;
  };

  const handleCloseOnboarding = () => {
    if (currentUser?.id) {
      markLocalOnboardingCompleted(currentUser.id);
    }
    clearJustRegistered();
    setOnboardingOpen(false);
  };

  const handleConfirmDeleteArticle = async (article: Article): Promise<void> => {
    await deleteArticle(article, currentUser);
    notifyModerationUpdated();
    setArticleToDelete(null);
    if (selectedArticleId === article.id) {
      setSelectedArticleId(null);
      setOpenedModerationArticle(null);
      if (window.location.hash.startsWith('#articolo-')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
    setToastMessage('Articolo eliminato definitivamente.');
  };

  const handleReportArticle = async (
    articleId: string,
    reason: string,
    details?: string
  ): Promise<void> => {
    await reportArticle(articleId, reason, details);
    notifyModerationUpdated();
    setToastMessage('Segnalazione inviata alla redazione.');
  };

  const handleModerateArticle = async (
    articleId: string,
    decision: 'approve' | 'reject'
  ) => {
    const nextStatus = await moderateArticle(articleId, decision);
    notifyModerationUpdated();
    void refreshCurrentUserProfile();
    if (decision === 'reject' && selectedArticleId === articleId) {
      setSelectedArticleId(null);
      setOpenedModerationArticle(null);
      if (window.location.hash.startsWith('#articolo-')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
    setToastMessage(
      decision === 'approve'
        ? 'Articolo pubblicato in Prima Pagina'
        : 'Articolo rifiutato e oscurato.'
    );
    return nextStatus;
  };

  const handleArticleModerated = async (
    articleId: string,
    nextStatus: ArticleStatus
  ) => {
    await Promise.allSettled([refreshAllData(), refreshCurrentUserProfile()]);
    if (nextStatus === 'rejected' && selectedArticleId === articleId) {
      setSelectedArticleId(null);
      setOpenedModerationArticle(null);
      if (window.location.hash.startsWith('#articolo-')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
    setToastMessage(
      nextStatus === 'published'
        ? 'Articolo pubblicato in Prima Pagina'
        : 'Articolo rifiutato e oscurato.'
    );
  };

  const publishedFeedArticles = articles.filter((a) => a.status === 'published');

  const handleOpenModerationQueue = () => {
    navigateToTab('profilo');
    window.setTimeout(() => {
      const target = document.getElementById('moderation-queue-heading');
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
  };

  const isHomeActive = activeTab === 'prima-pagina' && !selectedArticle;
  const isWriteActive = activeTab === 'scrivi' && !selectedArticle;
  const isSavedActive = activeTab === 'salvati' && !selectedArticle;
  const isProfileActive = activeTab === 'profilo' && !selectedArticle;
  const activeDockIndex = isHomeActive
    ? 0
    : isWriteActive
    ? 1
    : isSavedActive
    ? 2
    : isProfileActive
    ? 3
    : -1;

  const anySheetOpen =
    searchOpen ||
    prefsModalOpen ||
    onboardingOpen ||
    editProfileOpen ||
    deleteAccountModalOpen ||
    legalModalOpen ||
    Boolean(articleToDelete) ||
    Boolean(selectedAuthorId);

  const openLegalModal = (tab: LegalTab = 'privacy') => {
    setLegalInitialTab(tab);
    setLegalModalOpen(true);
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (anySheetOpen || isRefreshingRef.current) return;
    if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return;
    if (e.touches.length !== 1) return;

    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest('input, textarea, select, [contenteditable="true"], [data-no-ptr="true"]')
    ) {
      return;
    }

    const touch = e.touches[0];
    pullStartYRef.current = touch.clientY;
    pullStartXRef.current = touch.clientX;
    pullArmedRef.current = true;
    pullDirectionLockedRef.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!pullArmedRef.current || isRefreshingRef.current || anySheetOpen) return;
    if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) {
      pullArmedRef.current = false;
      pullDirectionLockedRef.current = null;
      if (pullDistanceRef.current !== 0) {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
      return;
    }

    const touch = e.touches[0];
    if (!touch) return;
    const dy = touch.clientY - pullStartYRef.current;
    const dx = touch.clientX - pullStartXRef.current;

    if (!pullDirectionLockedRef.current) {
      if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
      if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) {
        pullArmedRef.current = false;
        return;
      }
      pullDirectionLockedRef.current = 'vertical';
    }

    if (dy <= 0) {
      if (pullDistanceRef.current !== 0) {
        pullDistanceRef.current = 0;
        setPullDistance(0);
      }
      return;
    }

    const damped = Math.min(PULL_REFRESH_MAX, Math.round(dy * 0.55));
    pullDistanceRef.current = damped;
    setPullDistance(damped);
  };

  const handleTouchEnd = () => {
    if (!pullArmedRef.current) return;
    const finalPull = pullDistanceRef.current;
    pullArmedRef.current = false;
    pullDirectionLockedRef.current = null;

    if (finalPull >= PULL_REFRESH_THRESHOLD && !isRefreshingRef.current) {
      void handleGlobalRefresh();
      return;
    }

    pullDistanceRef.current = 0;
    setPullDistance(0);
  };

  const pullProgress = Math.min(1, pullDistance / PULL_REFRESH_THRESHOLD);
  const showPullIndicator = isRefreshing || pullDistance > 8;
  const pullRotationDeg = Math.round(pullProgress * 270);
  const pullReadyToTrigger = pullDistance >= PULL_REFRESH_THRESHOLD;

  return (
    <MotionConfig reducedMotion="user">
    <div
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className="min-h-[100dvh] flex flex-col text-[#111111] dark:text-[#F5F5F5]"
    >
      <OfflineIndicator />

      {/* Translucent Pull-to-Refresh Circular Indicator */}
      <AnimatePresence>
        {showPullIndicator && (
          <motion.div
            key="pull-to-refresh-indicator"
            role="status"
            aria-live="polite"
            aria-label={isRefreshing ? 'Aggiornamento in corso' : 'Trascina per aggiornare'}
            initial={{ opacity: 0, scale: 0.72, y: -12 }}
            animate={{
              opacity: isRefreshing ? 1 : Math.min(1, 0.3 + pullProgress * 0.7),
              scale: isRefreshing ? 1 : pullReadyToTrigger ? 1.05 : 0.78 + pullProgress * 0.22,
              y: isRefreshing ? 10 : Math.min(28, pullDistance * 0.28),
            }}
            exit={{ opacity: 0, scale: 0.72, y: -10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="fixed top-[calc(66px+env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-40 pointer-events-none"
          >
            <div
              className={`w-11 h-11 rounded-full bg-white/85 dark:bg-[#09090b]/85 backdrop-blur-xl border border-[#c4f82a] shadow-[0_8px_24px_rgba(0,0,0,0.28)] flex items-center justify-center transition-shadow duration-150 ${
                pullReadyToTrigger || isRefreshing
                  ? 'ring-2 ring-[#c4f82a]/35'
                  : ''
              }`}
            >
              <RefreshCw
                className={`w-4 h-4 text-[#4D7C0F] dark:text-[#c4f82a] ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
                strokeWidth={2.3}
                style={
                  isRefreshing
                    ? undefined
                    : { transform: `rotate(${pullRotationDeg}deg)` }
                }
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fixed Specular Liquid Glass Top Navigation Bar with Anchored Reading Progress Bar */}
      <header className="fixed top-0 left-0 right-0 z-30 pt-[env(safe-area-inset-top)] bg-[#F6F6F4]/90 dark:bg-[#09090b]/90 backdrop-blur-xl border-b border-black/[0.08] dark:border-white/[0.08] transition-colors duration-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-[60px] flex items-center justify-between gap-3">
          {/* Left: Citron-Lime Quote-Marks Squircle + Fonte Aperta Wordmark */}
          <MastheadLogo onClick={() => navigateToTab('prima-pagina')} />

          {/* Right: Uniform Circular Liquid Glass IconButtons (40x40px) */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden md:flex">
              <IconButton
                variant="secondary"
                size="md"
                disabled={isRefreshing}
                onClick={() => void handleGlobalRefresh()}
                aria-label="Aggiorna notizie e mercati"
                title="Aggiorna notizie, like e mercati"
              >
                <RefreshCw
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isRefreshing ? 'animate-spin text-[#4D7C0F] dark:text-[#c4f82a]' : ''
                  }`}
                  strokeWidth={1.9}
                />
              </IconButton>
            </div>

            <IconButton
              variant="secondary"
              size="md"
              onClick={() => setSearchOpen(true)}
              aria-label="Cerca su Fonte Aperta"
              title="Cerca notizie, città o autori (⌘K)"
            >
              <Search className="w-[18px] h-[18px] shrink-0" strokeWidth={1.9} />
            </IconButton>

            <IconButton
              variant="secondary"
              size="md"
              onClick={toggleTheme}
              aria-label={isDark ? 'Passa alla modalità chiara' : 'Passa alla modalità scura'}
              aria-pressed={isDark}
              title={isDark ? 'Modalità chiara' : 'Modalità scura'}
              className="dark:text-[#c4f82a]"
            >
              {isDark ? (
                <ThemeSunIcon className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <ThemeMoonIcon className="w-[18px] h-[18px] shrink-0" />
              )}
            </IconButton>
          </div>
        </div>

        {/* Razor-Thin Citron-Lime Reading Progress Bar anchored to the bottom edge of the header */}
        {selectedArticle && (
          <div
            role="progressbar"
            aria-label="Avanzamento lettura articolo"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(readingProgress)}
            className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden pointer-events-none"
          >
            <div
              className="h-full bg-[#c4f82a] transition-[width] duration-75 ease-out"
              style={{ width: `${readingProgress}%` }}
            />
          </div>
        )}
      </header>

      {/* Subtle Apple HIG Background Scale-Back Shell when a Modal Sheet is Open */}
      <div
        className={`flex-1 flex flex-col origin-top transition-all duration-300 ios-spring-nav ${
          anySheetOpen ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'
        }`}
      >
        {/* Main Content */}
        <main
          ref={mainRef}
          className={`flex-1 ${
            selectedArticle
              ? 'pt-[env(safe-area-inset-top)] pb-28'
              : 'pt-[calc(60px+env(safe-area-inset-top))] pb-28'
          }`}
        >
          {selectedArticle ? (
            <ArticleReaderView
              article={selectedArticle}
              currentUser={currentUser}
              isUpvoted={upvotedIds.includes(selectedArticle.id)}
              isSaved={savedIds.includes(selectedArticle.id)}
              isAuthorFollowed={preferences.followedAuthorIds.includes(selectedArticle.authorId)}
              sourceVote={sourceVotes[selectedArticle.id]}
              pollVoteOptionId={pollVotes[selectedArticle.id]}
              onBack={() => {
                setSelectedArticleId(null);
                setOpenedModerationArticle(null);
                setReadingProgress(0);
                setDockHidden(false);
                window.history.replaceState(null, '', window.location.pathname);
              }}
              onSelectTag={handleSelectTagAndHome}
              onOpenAuthor={setSelectedAuthorId}
              onToggleFollowAuthor={toggleFollowAuthor}
              onToggleUseful={toggleUseful}
              onToggleSaved={toggleSaved}
              onVoteSource={voteSourceVerification}
              onVotePoll={voteCivicPoll}
              onAddLiveUpdate={addLiveUpdate}
              onRequestEdit={handleStartEditArticle}
              onRequestDelete={setArticleToDelete}
              onReportArticle={handleReportArticle}
              onModerateArticle={handleModerateArticle}
            />
          ) : activeTab === 'prima-pagina' ? (
            <FeedView
              articles={publishedFeedArticles}
              articlesLoading={articlesLoading}
              feedSort={feedSort}
              onSelectSort={setFeedSort}
              activeTag={activeTag}
              onSelectTag={setActiveTag}
              preferences={preferences}
              onOpenPreferences={() => setPrefsModalOpen(true)}
              onToggleLocationAlert={toggleLocationEmailAlert}
              onOpenAuthor={setSelectedAuthorId}
              onOpenArticle={openArticle}
              upvotedIds={upvotedIds}
              savedIds={savedIds}
              onToggleUseful={toggleUseful}
              onToggleSaved={toggleSaved}
              onRequestWrite={() => navigateToTab('scrivi')}
              pendingModerationCount={pendingModerationCount}
              onOpenModerationQueue={handleOpenModerationQueue}
            />
          ) : activeTab === 'scrivi' ? (
            <ArticleEditorView
              currentUser={currentUser}
              registeredUsers={users}
              editingArticle={editingArticle}
              onPublish={handlePublish}
              onSaveEdit={handleSaveEditArticle}
              onCancel={handleCancelEditor}
            />
          ) : activeTab === 'salvati' ? (
            <SavedArticlesView
              articles={articles}
              myArticles={myArticles}
              savedIds={savedIds}
              onOpenArticle={openArticle}
              onOpenAuthor={setSelectedAuthorId}
              onToggleSaved={toggleSaved}
              onGoHome={() => navigateToTab('prima-pagina')}
            />
          ) : (
            <SearchSavedView
              articles={articles}
              myArticles={myArticles}
              myArticlesLoading={myArticlesLoading}
              savedIds={savedIds}
              currentUser={currentUser}
              preferences={preferences}
              onOpenArticle={openArticle}
              onOpenPreferences={() => setPrefsModalOpen(true)}
              onOpenOnboarding={() => {
                setOnboardingFirstTime(false);
                setOnboardingOpen(true);
              }}
              onOpenEditProfile={() => setEditProfileOpen(true)}
              onUploadAvatar={handleUploadAvatar}
              onSelectTagInFeed={handleSelectTagAndHome}
              onRequestEditArticle={handleStartEditArticle}
              onRequestDeleteArticle={setArticleToDelete}
              onArticleModerated={handleArticleModerated}
              onOpenLegal={openLegalModal}
              onLogout={() => void handleLogout()}
              onRequestDeleteAccount={() => setDeleteAccountModalOpen(true)}
              onRequestWrite={() => navigateToTab('scrivi')}
            />
          )}
        </main>

        {/* Quiet Desktop Footer */}
        <footer className="hidden md:block border-t border-black/8 dark:border-white/10 bg-white/55 dark:bg-[#151515]/70 backdrop-blur-xl pb-24">
          <div className="max-w-5xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between gap-4 text-xs text-[#666666] dark:text-[#9A9A9A]">
            <div className="flex items-center gap-2.5">
              <BrandIcon size={22} roundedClassName="rounded-[6px]" />
              <span className="tracking-[-0.02em] text-sm text-[#111111] dark:text-[#F5F5F5]">
                <strong className="font-bold">Fonte</strong>{' '}
                <span className="font-normal opacity-85">Aperta</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Quotidiano collaborativo · Senza pubblicità · Senza paywall</span>
            </div>

            <div className="flex items-center gap-4">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => openLegalModal('privacy')}
                className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
              >
                Privacy e Termini
              </button>
              <button
                type="button"
                onClick={() => setPrefsModalOpen(true)}
                className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
              >
                Preferenze
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Subtle Bottom Scroll-Edge Fade beneath the Floating Liquid Glass Dock */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed bottom-0 left-0 right-0 h-20 z-30 bottom-scroll-edge-fade transition-opacity duration-300 ease-out ${
          dockHidden ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* Adaptive Auto-Hide 4-Icon Floating Liquid Glass Dock (visible across all views, hides on scroll down & shows on scroll up) */}
      <nav
        aria-label="Navigazione principale"
        className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 mb-[env(safe-area-inset-bottom)] p-1.5 rounded-full liquid-glass-dock grid grid-cols-4 gap-1 items-center transition-all duration-300 ease-out ${
          dockHidden
            ? 'translate-y-28 opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
        {/* Hardware-Accelerated Sliding Pastel Lime Circle (44x44px, zero neon glow) */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-11 rounded-full bg-[#c4f82a] transition-all duration-300 ios-spring-capsule ${
            activeDockIndex >= 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
          }`}
          style={{
            transform: `translate3d(${Math.max(0, activeDockIndex) * 48}px, 0, 0)`,
          }}
        />

        <button
          type="button"
          onClick={() => navigateToTab('prima-pagina')}
          aria-label="Prima Pagina"
          title="Prima Pagina"
          aria-current={isHomeActive ? 'page' : undefined}
          className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
            isHomeActive
              ? 'text-[#09090b] [--dock-cutout:#c4f82a]'
              : 'text-[#111111] dark:text-zinc-100 opacity-70 hover:opacity-100'
          }`}
        >
          <DockHomeIcon className="w-[20px] h-[20px]" active={isHomeActive} />
        </button>

        <button
          type="button"
          onClick={() => navigateToTab('scrivi')}
          aria-label="Scrivi un articolo"
          title="Scrivi"
          aria-current={isWriteActive ? 'page' : undefined}
          className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
            isWriteActive
              ? 'text-[#09090b] [--dock-cutout:#c4f82a]'
              : 'text-[#111111] dark:text-zinc-100 opacity-70 hover:opacity-100'
          }`}
        >
          <DockWriteIcon className="w-[20px] h-[20px]" active={isWriteActive} />
        </button>

        <button
          type="button"
          onClick={() => navigateToTab('salvati')}
          aria-label="Articoli salvati"
          title="Salvati"
          aria-current={isSavedActive ? 'page' : undefined}
          className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
            isSavedActive
              ? 'text-[#09090b] [--dock-cutout:#c4f82a]'
              : 'text-[#111111] dark:text-zinc-100 opacity-70 hover:opacity-100'
          }`}
        >
          <Bookmark
            className="w-[19px] h-[19px]"
            strokeWidth={isSavedActive ? 2.2 : 1.9}
            fill={isSavedActive ? 'currentColor' : 'none'}
          />
        </button>

        <button
          type="button"
          onClick={() => navigateToTab('profilo')}
          aria-label={
            pendingModerationCount > 0
              ? `Profilo (${pendingModerationCount} articoli in attesa di moderazione)`
              : 'Profilo'
          }
          title={
            pendingModerationCount > 0
              ? `Profilo · ${pendingModerationCount} da approvare`
              : 'Profilo'
          }
          aria-current={isProfileActive ? 'page' : undefined}
          className={`relative z-10 w-11 h-11 rounded-full flex items-center justify-center active:scale-[0.96] transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer ${
            isProfileActive
              ? 'text-[#09090b] [--dock-cutout:#c4f82a]'
              : 'text-[#111111] dark:text-zinc-100 opacity-70 hover:opacity-100'
          }`}
        >
          {currentUser ? (
            <UserAvatar
              name={currentUser.name}
              avatarUrl={currentUser.avatarUrl}
              avatarGradient={currentUser.avatarGradient}
              sizeClassName={`w-[24px] h-[24px] ${
                isProfileActive ? 'ring-2 ring-[#09090b]' : ''
              }`}
              textClassName="text-[10px]"
              roundedClassName="rounded-full"
            />
          ) : (
            <DockProfileIcon className="w-[20px] h-[20px]" active={isProfileActive} />
          )}

          {pendingModerationCount > 0 && (
            <span
              aria-hidden="true"
              className={`absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold leading-none inline-flex items-center justify-center tabular-nums-clean ${
                isProfileActive
                  ? 'bg-[#09090b] text-[#c4f82a] ring-1 ring-[#c4f82a]'
                  : 'bg-[#c4f82a] text-[#09090b] ring-2 ring-[#09090b]'
              }`}
            >
              {pendingModerationCount > 9 ? '9+' : pendingModerationCount}
            </span>
          )}
        </button>
      </nav>

      {/* Liquid Glass Spotlight Quick Search Overlay */}
      <SpotlightSearchOverlay
        open={searchOpen}
        articles={articles}
        preferences={preferences}
        onToggleLocationAlert={toggleLocationEmailAlert}
        onOpenArticle={openArticle}
        onOpenAuthor={setSelectedAuthorId}
        onSelectTagInFeed={handleSelectTagAndHome}
        onClose={() => setSearchOpen(false)}
      />

      {/* Native iOS Bottom Sheet: Public Author Profile */}
      <AuthorProfileModal
        authorId={selectedAuthorId}
        articles={articles}
        users={users}
        followedAuthorIds={preferences.followedAuthorIds}
        emailAlertAuthorIds={preferences.emailAlertAuthorIds}
        onToggleFollow={toggleFollowAuthor}
        onToggleEmailAlert={toggleAuthorEmailAlert}
        onOpenArticle={openArticle}
        onClose={() => setSelectedAuthorId(null)}
      />

      {/* Native iOS Bottom Sheet: Reader Preferences (Città e Temi) */}
      <PreferencesModal
        open={prefsModalOpen}
        preferences={preferences}
        articles={articles}
        users={users}
        onSetHomeLocation={setHomeLocation}
        onToggleLocation={toggleLocation}
        onAddLocations={addLocations}
        onToggleLocationEmailAlert={toggleLocationEmailAlert}
        onToggleTopic={toggleTopic}
        onToggleFollowAuthor={toggleFollowAuthor}
        onSaveAndClose={handleSavePreferencesAndClose}
        onOpenQuickSetup={() => {
          setPrefsModalOpen(false);
          setOnboardingFirstTime(false);
          setOnboardingOpen(true);
        }}
        onClose={() => setPrefsModalOpen(false)}
      />

      {/* Interactive Feed Personalization Onboarding (Interessi & Territorio) */}
      <OnboardingInterestsModal
        open={onboardingOpen}
        isFirstTime={onboardingFirstTime}
        initialPreferences={preferences}
        onSave={handleSaveOnboardingPreferences}
        onClose={handleCloseOnboarding}
      />

      {/* Native iOS Bottom Sheet: Edit Profile Avatar & Bio */}
      <EditProfileModal
        open={editProfileOpen}
        user={currentUser}
        onUploadAvatar={handleUploadAvatar}
        onSave={handleSaveProfile}
        onClose={() => setEditProfileOpen(false)}
      />

      {/* Native iOS Confirmation Sheet: Permanently Delete Own Article */}
      <DeleteArticleModal
        article={articleToDelete}
        onConfirm={handleConfirmDeleteArticle}
        onClose={() => setArticleToDelete(null)}
      />

      {/* Liquid Glass Confirmation Sheet: Permanently Delete User Profile */}
      <DeleteAccountModal
        open={deleteAccountModalOpen}
        userEmail={currentUser.email}
        onConfirm={handleConfirmDeleteAccount}
        onClose={() => setDeleteAccountModalOpen(false)}
      />

      {/* GDPR Legal Modal (Privacy Policy & Terms of Service) */}
      <LegalModal
        open={legalModalOpen}
        initialTab={legalInitialTab}
        onClose={() => setLegalModalOpen(false)}
        onRequestDeleteAccount={() => setDeleteAccountModalOpen(true)}
      />

      {/* Liquid Glass Confirmation Toast */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            key={toastMessage}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed top-[72px] left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full liquid-glass-sheet shadow-xl inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5]"
          >
            <span className="w-5 h-5 rounded-full bg-[#c4f82a] text-[#09090b] inline-flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
            </span>
            <span>{toastMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
    </MotionConfig>
  );
}
