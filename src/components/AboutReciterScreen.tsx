import React, { useState } from 'react';
import type { MakerPlatform, ReciterProfile } from '../types';
import { Share2, Check, ExternalLink, ChevronRight } from 'lucide-react';
import {
  IslamicStarEmblem,
  IlluminatedMushafIcon,
  ReciterPortraitSealIcon,
  IslamicCornerFlourish,
  MakerPlatformIcon,
} from './IslamicIcons';
import { ReciterPortrait } from './ReciterPortrait';
import { getShareableAppUrl, shareContent } from '../platform';

interface AboutReciterScreenProps {
  reciterProfile: ReciterProfile;
  onBack?: () => void;
}

const CHANNEL_META: Array<{
  key: keyof ReciterProfile['socialLinks'];
  platform: MakerPlatform;
  label: string;
}> = [
  { key: 'youtube', platform: 'youtube', label: 'قناة يوتيوب الرسمية' },
  { key: 'telegram', platform: 'telegram', label: 'قناة تيليجرام' },
  { key: 'whatsapp', platform: 'whatsapp', label: 'التواصل عبر واتساب' },
  { key: 'instagram', platform: 'instagram', label: 'حساب إنستغرام' },
  { key: 'facebook', platform: 'facebook', label: 'صفحة فيسبوك' },
  { key: 'x', platform: 'x', label: 'حساب X' },
  { key: 'website', platform: 'website', label: 'الموقع الرسمي' },
];

export const AboutReciterScreen: React.FC<AboutReciterScreenProps> = ({
  reciterProfile,
  onBack,
}) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const activeLinks = CHANNEL_META.filter((item) => {
    const val = reciterProfile.socialLinks?.[item.key];
    return Boolean(val && val.trim().length > 0);
  });

  const handleShareProfile = async () => {
    const res = await shareContent({
      title: reciterProfile.name || 'القارئ الشيخ فريد حسين',
      text: `${reciterProfile.name || 'القارئ الشيخ فريد حسين'} — تلاوات قرآنية خاشعة برواية حفص عن عاصم`,
      url: getShareableAppUrl(),
    });
    if (res === 'copied') {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5 text-right">
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-[var(--border-hairline)]">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[44px] flex items-center gap-1.5 text-xs text-[var(--accent-primary)] font-bold bg-[var(--bg-surface)] px-3.5 py-2 rounded-2xl border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] shadow-xs transition-all active:scale-95 shrink-0 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>رجوع</span>
          </button>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2.5 text-right">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--accent-primary)] font-naskh leading-tight">
              عن القارئ
            </h2>
            <p className="text-[11px] sm:text-xs text-[var(--ink-muted)]">
              السيرة الذاتية والمنصات الرسمية
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
            <ReciterPortraitSealIcon className="w-5.5 h-5.5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6 space-y-4">
          <div className="relative overflow-hidden bg-[var(--bg-surface)] rounded-[28px] border border-[var(--border-hairline)] shadow-sm">
            <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 left-3 w-4 h-4 text-[var(--accent-gold)]/60 z-20" />
            <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 right-3 w-4 h-4 text-[var(--accent-gold)]/60 rotate-90 z-20" />

            <div className="relative h-64 sm:h-72 w-full overflow-hidden">
              <ReciterPortrait
                src={reciterProfile.avatarUrl}
                alt={reciterProfile.name}
                size="hero"
                fadeToSurface
                focalPoint={reciterProfile.portraitFocalPoint || { x: 50, y: 20 }}
                className="w-full h-full"
              />
              <div className="absolute bottom-3 inset-x-4 flex items-end justify-between gap-2 z-10">
                <div className="text-right">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--ink-primary)] font-naskh">
                    {reciterProfile.name || 'الشيخ فريد حسين'}
                  </h3>
                  <p className="text-xs text-[var(--accent-primary)] font-bold">
                    رواية حفص عن عاصم · طريق الشاطبية
                  </p>
                </div>
                <span className="w-10 h-10 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-gold-soft)] border border-[var(--border-hairline)] flex items-center justify-center shrink-0">
                  <IslamicStarEmblem className="w-5 h-5" />
                </span>
              </div>
            </div>

            <div className="p-5 pt-3 space-y-3 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 justify-start text-xs sm:text-sm font-bold text-[var(--accent-primary)]">
                <IlluminatedMushafIcon className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
                <span>نبذة عن القارئ</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--ink-primary)] leading-relaxed">
                {reciterProfile.bio}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleShareProfile}
            className="w-full min-h-[48px] py-3 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white font-bold text-xs sm:text-sm shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="w-4 h-4 text-[var(--accent-gold-soft)]" />
                <span>تم نسخ رابط التطبيق بنجاح!</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-[var(--accent-gold-soft)]" />
                <span>مشاركة بطاقة القارئ</span>
              </>
            )}
          </button>
        </div>

        <div className="lg:col-span-6 space-y-3">
          <div className="text-xs sm:text-sm font-bold text-[var(--ink-muted)] px-1">
            القنوات والمنصات الرسمية للقارئ
          </div>

          {activeLinks.length > 0 ? (
            <div className="space-y-2.5">
              {activeLinks.map((item) => {
                const rawUrl = reciterProfile.socialLinks[item.key] || '';
                const href =
                  item.key === 'whatsapp' && !rawUrl.startsWith('http')
                    ? `https://wa.me/${rawUrl.replace(/[^\d]/g, '')}`
                    : rawUrl;
                return (
                  <a
                    key={item.key}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] flex items-center justify-between transition shadow-xs text-xs sm:text-sm font-bold text-[var(--ink-primary)]"
                  >
                    <ExternalLink className="w-4 h-4 text-[var(--ink-muted)]" />
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div>{item.label}</div>
                        <div className="text-[11px] text-[var(--ink-muted)] font-normal truncate max-w-[200px] sm:max-w-[260px]" dir="ltr">
                          {rawUrl}
                        </div>
                      </div>
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                        <MakerPlatformIcon platform={item.platform} className="w-5 h-5" />
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-2">
              <IslamicStarEmblem className="w-7 h-7 text-[var(--accent-gold)] mx-auto" />
              <p className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                لم تُدرج روابط قنوات خارجية بعد
              </p>
              <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                يمكن للقارئ أو مشرف الديوان إضافة الحسابات الرسمية المعتمدة مباشرة من لوحة محراب القارئ لتظهر هنا فورًا.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
