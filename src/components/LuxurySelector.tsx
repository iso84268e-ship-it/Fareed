import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { IslamicStarEmblem, IslamicCornerFlourish, GeometricArabesqueFrieze } from './IslamicIcons';
import { normalizeArabicForSearch, toArabicDigits } from '../utils/arabicNumbers';
import { useBodyScrollLock } from '../utils/scrollLock';
import { useBottomSheetDrag } from '../utils/useBottomSheetDrag';

export interface LuxuryOption {
  value: string;
  label: string;
  subtitle?: string;
  badge?: string;
}

interface LuxurySelectorProps {
  value: string;
  options: LuxuryOption[];
  onChange: (value: string) => void;
  title: string;
  subtitle?: string;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  triggerClassName?: string;
  labelClassName?: string;
  leadingIcon?: React.ReactNode;
  variant?: 'default' | 'compact' | 'gold-pill';
}

export const LuxurySelector: React.FC<LuxurySelectorProps> = ({
  value,
  options,
  onChange,
  title,
  subtitle,
  placeholder = 'اختر من القائمة',
  searchable,
  searchPlaceholder = 'ابحث في القائمة...',
  triggerClassName = '',
  labelClassName = '',
  leadingIcon,
  variant = 'default',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');

  useBodyScrollLock(isOpen);
  const handleClose = useCallback(() => setIsOpen(false), []);

  const {
    scrollBodyRef,
    triggerAnimatedClose,
    backdropStyle,
    sheetStyle,
    dragHandleProps,
  } = useBottomSheetDrag({ isOpen, onClose: handleClose });

  const selectedOption = options.find((opt) => opt.value === value);
  const showSearch = searchable ?? options.length > 7;

  const filteredOptions = useMemo(() => {
    const qNorm = normalizeArabicForSearch(query);
    const qRaw = query.trim().toLowerCase();
    const qLatin = toArabicDigits(qRaw, 'latin');
    if (!qNorm && !qRaw) return options;
    return options.filter((opt) => {
      const labelLatin = toArabicDigits(opt.label, 'latin').toLowerCase();
      const subtitleLatin = opt.subtitle ? toArabicDigits(opt.subtitle, 'latin').toLowerCase() : '';
      const badgeLatin = opt.badge ? toArabicDigits(opt.badge, 'latin').toLowerCase() : '';
      return (
        normalizeArabicForSearch(opt.label).includes(qNorm) ||
        opt.label.toLowerCase().includes(qRaw) ||
        labelLatin.includes(qLatin) ||
        toArabicDigits(opt.label).includes(qRaw) ||
        (opt.subtitle &&
          (normalizeArabicForSearch(opt.subtitle).includes(qNorm) ||
            subtitleLatin.includes(qLatin))) ||
        (opt.badge &&
          (opt.badge.toLowerCase().includes(qRaw) ||
            badgeLatin.includes(qLatin) ||
            toArabicDigits(opt.badge).includes(qRaw)))
      );
    });
  }, [options, query]);

  useEffect(() => {
    if (!isOpen) {
      setQuery('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') triggerAnimatedClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, triggerAnimatedClose]);

  const variantClasses =
    variant === 'compact'
      ? 'min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)]'
      : variant === 'gold-pill'
        ? 'min-h-[46px] w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] shadow-xs'
        : 'min-h-[48px] w-full px-4 py-2.5 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-gold)] text-xs font-bold text-[var(--ink-primary)] shadow-xs';

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className={`group flex items-center justify-between gap-2 min-w-0 max-w-full overflow-hidden transition-all duration-150 active:scale-[0.98] cursor-pointer ${variantClasses} ${triggerClassName}`}
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-[var(--accent-gold)] shrink-0 transition-transform duration-150 group-hover:translate-y-0.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="m6 9 6 6 6-6" />
        </svg>

        <span className={`truncate text-right flex-1 whitespace-nowrap ${labelClassName}`}>
          {selectedOption ? toArabicDigits(selectedOption.label) : placeholder}
        </span>

        {leadingIcon && (
          <span className="shrink-0 flex items-center justify-center text-[var(--accent-gold)]">
            {leadingIcon}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          style={backdropStyle}
          onClick={triggerAnimatedClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs p-0 sm:px-4 sm:pt-6 sm:pb-0 overscroll-none"
        >
          <div
            style={sheetStyle}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="relative w-full max-w-md sm:max-w-lg md:max-w-xl bg-[var(--bg-canvas)] text-[var(--ink-primary)] rounded-t-[30px] border-t-2 border-x-0 sm:border-x-2 border-[var(--border-hairline)] shadow-[0_-18px_54px_rgba(18,12,8,0.38)] overflow-hidden flex flex-col max-h-[88dvh] text-right overscroll-contain will-change-transform"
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
                  <div className="w-14 h-1.5 bg-[var(--accent-gold)]/65 rounded-full" />
                </div>
                <GeometricArabesqueFrieze className="w-full h-4.5 text-[var(--accent-primary)]/75" />
              </div>

              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <button
                  type="button"
                  onClick={triggerAnimatedClose}
                  className="min-w-[44px] min-h-[44px] rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center justify-center text-[var(--ink-muted)] hover:text-[var(--accent-primary)] transition-all cursor-pointer active:scale-95 shrink-0"
                  aria-label="إغلاق"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M18 6L6 18M6 6l12 12" />
                  </svg>
                </button>

                <div className="flex items-center gap-3 min-w-0 justify-end">
                  <div className="text-right min-w-0">
                    <h3 className="font-extrabold text-base sm:text-lg text-[var(--accent-primary)] font-naskh leading-snug truncate">
                      {title}
                    </h3>
                    {subtitle && (
                      <p className="text-[11px] sm:text-xs text-[var(--ink-muted)] mt-0.5 truncate">
                        {subtitle}
                      </p>
                    )}
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                    <IslamicStarEmblem className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>

            {showSearch && (
              <div className="relative z-10 p-3 bg-[var(--bg-elevated)]/55 border-b border-[var(--border-subtle)] shrink-0">
                <div className="relative">
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="w-full min-h-[44px] pl-9 pr-10 py-2 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-primary)] text-right"
                    autoFocus
                  />
                  <svg viewBox="0 0 24 24" className="w-4 h-4 text-[var(--ink-muted)] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--ink-muted)] hover:text-[var(--accent-primary)]"
                      aria-label="مسح البحث"
                    >
                      <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M18 6L6 18M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div
              ref={scrollBodyRef}
              className="relative z-10 flex-1 overflow-y-auto overscroll-contain touch-pan-y p-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] space-y-1.5 no-scrollbar"
            >
              {filteredOptions.length === 0 ? (
                <div className="py-10 text-center text-xs text-[var(--ink-muted)]">
                  لا توجد نتائج مطابقة للبحث
                </div>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        onChange(opt.value);
                        triggerAnimatedClose();
                      }}
                      className={`w-full min-h-[48px] px-3.5 py-2.5 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-3 text-right active:scale-[0.99] cursor-pointer ${
                        isSelected
                          ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)] shadow-sm'
                          : 'bg-[var(--bg-surface)] text-[var(--ink-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-gold)]'
                      }`}
                    >
                      <div className="flex items-center gap-2 shrink-0">
                        {isSelected ? (
                          <span className="w-6 h-6 rounded-full bg-[var(--accent-gold)] text-white flex items-center justify-center">
                            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M5 13l4 4L19 7" />
                            </svg>
                          </span>
                        ) : (
                          <span className="w-6 h-6 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]" />
                        )}
                      </div>

                      <div className="flex-1 text-right min-w-0">
                        <div className={`text-xs sm:text-sm font-bold leading-relaxed ${isSelected ? 'text-white' : 'text-[var(--ink-primary)]'}`}>
                          {toArabicDigits(opt.label)}
                        </div>
                        {(opt.subtitle || opt.badge) && (
                          <div className={`text-[11px] mt-0.5 flex items-center justify-end gap-1.5 ${isSelected ? 'text-amber-100/90' : 'text-[var(--ink-muted)]'}`}>
                            {opt.subtitle && <span>{toArabicDigits(opt.subtitle)}</span>}
                            {opt.subtitle && opt.badge && <span aria-hidden="true">·</span>}
                            {opt.badge && <span className="font-naskh tabular-nums font-bold">{toArabicDigits(opt.badge)}</span>}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
