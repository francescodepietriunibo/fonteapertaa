import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  BarChart3,
  Camera,
  Clock,
  FileText,
  ImagePlus,
  Link2,
  ListChecks,
  Loader2,
  MapPin,
  Plus,
  Radio,
  Search,
  Trash2,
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
import { sanitizeTagList, stripHashPrefix } from '../utils/tagUtils';
import { RoleBadge, canPublishDirectly } from './RoleBadge';
import { SwissImage } from './SwissImage';
import { UserAvatar } from './UserAvatar';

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

  const [format, setFormat] = useState<ArticleFormat>(editingArticle?.format ?? 'deep-dive');
  const [isLive, setIsLive] = useState(Boolean(editingArticle?.isLive));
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

  const [showFactsBuilder, setShowFactsBuilder] = useState(
    Boolean(editingArticle?.facts && editingArticle.facts.length > 0)
  );
  const [facts, setFacts] = useState<FactRow[]>(
    editingArticle?.facts && editingArticle.facts.length > 0
      ? editingArticle.facts.map((f) => ({ ...f }))
      : [
          { id: makeId('fact'), key: 'Luogo', value: '' },
          { id: makeId('fact'), key: 'Dato chiave', value: '' },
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
  const [pollOptions, setPollOptions] = useState<{ id: string; label: string }[]>(
    editingArticle?.poll && editingArticle.poll.options.length >= 2
      ? editingArticle.poll.options.map((o) => ({ id: o.id, label: o.label }))
      : [
          { id: makeId('opt'), label: '' },
          { id: makeId('opt'), label: '' },
        ]
  );

  const [showMarketPicker, setShowMarketPicker] = useState(
    Boolean(editingArticle?.marketTickers && editingArticle.marketTickers.length > 0)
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
      ? editingArticle.sections.map((s) => ({ ...s }))
      : [
          {
            id: makeId('sec'),
            heading: '',
            content: '',
          },
        ]
  );

  const [sectionUploadingId, setSectionUploadingId] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>(() => {
    const cleaned = sanitizeTagList(editingArticle?.tags ?? []);
    return cleaned.length > 0 ? cleaned : ['Attualità'];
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
      setFormat(editingArticle.format);
      setIsLive(Boolean(editingArticle.isLive));
      setTitle(editingArticle.title);
      setSummary(editingArticle.summary);
      setCoAuthor(editingArticle.coAuthor ?? null);
      setCoverImage(editingArticle.coverImage ?? '');
      setCoverCaption(editingArticle.coverCaption ?? '');
      setCoverMeta(null);
      setShowCoverUrlInput(false);
      setShowFactsBuilder(Boolean(editingArticle.facts && editingArticle.facts.length > 0));
      setFacts(
        editingArticle.facts && editingArticle.facts.length > 0
          ? editingArticle.facts.map((f) => ({ ...f }))
          : [
              { id: makeId('fact'), key: 'Luogo', value: '' },
              { id: makeId('fact'), key: 'Dato chiave', value: '' },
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
          ? editingArticle.poll.options.map((o) => ({ id: o.id, label: o.label }))
          : [
              { id: makeId('opt'), label: '' },
              { id: makeId('opt'), label: '' },
            ]
      );
      setShowMarketPicker(
        Boolean(editingArticle.marketTickers && editingArticle.marketTickers.length > 0)
      );
      setAttachedTickers(
        editingArticle.marketTickers ? [...editingArticle.marketTickers] : []
      );
      setSections(
        editingArticle.sections.length > 0
          ? editingArticle.sections.map((s) => ({ ...s }))
          : [{ id: makeId('sec'), heading: '', content: '' }]
      );
      const cleanedEditTags = sanitizeTagList(editingArticle.tags);
      const cleanedEditLocal = sanitizeTagList(editingArticle.localTags);
      setTags(cleanedEditTags.length > 0 ? cleanedEditTags : ['Attualità']);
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
      setShowFactsBuilder(false);
      setFacts([
        { id: makeId('fact'), key: 'Luogo', value: '' },
        { id: makeId('fact'), key: 'Dato chiave', value: '' },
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
      setAttachedTickers([]);
      setSections([{ id: makeId('sec'), heading: '', content: '' }]);
      setTags(['Attualità']);
      setLocalTags(['Italia']);
    }
  }, [editingArticle?.id]);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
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
    setFormError(null);
    try {
      const result = await compressImageFile(file, 1000, 0.8);
      setCoverImage(result.dataUrl);
      setCoverMeta(`${result.width}×${result.height}px · ${result.kb} KB`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Errore durante la compressione dell’immagine.'
      );
    } finally {
      setCoverUploading(false);
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
    }
  };

  const handleSectionFileChange = async (
    sectionId: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSectionUploadingId(sectionId);
    setFormError(null);
    try {
      const result = await compressImageFile(file, 1000, 0.8);
      setSections((prev) =>
        prev.map((sec) =>
          sec.id === sectionId
            ? {
                ...sec,
                imageUrl: result.dataUrl,
                imageCaption: sec.imageCaption || `Foto dal campo (${result.kb} KB)`,
              }
            : sec
        )
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Errore nel caricamento della foto.');
    } finally {
      setSectionUploadingId(null);
    }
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

  const handleToolbarAddImage = () => {
    setSections((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.imageUrl === undefined) {
        return prev.map((s, idx) =>
          idx === prev.length - 1 ? { ...s, imageUrl: '', imageCaption: '' } : s
        );
      }
      return [
        ...prev,
        {
          id: makeId('sec'),
          heading: '',
          content: '',
          imageUrl: '',
          imageCaption: '',
        },
      ];
    });
  };

  const handleToolbarAddSource = () => {
    if (!showSourcesBuilder) {
      setShowSourcesBuilder(true);
    } else {
      addSourceRow();
    }
    window.setTimeout(() => {
      sourcesSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 60);
  };

  const handleToolbarTogglePoll = () => {
    const next = !showPollBuilder;
    setShowPollBuilder(next);
    if (next) {
      window.setTimeout(() => {
        pollSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  };

  const addPollOption = () => {
    if (pollOptions.length >= 3) return;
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
    const next = !showMarketPicker;
    setShowMarketPicker(next);
    if (next) {
      window.setTimeout(() => {
        marketSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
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
    toggleAttachedTicker(asset.code);
  };

  const handleAttachManualTicker = () => {
    const manualSymbol = normalizeCustomTickerInput(marketQuery);
    if (!manualSymbol) return;
    const asset = resolveOrCreateMarketAsset(manualSymbol);
    const code = asset?.code ?? manualSymbol;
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

  const toggleTag = (tag: string) => {
    setTags((prev) => {
      const exists = prev.some((t) => t.toLowerCase() === tag.toLowerCase());
      if (exists) {
        return prev.filter((t) => t.toLowerCase() !== tag.toLowerCase());
      }
      return [...prev, tag];
    });
  };

  const addCustomTag = () => {
    const clean = customTagInput
      .trim()
      .replace(/^#+/, '')
      .replace(/\s+/g, '');
    if (!clean) return;
    const formatted = clean.charAt(0).toUpperCase() + clean.slice(1);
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
      .filter((s) => s.content.trim() || s.imageUrl?.trim())
      .map((s) => ({
        ...s,
        heading: s.heading?.trim() || undefined,
      }));

    if (validSections.length === 0) {
      setFormError('Scrivi il testo dell’articolo prima di pubblicare.');
      return;
    }

    const cleanPollOptions = pollOptions
      .map((o) => ({ ...o, label: o.label.trim() }))
      .filter((o) => o.label.length > 0)
      .slice(0, 3);

    const pollPayload =
      showPollBuilder && pollQuestion.trim() && cleanPollOptions.length >= 2
        ? {
            question: pollQuestion.trim(),
            options: cleanPollOptions.map((o) => ({
              id: o.id,
              label: o.label,
              votes: 0,
            })),
          }
        : undefined;

    const draftPayload: NewArticleDraft = {
      format,
      isLive: format === 'flash' ? isLive : false,
      title: title.trim(),
      summary: summary.trim(),
      coverImage: coverImage.trim(),
      coverCaption: coverCaption.trim() || title.trim(),
      tags: tags.length > 0 ? tags : ['Attualità'],
      localTags: localTags.length > 0 ? localTags : ['Italia'],
      facts: showFactsBuilder ? facts.filter((r) => r.key.trim() && r.value.trim()) : [],
      sources: showSourcesBuilder
        ? sources.filter((s) => s.label.trim() && s.url.trim())
        : [],
      sections: validSections,
      coAuthor: coAuthor ?? undefined,
      poll: pollPayload,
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

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-7 pb-28 space-y-6"
    >
      {/* Native iOS Top Action Bar: Author Identity, Live Reading Time, Annulla + Pubblica */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center -space-x-2 shrink-0">
              <UserAvatar
                name={currentUser.name}
                avatarUrl={currentUser.avatarUrl}
                avatarGradient={currentUser.avatarGradient}
                sizeClassName="w-8 h-8 ring-2 ring-[#F6F6F4] dark:ring-[#0A0A0A]"
                textClassName="text-xs"
              />
              {coAuthor && (
                <UserAvatar
                  name={coAuthor.name}
                  avatarUrl={coAuthor.avatarUrl}
                  avatarGradient={coAuthor.avatarGradient}
                  sizeClassName="w-8 h-8 ring-2 ring-[#F6F6F4] dark:ring-[#0A0A0A]"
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
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[38px] px-3.5 rounded-full bg-black/5 dark:bg-white/8 text-xs sm:text-sm font-medium text-[#666666] dark:text-[#A1A1A6] hover:text-[#111111] dark:hover:text-[#F5F5F5] active:scale-[0.97] transition-all cursor-pointer whitespace-nowrap"
            >
              Annulla
            </button>

            <button
              type="submit"
              disabled={publishing}
              className="min-h-[38px] px-4 rounded-full bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.97] disabled:opacity-65 disabled:pointer-events-none transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {publishing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isEditMode ? 'Salvataggio...' : 'Pubblicazione...'}</span>
                </>
              ) : (
                <span>
                  {isEditMode ? 'Salva modifiche' : isLive ? 'Pubblica live' : 'Pubblica'}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Collaborative Co-Author Selector Strip */}
        <div className="flex flex-wrap items-center gap-2">
          {coAuthor ? (
            <div className="inline-flex items-center gap-2 pl-2 pr-2.5 py-1 rounded-full bg-[#BEF264]/45 dark:bg-[#BEF264]/18 border border-[#84CC16]/35 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5]">
              <span>Co-autore: {coAuthor.name}</span>
              <span className="text-[11px] font-medium opacity-70">{coAuthor.handle}</span>
              <button
                type="button"
                onClick={() => setCoAuthor(null)}
                aria-label={`Rimuovi co-autore ${coAuthor.name}`}
                className="w-5 h-5 rounded-full bg-black/10 dark:bg-white/15 flex items-center justify-center hover:text-[#EF4444] cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowCoAuthorPicker((v) => !v)}
              className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/14 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
              <span>+ Aggiungi Co-autore</span>
            </button>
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
                  placeholder="Cerca contributore per nome o @username..."
                  aria-label="Cerca co-autore"
                  className="w-full min-h-[38px] px-2.5 text-xs sm:text-sm bg-transparent text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCoAuthorPicker(false);
                  setCoAuthorQuery('');
                }}
                aria-label="Chiudi selezione co-autore"
                className="w-8 h-8 rounded-full bg-black/5 dark:bg-white/10 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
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
          onClick={() => {
            const next = !isLive;
            setIsLive(next);
            setFormat(next ? 'flash' : 'deep-dive');
          }}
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
          {coverImage ? (
            <div className="space-y-2">
              <div className="relative rounded-2xl overflow-hidden border border-black/8 dark:border-white/10">
                <SwissImage
                  src={coverImage}
                  alt={title || 'Copertina articolo'}
                  aspectClassName="aspect-[16/9]"
                  className="rounded-2xl"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  {coverMeta && (
                    <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md text-[11px] font-medium text-white tabular-nums-clean">
                      {coverMeta}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setCoverImage('');
                      setCoverCaption('');
                      setCoverMeta(null);
                    }}
                    aria-label="Rimuovi foto di copertina"
                    className="min-h-[32px] px-3 rounded-full bg-black/65 backdrop-blur-md text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Rimuovi</span>
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={coverCaption}
                onChange={(e) => setCoverCaption(e.target.value)}
                placeholder="Didascalia e credito fotografico (opzionale)..."
                aria-label="Didascalia immagine di copertina"
                className="w-full bg-transparent border-b border-black/10 dark:border-white/10 pb-1.5 text-xs text-[#666666] dark:text-[#9A9A9A] placeholder:text-[#666666]/60 focus:outline-none focus:border-[#84CC16]"
              />
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={coverFileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleCoverFileChange(e)}
                className="hidden"
                id="news-cover-upload"
              />
              <label
                htmlFor="news-cover-upload"
                className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/14 text-xs font-medium text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                {coverUploading ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#84CC16]" />
                    <span>Compressione...</span>
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" />
                    <span>Aggiungi copertina</span>
                  </>
                )}
              </label>

              <button
                type="button"
                onClick={() => setShowCoverUrlInput((v) => !v)}
                className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/8 hover:bg-black/10 dark:hover:bg-white/14 text-xs font-medium text-[#666666] dark:text-[#A1A1A6] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>URL copertina</span>
              </button>
            </div>
          )}

          {showCoverUrlInput && !coverImage && (
            <input
              type="url"
              value={coverImage}
              onChange={(e) => {
                setCoverImage(e.target.value);
                setCoverMeta(null);
              }}
              placeholder="Incolla URL immagine (https://...)"
              aria-label="URL immagine di copertina"
              className="w-full bg-transparent border-b border-black/15 dark:border-white/15 pb-2 text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/60 focus:outline-none focus:border-[#84CC16]"
            />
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
          {sections.map((section, idx) => (
            <div
              key={section.id}
              className={`space-y-2 ${
                idx > 0 ? 'pt-6 border-t border-black/[0.08] dark:border-white/[0.08]' : ''
              }`}
            >
              {/* Subtle Section Utility Controls */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]/75 dark:text-[#9A9A9A]/75 tabular-nums-clean">
                  Sezione {String(idx + 1).padStart(2, '0')}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      updateSection(
                        section.id,
                        section.imageUrl === undefined
                          ? { imageUrl: '', imageCaption: '' }
                          : { imageUrl: undefined, imageCaption: undefined }
                      )
                    }
                    aria-label={
                      section.imageUrl === undefined
                        ? 'Aggiungi immagine a questa sezione'
                        : 'Rimuovi blocco immagine'
                    }
                    title="Immagine della sezione"
                    className={`w-8 h-8 rounded-[10px] flex items-center justify-center transition-colors cursor-pointer ${
                      section.imageUrl !== undefined
                        ? 'bg-[#BEF264] text-[#111111]'
                        : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    <ImagePlus className="w-3.5 h-3.5" strokeWidth={2.25} />
                  </button>

                  {sections.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, -1)}
                        disabled={idx === 0}
                        aria-label="Sposta sezione in alto"
                        title="Sposta su"
                        className="w-8 h-8 rounded-[10px] bg-black/5 dark:bg-white/8 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" strokeWidth={2.25} />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveSection(idx, 1)}
                        disabled={idx === sections.length - 1}
                        aria-label="Sposta sezione in basso"
                        title="Sposta giù"
                        className="w-8 h-8 rounded-[10px] bg-black/5 dark:bg-white/8 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#111111] dark:hover:text-[#F5F5F5] disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" strokeWidth={2.25} />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSection(section.id)}
                        aria-label="Elimina sezione"
                        title="Elimina sezione"
                        className="w-8 h-8 rounded-[10px] bg-black/5 dark:bg-white/8 flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={2.25} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Borderless Typographic H2 Subheading Input */}
              <input
                type="text"
                value={section.heading ?? ''}
                onChange={(e) => updateSection(section.id, { heading: e.target.value })}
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

              {/* Optional Inline Section Image + Caption */}
              {section.imageUrl !== undefined && (
                <div className="pt-2 space-y-2.5">
                  {section.imageUrl ? (
                    <div className="space-y-2">
                      <div className="relative rounded-2xl overflow-hidden border border-black/8 dark:border-white/10">
                        <SwissImage
                          src={section.imageUrl}
                          alt={section.imageCaption || 'Immagine della sezione'}
                          aspectClassName="aspect-[16/10]"
                          className="rounded-2xl"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSection(section.id, {
                              imageUrl: undefined,
                              imageCaption: undefined,
                            })
                          }
                          aria-label="Rimuovi immagine della sezione"
                          className="absolute top-2.5 right-2.5 min-h-[30px] px-2.5 rounded-[10px] bg-black/65 backdrop-blur-md text-white text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" strokeWidth={2.25} />
                          <span>Rimuovi</span>
                        </button>
                      </div>
                      <input
                        type="text"
                        value={section.imageCaption ?? ''}
                        onChange={(e) => updateSection(section.id, { imageCaption: e.target.value })}
                        placeholder="Didascalia della foto..."
                        className="w-full bg-transparent border-b border-black/10 dark:border-white/10 pb-1.5 text-xs text-[#666666] dark:text-[#9A9A9A] placeholder:text-[#666666]/60 focus:outline-none focus:border-[#84CC16]"
                      />
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-dashed border-black/15 dark:border-white/15 p-3.5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="min-h-[36px] px-3.5 rounded-[10px] bg-white dark:bg-[#1E1E1E] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer">
                          {sectionUploadingId === section.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#84CC16]" strokeWidth={2.25} />
                              <span>Ottimizzazione...</span>
                            </>
                          ) : (
                            <>
                              <Camera className="w-3.5 h-3.5 text-[#84CC16] dark:text-[#A3E635]" strokeWidth={2.25} />
                              <span>Carica foto sezione</span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => void handleSectionFileChange(section.id, e)}
                            className="hidden"
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() =>
                            updateSection(section.id, {
                              imageUrl: undefined,
                              imageCaption: undefined,
                            })
                          }
                          className="text-xs font-medium text-[#666666] hover:text-[#EF4444] cursor-pointer"
                        >
                          Chiudi
                        </button>
                      </div>

                      <input
                        type="url"
                        value={section.imageUrl}
                        onChange={(e) => updateSection(section.id, { imageUrl: e.target.value })}
                        placeholder="Oppure incolla URL immagine..."
                        className="w-full bg-transparent border-b border-black/10 dark:border-white/10 pb-1.5 text-xs text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666]/60 focus:outline-none focus:border-[#84CC16]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </section>

        {/* Sleek Squircle-Icon Toolbar */}
        <div className="pt-3 flex flex-wrap items-center gap-2 border-t border-black/8 dark:border-white/10">
          <button
            type="button"
            onClick={addSection}
            className="min-h-[40px] pl-2 pr-3.5 rounded-[12px] liquid-glass text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 active:scale-[0.97] transition-all cursor-pointer"
          >
            <span className="w-6 h-6 rounded-[7px] bg-[#111111] dark:bg-[#BEF264] text-[#BEF264] dark:text-[#111111] inline-flex items-center justify-center shrink-0">
              <Plus className="w-3.5 h-3.5" strokeWidth={2.5} />
            </span>
            <span>Aggiungi Sezione</span>
          </button>

          <button
            type="button"
            onClick={handleToolbarAddImage}
            className="min-h-[40px] pl-2 pr-3.5 rounded-[12px] liquid-glass text-xs sm:text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-2 active:scale-[0.97] transition-all cursor-pointer"
          >
            <span className="w-6 h-6 rounded-[7px] bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#BEF264] inline-flex items-center justify-center shrink-0">
              <ImagePlus className="w-3.5 h-3.5" strokeWidth={2.25} />
            </span>
            <span>Immagine</span>
          </button>

          <button
            type="button"
            onClick={handleToolbarAddSource}
            className={`min-h-[40px] pl-2 pr-3.5 rounded-[12px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.97] transition-all cursor-pointer ${
              showSourcesBuilder
                ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                : 'liquid-glass text-[#111111] dark:text-[#F5F5F5]'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-[7px] inline-flex items-center justify-center shrink-0 ${
                showSourcesBuilder
                  ? 'bg-[#111111] text-[#BEF264]'
                  : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#BEF264]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={2.25} />
            </span>
            <span>Fonte</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFactsBuilder((v) => !v)}
            className={`min-h-[40px] pl-2 pr-3.5 rounded-[12px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.97] transition-all cursor-pointer ${
              showFactsBuilder
                ? 'bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111]'
                : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#A1A1A6]'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-[7px] inline-flex items-center justify-center shrink-0 ${
                showFactsBuilder
                  ? 'bg-[#BEF264] text-[#111111]'
                  : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" strokeWidth={2.25} />
            </span>
            <span>Dati Chiave</span>
          </button>

          <button
            type="button"
            onClick={handleToolbarTogglePoll}
            className={`min-h-[40px] pl-2 pr-3.5 rounded-[12px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.97] transition-all cursor-pointer ${
              showPollBuilder
                ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#A1A1A6]'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-[7px] inline-flex items-center justify-center shrink-0 ${
                showPollBuilder
                  ? 'bg-[#111111] text-[#BEF264]'
                  : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" strokeWidth={2.25} />
            </span>
            <span>Sondaggio</span>
          </button>

          <button
            type="button"
            onClick={handleToolbarToggleMarket}
            className={`min-h-[40px] pl-2 pr-3.5 rounded-[12px] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.97] transition-all cursor-pointer ${
              showMarketPicker || allSelectedTickers.length > 0
                ? 'bg-[#BEF264] text-[#111111] shadow-sm'
                : 'bg-black/5 dark:bg-white/8 text-[#666666] dark:text-[#A1A1A6]'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-[7px] inline-flex items-center justify-center shrink-0 ${
                showMarketPicker || allSelectedTickers.length > 0
                  ? 'bg-[#111111] text-[#BEF264]'
                  : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" strokeWidth={2.25} />
            </span>
            <span>+ Titolo / Borsa</span>
            {allSelectedTickers.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-[#111111]/12 text-[10.5px] font-bold tabular-nums-clean">
                {allSelectedTickers.length}
              </span>
            )}
          </button>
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

      {/* Collapsible Dynamic Global Market Ticker Autocomplete Picker */}
      {showMarketPicker && (
        <section
          ref={marketSectionRef}
          className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
              <TrendingUp className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
              <span>Cita titolo o indice</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowMarketPicker(false)}
              className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer shrink-0"
            >
              Chiudi
            </button>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 flex items-center rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 focus-within:ring-2 focus-within:ring-[#84CC16]/50">
              {marketSearching ? (
                <Loader2 className="w-4 h-4 text-[#84CC16] dark:text-[#BEF264] ml-3 shrink-0 animate-spin" />
              ) : (
                <Search className="w-4 h-4 text-[#666666] ml-3 shrink-0" />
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
                      setMarketQuery('');
                    } else if (normalizeCustomTickerInput(marketQuery)) {
                      handleAttachManualTicker();
                    }
                  }
                }}
                placeholder="Cerca ticker o azienda, es. RACE.MI, NVDA..."
                aria-label="Cerca ticker o azienda"
                className="w-full min-h-[42px] px-2.5 text-xs sm:text-sm bg-transparent text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none"
              />
              {marketQuery && (
                <button
                  type="button"
                  onClick={() => setMarketQuery('')}
                  aria-label="Cancella ricerca titoli"
                  className="mr-2.5 w-6 h-6 rounded-full bg-black/8 dark:bg-white/12 flex items-center justify-center text-[#666666] dark:text-[#F5F5F5] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {normalizeCustomTickerInput(marketQuery) && (
              <button
                type="button"
                onClick={handleAttachManualTicker}
                className="min-h-[42px] px-3.5 rounded-xl bg-[#BEF264] text-[#111111] text-xs font-semibold hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                Allega {normalizeCustomTickerInput(marketQuery)}
              </button>
            )}
          </div>

          {/* Autocomplete Dropdown Results */}
          {marketQuery.trim().length > 0 && (
            <div className="rounded-2xl bg-black/[0.025] dark:bg-[#141414] border border-black/8 dark:border-[#262626] overflow-hidden">
              {marketSearching && marketSearchResults.length === 0 ? (
                <div className="px-4 py-5 flex items-center justify-center gap-2 text-xs text-[#666666] dark:text-[#9A9A9A]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#84CC16] dark:text-[#BEF264]" />
                  <span>Ricerca per «{marketQuery.trim()}»...</span>
                </div>
              ) : (
                <div className="divide-y divide-black/6 dark:divide-[#262626] max-h-72 overflow-y-auto">
                  {marketSearchResults.map((item) => {
                    const resolved = resolveOrCreateMarketAsset(item.symbol);
                    const tickerCode = resolved?.code ?? item.symbol;
                    const isSelected = allSelectedTickers.includes(tickerCode);
                    return (
                      <div
                        key={`${item.symbol}-${item.exchange}`}
                        className={`px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                          isSelected
                            ? 'bg-[#BEF264]/20 dark:bg-[#BEF264]/10'
                            : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                        }`}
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
                          <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                            <span className="font-semibold text-[#111111]/75 dark:text-[#D4D4D4]">
                              {item.exchange}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.instrumentType}</span>
                            {item.currency && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{item.currency}</span>
                              </>
                            )}
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelectSearchTicker(item)}
                            className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'bg-[#BEF264] text-[#111111]'
                                : 'bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] hover:bg-[#BEF264] hover:text-[#111111]'
                            }`}
                          >
                            {isSelected ? 'Allegato' : 'Allega'}
                          </button>
                          <button
                            type="button"
                            onClick={() => insertTickerIntoDraft(item.symbol, item)}
                            title={`Inserisci $${item.symbol} nel testo`}
                            className="min-h-[30px] px-2 rounded-lg bg-black/5 dark:bg-white/8 hover:bg-[#BEF264] hover:text-[#111111] font-mono text-[10.5px] font-bold text-[#111111] dark:text-[#F5F5F5] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            +${item.symbol}
                          </button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Always-available manual custom ticker fallback row */}
                  {marketSearchSettled && normalizeCustomTickerInput(marketQuery) && (
                    <div className="px-3.5 py-2.5 bg-black/[0.02] dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A]">
                        {marketSearchResults.length === 0
                          ? marketSearchUnavailable
                            ? 'Ricerca momentaneamente non disponibile'
                            : `Nessun risultato per «${marketQuery.trim()}»`
                          : 'Simbolo personalizzato:'}
                      </p>
                      <button
                        type="button"
                        onClick={handleAttachManualTicker}
                        className="min-h-[32px] px-3 rounded-lg bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-[11px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Allega {normalizeCustomTickerInput(marketQuery)}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Collapsible "Fonti & Documenti Primari" Builder */}
      {showSourcesBuilder && (
        <section
          ref={sourcesSectionRef}
          className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
                <span>Fonti &amp; Documenti Primari</span>
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Allega comunicati ufficiali, delibere, studi o dataset verificabili dai lettori.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSourcesBuilder(false)}
              className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer"
            >
              Nascondi
            </button>
          </div>

          <div className="space-y-2.5">
            {sources.map((src) => (
              <div key={src.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={src.label}
                  onChange={(e) => updateSourceRow(src.id, 'label', e.target.value)}
                  placeholder="Titolo fonte (es. Bollettino RFI)"
                  aria-label="Titolo fonte primaria"
                  className="col-span-12 sm:col-span-5 min-h-[42px] px-3 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
                <input
                  type="url"
                  value={src.url}
                  onChange={(e) => updateSourceRow(src.id, 'url', e.target.value)}
                  placeholder="https://www.esempio.it/documento"
                  aria-label="URL fonte primaria"
                  className="col-span-11 sm:col-span-6 min-h-[42px] px-3 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
                <button
                  type="button"
                  onClick={() => removeSourceRow(src.id)}
                  aria-label="Rimuovi fonte"
                  className="col-span-1 min-h-[42px] rounded-xl flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addSourceRow}
            className="min-h-[38px] px-3.5 rounded-full bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Aggiungi altra fonte</span>
          </button>
        </section>
      )}

      {/* Optional "In Sintesi / Dati Chiave" Builder */}
      {showFactsBuilder && (
        <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5]">
                Riquadro In Sintesi / Dati Chiave
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Inserisci luoghi, cifre, date o punti chiave per aiutare il lettore a orientarsi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFactsBuilder(false)}
              className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer"
            >
              Nascondi
            </button>
          </div>

          <div className="space-y-2.5">
            {facts.map((row) => (
              <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={row.key}
                  onChange={(e) => updateFactRow(row.id, 'key', e.target.value)}
                  placeholder="Etichetta (es. Luogo)"
                  aria-label="Etichetta dato"
                  className="col-span-5 sm:col-span-4 min-h-[42px] px-3 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#666666] dark:text-[#A1A1A6] focus:text-[#111111] dark:focus:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateFactRow(row.id, 'value', e.target.value)}
                  placeholder="Valore (es. Centro storico, Sede locale)"
                  aria-label="Valore dato"
                  className="col-span-6 sm:col-span-7 min-h-[42px] px-3 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
                <button
                  type="button"
                  onClick={() => removeFactRow(row.id)}
                  aria-label="Rimuovi riga"
                  className="col-span-1 min-h-[42px] rounded-xl flex items-center justify-center text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addFactRow}
            className="min-h-[38px] px-3.5 rounded-full bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Aggiungi riga</span>
          </button>
        </section>
      )}

      {/* Optional Civic Poll ("Termometro dei Lettori") Builder */}
      {showPollBuilder && (
        <section
          ref={pollSectionRef}
          className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#84CC16] dark:text-[#A3E635]" />
                <span>Termometro dei Lettori · Sondaggio Civico</span>
              </h2>
              <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
                Una domanda neutra con 2 o 3 opzioni chiuse per misurare il sentiment senza rumore.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPollBuilder(false)}
              className="text-xs font-medium text-[#666666] dark:text-[#9A9A9A] hover:text-[#EF4444] cursor-pointer"
            >
              Nascondi
            </button>
          </div>

          <input
            type="text"
            value={pollQuestion}
            onChange={(e) => setPollQuestion(e.target.value)}
            placeholder="Domanda del sondaggio (es. Questa misura migliorerà il servizio nella tua zona?)"
            aria-label="Domanda del sondaggio civico"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
          />

          <div className="space-y-2">
            {pollOptions.map((opt, idx) => (
              <div key={opt.id} className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 text-[11px] font-bold text-[#666666] dark:text-[#9A9A9A] flex items-center justify-center shrink-0 tabular-nums-clean">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={opt.label}
                  onChange={(e) => updatePollOption(opt.id, e.target.value)}
                  placeholder={`Opzione ${idx + 1} (es. ${
                    idx === 0 ? 'Sì, passo avanti concreto' : idx === 1 ? 'No, misura insufficiente' : 'Servono più dati'
                  })`}
                  aria-label={`Opzione sondaggio ${idx + 1}`}
                  className="flex-1 min-h-[40px] px-3 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
                />
                {pollOptions.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removePollOption(opt.id)}
                    aria-label={`Rimuovi opzione ${idx + 1}`}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[#666666] hover:text-[#EF4444] cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {pollOptions.length < 3 && (
            <button
              type="button"
              onClick={addPollOption}
              className="min-h-[36px] px-3.5 rounded-full bg-black/5 dark:bg-white/8 border border-black/8 dark:border-white/10 text-xs font-semibold text-[#111111] dark:text-[#F5F5F5] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Aggiungi 3ª opzione</span>
            </button>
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

          <div className="flex flex-wrap items-center gap-1.5 pb-0.5">
            {sanitizeTagList([
              ...LOCAL_TAGS,
              ...(currentUser.preferredLocation ? [currentUser.preferredLocation] : []),
              ...(currentUser.followedLocations ?? []),
              ...localTags,
            ]).map((loc) => {
              const selected = localTags.some((l) => l.toLowerCase() === loc.toLowerCase());
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => toggleLocalTag(loc)}
                  aria-pressed={selected}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#BEF264] text-[#111111]'
                      : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                  }`}
                >
                  <span>{loc}</span>
                </button>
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
              className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
            />
            <button
              type="button"
              onClick={addCustomLocalTag}
              className="min-h-[40px] px-3.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Aggiungi
            </button>
          </div>
        </div>

        {/* Argomenti (Tag) */}
        <div className="pt-4 border-t border-black/8 dark:border-white/10 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#666666] dark:text-[#9A9A9A]">
              Argomenti (Tag)
            </h2>
            <span className="text-xs text-[#666666] dark:text-[#9A9A9A] tabular-nums-clean">
              {tags.length} selezionati
            </span>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar flex-nowrap pb-0.5">
            {TOPIC_TAGS.map((tag) => {
              const selected = tags.some((t) => t.toLowerCase() === tag.toLowerCase());
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  aria-pressed={selected}
                  className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#BEF264] text-[#111111]'
                      : 'bg-black/5 dark:bg-white/8 text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/14'
                  }`}
                >
                  {tag}
                </button>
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
              className="flex-1 min-h-[40px] px-3.5 rounded-xl bg-white/85 dark:bg-[#1A1A1A] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#111111] dark:text-[#F5F5F5] placeholder:text-[#666666] focus:outline-none focus:ring-2 focus:ring-[#84CC16]/50"
            />
            <button
              type="button"
              onClick={addCustomTag}
              className="min-h-[40px] px-3.5 rounded-full bg-[#111111] dark:bg-[#F5F5F5] text-white dark:text-[#111111] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Aggiungi
            </button>
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {tags.map((tag) => {
                const cleanTag = stripHashPrefix(tag);
                if (!cleanTag) return null;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="px-2.5 py-1 rounded-full bg-[#D9F99D] text-xs font-semibold text-[#111111] inline-flex items-center gap-1 hover:opacity-85 cursor-pointer"
                  >
                    <span>{cleanTag}</span>
                    <X className="w-3 h-3" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {formError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/25 px-4 py-3 text-sm font-medium text-[#EF4444]"
        >
          {formError}
        </div>
      )}

      <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <p className="text-xs text-[#666666] dark:text-[#9A9A9A]">
          {isEditMode
            ? 'Le modifiche saranno salvate su Supabase.'
            : canPublishDirectly(currentUser.accountRole)
            ? 'L’articolo sarà pubblicato immediatamente in Prima Pagina a tuo nome.'
            : 'Il tuo articolo verrà inviato in attesa di approvazione prima di apparire in Prima Pagina.'}
        </p>

        <div className="flex items-center justify-end gap-2.5">
          {isEditMode && (
            <button
              type="button"
              disabled={publishing}
              onClick={onCancel}
              className="min-h-[50px] px-6 rounded-full bg-black/5 dark:bg-white/10 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] hover:bg-black/10 dark:hover:bg-white/15 disabled:opacity-50 active:scale-[0.98] transition-all cursor-pointer whitespace-nowrap"
            >
              Annulla
            </button>
          )}

          <button
            type="submit"
            disabled={publishing}
            className="min-h-[50px] px-8 rounded-full bg-[#BEF264] text-[#111111] text-sm font-semibold shadow-sm hover:opacity-95 active:scale-[0.98] disabled:opacity-65 disabled:pointer-events-none transition-all duration-150 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            {publishing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{isEditMode ? 'Salvataggio modifiche...' : 'Invio in corso...'}</span>
              </>
            ) : (
              <span>
                {isEditMode
                  ? 'Salva modifiche'
                  : !canPublishDirectly(currentUser.accountRole)
                  ? 'Invia per approvazione'
                  : isLive
                  ? 'Pubblica in diretta'
                  : 'Pubblica articolo'}
              </span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
};
