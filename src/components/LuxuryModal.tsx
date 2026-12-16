import React, { useEffect } from 'react';
import { IslamicCornerFlourish, GeometricArabesqueFrieze } from './IslamicIcons';
import { useBodyScrollLock } from '../utils/scrollLock';
import { useBottomSheetDrag } from '../utils/useBottomSheetDrag';

interface LuxuryModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidthClass?: string;
  tone?: 'gold' | 'terracotta' | 'danger';
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export const LuxuryModal: React.FC<LuxuryModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-md sm:max-w-lg',
  tone = 'gold',
  children,
  footer,
}) => {
  useBodyScrollLock(isOpen);

  const {
    scrollBodyRef,
    triggerAnimatedClose,
    backdropStyle,
    sheetStyle,
    dragHandleProps,
  } = useBottomSheetDrag({ isOpen, onClose });

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerAnimatedClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, triggerAnimatedClose]);

  if (!isOpen) return null;

  const badgeColors =
    tone === 'danger'
      ? 'bg-rose-500/10 border-rose-400/40 text-rose-500'
      : tone === 'terracotta'
        ? 'bg-[var(--hero-badge-bg)] border-[var(--border-hairline)] text-[var(--accent-primary)]'
        : 'bg-[var(--bg-elevated)] border-[var(--border-hairline)] text-[var(--accent-primary)]';

  return (
    <div
      style={backdropStyle}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs p-0 sm:px-4 sm:pt-6 sm:pb-0 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={triggerAnimatedClose}
    >
      <div
        style={sheetStyle}
        className={`relative w-full ${maxWidthClass} bg-[var(--bg-canvas)] text-[var(--ink-primary)] border-t-2 border-x-0 sm:border-x-2 border-[var(--border-hairline)] rounded-t-[30px] shadow-[0_-18px_54px_rgba(18,12,8,0.38)] overflow-hidden flex flex-col max-h-[90dvh] text-right overscroll-contain will-change-transform`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-2 bottom-0 rounded-t-[22px] border border-b-0 border-[var(--border-hairline)] z-0 opacity-60" />
        <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 left-3 w-4 h-4 text-[var(--accent-gold)]/55 z-20" />
        <IslamicCornerFlourish className="pointer-events-none hidden sm:block absolute top-3 right-3 w-4 h-4 text-[var(--accent-gold)]/55 rotate-90 z-20" />

        <div
          {...dragHandleProps}
          className="relative z-10 touch-none select-none cursor-grab active:cursor-grabbing shrink-0"
        >
          <div className="bg-[var(--bg-elevated)]/70 border-b border-[var(--border-hairline)]">
            <div className="flex flex-col items-center justify-center pt-2.5 pb-1">
              <div className="w-14 h-1.5 rounded-full bg-[var(--accent-gold)]/65" />
            </div>
            <GeometricArabesqueFrieze className="w-full h-4.5 text-[var(--accent-primary)]/75" />
          </div>

          <div className="flex items-center justify-between gap-3 px-5 sm:px-6 pt-3.5 pb-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={triggerAnimatedClose}
              aria-label="إغلاق"
              className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent-primary)] transition-all cursor-pointer active:scale-95 shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </button>

            <div className="flex items-center gap-3 min-w-0 justify-end">
              <div className="min-w-0 text-right">
                <h3
                  className={`font-extrabold text-base sm:text-lg leading-snug truncate font-naskh ${
                    tone === 'danger' ? 'text-rose-500' : 'text-[var(--accent-primary)]'
                  }`}
                >
                  {title}
                </h3>
                {subtitle && (
                  <p className="text-[11px] sm:text-xs text-[var(--ink-muted)] mt-0.5 truncate">
                    {subtitle}
                  </p>
                )}
              </div>

              {icon && (
                <div className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${badgeColors}`}>
                  {icon}
                </div>
              )}
            </div>
          </div>
        </div>

        <div
          ref={scrollBodyRef}
          className="relative z-10 flex-1 overflow-y-auto overscroll-contain touch-pan-y px-5 sm:px-6 py-4 sm:py-5 space-y-4 no-scrollbar"
        >
          {children}
        </div>

        {footer && (
          <div className="relative z-10 px-5 sm:px-6 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};
