import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Folder, Loader2, Search, X } from 'lucide-react';
import { useArchiveStore } from './hooks/useArchiveStore';
import { useAuthStore } from './hooks/useAuthStore';
import { usePreferencesStore } from './hooks/usePreferencesStore';
import { useTheme } from './hooks/useTheme';
import { Article, FeedSort, NavTab, NewArticleDraft } from './types';
import { MastheadLogo } from './components/MastheadLogo';
import { BrandIcon } from './components/BrandMark';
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
import { SearchSavedView } from './components/SearchSavedView';
import { SpotlightSearchOverlay } from './components/SpotlightSearchOverlay';
import { AuthorProfileModal } from './components/AuthorProfileModal';
import { PreferencesModal } from './components/PreferencesModal';
import { EditProfileModal } from './components/EditProfileModal';
import { DeleteArticleModal } from './components/DeleteArticleModal';
import { UserAvatar } from './components/UserAvatar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

interface SharedDossierPayload {
  name: string;
  articleIds: string[];
}

export default function App() {
  const {
    currentUser,
    users,
    authReady,
    authError,
    clearAuthError,
    login,
    register,
    updateCurrentUserProfile,
    syncCurrentUserLocations,
    logout,
  } = useAuthStore();

  const {
    articles,
    articlesLoading,
    myArticles,
    myArticlesLoading,
    upvotedIds,
    savedIds,
    sourceVotes,
    pollVotes,
    dossiers,
    readHistory,
    recordArticleRead,
    toggleUseful,
    toggleSaved,
    createDossier,
    deleteDossier,
    toggleArticleInDossier,
    voteSourceVerification,
    voteCivicPoll,
    addLiveUpdate,
    publishArticle,
    updateArticle,
    deleteArticle,
  } = useArchiveStore({ currentUser });

  const {
    preferences,
    setHomeLocation,
    toggleLocation,
    addLocations,
    saveLocationsToSupabase,
    toggleTopic,
    toggleFollowAuthor,
    toggleAuthorEmailAlert,
    toggleLocationEmailAlert,
  } = usePreferencesStore(currentUser, syncCurrentUserLocations);

  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<NavTab>('prima-pagina');
  const [feedSort, setFeedSort] = useState<FeedSort>('per-te');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string>('TUTTI');

  const [searchOpen, setSearchOpen] = useState(false);
  const [sharedDossier, setSharedDossier] = useState<SharedDossierPayload | null>(null);

  const [selectedAuthorId, setSelectedAuthorId] = useState<string | null>(null);
  const [prefsModalOpen, setPrefsModalOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [editReturnTarget, setEditReturnTarget] = useState<{
    tab: NavTab;
    articleId: string | null;
  }>({ tab: 'prima-pagina', articleId: null });
  const [articleToDelete, setArticleToDelete] = useState<Article | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [readingProgress, setReadingProgress] = useState(0);
  const [chromeHidden, setChromeHidden] = useState(false);
  const [dockCondensed, setDockCondensed] = useState(false);
  const lastScrollYRef = useRef(0);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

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

  // Support deep links like #articolo-<id> and #dossier-<name>|<id1,id2> once authenticated
  useEffect(() => {
    if (!currentUser) return;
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
  }, [articles, currentUser]);

  const selectedArticle = useMemo(
    () =>
      articles.find((a) => a.id === selectedArticleId) ??
      myArticles.find((a) => a.id === selectedArticleId) ??
      null,
    [articles, myArticles, selectedArticleId]
  );

  const sharedDossierArticles = useMemo(() => {
    if (!sharedDossier) return [];
    return articles.filter((a) => sharedDossier.articleIds.includes(a.id));
  }, [articles, sharedDossier]);

  // Reading Progress Bar + Adaptive iOS 26/27 Scroll-Minimizing Dock & Reader Header Auto-Hide
  useEffect(() => {
    if (!currentUser) return;
    lastScrollYRef.current = window.scrollY || 0;

    if (!selectedArticle) {
      setReadingProgress(0);
      setChromeHidden(false);
    }

    const handleScroll = () => {
      const currentY = window.scrollY || document.documentElement.scrollTop || 0;

      if (selectedArticle) {
        const docHeight =
          document.documentElement.scrollHeight - document.documentElement.clientHeight;
        setReadingProgress(
          docHeight > 0 ? Math.min(1, Math.max(0, currentY / docHeight)) : 0
        );
      }

      const delta = currentY - lastScrollYRef.current;
      if (currentY < 48) {
        setChromeHidden(false);
        setDockCondensed(false);
      } else if (delta > 6 && currentY > 64) {
        setDockCondensed(true);
        if (selectedArticle && currentY > 72) {
          setChromeHidden(true);
        }
      } else if (delta < -4) {
        setDockCondensed(false);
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
  }, [selectedArticle, currentUser]);

  // Session restoration splash (prevents flashing login screen during OAuth redirect)
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-6 text-[#111111] dark:text-[#F5F5F5]">
        <BrandIcon size={52} roundedClassName="rounded-[14px] shadow-md" />
        <div className="inline-flex items-center gap-2 text-sm font-medium text-[#666666] dark:text-[#9A9A9A]">
          <Loader2 className="w-4 h-4 animate-spin text-[#84CC16] dark:text-[#BEF264]" />
          <span>Verifica accesso in corso...</span>
        </div>
      </div>
    );
  }

  // Mandatory Auth Gate: block all app views when unauthenticated
  if (!currentUser) {
    return (
      <AuthGateView
        isDark={isDark}
        onToggleTheme={toggleTheme}
        externalError={authError}
        onClearExternalError={clearAuthError}
        onLogin={login}
        onRegister={register}
      />
    );
  }

  const navigateToTab = (tab: NavTab) => {
    setSelectedArticleId(null);
    setEditingArticle(null);
    setChromeHidden(false);
    setDockCondensed(false);
    setActiveTab(tab);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openArticle = (articleId: string) => {
    const found =
      articles.find((a) => a.id === articleId) ??
      myArticles.find((a) => a.id === articleId);
    if (found) {
      recordArticleRead(found);
    }
    setSelectedArticleId(articleId);
    setEditingArticle(null);
    setSharedDossier(null);
    setChromeHidden(false);
    window.history.replaceState(null, '', `#articolo-${articleId}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectTagAndHome = (tag: string) => {
    setActiveTag(tag);
    setSelectedArticleId(null);
    setEditingArticle(null);
    setChromeHidden(false);
    setActiveTab('prima-pagina');
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handlePublish = async (draft: NewArticleDraft) => {
    const created = await publishArticle(draft, currentUser);
    setEditingArticle(null);
    setActiveTag('TUTTI');
    setActiveTab('prima-pagina');
    openArticle(created.id);
  };

  const handleStartEditArticle = (article: Article) => {
    if (!currentUser || currentUser.id !== article.authorId) return;
    setEditReturnTarget({
      tab: activeTab,
      articleId: selectedArticleId,
    });
    setEditingArticle(article);
    setSelectedArticleId(null);
    setChromeHidden(false);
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
    setSelectedAuthorId(null);
    setSharedDossier(null);
    await logout();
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

  const handleConfirmDeleteArticle = async (article: Article): Promise<void> => {
    await deleteArticle(article, currentUser);
    setArticleToDelete(null);
    if (selectedArticleId === article.id) {
      setSelectedArticleId(null);
      setChromeHidden(false);
      if (window.location.hash.startsWith('#articolo-')) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    }
    setToastMessage('Articolo eliminato definitivamente.');
  };

  const isHomeActive = activeTab === 'prima-pagina' && !selectedArticle;
  const isWriteActive = activeTab === 'scrivi' && !selectedArticle;
  const isProfileActive = activeTab === 'profilo' && !selectedArticle;
  const activeDockIndex = isHomeActive ? 0 : isWriteActive ? 1 : isProfileActive ? 2 : -1;

  const anySheetOpen =
    searchOpen ||
    prefsModalOpen ||
    editProfileOpen ||
    Boolean(articleToDelete) ||
    Boolean(selectedAuthorId) ||
    Boolean(sharedDossier);

  return (
    <div className="min-h-[100dvh] flex flex-col text-[#111111] dark:text-[#F5F5F5]">
      <OfflineIndicator />

      {/* Razor-Thin Citron-Lime Reading Progress Bar */}
      {selectedArticle && (
        <div
          role="progressbar"
          aria-label="Avanzamento lettura articolo"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(readingProgress * 100)}
          className={`fixed left-0 right-0 z-40 h-[2.5px] bg-black/5 dark:bg-white/10 overflow-hidden pointer-events-none transition-all duration-300 ios-spring-nav ${
            chromeHidden ? 'top-0' : 'top-[60px]'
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

      {/* Subtle Apple HIG Background Scale-Back Shell when a Modal Sheet is Open */}
      <div
        className={`flex-1 flex flex-col origin-top transition-all duration-300 ios-spring-nav ${
          anySheetOpen ? 'scale-[0.98] opacity-90' : 'scale-100 opacity-100'
        }`}
      >
        {/* Sticky Specular Liquid Glass Top Navigation Bar */}
        <header
          className={`sticky top-0 z-30 liquid-glass-bar pt-safe transition-all duration-300 ios-spring-nav ${
            chromeHidden
              ? '-translate-y-full opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100'
          }`}
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-[60px] flex items-center justify-between gap-3">
            {/* Left: Citron-Lime Quote-Marks Squircle + Fonte Aperta Wordmark */}
            <MastheadLogo onClick={() => navigateToTab('prima-pagina')} />

            {/* Right: 44x44pt Liquid Glass Spotlight Search + Light/Dark Theme Toggle */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                aria-label="Cerca su Fonte Aperta"
                title="Cerca notizie, città o autori (⌘K)"
                className="w-[44px] h-[44px] rounded-full liquid-glass-control text-[#111111] dark:text-[#F5F5F5] hover:opacity-90 active:scale-[0.97] ios-spring-nav transition-all duration-150 inline-flex items-center justify-center cursor-pointer"
              >
                <Search className="w-[20px] h-[20px]" strokeWidth={1.85} />
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? 'Passa alla modalità chiara' : 'Passa alla modalità scura'}
                aria-pressed={isDark}
                title={isDark ? 'Modalità chiara' : 'Modalità scura'}
                className="w-[44px] h-[44px] rounded-full liquid-glass-control text-[#111111] dark:text-[#BEF264] hover:opacity-90 active:scale-[0.97] ios-spring-nav transition-all duration-150 inline-flex items-center justify-center cursor-pointer"
              >
                {isDark ? (
                  <ThemeSunIcon className="w-[20px] h-[20px]" />
                ) : (
                  <ThemeMoonIcon className="w-[20px] h-[20px]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 pb-24 sm:pb-28">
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
              onRequestEdit={handleStartEditArticle}
              onRequestDelete={setArticleToDelete}
            />
          ) : activeTab === 'prima-pagina' ? (
            <FeedView
              articles={articles}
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
          ) : (
            <SearchSavedView
              articles={articles}
              myArticles={myArticles}
              myArticlesLoading={myArticlesLoading}
              savedIds={savedIds}
              dossiers={dossiers}
              readHistory={readHistory}
              sourceVotesCount={Object.keys(sourceVotes).length}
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
              onRequestEditArticle={handleStartEditArticle}
              onRequestDeleteArticle={setArticleToDelete}
              onLogout={() => void handleLogout()}
              onRequestWrite={() => navigateToTab('scrivi')}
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
      </div>

      {/* Subtle Bottom Scroll-Edge Fade beneath the Floating Liquid Glass Dock */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 left-0 right-0 h-20 z-30 bottom-scroll-edge-fade"
      />

      {/* Adaptive iOS 26/27 Scroll-Minimizing 3-Icon Floating Liquid Glass Dock with Sliding Capsule */}
      <div
        className={`fixed bottom-3.5 left-0 right-0 z-40 pb-safe flex justify-center pointer-events-none transition-all duration-300 ios-spring-nav ${
          chromeHidden
            ? 'translate-y-28 opacity-0'
            : dockCondensed
            ? 'translate-y-1.5 scale-[0.88] opacity-92'
            : 'translate-y-0 scale-100 opacity-100'
        }`}
      >
        <nav
          aria-label="Navigazione principale"
          onMouseEnter={() => {
            if (dockCondensed) setDockCondensed(false);
          }}
          className="relative p-1.5 rounded-full liquid-glass-dock pointer-events-auto grid grid-cols-3 items-center"
        >
          {/* Hardware-Accelerated Sliding Citron-Lime Active Capsule */}
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[54px] rounded-full bg-[#BEF264] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.65),0_4px_14px_rgba(190,242,100,0.3)] transition-all duration-300 ios-spring-capsule ${
              activeDockIndex >= 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
            }`}
            style={{
              transform: `translate3d(${Math.max(0, activeDockIndex) * 54}px, 0, 0)`,
            }}
          />

          <button
            type="button"
            onClick={() => navigateToTab('prima-pagina')}
            aria-label="Prima Pagina"
            title="Prima Pagina"
            aria-current={isHomeActive ? 'page' : undefined}
            className={`relative z-10 w-[54px] h-[44px] rounded-full flex items-center justify-center active:scale-[0.97] transition-all duration-200 ios-spring-nav cursor-pointer ${
              isHomeActive
                ? 'text-[#111111] [--dock-cutout:#BEF264]'
                : 'text-[#111111] dark:text-[#F5F5F5] opacity-70 hover:opacity-100'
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
            className={`relative z-10 w-[54px] h-[44px] rounded-full flex items-center justify-center active:scale-[0.97] transition-all duration-200 ios-spring-nav cursor-pointer ${
              isWriteActive
                ? 'text-[#111111] [--dock-cutout:#BEF264]'
                : 'text-[#111111] dark:text-[#F5F5F5] opacity-70 hover:opacity-100'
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
            className={`relative z-10 w-[54px] h-[44px] rounded-full flex items-center justify-center active:scale-[0.97] transition-all duration-200 ios-spring-nav cursor-pointer ${
              isProfileActive
                ? 'text-[#111111] [--dock-cutout:#BEF264]'
                : 'text-[#111111] dark:text-[#F5F5F5] opacity-70 hover:opacity-100'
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

      {/* Shared Dossier Viewer Modal (when opened via #dossier-... link) */}
      {sharedDossier && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="shared-dossier-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/45 backdrop-blur-md ios-backdrop-enter"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setSharedDossier(null);
              window.history.replaceState(null, '', window.location.pathname);
            }
          }}
        >
          <div className="w-full sm:max-w-lg max-h-[85dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet ios-sheet-enter overflow-hidden pb-safe">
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
        onAddLocations={addLocations}
        onToggleLocationEmailAlert={toggleLocationEmailAlert}
        onToggleTopic={toggleTopic}
        onToggleFollowAuthor={toggleFollowAuthor}
        onSaveAndClose={handleSavePreferencesAndClose}
        onClose={() => setPrefsModalOpen(false)}
      />

      {/* Native iOS Bottom Sheet: Edit Profile Avatar & Bio */}
      <EditProfileModal
        open={editProfileOpen}
        user={currentUser}
        onSave={updateCurrentUserProfile}
        onClose={() => setEditProfileOpen(false)}
      />

      {/* Native iOS Confirmation Sheet: Permanently Delete Own Article */}
      <DeleteArticleModal
        article={articleToDelete}
        onConfirm={handleConfirmDeleteArticle}
        onClose={() => setArticleToDelete(null)}
      />

      {/* Liquid Glass Confirmation Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-[72px] left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full liquid-glass-sheet shadow-xl inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] ios-sheet-enter"
        >
          <span className="w-5 h-5 rounded-full bg-[#BEF264] text-[#111111] inline-flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" strokeWidth={2.75} />
          </span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
