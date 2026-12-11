import React, { useRef, useState } from 'react';
import {
  BadgeCheck,
  BookOpen,
  Camera,
  FileText,
  ImagePlus,
  Link2,
  ListChecks,
  Loader2,
  MapPin,
  Plus,
  Radio,
  Trash2,
  X,
} from 'lucide-react';
import {
  ArticleFormat,
  ArticleSection,
  FactRow,
  LOCAL_TAGS,
  NewArticleDraft,
  PrimarySource,
  TOPIC_TAGS,
  UserAccount,
} from '../types';
import { getInitials } from '../utils/dateUtils';
import { compressImageFile } from '../utils/imageUtils';
import { SwissImage } from './SwissImage';

interface ArticleEditorViewProps {
  currentUser: UserAccount;
  onPublish: (draft: NewArticleDraft) => void;
  onCancel: () => void;
}

const makeId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

export const ArticleEditorView: React.FC<ArticleEditorViewProps> = ({
  currentUser,
  onPublish,
  onCancel,
}) => {
  const [format, setFormat] = useState<ArticleFormat>('flash');
  const [isLive, setIsLive] = useState(true);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');

  const [coverImage, setCoverImage] = useState('');
  const [coverCaption, setCoverCaption] = useState('');
  const [coverMeta, setCoverMeta] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [showCoverUrlInput, setShowCoverUrlInput] = useState(false);

  const [showFactsBuilder, setShowFactsBuilder] = useState(false);
  const [facts, setFacts] = useState<FactRow[]>([
    { id: makeId('fact'), key: 'Luogo', value: '' },
    { id: makeId('fact'), key: 'Dato chiave', value: '' },
  ]);

  const [showSourcesBuilder, setShowSourcesBuilder] = useState(true);
  const [sources, setSources] = useState<PrimarySource[]>([
    { id: makeId('src'), label: '', url: '' },
  ]);

  const [sections, setSections] = useState<ArticleSection[]>([
    {
      id: makeId('sec'),
      heading: '',
      content: '',
    },
  ]);

  const [tags, setTags] = useState<string[]>(['Attualità']);
  const [customTagInput, setCustomTagInput] = useState('');
  const [localTags, setLocalTags] = useState<string[]>(['Italia']);
  const [customLocalInput, setCustomLocalInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCoverFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCoverUploading(true);
    setFormError(null);
    try {
      const result = await compressImageFile(file, 1000, 0.8);
      setCoverImage(result.dataUrl);
      setCoverMeta(`Foto ottimizzata · ${result.width}×${result.height}px (${result.kb} KB)`);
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

  const addParagraphSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: makeId('sec'),
        heading: '',
        content: '',
      },
    ]);
  };

  const addPhotoSection = () => {
    setSections((prev) => [
      ...prev,
      {
        id: makeId('sec'),
        heading: '',
        content: '',
        imageUrl: '',
        imageCaption: '',
      },
    ]);
  };

  const updateSection = (id: string, patch: Partial<ArticleSection>) => {
    setSections((prev) => prev.map((sec) => (sec.id === id ? { ...sec, ...patch } : sec)));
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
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

    onPublish({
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
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8 pb-14 space-y-6"
    >
      {/* Top Bar: Redazione & Logged-In Author Chip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7]">
            Redazione
          </h1>
          <div className="flex items-center gap-2 text-xs text-[#6E6E73] dark:text-[#8E8E93]">
            <span className="w-5 h-5 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-[10px] font-bold flex items-center justify-center">
              {getInitials(currentUser.name)}
            </span>
            <span>
              Pubblichi come{' '}
              <strong className="text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1">
                {currentUser.name}
                {currentUser.verified && (
                  <BadgeCheck className="w-3.5 h-3.5 text-[#007AFF] dark:text-[#0A84FF]" />
                )}
              </strong>{' '}
              ({currentUser.handle})
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onCancel}
          className="self-start sm:self-auto min-h-[40px] px-4 rounded-full liquid-glass text-sm font-medium text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
        >
          Annulla
        </button>
      </div>

      {/* Format Selector Pill */}
      <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setFormat('flash')}
            className={`min-h-[54px] px-4 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
              format === 'flash'
                ? 'bg-[#FF3B30] dark:bg-[#FF453A] border-transparent text-white shadow-sm'
                : 'bg-white/60 dark:bg-white/5 border-black/5 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7]'
            }`}
          >
            <Radio className="w-5 h-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold leading-tight">Notizia Flash (Tempo Reale)</p>
              <p
                className={`text-xs mt-0.5 ${
                  format === 'flash' ? 'text-white/85' : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                Aggiornamento rapido con Live Thread
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setFormat('deep-dive')}
            className={`min-h-[54px] px-4 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
              format === 'deep-dive'
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] border-transparent text-white shadow-sm'
                : 'bg-white/60 dark:bg-white/5 border-black/5 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7]'
            }`}
          >
            <BookOpen className="w-5 h-5 shrink-0" />
            <div>
              <p className="text-sm font-semibold leading-tight">Approfondimento</p>
              <p
                className={`text-xs mt-0.5 ${
                  format === 'deep-dive' ? 'text-white/85' : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                Inchiesta, reportage o analisi editoriale
              </p>
            </div>
          </button>
        </div>

        {format === 'flash' && (
          <label className="flex items-center justify-between gap-3 pt-1 cursor-pointer select-none">
            <span className="text-xs sm:text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7]">
              Mostra contrassegno «In Diretta» e attiva il Live Thread
            </span>
            <input
              type="checkbox"
              checked={isLive}
              onChange={(e) => setIsLive(e.target.checked)}
              className="w-5 h-5 accent-[#FF3B30] cursor-pointer"
            />
          </label>
        )}
      </section>

      {/* Headline & Lead */}
      <section className="rounded-3xl liquid-glass p-5 sm:p-6 space-y-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={
            format === 'flash'
              ? 'Titolo della notizia (es. Torino, inaugurato il nuovo tram...)'
              : 'Titolo dell’approfondimento...'
          }
          aria-label="Titolo dell'articolo"
          className="w-full bg-transparent text-2xl sm:text-3xl font-bold tracking-tight text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73]/50 dark:placeholder:text-[#8E8E93]/50 focus:outline-none"
        />

        <textarea
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Sottotitolo / Lead: riassumi i fatti essenziali in 1–2 frasi chiare..."
          aria-label="Sottotitolo o sommario"
          className="w-full p-3.5 rounded-xl bg-white/75 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm sm:text-base leading-relaxed text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 resize-y"
        />
      </section>

      {/* Cover Image Upload (Client-Side Canvas Compression) */}
      <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Immagine di copertina
          </h2>
          {coverMeta && (
            <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
              {coverMeta}
            </span>
          )}
        </div>

        {coverImage && (
          <div className="relative rounded-2xl overflow-hidden border border-black/5 dark:border-white/10">
            <SwissImage
              src={coverImage}
              alt={title || 'Copertina articolo'}
              aspectClassName="aspect-[16/9]"
              className="rounded-2xl"
            />
            <button
              type="button"
              onClick={() => {
                setCoverImage('');
                setCoverMeta(null);
              }}
              aria-label="Rimuovi foto di copertina"
              className="absolute top-3 right-3 min-h-[36px] px-3 rounded-full bg-black/65 backdrop-blur-md text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Rimuovi</span>
            </button>
          </div>
        )}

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
            className="min-h-[42px] px-4 rounded-full bg-white/90 dark:bg-[#2C2C2E] border border-black/10 dark:border-white/10 text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-2 hover:opacity-90 transition-opacity cursor-pointer"
          >
            {coverUploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#007AFF]" />
                <span>Compressione foto...</span>
              </>
            ) : (
              <>
                <Camera className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>{coverImage ? 'Sostituisci foto' : 'Carica da fotocamera o galleria'}</span>
              </>
            )}
          </label>

          <button
            type="button"
            onClick={() => setShowCoverUrlInput((v) => !v)}
            className="min-h-[42px] px-4 rounded-full bg-black/5 dark:bg-white/10 text-sm font-medium text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Link2 className="w-4 h-4" />
            <span>URL immagine</span>
          </button>
        </div>

        {showCoverUrlInput && (
          <input
            type="url"
            value={coverImage.startsWith('data:') ? '' : coverImage}
            onChange={(e) => {
              setCoverImage(e.target.value);
              setCoverMeta(null);
            }}
            placeholder="https://esempio.it/foto-cronaca.jpg"
            aria-label="URL immagine di copertina"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
          />
        )}

        {(coverImage || coverCaption) && (
          <input
            type="text"
            value={coverCaption}
            onChange={(e) => setCoverCaption(e.target.value)}
            placeholder="Didascalia e credito fotografico..."
            aria-label="Didascalia immagine di copertina"
            className="w-full min-h-[42px] px-3.5 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
          />
        )}
      </section>

      {/* Body Paragraphs & Inline Photos */}
      <section className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Corpo dell’articolo
          </h2>
          <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
            {sections.length} {sections.length === 1 ? 'blocco' : 'blocchi'}
          </span>
        </div>

        {sections.map((section, idx) => (
          <div key={section.id} className="rounded-2xl liquid-glass p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={section.heading ?? ''}
                onChange={(e) => updateSection(section.id, { heading: e.target.value })}
                placeholder={
                  idx === 0
                    ? 'Titoletto di sezione (opzionale)'
                    : `Titoletto paragrafo ${idx + 1} (opzionale)`
                }
                aria-label={`Titoletto blocco ${idx + 1}`}
                className="flex-1 bg-transparent text-base font-bold text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73]/60 dark:placeholder:text-[#8E8E93]/60 focus:outline-none"
              />
              {sections.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSection(section.id)}
                  aria-label="Elimina blocco"
                  className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#FF3B30] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>

            <textarea
              rows={format === 'flash' ? 4 : 5}
              value={section.content}
              onChange={(e) => updateSection(section.id, { content: e.target.value })}
              placeholder="Scrivi il testo in modo chiaro, verificato e diretto..."
              className="w-full p-3.5 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm sm:text-[15px] leading-relaxed text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] dark:placeholder:text-[#8E8E93] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40 resize-y"
            />

            {section.imageUrl !== undefined && (
              <div className="rounded-xl bg-white/60 dark:bg-[#161618]/80 border border-black/5 dark:border-white/10 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    Foto inline nel testo
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSection(section.id, {
                        imageUrl: undefined,
                        imageCaption: undefined,
                      })
                    }
                    className="text-xs font-medium text-[#FF3B30] dark:text-[#FF453A] hover:underline cursor-pointer"
                  >
                    Rimuovi
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <label className="min-h-[42px] px-3.5 rounded-full bg-white dark:bg-[#2C2C2E] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center gap-2 cursor-pointer">
                    <Camera className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                    <span>Carica foto</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleSectionFileChange(section.id, e)}
                      className="hidden"
                    />
                  </label>

                  <input
                    type="url"
                    value={section.imageUrl.startsWith('data:') ? '' : section.imageUrl}
                    onChange={(e) => updateSection(section.id, { imageUrl: e.target.value })}
                    placeholder="Oppure incolla URL immagine..."
                    className="min-h-[42px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                  />
                </div>

                <input
                  type="text"
                  value={section.imageCaption ?? ''}
                  onChange={(e) => updateSection(section.id, { imageCaption: e.target.value })}
                  placeholder="Didascalia della foto..."
                  className="w-full min-h-[40px] px-3.5 rounded-xl bg-white dark:bg-[#1C1C1E] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />

                {section.imageUrl && (
                  <div className="max-w-sm rounded-xl overflow-hidden border border-black/5 dark:border-white/10">
                    <SwissImage
                      src={section.imageUrl}
                      alt={section.imageCaption || 'Immagine allegata'}
                      aspectClassName="aspect-[16/10]"
                      className="rounded-xl"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={addParagraphSection}
            className="min-h-[42px] px-4 rounded-full liquid-glass text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5 hover:opacity-85 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Aggiungi paragrafo</span>
          </button>

          <button
            type="button"
            onClick={addPhotoSection}
            className="min-h-[42px] px-4 rounded-full liquid-glass text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5 hover:opacity-85 transition-opacity cursor-pointer"
          >
            <ImagePlus className="w-4 h-4" />
            <span>Aggiungi foto inline</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFactsBuilder((v) => !v)}
            className={`min-h-[42px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              showFactsBuilder
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7]'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>
              {showFactsBuilder ? 'Dati / In Sintesi attivo' : 'Aggiungi Dati / In Sintesi'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowSourcesBuilder((v) => !v)}
            className={`min-h-[42px] px-4 rounded-full text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              showSourcesBuilder
                ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                : 'liquid-glass text-[#1D1D1F] dark:text-[#F5F5F7]'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>
              {showSourcesBuilder ? 'Fonti Primarie attivo' : 'Aggiungi Fonti Primarie'}
            </span>
          </button>
        </div>
      </section>

      {/* Optional "Fonti & Documenti Primari" Verifiable Builder */}
      {showSourcesBuilder && (
        <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-[#007AFF] dark:text-[#0A84FF]" />
                <span>Fonti &amp; Documenti Primari</span>
              </h2>
              <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                Allega comunicati ufficiali, delibere, studi o dataset verificabili dai lettori.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowSourcesBuilder(false)}
              className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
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
                  className="col-span-12 sm:col-span-5 min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />
                <input
                  type="url"
                  value={src.url}
                  onChange={(e) => updateSourceRow(src.id, 'url', e.target.value)}
                  placeholder="https://www.esempio.it/documento"
                  aria-label="URL fonte primaria"
                  className="col-span-11 sm:col-span-6 min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-xs sm:text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />
                <button
                  type="button"
                  onClick={() => removeSourceRow(src.id)}
                  aria-label="Rimuovi fonte"
                  className="col-span-1 min-h-[42px] rounded-xl flex items-center justify-center text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addSourceRow}
            className="min-h-[40px] px-4 rounded-full bg-white/90 dark:bg-[#2C2C2E] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Aggiungi fonte</span>
          </button>
        </section>
      )}

      {/* Optional "In Sintesi / Dati Chiave" Key-Value Builder */}
      {showFactsBuilder && (
        <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
                Riquadro In Sintesi / Dati Chiave
              </h2>
              <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93]">
                Inserisci luoghi, cifre, date o punti chiave per aiutare il lettore a orientarsi.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFactsBuilder(false)}
              className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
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
                  className="col-span-5 sm:col-span-4 min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#6E6E73] dark:text-[#A1A1A6] focus:text-[#1D1D1F] dark:focus:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />
                <input
                  type="text"
                  value={row.value}
                  onChange={(e) => updateFactRow(row.id, 'value', e.target.value)}
                  placeholder="Valore (es. Milano, Porta Garibaldi)"
                  aria-label="Valore dato"
                  className="col-span-6 sm:col-span-7 min-h-[42px] px-3 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
                />
                <button
                  type="button"
                  onClick={() => removeFactRow(row.id)}
                  aria-label="Rimuovi riga"
                  className="col-span-1 min-h-[42px] rounded-xl flex items-center justify-center text-[#6E6E73] dark:text-[#8E8E93] hover:text-[#FF3B30] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={addFactRow}
            className="min-h-[40px] px-4 rounded-full bg-white/90 dark:bg-[#2C2C2E] border border-black/10 dark:border-white/10 text-xs sm:text-sm font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Aggiungi riga</span>
          </button>
        </section>
      )}

      {/* Territorio / Local Tags */}
      <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#FF3B30] dark:text-[#FF453A]" />
            <span>Territorio / Città</span>
          </h2>
          <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
            {localTags.length} selezionati
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {LOCAL_TAGS.map((loc) => {
            const selected = localTags.some((l) => l.toLowerCase() === loc.toLowerCase());
            return (
              <button
                key={loc}
                type="button"
                onClick={() => toggleLocalTag(loc)}
                aria-pressed={selected}
                className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-medium inline-flex items-center gap-1 transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#FF3B30] dark:bg-[#FF453A] text-white'
                    : 'bg-white/80 dark:bg-[#2C2C2E] border border-black/5 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7]'
                }`}
              >
                <MapPin className="w-3 h-3" />
                <span>#{loc}</span>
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
            placeholder="Aggiungi un altro comune o regione (es. Bologna, Palermo)..."
            aria-label="Nuovo tag territoriale"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#FF3B30]/40"
          />
          <button
            type="button"
            onClick={addCustomLocalTag}
            className="min-h-[44px] px-4 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Aggiungi
          </button>
        </div>
      </section>

      {/* Topic #Tags */}
      <section className="rounded-3xl liquid-glass p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7]">
            Argomenti e Sezioni (#Tag)
          </h2>
          <span className="text-xs text-[#6E6E73] dark:text-[#8E8E93] tabular-nums-clean">
            {tags.length} selezionati
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {TOPIC_TAGS.map((tag) => {
            const selected = tags.some((t) => t.toLowerCase() === tag.toLowerCase());
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                aria-pressed={selected}
                className={`min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#007AFF] dark:bg-[#0A84FF] text-white'
                    : 'bg-white/80 dark:bg-[#2C2C2E] border border-black/5 dark:border-white/10 text-[#1D1D1F] dark:text-[#F5F5F7]'
                }`}
              >
                #{tag}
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
            placeholder="Aggiungi un #tag personalizzato (es. Clima, Mobilità)..."
            aria-label="Nuovo tag personalizzato"
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-white/80 dark:bg-[#161618] border border-black/10 dark:border-white/10 text-sm text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#6E6E73] focus:outline-none focus:ring-2 focus:ring-[#007AFF]/40"
          />
          <button
            type="button"
            onClick={addCustomTag}
            className="min-h-[44px] px-4 rounded-full bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#000000] text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            Aggiungi
          </button>
        </div>

        {tags.length > 0 && (
          <div className="pt-2 border-t border-black/5 dark:border-white/10 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className="min-h-[34px] px-3 rounded-full bg-black/5 dark:bg-white/10 text-xs font-medium text-[#1D1D1F] dark:text-[#F5F5F7] inline-flex items-center gap-1.5 hover:text-[#FF3B30] cursor-pointer"
              >
                <span>#{tag}</span>
                <X className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        )}
      </section>

      {formError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FF3B30]/10 border border-[#FF3B30]/25 px-4 py-3 text-sm font-medium text-[#FF3B30] dark:text-[#FF453A]"
        >
          {formError}
        </div>
      )}

      <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93]">
          L’articolo sarà pubblicato immediatamente in Prima Pagina a tuo nome.
        </p>

        <button
          type="submit"
          className="min-h-[50px] px-8 rounded-full bg-[#007AFF] dark:bg-[#0A84FF] text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
        >
          {format === 'flash' ? 'Pubblica notizia ora' : 'Pubblica approfondimento'}
        </button>
      </div>
    </form>
  );
};
