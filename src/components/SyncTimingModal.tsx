import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Undo2,
  Redo2,
  Upload,
  Download,
  Wand2,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Plus,
  ChevronRight,
  Sliders,
  Sparkles,
  FileAudio,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type {
  QuranVerse,
  Recitation,
  RecitationTiming,
  SettingsState,
  TimingSegment,
  TimingSegmentKind,
} from '../types';
import { QURAN_VERSION, getSurahMeta, getSurahVerses } from '../data/quranData';
import {
  analyzeAudioBlob,
  buildAssistedWordTimings,
  requestServerForcedAlignment,
  snapTimestampToValley,
  validateRecitationTiming,
} from '../utils/quranSync';
import { formatPreciseClockMs, toArabicDigits } from '../utils/arabicNumbers';
import { saveRecitationTimingV2 } from '../services/firebase';
import { getCachedAudioUrl } from '../services/audioCache';
import { SoundWaveArchIcon } from './IslamicIcons';
import { useBodyScrollLock } from '../utils/scrollLock';

interface SyncTimingModalProps {
  isOpen: boolean;
  recitation: Recitation;
  settings: SettingsState;
  currentUserId?: string;
  onClose: () => void;
  onSaved: (updatedTiming: RecitationTiming) => void;
}

const DRAFT_PREFIX = 'fareed_sync_draft_v2_';

function parseVttTimeToMs(ts: string): number {
  const clean = ts.trim().replace(',', '.');
  const parts = clean.split(':').map(Number);
  if (parts.length === 3) {
    return Math.round((parts[0] * 3600 + parts[1] * 60 + parts[2]) * 1000);
  }
  if (parts.length === 2) {
    return Math.round((parts[0] * 60 + parts[1]) * 1000);
  }
  return 0;
}

function exportSegmentsToVtt(segments: TimingSegment[]): string {
  const fmt = (ms: number) => {
    const clamped = Math.max(0, Math.round(ms));
    const hrs = Math.floor(clamped / 3_600_000);
    const mins = Math.floor((clamped % 3_600_000) / 60_000);
    const secs = Math.floor((clamped % 60_000) / 1000);
    const remMs = clamped % 1000;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(remMs).padStart(3, '0')}`;
  };
  const lines = ['WEBVTT', ''];
  segments.forEach((seg, idx) => {
    lines.push(`${idx + 1}`);
    lines.push(`${fmt(seg.startMs)} --> ${fmt(seg.endMs)}`);
    lines.push(seg.ayahNumber ? `ayah:${seg.ayahNumber}` : seg.kind);
    lines.push('');
  });
  return lines.join('\n');
}

export const SyncTimingModal: React.FC<SyncTimingModalProps> = ({
  isOpen,
  recitation,
  settings,
  currentUserId,
  onClose,
  onSaved,
}) => {
  useBodyScrollLock(isOpen);

  const surahMeta = useMemo(() => getSurahMeta(recitation.surahNumber), [recitation.surahNumber]);

  const [verses, setVerses] = useState<QuranVerse[]>([]);
  const [segments, setSegments] = useState<TimingSegment[]>(() => {
    try {
      const draftRaw = localStorage.getItem(`${DRAFT_PREFIX}${recitation.id}`);
      if (draftRaw) {
        const parsed = JSON.parse(draftRaw) as TimingSegment[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore draft read failure
    }
    return recitation.timing?.segments ? [...recitation.timing.segments] : [];
  });

  const [undoStack, setUndoStack] = useState<TimingSegment[][]>([]);
  const [redoStack, setRedoStack] = useState<TimingSegment[][]>([]);
  const [selectedSegIdx, setSelectedSegIdx] = useState<number>(0);
  const [expandedWordsIdx, setExpandedWordsIdx] = useState<number | null>(null);

  const [audioSrc, setAudioSrc] = useState<string>(recitation.audioUrl);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentMs, setCurrentMs] = useState(0);
  const [durationMs, setDurationMs] = useState(
    recitation.durationMs || Math.round((recitation.duration || 60) * 1000)
  );
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>(recitation.waveformPeaks || []);
  const [valleysMs, setValleysMs] = useState<number[]>([]);
  const [zoomLevel, setZoomLevel] = useState<1 | 2 | 4>(1);
  const [snapToValleys, setSnapToValleys] = useState(true);
  const [nextAyahToTap, setNextAyahToTap] = useState<number>(1);
  const [tapActiveStartMs, setTapActiveStartMs] = useState<number | null>(null);

  const [saving, setSaving] = useState(false);
  const [aligning, setAligning] = useState(false);
  const [analyzingLocal, setAnalyzingLocal] = useState(false);
  const [statusNotice, setStatusNotice] = useState<{ type: 'info' | 'error' | 'ok'; text: string } | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const localFileRef = useRef<HTMLInputElement | null>(null);
  const importFileRef = useRef<HTMLInputElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const blobUrlRef = useRef<string | null>(null);

  const assignAudioSrc = useCallback((nextSrc: string) => {
    if (blobUrlRef.current && blobUrlRef.current !== nextSrc) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = null;
    }
    if (nextSrc.startsWith('blob:')) {
      blobUrlRef.current = nextSrc;
    }
    setAudioSrc(nextSrc);
  }, []);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, []);

  // Load Quran verses + cached local audio URL if available
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getSurahVerses(recitation.surahNumber).then((v) => {
      if (active) setVerses(v);
    });
    getCachedAudioUrl(recitation.audioUrl).then((url) => {
      if (!active) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
        return;
      }
      assignAudioSrc(url);
    });
    return () => {
      active = false;
    };
  }, [isOpen, recitation.surahNumber, recitation.audioUrl, assignAudioSrc]);

  // Persist offline draft automatically
  useEffect(() => {
    if (!isOpen) return;
    try {
      localStorage.setItem(`${DRAFT_PREFIX}${recitation.id}`, JSON.stringify(segments));
    } catch {
      // ignore quota error
    }
  }, [isOpen, recitation.id, segments]);

  // Sync audio playback time at 60fps for precise waveform cursor
  useEffect(() => {
    const tick = () => {
      if (audioRef.current) {
        setCurrentMs(Math.round(audioRef.current.currentTime * 1000));
      }
      if (isPlaying) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    if (isPlaying) {
      rafRef.current = requestAnimationFrame(tick);
    }
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [isPlaying]);

  const commitSegments = useCallback((next: TimingSegment[]) => {
    setSegments((prev) => {
      setUndoStack((u) => [...u.slice(-29), prev]);
      setRedoStack([]);
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prevUndo) => {
      if (prevUndo.length === 0) return prevUndo;
      const last = prevUndo[prevUndo.length - 1];
      setSegments((curr) => {
        setRedoStack((r) => [...r, curr]);
        return last;
      });
      return prevUndo.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      if (prevRedo.length === 0) return prevRedo;
      const next = prevRedo[prevRedo.length - 1];
      setSegments((curr) => {
        setUndoStack((u) => [...u, curr]);
        return next;
      });
      return prevRedo.slice(0, -1);
    });
  }, []);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      audio.play().catch(() => {});
      setIsPlaying(true);
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const seekToMs = (ms: number) => {
    const clamped = Math.max(0, Math.min(durationMs, ms));
    setCurrentMs(clamped);
    if (audioRef.current) {
      audioRef.current.currentTime = clamped / 1000;
    }
  };

  // Live Tap-to-Mark with latency compensation & optional silence-valley snapping
  const handleLiveTapMark = useCallback(() => {
    const rawPlayhead = audioRef.current ? audioRef.current.currentTime * 1000 : currentMs;
    const compensated = Math.max(0, Math.round(rawPlayhead - settings.tapReactionLatencyMs));
    const snapped =
      snapToValleys && valleysMs.length > 0
        ? snapTimestampToValley(compensated, valleysMs, 600)
        : compensated;

    if (tapActiveStartMs === null) {
      // First tap starts the first ayah/segment at current position (or starts closing previous)
      const prevEnd = segments.length > 0 ? segments[segments.length - 1].endMs : 0;
      const start = segments.length > 0 ? prevEnd : Math.max(0, snapped);
      if (snapped > start + 150 && segments.length === 0) {
        // User tapped at end of Ayah 1 directly
        const ayahNum = nextAyahToTap;
        const v = verses.find((item) => item.id === ayahNum);
        const seg: TimingSegment = {
          id: `seg-${Date.now()}`,
          kind: 'ayah',
          ayahNumber: ayahNum,
          startMs: 0,
          endMs: snapped,
          confidence: 0.96,
          source: 'manual',
          words: v
            ? buildAssistedWordTimings(
                {
                  id: 'tmp',
                  kind: 'ayah',
                  ayahNumber: ayahNum,
                  startMs: 0,
                  endMs: snapped,
                  confidence: 0.96,
                  source: 'manual',
                },
                v.words
              )
            : undefined,
        };
        commitSegments([...segments, seg]);
        setNextAyahToTap((n) => Math.min(surahMeta.ayahCount, n + 1));
      } else {
        setTapActiveStartMs(snapped);
      }
      return;
    }

    const startMs = tapActiveStartMs;
    const endMs = Math.max(startMs + 200, snapped);
    const ayahNum = nextAyahToTap;
    const verse = verses.find((v) => v.id === ayahNum);
    const seg: TimingSegment = {
      id: `seg-${Date.now()}-${ayahNum}`,
      kind: 'ayah',
      ayahNumber: ayahNum,
      startMs,
      endMs,
      confidence: 0.96,
      source: 'manual',
    };
    if (verse) {
      seg.words = buildAssistedWordTimings(seg, verse.words, 'silence_assisted', 0.62);
    }

    commitSegments([...segments, seg]);
    setTapActiveStartMs(endMs);
    setNextAyahToTap((n) => Math.min(surahMeta.ayahCount, n + 1));
  }, [
    currentMs,
    settings.tapReactionLatencyMs,
    snapToValleys,
    valleysMs,
    tapActiveStartMs,
    segments,
    nextAyahToTap,
    verses,
    commitSegments,
    surahMeta.ayahCount,
  ]);

  // Keyboard shortcuts: Space (when not inside input) -> Tap Mark; Ctrl/Cmd+Z -> Undo
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space') {
        e.preventDefault();
        handleLiveTapMark();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleLiveTapMark, handleUndo]);

  const handleAnalyzeLocalFile = async (file?: File) => {
    if (!file) return;
    setAnalyzingLocal(true);
    setStatusNotice(null);
    try {
      const localObjUrl = URL.createObjectURL(file);
      assignAudioSrc(localObjUrl);
      const result = await analyzeAudioBlob(file, 160);
      setDurationMs(result.durationMs);
      setWaveformPeaks(result.waveformPeaks);
      setValleysMs(result.valleysMs);
      setStatusNotice({
        type: 'ok',
        text: `تم تحليل الموجة الصوتية واكتشاف ${toArabicDigits(result.valleysMs.length)} موضع سكتة بين الآيات.`,
      });
    } catch {
      setStatusNotice({ type: 'error', text: 'تعذر فك تشفير الملف الصوتي محليًا.' });
    } finally {
      setAnalyzingLocal(false);
    }
  };

  const handleRunServerAlignment = async () => {
    if (!verses.length) return;
    setAligning(true);
    setStatusNotice(null);
    const res = await requestServerForcedAlignment({
      recitationId: recitation.id,
      surahNumber: recitation.surahNumber,
      audioUrl: recitation.audioUrl,
      verses: verses.map((v) => ({ id: v.id, text: v.text, words: v.words })),
    });
    setAligning(false);

    if (res.aligned && res.timing) {
      commitSegments(res.timing.segments);
      if (res.waveformPeaks?.length) setWaveformPeaks(res.waveformPeaks);
      setStatusNotice({ type: 'ok', text: res.message });
    } else {
      setStatusNotice({ type: 'info', text: res.message });
    }
  };

  const handleNudgeSegment = (idx: number, field: 'startMs' | 'endMs', deltaMs: number) => {
    const next = segments.map((s, i) => {
      if (i !== idx) return s;
      const updated = { ...s };
      if (field === 'startMs') {
        updated.startMs = Math.max(0, Math.min(updated.endMs - 100, updated.startMs + deltaMs));
      } else {
        updated.endMs = Math.max(updated.startMs + 100, Math.min(durationMs, updated.endMs + deltaMs));
      }
      updated.source = 'manual';
      updated.confidence = 0.96;
      return updated;
    });
    commitSegments(next);
  };

  const handleGenerateWordsForSegment = (idx: number) => {
    const seg = segments[idx];
    if (!seg || seg.kind !== 'ayah' || !seg.ayahNumber) return;
    const verse = verses.find((v) => v.id === seg.ayahNumber);
    if (!verse) return;
    const words = buildAssistedWordTimings(seg, verse.words, 'silence_assisted', 0.62);
    const next = segments.map((s, i) => (i === idx ? { ...s, words } : s));
    commitSegments(next);
    setExpandedWordsIdx(idx);
  };

  const handleAddSegment = (kind: TimingSegmentKind = 'ayah') => {
    const lastEnd = segments.length > 0 ? segments[segments.length - 1].endMs : 0;
    const startMs = Math.min(durationMs - 300, lastEnd);
    const endMs = Math.min(durationMs, startMs + 3500);
    const maxAyah = segments.reduce((m, s) => (s.ayahNumber && s.ayahNumber > m ? s.ayahNumber : m), 0);
    const ayahNumber = kind === 'ayah' ? Math.min(surahMeta.ayahCount, maxAyah + 1) : undefined;
    const nextSeg: TimingSegment = {
      id: `seg-${Date.now()}`,
      kind,
      ayahNumber,
      startMs: Math.max(0, startMs),
      endMs: Math.max(startMs + 250, endMs),
      confidence: 0.92,
      source: 'manual',
    };
    commitSegments([...segments, nextSeg]);
    setSelectedSegIdx(segments.length);
  };

  const handleImportFile = async (file?: File) => {
    if (!file) return;
    const raw = await file.text();
    try {
      if (file.name.endsWith('.json')) {
        const parsed = JSON.parse(raw);
        const importedSegs: TimingSegment[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed?.segments)
            ? parsed.segments
            : [];
        if (importedSegs.length === 0) throw new Error('empty');
        commitSegments(importedSegs);
        setStatusNotice({ type: 'ok', text: `تم استيراد ${toArabicDigits(importedSegs.length)} مقطعًا من JSON.` });
      } else {
        // Parse WebVTT
        const blocks = raw.split(/\n\s*\n/);
        const imported: TimingSegment[] = [];
        let ayahCursor = 1;
        for (const block of blocks) {
          const lines = block.trim().split('\n').filter(Boolean);
          const arrowLine = lines.find((l) => l.includes('-->'));
          if (!arrowLine) continue;
          const [startRaw, endRaw] = arrowLine.split('-->');
          const startMs = parseVttTimeToMs(startRaw);
          const endMs = parseVttTimeToMs(endRaw);
          const label = lines[lines.indexOf(arrowLine) + 1] || '';
          const matchAyah = label.match(/ayah:(\d+)/i);
          const ayahNumber = matchAyah ? Number(matchAyah[1]) : ayahCursor++;
          imported.push({
            id: `vtt-${imported.length}`,
            kind: 'ayah',
            ayahNumber,
            startMs,
            endMs,
            confidence: 0.9,
            source: 'manual',
          });
        }
        if (imported.length === 0) throw new Error('empty');
        commitSegments(imported);
        setStatusNotice({ type: 'ok', text: `تم استيراد ${toArabicDigits(imported.length)} مقطعًا من VTT.` });
      }
    } catch {
      setStatusNotice({ type: 'error', text: 'صيغة الملف المستورد غير صالحة (المطلوب JSON أو VTT).' });
    }
  };

  const handleExportJson = () => {
    const payload = buildTimingPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = `timings-surah-${recitation.surahNumber}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
  };

  const handleExportVtt = () => {
    const vtt = exportSegmentsToVtt(segments);
    const blob = new Blob([vtt], { type: 'text/vtt' });
    const objUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = objUrl;
    a.download = `timings-surah-${recitation.surahNumber}.vtt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
  };

  const buildTimingPayload = (): RecitationTiming => {
    const hasWordLevel = segments.some((s) => s.words && s.words.length > 0);
    const confidenceAvg = segments.length
      ? Number((segments.reduce((a, b) => a + b.confidence, 0) / segments.length).toFixed(2))
      : 0;
    return {
      version: 2,
      recitationId: recitation.id,
      surahNumber: recitation.surahNumber,
      quranVersion: QURAN_VERSION,
      timingMode: segments.length === 0 ? 'none' : hasWordLevel ? 'word' : 'verse',
      source: 'hybrid',
      confidenceAvg,
      segments,
      updatedAt: Date.now(),
      updatedBy: currentUserId,
    };
  };

  const validation = useMemo(
    () => validateRecitationTiming(buildTimingPayload(), surahMeta.ayahCount, durationMs),
    [segments, surahMeta.ayahCount, durationMs]
  );

  const handleSave = async () => {
    if (!validation.valid) {
      setStatusNotice({
        type: 'error',
        text: validation.errors[0]?.message || 'يرجى إصلاح الأخطاء الزمنية قبل الحفظ.',
      });
      return;
    }
    setSaving(true);
    try {
      const payload = buildTimingPayload();
      await saveRecitationTimingV2(recitation.id, payload, currentUserId);
      try {
        localStorage.removeItem(`${DRAFT_PREFIX}${recitation.id}`);
      } catch {
        // ignore
      }
      onSaved(payload);
      onClose();
    } catch {
      setStatusNotice({
        type: 'error',
        text: 'تعذر حفظ التوقيتات على السحابة. بقيت المسودة محفوظة محليًا على جهازك.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const progressRatio = durationMs > 0 ? Math.min(1, Math.max(0, currentMs / durationMs)) : 0;

  return (
    <div
      className="fixed inset-0 z-[75] bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col overflow-hidden text-right"
      role="dialog"
      aria-modal="true"
      aria-label="استوديو ضبط التزامن"
    >
      {/* Hidden Audio & File Inputs */}
      <audio
        ref={audioRef}
        src={audioSrc || undefined}
        onLoadedMetadata={(e) => {
          const dur = e.currentTarget.duration;
          if (Number.isFinite(dur) && dur > 0) setDurationMs(Math.round(dur * 1000));
        }}
        onEnded={() => setIsPlaying(false)}
      />
      <input
        ref={localFileRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => handleAnalyzeLocalFile(e.target.files?.[0])}
      />
      <input
        ref={importFileRef}
        type="file"
        accept=".json,.vtt"
        className="hidden"
        onChange={(e) => handleImportFile(e.target.files?.[0])}
      />

      {/* Top Studio Header */}
      <header className="px-4 sm:px-6 py-3 bg-[var(--bg-glass)] border-b border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
            <span>إغلاق الاستوديو</span>
          </button>

          <div className="flex items-center gap-2">
            <SoundWaveArchIcon className="w-5 h-5 text-[var(--accent-gold)]" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold font-naskh text-[var(--accent-primary)]">
                استوديو التزامن — سورة {surahMeta.name}
              </h2>
              <p className="text-[10.5px] text-[var(--ink-muted)]">
                تغطية {toArabicDigits(Math.round(validation.coverageRatio * 100))}٪ · ثقة{' '}
                {toArabicDigits(Math.round(buildTimingPayload().confidenceAvg * 100))}٪
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            title="تراجع"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="إعادة"
            className="min-w-[38px] min-h-[38px] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || !validation.valid}
            className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] disabled:opacity-45 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            {saving ? 'جاري الحفظ...' : 'حفظ التزامن (v2)'}
          </button>
        </div>
      </header>

      {/* Main Studio Body */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 max-w-6xl mx-auto w-full">
        {statusNotice && (
          <div
            className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2 ${
              statusNotice.type === 'error'
                ? 'bg-rose-500/12 border-rose-500/35 text-rose-600 dark:text-rose-300'
                : statusNotice.type === 'ok'
                  ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--ink-primary)]'
            }`}
          >
            <span>{statusNotice.text}</span>
            <button type="button" onClick={() => setStatusNotice(null)} className="cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Waveform + Live Playhead Panel */}
        <section className="p-4 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-3 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="min-h-[42px] px-4 rounded-2xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                <span>{isPlaying ? 'إيقاف' : 'تشغيل'}</span>
              </button>
              <span className="text-xs font-extrabold font-naskh tabular-nums" dir="ltr">
                {formatPreciseClockMs(currentMs, settings.digitsMode)} / {formatPreciseClockMs(durationMs, settings.digitsMode)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => localFileRef.current?.click()}
                disabled={analyzingLocal}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <FileAudio className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>{analyzingLocal ? 'جاري التحليل...' : 'تحليل موجة وسكتات محليًا'}</span>
              </button>

              <button
                type="button"
                onClick={handleRunServerAlignment}
                disabled={aligning}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                <span>{aligning ? 'جاري المحاذاة...' : 'محاذاة الخادم'}</span>
              </button>

              <div className="flex items-center gap-1 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl p-0.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => (z === 4 ? 2 : 1))}
                  className="w-8 h-8 flex items-center justify-center cursor-pointer"
                  title="تصغير الموجة"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] font-bold px-1">{zoomLevel}x</span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => (z === 1 ? 2 : 4))}
                  className="w-8 h-8 flex items-center justify-center cursor-pointer"
                  title="تكبير الموجة"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Scrollable Zoomed Waveform Canvas */}
          <div className="overflow-x-auto rounded-2xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] p-2">
            <div
              style={{ width: `${zoomLevel * 100}%` }}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.min(1, Math.max(0, (rect.right - e.clientX) / Math.max(1, rect.width)));
                seekToMs(ratio * durationMs);
              }}
              className="relative h-24 flex items-center gap-[2px] cursor-pointer select-none"
            >
              {(waveformPeaks.length > 0 ? waveformPeaks : Array.from({ length: 120 }, () => 0.28)).map(
                (p, i, arr) => {
                  const ratio = i / arr.length;
                  const passed = ratio <= progressRatio;
                  return (
                    <span
                      key={i}
                      style={{ height: `${Math.max(14, Math.round(p * 88))}%` }}
                      className={`flex-1 rounded-full ${
                        passed ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-gold)]/40'
                      }`}
                    />
                  );
                }
              )}

              {/* Silence Valleys Indicators */}
              {valleysMs.map((vMs, idx) => (
                <span
                  key={idx}
                  style={{ right: `${(vMs / Math.max(1, durationMs)) * 100}%` }}
                  title="موضع سكتة صوتية"
                  className="pointer-events-none absolute top-0 bottom-0 w-px bg-emerald-500/70"
                />
              ))}

              {/* Active Playhead Line */}
              <span
                style={{ right: `${progressRatio * 100}%` }}
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-[var(--accent-primary)] shadow"
              />
            </div>
          </div>

          {/* Live Tap-to-Mark Studio Bar */}
          <div className="p-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLiveTapMark}
                className="min-h-[46px] px-5 py-2 rounded-2xl bg-[var(--accent-gold)] hover:opacity-90 text-white text-xs sm:text-sm font-extrabold shadow-sm flex items-center gap-2 cursor-pointer active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {tapActiveStartMs === null
                    ? `بدء / وسم الآية ${toArabicDigits(nextAyahToTap)} (مسافة)`
                    : `إغلاق الآية ${toArabicDigits(nextAyahToTap)} وبدء التالية`}
                </span>
              </button>

              <label className="inline-flex items-center gap-1.5 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={snapToValleys}
                  onChange={(e) => setSnapToValleys(e.target.checked)}
                  className="accent-[var(--accent-primary)]"
                />
                <span>التقاط السكتات تلقائيًا</span>
              </label>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => importFileRef.current?.click()}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>استيراد JSON/VTT</span>
              </button>
              <button
                type="button"
                onClick={handleExportJson}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportVtt}
                className="min-h-[38px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>VTT</span>
              </button>
            </div>
          </div>
        </section>

        {/* Validation Gate Banner */}
        <section className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5">
              {validation.valid ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-500" />
              )}
              <span>
                {validation.valid
                  ? 'صحة التسلسل الزمني مُحققة وجاهزة للنشر'
                  : `توجد ${toArabicDigits(validation.errors.length)} أخطاء يجب إصلاحها`}
              </span>
            </span>

            <button
              type="button"
              onClick={() => handleAddSegment('ayah')}
              className="min-h-[36px] px-3 rounded-xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مقطع آية</span>
            </button>
          </div>

          {validation.errors.slice(0, 3).map((err, i) => (
            <p key={i} className="text-[11px] font-bold text-rose-500">
              • {err.message}
            </p>
          ))}
          {validation.warnings.slice(0, 2).map((w, i) => (
            <p key={i} className="text-[11px] text-amber-600 dark:text-amber-300">
              • {w.message}
            </p>
          ))}
        </section>

        {/* Segments List & Word Sub-Editor */}
        <section className="space-y-2.5">
          {segments.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center space-y-2">
              <Sliders className="w-8 h-8 text-[var(--accent-gold)] mx-auto opacity-75" />
              <p className="text-sm font-bold">لا توجد مقاطع زمنية بعد</p>
              <p className="text-xs text-[var(--ink-muted)]">
                شغّل التلاوة واضغط «مسافة» مع بداية ونهاية كل آية، أو استورد ملف JSON / VTT.
              </p>
            </div>
          ) : (
            segments.map((seg, idx) => {
              const isSelected = selectedSegIdx === idx;
              const isExpanded = expandedWordsIdx === idx;
              const verse = seg.ayahNumber ? verses.find((v) => v.id === seg.ayahNumber) : undefined;

              return (
                <div
                  key={seg.id}
                  onClick={() => setSelectedSegIdx(idx)}
                  className={`p-3.5 rounded-2xl border space-y-2.5 transition ${
                    isSelected
                      ? 'bg-[var(--hero-badge-bg)] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          seekToMs(seg.startMs);
                          if (audioRef.current?.paused) {
                            audioRef.current.play().catch(() => {});
                            setIsPlaying(true);
                          }
                        }}
                        className="w-8 h-8 rounded-xl bg-[var(--accent-primary)] text-white flex items-center justify-center cursor-pointer"
                        title="تشغيل هذا المقطع"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>

                      <span className="text-xs sm:text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
                        {seg.kind === 'ayah' && seg.ayahNumber
                          ? `الآية ${toArabicDigits(seg.ayahNumber)}`
                          : seg.kind === 'basmalah'
                            ? 'البسملة'
                            : seg.kind === 'istiazah'
                              ? 'الاستعاذة'
                              : 'وقفة'}
                      </span>

                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                        ثقة {toArabicDigits(Math.round(seg.confidence * 100))}٪
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {seg.kind === 'ayah' && (
                        <button
                          type="button"
                          onClick={() =>
                            isExpanded ? setExpandedWordsIdx(null) : handleGenerateWordsForSegment(idx)
                          }
                          className="min-h-[34px] px-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] font-bold text-[var(--accent-primary)] cursor-pointer"
                        >
                          {seg.words?.length
                            ? isExpanded
                              ? 'إخفاء الكلمات'
                              : `الكلمات (${toArabicDigits(seg.words.length)})`
                            : 'توليد توقيت الكلمات'}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => commitSegments(segments.filter((_, i) => i !== idx))}
                        className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-500 flex items-center justify-center cursor-pointer"
                        aria-label="حذف المقطع"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {verse && (
                    <p className="text-xs font-quran text-[var(--ink-muted)] truncate">
                      {verse.text}
                    </p>
                  )}

                  {/* Precision Start/End Nudging */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]" dir="ltr">
                    <div className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-1">
                      <span className="font-bold">Start: {formatPreciseClockMs(seg.startMs, 'latin')}</span>
                      <div className="flex items-center gap-1">
                        {[-100, -10, 10, 100].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => handleNudgeSegment(idx, 'startMs', d)}
                            className="px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-bold cursor-pointer hover:border-[var(--accent-primary)]"
                          >
                            {d > 0 ? `+${d}` : d}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-1">
                      <span className="font-bold">End: {formatPreciseClockMs(seg.endMs, 'latin')}</span>
                      <div className="flex items-center gap-1">
                        {[-100, -10, 10, 100].map((d) => (
                          <button
                            key={d}
                            type="button"
                            onClick={() => handleNudgeSegment(idx, 'endMs', d)}
                            className="px-1.5 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-bold cursor-pointer hover:border-[var(--accent-primary)]"
                          >
                            {d > 0 ? `+${d}` : d}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Word-Level Sub-Editor */}
                  {isExpanded && seg.words && verse && (
                    <div className="p-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex flex-wrap gap-1.5">
                      {seg.words.map((w, wIdx) => (
                        <div
                          key={w.wordIndex}
                          className="px-2.5 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs flex items-center gap-1.5"
                        >
                          <span className="font-quran">{verse.words[wIdx] || ''}</span>
                          <span className="text-[10px] text-[var(--ink-muted)]" dir="ltr">
                            {formatPreciseClockMs(w.startMs, 'latin')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </section>
      </div>
    </div>
  );
};
