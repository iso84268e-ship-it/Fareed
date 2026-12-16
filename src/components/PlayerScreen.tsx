import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  RotateCcw,
  RotateCw,
  Repeat,
  Heart,
  Download,
  Check,
  Share2,
  Moon,
  Gauge,
  BookOpen,
  AlignJustify,
  Sliders,
  Loader2,
  Sparkles,
  WifiOff,
  Bookmark,
} from 'lucide-react';
import type {
  QuranVerse,
  Recitation,
  ReciterProfile,
  SettingsState,
  UserRole,
} from '../types';
import {
  BASMALAH_TEXT,
  SURAHS_META,
  getSurahMeta,
  getSurahVerses,
} from '../data/quranData';
import { findActiveTimingPosition } from '../utils/quranSync';
import { formatArabicClock, toArabicDigits } from '../utils/arabicNumbers';
import {
  cacheAudioFile,
  isAudioCached,
  removeCachedAudio,
} from '../services/audioCache';
import { isWifiConnectionAvailable, triggerHaptic } from '../platform';
import { ReciterPortrait } from './ReciterPortrait';
import {
  AyahEndRosette,
  GeometricArabesqueFrieze,
  IlluminatedMushafIcon,
  IslamicCornerFlourish,
  IslamicStarEmblem,
} from './IslamicIcons';
import { LuxurySelector } from './LuxurySelector';
import { CameraZoomArcDial } from './CameraZoomArcDial';
import { RotarySpeedVolumeScreen } from './RotarySpeedVolumeScreen';
import { SleepTimerModal } from './SleepTimerModal';
import { ShareCardModal, ShareVerseInput } from './ShareCardModal';

interface PlayerScreenProps {
  surahNumber: number;
  recitation: Recitation | null;
  allRecitations: Recitation[];
  reciterProfile: ReciterProfile;
  settings: SettingsState;
  isPlaying: boolean;
  currentTimeSec: number;
  durationSec: number;
  onTogglePlayPause: () => void;
  onSeekSec: (sec: number) => void;
  onSelectSurah: (surahNumber: number, autoPlay?: boolean) => void;
  onNextSurah: () => void;
  onPrevSurah: () => void;
  onUpdateSettings: (partial: Partial<SettingsState>) => void;
  onOpenSyncStudio?: (recitation: Recitation) => void;
  onNavigateMihrab?: () => void;
  onNavigateSettings?: () => void;
  userRole: UserRole;
  isFavorite: boolean;
  onToggleFavorite: (surahNumber: number) => void;
  sleepTimerMinutes: number | null;
  onSelectSleepTimer: (minutes: number | null) => void;
  initialFocusAyah?: number | null;
}

export const PlayerScreen: React.FC<PlayerScreenProps> = ({
  surahNumber,
  recitation,
  allRecitations,
  reciterProfile,
  settings,
  isPlaying,
  currentTimeSec,
  durationSec,
  onTogglePlayPause,
  onSeekSec,
  onSelectSurah,
  onNextSurah,
  onPrevSurah,
  onUpdateSettings,
  onOpenSyncStudio,
  onNavigateMihrab,
  onNavigateSettings,
  userRole,
  isFavorite,
  onToggleFavorite,
  sleepTimerMinutes,
  onSelectSleepTimer,
  initialFocusAyah,
}) => {
  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [loadingVerses, setLoadingVerses] = useState(true);
  const [showArcScrubber, setShowArcScrubber] = useState(false);
  const [showRotaryOverlay, setShowRotaryOverlay] = useState(false);
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [shareVerse, setShareVerse] = useState<ShareVerseInput | null>(null);
  const [dragPreviewSec, setDragPreviewSec] = useState<number | null>(null);
  const isDraggingScrubberRef = useRef(false);
  const scrubberRef = useRef<HTMLDivElement | null>(null);

  // Offline caching state
  const [isCached, setIsCached] = useState(false);
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [noticeBanner, setNoticeBanner] = useState<string | null>(null);

  // A-B Memorization Loop state (seconds)
  const [loopA, setLoopA] = useState<number | null>(null);
  const [loopB, setLoopB] = useState<number | null>(null);
  const [bookmarkedAyah, setBookmarkedAyah] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem(`fareed_bookmark_${surahNumber}`);
      return saved ? Number(saved) : null;
    } catch {
      return null;
    }
  });

  const ayahRefs = useRef<Record<number, HTMLElement | null>>({});

  const surahMeta = useMemo(() => getSurahMeta(surahNumber), [surahNumber]);

  // Load verified local Quran bundle for this surah
  useEffect(() => {
    let active = true;
    setLoadingVerses(true);
    setLoopA(null);
    setLoopB(null);
    try {
      const saved = localStorage.getItem(`fareed_bookmark_${surahNumber}`);
      setBookmarkedAyah(saved ? Number(saved) : null);
    } catch {
      setBookmarkedAyah(null);
    }
    getSurahVerses(surahNumber)
      .then((loaded) => {
        if (active) {
          setVerses(loaded);
          setLoadingVerses(false);
        }
      })
      .catch(() => {
        if (active) setLoadingVerses(false);
      });
    return () => {
      active = false;
    };
  }, [surahNumber]);

  // Scroll to deep-linked ayah when verses finish loading
  useEffect(() => {
    if (!loadingVerses && initialFocusAyah && ayahRefs.current[initialFocusAyah]) {
      ayahRefs.current[initialFocusAyah]?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }
  }, [loadingVerses, initialFocusAyah]);

  // Sync offline cache indicator
  useEffect(() => {
    if (!recitation?.audioUrl) {
      setIsCached(false);
      return;
    }
    isAudioCached(recitation.audioUrl).then(setIsCached);
  }, [recitation?.audioUrl]);

  // Enforce A-B loop when active
  useEffect(() => {
    if (!isPlaying || loopA === null || loopB === null || loopB <= loopA) return;
    if (currentTimeSec >= loopB || currentTimeSec < loopA - 0.5) {
      onSeekSec(loopA);
    }
  }, [currentTimeSec, isPlaying, loopA, loopB, onSeekSec]);

  // Dual-level real sync evaluation (Word + Ayah)
  const activeTiming = useMemo(() => {
    if (!recitation?.timing || recitation.timing.timingMode === 'none') return null;
    return findActiveTimingPosition(
      recitation.timing,
      Math.round(currentTimeSec * 1000),
      settings.syncOffsetMs
    );
  }, [recitation?.timing, currentTimeSec, settings.syncOffsetMs]);

  const activeAyahNumber = activeTiming?.ayahNumber ?? null;
  const activeWordIndex = activeTiming?.wordIndex ?? null;
  const hasVerifiedTiming = Boolean(
    recitation?.timing &&
      recitation.timing.segments.length > 0 &&
      recitation.timing.timingMode !== 'none'
  );

  // Smooth auto-scroll to active ayah when enabled in Settings
  useEffect(() => {
    if (!settings.autoScrollToAyah || !isPlaying || !activeAyahNumber) return;
    const node = ayahRefs.current[activeAyahNumber];
    if (node) {
      node.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeAyahNumber, settings.autoScrollToAyah, isPlaying]);

  const handleAyahClick = (ayahNum: number) => {
    if (!recitation?.timing) return;
    const seg = recitation.timing.segments.find(
      (s) => s.kind === 'ayah' && s.ayahNumber === ayahNum
    );
    if (seg) {
      triggerHaptic('light', settings.hapticsEnabled);
      onSeekSec(seg.startMs / 1000);
    }
  };

  const handleBookmarkAyah = (ayahNum: number) => {
    const next = bookmarkedAyah === ayahNum ? null : ayahNum;
    setBookmarkedAyah(next);
    try {
      if (next === null) {
        localStorage.removeItem(`fareed_bookmark_${surahNumber}`);
      } else {
        localStorage.setItem(`fareed_bookmark_${surahNumber}`, String(next));
      }
    } catch {
      // ignore storage failure
    }
    triggerHaptic('medium', settings.hapticsEnabled);
  };

  const handleToggleDownload = async () => {
    if (!recitation?.audioUrl) return;
    triggerHaptic('light', settings.hapticsEnabled);

    if (isCached) {
      await removeCachedAudio(recitation.audioUrl);
      setIsCached(false);
      return;
    }

    if (settings.downloadWifiOnly && !isWifiConnectionAvailable()) {
      setNoticeBanner('التحميل مقيّد بالواي فاي فقط من الإعدادات.');
      window.setTimeout(() => setNoticeBanner(null), 3200);
      return;
    }

    setDownloadPct(1);
    const ok = await cacheAudioFile(recitation.audioUrl, (pct) => setDownloadPct(pct));
    setDownloadPct(null);
    if (ok) setIsCached(true);
  };

  const handleMarkLoopBoundary = (which: 'A' | 'B') => {
    triggerHaptic('light', settings.hapticsEnabled);
    if (which === 'A') {
      setLoopA(currentTimeSec);
      if (loopB !== null && loopB <= currentTimeSec) setLoopB(null);
    } else {
      const a = loopA ?? 0;
      if (loopA === null) setLoopA(a);
      setLoopB(Math.max(a + 1, currentTimeSec));
    }
  };

  const audioMap = useMemo(() => {
    const set = new Set<number>();
    for (const r of allRecitations) {
      if (r.status !== 'draft') set.add(r.surahNumber);
    }
    return set;
  }, [allRecitations]);

  const surahOptions = useMemo(
    () =>
      SURAHS_META.map((s) => ({
        value: String(s.number),
        label: `${toArabicDigits(s.number, settings.digitsMode)}. سورة ${s.name}`,
        subtitle: `${s.revelationType} · ${toArabicDigits(s.ayahCount, settings.digitsMode)} آية`,
        badge: audioMap.has(s.number) ? 'صوت + مصحف' : 'مصحف فقط',
      })),
    [audioMap, settings.digitsMode]
  );

  const effectiveDuration = Math.max(durationSec || recitation?.duration || 0, 1);
  const displayTimeSec = dragPreviewSec !== null ? dragPreviewSec : currentTimeSec;
  const progressRatio = recitation ? Math.min(1, Math.max(0, displayTimeSec / effectiveDuration)) : 0;

  const calcScrubSecFromClientX = (clientX: number): number => {
    const rect = scrubberRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return currentTimeSec;
    const ratio = Math.min(1, Math.max(0, (rect.right - clientX) / rect.width));
    return ratio * effectiveDuration;
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-3 sm:pt-5 pb-28 lg:pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Right Pane (RTL first): Hero Reciter + Playback Studio Controls */}
        <section className="lg:col-span-5 lg:sticky lg:top-20 space-y-4">
          <div className="relative rounded-[32px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-[0_14px_40px_rgba(18,12,8,0.08)] overflow-hidden">
            {/* Seamless Fading Hero Portrait */}
            <div className="relative h-56 sm:h-64 overflow-hidden">
              <ReciterPortrait
                src={reciterProfile.avatarUrl}
                alt={reciterProfile.name}
                size="hero"
                fadeToSurface={true}
                focalPoint={reciterProfile.portraitFocalPoint || { x: 50, y: 20 }}
                className="w-full h-full"
              />
              <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 left-3 w-4 h-4 text-[var(--accent-gold)]/70" />
              <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 right-3 w-4 h-4 text-[var(--accent-gold)]/70 rotate-90" />

              {/* Top Actions over soft scrim */}
              <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 z-10">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light', settings.hapticsEnabled);
                    onToggleFavorite(surahNumber);
                  }}
                  aria-label={isFavorite ? 'إزالة السورة من المفضلة' : 'حفظ السورة في المفضلة'}
                  className={`min-w-[40px] min-h-[40px] rounded-2xl border backdrop-blur-md flex items-center justify-center transition cursor-pointer active:scale-95 ${
                    isFavorite
                      ? 'bg-rose-600/90 border-rose-300 text-white'
                      : 'bg-[var(--bg-glass)] border-[var(--border-hairline)] text-[var(--accent-primary)]'
                  }`}
                >
                  <Heart className={`w-4.5 h-4.5 ${isFavorite ? 'fill-current' : ''}`} />
                </button>

                <span className="px-3 py-1 rounded-2xl bg-[var(--bg-glass)] backdrop-blur-md border border-[var(--border-hairline)] text-[11px] font-bold text-[var(--accent-primary)]">
                  {recitation ? recitation.rewaya : 'المصحف المرتل · حفص عن عاصم'}
                </span>
              </div>

              {/* Lower overlaid Surah identity */}
              <div className="absolute bottom-3 inset-x-4 flex items-end justify-between gap-3 z-10">
                <div>
                  <p className="text-xs font-bold text-[var(--accent-gold)]">
                    {reciterProfile.name}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-black font-naskh text-[var(--ink-primary)] leading-tight">
                    سورة {surahMeta.name}
                  </h2>
                </div>
                <div className="text-left text-[11px] text-[var(--ink-muted)] font-bold">
                  <div>{surahMeta.revelationType}</div>
                  <div className="font-naskh tabular-nums">
                    {toArabicDigits(surahMeta.ayahCount, settings.digitsMode)} آية
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Surah Quick Picker */}
              <LuxurySelector
                value={String(surahNumber)}
                options={surahOptions}
                onChange={(val) => {
                  const num = Number(val);
                  const hasAud = audioMap.has(num);
                  onSelectSurah(num, hasAud);
                }}
                title="الانتقال إلى سورة"
                subtitle="اختر من بين ١١٤ سورة في القرآن الكريم"
                searchable={true}
                searchPlaceholder="ابحث باسم السورة..."
                variant="gold-pill"
                leadingIcon={<IlluminatedMushafIcon className="w-4.5 h-4.5" />}
              />

              {noticeBanner && (
                <div className="p-2.5 rounded-2xl bg-amber-500/12 border border-amber-500/35 text-xs font-bold text-[var(--accent-primary)] flex items-center gap-2">
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>{noticeBanner}</span>
                </div>
              )}

              {recitation ? (
                <>
                  {/* Acoustic Waveform / Draggable Scrubber Track */}
                  <div className="space-y-2">
                    <div
                      ref={scrubberRef}
                      role="slider"
                      tabIndex={0}
                      aria-label="شريط تقدم التلاوة — اسحب للتقديم أو الرجوع"
                      aria-valuemin={0}
                      aria-valuemax={Math.round(effectiveDuration)}
                      aria-valuenow={Math.round(displayTimeSec)}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        isDraggingScrubberRef.current = true;
                        setDragPreviewSec(calcScrubSecFromClientX(e.clientX));
                        triggerHaptic('light', settings.hapticsEnabled);
                      }}
                      onPointerMove={(e) => {
                        if (!isDraggingScrubberRef.current) return;
                        setDragPreviewSec(calcScrubSecFromClientX(e.clientX));
                      }}
                      onPointerUp={(e) => {
                        if (!isDraggingScrubberRef.current) return;
                        isDraggingScrubberRef.current = false;
                        try {
                          e.currentTarget.releasePointerCapture(e.pointerId);
                        } catch {
                          // ignore if already released
                        }
                        const targetSec = calcScrubSecFromClientX(e.clientX);
                        setDragPreviewSec(null);
                        onSeekSec(targetSec);
                      }}
                      onPointerCancel={() => {
                        isDraggingScrubberRef.current = false;
                        setDragPreviewSec(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'ArrowRight') onSeekSec(Math.max(0, currentTimeSec - 5));
                        if (e.key === 'ArrowLeft') onSeekSec(Math.min(effectiveDuration, currentTimeSec + 5));
                      }}
                      className="relative h-12 rounded-2xl bg-[var(--bg-elevated)]/75 border border-[var(--border-subtle)] px-2.5 flex items-center gap-[2px] cursor-grab active:cursor-grabbing overflow-visible select-none touch-none"
                    >
                      {recitation.waveformPeaks && recitation.waveformPeaks.length > 0 ? (
                        recitation.waveformPeaks.map((peak, i, arr) => {
                          const barRatio = i / arr.length;
                          const passed = barRatio <= progressRatio;
                          return (
                            <span
                              key={i}
                              style={{ height: `${Math.max(16, Math.round(peak * 86))}%` }}
                              className={`flex-1 rounded-full transition-colors pointer-events-none ${
                                passed
                                  ? 'bg-[var(--accent-primary)]'
                                  : 'bg-[var(--accent-gold)]/35'
                              }`}
                            />
                          );
                        })
                      ) : (
                        <div className="w-full h-2.5 rounded-full bg-[var(--border-subtle)] overflow-hidden pointer-events-none">
                          <div
                            style={{ width: `${progressRatio * 100}%` }}
                            className="h-full bg-[var(--accent-primary)] rounded-full"
                          />
                        </div>
                      )}

                      {/* Visible Draggable Playhead Thumb */}
                      <span
                        aria-hidden="true"
                        style={{
                          right: `clamp(2px, calc(${progressRatio * 100}% - 8px), calc(100% - 18px))`,
                        }}
                        className={`pointer-events-none absolute top-1/2 -translate-y-1/2 w-4 h-7 rounded-full bg-[var(--accent-primary)] border-2 border-white shadow-md transition-transform ${
                          dragPreviewSec !== null ? 'scale-125' : ''
                        }`}
                      />

                      {dragPreviewSec !== null && (
                        <span
                          aria-hidden="true"
                          style={{ right: `clamp(0px, calc(${progressRatio * 100}% - 22px), calc(100% - 48px))` }}
                          className="pointer-events-none -top-8 absolute px-2 py-0.5 rounded-lg bg-[var(--accent-primary)] text-white text-[10px] font-bold font-naskh tabular-nums shadow-md"
                        >
                          {formatArabicClock(dragPreviewSec, settings.digitsMode)}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-xs font-bold font-naskh tabular-nums text-[var(--ink-muted)]">
                      <span>{formatArabicClock(displayTimeSec, settings.digitsMode)}</span>
                      <button
                        type="button"
                        onClick={() => setShowArcScrubber((v) => !v)}
                        className="text-[11px] font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        {showArcScrubber ? 'إخفاء القرص الدقيق' : 'القرص الزمني الدقيق'}
                      </button>
                      <span>{formatArabicClock(effectiveDuration, settings.digitsMode)}</span>
                    </div>

                    {showArcScrubber && (
                      <CameraZoomArcDial
                        mode="timeline"
                        min={0}
                        max={effectiveDuration}
                        step={0.5}
                        value={currentTimeSec}
                        onChange={onSeekSec}
                        formatValue={(v) => formatArabicClock(v, settings.digitsMode)}
                        size="compact"
                        enableHapticTick={settings.hapticsEnabled}
                        ariaLabel="تقديم وتأخير دقيق للتلاوة"
                      />
                    )}
                  </div>

                  {/* Primary Transport Controls */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onPrevSurah}
                      aria-label="السورة السابقة"
                      className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--ink-primary)] flex items-center justify-center transition active:scale-95 cursor-pointer"
                    >
                      <SkipForward className="w-4.5 h-4.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onSeekSec(Math.max(0, currentTimeSec - 10))}
                      aria-label="تقديم ١٠ ثوانٍ للوراء"
                      className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--ink-primary)] flex flex-col items-center justify-center transition active:scale-95 cursor-pointer"
                    >
                      <RotateCw className="w-4 h-4" />
                      <span className="text-[9px] font-bold leading-none mt-0.5">
                        {toArabicDigits(10, settings.digitsMode)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        triggerHaptic('medium', settings.hapticsEnabled);
                        onTogglePlayPause();
                      }}
                      aria-label={isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}
                      className="w-16 h-16 rounded-[24px] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white shadow-[0_10px_24px_rgba(141,60,35,0.34)] border-2 border-[var(--accent-gold)]/70 flex items-center justify-center transition active:scale-95 cursor-pointer"
                    >
                      {isPlaying ? (
                        <Pause className="w-7 h-7 fill-current" />
                      ) : (
                        <Play className="w-7 h-7 fill-current mr-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSeekSec(Math.min(effectiveDuration, currentTimeSec + 10))}
                      aria-label="تقديم ١٠ ثوانٍ للأمام"
                      className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--ink-primary)] flex flex-col items-center justify-center transition active:scale-95 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span className="text-[9px] font-bold leading-none mt-0.5">
                        {toArabicDigits(10, settings.digitsMode)}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={onNextSurah}
                      aria-label="السورة التالية"
                      className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--ink-primary)] flex items-center justify-center transition active:scale-95 cursor-pointer"
                    >
                      <SkipBack className="w-4.5 h-4.5" />
                    </button>
                  </div>

                  {/* Secondary Action Bar: Speed/Volume, Sleep Timer, Repeat, Download, A-B Loop */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowRotaryOverlay(true)}
                      className="min-h-[44px] px-2 py-1.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-[11px] font-bold text-[var(--ink-primary)] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                    >
                      <Gauge className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span className="font-naskh tabular-nums">
                        {toArabicDigits(settings.playbackRate, settings.digitsMode)}×
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ repeatOne: !settings.repeatOne })}
                      className={`min-h-[44px] px-2 py-1.5 rounded-2xl border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                        settings.repeatOne
                          ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <Repeat className="w-4 h-4" />
                      <span>تكرار</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowSleepModal(true)}
                      className={`min-h-[44px] px-2 py-1.5 rounded-2xl border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                        sleepTimerMinutes !== null
                          ? 'bg-[var(--hero-badge-bg)] text-[var(--accent-primary)] border-[var(--accent-primary)]'
                          : 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <Moon className="w-4 h-4 text-[var(--accent-gold)]" />
                      <span>
                        {sleepTimerMinutes === -1
                          ? 'نهاية السورة'
                          : sleepTimerMinutes
                            ? `${toArabicDigits(sleepTimerMinutes, settings.digitsMode)} د`
                            : 'مؤقت'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleToggleDownload}
                      className={`min-h-[44px] px-2 py-1.5 rounded-2xl border text-[11px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                        isCached
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
                          : 'bg-[var(--bg-elevated)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                      }`}
                    >
                      {downloadPct !== null ? (
                        <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)]" />
                      ) : isCached ? (
                        <Check className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4 text-[var(--accent-primary)]" />
                      )}
                      <span>
                        {downloadPct !== null
                          ? `${toArabicDigits(downloadPct, settings.digitsMode)}٪`
                          : isCached
                            ? 'محفوظة'
                            : 'حفظ'}
                      </span>
                    </button>
                  </div>

                  {/* A-B Memorization Loop Row */}
                  <div className="p-2.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold text-[var(--ink-muted)]">تكرار الحفظ (أ–ب)</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleMarkLoopBoundary('A')}
                        className={`min-h-[34px] px-2.5 rounded-xl border font-bold cursor-pointer ${
                          loopA !== null
                            ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        أ {loopA !== null ? formatArabicClock(loopA, settings.digitsMode) : ''}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkLoopBoundary('B')}
                        className={`min-h-[34px] px-2.5 rounded-xl border font-bold cursor-pointer ${
                          loopB !== null
                            ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                            : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                        }`}
                      >
                        ب {loopB !== null ? formatArabicClock(loopB, settings.digitsMode) : ''}
                      </button>
                      {(loopA !== null || loopB !== null) && (
                        <button
                          type="button"
                          onClick={() => {
                            setLoopA(null);
                            setLoopB(null);
                          }}
                          className="min-h-[34px] px-2 rounded-xl border border-rose-500/35 text-rose-500 font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                /* Reading-Only Notice when Audio is Not Yet Uploaded */
                <div className="p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] space-y-2.5 text-center">
                  <p className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">
                    القراءة متاحة الآن بنص المصحف الموثّق
                  </p>
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    لم يُرفع تسجيل صوتي لسورة {surahMeta.name} بعد بصوت {reciterProfile.name}. يمكنك تصفح الآيات وتلاوتها كاملة، أو الانتقال إلى سورة أخرى متاحة صوتيًا.
                  </p>
                  {(userRole === 'owner' || userRole === 'reader') && onNavigateMihrab && (
                    <button
                      type="button"
                      onClick={onNavigateMihrab}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold cursor-pointer"
                    >
                      رفع تلاوة من المحراب
                    </button>
                  )}
                </div>
              )}

              {/* Owner / Reader Sync Studio Trigger */}
              {recitation && (userRole === 'owner' || userRole === 'reader') && onOpenSyncStudio && (
                <button
                  type="button"
                  onClick={() => onOpenSyncStudio(recitation)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Sliders className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>فتح استوديو التزامن والموجة الصوتية</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Left Pane (RTL second): Illuminated Mushaf Canvas */}
        <section className="lg:col-span-7 space-y-3">
          {/* Mushaf Toolbar */}
          <div className="p-3 sm:px-4 rounded-[24px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ readingMode: 'mushaf' })}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  settings.readingMode === 'mushaf'
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>المصحف المتصل</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ readingMode: 'ayah' })}
                className={`min-h-[38px] px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                  settings.readingMode === 'ayah'
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-canvas)] text-[var(--ink-muted)] border-[var(--border-subtle)]'
                }`}
              >
                <AlignJustify className="w-3.5 h-3.5" />
                <span>آية بآية</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {recitation && (
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic('light', settings.hapticsEnabled);
                    onUpdateSettings({ autoScrollToAyah: !settings.autoScrollToAyah });
                  }}
                  aria-pressed={settings.autoScrollToAyah}
                  className={`min-h-[36px] px-3 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition ${
                    settings.autoScrollToAyah
                      ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>
                    {settings.autoScrollToAyah
                      ? 'التمرير التلقائي: مفعّل'
                      : 'التمرير التلقائي: متوقف'}
                  </span>
                </button>
              )}

              {recitation && !hasVerifiedTiming && (
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--ink-muted)]">
                  التزامن قيد الإعداد
                </span>
              )}

              <div className="flex items-center gap-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      fontSizeScale: Math.max(0.85, Number((settings.fontSizeScale - 0.1).toFixed(2))),
                    })
                  }
                  aria-label="تصغير خط المصحف"
                  className="w-8 h-8 rounded-lg text-xs font-extrabold hover:bg-[var(--bg-elevated)] text-[var(--ink-primary)] cursor-pointer"
                >
                  أ-
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      fontSizeScale: Math.min(1.45, Number((settings.fontSizeScale + 0.1).toFixed(2))),
                    })
                  }
                  aria-label="تكبير خط المصحف"
                  className="w-8 h-8 rounded-lg text-xs font-extrabold hover:bg-[var(--bg-elevated)] text-[var(--ink-primary)] cursor-pointer"
                >
                  أ+
                </button>
              </div>
            </div>
          </div>

          {recitation && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <p className="text-[var(--ink-muted)] font-medium leading-relaxed">
                {settings.autoScrollToAyah
                  ? 'عند تلاوة القارئ تتحرك الشاشة تلقائيًا إلى الآية المقروءة. وإن أردت تغيير ذلك أو إلغاءه يمكنك المتابعة أو الإيقاف من هنا أو عبر الإعدادات.'
                  : 'التمرير التلقائي للآية متوقف حاليًا لتتصفح المصحف بحرية. ويمكنك إعادة تفعيله في أي وقت من هنا أو من الإعدادات.'}
              </p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({ autoScrollToAyah: !settings.autoScrollToAyah })
                  }
                  className={`min-h-[32px] px-3 rounded-xl border font-bold cursor-pointer transition ${
                    settings.autoScrollToAyah
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-300'
                      : 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                  }`}
                >
                  {settings.autoScrollToAyah ? 'إلغاء التمرير' : 'متابعة التمرير'}
                </button>
                {onNavigateSettings && (
                  <button
                    type="button"
                    onClick={onNavigateSettings}
                    className="min-h-[32px] px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] font-bold cursor-pointer"
                  >
                    الإعدادات
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Illuminated Parchment Folio */}
          <article className="relative rounded-[32px] bg-[var(--bg-surface)] border-2 border-[var(--border-hairline)] shadow-[0_12px_36px_rgba(18,12,8,0.06)] overflow-hidden">
            <GeometricArabesqueFrieze className="w-full h-5 text-[var(--accent-primary)]/80 bg-[var(--bg-elevated)]/70 border-b border-[var(--border-hairline)]" />

            {/* Ornate Surah Cartouche Header */}
            <div className="px-5 pt-5 pb-3 text-center border-b border-[var(--border-subtle)]">
              <div className="inline-flex items-center gap-2 text-[var(--accent-gold)] mb-1">
                <IslamicStarEmblem className="w-5 h-5" />
                <span className="text-lg sm:text-xl font-black font-naskh text-[var(--accent-primary)]">
                  سورة {surahMeta.name}
                </span>
                <IslamicStarEmblem className="w-5 h-5" />
              </div>
              <p className="text-[11px] text-[var(--ink-muted)] font-bold">
                {surahMeta.revelationType} · آياتها {toArabicDigits(surahMeta.ayahCount, settings.digitsMode)} · ص {toArabicDigits(surahMeta.startPage, settings.digitsMode)}–{toArabicDigits(surahMeta.endPage, settings.digitsMode)}
              </p>

              {surahMeta.hasBasmalahHeader && (
                <p className="font-quran text-2xl sm:text-3xl text-[var(--accent-primary)] mt-3 leading-loose">
                  {BASMALAH_TEXT}
                </p>
              )}
            </div>

            {loadingVerses ? (
              <div className="py-16 flex items-center justify-center gap-2 text-xs font-bold text-[var(--ink-muted)]">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
                <span>جاري تحميل آيات المصحف الموثّقة...</span>
              </div>
            ) : settings.readingMode === 'mushaf' ? (
              /* Continuous Mushaf Reading Flow */
              <div
                style={{ fontSize: `${1.45 * settings.fontSizeScale}rem` }}
                className="p-5 sm:p-8 font-quran text-[var(--ink-primary)] text-justify leading-[2.35] select-text"
              >
                {verses.map((verse) => {
                  const isActiveAyah = activeAyahNumber === verse.id;
                  const isBookmarked = bookmarkedAyah === verse.id;
                  return (
                    <span
                      key={verse.id}
                      ref={(el) => {
                        ayahRefs.current[verse.id] = el;
                      }}
                      onClick={() => handleAyahClick(verse.id)}
                      onDoubleClick={() =>
                        setShareVerse({
                          surahNumber,
                          surahName: surahMeta.name,
                          ayahNumber: verse.id,
                          text: verse.text,
                        })
                      }
                      className={`inline rounded-2xl px-1 transition-colors ${
                        recitation?.timing ? 'cursor-pointer' : ''
                      } ${
                        isActiveAyah
                          ? 'bg-[var(--hero-badge-bg)] ring-1 ring-[var(--accent-gold)]/45'
                          : isBookmarked
                            ? 'bg-amber-500/10'
                            : ''
                      }`}
                    >
                      {verse.words.map((word, wIdx) => {
                        const isWordActive =
                          isActiveAyah &&
                          activeWordIndex === wIdx &&
                          activeTiming?.timingMode === 'word';
                        return (
                          <React.Fragment key={`${verse.id}-${wIdx}`}>
                            <span className={`quran-word ${isWordActive ? 'quran-word-active' : ''}`}>
                              {word}
                            </span>{' '}
                          </React.Fragment>
                        );
                      })}
                      <AyahEndRosette
                        numberText={toArabicDigits(verse.id, settings.digitsMode)}
                        active={isActiveAyah}
                      />{' '}
                    </span>
                  );
                })}
              </div>
            ) : (
              /* Ayah-by-Ayah Study Cards */
              <div className="p-3 sm:p-5 space-y-3">
                {verses.map((verse) => {
                  const isActiveAyah = activeAyahNumber === verse.id;
                  const isBookmarked = bookmarkedAyah === verse.id;
                  return (
                    <div
                      key={verse.id}
                      ref={(el) => {
                        ayahRefs.current[verse.id] = el;
                      }}
                      className={`p-4 sm:p-5 rounded-3xl border transition-all space-y-3 ${
                        isActiveAyah
                          ? 'bg-[var(--hero-badge-bg)] border-[var(--accent-primary)] shadow-sm'
                          : 'bg-[var(--bg-canvas)]/70 border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[var(--accent-primary)] font-naskh">
                          الآية {toArabicDigits(verse.id, settings.digitsMode)}
                          {verse.sajdah && (
                            <span className="px-2 py-0.5 rounded-lg bg-[var(--accent-gold)]/15 text-[var(--accent-gold)] text-[10px]">
                              سجدة تلاوة
                            </span>
                          )}
                        </span>

                        <div className="flex items-center gap-1">
                          {recitation?.timing && (
                            <button
                              type="button"
                              onClick={() => handleAyahClick(verse.id)}
                              aria-label={`تشغيل من الآية ${verse.id}`}
                              className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)] flex items-center justify-center cursor-pointer hover:border-[var(--accent-primary)]"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleBookmarkAyah(verse.id)}
                            aria-label="حفظ موضع القراءة"
                            className={`w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer ${
                              isBookmarked
                                ? 'bg-[var(--accent-gold)] text-white border-[var(--accent-gold)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
                            }`}
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setShareVerse({
                                surahNumber,
                                surahName: surahMeta.name,
                                ayahNumber: verse.id,
                                text: verse.text,
                              })
                            }
                            aria-label="مشاركة الآية"
                            className="w-8 h-8 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--accent-primary)] flex items-center justify-center cursor-pointer"
                          >
                            <Share2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p
                        style={{ fontSize: `${1.42 * settings.fontSizeScale}rem` }}
                        className="font-quran text-[var(--ink-primary)] leading-[2.3] text-right"
                      >
                        {verse.words.map((word, wIdx) => {
                          const isWordActive =
                            isActiveAyah &&
                            activeWordIndex === wIdx &&
                            activeTiming?.timingMode === 'word';
                          return (
                            <React.Fragment key={`${verse.id}-w-${wIdx}`}>
                              <span className={`quran-word ${isWordActive ? 'quran-word-active' : ''}`}>
                                {word}
                              </span>{' '}
                            </React.Fragment>
                          );
                        })}
                        <AyahEndRosette
                          numberText={toArabicDigits(verse.id, settings.digitsMode)}
                          active={isActiveAyah}
                        />
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <GeometricArabesqueFrieze className="w-full h-4 text-[var(--accent-primary)]/70 bg-[var(--bg-elevated)]/60 border-t border-[var(--border-hairline)]" />
          </article>
        </section>
      </div>

      {/* Overlays */}
      <RotarySpeedVolumeScreen
        isOpen={showRotaryOverlay}
        playbackRate={settings.playbackRate}
        onChangePlaybackRate={(r) => onUpdateSettings({ playbackRate: r })}
        volume={settings.volume}
        onChangeVolume={(v) => onUpdateSettings({ volume: v })}
        hapticsEnabled={settings.hapticsEnabled}
        onClose={() => setShowRotaryOverlay(false)}
      />

      {showSleepModal && (
        <SleepTimerModal
          currentTimerMinutes={sleepTimerMinutes}
          onSelectTimer={onSelectSleepTimer}
          onClose={() => setShowSleepModal(false)}
        />
      )}

      {shareVerse && (
        <ShareCardModal
          verse={shareVerse}
          reciterName={reciterProfile.name}
          rewaya={recitation?.rewaya || 'حفص عن عاصم'}
          onClose={() => setShareVerse(null)}
        />
      )}
    </div>
  );
};
