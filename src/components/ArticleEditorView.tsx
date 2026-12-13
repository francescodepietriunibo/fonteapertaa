import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  BarChart3,
  Camera,
  Check,
  Clock,
  FileText,
  Link2,
  ListChecks,
  Loader2,
  MapPin,
  Plus,
  Radio,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import {
  GlobalMarketSearchResult,
  extractTickersFromText,
  normalizeCustomTickerInput,
  registerDynamicMarketAsset,
  resolveOrCreateMarketAsset,
  searchGlobalMarketSymbols,
} from '../services/marketDataService';
import {
  Article,
  ArticleFormat,
  ArticleSection,
  CoAuthorInfo,
  FactRow,
  LOCAL_TAGS,
  NewArticleDraft,
  PrimarySource,
  TOPIC_TAGS,
  UserAccount,
} from '../types';
import { estimateReadingMinutes } from '../utils/dateUtils';
import { compressImageFile } from '../utils/imageUtils';
import {
  hasLiveTag,
  isLiveTagLabel,
  sanitizeTagList,
  stripHashPrefix,
  withLiveTag,
  withoutLiveTag,
} from '../utils/tagUtils';
import { RoleBadge, canPublishDirectly } from './RoleBadge';
import { Button, IconButton } from './Button';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';
import {
  isSafeHttpUrl,
  isSupabaseConfigured,
  normalizeHttpUrl,
  uploadArticleSectionImageToSupabase,
} from '../lib/supabase';

interface ArticleEditorViewProps {
  currentUser: UserAccount;
  registeredUsers: UserAccount[];
  editingArticle?: Article | null;
  onPublish: (draft: NewArticleDraft) => void | Promise<void>;
  onSaveEdit?: (article: Article, draft: NewArticleDraft) => void | Promise<void>;
  onCancel: () => void;
}

interface AutoResizeTextareaProps
  extends Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  minHeightPx?: number;
}

const AutoResizeTextarea: React.FC<AutoResizeTextareaProps> = ({
  value,
  onChange,
  minHeightPx = 160,
  className = '',
  ...rest
}) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(minHeightPx, el.scrollHeight)}px`;
  }, [value, minHeightPx]);

  return (
    <textarea
      ref={ref}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={className}
      {...rest}
    />
  );
};

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export const ArticleEditorView: React.FC<ArticleEditorViewProps> = ({
  currentUser,
  registeredUsers,
  editingArticle = null,
  onPublish,
  onSaveEdit,
  onCancel,
}) => {
  const isEditMode = Boolean(editingArticle);

  const initialIsLive = Boolean(
    editingArticle?.isLive || hasLiveTag(editingArticle?.tags)
  );
  const [format, setFormat] = useState<ArticleFormat>(
    editingArticle?.format ?? (initialIsLive ? 'flash' : 'deep-dive')
  );
  const [isLive, setIsLive] = useState(initialIsLive);
  const [title, setTitle] = useState(editingArticle?.title ?? '');
  const [summary, setSummary] = useState(editingArticle?.summary ?? '');

  const [coAuthor, setCoAuthor] = useState<CoAuthorInfo | null>(editingArticle?.coAuthor ?? null);
  const [showCoAuthorPicker, setShowCoAuthorPicker] = useState(false);
  const [coAuthorQuery, setCoAuthorQuery] = useState('');

  const [coverImage, setCoverImage] = useState(editingArticle?.coverImage ?? '');
  const [coverCaption, setCoverCaption] = useState(editingArticle?.coverCaption ?? '');
  const [coverMeta, setCoverMeta] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);
  const [coverUrlDraft, setCoverUrlDraft] = useState('');
  const [coverError, setCoverError] = useState<string | null>(null);

  const [galleryImages, setGalleryImages] = useState<string[]>(() =>
    Array.isArray(editingArticle?.galleryImages) ? [...editingArticle.galleryImages] : []
  );
  const [sectionUrlDrafts, setSectionUrlDrafts] = useState<Record<string, string>>({});

  const initialFactRows =
    editingArticle?.keyData?.rows && editingArticle.keyData.rows.length > 0
      ? editingArticle.keyData.rows
      : editingArticle?.facts && editingArticle.facts.length > 0
      ? editingArticle.facts
      : [];

  const [showFactsBuilder, setShowFactsBuilder] = useState(initialFactRows.length > 0);
  const [keyDataTitle, setKeyDataTitle] = useState(editingArticle?.keyData?.title ?? '');
  const [facts, setFacts] = useState<FactRow[]>(
    initialFactRows.length > 0
      ? initialFactRows.map((f) => ({ ...f }))
      : [
          { id: makeId('fact'), key: '', value: '' },
          { id: makeId('fact'), key: '', value: '' },
        ]
  );

  const [showSourcesBuilder, setShowSourcesBuilder] = useState(
    Boolean(editingArticle?.sources && editingArticle.sources.length > 0)
  );
  const [sources, setSources] = useState<PrimarySource[]>(
    editingArticle?.sources && editingArticle.sources.length > 0
      ? editingArticle.sources.map((s) => ({ ...s }))
      : [{ id: makeId('src'), label: '', url: '' }]
  );

  const [showPollBuilder, setShowPollBuilder] = useState(Boolean(editingArticle?.poll));
  const [pollQuestion, setPollQuestion] = useState(editingArticle?.poll?.question ?? '');
  const [pollOptions, setPollOptions] = useState<{ id: string; label: string; votes?: number }[]>(
    editingArticle?.poll && editingArticle.poll.options.length >= 2
      ? editingArticle.poll.options.slice(0, 4).map((o) => ({
          id: o.id,
          label: o.label,
          votes: o.votes,
        }))
      : [
          { id: makeId('opt'), label: '' },
          { id: makeId('opt'), label: '' },
        ]
  );

  const [showMarketPicker, setShowMarketPicker] = useState(
    Boolean(
      editingArticle?.marketTicker ||
        (editingArticle?.marketTickers && editingArticle.marketTickers.length > 0)
    )
  );
  const [marketTickerSymbol, setMarketTickerSymbol] = useState(
    editingArticle?.marketTicker?.symbol ?? ''
  );
  const [marketTickerName, setMarketTickerName] = useState(
    editingArticle?.marketTicker?.name ?? ''
  );
  const [marketTickerPrice, setMarketTickerPrice] = useState(
    editingArticle?.marketTicker?.price ?? ''
  );
  const [marketTickerChange, setMarketTickerChange] = useState(
    editingArticle?.marketTicker?.changePercent ?? ''
  );
  const [marketQuery, setMarketQuery] = useState('');
  const [marketSearchResults, setMarketSearchResults] = useState<GlobalMarketSearchResult[]>([]);
  const [marketSearching, setMarketSearching] = useState(false);
  const [marketSearchSettled, setMarketSearchSettled] = useState(false);
  const [marketSearchUnavailable, setMarketSearchUnavailable] = useState(false);
  const [attachedTickers, setAttachedTickers] = useState<string[]>(
    editingArticle?.marketTickers ? [...editingArticle.marketTickers] : []
  );

  const [sections, setSections] = useState<ArticleSection[]>(
    editingArticle?.sections && editingArticle.sections.length > 0
      ? editingArticle.sections.map((s) => {
          const resolvedImg = s.imageUrl || s.image_url || undefined;
          return {
            ...s,
            imageUrl: resolvedImg,
            image_url: resolvedImg,
          };
        })
      : [
          {
            id: makeId('sec'),
            heading: '',
            content: '',
          },
        ]
  );

  const [sectionUploadingMap, setSectionUploadingMap] = useState<Record<string, boolean>>({});
  const [sectionErrors, setSectionErrors] = useState<Record<string, string>>({});
  const [sectionUrlOpenMap, setSectionUrlOpenMap] = useState<Record<string, boolean>>({});
  const [tags, setTags] = useState<string[]>(() => {
    const cleaned = sanitizeTagList(editingArticle?.tags ?? []);
    const base = cleaned.length > 0 ? cleaned : ['Attualità'];
    return initialIsLive ? withLiveTag(base) : base;
  });
  const [customTagInput, setCustomTagInput] = useState('');
  const [localTags, setLocalTags] = useState<string[]>(() => {
    const cleaned = sanitizeTagList(editingArticle?.localTags ?? []);
    return cleaned.length > 0 ? cleaned : ['Italia'];
  });
  const [customLocalInput, setCustomLocalInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);

  // Sync form fields if editingArticle changes while editor stays mounted
  useEffect(() => {
    setFormError(null);
    if (editingArticle) {
      const editIsLive = Boolean(
        editingArticle.isLive || hasLiveTag(editingArticle.tags)
      );
      setFormat(editIsLive ? 'flash' : editingArticle.format);
      setIsLive(editIsLive);
      setTitle(editingArticle.title);
      setSummary(editingArticle.summary);
      setCoAuthor(editingArticle.coAuthor ?? null);
      setCoverImage(editingArticle.coverImage ?? '');
      setCoverCaption(editingArticle.coverCaption ?? '');
      setCoverMeta(null);
      setShowCoverUrlInput(false);
      setCoverUrlDraft('');
      setCoverError(null);
      setGalleryImages(
        Array.isArray(editingArticle.galleryImages) ? [...editingArticle.galleryImages] : []
      );
      setSectionUrlDrafts({});
      const editFactRows =
        editingArticle.keyData?.rows && editingArticle.keyData.rows.length > 0
          ? editingArticle.keyData.rows
          : editingArticle.facts && editingArticle.facts.length > 0
          ? editingArticle.facts
          : [];
      setShowFactsBuilder(editFactRows.length > 0);
      setKeyDataTitle(editingArticle.keyData?.title ?? '');
      setFacts(
        editFactRows.length > 0
          ? editFactRows.map((f) => ({ ...f }))
          : [
              { id: makeId('fact'), key: '', value: '' },
              { id: makeId('fact'), key: '', value: '' },
            ]
      );
      setShowSourcesBuilder(Boolean(editingArticle.sources && editingArticle.sources.length > 0));
      setSources(
        editingArticle.sources && editingArticle.sources.length > 0
          ? editingArticle.sources.map((s) => ({ ...s }))
          : [{ id: makeId('src'), label: '', url: '' }]
      );
      setShowPollBuilder(Boolean(editingArticle.poll));
      setPollQuestion(editingArticle.poll?.question ?? '');
      setPollOptions(
        editingArticle.poll && editingArticle.poll.options.length >= 2
          ? editingArticle.poll.options.slice(0, 4).map((o) => ({
              id: o.id,
              label: o.label,
              votes: o.votes,
            }))
          : [
              { id: makeId('opt'), label: '' },
              { id: makeId('opt'), label: '' },
            ]
      );
      setShowMarketPicker(
        Boolean(
          editingArticle.marketTicker ||
            (editingArticle.marketTickers && editingArticle.marketTickers.length > 0)
        )
      );
      setMarketTickerSymbol(editingArticle.marketTicker?.symbol ?? '');
      setMarketTickerName(editingArticle.marketTicker?.name ?? '');
      setMarketTickerPrice(editingArticle.marketTicker?.price ?? '');
      setMarketTickerChange(editingArticle.marketTicker?.changePercent ?? '');
      setAttachedTickers(
        editingArticle.marketTickers ? [...editingArticle.marketTickers] : []
      );
      setSections(
        editingArticle.sections.length > 0
          ? editingArticle.sections.map((s) => {
              const resolvedImg = s.imageUrl || s.image_url || undefined;
              return {
                ...s,
                imageUrl: resolvedImg,
                image_url: resolvedImg,
              };
            })
          : [{ id: makeId('sec'), heading: '', content: '' }]
      );
      setSectionUploadingMap({});
      setSectionErrors({});
      setSectionUrlOpenMap({});
      const cleanedEditTags = sanitizeTagList(editingArticle.tags);
      const cleanedEditLocal = sanitizeTagList(editingArticle.localTags);
      const baseEditTags = cleanedEditTags.length > 0 ? cleanedEditTags : ['Attualità'];
      setTags(editIsLive ? withLiveTag(baseEditTags) : baseEditTags);
      setLocalTags(cleanedEditLocal.length > 0 ? cleanedEditLocal : ['Italia']);
    } else {
      setFormat('deep-dive');
      setIsLive(false);
      setTitle('');
      setSummary('');
      setCoAuthor(null);
      setCoverImage('');
      setCoverCaption('');
      setCoverMeta(null);
      setShowCoverUrlInput(false);
      setCoverUrlDraft('');
      setCoverError(null);
      setGalleryImages([]);
      setSectionUrlDrafts({});
      setSectionUploadingMap({});
      setSectionErrors({});
      setSectionUrlOpenMap({});
      setShowFactsBuilder(false);
      setKeyDataTitle('');
      setFacts([
        { id: makeId('fact'), key: '', value: '' },
        { id: makeId('fact'), key: '', value: '' },
      ]);
      setShowSourcesBuilder(false);
      setSources([{ id: makeId('src'), label: '', url: '' }]);
      setShowPollBuilder(false);
      setPollQuestion('');
      setPollOptions([
        { id: makeId('opt'), label: '' },
        { id: makeId('opt'), label: '' },
      ]);
      setShowMarketPicker(false);
      setMarketTickerSymbol('');
      setMarketTickerName('');
      setMarketTickerPrice('');
      setMarketTickerChange('');
      setAttachedTickers([]);
      setSections([{ id: makeId('sec'), heading: '', content: '' }]);
      setTags(['Attualità']);
      setLocalTags(['Italia']);
    }
  }, [editingArticle?.id]);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const sectionFileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const factsSectionRef = useRef<HTMLElement | null>(null);
  const sourcesSectionRef = useRef<HTMLElement | null>(null);
  const pollSectionRef = useRef<HTMLElement | null>(null);
  const marketSectionRef = useRef<HTMLElement | null>(null);

  const detectedInlineTickers = useMemo(() => {
    const combined = [
      summary,
      ...sections.map((s) => `${s.heading ?? ''} ${s.content}`),
    ].join(' ');
    return extractTickersFromText(combined);
  }, [summary, sections]);

  const allSelectedTickers = useMemo(() => {
    const merged = new Set<string>(attachedTickers);
    detectedInlineTickers.forEach((code) => merged.add(code));
    return Array.from(merged);
  }, [attachedTickers, detectedInlineTickers]);

  // Debounced (300ms) dynamic global financial search (Twelve Data -> Yahoo Finance fallback)
  useEffect(() => {
    const trimmed = marketQuery.trim();
    if (!showMarketPicker || !trimmed) {
      setMarketSearchResults([]);
      setMarketSearching(false);
      setMarketSearchSettled(false);
      setMarketSearchUnavailable(false);
      return;
    }

    const abortController = new AbortController();
    setMarketSearching(true);
    setMarketSearchSettled(false);
    setMarketSearchUnavailable(false);

    const timer = window.setTimeout(() => {
      void searchGlobalMarketSymbols(trimmed, abortController.signal)
        .then(({ results, providerUsed }) => {
          if (abortController.signal.aborted) return;
          setMarketSearchResults(results);
          setMarketSearchUnavailable(providerUsed === 'none' && results.length === 0);
          setMarketSearchSettled(true);
        })
        .catch(() => {
          if (abortController.signal.aborted) return;
          setMarketSearchResults([]);
          setMarketSearchUnavailable(true);
          setMarketSearchSettled(true);
        })
        .finally(() => {
          if (!abortController.signal.aborted) {
            setMarketSearching(false);
          }
        });
    }, 300);

    return () => {
      window.clearTimeout(timer);
      abortController.abort();
    };
  }, [marketQuery, showMarketPicker]);

  const availableCoAuthors = useMemo<CoAuthorInfo[]>(() => {
    const map = new Map<string, CoAuthorInfo>();
    registeredUsers.forEach((u) => {
      if (u.id === currentUser.id) return;
      map.set(u.id, {
        id: u.id,
        name: u.name,
        handle: u.handle,
        role: u.role,
        accountRole: u.accountRole,
        verified: u.verified,
        avatarUrl: u.avatarUrl,
        avatarGradient: u.avatarGradient,
      });
    });
    return Array.from(map.values());
  }, [registeredUsers, currentUser.id]);

  const filteredCoAuthors = useMemo(() => {
    const q = coAuthorQuery.trim().toLowerCase();
    if (!q) return availableCoAuthors;
    return availableCoAuthors.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.handle.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q)
    );
  }, [availableCoAuthors, coAuthorQuery]);

  // Real-time word count & estimated reading time across all sections
  const { totalWords, estimatedMinutes } = useMemo(() => {
    const combined = [
      title,
      summary,
      ...sections.map((s) => `${s.heading ?? ''} ${s.content}`),
    ]
      .join(' ')
      .trim();
    const words = combined ? combined.split(/\s+/).filter(Boolean).length : 0;
    const mins = words === 0 ? 1 : estimateReadingMinutes(combined);
    return { totalWords: words, estimatedMinutes: mins };
  }, [title, summary, sections]);

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    setCoverError(null);
    setFormError(null);
    try {
      const result = await compressImageFile(file, 1000, 0.8);
      setCoverImage(result.dataUrl);
      setCoverMeta(`${result.width}×${result.height}px · ${result.kb} KB`);
      setShowCoverUrlInput(false);
      setCoverUrlDraft('');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Errore durante la compressione dell’immagine.';
      setCoverError(msg);
      setFormError(msg);
    } finally {
      setCoverUploading(false);
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
    }
  };

  const handleApplyCoverUrl = () => {
    const trimmed = coverUrlDraft.trim();
    if (!trimmed) {
      setCoverError('Incolla un URL immagine valido (https://...) prima di applicare.');
      return;
    }
    if (!isSafeHttpUrl(trimmed)) {
      setCoverError('Inserisci un URL completo che inizi con https:// o http://.');
      return;
    }
    setCoverError(null);
    setCoverImage(trimmed);
    setCoverMeta(null);
    setCoverUrlDraft('');
    setShowCoverUrlInput(false);
  };

  const hasSectionUploading = Object.values(sectionUploadingMap).some(Boolean);
  const isAnyImageUploading = coverUploading || hasSectionUploading;

  const handleSectionFileChange = async (
    sectionId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSectionUploadingMap((prev) => ({ ...prev, [sectionId]: true }));
    setSectionErrors((prev) => {
      const next = { ...prev };
      delete next[sectionId];
      return next;
    });
    setFormError(null);

    try {
      let resolvedPublicUrl: string;
      if (isSupabaseConfigured) {
        resolvedPublicUrl = await uploadArticleSectionImageToSupabase(
          currentUser.id,
          sectionId,
          file
        );
      } else {
        const result = await compressImageFile(file, 1200, 0.82);
        resolvedPublicUrl = result.dataUrl;
      }

      setSections((prev) =>
        prev.map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                imageUrl: resolvedPublicUrl,
                image_url: resolvedPublicUrl,
              }
            : sec
        )
      );
      setSectionUrlOpenMap((prev) => ({ ...prev, [sectionId]: false }));
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Errore nel caricamento dell’immagine della sezione.';
      setSectionErrors((prev) => ({ ...prev, [sectionId]: message }));
      setFormError(message);
    } finally {
      setSectionUploadingMap((prev) => {
        const next = { ...prev };
        delete next[sectionId];
        return next;
      });
      const inputEl = sectionFileInputRefs.current[sectionId];
      if (inputEl) inputEl.value = '';
    }
  };

  const handleApplySectionImageUrl = (sectionId: string) => {
    const draft = (sectionUrlDrafts[sectionId] ?? '').trim();
    if (!draft) {
      setSectionErrors((prev) => ({
        ...prev,
        [sectionId]: 'Incolla un URL immagine valido (https://...) per questa sezione.',
      }));
      return;
    }
    if (!isSafeHttpUrl(draft)) {
      setSectionErrors((prev) => ({
        ...prev,
        [sectionId]: 'URL immagine non valido: deve iniziare con https:// o http://.',
      }));
      return;
    }
    setSectionErrors((prev) => {
      const next = { ...prev };
      delete next[sectionId];
      return next;
    });
    setFormError(null);
    updateSection(sectionId, { imageUrl: draft, image_url: draft });
    setSectionUrlDrafts((prev) => {
      const next = { ...prev };
      delete next[sectionId];
      return next;
    });
    setSectionUrlOpenMap((prev) => ({ ...prev, [sectionId]: false }));
  };

  const addFactRow = () => {
    setFacts((prev) => [...prev, { id: makeId('fact'), key: '', value: '' }]);
  };

  const updateFactRow = (id: string, field: 'key' | 'value', val: string) => {
    setFacts((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: val } : row)));
  };

  const removeFactRow = (id: string) => {
    setFacts((prev) => prev.filter((row) => row.id !== id));
  };

  const addSourceRow = () => {
    setSources((prev) => [...prev, { id: makeId('src'), label: '', url: '' }]);
  };

  const updateSourceRow = (id: string, field: 'label' | 'url', val: string) => {
    setSources((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: val } : row)));
  };

  const removeSourceRow = (id: string) => {
    setSources((prev) => prev.filter((row) => row.id !== id));
  };

  const addSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: makeId('sec'),
        heading: '',
        content: '',
      },
    ]);
  };

  const handleToolbarAddSource = () => {
    if (!showSourcesBuilder) {
      setShowSourcesBuilder(true);
      if (sources.length === 0) {
        setSources([{ id: makeId('src'), label: '', url: '' }]);
      }
    } else {
      addSourceRow();
    }
    window.setTimeout(() => {
      sourcesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleToolbarToggleFacts = () => {
    if (!showFactsBuilder) {
      setShowFactsBuilder(true);
      if (facts.length === 0) {
        setFacts([
          { id: makeId('fact'), key: '', value: '' },
          { id: makeId('fact'), key: '', value: '' },
        ]);
      }
      window.setTimeout(() => {
        factsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } else {
      factsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleRemoveFactsTable = () => {
    setShowFactsBuilder(false);
    setKeyDataTitle('');
    setFacts([
      { id: makeId('fact'), key: '', value: '' },
      { id: makeId('fact'), key: '', value: '' },
    ]);
  };

  const handleRemoveSourcesBlock = () => {
    setShowSourcesBuilder(false);
    setSources([{ id: makeId('src'), label: '', url: '' }]);
  };

  const handleToolbarTogglePoll = () => {
    if (!showPollBuilder) {
      setShowPollBuilder(true);
      if (pollOptions.length < 2) {
        setPollOptions([
          { id: makeId('opt'), label: '' },
          { id: makeId('opt'), label: '' },
        ]);
      }
      window.setTimeout(() => {
        pollSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } else {
      pollSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleRemovePoll = () => {
    setShowPollBuilder(false);
    setPollQuestion('');
    setPollOptions([
      { id: makeId('opt'), label: '' },
      { id: makeId('opt'), label: '' },
    ]);
  };

  const addPollOption = () => {
    if (pollOptions.length >= 4) return;
    setPollOptions((prev) => [...prev, { id: makeId('opt'), label: '' }]);
  };

  const updatePollOption = (id: string, label: string) => {
    setPollOptions((prev) => prev.map((opt) => (opt.id === id ? { ...opt, label } : opt)));
  };

  const removePollOption = (id: string) => {
    if (pollOptions.length <= 2) return;
    setPollOptions((prev) => prev.filter((opt) => opt.id !== id));
  };

  const handleToolbarToggleMarket = () => {
    if (!showMarketPicker) {
      setShowMarketPicker(true);
      window.setTimeout(() => {
        marketSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    } else {
      marketSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };

  const handleRemoveMarketCard = () => {
    setShowMarketPicker(false);
    setMarketTickerSymbol('');
    setMarketTickerName('');
    setMarketTickerPrice('');
    setMarketTickerChange('');
    setMarketQuery('');
    setAttachedTickers([]);
  };

  const toggleAttachedTicker = (code: string) => {
    const normalized = code.trim().replace(/^\$+/, '').toUpperCase();
    if (!normalized) return;
    setAttachedTickers((prev) =>
      prev.includes(normalized)
        ? prev.filter((c) => c !== normalized)
        : [...prev, normalized]
    );
  };

  const handleSelectSearchTicker = (result: GlobalMarketSearchResult) => {
    const asset = registerDynamicMarketAsset(result);
    setMarketTickerSymbol(asset.exchangeSymbol || result.symbol.toUpperCase());
    setMarketTickerName(result.name || asset.name);
    setAttachedTickers((prev) => (prev.includes(asset.code) ? prev : [...prev, asset.code]));
    setMarketQuery('');
  };

  const handleAttachManualTicker = () => {
    const manualSymbol = normalizeCustomTickerInput(marketQuery);
    if (!manualSymbol) return;
    const asset = resolveOrCreateMarketAsset(manualSymbol);
    const code = asset?.code ?? manualSymbol;
    setMarketTickerSymbol(code);
    if (!marketTickerName.trim()) {
      setMarketTickerName(asset?.name ?? code);
    }
    setAttachedTickers((prev) => (prev.includes(code) ? prev : [...prev, code]));
    setMarketQuery('');
  };

  const insertTickerIntoDraft = (code: string, result?: GlobalMarketSearchResult) => {
    const resolvedCode = result
      ? registerDynamicMarketAsset(result).code
      : resolveOrCreateMarketAsset(code)?.code ?? normalizeCustomTickerInput(code);
    if (!resolvedCode) return;
    setAttachedTickers((prev) =>
      prev.includes(resolvedCode) ? prev : [...prev, resolvedCode]
    );
    setSections((prev) => {
      if (prev.length === 0) return prev;
      return prev.map((sec, idx) => {
        if (idx !== prev.length - 1) return sec;
        const spacer = sec.content && !sec.content.endsWith(' ') ? ' ' : '';
        return { ...sec, content: `${sec.content}${spacer}$${resolvedCode} ` };
      });
    });
  };

  const updateSection = (id: string, patch: Partial<ArticleSection>) => {
    setSections((prev) => prev.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)));
  };

  const moveSection = (index: number, direction: -1 | 1) => {
    setSections((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
  };

  const removeSection = (id: string) => {
    setSections((prev) => prev.filter((sec) => sec.id !== id));
  };

  const handleSetLiveMode = (nextLive: boolean) => {
    setIsLive(nextLive);
    setFormat(nextLive ? 'flash' : 'deep-dive');
    setTags((prev) => (nextLive ? withLiveTag(prev) : withoutLiveTag(prev)));
  };

  const toggleTag = (tag: string) => {
    if (isLiveTagLabel(tag)) {
      handleSetLiveMode(!isLive);
      return;
    }
    setTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      }
      return [...prev, tag];
    });
  };

  const addCustomTag = () => {
    const clean = stripHashPrefix(customTagInput).replace(/\s+/g, ' ');
    if (!clean) return;
    if (isLiveTagLabel(clean)) {
      handleSetLiveMode(true);
      setCustomTagInput('');
      return;
    }
    const compact = clean.replace(/\s+/g, '');
    const formatted = compact.charAt(0).toUpperCase() + compact.slice(1);
    if (!tags.some((t) => t.toLowerCase() === formatted.toLowerCase())) {
      setTags((prev) => [...prev, formatted]);
    }
    setCustomTagInput('');
  };

  const toggleLocalTag = (loc: string) => {
    setLocalTags((prev) => {
      const exists = prev.some((l) => l.toLowerCase() === loc.toLowerCase());
      if (exists) {
        return prev.filter((l) => l.toLowerCase() !== loc.toLowerCase());
      }
      return [...prev, loc];
    });
  };

  const addCustomLocalTag = () => {
    const clean = customLocalInput
      .trim()
      .replace(/^#+/, '')
      .replace(/\s+/g, '');
    if (!clean) return;
    const formatted = clean.charAt(0).toUpperCase() + clean.slice(1);
    if (!localTags.some((l) => l.toLowerCase() === formatted.toLowerCase())) {
      setLocalTags((prev) => [...prev, formatted]);
    }
    setCustomLocalInput('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (publishing) return;
    if (isAnyImageUploading) {
      setFormError('Caricamento immagini in corso: attendi il completamento prima di pubblicare.');
      return;
    }
    setFormError(null);

    if (!title.trim()) {
      setFormError('Inserisci il titolo dell’articolo prima di pubblicare.');
      return;
    }
    if (!summary.trim()) {
      setFormError('Inserisci un sottotitolo o sommario (lead) per la Prima Pagina.');
      return;
    }

    const validSections = sections
      .filter((s) => s.content.trim() || s.imageUrl?.trim() || s.image_url?.trim())
      .map((s) => {
        const resolvedUrl = (s.imageUrl ?? s.image_url ?? '').trim() || undefined;
        return {
          ...s,
          heading: s.heading?.trim() || undefined,
          imageUrl: resolvedUrl,
          image_url: resolvedUrl,
          imageCaption: s.imageCaption?.trim() || undefined,
        };
      });

    if (validSections.length === 0) {
      setFormError('Scrivi il testo dell’articolo prima di pubblicare.');
      return;
    }

    const cleanPollOptions = pollOptions
      .map((o) => ({ ...o, label: o.label.trim() }))
      .filter((o) => o.label.length > 0)
      .slice(0, 4);

    const pollPayload =
      showPollBuilder && pollQuestion.trim() && cleanPollOptions.length >= 2
        ? {
            question: pollQuestion.trim(),
            options: cleanPollOptions.map((o) => ({
              id: o.id,
              label: o.label,
              votes: o.votes ?? 0,
            })),
          }
        : undefined;

    const cleanFactRows = showFactsBuilder
      ? facts
          .map((r) => ({ ...r, key: r.key.trim(), value: r.value.trim() }))
          .filter((r) => Boolean(r.key && r.value))
      : [];

    const keyDataPayload =
      cleanFactRows.length > 0
        ? {
            ...(keyDataTitle.trim() ? { title: keyDataTitle.trim() } : {}),
            rows: cleanFactRows,
          }
        : undefined;

    const cleanSourcesPayload: PrimarySource[] = [];
    if (showSourcesBuilder) {
      for (const src of sources) {
        const cleanLabel = src.label.trim();
        const rawUrl = src.url.trim();
        if (!cleanLabel && !rawUrl) continue;
        const normalizedUrl = normalizeHttpUrl(rawUrl);
        if (!cleanLabel || !normalizedUrl) {
          setFormError(
            'Controlla le fonti verificate: inserisci sia il nome dell’ente sia un URL valido (es. https://www.istat.it).'
          );
          return;
        }
        cleanSourcesPayload.push({
          id: src.id,
          label: cleanLabel,
          url: normalizedUrl,
        });
      }
    }

    const cleanMarketSymbol = marketTickerSymbol.trim().replace(/^\$+/, '').toUpperCase();
    const cleanMarketName = marketTickerName.trim();
    const cleanMarketPrice = marketTickerPrice.trim();
    const cleanMarketChange = marketTickerChange.trim();
    const marketTickerPayload =
      showMarketPicker && (cleanMarketSymbol || cleanMarketName || cleanMarketPrice)
        ? {
            symbol: cleanMarketSymbol || cleanMarketName.toUpperCase().slice(0, 10),
            name: cleanMarketName || cleanMarketSymbol,
            price: cleanMarketPrice,
            changePercent: cleanMarketChange,
          }
        : undefined;

    const sanitizedTags = sanitizeTagList(tags);
    const finalTags = isLive
      ? withLiveTag(sanitizedTags.length > 0 ? sanitizedTags : ['Attualità'])
      : withoutLiveTag(sanitizedTags);

    const draftPayload: NewArticleDraft = {
      format: isLive ? 'flash' : format,
      isLive,
      title: title.trim(),
      summary: summary.trim(),
      coverImage: coverImage.trim(),
      coverCaption: coverCaption.trim() || title.trim(),
      galleryImages: galleryImages.filter((url) => Boolean(url && url.trim())),
      tags: finalTags.length > 0 ? finalTags : ['Attualità'],
      localTags: localTags.length > 0 ? localTags : ['Italia'],
      facts: cleanFactRows,
      keyData: keyDataPayload,
      sources: cleanSourcesPayload,
      sections: validSections,
      coAuthor: coAuthor ?? undefined,
      poll: pollPayload,
      marketTicker: marketTickerPayload,
      marketTickers: allSelectedTickers.length > 0 ? allSelectedTickers : undefined,
    };

    setPublishing(true);
    try {
      if (editingArticle && onSaveEdit) {
        await onSaveEdit(editingArticle, draftPayload);
      } else {
        await onPublish(draftPayload);
      }
    } catch (err: unknown) {
      const errObj = err as { message?: unknown; details?: unknown } | null;
      const realMessage =
        errObj && typeof errObj.message === 'string' && errObj.message.trim()
          ? errObj.message.trim()
          : err instanceof Error && err.message.trim()
          ? err.message.trim()
          : String(err || 'Errore sconosciuto durante la pubblicazione.');
      const realDetails =
        errObj && typeof errObj.details === 'string' && errObj.details.trim()
          ? errObj.details.trim()
          : '';
      setFormError(realDetails ? `${realMessage} — ${realDetails}` : realMessage);
    } finally {
      setPublishing(false);
    }
  };

  const customUserTags = useMemo(() => {
    const standardLower = new Set(TOPIC_TAGS.map((t) => t.toLowerCase()));
    return tags
      .map((t) => stripHashPrefix(t))
      .filter((t) => Boolean(t) && !isLiveTagLabel(t) && !standardLower.has(t.toLowerCase()));
  }, [tags]);

  const visibleTopicTagsCount = useMemo(
    () => tags.filter((t) => !isLiveTagLabel(stripHashPrefix(t))).length,
    [tags]
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-32 space-y-6"
    >
      {/* Sticky Top Action Bar: Author Identity, Single Primary Pubblica/Salva CTA + Annulla */}
      <div className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-3 bg-[#F6F6F4]/90 dark:bg-[#09090b]/90 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center -space-x-2 shrink-0">
              <UserAvatar
                name={currentUser.name}
                avatarUrl={currentUser.avatarUrl}
                avatarGradient={currentUser.avatarGradient}
                sizeClassName="w-8 h-8 ring-2 ring-[#F6F6F4] dark:ring-[#09090b]"
                textClassName="text-xs"
              />
              {coAuthor && (
                <UserAvatar
                  name={coAuthor.name}
                  avatarUrl={coAuthor.avatarUrl}
                  avatarGradient={coAuthor.avatarGradient}
                  sizeClassName="w-8 h-8 ring-2 ring-[#F6F6F4] dark:ring-[#09090b]"
                  textClassName="text-xs"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
                <span className="truncate">
                  {coAuthor ? `${currentUser.name} & ${coAuthor.name}` : currentUser.name}
                </span>
                <RoleBadge role={currentUser.accountRole} size="xs" />
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
                <span className="inline-flex items-center gap-1 whitespace-nowrap">
                  <Clock className="w-3 h-3" />
                  <span>~{estimatedMinutes} min</span>
                </span>
                {totalWords > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">
                      {totalWords} {totalWords === 1 ? 'parola' : 'parole'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" disabled={publishing} onClick={onCancel}>
              Annulla
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={publishing || isAnyImageUploading}
            >
              {publishing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isEditMode ? 'Salvataggio...' : 'Pubblicazione...'}</span>
                </>
              ) : isAnyImageUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Caricamento immagini in corso...</span>
                </>
              ) : (
                <span>
                  {isEditMode
                    ? 'Salva modifiche'
                    : !canPublishDirectly(currentUser.accountRole)
                    ? 'Invia'
                    : 'Pubblica'}
                </span>
              )}
            </Button>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-3.5 py-2.5 flex items-start justify-between gap-2 text-xs sm:text-sm font-medium text-[#EF4444]"
          >
            <span>{formError}</span>
            <button
              type="button"
              onClick={() => setFormError(null)}
              aria-label="Chiudi errore"
              className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer mt-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Collaborative Co-Author Selector Strip */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {coAuthor ? (
            <div className="inline-flex items-center gap-2 pl-2.5 pr-2 py-1 rounded-full bg-[#c4f82a]/20 border border-[#c4f82a]/40 text-xs font-semibold text-[#111111] dark:text-zinc-100">
              <span>Co-autore: {coAuthor.name}</span>
              <span className="text-[11px] font-medium opacity-70">{coAuthor.handle}</span>
              <button
                type="button"
                onClick={() => setCoAuthor(null)}
                aria-label={`Rimuovi co-autore ${coAuthor.name}`}
                className="w-5 h-5 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center hover:text-red-500 active:scale-[0.96] transition-all cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <Button
              variant="secondary"
              size="xs"
              onClick={() => setShowCoAuthorPicker((v) => !v)}
            >
              <UserPlus className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]" strokeWidth={2.25} />
              <span>+ Aggiungi Co-autore</span>
            </Button>
          )}
        </div>

        {showCoAuthorPicker && !coAuthor && (
          <div className="rounded-2xl liquid-glass p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="relative flex-1 flex items-center rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10">
                <Search className="w-3.5 h-3.5 text-[#666666] ml-3 shrink-0" />
                <input
                  type="text"
                  value={coAuthorQuery}
                  onChange={(e) => setCoAuthorQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="Cerca contributore per nome o @username..."
                  aria-label="Cerca co-autore"
                  className="w-full min-h-[38px] px-2.5 text-xs sm:text-sm bg-transparent text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none"
                />
              </div>
              <IconButton
                variant="secondary"
                size="sm"
                onClick={() => {
                  setShowCoAuthorPicker(false);
                  setCoAuthorQuery('');
                }}
                aria-label="Chiudi selezione co-autore"
              >
                <X className="w-4 h-4 shrink-0" strokeWidth={2} />
              </IconButton>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto">
              {filteredCoAuthors.length === 0 ? (
                <p className="col-span-full text-xs text-[#666666] dark:text-[#9A9A9A] px-2 py-2">
                  Nessun contributore trovato per «{coAuthorQuery}».
                </p>
              ) : (
                filteredCoAuthors.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => {
                      setCoAuthor(candidate);
                      setShowCoAuthorPicker(false);
                      setCoAuthorQuery('');
                    }}
                    className="w-full text-left p-2 rounded-xl hover:bg-black/5 dark:hover:bg-white/8 flex items-center gap-2.5 transition-colors cursor-pointer"
                  >
                    <UserAvatar
                      name={candidate.name}
                      avatarUrl={candidate.avatarUrl}
                      avatarGradient={candidate.avatarGradient}
                      sizeClassName="w-8 h-8"
                      textClassName="text-[11px]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1 max-w-full">
                        <span className="truncate">{candidate.name}</span>
                        {candidate.verified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635] shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] truncate">
                        {candidate.handle} · {candidate.role}
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        )}
      </div>

      {/* Slim Inline Live Thread Switch */}
      <div className="rounded-2xl liquid-glass px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
              isLive
                ? 'bg-[#EF4444]/15 text-[#EF4444]'
                : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#9A9A9A]'
            }`}
          >
            <Radio className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] leading-tight">
              Articolo in diretta
            </p>
            <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A] leading-tight mt-0.5">
              Aggiorna il pezzo in tempo reale
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={isLive}
          aria-label="Attiva articolo in diretta"
          onClick={() => handleSetLiveMode(!isLive)}
          className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 active:scale-[0.96] cursor-pointer ${
            isLive ? 'bg-[#EF4444]' : 'bg-black/15 dark:bg-white/20'
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
              isLive ? 'translate-x-[22px]' : 'translate-x-[2px]'
            }`}
          />
        </button>
      </div>

      {/* FULL-WIDTH NOTION / APPLE NOTES WRITING CANVAS */}
      <div className="w-full px-1 space-y-6">
        {/* Borderless Cover Image Strip */}
        <div className="space-y-3">
          <input
            ref={coverFileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleCoverFileChange(e)}
            className="hidden"
            id="news-cover-upload"
          />

          {coverImage ? (
            <div className="space-y-2">
              <div className="relative rounded-2xl overflow-hidden border border-black/8 dark:border-white/10">
                <SwissImage
                  src={coverImage}
                  alt={title || 'Copertina articolo'}
                  aspectClassName="aspect-[16/9]"
                  className="rounded-2xl"
                />
                <div className="absolute top-3 left-3">
                  <span className="px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[11px] font-semibold text-[#c4f82a]">
                    Copertina
                  </span>
                </div>
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  {coverMeta && (
                    <span className="hidden sm:inline-flex px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-medium text-white tabular-nums-clean">
                      {coverMeta}
                    </span>
                  )}
                  <Button
                    type="button"
                    variant="secondary"
                    darkSurface
                    size="xs"
                    disabled={coverUploading}
                    onClick={() => coverFileInputRef.current?.click()}
                    aria-label="Cambia immagine di copertina"
                    className="bg-black/65"
                  >
                    {coverUploading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#c4f82a]" />
                    ) : (
                      <Camera className="w-3.5 h-3.5 text-[#c4f82a]" />
                    )}
                    <span>Cambia</span>
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    darkSurface
                    size="xs"
                    onClick={() => {
                      setCoverImage('');
                      setCoverCaption('');
                      setCoverMeta(null);
                      setCoverError(null);
                    }}
                    aria-label="Rimuovi foto di copertina"
                    className="bg-black/65"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Rimuovi</span>
                  </Button>
                </div>
              </div>
              <input
                type="text"
                value={coverCaption}
                onChange={(e) => setCoverCaption(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') e.preventDefault();
                }}
                placeholder="Didascalia e credito fotografico (opzionale)..."
                aria-label="Didascalia immagine di copertina"
                className="w-full bg-transparent border-b border-black/10 dark:border-white/10 pb-1.5 text-xs text-[#666666] dark:text-[#9A9A9A] placeholder:text-[#666666]/60 focus:outline-none focus:border-[#c4f82a]"
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                disabled={coverUploading}
                onClick={() => coverFileInputRef.current?.click()}
              >
                {coverUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4D7C0F] dark:text-[#c4f82a]" />
                    <span>Compressione...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]" />
                    <span>Aggiungi copertina</span>
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant={showCoverUrlInput ? 'primary' : 'secondary'}
                size="sm"
                onClick={() => {
                  setShowCoverUrlInput((v) => !v);
                  setCoverError(null);
                }}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>URL copertina</span>
              </Button>
            </div>
          )}

          {showCoverUrlInput && !coverImage && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="url"
                value={coverUrlDraft}
                onChange={(e) => {
                  setCoverUrlDraft(e.target.value);
                  if (coverError) setCoverError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleApplyCoverUrl();
                  }
                }}
                placeholder="Incolla URL copertina (https://...)"
                aria-label="URL immagine di copertina"
                className="flex-1 min-h-[40px] px-3.5 rounded-full bg-black/[0.04] dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/70 focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleApplyCoverUrl}
                className="shrink-0"
              >
                <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
                <span>Applica URL</span>
              </Button>
            </div>
          )}

          {coverError && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {coverError}
            </p>
          )}
        </div>

        {/* Borderless Title & Lead */}
        <div className="space-y-3 border-b border-black/10 dark:border-white/10 pb-5">
          <AutoResizeTextarea
            value={title}
            onChange={setTitle}
            minHeightPx={44}
            rows={1}
            placeholder="Titolo dell’articolo..."
            aria-label="Titolo dell'articolo"
            className="w-full bg-transparent text-[28px] sm:text-[36px] font-bold tracking-[-0.015em] leading-snug text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/45 dark:placeholder:text-[#9A9A9A]/45 resize-none overflow-hidden focus:outline-none"
          />

          <AutoResizeTextarea
            value={summary}
            onChange={setSummary}
            minHeightPx={52}
            rows={2}
            placeholder="Sottotitolo / Lead: riassumi i fatti essenziali in 1–2 frasi chiare..."
            aria-label="Sottotitolo o sommario"
            className="w-full bg-transparent text-[17px] leading-[1.55] tracking-[-0.005em] text-[#111111]/80 dark:text-[#F5F5F5]/80 placeholder:text-[#666666]/55 dark:placeholder:text-[#9A9A9A]/55 resize-none overflow-hidden focus:outline-none"
          />
        </div>

        {/* Multi-Section Borderless Article Body */}
        <section aria-label="Corpo dell'articolo" className="space-y-8">
          {sections.map((section, idx) => {
            const sectionImageUrl = (section.imageUrl || section.image_url || '').trim();
            const isSectionUploading = Boolean(sectionUploadingMap[section.id]);
            const sectionError = sectionErrors[section.id];
            const isSectionUrlOpen = Boolean(sectionUrlOpenMap[section.id]);

            return (
              <div
                key={section.id}
                className={`space-y-2.5 ${
                  idx > 0 ? 'pt-6 border-t border-black/[0.08] dark:border-white/[0.08]' : ''
                }`}
              >
                {/* Dedicated, Isolated File Input per Section (never collides with Cover or other sections) */}
                <input
                  ref={(el) => {
                    sectionFileInputRefs.current[section.id] = el;
                  }}
                  id={`section-image-upload-${section.id}`}
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleSectionFileChange(section.id, e)}
                  className="hidden"
                />

                {/* Subtle Section Utility Controls */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]/75 dark:text-[#9A9A9A]/75 tabular-nums-clean">
                    Sezione {String(idx + 1).padStart(2, '0')}
                  </span>

                  {sections.length > 1 && (
                    <div className="flex items-center gap-1.5">
                      <IconButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Sposta sezione in alto"
                        title="Sposta su"
                      >
                        <ArrowUp className="w-4 h-4 shrink-0" strokeWidth={2} />
                      </IconButton>
                      <IconButton
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === sections.length - 1}
                        aria-label="Sposta sezione in basso"
                        title="Sposta giù"
                      >
                        <ArrowDown className="w-4 h-4 shrink-0" strokeWidth={2} />
                      </IconButton>
                      <IconButton
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => removeSection(section.id)}
                        aria-label="Elimina sezione"
                        title="Elimina sezione"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                      </IconButton>
                    </div>
                  )}
                </div>

                {/* Borderless Typographic H2 Subheading Input */}
                <input
                  type="text"
                  value={section.heading ?? ''}
                  onChange={(e) => updateSection(section.id, { heading: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder={
                    idx === 0
                      ? 'Sottotitolo di sezione H2 (opzionale)'
                      : `Sottotitolo sezione ${idx + 1} (H2)`
                  }
                  aria-label={`Sottotitolo sezione ${idx + 1}`}
                  className="w-full text-[19px] font-bold tracking-[-0.015em] bg-transparent border-b border-black/10 dark:border-white/10 pb-2 mb-2 text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/50 dark:placeholder:text-[#9A9A9A]/50 focus:outline-none focus:border-[#84CC16] transition-colors"
                />

                {/* Full-Width Borderless Auto-Expanding Paragraph Textarea */}
                <AutoResizeTextarea
                  value={section.content}
                  onChange={(val) => updateSection(section.id, { content: val })}
                  minHeightPx={160}
                  placeholder="Scrivi il paragrafo in modo chiaro, verificato e diretto..."
                  aria-label={`Testo del paragrafo ${idx + 1}`}
                  className="w-full min-h-[160px] text-[17px] leading-[1.65] tracking-[-0.005em] bg-transparent text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/50 dark:placeholder:text-[#9A9A9A]/50 resize-none overflow-hidden focus:outline-none"
                />

                {/* Dedicated Per-Section Image Upload / Preview Block */}
                <div className="pt-1 space-y-2.5">
                  {sectionImageUrl ? (
                    <div className="space-y-2">
                      <div className="relative rounded-2xl overflow-hidden border border-black/10 dark:border-white/10 bg-black/[0.04] dark:bg-white/[0.04]">
                        <SwissImage
                          src={sectionImageUrl}
                          alt={section.imageCaption || `Immagine sezione ${idx + 1}`}
                          aspectClassName="aspect-[16/10]"
                          className="rounded-2xl"
                        />

                        {isSectionUploading && (
                          <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center gap-2 text-xs font-semibold text-white">
                            <Loader2 className="w-4 h-4 animate-spin text-[#c4f82a]" />
                            <span>Sostituzione immagine...</span>
                          </div>
                        )}

                        <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
                          <IconButton
                            type="button"
                            variant="secondary"
                            darkSurface
                            size="sm"
                            disabled={isSectionUploading}
                            onClick={() => sectionFileInputRefs.current[section.id]?.click()}
                            aria-label={`Sostituisci immagine della sezione ${idx + 1}`}
                            title="Sostituisci immagine"
                            className="bg-black/65"
                          >
                            {isSectionUploading ? (
                              <Loader2 className="w-4 h-4 shrink-0 animate-spin text-[#c4f82a]" />
                            ) : (
                              <Camera className="w-4 h-4 shrink-0 text-[#c4f82a]" strokeWidth={2} />
                            )}
                          </IconButton>

                          <IconButton
                            type="button"
                            variant="danger"
                            darkSurface
                            size="sm"
                            disabled={isSectionUploading}
                            onClick={() => {
                              updateSection(section.id, {
                                imageUrl: undefined,
                                image_url: undefined,
                                imageCaption: undefined,
                              });
                              setSectionErrors((prev) => {
                                const next = { ...prev };
                                delete next[section.id];
                                return next;
                              });
                            }}
                            aria-label={`Rimuovi immagine della sezione ${idx + 1}`}
                            title="Rimuovi immagine"
                            className="bg-black/65"
                          >
                            <Trash2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                          </IconButton>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={section.imageCaption ?? ''}
                        onChange={(e) => updateSection(section.id, { imageCaption: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.preventDefault();
                        }}
                        placeholder="Didascalia della foto (opzionale)..."
                        aria-label={`Didascalia immagine sezione ${idx + 1}`}
                        className="w-full bg-transparent border-b border-black/10 dark:border-white/10 pb-1.5 text-xs text-[#666666] dark:text-[#9A9A9A] placeholder:text-[#666666]/60 focus:outline-none focus:border-[#c4f82a]"
                      />
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="xs"
                          disabled={isSectionUploading}
                          onClick={() => sectionFileInputRefs.current[section.id]?.click()}
                        >
                          {isSectionUploading ? (
                            <>
                              <Loader2
                                className="w-3.5 h-3.5 animate-spin text-[#4D7C0F] dark:text-[#c4f82a]"
                                strokeWidth={2.25}
                              />
                              <span>Caricamento immagine...</span>
                            </>
                          ) : (
                            <>
                              <Camera
                                className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]"
                                strokeWidth={2.2}
                              />
                              <span>Aggiungi immagine</span>
                            </>
                          )}
                        </Button>

                        <Button
                          type="button"
                          variant={isSectionUrlOpen ? 'primary' : 'secondary'}
                          size="xs"
                          disabled={isSectionUploading}
                          onClick={() =>
                            setSectionUrlOpenMap((prev) => ({
                              ...prev,
                              [section.id]: !prev[section.id],
                            }))
                          }
                        >
                          <Link2 className="w-3.5 h-3.5" strokeWidth={2.1} />
                          <span>Da URL</span>
                        </Button>
                      </div>

                      {isSectionUrlOpen && (
                        <div className="flex items-center gap-2">
                          <input
                            type="url"
                            value={sectionUrlDrafts[section.id] ?? ''}
                            onChange={(e) => {
                              setSectionUrlDrafts((prev) => ({
                                ...prev,
                                [section.id]: e.target.value,
                              }));
                              if (sectionErrors[section.id]) {
                                setSectionErrors((prev) => {
                                  const next = { ...prev };
                                  delete next[section.id];
                                  return next;
                                });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleApplySectionImageUrl(section.id);
                              }
                            }}
                            placeholder="Incolla URL immagine sezione (https://...)"
                            aria-label={`URL immagine sezione ${idx + 1}`}
                            className="flex-1 min-w-0 h-8 px-3 rounded-full bg-white/80 dark:bg-white/[0.05] border border-black/10 dark:border-white/10 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/60 focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                          />
                          <Button
                            type="button"
                            variant="secondary"
                            size="xs"
                            onClick={() => handleApplySectionImageUrl(section.id)}
                            className="shrink-0"
                          >
                            Aggiungi URL
                          </Button>
                        </div>
                      )}
                    </div>
                  )}

                  {sectionError && (
                    <div
                      role="alert"
                      className="rounded-2xl bg-red-500/10 border border-red-500/25 px-3 py-2 flex items-start justify-between gap-2 text-xs font-medium text-red-600 dark:text-red-400"
                    >
                      <span className="inline-flex items-start gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{sectionError}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setSectionErrors((prev) => {
                            const next = { ...prev };
                            delete next[section.id];
                            return next;
                          })
                        }
                        aria-label="Chiudi errore immagine sezione"
                        className="shrink-0 opacity-75 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>

        {/* Clean Uniform Block Insertion Row (all 5 buttons explicit type="button") */}
        <div className="pt-3 flex flex-wrap items-center gap-2 border-t border-black/8 dark:border-white/10">
          <Button
            type="button"
            variant="secondary"
            size="xs"
            onClick={addSection}
            className="h-auto text-xs px-3.5 py-2 rounded-full"
          >
            <Plus className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]" strokeWidth={2.3} />
            <span>Aggiungi Sezione</span>
          </Button>

          <Button
            type="button"
            variant={showSourcesBuilder ? 'primary' : 'secondary'}
            size="xs"
            onClick={handleToolbarAddSource}
            className="h-auto text-xs px-3.5 py-2 rounded-full"
          >
            <FileText className="w-3.5 h-3.5" strokeWidth={2.1} />
            <span>+ Fonte</span>
          </Button>

          <Button
            type="button"
            variant={showFactsBuilder ? 'primary' : 'secondary'}
            size="xs"
            onClick={handleToolbarToggleFacts}
            className="h-auto text-xs px-3.5 py-2 rounded-full"
          >
            <ListChecks className="w-3.5 h-3.5" strokeWidth={2.1} />
            <span>+ Dati Chiave</span>
          </Button>

          <Button
            type="button"
            variant={showPollBuilder ? 'primary' : 'secondary'}
            size="xs"
            onClick={handleToolbarTogglePoll}
            className="h-auto text-xs px-3.5 py-2 rounded-full"
          >
            <BarChart3 className="w-3.5 h-3.5" strokeWidth={2.1} />
            <span>+ Sondaggio</span>
          </Button>

          <Button
            type="button"
            variant={
              showMarketPicker || Boolean(marketTickerSymbol.trim()) || allSelectedTickers.length > 0
                ? 'primary'
                : 'secondary'
            }
            size="xs"
            onClick={handleToolbarToggleMarket}
            className="h-auto text-xs px-3.5 py-2 rounded-full"
          >
            <TrendingUp className="w-3.5 h-3.5" strokeWidth={2.1} />
            <span>+ Titolo / Borsa</span>
          </Button>
        </div>

        {/* Attached & Inline-Detected Market Ticker Chips */}
        {allSelectedTickers.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {allSelectedTickers.map((code) => {
              const asset = resolveOrCreateMarketAsset(code);
              if (!asset) return null;
              const isManuallyAttached = attachedTickers.includes(code);
              const isInline = detectedInlineTickers.includes(code);
              return (
                <span
                  key={`selected-ticker-${code}`}
                  className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1 rounded-full bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]"
                >
                  <span className="font-mono font-bold text-[11px]">{asset.exchangeSymbol}</span>
                  {asset.shortName.toUpperCase() !== asset.exchangeSymbol.toUpperCase() && (
                    <span className="text-[11px] opacity-75 truncate max-w-[120px]">
                      {asset.shortName}
                    </span>
                  )}
                  <span className="text-[10px] opacity-60">{asset.exchange}</span>
                  {isInline && !isManuallyAttached ? (
                    <span className="text-[10px] opacity-60 pr-0.5">nel testo</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleAttachedTicker(code)}
                      aria-label={`Rimuovi titolo ${asset.name}`}
                      className="w-4 h-4 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center hover:text-[#EF4444] cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* Collapsible "Scheda Titolo / Mercato" Builder (market_ticker jsonb) */}
      {showMarketPicker && (() => {
        const trimmedChange = marketTickerChange.trim();
        const numericChange = Number.parseFloat(
          trimmedChange.replace('%', '').replace(',', '.')
        );
        const isNegativeChange =
          trimmedChange.startsWith('-') || (Number.isFinite(numericChange) && numericChange < 0);
        const isPositiveChange =
          trimmedChange.startsWith('+') || (Number.isFinite(numericChange) && numericChange > 0);
        const formattedChangePreview = trimmedChange
          ? trimmedChange.includes('%')
            ? trimmedChange
            : `${isPositiveChange && !trimmedChange.startsWith('+') ? '+' : ''}${trimmedChange}%`
          : '';

        return (
          <section
            ref={marketSectionRef}
            className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-[#4D7C0F] dark:text-[#c4f82a]" />
                  <span>Scheda Titolo / Mercato</span>
                </h2>
                <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                  Inserisci ticker, prezzo e variazione percentuale o cerca un titolo per autocompilare.
                </p>
              </div>
              <Button
                type="button"
                variant="danger"
                size="xs"
                onClick={handleRemoveMarketCard}
                className="shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Rimuovi</span>
              </Button>
            </div>

            {/* Direct Editable Financial Card Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] px-1">
                  Simbolo / Ticker
                </label>
                <input
                  type="text"
                  value={marketTickerSymbol}
                  onChange={(e) => setMarketTickerSymbol(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="es. FTSEMIB, NVDA, BTC"
                  aria-label="Simbolo o ticker di borsa"
                  className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-mono font-bold text-[#111111] dark:text-[#F5F5F5] placeholder:font-sans placeholder:font-normal placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] px-1">
                  Nome titolo
                </label>
                <input
                  type="text"
                  value={marketTickerName}
                  onChange={(e) => setMarketTickerName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="es. FTSE MIB, NVIDIA Corp., Bitcoin"
                  aria-label="Nome del titolo"
                  className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] px-1">
                  Prezzo / Valore
                </label>
                <input
                  type="text"
                  value={marketTickerPrice}
                  onChange={(e) => setMarketTickerPrice(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="es. 34.250 pt, 138,40 $, 94.500 €"
                  aria-label="Prezzo o valore del titolo"
                  className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-semibold tabular-nums-clean text-[#111111] dark:text-[#F5F5F5] placeholder:font-normal placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] px-1">
                  Variazione %
                </label>
                <input
                  type="text"
                  value={marketTickerChange}
                  onChange={(e) => setMarketTickerChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="es. +2,45% oppure -1,12%"
                  aria-label="Variazione percentuale del titolo"
                  className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-semibold tabular-nums-clean text-[#111111] dark:text-[#F5F5F5] placeholder:font-normal placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
              </div>
            </div>

            {/* Live Compact Financial Card Preview */}
            {(marketTickerSymbol.trim() || marketTickerName.trim() || marketTickerPrice.trim()) && (
              <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-black/8 dark:border-white/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#09090b] dark:bg-white/10 text-[#c4f82a] font-mono text-xs font-bold tracking-tight shrink-0">
                    {marketTickerSymbol.trim() || 'TICKER'}
                  </span>
                  {marketTickerName.trim() && (
                    <span className="text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                      {marketTickerName.trim()}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {marketTickerPrice.trim() && (
                    <span className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] tabular-nums-clean">
                      {marketTickerPrice.trim()}
                    </span>
                  )}
                  {formattedChangePreview && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold tabular-nums-clean ${
                        isNegativeChange
                          ? 'bg-red-500/15 text-red-600 dark:text-red-400 border border-red-500/30'
                          : isPositiveChange
                          ? 'bg-[#c4f82a]/25 text-[#3F6212] dark:text-[#c4f82a] border border-[#c4f82a]/40'
                          : 'bg-black/8 dark:bg-white/10 text-[#666666] dark:text-zinc-300'
                      }`}
                    >
                      {isNegativeChange ? (
                        <TrendingDown className="w-3 h-3 shrink-0" strokeWidth={2.3} />
                      ) : (
                        <TrendingUp className="w-3 h-3 shrink-0" strokeWidth={2.3} />
                      )}
                      <span>{formattedChangePreview}</span>
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Quick Autocomplete Helper */}
            <div className="pt-2 border-t border-black/8 dark:border-white/10 space-y-2.5">
              <div className="flex items-center gap-2">
                <div className="relative flex-1 flex items-center rounded-full bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 focus-within:ring-2 focus-within:ring-[#c4f82a]/50">
                  {marketSearching ? (
                    <Loader2 className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a] ml-3.5 shrink-0 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5 text-[#666666] ml-3.5 shrink-0" />
                  )}
                  <input
                    type="text"
                    value={marketQuery}
                    onChange={(e) => setMarketQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (marketSearchResults.length > 0 && !marketSearching) {
                          handleSelectSearchTicker(marketSearchResults[0]);
                        } else if (normalizeCustomTickerInput(marketQuery)) {
                          handleAttachManualTicker();
                        }
                      }
                    }}
                    placeholder="Cerca ticker per autocompilare (es. RACE.MI, NVDA, BTC)..."
                    aria-label="Cerca ticker o azienda"
                    className="w-full min-h-[38px] px-2.5 text-xs bg-transparent text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none"
                  />
                  {marketQuery && (
                    <button
                      type="button"
                      onClick={() => setMarketQuery('')}
                      aria-label="Cancella ricerca titoli"
                      className="mr-2 w-6 h-6 rounded-full bg-black/8 dark:bg-white/12 flex items-center justify-center text-[#666666] dark:text-[#F5F5F5] cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {normalizeCustomTickerInput(marketQuery) && (
                  <Button
                    type="button"
                    variant="secondary"
                    size="xs"
                    onClick={handleAttachManualTicker}
                    className="shrink-0"
                  >
                    Usa {normalizeCustomTickerInput(marketQuery)}
                  </Button>
                )}
              </div>

              {marketQuery.trim().length > 0 && (
                <div className="rounded-2xl bg-black/[0.025] dark:bg-[#141414] border border-black/8 dark:border-[#262626] overflow-hidden">
                  {marketSearching && marketSearchResults.length === 0 ? (
                    <div className="px-4 py-4 flex items-center justify-center gap-2 text-xs text-[#666666] dark:text-[#9A9A9A]">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4D7C0F] dark:text-[#c4f82a]" />
                      <span>Ricerca per «{marketQuery.trim()}»...</span>
                    </div>
                  ) : (
                    <div className="divide-y divide-black/6 dark:divide-[#262626] max-h-56 overflow-y-auto">
                      {marketSearchResults.map((item) => (
                        <div
                          key={`${item.symbol}-${item.exchange}`}
                          className="px-3.5 py-2 flex items-center justify-between gap-2.5 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => handleSelectSearchTicker(item)}
                            className="min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-mono text-xs font-bold text-[#111111] dark:text-[#c4f82a]">
                                {item.symbol}
                              </span>
                              <span className="text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
                                {item.name}
                              </span>
                            </div>
                            <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                              {item.exchange} · {item.instrumentType}
                              {item.currency ? ` · ${item.currency}` : ''}
                            </p>
                          </button>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button
                              type="button"
                              variant="primary"
                              size="xs"
                              onClick={() => handleSelectSearchTicker(item)}
                            >
                              Compila
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              size="xs"
                              onClick={() => insertTickerIntoDraft(item.symbol, item)}
                              title={`Inserisci $${item.symbol} nel testo`}
                              className="font-mono text-[11px]"
                            >
                              +${item.symbol}
                            </Button>
                          </div>
                        </div>
                      ))}

                      {marketSearchSettled &&
                        marketSearchResults.length === 0 &&
                        normalizeCustomTickerInput(marketQuery) && (
                          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                              {marketSearchUnavailable
                                ? 'Ricerca momentaneamente non disponibile'
                                : `Nessun risultato per «${marketQuery.trim()}»`}
                            </p>
                            <Button
                              type="button"
                              variant="primary"
                              size="xs"
                              onClick={handleAttachManualTicker}
                            >
                              Usa {normalizeCustomTickerInput(marketQuery)}
                            </Button>
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })()}

      {/* Collapsible "Fonte verificata" Builder (sources jsonb) */}
      {showSourcesBuilder && (
        <section
          ref={sourcesSectionRef}
          className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#4D7C0F] dark:text-[#c4f82a]" />
                <span>Fonte verificata</span>
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Cita enti ufficiali, documenti o link verificabili che si aprono in una nuova scheda.
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="xs"
              onClick={handleRemoveSourcesBlock}
              className="shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Rimuovi</span>
            </Button>
          </div>

          <div className="space-y-2.5">
            {sources.map((src) => (
              <div key={src.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={src.label}
                  onChange={(e) => updateSourceRow(src.id, 'label', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="Nome / Ente (es. ISTAT, Gazzetta Ufficiale)"
                  aria-label="Nome o ente della fonte"
                  className="col-span-12 sm:col-span-5 min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
                <input
                  type="url"
                  value={src.url}
                  onChange={(e) => updateSourceRow(src.id, 'url', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="https://www.istat.it/..."
                  aria-label="URL diretto della fonte"
                  className="col-span-10 sm:col-span-6 min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
                <IconButton
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => removeSourceRow(src.id)}
                  aria-label="Rimuovi fonte"
                  className="col-span-2 sm:col-span-1 justify-self-center"
                >
                  <Trash2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                </IconButton>
              </div>
            ))}
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={addSourceRow}>
            <Plus className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]" />
            <span>Aggiungi fonte</span>
          </Button>
        </section>
      )}

      {/* Collapsible "Tabella Dati Chiave" Builder (key_data jsonb) */}
      {showFactsBuilder && (
        <section
          ref={factsSectionRef}
          className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <ListChecks className="w-4 h-4 text-[#4D7C0F] dark:text-[#c4f82a]" />
                <span>Tabella Dati Chiave</span>
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Organizza cifre, date e parametri principali in una tabella chiara a due colonne.
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="xs"
              onClick={handleRemoveFactsTable}
              className="shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Rimuovi tabella</span>
            </Button>
          </div>

          <input
            type="text"
            value={keyDataTitle}
            onChange={(e) => setKeyDataTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
            }}
            placeholder="Titolo tabella (opzionale, es. Scheda tecnica o Numeri principali)"
            aria-label="Titolo opzionale della tabella dati chiave"
            className="w-full min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] placeholder:font-normal placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
          />

          <div className="hidden sm:grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
            <span className="col-span-5">Etichetta / Parametro</span>
            <span className="col-span-6">Valore</span>
          </div>

          <div className="space-y-2.5">
            {facts.map((row) => (
              <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={row.key}
                  onChange={(e) => updateFactRow(row.id, 'key', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="Etichetta (es. Budget, Data)"
                  aria-label="Etichetta o parametro dato chiave"
                  className="col-span-12 sm:col-span-5 min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateFactRow(row.id, 'value', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder="Valore (es. 12,5 milioni €)"
                  aria-label="Valore dato chiave"
                  className="col-span-10 sm:col-span-6 min-h-[42px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] placeholder:font-normal placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
                <IconButton
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => removeFactRow(row.id)}
                  aria-label="Rimuovi riga"
                  className="col-span-2 sm:col-span-1 justify-self-center"
                >
                  <Trash2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                </IconButton>
              </div>
            ))}
          </div>

          <Button type="button" variant="secondary" size="sm" onClick={addFactRow}>
            <Plus className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]" />
            <span>Aggiungi riga</span>
          </Button>
        </section>
      )}

      {/* Collapsible "Sondaggio lettori" Builder (poll jsonb, 2-4 options) */}
      {showPollBuilder && (
        <section
          ref={pollSectionRef}
          className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#4D7C0F] dark:text-[#c4f82a]" />
                <span>Sondaggio lettori</span>
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Inserisci una domanda con da 2 a 4 opzioni di risposta modificabili.
              </p>
            </div>
            <Button
              type="button"
              variant="danger"
              size="xs"
              onClick={handleRemovePoll}
              className="shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Rimuovi sondaggio</span>
            </Button>
          </div>

          <input
            type="text"
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.preventDefault();
            }}
            placeholder="Domanda del sondaggio (es. Questa misura migliorerà il servizio nella tua zona?)"
            aria-label="Domanda del sondaggio lettori"
            className="w-full min-h-[44px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] placeholder:font-normal placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
          />

          <div className="space-y-2">
            {pollOptions.map((opt, idx) => (
              <div key={opt.id} className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-black/5 dark:bg-white/10 text-[11px] font-bold text-[#666666] dark:text-[#9A9A9A] flex items-center justify-center shrink-0 tabular-nums-clean">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={opt.label}
                  onChange={(e) => updatePollOption(opt.id, e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') e.preventDefault();
                  }}
                  placeholder={`Opzione ${idx + 1} (es. ${
                    idx === 0
                      ? 'Sì, passo avanti concreto'
                      : idx === 1
                      ? 'No, misura insufficiente'
                      : idx === 2
                      ? 'Servono più dati'
                      : 'Altro punto di vista'
                  })`}
                  aria-label={`Opzione sondaggio ${idx + 1}`}
                  className="flex-1 min-h-[40px] px-3.5 rounded-2xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/60"
                />
                {pollOptions.length > 2 && (
                  <IconButton
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => removePollOption(opt.id)}
                    aria-label={`Rimuovi opzione ${idx + 1}`}
                  >
                    <Trash2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                  </IconButton>
                )}
              </div>
            ))}
          </div>

          {pollOptions.length < 4 && (
            <Button type="button" variant="secondary" size="sm" onClick={addPollOption}>
              <Plus className="w-3.5 h-3.5 text-[#4D7C0F] dark:text-[#c4f82a]" />
              <span>Aggiungi opzione</span>
            </Button>
          )}
        </section>
      )}

      {/* Compact Tag & Territory Metadata Footer */}
      <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-5">
        {/* Territorio / Città */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A] inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 opacity-75" />
              <span>Territorio / Città</span>
            </h2>
            <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {localTags.length} selezionati
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sanitizeTagList([
              ...LOCAL_TAGS,
              ...(currentUser.preferredLocation ? [currentUser.preferredLocation] : []),
              ...(currentUser.followedLocations ?? []),
              ...localTags,
            ]).map((loc) => {
              const selected = localTags.some((l) => l.toLowerCase() === loc.toLowerCase());
              return (
                <Button
                  key={loc}
                  variant={selected ? 'primary' : 'secondary'}
                  size="xs"
                  onClick={() => toggleLocalTag(loc)}
                  aria-pressed={selected}
                >
                  <span>{loc}</span>
                </Button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customLocalInput}
              onChange={(e) => setCustomLocalInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomLocalTag();
                }
              }}
              placeholder="Aggiungi comune o regione..."
              aria-label="Nuova località territoriale"
              className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/50"
            />
            <Button variant="secondary" size="md" onClick={addCustomLocalTag}>
              Aggiungi
            </Button>
          </div>
        </div>

        {/* Argomenti (Tag) — Wrapped Pill Grid Without Duplicate Active List */}
        <div className="pt-4 border-t border-black/8 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Argomenti (Tag)
            </h2>
            <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {visibleTopicTagsCount} selezionati
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {TOPIC_TAGS.map((tag) => {
              const selected = tags.some((t) => t.toLowerCase() === tag.toLowerCase());
              return (
                <Button
                  key={tag}
                  variant={selected ? 'primary' : 'secondary'}
                  size="xs"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={selected}
                >
                  {tag}
                </Button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customTagInput}
              onChange={(e) => setCustomTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomTag();
                }
              }}
              placeholder="Aggiungi tag personalizzato (es. Clima)..."
              aria-label="Nuovo tag personalizzato"
              className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#c4f82a]/50"
            />
            <Button variant="secondary" size="md" onClick={addCustomTag}>
              Aggiungi
            </Button>
          </div>

          {customUserTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {customUserTags.map((cleanTag) => (
                <Button
                  key={cleanTag}
                  variant="primary"
                  size="xs"
                  onClick={() => toggleTag(cleanTag)}
                >
                  <span>{cleanTag}</span>
                  <X className="w-3 h-3 shrink-0" />
                </Button>
              ))}
            </div>
          )}
        </div>
      </section>

      <p className="text-xs text-center text-[#666666] dark:text-[#9A9A9A] px-2">
        {isEditMode
          ? 'Le modifiche saranno salvate su Supabase dal pulsante Salva modifiche in alto.'
          : canPublishDirectly(currentUser.accountRole)
          ? 'L’articolo sarà pubblicato immediatamente in Prima Pagina dal pulsante Pubblica in alto.'
          : 'Il tuo articolo verrà inviato in revisione redazionale dal pulsante Invia in alto.'}
      </p>
    </form>
  );
};
