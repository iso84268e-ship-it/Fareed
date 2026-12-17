import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  Upload,
  CheckCircle2,
  AlertCircle,
  Sliders,
  Loader2,
  Bell,
  FileAudio,
  X,
} from 'lucide-react';
import type { Recitation, RecitationTiming, ReciterProfile, SettingsState, UserRole } from '../types';
import { QURAN_VERSION, SURAHS_META, getSurahMeta } from '../data/quranData';
import {
  addDoc,
  appendAuditLog,
  collection,
  db,
  doc,
  setDoc,
  uploadAudioToStorage,
} from '../services/firebase';
import { analyzeAudioBlob, computeBlobSha256 } from '../utils/quranSync';
import { toArabicDigits, formatArabicClock } from '../utils/arabicNumbers';
import { LuxurySelector } from './LuxurySelector';
import { ReciterPortrait } from './ReciterPortrait';
import {
  AnalyticsCrescentIcon,
  AudioUploadArchIcon,
  BellLanternIcon,
  IlluminatedMushafIcon,
  IslamicCornerFlourish,
  MihrabArchIcon,
  OrnateNumeral,
  ReciterPortraitSealIcon,
  SoundWaveArchIcon,
} from './IslamicIcons';
import { SyncTimingModal } from './SyncTimingModal';

interface MihrabScreenProps {
  recitations: Recitation[];
  reciterProfile: ReciterProfile;
  userRole: UserRole;
  currentUserId: string;
  settings: SettingsState;
  onRefreshRecitations: () => void;
  onUpdateProfile: (profile: ReciterProfile) => void;
  onBack?: () => void;
}

export const MihrabScreen: React.FC<MihrabScreenProps> = ({
  recitations,
  reciterProfile,
  userRole,
  currentUserId,
  settings,
  onRefreshRecitations,
  onUpdateProfile,
  onBack,
}) => {
  const isAuthorized = userRole === 'owner' || userRole === 'reader';

  const [section, setSection] = useState<'main' | 'upload' | 'sync' | 'profile' | 'notify' | 'stats'>('main');

  // Upload Form
  const [selectedSurah, setSelectedSurah] = useState<number>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [directAudioUrl, setDirectAudioUrl] = useState('');
  const [durationSec, setDurationSec] = useState<number>(0);
  const [waveformPeaks, setWaveformPeaks] = useState<number[]>([]);
  const [sha256, setSha256] = useState<string>('');
  const [analyzingFile, setAnalyzingFile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState<number | null>(null);
  const [uploadNotice, setUploadNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Sync Studio Modal Target
  const [syncTargetRec, setSyncTargetRec] = useState<Recitation | null>(null);

  // Reciter Profile Form
  const [profileName, setProfileName] = useState(reciterProfile.name);
  const [profileBio, setProfileBio] = useState(reciterProfile.bio);
  const [focalX, setFocalX] = useState(reciterProfile.portraitFocalPoint?.x ?? 50);
  const [focalY, setFocalY] = useState(reciterProfile.portraitFocalPoint?.y ?? 20);
  const [youtube, setYoutube] = useState(reciterProfile.socialLinks.youtube || '');
  const [telegram, setTelegram] = useState(reciterProfile.socialLinks.telegram || '');
  const [whatsapp, setWhatsapp] = useState(reciterProfile.socialLinks.whatsapp || '');
  const [instagram, setInstagram] = useState(reciterProfile.socialLinks.instagram || '');
  const [facebook, setFacebook] = useState(reciterProfile.socialLinks.facebook || '');
  const [xLink, setXLink] = useState(reciterProfile.socialLinks.x || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    setProfileName(reciterProfile.name);
    setProfileBio(reciterProfile.bio);
    setFocalX(reciterProfile.portraitFocalPoint?.x ?? 50);
    setFocalY(reciterProfile.portraitFocalPoint?.y ?? 20);
    setYoutube(reciterProfile.socialLinks.youtube || '');
    setTelegram(reciterProfile.socialLinks.telegram || '');
    setWhatsapp(reciterProfile.socialLinks.whatsapp || '');
    setInstagram(reciterProfile.socialLinks.instagram || '');
    setFacebook(reciterProfile.socialLinks.facebook || '');
    setXLink(reciterProfile.socialLinks.x || '');
  }, [reciterProfile]);

  // Notification Broadcast
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [sendingNotif, setSendingNotif] = useState(false);
  const [notifNotice, setNotifNotice] = useState<string | null>(null);

  const totalListens = useMemo(
    () => recitations.reduce((sum, r) => sum + (r.listenCount || 0), 0),
    [recitations]
  );

  const syncedCount = useMemo(
    () =>
      recitations.filter(
        (r) => r.timing && r.timing.segments.length > 0 && r.timing.timingMode !== 'none'
      ).length,
    [recitations]
  );

  if (!isAuthorized) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h2 className="text-lg font-extrabold font-naskh text-[var(--ink-primary)]">
          لوحة «المحراب» مخصصة للقارئ والمالك
        </h2>
        <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
          يتطلب الدخول إلى استوديو رفع التلاوات وضبط التزامن صلاحية قارئ معتمد أو مالك من إعدادات الخادم.
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[42px] px-5 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-xs font-bold text-[var(--accent-primary)] cursor-pointer"
          >
            رجوع
          </button>
        )}
      </div>
    );
  }

  const handlePickFile = async (file?: File) => {
    if (!file) return;
    setSelectedFile(file);
    setUploadNotice(null);
    setAnalyzingFile(true);
    try {
      const [analysis, hash] = await Promise.all([
        analyzeAudioBlob(file, 120),
        computeBlobSha256(file),
      ]);
      setDurationSec(Math.max(1, Math.round(analysis.durationMs / 1000)));
      setWaveformPeaks(analysis.waveformPeaks);
      setSha256(hash);
    } catch {
      // Fallback metadata probe via Audio element
      const url = URL.createObjectURL(file);
      const audio = new Audio(url);
      audio.onloadedmetadata = () => {
        if (Number.isFinite(audio.duration)) setDurationSec(Math.round(audio.duration));
        URL.revokeObjectURL(url);
      };
    } finally {
      setAnalyzingFile(false);
    }
  };

  const probeRemoteDurationSec = (url: string): Promise<number | null> =>
    new Promise((resolve) => {
      const audio = new Audio();
      const timeout = window.setTimeout(() => {
        audio.src = '';
        resolve(null);
      }, 3500);
      audio.preload = 'metadata';
      audio.onloadedmetadata = () => {
        window.clearTimeout(timeout);
        const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? Math.round(audio.duration) : null;
        audio.src = '';
        resolve(dur);
      };
      audio.onerror = () => {
        window.clearTimeout(timeout);
        resolve(null);
      };
      audio.src = url;
    });

  const handleClearSelectedFile = () => {
    setSelectedFile(null);
    setDurationSec(0);
    setWaveformPeaks([]);
    setSha256('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmitRecitation = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedDirectUrl = directAudioUrl.trim();
    if (!selectedFile && !trimmedDirectUrl) {
      setUploadNotice({
        type: 'error',
        text: 'يرجى اختيار ملف صوتي من الجهاز أو إدخال رابط MP3/M4A مباشر.',
      });
      return;
    }

    if (!selectedFile && !/^https?:\/\/.+/i.test(trimmedDirectUrl)) {
      setUploadNotice({
        type: 'error',
        text: 'يرجى إدخال رابط صوتي صحيح يبدأ بـ https:// أو http://.',
      });
      return;
    }

    setUploading(true);
    setUploadNotice(null);
    setUploadPct(null);

    try {
      const surahMeta = getSurahMeta(selectedSurah);
      let finalUrl = trimmedDirectUrl;
      let storagePath: string | undefined;
      let measuredDuration = durationSec;

      if (selectedFile) {
        const cleanName = selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        storagePath = `recitations/${selectedSurah}_${Date.now()}_${cleanName}`;
        finalUrl = await uploadAudioToStorage(selectedFile, storagePath, setUploadPct);
      } else if (!measuredDuration) {
        const probed = await probeRemoteDurationSec(finalUrl);
        if (probed) measuredDuration = probed;
      }

      const resolvedDuration = Math.max(1, measuredDuration || 60);
      const extMatch = (selectedFile?.name || finalUrl).match(/\.(mp3|m4a|ogg|opus|wav)/i);
      const format = (extMatch?.[1]?.toLowerCase() as Recitation['format']) || 'mp3';

      const payload = {
        surahNumber: selectedSurah,
        surahName: `سورة ${surahMeta.name}`,
        rewaya: 'حفص عن عاصم',
        audioUrl: finalUrl,
        storagePath: storagePath || '',
        format,
        sha256: sha256 || '',
        duration: resolvedDuration,
        durationMs: resolvedDuration * 1000,
        waveformPeaks,
        status: 'published',
        quranVersion: QURAN_VERSION,
        listenCount: 0,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      const docRef = await addDoc(collection(db, 'recitations'), payload);
      await appendAuditLog({
        actorUid: currentUserId,
        action: 'UPLOAD_RECITATION',
        target: `recitations/${docRef.id}`,
        summary: `رفع تلاوة ${payload.surahName} (${resolvedDuration} ث)`,
      });

      setSelectedFile(null);
      setDirectAudioUrl('');
      setWaveformPeaks([]);
      setSha256('');
      setDurationSec(0);
      setUploadNotice({
        type: 'ok',
        text: 'تم رفع التلاوة وحفظها في السحابة بنجاح. يمكنك الآن ضبط تزامن الآيات من تبويب التزامن.',
      });
      onRefreshRecitations();
    } catch (err) {
      setUploadNotice({
        type: 'error',
        text:
          err instanceof Error
            ? `تعذر الرفع إلى السحابة (${err.message}). تأكد من اتصال الإنترنت وصلاحية الحساب.`
            : 'تعذر رفع الملف الصوتي إلى التخزين السحابي.',
      });
    } finally {
      setUploading(false);
      setUploadPct(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg(null);
    const updated: ReciterProfile = {
      name: profileName.trim() || reciterProfile.name,
      bio: profileBio.trim() || reciterProfile.bio,
      avatarUrl: reciterProfile.avatarUrl,
      portraitFocalPoint: { x: focalX, y: focalY },
      socialLinks: {
        ...(youtube.trim() && { youtube: youtube.trim() }),
        ...(telegram.trim() && { telegram: telegram.trim() }),
        ...(whatsapp.trim() && { whatsapp: whatsapp.trim() }),
        ...(instagram.trim() && { instagram: instagram.trim() }),
        ...(facebook.trim() && { facebook: facebook.trim() }),
        ...(xLink.trim() && { x: xLink.trim() }),
      },
    };
    try {
      await setDoc(doc(db, 'settings', 'reciterProfile'), updated, { merge: true });
      await appendAuditLog({
        actorUid: currentUserId,
        action: 'UPDATE_RECITER_PROFILE',
        target: 'settings/reciterProfile',
        summary: `تحديث نبذة القارئ (${updated.name})`,
      });
      onUpdateProfile(updated);
      setProfileSavedMsg('تم حفظ السيرة والروابط الموثقة بنجاح.');
    } catch {
      setProfileSavedMsg('تعذر حفظ النبذة في السحابة.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;
    setSendingNotif(true);
    setNotifNotice(null);
    try {
      await addDoc(collection(db, 'notifications'), {
        title: notifTitle.trim(),
        message: notifMessage.trim(),
        senderId: currentUserId,
        createdAt: Date.now(),
      });
      setNotifTitle('');
      setNotifMessage('');
      setNotifNotice('تم إرسال الإشعار للمتابعين بنجاح.');
    } catch {
      setNotifNotice('تعذر إرسال الإشعار، تحقق من الصلاحيات.');
    } finally {
      setSendingNotif(false);
    }
  };

  const surahOptions = SURAHS_META.map((s) => ({
    value: String(s.number),
    label: `${toArabicDigits(s.number, settings.digitsMode)}. سورة ${s.name}`,
    subtitle: `${s.revelationType} · ${toArabicDigits(s.ayahCount, settings.digitsMode)} آية`,
  }));

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-10 space-y-5 text-right">
      {/* Header */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3">
          {section !== 'main' ? (
            <button
              type="button"
              onClick={() => setSection('main')}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
              <span>رجوع للمحراب</span>
            </button>
          ) : onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
              <span>رجوع</span>
            </button>
          ) : null}

          <div>
            <h2 className="text-lg sm:text-xl font-extrabold font-naskh text-[var(--accent-primary)]">
              محراب القارئ فريد حسين
            </h2>
            <p className="text-xs text-[var(--ink-muted)]">
              رفع التلاوات السحابي · استوديو التزامن · تحديث السيرة
            </p>
          </div>
        </div>

        <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          <MihrabArchIcon className="w-6 h-6" />
        </div>
      </div>

      {section === 'main' && (
        <>
          {/* Real Firestore Metrics (Zero Hardcoded Numbers) */}
          <div className="grid grid-cols-3 gap-3">
            <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-center space-y-1">
              <IlluminatedMushafIcon className="w-5 h-5 text-[var(--accent-primary)] mx-auto" />
              <OrnateNumeral
                value={`${toArabicDigits(recitations.length, settings.digitsMode)} / ١١٤`}
                className="text-lg sm:text-2xl font-black text-[var(--accent-primary)]"
              />
              <div className="text-[11px] font-bold text-[var(--ink-muted)]">سور مرفوعة</div>
            </div>

            <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-center space-y-1">
              <SoundWaveArchIcon className="w-5 h-5 text-[var(--accent-gold)] mx-auto" />
              <OrnateNumeral
                value={toArabicDigits(syncedCount, settings.digitsMode)}
                accent="gold"
                className="text-lg sm:text-2xl font-black text-[var(--accent-gold)]"
              />
              <div className="text-[11px] font-bold text-[var(--ink-muted)]">سور متزامنة</div>
            </div>

            <div className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-center space-y-1">
              <AnalyticsCrescentIcon className="w-5 h-5 text-[var(--accent-primary)] mx-auto" />
              <OrnateNumeral
                value={toArabicDigits(totalListens, settings.digitsMode)}
                className="text-lg sm:text-2xl font-black text-[var(--accent-primary)]"
              />
              <div className="text-[11px] font-bold text-[var(--ink-muted)]">إجمالي الاستماع</div>
            </div>
          </div>

          {/* Section Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSection('upload')}
              className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center gap-3 text-right transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <AudioUploadArchIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--ink-primary)]">رفع تلاوة جديدة</div>
                <div className="text-xs text-[var(--ink-muted)]">رفع صوتي سحابي مع تحليل الموجة</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection('sync')}
              className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center gap-3 text-right transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--ink-primary)]">إدارة التزامن</div>
                <div className="text-xs text-[var(--ink-muted)]">فتح الاستوديو للآيات والكلمات</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection('profile')}
              className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center gap-3 text-right transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <ReciterPortraitSealIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--ink-primary)]">النبذة والروابط</div>
                <div className="text-xs text-[var(--ink-muted)]">تعديل السيرة وبؤرة الصورة</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setSection('notify')}
              className="p-4 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center gap-3 text-right transition cursor-pointer"
            >
              <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                <BellLanternIcon className="w-6 h-6" />
              </div>
              <div>
                <div className="text-sm font-extrabold text-[var(--ink-primary)]">تنبيه المتابعين</div>
                <div className="text-xs text-[var(--ink-muted)]">بث إشعار بالتلاوات المرفوعة</div>
              </div>
            </button>
          </div>
        </>
      )}

      {section === 'upload' && (
        <form
          onSubmit={handleSubmitRecitation}
          className="relative p-5 sm:p-6 rounded-[30px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4 shadow-xs"
        >
          <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 left-3 w-4 h-4 text-[var(--accent-gold)]/55" />

          <h3 className="text-base font-extrabold font-naskh text-[var(--accent-primary)]">
            رفع تلاوة جديدة إلى التخزين السحابي
          </h3>

          {uploadNotice && (
            <div
              className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                uploadNotice.type === 'error'
                  ? 'bg-rose-500/12 border-rose-500/35 text-rose-600 dark:text-rose-300'
                  : 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {uploadNotice.type === 'error' ? (
                <AlertCircle className="w-4 h-4 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              )}
              <span>{uploadNotice.text}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[var(--ink-muted)] mb-1.5">السورة</label>
            <LuxurySelector
              value={String(selectedSurah)}
              options={surahOptions}
              onChange={(v) => setSelectedSurah(Number(v))}
              title="اختر السورة"
              searchable={true}
              variant="gold-pill"
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*,.mp3,.m4a,.ogg,.opus,.wav"
            className="hidden"
            onChange={(e) => handlePickFile(e.target.files?.[0])}
          />

          {!selectedFile ? (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full min-h-[110px] p-4 rounded-2xl border-2 border-dashed border-[var(--border-hairline)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)] flex flex-col items-center justify-center gap-2 text-center cursor-pointer"
            >
              <Upload className="w-6 h-6 text-[var(--accent-primary)]" />
              <span className="text-xs font-extrabold text-[var(--accent-primary)]">
                اضغط لاختيار ملف صوتي (MP3, M4A, OGG, WAV)
              </span>
            </button>
          ) : (
            <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileAudio className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">{selectedFile.name}</div>
                  <div className="text-[11px] text-[var(--ink-muted)]">
                    {analyzingFile
                      ? 'جاري تحليل الموجة والمدة...'
                      : `المدة: ${formatArabicClock(durationSec, settings.digitsMode)}`}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearSelectedFile}
                aria-label="إزالة الملف المختار"
                className="w-8 h-8 rounded-xl border border-[var(--border-subtle)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-[var(--ink-muted)] mb-1.5">
              أو أدخل رابطًا مباشرًا للملف الصوتي (HTTPS)
            </label>
            <input
              type="url"
              value={directAudioUrl}
              onChange={(e) => setDirectAudioUrl(e.target.value)}
              placeholder="https://example.com/surah-001.mp3"
              dir="ltr"
              className="w-full min-h-[44px] px-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs focus:outline-none focus:border-[var(--accent-primary)]"
            />
          </div>

          <button
            type="submit"
            disabled={uploading || analyzingFile}
            className="w-full min-h-[48px] rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] disabled:opacity-50 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {uploadPct !== null ? `جاري الرفع (${uploadPct}%)...` : 'جاري حفظ البيانات...'}
                </span>
              </>
            ) : (
              <span>رفع وحفظ التلاوة</span>
            )}
          </button>
        </form>
      )}

      {section === 'sync' && (
        <div className="space-y-3">
          {recitations.length === 0 ? (
            <div className="p-8 rounded-3xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-xs text-[var(--ink-muted)]">
              لم تُرفع تلاوات بعد. ارفع أول تلاوة من قسم «رفع تلاوة جديدة» ثم اضبط تزامنها هنا.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recitations.map((rec) => {
                const synced = Boolean(
                  rec.timing && rec.timing.segments.length > 0 && rec.timing.timingMode !== 'none'
                );
                return (
                  <div
                    key={rec.id}
                    className="p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-extrabold font-naskh text-[var(--ink-primary)] truncate">
                        {rec.surahName}
                      </div>
                      <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">
                        {synced
                          ? `متزامنة (${rec.timing?.timingMode === 'word' ? 'كلمة + آية' : 'آية'})`
                          : 'بانتظار ضبط التزامن'}
                        {' · '}
                        {toArabicDigits(rec.listenCount || 0, settings.digitsMode)} استماع
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSyncTargetRec(rec)}
                      className="min-h-[40px] px-3.5 rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>فتح الاستوديو</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {section === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="p-5 sm:p-6 rounded-[30px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4"
        >
          <h3 className="text-base font-extrabold font-naskh text-[var(--accent-primary)]">
            سيرة القارئ وبؤرة الصورة والروابط الموثقة
          </h3>

          {profileSavedMsg && (
            <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {profileSavedMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="h-44 rounded-3xl overflow-hidden border border-[var(--border-hairline)]">
              <ReciterPortrait
                src={reciterProfile.avatarUrl}
                alt={profileName}
                size="md"
                fadeToSurface={true}
                focalPoint={{ x: focalX, y: focalY }}
                className="w-full h-full"
              />
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>البؤرة الأفقية (X)</span>
                  <span>{focalX}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focalX}
                  onChange={(e) => setFocalX(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-bold mb-1">
                  <span>البؤرة العمودية (Y)</span>
                  <span>{focalY}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={focalY}
                  onChange={(e) => setFocalY(Number(e.target.value))}
                  className="w-full accent-[var(--accent-primary)]"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">اسم القارئ</label>
            <input
              type="text"
              value={profileName}
              onChange={(e) => setProfileName(e.target.value)}
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">النبذة التعريفية</label>
            <textarea
              rows={3}
              value={profileBio}
              onChange={(e) => setProfileBio(e.target.value)}
              className="w-full p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" dir="ltr">
            <input
              type="url"
              value={youtube}
              onChange={(e) => setYoutube(e.target.value)}
              placeholder="YouTube URL"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="url"
              value={telegram}
              onChange={(e) => setTelegram(e.target.value)}
              placeholder="Telegram URL"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="url"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              placeholder="WhatsApp URL"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="url"
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              placeholder="Instagram URL"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="url"
              value={facebook}
              onChange={(e) => setFacebook(e.target.value)}
              placeholder="Facebook URL"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
            <input
              type="url"
              value={xLink}
              onChange={(e) => setXLink(e.target.value)}
              placeholder="X / Twitter URL"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[44px] px-6 rounded-2xl bg-[var(--accent-primary)] text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            {savingProfile ? 'جاري الحفظ...' : 'حفظ ملف القارئ'}
          </button>
        </form>
      )}

      {section === 'notify' && (
        <form
          onSubmit={handleSendNotification}
          className="p-5 sm:p-6 rounded-[30px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4"
        >
          <div className="flex items-center gap-2 text-base font-extrabold font-naskh text-[var(--accent-primary)]">
            <Bell className="w-5 h-5 text-[var(--accent-gold)]" />
            <h3>بث إشعار للمتابعين</h3>
          </div>

          {notifNotice && (
            <div className="p-3 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              {notifNotice}
            </div>
          )}

          <input
            type="text"
            value={notifTitle}
            onChange={(e) => setNotifTitle(e.target.value)}
            placeholder="عنوان الإشعار (مثال: إضافة تلاوة سورة مريم)"
            className="w-full min-h-[44px] px-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
            required
          />
          <textarea
            rows={3}
            value={notifMessage}
            onChange={(e) => setNotifMessage(e.target.value)}
            placeholder="نص الرسالة المختصرة..."
            className="w-full p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs sm:text-sm"
            required
          />
          <button
            type="submit"
            disabled={sendingNotif}
            className="min-h-[44px] px-6 rounded-2xl bg-[var(--accent-primary)] text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            {sendingNotif ? 'جاري الإرسال...' : 'إرسال الإشعار'}
          </button>
        </form>
      )}

      {syncTargetRec && (
        <SyncTimingModal
          isOpen={true}
          recitation={syncTargetRec}
          settings={settings}
          currentUserId={currentUserId}
          onClose={() => setSyncTargetRec(null)}
          onSaved={(_updated: RecitationTiming) => {
            onRefreshRecitations();
          }}
        />
      )}
    </div>
  );
};
