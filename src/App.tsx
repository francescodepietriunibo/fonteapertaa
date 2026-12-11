import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Folder, Search, X } from 'lucide-react';
import { useArchiveStore } from './hooks/useArchiveStore';
import { useAuthStore } from './hooks/useAuthStore';
import { usePreferencesStore } from './hooks/usePreferencesStore';
import { useTheme } from './hooks/useTheme';
import { FeedSort, NavTab, NewArticleDraft, UserAccount } from './types';
import { MastheadLogo } from './components/MastheadLogo';
import { BrandIcon } from './components/BrandMark';
import {
  DockHomeIcon,
  DockProfileIcon,
  DockWriteIcon,
  ThemeMoonIcon,
  ThemeSunIcon,
} from './components/AppIcons';
import { FeedView } from './components/FeedView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { ArticleEditorView } from './components/ArticleEditorView';
import { SearchSavedView } from './components/SearchSavedView';
import { SpotlightSearchOverlay } from './components/SpotlightSearchOverlay';
import { MorningBriefingModal } from './components/MorningBriefingModal';
import { AuthModal } from './components/AuthModal';
import { AuthorProfileModal } from './components/AuthorProfileModal';
import { PreferencesModal } from './components/PreferencesModal';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { EditProfileModal } from './components/EditProfileModal';
import { UserAvatar } from './components/UserAvatar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

interface SharedDossierPayload {
  name: string;
  articleIds: string[];
}

export default function App() {
  const {
    articles,
    upvotedIds,
    savedIds,
    sourceVotes,
    votedNoteIds,
    pollVotes,
    dossiers,
    readHistory,
    storageWarning,
    recordArticleRead,
    toggleUseful,
    toggleSaved,
    createDossier,
    deleteDossier,
    toggleArticleInDossier,
    voteSourceVerification,
    voteCivicPoll,
    addLiveUpdate,
    addContextNote,
    toggleNoteHelpful,
    publishArticle,
    resetDemoEdition,
  } = useArchiveStore();

  const {
    currentUser,
    users,
    hasCompletedOnboarding,
    login,
    register,
    loginDemo,
    loginWithGoogle,
    updateCurrentUserProfile,
    completeOnboarding,
    logout,
    resetAuthDemo,
  } = useAuthStore();

  const {
    preferences,
    setHomeLocation,
    toggleLocation,
    toggleTopic,
    toggleFollowAuthor,
    toggleAuthorEmailAlert,
    toggleLocationEmailAlert,
    resetPreferences,
  } = usePreferencesStore();

  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<NavTab>('prima-pagina');
  const [feedSort, setFeedSort] = useState<FeedSort>('per-te');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string>('TUTTI');

  const [searchOpen, setSearchOpen] = useState(false);
  const [morningBriefingOpen, setMorningBriefingOpen] = useState(false);
  const [sharedDossier, setSharedDossier] = useState<SharedDossierPayload | null>(null);

  const [selectedAuthorId, setSelectedAuthorId] = useState<string | null>(null);
  const [prefsModalOpen, setPrefsModalOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState<boolean>(
    () => !hasCompletedOnboarding && !currentUser
  );

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState('Accedi per pubblicare su Fonte Aperta');
  const [pendingAction, setPendingAction] = useState<'write' | null>(null);

  const [readingProgress, setReadingProgress] = useState(0);
  const [chromeHidden, setChromeHidden] = useState(false);
  const lastScrollYRef = useRef(0);

  // Global Cmd/Ctrl+K shortcut for Spotlight Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Support deep links like #articolo-<id> and #dossier-<name>|<id1,id2>
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith('#articolo-')) {
        const id = hash.replace('#articolo-', '');
        if (articles.some((a) => a.id === id)) {
          setSelectedArticleId(id);
          setSharedDossier(null);
        }
      } else if (hash.startsWith('#dossier-')) {
        const raw = hash.replace('#dossier-', '');
        const [encodedName, idsPart] = raw.split('|');
        const name = decodeURIComponent(encodedName || 'Dossier condiviso');
        const ids = (idsPart || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        setSharedDossier({ name, articleIds: ids });
      }
    };
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
    return () => window.removeEventListener('hashchange', syncFromHash);
  }, [articles]);

  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? null,
    [articles, selectedArticleId]
  );

  // Personalized 5-story "Edizione del Mattino" briefing
  const { morningBriefingStories, morningBriefingLabel } = useMemo(() => {
    const scored = articles.map((article) => {
      let score = 0;
      if (preferences.homeLocation && article.localTags.includes(preferences.homeLocation)) {
        score += 110;
      }
      if (article.localTags.some((l) => l !== 'Italia' && preferences.followedLocations.includes(l))) {
        score += 55;
      }
      if (article.tags.some((t) => preferences.followedTopics.includes(t))) {
        score += 40;
      }
      if (preferences.followedAuthorIds.includes(article.authorId)) {
        score += 35;
      }
      if (article.isLive) score += 25;
      const ageHours = (Date.now() - article.publishedAt) / 3_600_000;
      score += Math.max(0, 30 - ageHours * 1.1);
      return { article, score };
    });

    scored.sort((a, b) => b.score - a.score || b.article.publishedAt - a.article.publishedAt);
    const label = preferences.homeLocation
      ? `Personalizzata per #${preferences.homeLocation}`
      : preferences.followedTopics.length > 0
      ? `Selezione #${preferences.followedTopics[0]}`
      : 'Le 5 notizie essenziali di oggi';

    return {
      morningBriefingStories: scored.slice(0, 5).map((item) => item.article),
      morningBriefingLabel: label,
    };
  }, [articles, preferences]);

  const sharedDossierArticles = useMemo(() => {
    if (!sharedDossier) return [];
    return articles.filter((a) => sharedDossier.articleIds.includes(a.id));
  }, [articles, sharedDossier]);

  // Reading Progress Bar + Distraction-Free Auto-Hiding Header & Bottom Dock
  useEffect(() => {
    if (!selectedArticle) {
      setReadingProgress(0);
      setChromeHidden(false);
      lastScrollYRef.current = 0;
      return;
    }

    lastScrollYRef.current = window.scrollY || 0;

    const handleScroll = () => {
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight =
        document.documentElement.scrollHeight - document.documentElement.clientHeight;
      if (docHeight > 0) {
        setReadingProgress(Math.min(1, Math.max(0, currentY / docHeight)));
      } else {
        setReadingProgress(0);
      }

      const delta = currentY - lastScrollYRef.current;
      if (currentY < 48) {
        setChromeHidden(false);
      } else if (delta > 8 && currentY > 72) {
        setChromeHidden(true);
      } else if (delta < -6) {
        setChromeHidden(false);
      }
      lastScrollYRef.current = currentY;
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [selectedArticle]);

  const openAuthFor = (reason: string, action: 'write' | null = null) => {
    setAuthReason(reason);
    setPendingAction(action);
    setAuthModalOpen(true);
  };

  const navigateToTab = (tab: NavTab) => {
    if (tab === 'scrivi' && !currentUser) {
      openAuthFor('Accedi per pubblicare su Fonte Aperta', 'write');
      return;
    }
    setSelectedArticleId(null);
    setChromeHidden(false);
    setActiveTab(tab);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openArticle = (articleId: string) => {
    const found = articles.find((a) => a.id === articleId);
    if (found) {
      recordArticleRead(found);
    }
    setSelectedArticleId(articleId);
    setSharedDossier(null);
    setChromeHidden(false);
    window.history.replaceState(null, '', `#articolo-${articleId}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectTagAndHome = (tag: string) => {
    setActiveTag(tag);
    setSelectedArticleId(null);
    setChromeHidden(false);
    setActiveTab('prima-pagina');
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleAuthSuccess = (_user: UserAccount) => {
    completeOnboarding();
    setOnboardingOpen(false);
    setAuthModalOpen(false);
    if (pendingAction === 'write') {
      setPendingAction(null);
      setSelectedArticleId(null);
      setActiveTab('scrivi');
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    }
  };

  const handlePublish = (draft: NewArticleDraft) => {
    if (!currentUser) {
      openAuthFor('Accedi per pubblicare su Fonte Aperta', 'write');
      return;
    }
    const created = publishArticle(draft, currentUser);
    setActiveTag('TUTTI');
    setActiveTab('prima-pagina');
    openArticle(created.id);
  };

  const handleResetDemo = () => {
    resetDemoEdition();
    resetAuthDemo();
    resetPreferences();
  };

  const isHomeActive = activeTab === 'prima-pagina' && !selectedArticle;
  const isWriteActive = activeTab === 'scrivi' && !selectedArticle;
  const isProfileActive = activeTab === 'profilo' && !selectedArticle;

  return (
    <div className="min-h-[100dvh] flex flex-col text-[#111111] dark:text-[#F5F5F5]">
      <OfflineIndicator />

      {storageWarning && (
        <div
          role="alert"
          className="bg-[#EF4444] text-white px-4 py-2 text-xs font-medium text-center"
        >
          {storageWarning}
        </div>
      )}

      {/* Razor-Thin Citron-Lime Reading Progress Bar */}
      {selectedArticle && (
        <div
          role="progressbar"
          aria-label="Avanzamento lettura articolo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(readingProgress * 100)}
          className={`fixed left-0 right-0 z-40 h-[2.5px] bg-black/5 dark:bg-white/10 overflow-hidden pointer-events-none transition-all duration-300 ease-out ${
            chromeHidden ? 'top-0' : 'top-14'
          }`}
        >
          <div
            className="h-full w-full bg-gradient-to-r from-[#84CC16] via-[#A3E635] to-[#BEF264] transition-transform duration-75 ease-out"
            style={{
              transform: `scaleX(${readingProgress})`,
              transformOrigin: 'left center',
            }}
          />
        </div>
      )}

      {/* Sticky Liquid Glass Top Navigation Bar (auto-hides on scroll down while reading) */}
      <header
        className={`sticky top-0 z-30 liquid-glass-bar pt-safe transition-all duration-300 ease-out ${
          chromeHidden
            ? '-translate-y-full opacity-0 pointer-events-none'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          {/* Left: Citron-Lime Quote-Marks Squircle + Fonte Aperta Wordmark */}
          <MastheadLogo onClick={() => navigateToTab('prima-pagina')} />

          {/* Right: Compact Squircle Spotlight Search + Light/Dark Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Cerca su Fonte Aperta"
              title="Cerca notizie, città o autori (⌘K)"
              className="w-[34px] h-[34px] rounded-[10px] bg-black/6 dark:bg-white/10 border border-black/8 dark:border-white/14 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/16 active:scale-[0.94] transition-all duration-150 inline-flex items-center justify-center cursor-pointer"
            >
              <Search className="w-[16px] h-[16px]" strokeWidth={2.35} />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Passa alla modalità chiara' : 'Passa alla modalità scura'}
              aria-pressed={isDark}
              title={isDark ? 'Modalità chiara' : 'Modalità scura'}
              className="w-[34px] h-[34px] rounded-[10px] bg-black/6 dark:bg-white/10 border border-black/8 dark:border-white/14 text-[#111111] dark:text-[#BEF264] hover:bg-black/10 dark:hover:bg-white/16 active:scale-[0.94] transition-all duration-150 inline-flex items-center justify-center cursor-pointer"
            >
              {isDark ? (
                <ThemeSunIcon className="w-[18px] h-[18px]" />
              ) : (
                <ThemeMoonIcon className="w-[17px] h-[17px]" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-28">
        {selectedArticle ? (
          <ArticleReaderView
            article={selectedArticle}
            currentUser={currentUser}
            isUpvoted={upvotedIds.includes(selectedArticle.id)}
            isSaved={savedIds.includes(selectedArticle.id)}
            isAuthorFollowed={preferences.followedAuthorIds.includes(selectedArticle.authorId)}
            sourceVote={sourceVotes[selectedArticle.id]}
            votedNoteIds={votedNoteIds}
            pollVoteOptionId={pollVotes[selectedArticle.id]}
            onBack={() => {
              setSelectedArticleId(null);
              setChromeHidden(false);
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
            onAddContextNote={addContextNote}
            onToggleNoteHelpful={toggleNoteHelpful}
            onRequireAuth={(reason) => openAuthFor(reason, null)}
          />
        ) : activeTab === 'prima-pagina' ? (
          <FeedView
            articles={articles}
            feedSort={feedSort}
            onSelectSort={setFeedSort}
            activeTag={activeTag}
            onSelectTag={setActiveTag}
            preferences={preferences}
            onOpenPreferences={() => setPrefsModalOpen(true)}
            onOpenMorningBriefing={() => setMorningBriefingOpen(true)}
            onToggleLocationAlert={toggleLocationEmailAlert}
            onOpenAuthor={setSelectedAuthorId}
            onOpenArticle={openArticle}
            upvotedIds={upvotedIds}
            savedIds={savedIds}
            onToggleUseful={toggleUseful}
            onToggleSaved={toggleSaved}
            onRequestWrite={() => navigateToTab('scrivi')}
          />
        ) : activeTab === 'scrivi' && currentUser ? (
          <ArticleEditorView
            currentUser={currentUser}
            registeredUsers={users}
            onPublish={handlePublish}
            onCancel={() => navigateToTab('prima-pagina')}
          />
        ) : (
          <SearchSavedView
            articles={articles}
            savedIds={savedIds}
            dossiers={dossiers}
            readHistory={readHistory}
            sourceVotesCount={Object.keys(sourceVotes).length}
            votedNotesCount={votedNoteIds.length}
            currentUser={currentUser}
            preferences={preferences}
            onOpenArticle={openArticle}
            onOpenPreferences={() => setPrefsModalOpen(true)}
            onOpenEditProfile={() => setEditProfileOpen(true)}
            onToggleSaved={toggleSaved}
            onCreateDossier={createDossier}
            onDeleteDossier={deleteDossier}
            onToggleArticleInDossier={toggleArticleInDossier}
            onSelectTagInFeed={handleSelectTagAndHome}
            onRequestAuth={(reason) => openAuthFor(reason ?? 'Accedi a Fonte Aperta', null)}
            onLoginDemo={() => {
              loginDemo();
              completeOnboarding();
            }}
            onLoginWithGoogle={() => {
              loginWithGoogle();
              completeOnboarding();
            }}
            onLogout={logout}
            onRequestWrite={() => navigateToTab('scrivi')}
            onResetDemo={handleResetDemo}
            onGoHome={() => navigateToTab('prima-pagina')}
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
              onClick={() => setPrefsModalOpen(true)}
              className="hover:text-[#111111] dark:hover:text-[#F5F5F5] transition-colors cursor-pointer"
            >
              Preferenze
            </button>
          </div>
        </div>
      </footer>

      {/* Ultra-Minimal 3-Tab Icon-Only Floating Pill Dock (54px height, centered) */}
      <div
        className={`fixed bottom-3.5 left-0 right-0 z-40 pb-safe flex justify-center pointer-events-none transition-all duration-300 ease-out ${
          chromeHidden ? 'translate-y-28 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <nav
          aria-label="Navigazione principale"
          className="h-[54px] px-2 py-1.5 rounded-full liquid-glass-dock bg-white/92 dark:bg-[#141414]/92 backdrop-blur-2xl border border-black/10 dark:border-white/15 pointer-events-auto inline-flex items-center gap-1.5"
        >
          <button
            type="button"
            onClick={() => navigateToTab('prima-pagina')}
            aria-label="Prima Pagina"
            title="Prima Pagina"
            aria-current={isHomeActive ? 'page' : undefined}
            className={`w-[50px] h-[42px] rounded-full flex items-center justify-center active:scale-[0.94] transition-all duration-150 cursor-pointer ${
              isHomeActive
                ? 'bg-[#BEF264] text-[#111111] [--dock-cutout:#BEF264] shadow-sm'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            <DockHomeIcon className="w-[21px] h-[21px]" active={isHomeActive} />
          </button>

          <button
            type="button"
            onClick={() => navigateToTab('scrivi')}
            aria-label="Scrivi un articolo"
            title="Scrivi"
            aria-current={isWriteActive ? 'page' : undefined}
            className={`w-[50px] h-[42px] rounded-full flex items-center justify-center active:scale-[0.94] transition-all duration-150 cursor-pointer ${
              isWriteActive
                ? 'bg-[#BEF264] text-[#111111] [--dock-cutout:#BEF264] shadow-sm'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            <DockWriteIcon className="w-[21px] h-[21px]" active={isWriteActive} />
          </button>

          <button
            type="button"
            onClick={() => navigateToTab('profilo')}
            aria-label="Profilo e Salvati"
            title="Profilo"
            aria-current={isProfileActive ? 'page' : undefined}
            className={`w-[50px] h-[42px] rounded-full flex items-center justify-center active:scale-[0.94] transition-all duration-150 cursor-pointer ${
              isProfileActive
                ? 'bg-[#BEF264] text-[#111111] [--dock-cutout:#BEF264] shadow-sm'
                : 'text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
            }`}
          >
            {currentUser ? (
              <UserAvatar
                name={currentUser.name}
                avatarUrl={currentUser.avatarUrl}
                avatarGradient={currentUser.avatarGradient}
                sizeClassName={`w-[24px] h-[24px] ${
                  isProfileActive ? 'ring-2 ring-[#111111]' : ''
                }`}
                textClassName="text-[10px]"
                roundedClassName="rounded-full"
              />
            ) : (
              <DockProfileIcon className="w-[21px] h-[21px]" active={isProfileActive} />
            )}
          </button>
        </nav>
      </div>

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

      {/* Full-Screen 60-Second "Edizione del Mattino" Story Carousel */}
      <MorningBriefingModal
        open={morningBriefingOpen}
        stories={morningBriefingStories}
        personalizedLabel={morningBriefingLabel}
        onOpenArticle={openArticle}
        onClose={() => setMorningBriefingOpen(false)}
      />

      {/* Shared Dossier Viewer Modal (when opened via #dossier-... link) */}
      {sharedDossier && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shared-dossier-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-md"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSharedDossier(null);
              window.history.replaceState(null, '', window.location.pathname);
            }
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet overflow-hidden pb-safe">
            <div className="pt-2.5 pb-1 flex justify-center shrink-0">
              <span aria-hidden="true" className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25" />
            </div>

            <div className="px-5 pt-2 pb-4 border-b border-black/8 dark:border-white/10 flex items-start justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-2xl bg-[#BEF264] text-[#111111] flex items-center justify-center shrink-0">
                  <Folder className="w-5 h-5" strokeWidth={2.25} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#4D7C0F] dark:text-[#A3E635]">
                    Dossier condiviso
                  </p>
                  <h2
                    id="shared-dossier-title"
                    className="text-lg font-bold text-[#111111] dark:text-[#F5F5F5] truncate"
                  >
                    {sharedDossier.name}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSharedDossier(null);
                  window.history.replaceState(null, '', window.location.pathname);
                }}
                aria-label="Chiudi dossier condiviso"
                className="w-9 h-9 rounded-full bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-2.5">
              {sharedDossierArticles.length === 0 ? (
                <p className="text-sm text-[#666666] dark:text-[#9A9A9A] text-center py-6">
                  Nessun articolo disponibile in questo dossier condiviso.
                </p>
              ) : (
                sharedDossierArticles.map((art) => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => openArticle(art.id)}
                    className="w-full text-left p-3.5 rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] line-clamp-2 leading-snug">
                        {art.title}
                      </p>
                      <p className="text-xs text-[#666666] dark:text-[#9A9A9A] mt-0.5 truncate">
                        {art.authorName} · {art.tags.map((t) => `#${t}`).join(' ')}
                      </p>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-[#84CC16] dark:text-[#BEF264] shrink-0" />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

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
        onToggleLocationEmailAlert={toggleLocationEmailAlert}
        onToggleTopic={toggleTopic}
        onToggleFollowAuthor={toggleFollowAuthor}
        onClose={() => setPrefsModalOpen(false)}
      />

      {/* Native iOS Bottom Sheet: Login / Register */}
      <AuthModal
        open={authModalOpen}
        reason={authReason}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingAction(null);
        }}
        onLogin={login}
        onRegister={register}
        onLoginDemo={loginDemo}
        onLoginWithGoogle={loginWithGoogle}
        onSuccess={handleAuthSuccess}
      />

      {/* Native iOS Bottom Sheet: Edit Profile Avatar & Bio */}
      <EditProfileModal
        open={editProfileOpen}
        user={currentUser}
        onSave={updateCurrentUserProfile}
        onClose={() => setEditProfileOpen(false)}
      />

      {/* Guided 3-Step Apple Liquid Glass Welcome Onboarding */}
      <WelcomeOnboardingModal
        open={onboardingOpen}
        currentUser={currentUser}
        preferences={preferences}
        onLoginWithGoogle={loginWithGoogle}
        onLogin={login}
        onRegister={register}
        onUpdateProfile={updateCurrentUserProfile}
        onSetHomeLocation={setHomeLocation}
        onToggleTopic={toggleTopic}
        onComplete={() => {
          completeOnboarding();
          setOnboardingOpen(false);
        }}
        onSkip={() => {
          completeOnboarding();
          setOnboardingOpen(false);
        }}
      />
    </div>
  );
}
