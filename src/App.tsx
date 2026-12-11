import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Moon,
  Newspaper,
  PenSquare,
  Sun,
  User,
} from 'lucide-react';
import { useArchiveStore } from './hooks/useArchiveStore';
import { useAuthStore } from './hooks/useAuthStore';
import { usePreferencesStore } from './hooks/usePreferencesStore';
import { useTheme } from './hooks/useTheme';
import { FeedSort, NavTab, NewArticleDraft, UserAccount } from './types';
import { MastheadLogo } from './components/MastheadLogo';
import { FeedView } from './components/FeedView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { ArticleEditorView } from './components/ArticleEditorView';
import { SearchSavedView } from './components/SearchSavedView';
import { AuthModal } from './components/AuthModal';
import { AuthorProfileModal } from './components/AuthorProfileModal';
import { PreferencesModal } from './components/PreferencesModal';
import { WelcomeOnboardingModal } from './components/WelcomeOnboardingModal';
import { EditProfileModal } from './components/EditProfileModal';
import { UserAvatar } from './components/UserAvatar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const {
    articles,
    upvotedIds,
    savedIds,
    sourceVotes,
    votedNoteIds,
    storageWarning,
    toggleUseful,
    toggleSaved,
    voteSourceVerification,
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
    resetPreferences,
  } = usePreferencesStore();
  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<NavTab>('prima-pagina');
  const [feedSort, setFeedSort] = useState<FeedSort>('per-te');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string>('TUTTI');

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

  // Support deep links like #articolo-<id>
  useEffect(() => {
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
  }, [articles]);

  const selectedArticle = useMemo(
    () => articles.find((a) => a.id === selectedArticleId) ?? null,
    [articles, selectedArticleId]
  );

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
    setSelectedArticleId(articleId);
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

  return (
    <div className="min-h-[100dvh] flex flex-col text-[#1D1D1F] dark:text-[#F5F5F7]">
      <OfflineIndicator />

      {storageWarning && (
        <div
          role="alert"
          className="bg-[#FF3B30] text-white px-4 py-2 text-xs font-medium text-center"
        >
          {storageWarning}
        </div>
      )}

      {/* Razor-Thin iOS Reading Progress Bar (stays unobtrusively pinned to top edge when header auto-hides) */}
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
            className="h-full w-full bg-gradient-to-r from-[#007AFF] via-[#5856D6] to-[#FF3B30] transition-transform duration-75 ease-out"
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
          {/* Left: Pure Typographic Brand Wordmark */}
          <MastheadLogo onClick={() => navigateToTab('prima-pagina')} />

          {/* Right: Compact Glass Theme Toggle + 28px User Avatar when Logged In */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Passa alla modalità chiara' : 'Passa alla modalità scura'}
              aria-pressed={isDark}
              className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/10 border border-white/55 dark:border-white/12 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/10 dark:hover:bg-white/15 active:scale-[0.98] transition-all duration-150 inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              {isDark ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span className="hidden sm:inline">Chiaro</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#1D1D1F] shrink-0" />
                  <span className="hidden sm:inline">Scuro</span>
                </>
              )}
            </button>

            {currentUser && (
              <button
                type="button"
                onClick={() => navigateToTab('profilo')}
                aria-label={`Apri profilo di ${currentUser.name}`}
                title={currentUser.name}
                className={`rounded-full active:scale-[0.95] transition-all duration-150 cursor-pointer shrink-0 ${
                  activeTab === 'profilo' && !selectedArticle
                    ? 'ring-2 ring-[#007AFF] ring-offset-1 ring-offset-white dark:ring-offset-[#12141C]'
                    : ''
                }`}
              >
                <UserAvatar
                  name={currentUser.name}
                  avatarUrl={currentUser.avatarUrl}
                  avatarGradient={currentUser.avatarGradient}
                  sizeClassName="w-7 h-7"
                  textClassName="text-[11px]"
                />
              </button>
            )}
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
            onOpenAuthor={setSelectedAuthorId}
            onOpenArticle={openArticle}
            upvotedIds={upvotedIds}
            savedIds={savedIds}
            onToggleUseful={toggleUseful}
            onToggleSaved={toggleSaved}
            onRequestWrite={() => navigateToTab('scrivi')}
          />
        ) : activeTab === 'esplora' ? (
          <SearchSavedView
            mode="esplora"
            articles={articles}
            savedIds={savedIds}
            currentUser={currentUser}
            preferences={preferences}
            onOpenArticle={openArticle}
            onOpenAuthor={setSelectedAuthorId}
            onOpenPreferences={() => setPrefsModalOpen(true)}
            onOpenEditProfile={() => setEditProfileOpen(true)}
            onToggleSaved={toggleSaved}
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
        ) : activeTab === 'scrivi' && currentUser ? (
          <ArticleEditorView
            currentUser={currentUser}
            onPublish={handlePublish}
            onCancel={() => navigateToTab('prima-pagina')}
          />
        ) : (
          <SearchSavedView
            mode="profilo"
            articles={articles}
            savedIds={savedIds}
            currentUser={currentUser}
            preferences={preferences}
            onOpenArticle={openArticle}
            onOpenAuthor={setSelectedAuthorId}
            onOpenPreferences={() => setPrefsModalOpen(true)}
            onOpenEditProfile={() => setEditProfileOpen(true)}
            onToggleSaved={toggleSaved}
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
      <footer className="hidden md:block border-t border-black/5 dark:border-white/10 bg-white/45 dark:bg-[#10131C]/50 backdrop-blur-xl pb-24">
        <div className="max-w-5xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between gap-4 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
          <div className="flex items-center gap-2">
            <span className="tracking-tight text-sm text-[#1D1D1F] dark:text-[#F5F5F7]">
              <strong className="font-bold">Fonte</strong>{' '}
              <span className="font-light opacity-85">Aperta</span>
            </span>
            <span aria-hidden="true">·</span>
            <span>Quotidiano collaborativo · Senza pubblicità · Senza paywall</span>
          </div>

          <div className="flex items-center gap-4">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setPrefsModalOpen(true)}
              className="hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
            >
              Preferenze
            </button>
          </div>
        </div>
      </footer>

      {/* Single Unified Floating Pill-Shaped iOS Liquid Glass Bottom Dock */}
      <div
        className={`fixed bottom-3 left-3 right-3 z-40 pb-safe pointer-events-none transition-all duration-300 ease-out ${
          chromeHidden ? 'translate-y-28 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <nav
          aria-label="Navigazione principale"
          className="max-w-md mx-auto liquid-glass-dock rounded-full p-1.5 pointer-events-auto border-t border-white/70 dark:border-white/15"
        >
          <div className="grid grid-cols-4 items-center gap-1">
            <button
              type="button"
              onClick={() => navigateToTab('prima-pagina')}
              aria-current={activeTab === 'prima-pagina' && !selectedArticle ? 'page' : undefined}
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all duration-150 cursor-pointer ${
                activeTab === 'prima-pagina' && !selectedArticle
                  ? 'bg-[#007AFF]/14 dark:bg-[#0A84FF]/22 text-[#007AFF] dark:text-[#0A84FF]'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
              }`}
            >
              <Newspaper
                className="w-[19px] h-[19px]"
                strokeWidth={activeTab === 'prima-pagina' && !selectedArticle ? 2.25 : 1.75}
              />
              <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                Prima Pagina
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('esplora')}
              aria-current={activeTab === 'esplora' && !selectedArticle ? 'page' : undefined}
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all duration-150 cursor-pointer ${
                activeTab === 'esplora' && !selectedArticle
                  ? 'bg-[#007AFF]/14 dark:bg-[#0A84FF]/22 text-[#007AFF] dark:text-[#0A84FF]'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
              }`}
            >
              <Compass
                className="w-[19px] h-[19px]"
                strokeWidth={activeTab === 'esplora' && !selectedArticle ? 2.25 : 1.75}
              />
              <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                Esplora
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('scrivi')}
              aria-current={activeTab === 'scrivi' && !selectedArticle ? 'page' : undefined}
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all duration-150 cursor-pointer ${
                activeTab === 'scrivi' && !selectedArticle
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
              }`}
            >
              <PenSquare
                className="w-[19px] h-[19px]"
                strokeWidth={activeTab === 'scrivi' && !selectedArticle ? 2.25 : 1.75}
              />
              <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                Scrivi
              </span>
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('profilo')}
              aria-current={activeTab === 'profilo' && !selectedArticle ? 'page' : undefined}
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 active:scale-[0.95] transition-all duration-150 cursor-pointer ${
                activeTab === 'profilo' && !selectedArticle
                  ? 'bg-[#007AFF]/14 dark:bg-[#0A84FF]/22 text-[#007AFF] dark:text-[#0A84FF]'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
              }`}
            >
              {currentUser ? (
                <UserAvatar
                  name={currentUser.name}
                  avatarUrl={currentUser.avatarUrl}
                  avatarGradient={currentUser.avatarGradient}
                  sizeClassName="w-[20px] h-[20px]"
                  textClassName="text-[9px]"
                />
              ) : (
                <User
                  className="w-[19px] h-[19px]"
                  strokeWidth={activeTab === 'profilo' && !selectedArticle ? 2.25 : 1.75}
                />
              )}
              <span className="text-[10px] font-semibold tracking-tight leading-none whitespace-nowrap">
                Profilo
              </span>
            </button>
          </div>
        </nav>
      </div>

      {/* Native iOS Bottom Sheet: Public Author Profile */}
      <AuthorProfileModal
        authorId={selectedAuthorId}
        articles={articles}
        users={users}
        followedAuthorIds={preferences.followedAuthorIds}
        onToggleFollow={toggleFollowAuthor}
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
