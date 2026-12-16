import React from 'react';
import type { ReciterProfile, UserProfile } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { ReciterPortrait } from './ReciterPortrait';
import { DiwanCrownIcon, MihrabArchIcon } from './IslamicIcons';
import { isNativePlatform } from '../platform';

interface HeaderProps {
  reciterProfile: ReciterProfile;
  user: UserProfile | null;
  onOpenAuth: () => void;
  onOpenLogoutFlow: () => void;
  onNavigateMihrab: () => void;
  onNavigateDiwan: () => void;
  onNavigateHome: () => void;
  showBack?: boolean;
  onBack?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  reciterProfile,
  user,
  onOpenAuth,
  onOpenLogoutFlow,
  onNavigateMihrab,
  onNavigateDiwan,
  onNavigateHome,
  showBack = false,
  onBack,
}) => {
  const isOwner = user?.role === 'owner';
  const isReader = user?.role === 'reader';
  const showInstall = !isNativePlatform();

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-glass)] backdrop-blur-md border-b border-[var(--border-hairline)] pt-safe">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2">
        {/* Right: Back Button + Brand/Reciter */}
        <div className="flex items-center gap-2 min-w-0">
          {showBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="الرجوع"
              className="min-w-[40px] min-h-[40px] px-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] text-[var(--accent-primary)] text-xs font-bold flex items-center gap-1 transition cursor-pointer active:scale-95 shrink-0"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 18l6-6-6-6" />
              </svg>
              <span className="hidden sm:inline">رجوع</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNavigateHome}
            className="flex items-center gap-2.5 min-w-0 text-right cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-2xl overflow-hidden border border-[var(--accent-gold)]/70 shrink-0 shadow-xs">
              <ReciterPortrait
                src={reciterProfile.avatarUrl}
                alt={reciterProfile.name}
                size="sm"
                className="w-full h-full"
              />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold font-naskh text-[var(--accent-primary)] truncate leading-tight">
                {reciterProfile.name || 'القارئ فريد حسين'}
              </h1>
              <p className="text-[10.5px] text-[var(--ink-muted)] truncate leading-tight">
                رواية حفص عن عاصم
              </p>
            </div>
          </button>
        </div>

        {/* Left Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          {showInstall && <PWAInstallButton variant="badge" />}

          {(isOwner || isReader) && (
            <button
              type="button"
              onClick={onNavigateMihrab}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] transition cursor-pointer"
              title="استوديو المحراب"
            >
              <MihrabArchIcon className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>المحراب</span>
            </button>
          )}

          {isOwner && (
            <button
              type="button"
              onClick={onNavigateDiwan}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] text-xs font-bold text-[var(--accent-primary)] transition cursor-pointer"
              title="لوحة الديوان"
            >
              <DiwanCrownIcon className="w-4 h-4 text-[var(--accent-gold)]" />
              <span>الديوان</span>
            </button>
          )}

          {user ? (
            <button
              type="button"
              onClick={onOpenLogoutFlow}
              className="min-h-[38px] px-2.5 sm:px-3 py-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] flex items-center gap-1.5 text-xs font-bold text-[var(--ink-primary)] transition cursor-pointer active:scale-95"
              title="حسابي"
            >
              <span className="w-6 h-6 rounded-lg bg-[var(--accent-primary)] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                {(user.displayName || user.email || 'م').charAt(0)}
              </span>
              <span className="hidden xs:inline max-w-[84px] truncate">
                {user.displayName || 'حسابي'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-bold text-[var(--accent-primary)] flex items-center gap-1.5 transition cursor-pointer active:scale-95"
            >
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 text-[var(--accent-gold)]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                <polyline points="10 17 15 12 10 7" />
                <line x1="15" y1="12" x2="3" y2="12" />
              </svg>
              <span>دخول</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
