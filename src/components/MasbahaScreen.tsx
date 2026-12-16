import React, { useState, useRef } from 'react';
import { RotateCcw, Volume2, VolumeX, ChevronLeft, ChevronRight, Check } from 'lucide-react';
import { LuxurySelector, type LuxuryOption } from './LuxurySelector';
import { LuxuryModal } from './LuxuryModal';
import { TasbeehBeadsIcon, IslamicStarEmblem, OrnateNumeral } from './IslamicIcons';
import { toArabicDigits } from '../utils/arabicNumbers';
import { triggerHaptic } from '../platform';

interface MasbahaScreenProps {
  hapticsEnabled?: boolean;
  masbahaSoundEnabled?: boolean;
  onToggleMasbahaSound?: (enabled: boolean) => void;
}

type ClickProfile = 'mute' | 'soft_tap' | 'wood_click';

const TASBEEH_OPTIONS: (LuxuryOption & { virtue: string })[] = [
  {
    value: 'سُبْحَانَ اللَّهِ',
    label: 'سُبْحَانَ اللَّهِ',
    subtitle: 'تُكتب له ألف حسنة أو يُحطّ عنه ألف خطيئة',
    virtue: 'تنزيه الله وتقديسه',
  },
  {
    value: 'الْحَمْدُ لِلَّهِ',
    label: 'الْحَمْدُ لِلَّهِ',
    subtitle: 'تملأ الميزان يوم القيامة',
    virtue: 'الشكر والثناء',
  },
  {
    value: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    label: 'لَا إِلَٰهَ إِلَّا اللَّهُ',
    subtitle: 'أفضل الذكر وكلمة التوحيد الخالصة',
    virtue: 'أفضل الذكر',
  },
  {
    value: 'اللَّهُ أَكْبَرُ',
    label: 'اللَّهُ أَكْبَرُ',
    subtitle: 'تملآن ما بين السماوات والأرض',
    virtue: 'تعظيم الله',
  },
  {
    value: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    label: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    subtitle: 'سبب لمغفرة الذنوب وتفريج الهموم',
    virtue: 'الاستغفار والتوبة',
  },
  {
    value: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    label: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    subtitle: 'كنز من كنوز الجنة',
    virtue: 'كنز من كنوز الجنة',
  },
  {
    value: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    label: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    subtitle: 'كلمتان خفيفتان على اللسان ثقيلتان في الميزان',
    virtue: 'حبيبتان إلى الرحمن',
  },
  {
    value: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    label: 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ',
    subtitle: 'من صلى عليَّ صلاة صلى الله عليه بها عشرًا',
    virtue: 'الصلاة على النبي ﷺ',
  },
];

export const MasbahaScreen: React.FC<MasbahaScreenProps> = ({
  hapticsEnabled = true,
  masbahaSoundEnabled = false,
  onToggleMasbahaSound,
}) => {
  const tasbeehPhrases = TASBEEH_OPTIONS.map((t) => t.value);

  const [selectedPhrase, setSelectedPhrase] = useState(tasbeehPhrases[0]);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState<number | 'open'>(33);
  const [totalCount, setTotalCount] = useState<number>(() =>
    Number(localStorage.getItem('fareed_lifetime_tasbeeh') || 0)
  );
  const [clickProfile, setClickProfile] = useState<ClickProfile>(() =>
    masbahaSoundEnabled ? 'soft_tap' : 'mute'
  );
  const [showSoundModal, setShowSoundModal] = useState(false);
  const [lastCompleted, setLastCompleted] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playNonMusicalClick = (profile: ClickProfile) => {
    if (!masbahaSoundEnabled || profile === 'mute') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) audioCtxRef.current = new AudioCtx();
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});

      // Pure percussive non-musical micro-click (< 22ms)
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(profile === 'wood_click' ? 240 : 320, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.02);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.024);
    } catch {
      // ignore
    }
  };

  const handleTap = () => {
    const nextCount = count + 1;
    setCount(nextCount);

    const nextTotal = totalCount + 1;
    setTotalCount(nextTotal);
    try {
      localStorage.setItem('fareed_lifetime_tasbeeh', nextTotal.toString());
    } catch {
      // ignore
    }

    const isReached = typeof target === 'number' && nextCount >= target;
    if (isReached) {
      setLastCompleted(true);
      window.setTimeout(() => setLastCompleted(false), 1200);
      triggerHaptic('heavy', hapticsEnabled);
    } else {
      triggerHaptic('light', hapticsEnabled);
    }

    playNonMusicalClick(clickProfile);
  };

  const handleReset = () => {
    setCount(0);
    setLastCompleted(false);
  };

  const currentPhraseIndex = tasbeehPhrases.indexOf(selectedPhrase);
  const handlePrevPhrase = () => {
    const idx = (currentPhraseIndex - 1 + tasbeehPhrases.length) % tasbeehPhrases.length;
    setSelectedPhrase(tasbeehPhrases[idx]);
  };
  const handleNextPhrase = () => {
    const idx = (currentPhraseIndex + 1) % tasbeehPhrases.length;
    setSelectedPhrase(tasbeehPhrases[idx]);
  };

  const targetNum = typeof target === 'number' ? target : 100;
  const progressRatio = Math.min(count / targetNum, 1);
  const strokeCircumference = 2 * Math.PI * 108;
  const strokeDashoffset = strokeCircumference - strokeCircumference * progressRatio;

  const beadPositions = Array.from({ length: 33 }, (_, i) => {
    const angle = (i / 33) * 2 * Math.PI;
    const x = 128 + 108 * Math.cos(angle);
    const y = 128 + 108 * Math.sin(angle);
    const isLit = i / 33 <= progressRatio && count > 0;
    return { x, y, isLit, i };
  });

  const isSoundActive = masbahaSoundEnabled && clickProfile !== 'mute';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 space-y-4 text-center flex flex-col justify-between select-none">
      <div className="flex items-center justify-between bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl px-4 py-2.5 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSoundModal(true)}
            className={`min-h-[42px] px-3.5 py-2 rounded-2xl border transition flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
              isSoundActive
                ? 'bg-[var(--hero-badge-bg)] border-[var(--border-hairline)] text-[var(--accent-primary)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--ink-muted)]'
            }`}
          >
            {isSoundActive ? (
              <Volume2 className="w-4 h-4 text-[var(--accent-gold)]" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
            <span>{isSoundActive ? 'نقرة خافتة' : 'صامت'}</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="min-h-[42px] min-w-[42px] rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--ink-muted)] hover:text-[var(--accent-primary)] transition flex items-center justify-center cursor-pointer"
            title="تصفير العداد"
            aria-label="تصفير العداد"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-right">
            <h2 className="text-base sm:text-lg font-extrabold text-[var(--accent-primary)] font-naskh leading-tight">
              المسبحة المباركة
            </h2>
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums block mt-0.5">
              الإجمالي: <strong className="text-[var(--accent-primary)]">{toArabicDigits(totalCount)}</strong>
            </span>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-[var(--accent-primary)] border border-[var(--border-hairline)] flex items-center justify-center text-[var(--accent-gold-soft)] shrink-0">
            <TasbeehBeadsIcon className="w-5.5 h-5.5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center my-auto">
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-3xl p-4 sm:p-5 shadow-xs space-y-3 relative overflow-hidden">
            <div className="flex items-center justify-between text-xs text-[var(--ink-muted)]">
              <button
                type="button"
                onClick={handlePrevPhrase}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] flex items-center gap-1 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span>السابق</span>
              </button>

              <span className="text-[11px] font-bold text-[var(--accent-gold)]">
                أحب الكلام إلى الله
              </span>

              <button
                type="button"
                onClick={handleNextPhrase}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] flex items-center gap-1 text-xs font-bold text-[var(--ink-primary)] cursor-pointer"
              >
                <span>التالي</span>
                <ChevronLeft className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              </button>
            </div>

            <div className="font-quran text-2xl sm:text-[26px] font-extrabold text-[var(--accent-primary)] py-2 min-h-[56px] flex items-center justify-center leading-relaxed">
              ﴿ {selectedPhrase} ﴾
            </div>

            <div className="max-w-sm mx-auto w-full">
              <LuxurySelector
                value={selectedPhrase}
                options={TASBEEH_OPTIONS}
                onChange={(val) => setSelectedPhrase(val)}
                title="اختر الذكر المبارك"
                subtitle="باقة مختارة من أذكار التسبيح المأثورة"
                variant="gold-pill"
                leadingIcon={<IslamicStarEmblem className="w-4 h-4" />}
                searchable={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {[
              { label: `${toArabicDigits(33)} تسبيحة`, val: 33 },
              { label: `${toArabicDigits(100)} تسبيحة`, val: 100 },
              { label: 'مفتوح', val: 'open' },
            ].map((item) => {
              const isSelected = target === item.val;
              return (
                <button
                  key={String(item.val)}
                  type="button"
                  onClick={() => {
                    setTarget(item.val as number | 'open');
                    setCount(0);
                  }}
                  className={`min-h-[46px] py-2 rounded-2xl text-xs font-bold border transition cursor-pointer ${
                    isSelected
                      ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-sm'
                      : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-6 flex items-center justify-center py-2 relative">
          <div className="relative w-68 h-68 sm:w-76 sm:h-76 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90 pointer-events-none" viewBox="0 0 256 256">
              <circle
                cx="128"
                cy="128"
                r="108"
                stroke="var(--border-subtle)"
                strokeWidth="4"
                fill="transparent"
              />
              {typeof target === 'number' && (
                <circle
                  cx="128"
                  cy="128"
                  r="108"
                  stroke={lastCompleted ? '#10B981' : 'var(--accent-gold)'}
                  strokeWidth="5.5"
                  strokeDasharray={strokeCircumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-200"
                />
              )}
              {beadPositions.map((b) => (
                <circle
                  key={b.i}
                  cx={b.x}
                  cy={b.y}
                  r={b.isLit ? 3.2 : 2}
                  fill={b.isLit ? (lastCompleted ? '#10B981' : 'var(--accent-primary)') : 'var(--border-subtle)'}
                  className="transition-all duration-200"
                />
              ))}
            </svg>

            <button
              type="button"
              onClick={handleTap}
              className={`absolute w-52 h-52 sm:w-56 sm:h-56 rounded-full active:scale-[0.95] transition-transform duration-100 flex flex-col items-center justify-center border-[5px] overflow-hidden select-none cursor-pointer ${
                lastCompleted
                  ? 'border-emerald-400 bg-emerald-700 shadow-xl'
                  : 'border-[var(--accent-gold)] bg-[var(--accent-primary)] shadow-xl'
              }`}
            >
              <div className="absolute inset-2.5 rounded-full border border-white/25 pointer-events-none" />
              <span className="text-[11px] text-amber-100 tabular-nums tracking-wide mb-1 bg-black/25 px-3 py-0.5 rounded-full border border-[var(--accent-gold)]/35">
                {typeof target === 'number' ? `الهدف: ${toArabicDigits(target)}` : 'مفتوح دون حد'}
              </span>

              <OrnateNumeral
                value={toArabicDigits(count)}
                accent="light"
                className="text-[56px] sm:text-[62px] font-black tracking-tight text-white leading-none my-1"
              />

              <div className="flex items-center gap-1.5 text-xs text-[var(--accent-gold-soft)] font-bold mt-1.5">
                <span>{lastCompleted ? 'اكتملت الدورة بحمد الله' : 'اضغط للتسبيح'}</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <LuxuryModal
        isOpen={showSoundModal}
        onClose={() => setShowSoundModal(false)}
        title="خيارات نقرة التسبيح"
        subtitle="الوضع الافتراضي صامت؛ يمكنك تفعيل نقرة خافتة غير موسيقية"
        icon={<TasbeehBeadsIcon className="w-6 h-6" />}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-2">
          {(
            [
              {
                id: 'mute',
                title: 'صامت تمامًا (الافتراضي)',
                desc: 'اهتزاز لمسي فقط دون أي صوت مسموع',
              },
              {
                id: 'soft_tap',
                title: 'نقرة لمسية خفيفة',
                desc: 'نقرة قصيرة غير موسيقية لتأكيد العدّ',
              },
              {
                id: 'wood_click',
                title: 'نقرة خشبية هادئة',
                desc: 'تحاكي ملامسة حبات المسبحة بصوت منخفض جدًا',
              },
            ] as const
          ).map((opt) => {
            const active =
              (opt.id === 'mute' && !isSoundActive) ||
              (opt.id !== 'mute' && isSoundActive && clickProfile === opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setClickProfile(opt.id);
                  onToggleMasbahaSound?.(opt.id !== 'mute');
                  if (opt.id !== 'mute') {
                    // play immediate sample
                    window.setTimeout(() => playNonMusicalClick(opt.id), 20);
                  }
                }}
                className={`w-full p-3.5 rounded-2xl border text-right flex items-center justify-between gap-3 cursor-pointer ${
                  active
                    ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="text-right flex-1">
                  <div className="font-bold text-xs sm:text-sm">{opt.title}</div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'text-amber-100/90' : 'text-[var(--ink-muted)]'}`}>
                    {opt.desc}
                  </div>
                </div>
                {active && (
                  <span className="w-6 h-6 rounded-full bg-[var(--accent-gold)] text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </LuxuryModal>
    </div>
  );
};
