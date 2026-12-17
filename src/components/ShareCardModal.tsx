import React, { useState } from 'react';
import { Share2, Download, Copy, Check } from 'lucide-react';
import { LuxuryModal } from './LuxuryModal';
import { ScrollShareEmblem, IslamicStarEmblem } from './IslamicIcons';
import { toArabicDigits } from '../utils/arabicNumbers';
import { getShareableAppUrl, shareContent } from '../platform';

export interface ShareVerseInput {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  text: string;
}

interface ShareCardModalProps {
  verse: ShareVerseInput;
  reciterName?: string;
  rewaya?: string;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  verse,
  reciterName = 'الشيخ فريد حسين',
  rewaya = 'حفص عن عاصم',
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const shareUrl = getShareableAppUrl(`surah=${verse.surahNumber}&ayah=${verse.ayahNumber}`);
  const shareText = `﴿ ${verse.text} ﴾\n[${verse.surahName}: ${toArabicDigits(verse.ayahNumber)}] — بصوت ${reciterName} (${rewaya})`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleNativeShare = async () => {
    const res = await shareContent({
      title: `تلاوة من سورة ${verse.surahName} — ${reciterName}`,
      text: shareText,
      url: shareUrl,
    });
    if (res === 'copied') {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleDownloadImage = async () => {
    setDownloading(true);
    try {
      const styles = getComputedStyle(document.documentElement);
      const bgCanvas = styles.getPropertyValue('--bg-canvas').trim() || '#F7F3EA';
      const bgSurface = styles.getPropertyValue('--bg-surface').trim() || '#FFFDF8';
      const inkPrimary = styles.getPropertyValue('--ink-primary').trim() || '#231A14';
      const inkMuted = styles.getPropertyValue('--ink-muted').trim() || '#695B4E';
      const accentPrimary = styles.getPropertyValue('--accent-primary').trim() || '#8D3C23';
      const accentGold = styles.getPropertyValue('--accent-gold').trim() || '#B8861B';

      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = bgCanvas;
      ctx.fillRect(0, 0, 1080, 1350);

      ctx.fillStyle = bgSurface;
      ctx.beginPath();
      ctx.roundRect(48, 48, 984, 1254, 40);
      ctx.fill();

      ctx.strokeStyle = accentPrimary;
      ctx.lineWidth = 10;
      ctx.strokeRect(48, 48, 984, 1254);

      ctx.strokeStyle = accentGold;
      ctx.lineWidth = 3;
      ctx.strokeRect(68, 68, 944, 1214);

      ctx.fillStyle = accentPrimary;
      ctx.font = 'bold 34px "Amiri Quran", "Amiri", serif';
      ctx.textAlign = 'center';
      ctx.fillText('بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', 540, 160);

      ctx.fillStyle = accentPrimary;
      ctx.beginPath();
      ctx.roundRect(350, 208, 380, 62, 31);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px "Tajawal", sans-serif';
      ctx.fillText(
        `سورة ${verse.surahName} · الآية ${toArabicDigits(verse.ayahNumber)}`,
        540,
        249
      );

      ctx.fillStyle = inkPrimary;
      ctx.font = '46px "Amiri Quran", "Amiri", serif';
      const words = verse.text.split(' ');
      let line = '';
      const lines: string[] = [];
      const maxWidth = 840;

      for (let n = 0; n < words.length; n++) {
        const testLine = `${line}${words[n]} `;
        if (ctx.measureText(testLine).width > maxWidth && n > 0) {
          lines.push(line.trim());
          line = `${words[n]} `;
        } else {
          line = testLine;
        }
      }
      if (line.trim()) lines.push(line.trim());

      const lineHeight = lines.length > 6 ? 68 : 82;
      const startY = Math.max(380, 640 - ((lines.length - 1) * lineHeight) / 2);
      lines.forEach((l, idx) => {
        const prefix = idx === 0 ? '﴿ ' : '';
        const suffix = idx === lines.length - 1 ? ' ﴾' : '';
        ctx.fillText(`${prefix}${l}${suffix}`, 540, startY + idx * lineHeight);
      });

      const bottomY = 1130;
      ctx.strokeStyle = accentGold;
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(140, bottomY - 56);
      ctx.lineTo(940, bottomY - 56);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = accentPrimary;
      ctx.font = 'bold 36px "Amiri", serif';
      ctx.fillText(reciterName, 540, bottomY);

      ctx.fillStyle = inkMuted;
      ctx.font = '26px "Tajawal", sans-serif';
      ctx.fillText(`برواية ${rewaya}`, 540, bottomY + 46);

      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `fareed-hussein-surah-${verse.surahNumber}-ayah-${verse.ayahNumber}.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <LuxuryModal
      isOpen={true}
      onClose={onClose}
      title="مشاركة الآية الكريمة"
      subtitle={`سورة ${verse.surahName} · الآية ${toArabicDigits(verse.ayahNumber)}`}
      icon={<ScrollShareEmblem className="w-6 h-6" />}
      maxWidthClass="max-w-md sm:max-w-lg"
      footer={
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleNativeShare}
            className="w-full min-h-[46px] flex items-center justify-center gap-2 py-2.5 px-4 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white font-bold shadow-md border border-[var(--border-hairline)] transition active:scale-[0.98] text-sm cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[var(--accent-gold-soft)]" />
            <span>مشاركة الآية والرابط</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadImage}
              disabled={downloading}
              className="min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl bg-[var(--accent-gold)] hover:opacity-90 text-white font-bold transition text-xs shadow-xs active:scale-95 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-4 h-4" />
              <span>{downloading ? 'جاري التوليد...' : 'حفظ كصورة'}</span>
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="min-h-[44px] flex items-center justify-center gap-1.5 py-2 px-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-primary)] text-[var(--ink-primary)] font-bold transition text-xs active:scale-95 cursor-pointer"
            >
              {copied ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4 text-[var(--accent-primary)]" />
              )}
              <span>{copied ? 'تم النسخ!' : 'نسخ النص والرابط'}</span>
            </button>
          </div>
        </div>
      }
    >
      <div className="p-6 sm:p-7 rounded-3xl bg-[var(--bg-surface)] border-2 border-[var(--border-hairline)] relative text-center shadow-md overflow-hidden">
        <div className="pointer-events-none absolute inset-2.5 rounded-2xl border border-[var(--border-hairline)] opacity-55" />

        <div className="relative z-10 flex items-center justify-center gap-2 text-[var(--accent-gold)] mb-3">
          <span className="h-px w-8 bg-[var(--accent-gold)]/50" />
          <IslamicStarEmblem className="w-5 h-5" />
          <span className="h-px w-8 bg-[var(--accent-gold)]/50" />
        </div>

        <div className="relative z-10 text-xs font-extrabold text-[var(--accent-primary)] tracking-wide mb-3 font-naskh">
          <span>سورة {verse.surahName}</span>
          <span className="mx-1.5 text-[var(--accent-gold)]" aria-hidden="true">·</span>
          <span className="tabular-nums">الآية {toArabicDigits(verse.ayahNumber)}</span>
        </div>

        <p className="relative z-10 font-quran text-xl sm:text-2xl text-[var(--ink-primary)] leading-[2.3] mb-5 px-1">
          ﴿ {verse.text} ﴾
        </p>

        <div className="relative z-10 pt-3.5 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <div className="w-9 h-9 rounded-2xl bg-[var(--hero-badge-bg)] flex items-center justify-center border border-[var(--border-hairline)] text-[var(--accent-primary)]">
            <IslamicStarEmblem className="w-4.5 h-4.5" />
          </div>
          <div className="text-right">
            <div className="text-xs font-extrabold text-[var(--accent-primary)]">{reciterName}</div>
            <div className="text-[11px] text-[var(--ink-muted)] font-medium">برواية {rewaya}</div>
          </div>
        </div>
      </div>
    </LuxuryModal>
  );
};
