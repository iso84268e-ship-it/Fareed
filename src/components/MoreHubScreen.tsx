import React, { useEffect, useState } from 'react';
import type { AppMakerConfig, AppTab, UserProfile } from '../types';
import { ChevronLeft, HardDrive } from 'lucide-react';
import {
  DomeMinaretIcon,
  IslamicStarEmblem,
  MihrabArchIcon,
  TasbeehBeadsIcon,
  ReciterPortraitSealIcon,
  AstrolabeSettingsIcon,
  DiwanCrownIcon,
  IlluminatedMushafIcon,
} from './IslamicIcons';
import { AUDIO_CACHE_UPDATED_EVENT, getCachedStorageBytes } from '../services/audioCache';
import { toArabicDigits } from '../utils/arabicNumbers';

interface MoreHubScreenProps {
  user: UserProfile | null;
  makerConfig: AppMakerConfig;
  downloadedCount: number;
  onNavigate: (tab: AppTab) => void;
  onOpenAuth: () => void;
}

export const MoreHubScreen: React.FC<MoreHubScreenProps> = ({
  user,
  makerConfig,
  downloadedCount,
  onNavigate,
  onOpenAuth,
}) => {
  const isOwner = user?.role === 'owner';
  const isReader = isOwner || user?.role === 'reader';
  const [cachedMb, setCachedMb] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => {
      getCachedStorageBytes()
        .then((bytes) => {
          setCachedMb(bytes > 0 ? (bytes / (1024 * 1024)).toFixed(1) : null);
        })
        .catch(() => {});
    };
    refresh();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
  }, [downloadedCount]);

  const gridCards: Array<{
    id: AppTab;
    title: string;
    desc: string;
    Icon: React.FC<{ className?: string }>;
  }> = [
    {
      id: 'masbaha',
      title: 'المسبحة الإلكترونية',
      desc: 'عدّاد التسبيح والأذكار الهادئ',
      Icon: TasbeehBeadsIcon,
    },
    {
      id: 'about',
      title: 'عن القارئ',
      desc: 'سيرة القارئ فريد حسين ومنصاته',
      Icon: ReciterPortraitSealIcon,
    },
    {
      id: 'prayer',
      title: 'مواقيت الصلاة',
      desc: 'الأوقات الدقيقة ومذهب العصر والتنبيهات',
      Icon: DomeMinaretIcon,
    },
    {
      id: 'azkar',
      title: 'حصن المسلم',
      desc: 'أذكار الصباح والمساء وأدعية مأثورة',
      Icon: IslamicStarEmblem,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-5 text-right">
      <div className="text-center space-y-1">
        <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--accent-primary)] font-naskh">
          الخدمات والأدوات
        </h2>
        <p className="text-xs text-[var(--ink-muted)]">
          المسبحة، السيرة، الإعدادات، ولوحات الإدارة المخوّلة
        </p>
      </div>

      {/* Offline Storage Summary */}
      <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5 text-[var(--accent-gold)]" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
              التلاوات المحفوظة دون اتصال
            </div>
            <div className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {downloadedCount > 0
                ? `${toArabicDigits(downloadedCount)} سور محفوظة${cachedMb ? ` (${toArabicDigits(cachedMb)} م.ب)` : ''}`
                : 'المصحف النصي متاح كاملًا بلا إنترنت · يمكنك حفظ الصوتيات من قائمة المصحف'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('surahs')}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5 cursor-pointer"
        >
          <IlluminatedMushafIcon className="w-4 h-4 text-[var(--accent-gold)]" />
          <span>تصفح المصحف</span>
        </button>
      </div>

      {/* Quick Sections Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {gridCards.map(({ id, title, desc, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onNavigate(id)}
            className="p-5 sm:p-6 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] transition-all shadow-xs flex flex-col items-center justify-center text-center space-y-3 group active:scale-[0.98] cursor-pointer"
          >
            <div className="w-13 h-13 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] flex items-center justify-center group-hover:scale-105 transition-transform">
              <Icon className="w-7 h-7 text-[var(--accent-primary)]" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-[var(--ink-primary)]">{title}</h3>
              <p className="text-[11px] text-[var(--ink-muted)] mt-1 leading-relaxed">{desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Settings & Privileged Panels */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className={`w-full min-h-[76px] p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] transition flex items-center justify-between gap-3 text-xs shadow-xs cursor-pointer ${
            !isReader && !isOwner ? 'md:col-span-2 lg:col-span-3' : ''
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <AstrolabeSettingsIcon className="w-5.5 h-5.5" />
            </div>
            <div className="text-right min-w-0">
              <span className="font-bold text-sm text-[var(--ink-primary)] block">
                الإعدادات والحساب والمظهر
              </span>
              <div className="text-[11px] text-[var(--ink-muted)] truncate mt-0.5">
                {user
                  ? `${user.displayName || user.email} · السمات والتزامن والتخزين`
                  : 'تخصيص السمات، الخط، الأرقام، أو تسجيل الدخول'}
              </div>
            </div>
          </div>
          <ChevronLeft className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
        </button>

        {isReader && (
          <button
            type="button"
            onClick={() => onNavigate('mihrab')}
            className="w-full min-h-[76px] p-4 rounded-3xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white flex items-center justify-between gap-3 shadow-md transition active:scale-[0.98] border border-[var(--border-hairline)] cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/12 border border-white/25 text-[var(--accent-gold-soft)] flex items-center justify-center shrink-0">
                <MihrabArchIcon className="w-6 h-6" />
              </div>
              <div className="text-right min-w-0">
                <span className="font-extrabold text-sm block">المحراب (لوحة القارئ)</span>
                <p className="text-[11px] text-white/85 mt-0.5 truncate">
                  رفع التلاوات وضبط توقيت الآيات والكلمات
                </p>
              </div>
            </div>
            <ChevronLeft className="w-5 h-5 text-[var(--accent-gold-soft)] shrink-0" />
          </button>
        )}

        {isOwner && (
          <button
            type="button"
            onClick={() => onNavigate('diwan')}
            className="w-full min-h-[76px] p-4 rounded-3xl bg-[#1F1712] text-white flex items-center justify-between gap-3 shadow-md transition active:scale-[0.98] border border-[var(--accent-gold)]/55 cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-300/40 text-amber-300 flex items-center justify-center shrink-0">
                <DiwanCrownIcon className="w-6 h-6" />
              </div>
              <div className="text-right min-w-0">
                <span className="font-extrabold text-sm text-amber-200 block">
                  الديوان (إدارة المالك)
                </span>
                <p className="text-[11px] text-white/75 mt-0.5 truncate">
                  إدارة الصانع وقنواته والصلاحيات وسجل التدقيق
                </p>
              </div>
            </div>
            <ChevronLeft className="w-5 h-5 text-amber-300 shrink-0" />
          </button>
        )}
      </div>

      {!user && (
        <div className="p-4 rounded-3xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--ink-muted)]">
            تسجيل الدخول اختياري للمستمعين؛ وهو مخصص لمزامنة المفضلة أو الدخول إلى المحراب والديوان.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold cursor-pointer"
          >
            تسجيل الدخول
          </button>
        </div>
      )}

      {/* Subtle Maker Footer */}
      <footer className="pt-2 text-center space-y-0.5">
        <p className="font-diwani text-sm font-normal text-[var(--accent-primary)]">
          بقلم إســـــلام رمـــضــــان
        </p>
        <p className="text-[11px] text-[var(--ink-muted)]">{makerConfig.copyrightText}</p>
      </footer>
    </div>
  );
};
