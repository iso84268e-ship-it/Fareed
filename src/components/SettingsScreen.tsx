import React, { useEffect, useState } from 'react';
import {
  Palette,
  Type,
  Sliders,
  Bell,
  HardDrive,
  Trash2,
  Shield,
  Volume2,
  VolumeX,
  Vibrate,
  Wifi,
  User as UserIcon,
  LogOut,
  Check,
  ExternalLink,
  Mail,
} from 'lucide-react';
import type { AppMakerConfig, SettingsState, ThemeId, UserProfile } from '../types';
import { BASMALAH_TEXT } from '../data/quranData';
import { toArabicDigits } from '../utils/arabicNumbers';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  clearAllCachedAudio,
  getCachedStorageBytes,
} from '../services/audioCache';
import { getResolvedPrayerTimesFromPrefs } from '../services/prayerTimes';
import {
  refreshCurrentUserProfile,
  resendCurrentUserVerification,
} from '../services/firebase';
import { requestAndSchedulePrayerNotifications } from '../platform';
import {
  AstrolabeSettingsIcon,
  IslamicStarEmblem,
  MakerPlatformIcon,
} from './IslamicIcons';

interface SettingsScreenProps {
  settings: SettingsState;
  onUpdateSettings: (partial: Partial<SettingsState>) => void;
  user: UserProfile | null;
  onUserUpdated?: (profile: UserProfile | null) => void;
  makerConfig: AppMakerConfig;
  onOpenAuth: () => void;
  onOpenLogoutFlow: () => void;
  onOpenLegal: (tab: 'privacy' | 'terms') => void;
}

const THEMES: Array<{
  id: ThemeId;
  title: string;
  desc: string;
  swatch: [string, string, string];
}> = [
  {
    id: 'dawn_manuscript',
    title: 'المخطوطة النهارية',
    desc: 'ورق العاج الدافئ والحبر الطوبي المذهّب',
    swatch: ['#F7F3EA', '#8D3C23', '#B8861B'],
  },
  {
    id: 'mihrab_night',
    title: 'محراب الليل',
    desc: 'عتمة مريحة لتهجّد الليل والقراءة الهادئة',
    swatch: ['#120E0B', '#D97A54', '#E5BE62'],
  },
  {
    id: 'emerald_garden',
    title: 'روضة الزمرّد',
    desc: 'أخضر هادئ مقتبس من قباب الأندلس',
    swatch: ['#F3F6F1', '#17594A', '#A97D1E'],
  },
  {
    id: 'living_horizon',
    title: 'الأفق الحيّ',
    desc: 'يتبدّل تلقائيًا مع مواقيت الفجر والضحى والعصر والغروب',
    swatch: ['#161E2E', '#9C4321', '#E6C16C'],
  },
];

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  onUpdateSettings,
  user,
  onUserUpdated,
  makerConfig,
  onOpenAuth,
  onOpenLogoutFlow,
  onOpenLegal,
}) => {
  const [cachedBytes, setCachedBytes] = useState(0);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);
  const [notifStatusMsg, setNotifStatusMsg] = useState<string | null>(null);
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifyingBusy, setVerifyingBusy] = useState(false);

  useEffect(() => {
    const refreshBytes = () => {
      getCachedStorageBytes().then(setCachedBytes).catch(() => {});
    };
    refreshBytes();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshBytes);
    return () => window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshBytes);
  }, []);

  const handleResendVerification = async () => {
    setVerifyingBusy(true);
    setVerifyMsg(null);
    try {
      await resendCurrentUserVerification();
      setVerifyMsg('تم إرسال رابط التفعيل إلى بريدك الإلكتروني؛ افتحه ثم اضغط «تحققتُ بالفعل».');
    } catch {
      setVerifyMsg('تعذر إرسال رابط التفعيل الآن، يرجى المحاولة بعد قليل.');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const handleCheckVerified = async () => {
    setVerifyingBusy(true);
    setVerifyMsg(null);
    try {
      const updated = await refreshCurrentUserProfile();
      if (updated) {
        onUserUpdated?.(updated);
        setVerifyMsg(
          updated.emailVerified
            ? 'تم توثيق بريدك الإلكتروني بنجاح.'
            : 'لم يُفعَّل البريد بعد؛ افتح الرسالة في بريدك واضغط رابط التفعيل أولًا.'
        );
      }
    } catch {
      setVerifyMsg('تعذر التحقق من حالة التفعيل الآن.');
    } finally {
      setVerifyingBusy(false);
    }
  };

  const handleClearCache = async () => {
    await clearAllCachedAudio();
    setCachedBytes(0);
    setCacheNotice('تم تفريغ ذاكرة السور المحفوظة بنجاح.');
    window.setTimeout(() => setCacheNotice(null), 3000);
  };

  const handleScheduleNotifications = async () => {
    const { prefs, prayerTimes } = getResolvedPrayerTimesFromPrefs(settings.digitsMode);
    const res = await requestAndSchedulePrayerNotifications({
      enabledPrayers: settings.notifAdhan
        ? prefs.enabledPrayers
        : { fajr: false, dhuhr: false, asr: false, maghrib: false, isha: false },
      prayerTimes,
      azkarMorning: settings.notifAzkarMorning,
      azkarEvening: settings.notifAzkarEvening,
    });
    setNotifStatusMsg(res.message);
    window.setTimeout(() => setNotifStatusMsg(null), 4500);
  };

  const formatStorageLabel = (bytes: number) => {
    if (bytes <= 0) return 'لا توجد تلاوات محفوظة';
    const mb = (bytes / (1024 * 1024)).toFixed(1);
    return `${toArabicDigits(mb, settings.digitsMode)} ميجابايت`;
  };

  const visibleMakerChannels = makerConfig.channels
    .filter((ch) => ch.visible)
    .sort((a, b) => a.order - b.order);

  const renderToggle = (
    checked: boolean,
    onToggle: () => void,
    label: string,
    hint?: string,
    icon?: React.ReactNode
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="w-full min-h-[54px] p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] flex items-center justify-between gap-3 text-right transition cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}
        <div className="min-w-0">
          <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)]">{label}</div>
          {hint && <div className="text-[11px] text-[var(--ink-muted)] mt-0.5">{hint}</div>}
        </div>
      </div>

      <span
        aria-hidden="true"
        className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center shrink-0 ${
          checked ? 'bg-[var(--accent-primary)] justify-start' : 'bg-[var(--border-subtle)] justify-end'
        }`}
      >
        <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
      </span>
    </button>
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-28 lg:pb-10 space-y-5 text-right">
      {/* Header Card */}
      <div className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] shadow-xs flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
            <AstrolabeSettingsIcon className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold font-naskh text-[var(--accent-primary)]">
              الإعدادات والتخصيص
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              إدارة المظهر، خط المصحف، معايرة التزامن، والإشعارات
            </p>
          </div>
        </div>
      </div>

      {/* 1. Theme Selector (4 Living Illuminated Themes) */}
      <section className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
          <Palette className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
          <h3>الأجواء البصرية الأربعة</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onUpdateSettings({ theme: t.id })}
                className={`p-3.5 rounded-2xl border text-right transition flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-[var(--hero-badge-bg)] border-[var(--accent-primary)] shadow-xs'
                    : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-[var(--ink-primary)]">{t.title}</span>
                    {active && <Check className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />}
                  </div>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-0.5">{t.desc}</p>
                </div>
                <div className="flex items-center -space-x-1.5 space-x-reverse shrink-0">
                  {t.swatch.map((hex) => (
                    <span
                      key={hex}
                      style={{ backgroundColor: hex }}
                      className="w-5 h-5 rounded-full border border-black/15 shadow-xs"
                    />
                  ))}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Mushaf Typography & Digits */}
      <section className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
            <Type className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
            <h3>خط المصحف والأرقام</h3>
          </div>
          <span className="text-xs font-bold font-naskh tabular-nums text-[var(--accent-primary)]">
            {toArabicDigits(Math.round(settings.fontSizeScale * 100), settings.digitsMode)}٪
          </span>
        </div>

        <input
          type="range"
          min={0.85}
          max={1.45}
          step={0.05}
          value={settings.fontSizeScale}
          onChange={(e) => onUpdateSettings({ fontSizeScale: Number(e.target.value) })}
          aria-label="حجم خط المصحف"
          className="w-full accent-[var(--accent-primary)] cursor-pointer"
        />

        <div className="p-4 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-center">
          <p
            style={{ fontSize: `${1.35 * settings.fontSizeScale}rem` }}
            className="font-quran text-[var(--ink-primary)] leading-loose"
          >
            {BASMALAH_TEXT}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2">
            <div className="text-xs font-bold text-[var(--ink-muted)]">نمط القراءة الافتراضي</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ readingMode: 'mushaf' })}
                className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                  settings.readingMode === 'mushaf'
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                المصحف المتصل
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ readingMode: 'ayah' })}
                className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                  settings.readingMode === 'ayah'
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                آية بآية
              </button>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2">
            <div className="text-xs font-bold text-[var(--ink-muted)]">أرقام الواجهة والسور</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ digitsMode: 'arabic' })}
                className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                  settings.digitsMode === 'arabic'
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                عربية (١٢٣)
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ digitsMode: 'latin' })}
                className={`min-h-[40px] rounded-xl text-xs font-bold border cursor-pointer ${
                  settings.digitsMode === 'latin'
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                لاتينية (123)
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Sync Calibration & Playback Preferences */}
      <section className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
          <Sliders className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
          <h3>معايرة التزامن والاستجابة اللمسية</h3>
        </div>

        <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>تقديم / تأخير التظليل (Offset)</span>
            <span className="font-naskh tabular-nums text-[var(--accent-primary)]" dir="ltr">
              {settings.syncOffsetMs > 0 ? `+${settings.syncOffsetMs}` : settings.syncOffsetMs} ms
            </span>
          </div>
          <input
            type="range"
            min={-500}
            max={500}
            step={10}
            value={settings.syncOffsetMs}
            onChange={(e) => onUpdateSettings({ syncOffsetMs: Number(e.target.value) })}
            aria-label="معايرة التزامن بالملي ثانية"
            className="w-full accent-[var(--accent-primary)] cursor-pointer"
          />
          <p className="text-[11px] text-[var(--ink-muted)]">
            مفيد إذا كنت تستمع عبر سماعات بلوتوث ذات زمن تأخير ملحوظ.
          </p>
        </div>

        <div className="space-y-2">
          {renderToggle(
            settings.hapticsEnabled,
            () => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled }),
            'الاهتزاز اللمسي اللطيف',
            'استجابة لمسية عند التنقل والمسبحة',
            <Vibrate className="w-4 h-4" />
          )}

          {renderToggle(
            settings.masbahaSoundEnabled,
            () => onUpdateSettings({ masbahaSoundEnabled: !settings.masbahaSoundEnabled }),
            'نقرة المسبحة غير الموسيقية',
            'مكتومة افتراضيًا — نقرة إيقاعية خفيفة فقط عند الضغط',
            settings.masbahaSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />
          )}

          {renderToggle(
            settings.autoScrollToAyah,
            () => onUpdateSettings({ autoScrollToAyah: !settings.autoScrollToAyah }),
            'التمرير التلقائي مع الآية المقروءة',
            'عند قراءة القارئ تنتقل الشاشة تلقائيًا إلى الآية النشطة لتبقى ظاهرة أمامك'
          )}

          {renderToggle(
            settings.autoPlayNextSurah,
            () => onUpdateSettings({ autoPlayNextSurah: !settings.autoPlayNextSurah }),
            'التشغيل المتصل للسورة التالية',
            'الانتقال التلقائي بعد إتمام السورة الحالية'
          )}

          {renderToggle(
            settings.downloadWifiOnly,
            () => onUpdateSettings({ downloadWifiOnly: !settings.downloadWifiOnly }),
            'حفظ التلاوات عبر الواي فاي فقط',
            'لحفظ باقة بيانات الجوال',
            <Wifi className="w-4 h-4" />
          )}
        </div>
      </section>

      {/* 4. Notifications */}
      <section className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-3 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
          <Bell className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
          <h3>التنبيهات</h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {renderToggle(
            settings.notifAdhan,
            () => onUpdateSettings({ notifAdhan: !settings.notifAdhan }),
            'تنبيهات مواقيت الصلاة',
            'تنبيه عند دخول وقت الفرض'
          )}
          {renderToggle(
            settings.notifAzkarMorning,
            () => onUpdateSettings({ notifAzkarMorning: !settings.notifAzkarMorning }),
            'تذكير أذكار الصباح',
            'تذكير يومي لطيف صباحًا'
          )}
          {renderToggle(
            settings.notifAzkarEvening,
            () => onUpdateSettings({ notifAzkarEvening: !settings.notifAzkarEvening }),
            'تذكير أذكار المساء',
            'تذكير يومي لطيف مساءً'
          )}
          {renderToggle(
            settings.notifNewRecitations,
            () => onUpdateSettings({ notifNewRecitations: !settings.notifNewRecitations }),
            'تلاوات الشيخ الجديدة',
            'إشعارات التلاوات المرفوعة حديثًا'
          )}
        </div>

        <button
          type="button"
          onClick={handleScheduleNotifications}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white text-xs font-bold shadow-xs transition cursor-pointer"
        >
          تفعيل وحفظ جدولة التنبيهات الآن
        </button>

        {notifStatusMsg && (
          <p className="text-xs font-bold text-[var(--accent-primary)] bg-[var(--bg-elevated)] p-3 rounded-2xl border border-[var(--border-subtle)]">
            {notifStatusMsg}
          </p>
        )}
      </section>

      {/* 5. Offline Storage */}
      <section className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-3 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
            <HardDrive className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
            <h3>التخزين المحلي</h3>
          </div>
          <span className="text-xs font-bold text-[var(--ink-muted)]">
            {formatStorageLabel(cachedBytes)}
          </span>
        </div>

        {cacheNotice && (
          <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/30">
            {cacheNotice}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleClearCache}
            disabled={cachedBytes === 0}
            className="min-h-[42px] px-4 py-2 rounded-2xl border border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 hover:bg-rose-500/10 disabled:opacity-45 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>تفريغ السور المحفوظة</span>
          </button>
        </div>
      </section>

      {/* 6. Account & Legal */}
      <section className="p-4 sm:p-5 rounded-[28px] bg-[var(--bg-surface)] border border-[var(--border-hairline)] space-y-3 shadow-xs">
        <div className="flex items-center gap-2 text-sm font-extrabold font-naskh text-[var(--accent-primary)]">
          <Shield className="w-4.5 h-4.5 text-[var(--accent-gold)]" />
          <h3>الحساب والخصوصية</h3>
        </div>

        {user ? (
          <div className="space-y-2.5">
            <div className="p-3.5 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[var(--accent-primary)] text-white font-bold flex items-center justify-center shrink-0">
                  {(user.displayName || user.email || 'م').charAt(0)}
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-[var(--ink-primary)] truncate">
                    {user.displayName || 'مستخدم مسجل'}
                  </div>
                  <div className="text-[11px] text-[var(--ink-muted)] truncate" dir="ltr">
                    {user.email}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenLogoutFlow}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-rose-500/35 text-rose-600 dark:text-rose-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-rose-500/10"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>إدارة الخروج / حذف الحساب</span>
              </button>
            </div>

            {user.providerId === 'password' && user.emailVerified === false && (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/35 space-y-2 text-xs">
                <p className="font-bold text-[var(--accent-primary)] leading-relaxed">
                  بريدك الإلكتروني غير مفعّل بعد. افتح رسالة التفعيل المرسلة إليك لاستكمال تفعيل صلاحيات الحساب.
                </p>
                {verifyMsg && (
                  <p className="text-[11px] font-bold text-[var(--ink-primary)]">{verifyMsg}</p>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={verifyingBusy}
                    onClick={handleResendVerification}
                    className="min-h-[36px] px-3 rounded-xl bg-[var(--accent-primary)] text-white text-[11px] font-bold cursor-pointer disabled:opacity-55"
                  >
                    إعادة إرسال رابط التفعيل
                  </button>
                  <button
                    type="button"
                    disabled={verifyingBusy}
                    onClick={handleCheckVerified}
                    className="min-h-[36px] px-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--ink-primary)] text-[11px] font-bold cursor-pointer disabled:opacity-55"
                  >
                    تحققتُ بالفعل
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="w-full min-h-[46px] px-4 py-2 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs sm:text-sm font-bold text-[var(--accent-primary)] flex items-center justify-center gap-2 cursor-pointer"
          >
            <UserIcon className="w-4 h-4" />
            <span>تسجيل الدخول لحفظ التفضيلات والوصول للأدوار</span>
          </button>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="min-h-[42px] px-3 py-2 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          >
            سياسة الخصوصية
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('terms')}
            className="min-h-[42px] px-3 py-2 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
          >
            شروط الاستخدام
          </button>
        </div>
      </section>

      {/* 7. Maker Credit & Dynamic Channels Card */}
      <section className="p-5 sm:p-6 rounded-[30px] bg-[var(--bg-surface)] border-2 border-[var(--border-hairline)] text-center space-y-3 shadow-sm">
        <div className="inline-flex items-center gap-2 text-[var(--accent-gold)]">
          <IslamicStarEmblem className="w-5 h-5" />
          <span className="font-kufi text-base sm:text-lg font-bold text-[var(--accent-primary)]">
            {makerConfig.makerTitle}
          </span>
          <IslamicStarEmblem className="w-5 h-5" />
        </div>

        <p className="text-xs text-[var(--ink-muted)] max-w-md mx-auto leading-relaxed">
          {makerConfig.introCreditSubtext || 'تطبيق تلاوات القارئ فريد حسين'}
        </p>

        {visibleMakerChannels.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {visibleMakerChannels.map((ch) => {
              const isEmail = ch.platform === 'email' || (!ch.value.startsWith('http') && ch.value.includes('@'));
              const href = isEmail
                ? `mailto:${ch.value}`
                : /^https?:\/\//i.test(ch.value)
                  ? ch.value
                  : `https://${ch.value}`;
              return (
                <a
                  key={ch.id}
                  href={href}
                  target={isEmail ? undefined : '_blank'}
                  rel={isEmail ? undefined : 'noopener noreferrer'}
                  className="min-h-[40px] px-3.5 py-2 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] inline-flex items-center gap-2 transition"
                >
                  <MakerPlatformIcon platform={ch.platform} className="w-4 h-4 text-[var(--accent-gold)]" />
                  <span>{ch.label}</span>
                  {isEmail ? (
                    <Mail className="w-3 h-3 text-[var(--ink-muted)]" />
                  ) : (
                    <ExternalLink className="w-3 h-3 text-[var(--ink-muted)]" />
                  )}
                </a>
              );
            })}
          </div>
        )}

        <p className="text-[11px] font-bold text-[var(--ink-muted)] pt-2 border-t border-[var(--border-subtle)]">
          {makerConfig.copyrightText}
        </p>
      </section>
    </div>
  );
};
