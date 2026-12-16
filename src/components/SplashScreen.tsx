import React, { useEffect, useState } from 'react';
import type { AppMakerConfig } from '../types';
import { IslamicStarEmblem } from './IslamicIcons';
import { ReciterPortrait } from './ReciterPortrait';

interface SplashScreenProps {
  onDismiss: () => void;
  makerConfig: AppMakerConfig;
  isRepeatVisit?: boolean;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  onDismiss,
  makerConfig,
  isRepeatVisit = false,
}) => {
  const [canSkip, setCanSkip] = useState(false);
  const [exiting, setExiting] = useState(false);

  const handleExit = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => {
      onDismiss();
    }, 320);
  };

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const skipTimer = window.setTimeout(
      () => setCanSkip(true),
      prefersReduced ? 200 : 1100
    );

    const autoEnterDelay = prefersReduced
      ? 2200
      : isRepeatVisit
        ? 3800
        : 5500;

    const enterTimer = window.setTimeout(() => {
      handleExit();
    }, autoEnterDelay);

    return () => {
      window.clearTimeout(skipTimer);
      window.clearTimeout(enterTimer);
    };
  }, [isRepeatVisit]);

  return (
    <div
      className={`fixed inset-0 z-[90] bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col items-center justify-between px-6 py-8 pt-safe pb-safe overflow-hidden transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      role="region"
      aria-label="افتتاحية تطبيق القارئ فريد حسين"
    >
      {/* Subtle architectural parchment watermark */}
      <picture className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-multiply dark:mix-blend-soft-light">
        <source srcSet={`${import.meta.env.BASE_URL || '/'}assets/images/reciter-sketch.avif`} type="image/avif" />
        <source srcSet={`${import.meta.env.BASE_URL || '/'}assets/images/reciter-sketch.webp`} type="image/webp" />
        <img
          src={`${import.meta.env.BASE_URL || '/'}assets/images/reciter-sketch.webp`}
          alt=""
          aria-hidden="true"
          className="w-full h-full object-cover object-center"
        />
      </picture>

      {/* Top Basmalah Calligraphy & Skip Action */}
      <div className="relative z-10 w-full max-w-md flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-gold)]">
          <IslamicStarEmblem className="w-4 h-4" />
          <span className="font-quran text-sm text-[var(--ink-primary)]">
            بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ
          </span>
        </div>

        <button
          type="button"
          onClick={handleExit}
          className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-xs font-bold text-[var(--accent-primary)] transition-all duration-300 cursor-pointer ${
            canSkip ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'
          }`}
        >
          تخطي
        </button>
      </div>

      {/* Center Stroke-Drawn Mihrab & Illuminated Medallion */}
      <div className="relative z-10 flex flex-col items-center text-center my-auto max-w-sm w-full">
        <div className="relative w-56 h-64 flex items-center justify-center">
          {/* Breathing Warm Halo */}
          <div className="absolute inset-6 rounded-full bg-[var(--accent-gold)]/15 blur-2xl animate-halo-breath pointer-events-none" />

          {/* Stroke-Drawn Pointed Mihrab Arch */}
          <svg
            viewBox="0 0 220 260"
            fill="none"
            className="w-full h-full text-[var(--accent-gold)]"
            aria-hidden="true"
          >
            <path
              d="M28 242 V108 C28 56 66 22 110 12 C154 22 192 56 192 108 V242 Z"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="animate-arch-draw"
            />
            <path
              d="M42 230 V112 C42 66 74 36 110 27 C146 36 178 66 178 112 V230"
              stroke="var(--accent-primary)"
              strokeOpacity="0.45"
              strokeWidth="1.4"
              strokeLinecap="round"
              className="animate-arch-draw"
            />
          </svg>

          {/* Reciter Portrait Inside the Arch */}
          <div className="absolute top-14 w-32 h-32 rounded-[28px] overflow-hidden border-2 border-[var(--accent-gold)]/70 shadow-xl bg-[var(--bg-surface)]">
            <ReciterPortrait size="md" className="w-full h-full" />
          </div>
        </div>

        <div className="space-y-1.5 -mt-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold font-naskh text-[var(--accent-primary)]">
            القارئ فريد حسين
          </h1>
          <p className="text-xs sm:text-sm text-[var(--ink-muted)] font-medium">
            تلاوات خاشعة برواية حفص عن عاصم · المصحف الكامل
          </p>
        </div>
      </div>

      {/* Bottom Maker Seal — «صَنْعَةُ إسلام رمضان» */}
      <footer className="relative z-10 flex flex-col items-center gap-1.5 text-center">
        <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-2xl bg-[var(--bg-surface)]/95 border border-[var(--accent-gold)]/35 shadow-[0_8px_24px_-6px_rgba(198,154,50,0.22)] animate-maker-seal">
          <IslamicStarEmblem className="w-4 h-4 text-[var(--accent-gold)] shrink-0" />
          <span className="font-kufi text-[15px] sm:text-base font-bold tracking-normal leading-relaxed animate-maker-text">
            {makerConfig.makerTitle}
          </span>
        </div>
        <p className="text-[11px] text-[var(--ink-muted)]">
          {makerConfig.copyrightText}
        </p>
      </footer>
    </div>
  );
};
