import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Play,
  Pause,
  Download,
  Check,
  Trash2,
  Heart,
  BookOpen,
  Headphones,
  Loader2,
  WifiOff,
} from 'lucide-react';
import type { DigitsMode, Recitation, ReciterProfile } from '../types';
import { SURAHS_META } from '../data/quranData';
import { normalizeArabicForSearch, toArabicDigits, formatArabicClock } from '../utils/arabicNumbers';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  cacheAudioFile,
  getCachedAudioList,
  removeCachedAudio,
} from '../services/audioCache';
import { isWifiConnectionAvailable, triggerHaptic } from '../platform';
import { IlluminatedMushafIcon, IslamicStarEmblem } from './IslamicIcons';
import { ReciterPortrait } from './ReciterPortrait';
import { LuxurySelector } from './LuxurySelector';

interface SurahsListScreenProps {
  recitations: Recitation[];
  currentRecitationId?: string;
  currentSurahNumber: number;
  isPlaying: boolean;
  digitsMode: DigitsMode;
  downloadWifiOnly: boolean;
  favorites: number[];
  onToggleFavorite: (surahNumber: number) => void;
  onSelectSurah: (surahNumber: number, autoPlay?: boolean) => void;
  onTogglePlayPause: () => void;
  onNavigatePlayer: () => void;
  reciterProfile: ReciterProfile;
  hapticsEnabled?: boolean;
}

type FilterMode = 'all' | 'audio' | 'favorites' | 'cached' | 'meccan' | 'medinan';

export const SurahsListScreen: React.FC<SurahsListScreenProps> = ({
  recitations,
  currentRecitationId,
  currentSurahNumber,
  isPlaying,
  digitsMode,
  downloadWifiOnly,
  favorites,
  onToggleFavorite,
  onSelectSurah,
  onTogglePlayPause,
  onNavigatePlayer,
  reciterProfile,
  hapticsEnabled = true,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [selectedJuz, setSelectedJuz] = useState<string>('all');
  const [cachedMap, setCachedMap] = useState<Record<string, boolean>>({});
  const [downloadProgress, setDownloadProgress] = useState<Record<string, number>>({});
  const [wifiNotice, setWifiNotice] = useState<string | null>(null);

  const recitationBySurah = useMemo(() => {
    const map = new Map<number, Recitation>();
    for (const r of recitations) {
      if (r.status === 'draft') continue;
      if (!map.has(r.surahNumber)) {
        map.set(r.surahNumber, r);
      }
    }
    return map;
  }, [recitations]);

  useEffect(() => {
    const urls = recitations.map((r) => r.audioUrl).filter(Boolean);
    const refresh = () => {
      if (!urls.length) {
        setCachedMap({});
        return;
      }
      getCachedAudioList(urls).then(setCachedMap).catch(() => {});
    };
    refresh();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refresh);
  }, [recitations]);

  const handleToggleDownload = async (rec: Recitation, e: React.MouseEvent) => {
    e.stopPropagation();
    triggerHaptic('light', hapticsEnabled);

    if (cachedMap[rec.audioUrl]) {
      await removeCachedAudio(rec.audioUrl);
      setCachedMap((prev) => ({ ...prev, [rec.audioUrl]: false }));
      return;
    }

    if (downloadWifiOnly && !isWifiConnectionAvailable()) {
      setWifiNotice('تم تفعيل خيار «التحميل عبر الواي فاي فقط» في الإعدادات.');
      window.setTimeout(() => setWifiNotice(null), 3500);
      return;
    }

    setDownloadProgress((prev) => ({ ...prev, [rec.id]: 1 }));
    const ok = await cacheAudioFile(rec.audioUrl, (pct) => {
      setDownloadProgress((prev) => ({ ...prev, [rec.id]: pct }));
    });
    setDownloadProgress((prev) => {
      const next = { ...prev };
      delete next[rec.id];
      return next;
    });
    if (ok) {
      setCachedMap((prev) => ({ ...prev, [rec.audioUrl]: true }));
    }
  };

  const juzOptions = useMemo(() => {
    const base = [{ value: 'all', label: 'جميع الأجزاء (٣٠ جزءًا)' }];
    for (let j = 1; j <= 30; j++) {
      base.push({ value: String(j), label: `الجزء ${toArabicDigits(j, digitsMode)}` });
    }
    return base;
  }, [digitsMode]);

  const filteredSurahs = useMemo(() => {
    const qNorm = normalizeArabicForSearch(searchQuery);
    const qRaw = searchQuery.trim().toLowerCase();

    return SURAHS_META.filter((s) => {
      const rec = recitationBySurah.get(s.number);
      if (filterMode === 'audio' && !rec) return false;
      if (filterMode === 'favorites' && !favorites.includes(s.number)) return false;
      if (filterMode === 'cached' && (!rec || !cachedMap[rec.audioUrl])) return false;
      if (filterMode === 'meccan' && s.revelationType !== 'مكية') return false;
      if (filterMode === 'medinan' && s.revelationType !== 'مدنية') return false;

      if (selectedJuz !== 'all') {
        const jNum = Number(selectedJuz);
        if (jNum < s.startJuz || jNum > s.endJuz) return false;
      }

      if (!qNorm && !qRaw) return true;
      return (
        normalizeArabicForSearch(s.name).includes(qNorm) ||
        s.transliteration.toLowerCase().includes(qRaw) ||
        String(s.number) === qRaw ||
        toArabicDigits(s.number, 'arabic') === qRaw
      );
    });
  }, [searchQuery, filterMode, selectedJuz, recitationBySurah, favorites, cachedMap]);

  const activeRecitation = recitations.find((r) => r.id === currentRecitationId) || null;
  const activeMeta = SURAHS_META.find((s) => s.number === currentSurahNumber) || SURAHS_META[0];
  const audioCount = recitationBySurah.size;

  const filterChips: Array<{ id: FilterMode; label: string }> = [
    { id: 'all', label: `الكل (${toArabicDigits(114, digitsMode)})` },
    { id: 'audio', label: `بالصوت (${toArabicDigits(audioCount, digitsMode)})` },
    { id: 'favorites', label: `المفضلة (${toArabicDigits(favorites.length, digitsMode)})` },
    { id: 'cached', label: 'المحفوظة' },
    { id: 'meccan', label: 'مكية' },
    { id: 'medinan', label: 'مدنية' },
  ];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-10 space-y-4 text-right">
      {/* Header Banner */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent-primary)] shrink-0">
            <IlluminatedMushafIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold font-naskh text-[var(--accent-primary)]">
              فهرس المصحف الشريف
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              {toArabicDigits(114, digitsMode)} سورة كاملة لقراءة المصحف برواية حفص ·{' '}
              <span className="font-bold text-[var(--accent-primary)]">
                {toArabicDigits(audioCount, digitsMode)}
              </span>{' '}
              {audioCount === 1 ? 'سورة متاحة بالصوت' : 'سور متاحة بالصوت'}
            </p>
          </div>
        </div>

        <div className="w-full sm:w-56">
          <LuxurySelector
            value={selectedJuz}
            options={juzOptions}
            onChange={setSelectedJuz}
            title="التصفية حسب الجزء"
            subtitle="اختر جزءًا من الأجزاء الثلاثين"
            variant="compact"
            searchable={true}
            searchPlaceholder="ابحث برقم الجزء..."
          />
        </div>
      </div>

      {wifiNotice && (
        <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/35 text-xs font-bold text-[var(--accent-primary)] flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{wifiNotice}</span>
        </div>
      )}

      {/* Search + Filter Bar */}
      <div className="space-y-2.5">
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم السورة أو رقمها (مثال: الكهف، يس، ١٨)..."
            className="w-full min-h-[46px] pl-4 pr-11 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] shadow-xs"
          />
          <Search className="w-4.5 h-4.5 text-[var(--accent-gold)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {filterChips.map((chip) => {
            const active = filterMode === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterMode(chip.id)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-2xl border text-xs font-bold whitespace-nowrap transition cursor-pointer active:scale-95 ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-xs'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-muted)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Surahs Grid */}
      {filteredSurahs.length === 0 ? (
        <div className="p-10 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-2">
          <IslamicStarEmblem className="w-10 h-10 text-[var(--accent-gold)] mx-auto opacity-75" />
          <p className="text-sm font-bold text-[var(--ink-primary)]">لا توجد سور مطابقة</p>
          <p className="text-xs text-[var(--ink-muted)]">
            جرّب إزالة التصفية أو البحث باسم آخر من سور القرآن الكريم.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredSurahs.map((surah) => {
            const rec = recitationBySurah.get(surah.number);
            const isCurrent = currentSurahNumber === surah.number;
            const isFav = favorites.includes(surah.number);
            const isCached = rec ? Boolean(cachedMap[rec.audioUrl]) : false;
            const dlPct = rec ? downloadProgress[rec.id] : undefined;
            const hasTiming = Boolean(rec?.timing && rec.timing.segments.length > 0);

            return (
              <div
                key={surah.number}
                role="button"
                tabIndex={0}
                onClick={() => onSelectSurah(surah.number, Boolean(rec))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectSurah(surah.number, Boolean(rec));
                  }
                }}
                className={`group p-3.5 sm:p-4 rounded-[24px] border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                  isCurrent
                    ? 'bg-[var(--hero-badge-bg)] border-[var(--accent-primary)] shadow-sm'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)] shadow-xs'
                }`}
              >
                {/* Right: Ornate Surah Number + Info */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="relative w-12 h-12 flex items-center justify-center shrink-0 text-[var(--accent-primary)]">
                    <IslamicStarEmblem className="w-12 h-12" />
                    <span className="absolute inset-0 flex items-center justify-center text-xs font-extrabold font-naskh tabular-nums text-[var(--ink-primary)]">
                      {toArabicDigits(surah.number, digitsMode)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-extrabold font-naskh text-[var(--ink-primary)] truncate">
                        سورة {surah.name}
                      </h3>
                      {rec && hasTiming && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                          متزامنة
                        </span>
                      )}
                    </div>

                    <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>{surah.revelationType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {toArabicDigits(surah.ayahCount, digitsMode)} آية
                      </span>
                      <span aria-hidden="true">·</span>
                      {rec ? (
                        <span className="inline-flex items-center gap-1 font-bold text-[var(--accent-primary)]">
                          <Headphones className="w-3 h-3" />
                          <span>{formatArabicClock(rec.duration, digitsMode)}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[var(--ink-muted)]">
                          <BookOpen className="w-3 h-3" />
                          <span>نص المصحف متاح للقراءة</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Left: Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerHaptic('light', hapticsEnabled);
                      onToggleFavorite(surah.number);
                    }}
                    aria-label={isFav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}
                    className={`min-w-[38px] min-h-[38px] rounded-xl border flex items-center justify-center transition cursor-pointer active:scale-95 ${
                      isFav
                        ? 'bg-rose-500/12 border-rose-500/35 text-rose-500'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-rose-500'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  {rec && (
                    <button
                      type="button"
                      onClick={(e) => handleToggleDownload(rec, e)}
                      aria-label={isCached ? 'حذف النسخة المحفوظة' : 'حفظ للاستماع بدون إنترنت'}
                      className={`min-w-[38px] min-h-[38px] rounded-xl border flex items-center justify-center transition cursor-pointer active:scale-95 ${
                        isCached
                          ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-600 dark:text-emerald-300'
                          : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--accent-primary)]'
                      }`}
                    >
                      {dlPct !== undefined ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      ) : isCached ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  <div
                    className={`min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center transition ${
                      rec
                        ? isCurrent && isPlaying
                          ? 'bg-[var(--accent-primary)] text-white shadow-sm'
                          : 'bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-hairline)]'
                        : 'bg-[var(--bg-canvas)] text-[var(--ink-muted)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {rec ? (
                      isCurrent && isPlaying ? (
                        <Pause className="w-4 h-4 fill-current" />
                      ) : (
                        <Play className="w-4 h-4 fill-current" />
                      )
                    ) : (
                      <BookOpen className="w-4 h-4" />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cached clear shortcut if cached count > 0 */}
      {Object.values(cachedMap).some(Boolean) && filterMode === 'cached' && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={async () => {
              const cachedUrls = Object.entries(cachedMap)
                .filter(([, v]) => v)
                .map(([k]) => k);
              await Promise.all(cachedUrls.map((u) => removeCachedAudio(u)));
              setCachedMap({});
            }}
            className="min-h-[40px] px-4 py-2 rounded-2xl border border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>حذف السور المحفوظة من هذا العرض</span>
          </button>
        </div>
      )}

      {/* Bottom Mini-Player Bar */}
      {activeRecitation && (
        <div className="fixed bottom-[82px] lg:bottom-4 left-3 right-3 lg:right-72 z-30 max-w-xl mx-auto">
          <div className="p-2.5 px-3.5 rounded-[22px] bg-[var(--bg-glass)] backdrop-blur-md border border-[var(--border-hairline)] shadow-lg flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onNavigatePlayer}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer"
            >
              <div className="w-10 h-10 rounded-2xl overflow-hidden border border-[var(--accent-gold)]/60 shrink-0">
                <ReciterPortrait
                  src={reciterProfile.avatarUrl}
                  alt={reciterProfile.name}
                  size="sm"
                  className="w-full h-full"
                />
              </div>
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-[var(--accent-primary)] font-naskh truncate">
                  سورة {activeMeta.name}
                </div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate">
                  {reciterProfile.name} · {activeRecitation.rewaya}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('medium', hapticsEnabled);
                onTogglePlayPause();
              }}
              aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
              className="w-11 h-11 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white flex items-center justify-center shadow-sm transition active:scale-95 cursor-pointer shrink-0"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
