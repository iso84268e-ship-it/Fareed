import React, { useEffect, useState } from 'react';
import {
  ARAB_CITIES,
  CALCULATION_METHOD_OPTIONS,
  DEFAULT_PRAYER_OFFSETS,
  getPrayerTimes,
  type PrayerCity,
  type PrayerMadhabId,
  type PrayerNameKey,
  type PrayerOffsets,
  type PrayerTimesData,
} from '../services/prayerTimes';
import type { DigitsMode } from '../types';
import { MapPin, Compass, SlidersHorizontal, BellRing } from 'lucide-react';
import { LuxurySelector } from './LuxurySelector';
import { DomeMinaretIcon, OrnateNumeral, IslamicCornerFlourish } from './IslamicIcons';
import { toArabicDigits } from '../utils/arabicNumbers';
import { requestAndSchedulePrayerNotifications } from '../platform';

interface PrayerTimesScreenProps {
  digitsMode: DigitsMode;
  onPrayerPhaseUpdate?: (phase: PrayerTimesData['horizonPhase']) => void;
}

const PREFS_KEY = 'fareed_prayer_prefs_v2';

interface StoredPrayerPrefs {
  cityName: string;
  useGPS: boolean;
  customCoords: { lat: number; lng: number; timeZone: string } | null;
  method: string;
  madhab: PrayerMadhabId;
  offsets: PrayerOffsets;
  enabledPrayers: Record<string, boolean>;
}

const PRAYER_LIST: Array<{ key: PrayerNameKey; label: string }> = [
  { key: 'fajr', label: 'الفجر' },
  { key: 'sunrise', label: 'الشروق' },
  { key: 'dhuhr', label: 'الظهر' },
  { key: 'asr', label: 'العصر' },
  { key: 'maghrib', label: 'المغرب' },
  { key: 'isha', label: 'العشاء' },
];

export const PrayerTimesScreen: React.FC<PrayerTimesScreenProps> = ({
  digitsMode,
  onPrayerPhaseUpdate,
}) => {
  const [prefs, setPrefs] = useState<StoredPrayerPrefs>(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) return JSON.parse(raw) as StoredPrayerPrefs;
    } catch {
      // ignore
    }
    return {
      cityName: ARAB_CITIES[0].name,
      useGPS: false,
      customCoords: null,
      method: ARAB_CITIES[0].method,
      madhab: 'shafi',
      offsets: { ...DEFAULT_PRAYER_OFFSETS },
      enabledPrayers: {
        fajr: true,
        sunrise: false,
        dhuhr: true,
        asr: true,
        maghrib: true,
        isha: true,
      },
    };
  });

  const [showManualCoords, setShowManualCoords] = useState(false);
  const [manualLat, setManualLat] = useState('30.0444');
  const [manualLng, setManualLng] = useState('31.2357');
  const [showOffsets, setShowOffsets] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState(() => new Date());

  const savePrefs = (updater: (prev: StoredPrayerPrefs) => StoredPrayerPrefs) => {
    setPrefs((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const selectedCity: PrayerCity =
    ARAB_CITIES.find((c) => c.name === prefs.cityName) || ARAB_CITIES[0];

  const lat = prefs.customCoords ? prefs.customCoords.lat : selectedCity.latitude;
  const lng = prefs.customCoords ? prefs.customCoords.lng : selectedCity.longitude;
  const timeZone = prefs.customCoords ? prefs.customCoords.timeZone : selectedCity.timeZone;

  const prayerData = getPrayerTimes(
    lat,
    lng,
    prefs.method,
    timeZone,
    prefs.madhab,
    prefs.offsets,
    digitsMode,
    nowTick
  );

  useEffect(() => {
    onPrayerPhaseUpdate?.(prayerData.horizonPhase);
  }, [prayerData.horizonPhase, onPrayerPhaseUpdate]);

  const showNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => setStatusNotice(null), 4000);
  };

  const handleRequestGPS = () => {
    if (!navigator.geolocation) {
      showNotice('خدمة تحديد الموقع غير مدعومة؛ يمكنك اختيار المدينة أو إدخال الإحداثيات يدويًا.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || selectedCity.timeZone;
        savePrefs((prev) => ({
          ...prev,
          useGPS: true,
          customCoords: {
            lat: Number(pos.coords.latitude.toFixed(4)),
            lng: Number(pos.coords.longitude.toFixed(4)),
            timeZone: tz,
          },
        }));
        showNotice('تم تحديث الموقع الجغرافي بنجاح.');
      },
      () => {
        showNotice('تعذر الوصول للموقع الجغرافي؛ يمكنك ضبط الإحداثيات يدويًا أو اختيار المدينة.');
      }
    );
  };

  const handleApplyManualCoords = () => {
    const parsedLat = Number(manualLat);
    const parsedLng = Number(manualLng);
    if (
      !Number.isFinite(parsedLat) ||
      !Number.isFinite(parsedLng) ||
      parsedLat < -90 ||
      parsedLat > 90 ||
      parsedLng < -180 ||
      parsedLng > 180
    ) {
      showNotice('يرجى إدخال خط عرض (-٩٠ إلى ٩٠) وخط طول (-١٨٠ إلى ١٨٠) صحيحين.');
      return;
    }
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || selectedCity.timeZone;
    savePrefs((prev) => ({
      ...prev,
      useGPS: false,
      customCoords: { lat: parsedLat, lng: parsedLng, timeZone: tz },
    }));
    setShowManualCoords(false);
    showNotice('تم اعتماد الإحداثيات المخصصة بنجاح.');
  };

  const handleScheduleNotifications = async (nextEnabled?: Record<string, boolean>) => {
    const res = await requestAndSchedulePrayerNotifications({
      enabledPrayers: nextEnabled || prefs.enabledPrayers,
      prayerTimes: prayerData,
    });
    showNotice(res.message);
  };

  const sunX = 16 + prayerData.sunArcProgress * 188;
  const sunY = 66 - Math.sin(prayerData.sunArcProgress * Math.PI) * 44;

  const locationLabel = prefs.useGPS
    ? 'موقعي الحالي (GPS)'
    : prefs.customCoords
      ? `إحداثيات مخصصة (${toArabicDigits(lat.toFixed(2))}, ${toArabicDigits(lng.toFixed(2))})`
      : `${selectedCity.name}، ${selectedCity.country}`;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4">
      <div className="text-center space-y-1">
        <div className="inline-flex items-center justify-center gap-2">
          <DomeMinaretIcon className="w-6 h-6 text-[var(--accent-primary)]" />
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--accent-primary)] font-naskh">
            مواقيت الصلاة
          </h2>
        </div>
        <div className="text-xs sm:text-sm text-[var(--ink-muted)] flex flex-wrap items-center justify-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
          <span>{locationLabel}</span>
          <span aria-hidden="true">·</span>
          <span dir="ltr" className="text-[11px] opacity-80">
            {prayerData.timeZone}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
        <div className="lg:col-span-5 space-y-3.5">
          {/* Next Prayer Highlight & Sun Arc */}
          <div className="bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--ink-primary)] p-5 sm:p-6 rounded-3xl shadow-sm text-center relative overflow-hidden">
            <div className="pointer-events-none absolute inset-2 rounded-[20px] border border-[var(--border-hairline)] opacity-50" />
            <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 left-3 w-4 h-4 text-[var(--accent-gold)]/55" />
            <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 right-3 w-4 h-4 text-[var(--accent-gold)]/55 rotate-90" />

            <div className="relative z-10 space-y-2">
              <div className="text-xs text-[var(--ink-muted)] font-bold">الصلاة القادمة</div>
              <h3 className="text-3xl sm:text-4xl font-black text-[var(--accent-primary)] font-naskh">
                {prayerData.nextPrayer}
              </h3>
              <div className="text-sm font-bold text-[var(--ink-primary)] tabular-nums">
                {prayerData.nextPrayerTime}
              </div>
              <div className="text-xs text-[var(--ink-muted)] flex items-center justify-center gap-1.5">
                <span>المتبقي</span>
                <OrnateNumeral
                  value={prayerData.timeRemaining}
                  accent="terracotta"
                  className="font-extrabold text-sm text-[var(--accent-primary)]"
                />
              </div>

              {/* Horizon Sun Arc Visualization */}
              <div className="pt-2">
                <svg viewBox="0 0 220 78" className="w-full max-w-[240px] mx-auto overflow-visible" aria-hidden="true">
                  <path
                    d="M 16 66 Q 110 -18 204 66"
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />
                  <line x1="10" y1="66" x2="210" y2="66" stroke="var(--border-hairline)" strokeWidth="1.5" />
                  <circle cx={sunX} cy={sunY} r="7" fill="var(--accent-gold)" />
                  <circle cx={sunX} cy={sunY} r="12" fill="var(--accent-gold)" fillOpacity="0.22" />
                </svg>
              </div>
            </div>
          </div>

          {/* City Selector + GPS + Manual Coords */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRequestGPS}
                className={`min-h-[46px] flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs font-bold border transition cursor-pointer shrink-0 ${
                  prefs.useGPS
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--ink-primary)] hover:border-[var(--accent-gold)]'
                }`}
              >
                <Compass className="w-4 h-4 text-[var(--accent-gold)]" />
                <span>موقعي</span>
              </button>

              <div className="flex-1 min-w-0">
                <LuxurySelector
                  value={selectedCity.name}
                  options={ARAB_CITIES.map((c) => ({
                    value: c.name,
                    label: c.name,
                    subtitle: c.country,
                  }))}
                  onChange={(val) => {
                    const c = ARAB_CITIES.find((city) => city.name === val);
                    if (c) {
                      savePrefs((prev) => ({
                        ...prev,
                        cityName: c.name,
                        method: c.method,
                        useGPS: false,
                        customCoords: null,
                      }));
                    }
                  }}
                  title="اختر المدينة"
                  subtitle="يُحسب توقيت المدينة تلقائيًا وفق منطقتها الزمنية"
                  searchPlaceholder="ابحث باسم المدينة أو الدولة..."
                  searchable
                  leadingIcon={<MapPin className="w-4 h-4" />}
                  variant="gold-pill"
                />
              </div>
            </div>

            {/* Method & Madhab */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <LuxurySelector
                value={prefs.method}
                options={CALCULATION_METHOD_OPTIONS}
                onChange={(val) => savePrefs((prev) => ({ ...prev, method: val }))}
                title="طريقة الحساب الفلكية"
                searchable={false}
                variant="compact"
              />

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-bold">
                {(
                  [
                    { id: 'shafi', label: 'العصر: جمهور' },
                    { id: 'hanafi', label: 'العصر: حنفي' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => savePrefs((prev) => ({ ...prev, madhab: m.id }))}
                    className={`min-h-[36px] rounded-lg px-2 transition cursor-pointer ${
                      prefs.madhab === m.id
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Manual Coords & Offset Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowManualCoords((p) => !p)}
                className="text-xs font-bold text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                {showManualCoords ? 'إخفاء الإحداثيات اليدوية' : 'إدخال إحداثيات يدوية (دون GPS)'}
              </button>

              <button
                type="button"
                onClick={() => setShowOffsets((p) => !p)}
                className="text-xs font-bold text-[var(--ink-muted)] hover:text-[var(--accent-primary)] flex items-center gap-1 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>معايرة الدقائق</span>
              </button>
            </div>

            {showManualCoords && (
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2.5">
                <div className="grid grid-cols-2 gap-2" dir="ltr">
                  <input
                    type="number"
                    step="0.0001"
                    value={manualLat}
                    onChange={(e) => setManualLat(e.target.value)}
                    placeholder="Latitude"
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)]"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    value={manualLng}
                    onChange={(e) => setManualLng(e.target.value)}
                    placeholder="Longitude"
                    className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--ink-primary)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyManualCoords}
                  className="w-full min-h-[40px] rounded-xl bg-[var(--accent-primary)] text-white text-xs font-bold cursor-pointer"
                >
                  اعتماد الإحداثيات
                </button>
              </div>
            )}

            {showOffsets && (
              <div className="p-3.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
                <div className="text-xs font-bold text-[var(--accent-primary)]">
                  معايرة الدقائق لكل وقت (-١٥ إلى +١٥ دقيقة)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {PRAYER_LIST.map((p) => {
                    const offsetVal = prefs.offsets[p.key] || 0;
                    return (
                      <div
                        key={p.key}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[var(--bg-elevated)] text-xs"
                      >
                        <span className="font-bold text-[var(--ink-primary)]">{p.label}</span>
                        <div className="flex items-center gap-1" dir="ltr">
                          <button
                            type="button"
                            onClick={() =>
                              savePrefs((prev) => ({
                                ...prev,
                                offsets: {
                                  ...prev.offsets,
                                  [p.key]: Math.max(-15, offsetVal - 1),
                                },
                              }))
                            }
                            className="w-6 h-6 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-8 text-center tabular-nums font-bold">
                            {toArabicDigits(offsetVal)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              savePrefs((prev) => ({
                                ...prev,
                                offsets: {
                                  ...prev.offsets,
                                  [p.key]: Math.min(15, offsetVal + 1),
                                },
                              }))
                            }
                            className="w-6 h-6 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {statusNotice && (
            <div className="p-3 rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-[var(--accent-primary)] text-xs font-semibold text-center leading-relaxed">
              {statusNotice}
            </div>
          )}

          {/* Real Notification Scheduler */}
          <button
            type="button"
            onClick={() => handleScheduleNotifications()}
            className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <BellRing className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>جدولة وتفعيل تنبيهات الصلوات المختارة</span>
            </div>
            <span className="text-[11px] text-[var(--ink-muted)]">تحديث</span>
          </button>
        </div>

        {/* Right Column: 6 Prayer Cards */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {PRAYER_LIST.map((prayer) => {
            const formatted = prayerData[prayer.key];
            const isNext = prayerData.nextPrayer.startsWith(prayer.label);
            const isNotifOn = Boolean(prefs.enabledPrayers[prayer.key]);

            return (
              <div
                key={prayer.key}
                className={`p-4 rounded-2xl border transition flex items-center justify-between ${
                  isNext
                    ? 'bg-[var(--hero-badge-bg)] border-[var(--accent-primary)] shadow-xs'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-center gap-3 text-right">
                  <span
                    className={`text-sm sm:text-base font-bold ${
                      isNext ? 'text-[var(--accent-primary)]' : 'text-[var(--ink-primary)]'
                    }`}
                  >
                    {prayer.label}
                  </span>
                  <span className="font-naskh tabular-nums text-sm sm:text-base font-extrabold text-[var(--ink-primary)]">
                    {formatted}
                  </span>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isNotifOn}
                  onClick={() => {
                    const nextEnabled = {
                      ...prefs.enabledPrayers,
                      [prayer.key]: !isNotifOn,
                    };
                    savePrefs((prev) => ({
                      ...prev,
                      enabledPrayers: nextEnabled,
                    }));
                    handleScheduleNotifications(nextEnabled);
                  }}
                  aria-label={isNotifOn ? `تعطيل تنبيه ${prayer.label}` : `تفعيل تنبيه ${prayer.label}`}
                  className={`w-12 h-7 rounded-full p-1 transition-colors flex items-center cursor-pointer shrink-0 ${
                    isNotifOn
                      ? 'bg-[var(--accent-primary)] justify-start'
                      : 'bg-[var(--border-subtle)] justify-end'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white shadow-xs" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
