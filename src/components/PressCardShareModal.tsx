import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Share2, Sparkles, X } from 'lucide-react';
import { Article } from '../types';
import { formatMastheadDate } from '../utils/dateUtils';
import { stripHashPrefix } from '../utils/tagUtils';

interface PressCardShareModalProps {
  open: boolean;
  article: Article;
  onClose: () => void;
}

const CARD_W = 1080;
const CARD_H = 1350;

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawQuoteMarksLogo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number
) {
  ctx.save();
  drawRoundedRect(ctx, x, y, size, size, size * 0.24);
  ctx.fillStyle = '#D1F98E';
  ctx.fill();

  // Scale internal 512x512 vector coordinates into `size`
  ctx.translate(x, y);
  ctx.scale(size / 512, size / 512);
  ctx.fillStyle = '#111111';

  // Left opening quote mark
  const leftPath = new Path2D(
    'M228 156C228 142 214 134 201 141C141 174 102 225 102 292V334C102 355 119 372 140 372H208C229 372 246 355 246 334V274C246 256 232 242 214 240C205 239 199 231 201 222C205 203 215 186 225 170C227 166 228 161 228 156Z'
  );
  ctx.fill(leftPath);

  // Right closing quote mark
  const rightPath = new Path2D(
    'M284 356C284 370 298 378 311 371C371 338 410 287 410 220V178C410 157 393 140 372 140H304C283 140 266 157 266 178V238C266 256 280 270 298 272C307 273 313 281 311 290C307 309 297 326 287 342C285 346 284 351 284 356Z'
  );
  ctx.fill(rightPath);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  // Ellipsis if remaining words exist
  const joined = lines.join(' ');
  if (joined.length < text.trim().length && lines.length > 0) {
    let last = lines[lines.length - 1];
    while (last.length > 3 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd();
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function renderPressCard(canvas: HTMLCanvasElement, article: Article) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  canvas.width = CARD_W;
  canvas.height = CARD_H;

  // 1. Obsidian-Black Editorial Background (#0A0A0A)
  ctx.fillStyle = '#0A0A0A';
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Subtle ambient Citron-Lime top-right glow & bottom-left mist
  const topGlow = ctx.createRadialGradient(930, 140, 20, 930, 140, 560);
  topGlow.addColorStop(0, 'rgba(190, 242, 100, 0.14)');
  topGlow.addColorStop(1, 'rgba(10, 10, 10, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const bottomGlow = ctx.createRadialGradient(140, 1220, 20, 140, 1220, 520);
  bottomGlow.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  bottomGlow.addColorStop(1, 'rgba(10, 10, 10, 0)');
  ctx.fillStyle = bottomGlow;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // 2. Outer Frosted Glass Architectural Frame
  const pad = 48;
  drawRoundedRect(ctx, pad, pad, CARD_W - pad * 2, CARD_H - pad * 2, 48);
  ctx.fillStyle = 'rgba(22, 22, 24, 0.78)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.stroke();

  const innerX = pad + 56;
  const innerRight = CARD_W - pad - 56;
  const contentW = innerRight - innerX;

  // 3. Top Header: Citron-Lime Quote-Marks Logo + Wordmark + Date
  const headerY = pad + 56;
  drawQuoteMarksLogo(ctx, innerX, headerY, 68);

  const fontStack =
    '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';

  ctx.fillStyle = '#F5F5F5';
  ctx.font = `700 36px ${fontStack}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('Fonte', innerX + 88, headerY + 35);
  const fonteW = ctx.measureText('Fonte').width;

  ctx.fillStyle = 'rgba(245, 245, 245, 0.78)';
  ctx.font = `400 36px ${fontStack}`;
  ctx.fillText(' Aperta', innerX + 88 + fonteW, headerY + 35);

  // Right Date Label
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(245, 245, 245, 0.55)';
  ctx.font = `600 22px ${fontStack}`;
  ctx.fillText(formatMastheadDate(new Date(article.publishedAt)), innerRight, headerY + 35);
  ctx.textAlign = 'left';

  // Hairline divider
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, headerY + 104);
  ctx.lineTo(innerRight, headerY + 104);
  ctx.stroke();

  // 4. Format Kicker & Tags Row
  let cursorY = headerY + 154;
  ctx.textBaseline = 'alphabetic';

  const kickerText =
    article.format === 'flash'
      ? article.isLive
        ? 'IN DIRETTA'
        : 'ULTIMA ORA'
      : 'APPROFONDIMENTO';

  ctx.font = `700 22px ${fontStack}`;
  const kickerW = ctx.measureText(kickerText).width + 38;
  drawRoundedRect(ctx, innerX, cursorY - 30, kickerW, 44, 22);
  ctx.fillStyle = article.format === 'flash' ? 'rgba(239, 68, 68, 0.18)' : '#BEF264';
  ctx.fill();

  ctx.fillStyle = article.format === 'flash' ? '#F87171' : '#111111';
  ctx.fillText(kickerText, innerX + 19, cursorY);

  // City & Topic Tags next to kicker
  const allTags = [
    ...article.localTags.filter((l) => stripHashPrefix(l).toLowerCase() !== 'italia').slice(0, 1),
    ...article.tags.slice(0, 2),
  ]
    .map((t) => stripHashPrefix(t))
    .filter(Boolean);

  let tagX = innerX + kickerW + 16;
  ctx.font = `600 22px ${fontStack}`;
  for (const tag of allTags) {
    const tw = ctx.measureText(tag).width + 32;
    if (tagX + tw > innerRight) break;
    drawRoundedRect(ctx, tagX, cursorY - 30, tw, 44, 22);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fill();
    ctx.fillStyle = 'rgba(245, 245, 245, 0.88)';
    ctx.fillText(tag, tagX + 16, cursorY);
    tagX += tw + 12;
  }

  // 5. Massive Crisp Article Headline
  cursorY += 98;
  ctx.fillStyle = '#F5F5F5';
  const headlineSize = article.title.length > 90 ? 58 : 66;
  const headlineLineH = headlineSize * 1.16;
  ctx.font = `700 ${headlineSize}px ${fontStack}`;
  const headlineLines = wrapTextLines(ctx, article.title, contentW, 5);
  for (const line of headlineLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += headlineLineH;
  }

  // 6. Editorial Lead / Summary
  cursorY += 26;
  ctx.fillStyle = 'rgba(245, 245, 245, 0.68)';
  ctx.font = `400 30px ${fontStack}`;
  const summaryLines = wrapTextLines(ctx, article.summary, contentW, 4);
  for (const line of summaryLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += 44;
  }

  // 7. Key Highlight Fact Tile (if present)
  const firstFact = article.facts?.[0];
  if (firstFact && cursorY < 980) {
    cursorY += 24;
    drawRoundedRect(ctx, innerX, cursorY, contentW, 108, 26);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = 'rgba(245, 245, 245, 0.55)';
    ctx.font = `700 18px ${fontStack}`;
    ctx.fillText(firstFact.key.toUpperCase(), innerX + 28, cursorY + 40);

    ctx.fillStyle = '#BEF264';
    ctx.font = `700 28px ${fontStack}`;
    const factVal = wrapTextLines(ctx, firstFact.value, contentW - 56, 1)[0] ?? firstFact.value;
    ctx.fillText(factVal, innerX + 28, cursorY + 82);
  }

  // 8. Bottom Footer Bar: Author(s) + "✓ Fonti Verificabili" Citron-Lime Badge
  const footerTop = CARD_H - pad - 184;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, footerTop);
  ctx.lineTo(innerRight, footerTop);
  ctx.stroke();

  // Author Avatar Badge
  const authorY = footerTop + 44;
  drawRoundedRect(ctx, innerX, authorY, 74, 74, 22);
  ctx.fillStyle = '#F5F5F5';
  ctx.fill();

  const initials = article.authorName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  ctx.fillStyle = '#111111';
  ctx.font = `700 28px ${fontStack}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(initials, innerX + 37, authorY + 38);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const authorTitle = article.coAuthor
    ? `${article.authorName} & ${article.coAuthor.name}`
    : article.authorName;
  const authorSub = article.coAuthor
    ? `${article.authorHandle} · ${article.coAuthor.handle}`
    : `${article.authorHandle} · ${article.authorRole}`;

  ctx.fillStyle = '#F5F5F5';
  ctx.font = `700 28px ${fontStack}`;
  ctx.fillText(
    wrapTextLines(ctx, authorTitle, contentW - 380, 1)[0] ?? authorTitle,
    innerX + 94,
    authorY + 32
  );

  ctx.fillStyle = 'rgba(245, 245, 245, 0.58)';
  ctx.font = `500 22px ${fontStack}`;
  ctx.fillText(
    wrapTextLines(ctx, authorSub, contentW - 380, 1)[0] ?? authorSub,
    innerX + 94,
    authorY + 64
  );

  // "✓ Fonti Verificabili" Citron-Lime Badge on Right
  const sourceCount = article.sources?.length ?? 0;
  const badgeLabel =
    sourceCount > 0 ? `✓ Fonti Verificabili (${sourceCount})` : '✓ Fonti Verificabili';
  ctx.font = `700 22px ${fontStack}`;
  const badgeW = ctx.measureText(badgeLabel).width + 44;
  const badgeX = innerRight - badgeW;
  const badgeY = authorY + 12;

  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 52, 26);
  ctx.fillStyle = '#BEF264';
  ctx.fill();

  ctx.fillStyle = '#111111';
  ctx.textBaseline = 'middle';
  ctx.fillText(badgeLabel, badgeX + 22, badgeY + 27);
}

export const PressCardShareModal: React.FC<PressCardShareModalProps> = ({
  open,
  article,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderPressCard(canvas, article);
    try {
      setPreviewUrl(canvas.toDataURL('image/png'));
    } catch {
      setPreviewUrl(null);
    }
  }, [open, article]);

  if (!open) return null;

  const shareUrl = `${window.location.origin}${window.location.pathname}#articolo-${article.id}`;
  const fileName = `fonte-aperta-${article.id.slice(0, 32)}.png`;

  const flashStatus = (msg: string) => {
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3000);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${article.title} — ${shareUrl}`);
        setCopiedLink(true);
        flashStatus('Link copiato negli appunti');
        window.setTimeout(() => setCopiedLink(false), 2500);
      } else {
        flashStatus('Link pronto dalla barra indirizzi');
      }
    } catch {
      flashStatus('Impossibile copiare automaticamente');
    }
  };

  const handleDownloadCard = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    flashStatus('Card Stampa salvata in formato PNG (1080×1350)');
  };

  const handleShareCard = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/png')
      );
      if (blob && typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        const file = new File([blob], fileName, { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `${article.title} — Fonte Aperta`,
            text: `${article.title}\n${shareUrl}`,
            files: [file],
          });
          flashStatus('Card Stampa condivisa');
          return;
        }
        await navigator.share({
          title: `${article.title} — Fonte Aperta`,
          text: article.summary,
          url: shareUrl,
        });
        flashStatus('Articolo condiviso');
        return;
      }
      handleDownloadCard();
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        handleDownloadCard();
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="press-card-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/55 backdrop-blur-md ios-backdrop-enter"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] flex flex-col rounded-t-3xl sm:rounded-3xl liquid-glass-sheet ios-sheet-enter overflow-hidden pb-safe">
        {/* Grabber */}
        <div className="pt-2.5 pb-1 flex justify-center shrink-0">
          <span
            aria-hidden="true"
            className="w-10 h-1.5 rounded-full bg-black/15 dark:bg-white/25"
          />
        </div>

        {/* Header */}
        <div className="px-5 pt-2 pb-3.5 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-[10px] bg-[#BEF264] text-[#111111] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" strokeWidth={2.3} />
            </span>
            <div>
              <h2
                id="press-card-title"
                className="text-base font-bold tracking-[-0.015em] text-[#111111] dark:text-[#F5F5F5]"
              >
                Condividi &amp; Card Stampa
              </h2>
              <p className="text-[11px] text-[#666666] dark:text-[#9A9A9A]">
                Pronta per WhatsApp e Instagram Stories (1080×1350)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi condivisione"
            className="w-9 h-9 rounded-[10px] bg-black/5 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 active:scale-[0.94] transition-all cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={2.35} />
          </button>
        </div>

        {/* Hidden high-resolution offscreen canvas */}
        <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

        {/* Body */}
        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Quick Copy Link Row */}
          <button
            type="button"
            onClick={() => void handleCopyLink()}
            className="w-full min-h-[46px] px-4 rounded-2xl bg-black/[0.04] dark:bg-white/[0.06] border border-black/8 dark:border-white/10 flex items-center justify-between gap-3 hover:bg-black/[0.07] dark:hover:bg-white/[0.1] active:scale-[0.99] transition-all cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#111111] dark:text-[#F5F5F5] truncate">
              {copiedLink ? (
                <Check className="w-4 h-4 text-[#4D7C0F] dark:text-[#BEF264] shrink-0" strokeWidth={2.4} />
              ) : (
                <Copy className="w-4 h-4 text-[#666666] dark:text-[#9A9A9A] shrink-0" strokeWidth={2.25} />
              )}
              <span>{copiedLink ? 'Link copiato negli appunti' : 'Copia link dell’articolo'}</span>
            </span>
            <span className="text-[11px] font-semibold text-[#666666] dark:text-[#9A9A9A] shrink-0">
              {copiedLink ? 'Fatto' : 'Copia'}
            </span>
          </button>

          {/* Live Graphic Press Card Preview */}
          <div className="flex justify-center">
            <div className="w-full max-w-[300px] aspect-[4/5] rounded-2xl overflow-hidden border border-black/12 dark:border-white/15 bg-[#0A0A0A] shadow-xl">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={`Anteprima Card Stampa: ${article.title}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-white/50">
                  Generazione Card Stampa...
                </div>
              )}
            </div>
          </div>

          {statusMessage && (
            <p
              role="status"
              className="text-center text-xs font-semibold text-[#3F6212] dark:text-[#BEF264]"
            >
              {statusMessage}
            </p>
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleDownloadCard}
              className="min-h-[46px] px-4 rounded-[14px] bg-black/6 dark:bg-white/10 text-[#111111] dark:text-[#F5F5F5] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-85 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" strokeWidth={2.25} />
              <span>Scarica Immagine</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareCard()}
              className="min-h-[46px] px-4 rounded-[14px] bg-[#BEF264] text-[#111111] text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4 shrink-0" strokeWidth={2.3} />
              <span>Condividi Card</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
