import React from 'react';
import type { AppMakerConfig, AppTab, UserRole } from '../types';
import {
  PlayMihrabIcon,
  IlluminatedMushafIcon,
  DomeMinaretIcon,
  IslamicStarEmblem,
  OrnamentalGridIcon,
  DiwanCrownIcon,
  MihrabArchIcon,
  AstrolabeSettingsIcon,
} from './IslamicIcons';
import { triggerHaptic } from '../platform';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  userRole: UserRole;
  makerConfig: AppMakerConfig;
  hapticsEnabled?: boolean;
}

interface PrimaryNavItem {
  id: AppTab;
  label: string;
  renderIcon: (cls: string) => React.ReactNode;
}

const PRIMARY_TABS: PrimaryNavItem[] = [
  { id: 'player', label: 'الرئيسية', renderIcon: (c) => <PlayMihrabIcon className={c} /> },
  { id: 'surahs', label: 'المصحف', renderIcon: (c) => <IlluminatedMushafIcon className={c} /> },
  { id: 'prayer', label: 'المواقيت', renderIcon: (c) => <DomeMinaretIcon className={c} /> },
  { id: 'azkar', label: 'حصن المسلم', renderIcon: (c) => <IslamicStarEmblem className={c} /> },
  { id: 'more', label: 'المزيد', renderIcon: (c) => <OrnamentalGridIcon className={c} /> },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelectTab,
  userRole,
  makerConfig,
  hapticsEnabled = true,
}) => {
  // Determine which primary slot owns secondary screens
  const resolvedPrimaryIndex = PRIMARY_TABS.findIndex((t) => {
    if (t.id === activeTab) return true;
    if (
      t.id === 'more' &&
      ['masbaha', 'about', 'settings', 'mihrab', 'diwan'].includes(activeTab)
    ) {
      return true;
    }
    return false;
  });
  const activeIdx = resolvedPrimaryIndex >= 0 ? resolvedPrimaryIndex : 0;

  const handleSelect = (tab: AppTab) => {
    triggerHaptic('light', hapticsEnabled);
    onSelectTab(tab);
  };

  return (
    <>
      {/* 1. Mobile & Tablet: Gliding Mihrab Arch Navigation Bar */}
      <nav
        aria-label="التنقل الرئيسي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 px-2 sm:px-6 pb-safe pointer-events-none"
      >
        <div className="pointer-events-auto max-w-xl mx-auto mb-1 sm:mb-3 relative rounded-[26px] bg-[var(--bg-glass)] backdrop-blur-md border border-[var(--border-hairline)] shadow-[0_-8px_32px_rgba(18,12,8,0.14)] overflow-visible">
          {/* Gliding Pointed Mihrab Cutout Indicator (GPU transform only; RTL tracks right-to-left) */}
          <div
            aria-hidden="true"
            style={{
              width: `${100 / PRIMARY_TABS.length}%`,
              transform: `translate3d(${-activeIdx * 100}%, 0, 0)`,
            }}
            className="pointer-events-none absolute top-0 bottom-0 right-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] px-1 py-1"
          >
            <div className="w-full h-full relative rounded-2xl bg-[var(--hero-badge-bg)] border border-[var(--border-hairline)] flex items-start justify-center">
              {/* Top Pointed Mihrab Crown */}
              <svg
                viewBox="0 0 64 14"
                className="w-12 h-3 -mt-2 text-[var(--accent-gold)]"
                fill="none"
              >
                <path
                  d="M4 13 C18 12, 26 4, 32 1 C38 4, 46 12, 60 13"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="var(--bg-surface)"
                />
                <circle cx="32" cy="6" r="2" fill="var(--accent-primary)" />
              </svg>
            </div>
          </div>

          {/* 5 Equal-Width Touch Targets (>= 52px height) */}
          <div className="relative z-10 grid grid-cols-5 items-center py-1.5">
            {PRIMARY_TABS.map((tab, idx) => {
              const isActive = idx === activeIdx;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelect(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[54px] flex flex-col items-center justify-center gap-1 px-1 transition-colors cursor-pointer select-none ${
                    isActive
                      ? 'text-[var(--accent-primary)] font-extrabold'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] font-medium'
                  }`}
                >
                  <span
                    className={`transition-transform duration-200 ${
                      isActive ? '-translate-y-0.5 scale-105 text-[var(--accent-primary)]' : ''
                    }`}
                  >
                    {tab.renderIcon('w-5 h-5')}
                  </span>
                  <span className="text-[11px] leading-none whitespace-nowrap">
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {/* 2. Desktop (>= 1024px): Illuminated RTL Right-Hand Navigation Rail */}
      <aside
        aria-label="شريط التنقل المكتبي"
        className="hidden lg:flex fixed top-0 right-0 bottom-0 w-64 z-30 flex-col justify-between bg-[var(--bg-surface)] border-l border-[var(--border-hairline)] pt-20 pb-6 px-4 select-none"
      >
        <div className="space-y-6">
          <div className="space-y-1.5">
            <p className="px-3 text-[11px] font-bold text-[var(--ink-muted)]">الأقسام الرئيسية</p>
            {PRIMARY_TABS.map((tab) => {
              const isActive =
                tab.id === activeTab ||
                (tab.id === 'more' && ['masbaha', 'about'].includes(activeTab));
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelect(tab.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-2xl flex items-center gap-3 text-right transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[var(--accent-primary)] text-white shadow-sm font-bold'
                      : 'text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] font-medium'
                  }`}
                >
                  <span className={isActive ? 'text-[var(--accent-gold-soft)]' : 'text-[var(--accent-gold)]'}>
                    {tab.renderIcon('w-5 h-5')}
                  </span>
                  <span className="text-sm">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Secondary Links */}
          <div className="space-y-1.5 pt-4 border-t border-[var(--border-subtle)]">
            <p className="px-3 text-[11px] font-bold text-[var(--ink-muted)]">أدوات وإعدادات</p>
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl flex items-center gap-3 text-right transition cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[var(--accent-primary)] text-white font-bold'
                  : 'text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] text-sm font-medium'
              }`}
            >
              <AstrolabeSettingsIcon className="w-5 h-5 text-[var(--accent-gold)]" />
              <span className="text-sm">الإعدادات</span>
            </button>

            {(userRole === 'owner' || userRole === 'reader') && (
              <button
                type="button"
                onClick={() => handleSelect('mihrab')}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl flex items-center gap-3 text-right transition cursor-pointer ${
                  activeTab === 'mihrab'
                    ? 'bg-[var(--accent-primary)] text-white font-bold'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] text-sm font-medium'
                }`}
              >
                <MihrabArchIcon className="w-5 h-5 text-[var(--accent-gold)]" />
                <span className="text-sm">محراب القارئ</span>
              </button>
            )}

            {userRole === 'owner' && (
              <button
                type="button"
                onClick={() => handleSelect('diwan')}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-2xl flex items-center gap-3 text-right transition cursor-pointer ${
                  activeTab === 'diwan'
                    ? 'bg-[var(--accent-primary)] text-white font-bold'
                    : 'text-[var(--ink-primary)] hover:bg-[var(--bg-elevated)] text-sm font-medium'
                }`}
              >
                <DiwanCrownIcon className="w-5 h-5 text-[var(--accent-gold)]" />
                <span className="text-sm">الديوان والإدارة</span>
              </button>
            )}
          </div>
        </div>

        {/* Bottom Maker Credit on Desktop Rail */}
        <div className="pt-4 border-t border-[var(--border-subtle)] text-center space-y-1">
          <p className="font-kufi text-xs font-bold text-[var(--accent-primary)]">
            {makerConfig.makerTitle}
          </p>
          <p className="text-[10.5px] text-[var(--ink-muted)]">{makerConfig.copyrightText}</p>
        </div>
      </aside>
    </>
  );
};
