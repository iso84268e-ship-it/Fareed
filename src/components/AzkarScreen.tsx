import React, { useState, useEffect, useRef } from 'react';
import {
  AUTHENTIC_AZKAR_LIST,
  AZKAR_CATEGORIES_LIST,
  type AuthenticDhikr,
} from '../data/azkarDatabase';
import {
  getDailyProgress,
  saveDailyProgress,
  type DailyProgressState,
  getAzkarFavorites,
  toggleAzkarFavorite,
  getAzkarSettings,
  saveAzkarSettings,
  type AzkarSettings,
  filterAzkar,
  type AzkarSortOption,
} from '../data/azkarService';
import {
  Search,
  Bookmark,
  RotateCcw,
  Copy,
  Share2,
  Check,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  BookOpen,
  CheckCircle2,
  Volume2,
  VolumeX,
  X,
  Type,
  Sun,
  Moon,
  Flame,
  Bed,
  LayoutList,
  ArrowUpDown,
} from 'lucide-react';
import { LuxuryModal } from './LuxuryModal';
import { LuxurySelector } from './LuxurySelector';
import {
  IlluminatedMushafIcon,
  IslamicStarEmblem,
  TasbeehBeadsIcon,
  OrnateNumeral,
} from './IslamicIcons';
import { toArabicDigits } from '../utils/arabicNumbers';
import { getShareableAppUrl, shareContent, triggerHaptic } from '../platform';

interface AzkarScreenProps {
  hapticsEnabled?: boolean;
  masbahaSoundEnabled?: boolean;
  onOpenMasbaha?: () => void;
}

const SORT_OPTIONS = [
  { value: 'default', label: 'ترتيب كتاب حصن المسلم', subtitle: 'الترتيب الأصلي للأبواب والأذكار' },
  { value: 'count_asc', label: 'التكرار: الأقل أولًا', subtitle: 'الأذكار ذات التكرار المفرد أولًا', badge: '١×' },
  { value: 'count_desc', label: 'التكرار: الأكثر أولًا', subtitle: 'الأذكار ذات المئة والثلاثين أولًا', badge: '١٠٠×' },
  { value: 'uncompleted_first', label: 'غير المكتملة أولًا', subtitle: 'إظهار ما تبقى من وردك اليومي' },
  { value: 'completed_first', label: 'المكتملة اليوم أولًا', subtitle: 'عرض الأذكار التي أتممتها' },
];

export const AzkarScreen: React.FC<AzkarScreenProps> = ({
  hapticsEnabled = true,
  masbahaSoundEnabled = false,
  onOpenMasbaha,
}) => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('morning');
  const [prayerSubCategory, setPrayerSubCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false);
  const [viewMode, setViewMode] = useState<'counter' | 'list'>('counter');
  const [sortOption, setSortOption] = useState<AzkarSortOption>('default');
  const [favorites, setFavorites] = useState<string[]>(getAzkarFavorites());
  const [progress, setProgress] = useState<DailyProgressState>(getDailyProgress());
  const [settings, setSettings] = useState<AzkarSettings>(getAzkarSettings());
  const [activeDhikrIndex, setActiveDhikrIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(masbahaSoundEnabled);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playGentleTap = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(90, now + 0.02);
      gain.gain.setValueAtTime(0.03, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.024);
    } catch {
      // ignore
    }
  };

  let effectiveCategoryId: string | null = selectedCategoryId;
  if (showOnlyFavorites) {
    effectiveCategoryId = null;
  } else if (selectedCategoryId === 'prayer' && prayerSubCategory !== 'all') {
    effectiveCategoryId = prayerSubCategory;
  }

  const azkarList = filterAzkar(
    effectiveCategoryId,
    searchQuery,
    showOnlyFavorites,
    sortOption,
    progress.counts
  );

  const currentDhikr: AuthenticDhikr | undefined = azkarList[activeDhikrIndex] || azkarList[0];

  useEffect(() => {
    setActiveDhikrIndex(0);
  }, [selectedCategoryId, prayerSubCategory, showOnlyFavorites, searchQuery, sortOption]);

  const currentCount = (currentDhikr && progress.counts[currentDhikr.id]) || 0;
  const isDhikrCompleted = currentDhikr ? currentCount >= currentDhikr.count : false;

  const handleIncrementDhikr = (targetDhikr: AuthenticDhikr) => {
    const prevCount = progress.counts[targetDhikr.id] || 0;
    if (prevCount >= targetDhikr.count) return;

    const nextCount = prevCount + 1;
    const willBeCompleted = nextCount >= targetDhikr.count;

    const nextCompletedIds =
      willBeCompleted && !progress.completedIds.includes(targetDhikr.id)
        ? [...progress.completedIds, targetDhikr.id]
        : progress.completedIds;

    const newProgress: DailyProgressState = {
      ...progress,
      counts: {
        ...progress.counts,
        [targetDhikr.id]: nextCount,
      },
      completedIds: nextCompletedIds,
    };

    setProgress(newProgress);
    saveDailyProgress(newProgress);

    playGentleTap();
    triggerHaptic(
      willBeCompleted ? 'heavy' : 'light',
      hapticsEnabled && settings.hapticFeedback
    );

    if (viewMode === 'counter' && willBeCompleted && settings.autoAdvance) {
      window.setTimeout(() => {
        if (activeDhikrIndex < azkarList.length - 1) {
          setActiveDhikrIndex((prev) => prev + 1);
        }
      }, 450);
    }
  };

  const handleResetDhikr = (targetDhikr: AuthenticDhikr) => {
    const newProgress: DailyProgressState = {
      ...progress,
      counts: { ...progress.counts, [targetDhikr.id]: 0 },
      completedIds: progress.completedIds.filter((id) => id !== targetDhikr.id),
    };
    setProgress(newProgress);
    saveDailyProgress(newProgress);
  };

  const handleResetCurrentCategory = () => {
    const targetIds = azkarList.map((a) => a.id);
    const newCounts = { ...progress.counts };
    targetIds.forEach((id) => {
      delete newCounts[id];
    });
    const newProgress: DailyProgressState = {
      ...progress,
      counts: newCounts,
      completedIds: progress.completedIds.filter((id) => !targetIds.includes(id)),
    };
    setProgress(newProgress);
    saveDailyProgress(newProgress);
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites(toggleAzkarFavorite(id));
  };

  const handleCopyText = async (dhikr: AuthenticDhikr) => {
    const fullText = `﴿ ${dhikr.text} ﴾\nالتكرار: ${toArabicDigits(dhikr.count)} مرة\n${
      dhikr.fadl ? `الفضل: ${dhikr.fadl}\n` : ''
    }المصدر: ${dhikr.source}\n- حصن المسلم | تطبيق القارئ فريد حسين`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(dhikr.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  const handleShareText = async (dhikr: AuthenticDhikr) => {
    const fullText = `﴿ ${dhikr.text} ﴾\nالتكرار: ${toArabicDigits(dhikr.count)} مرة\n${
      dhikr.fadl ? `الفضل: ${dhikr.fadl}\n` : ''
    }المصدر: ${dhikr.source}`;
    const res = await shareContent({
      title: `${dhikr.title} — حصن المسلم`,
      text: fullText,
      url: getShareableAppUrl(),
    });
    if (res === 'copied') {
      setCopiedId(dhikr.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const currentCategoryMeta = AZKAR_CATEGORIES_LIST.find((c) => c.id === selectedCategoryId) || {
    id: selectedCategoryId,
    name:
      selectedCategoryId === 'prayer'
        ? 'أذكار الصلاة'
        : selectedCategoryId === 'all'
          ? 'جميع أذكار حصن المسلم'
          : 'أذكار المسلم',
    iconName: 'BookOpen',
    description: 'أذكار وأدعية مأثورة من الكتاب والسنة',
  };

  const fontClass = {
    normal: 'text-base sm:text-lg leading-[2.05]',
    large: 'text-lg sm:text-xl leading-[2.22]',
    xlarge: 'text-xl sm:text-2xl leading-[2.4]',
  }[settings.fontSize];

  const dialPercent = currentDhikr ? Math.min((currentCount / currentDhikr.count) * 100, 100) : 0;
  const strokeDashoffset = 283 - (283 * dialPercent) / 100;
  const nextDhikr = azkarList[activeDhikrIndex + 1];

  const totalInCurrent = azkarList.length;
  const completedInCurrent = azkarList.filter(
    (d) => (progress.counts[d.id] || 0) >= d.count
  ).length;
  const percentCompleted =
    totalInCurrent > 0 ? Math.round((completedInCurrent / totalInCurrent) * 100) : 0;

  return (
    <div className="w-full min-w-0 max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-3.5 text-right select-none flex flex-col overflow-x-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-3.5 sm:px-5 shadow-xs min-w-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[var(--accent-primary)] flex items-center justify-center text-[var(--accent-gold-soft)] border border-[var(--border-hairline)] shrink-0">
            <IlluminatedMushafIcon className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="font-extrabold text-base sm:text-lg text-[var(--accent-primary)] font-naskh leading-tight">
              حصن المسلم
            </h2>
            <p className="text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
              أذكار محققة من الكتاب والسنة · {showOnlyFavorites ? 'المفضلة' : currentCategoryMeta.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {onOpenMasbaha && (
            <button
              type="button"
              onClick={onOpenMasbaha}
              className="min-h-[40px] flex items-center gap-1.5 bg-[var(--bg-elevated)] text-[var(--accent-primary)] border border-[var(--border-hairline)] px-3 py-2 rounded-2xl text-xs font-bold cursor-pointer"
            >
              <TasbeehBeadsIcon className="w-4 h-4 text-[var(--accent-gold)]" />
              <span className="hidden sm:inline">المسبحة</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowCategoryModal(true)}
            className="min-h-[40px] flex items-center gap-1.5 bg-[var(--hero-badge-bg)] text-[var(--accent-primary)] border border-[var(--border-hairline)] px-3.5 py-2 rounded-2xl text-xs font-bold transition cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="font-naskh tabular-nums">
              الأبواب ({toArabicDigits(AZKAR_CATEGORIES_LIST.length)})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            className={`min-w-[40px] min-h-[40px] rounded-2xl border transition flex items-center justify-center cursor-pointer ${
              soundEnabled
                ? 'bg-[var(--hero-badge-bg)] border-[var(--border-hairline)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
            }`}
            title={soundEnabled ? 'كتم نقرة التسبيح' : 'تفعيل نقرة التسبيح'}
            aria-label={soundEnabled ? 'كتم نقرة التسبيح' : 'تفعيل نقرة التسبيح'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="min-w-[40px] min-h-[40px] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--accent-primary)] transition flex items-center justify-center cursor-pointer"
            title="إعدادات الخط والاهتزاز"
            aria-label="إعدادات شاشة الأذكار"
          >
            <Type className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar text-xs font-bold">
        {[
          { id: 'morning', label: 'أذكار الصباح', Icon: Sun },
          { id: 'evening', label: 'أذكار المساء', Icon: Moon },
          { id: 'prayer', label: 'أذكار الصلاة', Icon: Flame },
          { id: 'sleep_all', label: 'النوم', Icon: Bed },
          { id: 'all', label: 'كل الحصن', Icon: BookOpen },
        ].map(({ id, label, Icon }) => {
          const active = !showOnlyFavorites && selectedCategoryId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setSelectedCategoryId(id);
                setShowOnlyFavorites(false);
              }}
              className={`min-h-[40px] px-3.5 py-2 rounded-2xl transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span>{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setShowOnlyFavorites(true)}
          className={`min-h-[40px] px-3.5 py-2 rounded-2xl transition flex items-center gap-1.5 shrink-0 cursor-pointer ${
            showOnlyFavorites
              ? 'bg-[var(--accent-primary)] text-white shadow-xs'
              : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5 text-[var(--accent-gold)] fill-current" />
          <span>المفضلة</span>
        </button>
      </div>

      {!showOnlyFavorites && selectedCategoryId === 'prayer' && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-bold bg-[var(--bg-elevated)] p-2 rounded-2xl border border-[var(--border-subtle)] no-scrollbar">
          {[
            { id: 'all', label: 'الكل في الصلاة' },
            { id: 'after_prayer', label: 'بعد الفريضة' },
            { id: 'prayer_actions', label: 'الاستفتاح والركوع والسجود' },
            { id: 'adhan', label: 'الأذان والإقامة' },
            { id: 'wudu', label: 'الوضوء' },
            { id: 'mosque', label: 'المسجد' },
          ].map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setPrayerSubCategory(sub.id)}
              className={`min-h-[34px] px-3 py-1.5 rounded-xl shrink-0 transition cursor-pointer ${
                prayerSubCategory === sub.id
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--ink-muted)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]'
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      )}

      {/* Search & Toolbar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
        <div className="relative flex-1">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في نصوص وأبواب وفضل حصن المسلم..."
            className="w-full min-h-[44px] pl-9 pr-10 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] shadow-xs text-right"
          />
          <Search className="w-4 h-4 text-[var(--ink-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] cursor-pointer"
              aria-label="مسح البحث"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0 max-w-full">
          <div className="flex items-center bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded-2xl p-1 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('counter')}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                viewMode === 'counter'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              <TasbeehBeadsIcon className="w-4 h-4" />
              <span>العدّاد</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`min-h-[36px] px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                  : 'text-[var(--ink-muted)]'
              }`}
            >
              <LayoutList className="w-3.5 h-3.5" />
              <span>القائمة</span>
            </button>
          </div>

          <LuxurySelector
            value={sortOption}
            options={SORT_OPTIONS}
            onChange={(val) => setSortOption(val as AzkarSortOption)}
            title="ترتيب وفرز الأذكار"
            searchable={false}
            variant="compact"
            leadingIcon={<ArrowUpDown className="w-3.5 h-3.5" />}
            triggerClassName="flex-1 min-w-[140px] sm:w-48"
          />
        </div>
      </div>

      {totalInCurrent > 0 && (
        <div className="flex items-center justify-between gap-3 bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-4 py-2.5 rounded-2xl text-xs">
          <div className="flex items-center gap-1.5 text-[var(--ink-muted)] tabular-nums">
            <span className="font-bold text-[var(--accent-primary)]">
              {toArabicDigits(completedInCurrent)}
            </span>
            <span>من</span>
            <span className="font-bold text-[var(--ink-primary)]">
              {toArabicDigits(totalInCurrent)}
            </span>
            <span>مكتمل ({toArabicDigits(percentCompleted)}٪)</span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-24 sm:w-44 h-2 bg-[var(--border-subtle)] rounded-full overflow-hidden">
              <div
                className="h-full bg-[var(--accent-primary)] transition-all duration-300 rounded-full"
                style={{ width: `${percentCompleted}%` }}
              />
            </div>

            <button
              type="button"
              onClick={handleResetCurrentCategory}
              className="text-[var(--ink-muted)] hover:text-[var(--accent-primary)] p-1 rounded-lg transition cursor-pointer flex items-center gap-1 text-[11px] font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تصفير القسم</span>
            </button>
          </div>
        </div>
      )}

      {azkarList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-8 text-center text-[var(--ink-muted)] bg-[var(--bg-surface)] rounded-3xl border border-[var(--border-subtle)] space-y-3">
          <IlluminatedMushafIcon className="w-12 h-12 text-[var(--accent-gold)]" />
          <h3 className="font-bold text-base text-[var(--ink-primary)]">
            لا توجد أذكار مطابقة لبحثك
          </h3>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 rounded-2xl bg-[var(--accent-primary)] text-white text-xs font-bold cursor-pointer"
            >
              مسح كلمة البحث
            </button>
          )}
        </div>
      ) : viewMode === 'counter' ? (
        currentDhikr && (
          <div className="relative flex flex-col justify-between bg-[var(--bg-surface)] rounded-[28px] border border-[var(--border-hairline)] shadow-sm p-4 sm:p-6 overflow-hidden">
            <div className="relative z-10 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleResetDhikr(currentDhikr)}
                  className="min-w-[36px] min-h-[36px] rounded-xl text-[var(--ink-muted)] hover:text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                  title="إعادة تصفير العداد"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleCopyText(currentDhikr)}
                  className="min-w-[36px] min-h-[36px] rounded-xl text-[var(--ink-muted)] hover:text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                  title="نسخ نص الذكر"
                >
                  {copiedId === currentDhikr.id ? (
                    <Check className="w-4 h-4 text-emerald-500" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleShareText(currentDhikr)}
                  className="min-w-[36px] min-h-[36px] rounded-xl text-[var(--ink-muted)] hover:text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                  title="مشاركة الذكر"
                >
                  <Share2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(currentDhikr.id)}
                  className={`min-w-[36px] min-h-[36px] rounded-xl flex items-center justify-center cursor-pointer ${
                    favorites.includes(currentDhikr.id)
                      ? 'text-[var(--accent-primary)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                  title="إضافة للمفضلة"
                >
                  <Bookmark
                    className={`w-4 h-4 ${favorites.includes(currentDhikr.id) ? 'fill-current' : ''}`}
                  />
                </button>
              </div>

              <div className="flex items-center gap-1.5 text-[var(--ink-muted)] tabular-nums text-xs">
                <button
                  type="button"
                  disabled={activeDhikrIndex === 0}
                  onClick={() => setActiveDhikrIndex((prev) => prev - 1)}
                  className="min-w-[36px] min-h-[36px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-35 text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                  aria-label="الذكر السابق"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="px-2 font-bold text-[var(--ink-primary)]">
                  {toArabicDigits(activeDhikrIndex + 1)} / {toArabicDigits(azkarList.length)}
                </span>
                <button
                  type="button"
                  disabled={activeDhikrIndex === azkarList.length - 1}
                  onClick={() => setActiveDhikrIndex((prev) => prev + 1)}
                  className="min-w-[36px] min-h-[36px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-35 text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                  aria-label="الذكر التالي"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 py-4 items-center">
              <div className="lg:col-span-7 flex flex-col justify-center space-y-3 text-right">
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 text-xs font-bold">
                  <span className="text-[var(--accent-primary)]">{currentDhikr.title}</span>
                  <span aria-hidden="true" className="text-[var(--border-subtle)]">·</span>
                  <span className="tabular-nums text-[var(--ink-muted)]">
                    {currentDhikr.count === 1
                      ? 'مرة واحدة'
                      : `${toArabicDigits(currentDhikr.count)} مرات`}
                  </span>
                </div>

                <div className="bg-[var(--bg-elevated)]/65 border border-[var(--border-subtle)] rounded-3xl p-4 sm:p-6">
                  <p className={`font-quran ${fontClass} text-[var(--ink-primary)] text-center lg:text-right font-bold`}>
                    {currentDhikr.text}
                  </p>
                  {currentDhikr.surahName && (
                    <div className="text-center lg:text-right text-xs text-[var(--accent-gold)] font-bold mt-2 font-naskh">
                      سورة {currentDhikr.surahName} · الآية {toArabicDigits(currentDhikr.ayahNumber || '')}
                    </div>
                  )}
                </div>

                {currentDhikr.fadl && (
                  <div className="p-3 bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)] flex items-start gap-2 leading-relaxed">
                    <Sparkles className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" />
                    <span>{currentDhikr.fadl}</span>
                  </div>
                )}

                <div className="text-[11px] text-[var(--ink-muted)] flex flex-wrap items-center justify-between gap-2 px-1">
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                    {currentDhikr.grade}
                  </span>
                  <span className="truncate">المصدر: {currentDhikr.source}</span>
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col items-center justify-center space-y-4 bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] rounded-3xl p-5">
                <div className="relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" stroke="var(--border-subtle)" strokeWidth="6.5" fill="transparent" />
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      stroke={isDhikrCompleted ? '#059669' : 'var(--accent-primary)'}
                      strokeWidth="6.5"
                      strokeDasharray="283"
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                      className="transition-all duration-300"
                    />
                  </svg>

                  <div className="absolute flex flex-col items-center justify-center">
                    <OrnateNumeral
                      value={toArabicDigits(currentCount)}
                      accent="terracotta"
                      className="text-2xl sm:text-3xl font-black text-[var(--accent-primary)]"
                    />
                    <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
                      من {toArabicDigits(currentDhikr.count)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleIncrementDhikr(currentDhikr)}
                  disabled={isDhikrCompleted}
                  className={`w-full min-h-[54px] py-3.5 px-5 rounded-2xl font-bold text-base transition-all active:scale-[0.98] shadow-md flex items-center justify-center gap-2 cursor-pointer ${
                    isDhikrCompleted
                      ? 'bg-emerald-600 text-white cursor-default'
                      : 'bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white border border-[var(--border-hairline)]'
                  }`}
                >
                  {isDhikrCompleted ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>اكتمل هذا الذكر بحمد الله</span>
                    </>
                  ) : (
                    <>
                      <TasbeehBeadsIcon className="w-5 h-5 text-[var(--accent-gold-soft)]" />
                      <span>سبّح (اضغط هنا)</span>
                    </>
                  )}
                </button>

                {nextDhikr && (
                  <button
                    type="button"
                    onClick={() => setActiveDhikrIndex((prev) => prev + 1)}
                    className="w-full pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--ink-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                  >
                    <span className="truncate font-bold">الذكر التالي: {nextDhikr.title}</span>
                    <ChevronLeft className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 pb-4">
          {azkarList.map((dhikr, idx) => {
            const count = progress.counts[dhikr.id] || 0;
            const isDone = count >= dhikr.count;
            const isFav = favorites.includes(dhikr.id);

            return (
              <div
                key={dhikr.id}
                className={`bg-[var(--bg-surface)] rounded-3xl border transition p-4 space-y-3 text-right flex flex-col justify-between shadow-xs ${
                  isDone ? 'border-emerald-500/60' : 'border-[var(--border-subtle)]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5 text-xs">
                    <div className="text-right min-w-0">
                      <h3 className="font-bold text-xs sm:text-sm text-[var(--accent-primary)] truncate">
                        {dhikr.title}
                      </h3>
                      <p className="text-[10px] text-[var(--ink-muted)] truncate">
                        {dhikr.categoryName}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDhikrIndex(idx);
                          setViewMode('counter');
                        }}
                        className="px-2.5 py-1 rounded-xl bg-[var(--hero-badge-bg)] text-[var(--accent-primary)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <TasbeehBeadsIcon className="w-3.5 h-3.5" />
                        <span>العدّاد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyText(dhikr)}
                        className="p-1.5 rounded-xl text-[var(--ink-muted)] cursor-pointer"
                        title="نسخ"
                      >
                        {copiedId === dhikr.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleFavorite(dhikr.id)}
                        className={`p-1.5 rounded-xl cursor-pointer ${
                          isFav ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-muted)]'
                        }`}
                        title="مفضلة"
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>

                  <p className={`font-quran ${fontClass} text-[var(--ink-primary)] font-bold`}>
                    {dhikr.text}
                  </p>

                  {dhikr.fadl && (
                    <div className="p-2.5 bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-subtle)] text-[11px] text-[var(--ink-muted)] flex items-start gap-1.5 leading-relaxed">
                      <Sparkles className="w-3.5 h-3.5 text-[var(--accent-gold)] shrink-0 mt-0.5" />
                      <span>{dhikr.fadl}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[10px] text-[var(--ink-muted)]">
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {dhikr.grade}
                    </span>
                    <span className="truncate max-w-[220px]">المصدر: {dhikr.source}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => handleResetDhikr(dhikr)}
                    className="p-1.5 text-[var(--ink-muted)] hover:text-[var(--accent-primary)] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <span className="tabular-nums text-xs font-bold text-[var(--ink-primary)]">
                      {toArabicDigits(count)} / {toArabicDigits(dhikr.count)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleIncrementDhikr(dhikr)}
                      disabled={isDone}
                      className={`min-h-[38px] px-4 py-1.5 rounded-2xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                        isDone
                          ? 'bg-emerald-600 text-white cursor-default'
                          : 'bg-[var(--accent-primary)] text-white active:scale-95'
                      }`}
                    >
                      {isDone ? <span>اكتمل</span> : <span>+١ سبّح</span>}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Chapters Modal */}
      <LuxuryModal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        title="فهرس أبواب كتاب حصن المسلم"
        subtitle={`${toArabicDigits(AZKAR_CATEGORIES_LIST.length)} بابًا من الأذكار والأدعية المأثورة`}
        icon={<IlluminatedMushafIcon className="w-6 h-6" />}
        maxWidthClass="max-w-md sm:max-w-2xl lg:max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {AZKAR_CATEGORIES_LIST.map((cat) => {
            const isSelected = selectedCategoryId === cat.id && !showOnlyFavorites;
            const countInCat = AUTHENTIC_AZKAR_LIST.filter((a) => a.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setSelectedCategoryId(cat.id);
                  setShowOnlyFavorites(false);
                  setShowCategoryModal(false);
                }}
                className={`p-3 rounded-2xl border transition flex items-center justify-between gap-2 text-right cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="text-right min-w-0">
                  <div className="font-bold text-xs sm:text-sm truncate">{cat.name}</div>
                  <div className={`text-[10px] truncate ${isSelected ? 'text-amber-100/80' : 'text-[var(--ink-muted)]'}`}>
                    {cat.description}
                  </div>
                </div>
                <span className={`text-[11px] tabular-nums font-bold shrink-0 ${isSelected ? 'text-amber-100' : 'text-[var(--ink-muted)]'}`}>
                  {toArabicDigits(countInCat)} ذكر
                </span>
              </button>
            );
          })}
        </div>
      </LuxuryModal>

      {/* Settings Modal */}
      <LuxuryModal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        title="إعدادات شاشة الأذكار"
        subtitle="خصص حجم الخط والتنبيهات"
        icon={<IslamicStarEmblem className="w-6 h-6" />}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-bold text-[var(--ink-primary)]">
              حجم خط نصوص الأذكار
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'normal', label: 'عادي' },
                { id: 'large', label: 'كبير' },
                { id: 'xlarge', label: 'كبير جدًا' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() =>
                    setSettings(saveAzkarSettings({ fontSize: s.id as AzkarSettings['fontSize'] }))
                  }
                  className={`min-h-[44px] py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
                    settings.fontSize === s.id
                      ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[var(--border-subtle)]">
            {[
              {
                label: 'الاهتزاز اللمسي عند التسبيح',
                checked: settings.hapticFeedback,
                onToggle: () =>
                  setSettings(saveAzkarSettings({ hapticFeedback: !settings.hapticFeedback })),
              },
              {
                label: 'الانتقال التلقائي للذكر التالي عند الاكتمال',
                checked: settings.autoAdvance,
                onToggle: () =>
                  setSettings(saveAzkarSettings({ autoAdvance: !settings.autoAdvance })),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                role="switch"
                aria-checked={item.checked}
                onClick={item.onToggle}
                className="w-full p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 text-right cursor-pointer"
              >
                <span className="font-bold text-xs text-[var(--ink-primary)]">{item.label}</span>
                <div
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 flex items-center ${
                    item.checked ? 'bg-[var(--accent-primary)] justify-start' : 'bg-[var(--border-subtle)] justify-end'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </LuxuryModal>
    </div>
  );
};
