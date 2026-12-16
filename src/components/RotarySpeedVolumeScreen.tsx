import React, { useState } from 'react';
import { ChevronRight, RotateCcw, Volume2, VolumeX, Gauge } from 'lucide-react';
import {
  GeometricArabesqueFrieze,
  IslamicCornerFlourish,
  OrnateNumeral,
  SoundWaveArchIcon,
} from './IslamicIcons';
import { CameraZoomArcDial, ArcDialMilestone } from './CameraZoomArcDial';
import { toArabicDigits } from '../utils/arabicNumbers';
import { useBodyScrollLock } from '../utils/scrollLock';

interface SemiCircularRotaryDialProps {
  title: string;
  subtitle: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (nextVal: number) => void;
  formatDisplay: (val: number) => string;
  milestones: ArcDialMilestone[];
  accentIcon: React.ReactNode;
  unitLabel?: string;
  hapticsEnabled?: boolean;
}

const SemiCircularRotaryDial: React.FC<SemiCircularRotaryDialProps> = ({
  title,
  subtitle,
  min,
  max,
  step,
  value,
  onChange,
  formatDisplay,
  milestones,
  accentIcon,
  unitLabel,
  hapticsEnabled = true,
}) => {
  return (
    <div className="relative bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-[30px] p-4 sm:p-5 shadow-md flex flex-col items-center space-y-3 overflow-hidden">
      <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 left-3 w-4 h-4 text-[var(--accent-gold)]/50" />
      <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 right-3 w-4 h-4 text-[var(--accent-gold)]/50 rotate-90" />

      <div className="flex items-center justify-between w-full px-1">
        <div className="w-9 h-9 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
          {accentIcon}
        </div>
        <div className="text-right">
          <h3 className="font-extrabold text-sm sm:text-base text-[var(--accent-primary)] font-naskh">
            {title}
          </h3>
          <p className="text-[11px] text-[var(--ink-muted)]">{subtitle}</p>
        </div>
      </div>

      <CameraZoomArcDial
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={onChange}
        formatValue={formatDisplay}
        unitLabel={unitLabel}
        mode="bounded"
        milestones={milestones}
        boundedTickCount={60}
        enableHapticTick={hapticsEnabled}
        size="full"
        ariaLabel={title}
      />

      <div className="w-full grid grid-cols-2 gap-2" dir="ltr">
        <button
          type="button"
          onClick={() => onChange(Number(Math.max(min, value - step).toFixed(2)))}
          className="min-h-[44px] rounded-2xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--accent-primary)] transition active:scale-95 cursor-pointer"
        >
          - خفض تدريجي
        </button>
        <button
          type="button"
          onClick={() => onChange(Number(Math.min(max, value + step).toFixed(2)))}
          className="min-h-[44px] rounded-2xl bg-[var(--bg-elevated)] hover:border-[var(--accent-primary)] border border-[var(--border-subtle)] text-xs font-bold text-[var(--accent-primary)] transition active:scale-95 cursor-pointer"
        >
          + زيادة تدريجية
        </button>
      </div>
    </div>
  );
};

interface RotarySpeedVolumeScreenProps {
  isOpen: boolean;
  initialFocus?: 'speed' | 'volume';
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  hapticsEnabled?: boolean;
  onClose: () => void;
}

export const RotarySpeedVolumeScreen: React.FC<RotarySpeedVolumeScreenProps> = ({
  isOpen,
  initialFocus = 'speed',
  playbackRate,
  onChangePlaybackRate,
  volume,
  onChangeVolume,
  hapticsEnabled = true,
  onClose,
}) => {
  const [mobileTab, setMobileTab] = useState<'speed' | 'volume'>(initialFocus);

  useBodyScrollLock(isOpen);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col overflow-hidden overscroll-none select-none"
      role="dialog"
      aria-modal="true"
      aria-label="مقياس سرعة التلاوة ومستوى الصوت"
    >
      <div className="bg-[var(--bg-elevated)] border-b border-[var(--border-hairline)] shrink-0">
        <GeometricArabesqueFrieze className="w-full h-4.5 text-[var(--accent-primary)]/75" />
      </div>

      <header className="px-4 sm:px-6 py-3 bg-[var(--bg-glass)] border-b border-[var(--border-subtle)] shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4 text-[var(--accent-gold)]" />
            <span>رجوع</span>
          </button>

          <div className="flex items-center gap-2.5 text-right">
            <div>
              <h2 className="text-base sm:text-xl font-extrabold text-[var(--accent-primary)] font-naskh leading-tight">
                ضبط السرعة ومستوى الصوت
              </h2>
              <p className="text-[11px] text-[var(--ink-muted)] hidden sm:block">
                قرص دائري مُدرّج للتحكم الدقيق في القراءة والصوت
              </p>
            </div>
            <div className="w-10 h-10 rounded-2xl bg-[var(--accent-primary)] text-[var(--accent-gold-soft)] border border-[var(--border-hairline)] flex items-center justify-center shadow-xs shrink-0">
              <SoundWaveArchIcon className="w-5.5 h-5.5" />
            </div>
          </div>
        </div>
      </header>

      <div className="lg:hidden px-4 pt-3 shrink-0 max-w-md mx-auto w-full">
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[var(--bg-elevated)] rounded-2xl border border-[var(--border-subtle)] text-xs font-bold">
          <button
            type="button"
            onClick={() => setMobileTab('speed')}
            className={`min-h-[42px] rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mobileTab === 'speed'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            <Gauge className="w-4 h-4" />
            <span>سرعة التلاوة ({toArabicDigits(playbackRate)}×)</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('volume')}
            className={`min-h-[42px] rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mobileTab === 'volume'
                ? 'bg-[var(--accent-primary)] text-white shadow-xs'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>الصوت ({toArabicDigits(Math.round(volume * 100))}٪)</span>
          </button>
        </div>
      </div>

      <main className="flex-1 overflow-y-auto overscroll-contain px-4 sm:px-6 py-4 flex items-center justify-center">
        <div className="w-full max-w-md lg:max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-5 items-center my-auto">
          <div className={mobileTab === 'speed' ? 'block' : 'hidden lg:block'}>
            <SemiCircularRotaryDial
              title="سرعة التلاوة"
              subtitle="اسحب القرص لضبط سرعة القراءة بدقة"
              min={0.5}
              max={2.0}
              step={0.05}
              value={playbackRate}
              onChange={onChangePlaybackRate}
              formatDisplay={(v) => `${toArabicDigits(v.toFixed(2).replace('.', '٫'))}×`}
              unitLabel="السرعة"
              hapticsEnabled={hapticsEnabled}
              milestones={[
                { value: 0.5, label: '٠٫٥×' },
                { value: 0.75, label: '٠٫٧٥×' },
                { value: 1.0, label: '١×' },
                { value: 1.25, label: '١٫٢٥×' },
                { value: 1.5, label: '١٫٥×' },
                { value: 1.75, label: '١٫٧٥×' },
                { value: 2.0, label: '٢×' },
              ]}
              accentIcon={<Gauge className="w-5 h-5" />}
            />
          </div>

          <div className={mobileTab === 'volume' ? 'block' : 'hidden lg:block'}>
            <SemiCircularRotaryDial
              title="مستوى صوت التلاوة"
              subtitle="اسحب القرص للتحكم الدقيق في مستوى الصوت"
              min={0}
              max={1}
              step={0.05}
              value={volume}
              onChange={onChangeVolume}
              formatDisplay={(v) => `${toArabicDigits(Math.round(v * 100))}٪`}
              unitLabel="الصوت"
              hapticsEnabled={hapticsEnabled}
              milestones={[
                { value: 0, label: '٠٪' },
                { value: 0.25, label: '٢٥٪' },
                { value: 0.5, label: '٥٠٪' },
                { value: 0.75, label: '٧٥٪' },
                { value: 1.0, label: '١٠٠٪' },
              ]}
              accentIcon={
                volume === 0 ? <VolumeX className="w-5 h-5 text-rose-500" /> : <Volume2 className="w-5 h-5" />
              }
            />
          </div>
        </div>
      </main>

      <footer className="px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[var(--bg-surface)] border-t border-[var(--border-subtle)] shrink-0">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onChangePlaybackRate(1);
              onChangeVolume(1);
            }}
            className="min-h-[44px] px-3.5 py-2 rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--ink-primary)] flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>إعادة للوضع الطبيعي</span>
          </button>

          <div className="hidden sm:flex items-center gap-2 text-xs font-bold text-[var(--accent-primary)]">
            <span>السرعة:</span>
            <OrnateNumeral value={`${toArabicDigits(playbackRate)}×`} accent="terracotta" />
            <span className="text-[var(--accent-gold)]" aria-hidden="true">·</span>
            <span>الصوت:</span>
            <OrnateNumeral value={`${toArabicDigits(Math.round(volume * 100))}٪`} accent="gold" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-6 py-2 rounded-2xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-deep)] text-white text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer"
          >
            اعتماد والعودة
          </button>
        </div>
      </footer>
    </div>
  );
};
