import { useEffect, useMemo, useState } from 'react';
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
import { useTheme } from './hooks/useTheme';
import { FeedFilter, NavTab, NewArticleDraft, UserAccount } from './types';
import { getInitials } from './utils/dateUtils';
import { FeedView } from './components/FeedView';
import { ArticleReaderView } from './components/ArticleReaderView';
import { ArticleEditorView } from './components/ArticleEditorView';
import { SearchSavedView } from './components/SearchSavedView';
import { AuthModal } from './components/AuthModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const {
    articles,
    upvotedIds,
    savedIds,
    storageWarning,
    toggleUseful,
    toggleSaved,
    addComment,
    publishArticle,
    resetDemoEdition,
  } = useArchiveStore();

  const { currentUser, login, register, loginDemo, logout, resetAuthDemo } = useAuthStore();
  const { isDark, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<NavTab>('prima-pagina');
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('tutti');
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null);
  const [activeTag, setActiveTag] = useState<string>('TUTTI');

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState('Accedi per pubblicare su Fonte Aperta');
  const [pendingAction, setPendingAction] = useState<'write' | null>(null);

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
    setActiveTab(tab);
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname);
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const openArticle = (articleId: string) => {
    setSelectedArticleId(articleId);
    window.history.replaceState(null, '', `#articolo-${articleId}`);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleSelectTagAndHome = (tag: string) => {
    setActiveTag(tag);
    setFeedFilter('tutti');
    setSelectedArticleId(null);
    setActiveTab('prima-pagina');
    window.history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleAuthSuccess = (_user: UserAccount) => {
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
    setFeedFilter('tutti');
    setActiveTab('prima-pagina');
    openArticle(created.id);
  };

  const handleResetDemo = () => {
    resetDemoEdition();
    resetAuthDemo();
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F5F5F7] dark:bg-[#000000] text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors">
      <OfflineIndicator />

      {storageWarning && (
        <div
          role="alert"
          className="bg-[#FF3B30] text-white px-4 py-2 text-xs font-medium text-center"
        >
          {storageWarning}
        </div>
      )}

      {/* Sticky Liquid Glass Top Navigation Bar */}
      <header className="sticky top-0 z-30 backdrop-blur-2xl bg-white/75 dark:bg-[#161618]/75 border-b border-black/5 dark:border-white/10 pt-safe">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4 sm:gap-8">
          {/* Brand Logo */}
          <button
            type="button"
            onClick={() => navigateToTab('prima-pagina')}
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer group"
          >
            <span className="w-8 h-8 rounded-xl bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] flex items-center justify-center shadow-sm transition-transform group-active:scale-95">
              <Newspaper className="w-4 h-4" strokeWidth={2} />
            </span>
            <span className="text-base sm:text-[17px] font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
              Fonte Aperta
            </span>
          </button>

          {/* Desktop Navigation Links */}
          <nav
            aria-label="Navigazione principale"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            <button
              type="button"
              onClick={() => navigateToTab('prima-pagina')}
              className={`min-h-[40px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'prima-pagina' && !selectedArticle
                  ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Prima Pagina
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('esplora')}
              className={`min-h-[40px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'esplora' && !selectedArticle
                  ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              Esplora
            </button>

            <button
              type="button"
              onClick={() => navigateToTab('profilo')}
              className={`min-h-[40px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                activeTab === 'profilo' && !selectedArticle
                  ? 'text-[#007AFF] dark:text-[#0A84FF] font-semibold'
                  : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
              }`}
            >
              {currentUser ? currentUser.name.split(' ')[0] : 'Profilo'}
            </button>
          </nav>

          {/* Right Controls: iOS Sun/Moon Glass Pill + Desktop Scrivi CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Passa alla modalità chiara' : 'Passa alla modalità scura'}
              aria-pressed={isDark}
              className="min-h-[38px] px-3 rounded-full bg-black/5 dark:bg-white/10 border border-white/40 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-black/10 dark:hover:bg-white/15 transition-colors inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer whitespace-nowrap"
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

            <button
              type="button"
              onClick={() => navigateToTab('scrivi')}
              className={`hidden md:inline-flex items-center gap-1.5 min-h-[38px] px-4 rounded-full text-sm font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-sm ${
                activeTab === 'scrivi' && !selectedArticle
                  ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                  : 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] hover:opacity-90'
              }`}
            >
              <PenSquare className="w-3.5 h-3.5" />
              <span>Scrivi</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-28 md:pb-12">
        {selectedArticle ? (
          <ArticleReaderView
            article={selectedArticle}
            currentUser={currentUser}
            isUpvoted={upvotedIds.includes(selectedArticle.id)}
            isSaved={savedIds.includes(selectedArticle.id)}
            onBack={() => {
              setSelectedArticleId(null);
              window.history.replaceState(null, '', window.location.pathname);
            }}
            onSelectTag={handleSelectTagAndHome}
            onToggleUseful={toggleUseful}
            onToggleSaved={toggleSaved}
            onAddComment={addComment}
            onRequireAuth={(reason) => openAuthFor(reason, null)}
          />
        ) : activeTab === 'prima-pagina' ? (
          <FeedView
            articles={articles}
            feedFilter={feedFilter}
            onSelectFilter={setFeedFilter}
            activeTag={activeTag}
            onSelectTag={setActiveTag}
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
            onOpenArticle={openArticle}
            onToggleSaved={toggleSaved}
            onSelectTagInFeed={handleSelectTagAndHome}
            onRequestAuth={(reason) => openAuthFor(reason ?? 'Accedi a Fonte Aperta', null)}
            onLoginDemo={() => {
              loginDemo();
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
            onOpenArticle={openArticle}
            onToggleSaved={toggleSaved}
            onSelectTagInFeed={handleSelectTagAndHome}
            onRequestAuth={(reason) => openAuthFor(reason ?? 'Accedi a Fonte Aperta', null)}
            onLoginDemo={() => {
              loginDemo();
            }}
            onLogout={logout}
            onRequestWrite={() => navigateToTab('scrivi')}
            onResetDemo={handleResetDemo}
            onGoHome={() => navigateToTab('prima-pagina')}
          />
        )}
      </main>

      {/* Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-black/5 dark:border-white/10 bg-white/50 dark:bg-[#161618]/50 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 lg:px-8 py-5 flex items-center justify-between gap-4 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">Fonte Aperta</span>
            <span aria-hidden="true">·</span>
            <span>Quotidiano digitale collaborativo · Senza pubblicità · Senza paywall</span>
          </div>

          <div className="flex items-center gap-4">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => navigateToTab('profilo')}
              className="hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
            >
              Profilo e edizione locale
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Pill-Shaped iOS Liquid Glass Bottom Dock (Mobile) */}
      <div className="md:hidden fixed bottom-3 left-3 right-3 z-40 pb-safe pointer-events-none">
        <nav
          aria-label="Navigazione mobile"
          className="max-w-md mx-auto liquid-glass-dock rounded-full p-1.5 pointer-events-auto"
        >
          <div className="grid grid-cols-4 items-center gap-1">
            <button
              type="button"
              onClick={() => navigateToTab('prima-pagina')}
              aria-current={activeTab === 'prima-pagina' && !selectedArticle ? 'page' : undefined}
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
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
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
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
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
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
              className={`min-h-[48px] rounded-full flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                activeTab === 'profilo' && !selectedArticle
                  ? 'bg-[#007AFF]/14 dark:bg-[#0A84FF]/22 text-[#007AFF] dark:text-[#0A84FF]'
                  : 'text-[#6E6E73] dark:text-[#8E8E93]'
              }`}
            >
              {currentUser ? (
                <span className="w-[20px] h-[20px] rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-[9px] font-bold flex items-center justify-center">
                  {getInitials(currentUser.name)}
                </span>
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

      {/* Liquid Glass Auth Modal */}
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
        onSuccess={handleAuthSuccess}
      />
    </div>
  );
}
