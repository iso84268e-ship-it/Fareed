import React from 'react';
import type { MakerPlatform } from '../types';

export interface IslamicIconProps {
  className?: string;
}

/** 8-pointed Rub el Hizb geometric star emblem with central rosette */
export const IslamicStarEmblem: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="11" y="11" width="26" height="26" rx="2.5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.06" />
    <rect x="11" y="11" width="26" height="26" rx="2.5" transform="rotate(45 24 24)" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.06" />
    <circle cx="24" cy="24" r="6.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M24 19.5L26.2 24L24 28.5L21.8 24L24 19.5Z" fill="currentColor" fillOpacity="0.85" />
  </svg>
);

/** Illuminated Open Quran on a classic Rahle stand */
export const IlluminatedMushafIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M7 13C12 11 19 12 24 16C29 12 36 11 41 13V33C36 31 29 32 24 36C19 32 12 31 7 33V13Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.08" />
    <path d="M24 16V36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M11.5 18.5C14.5 18 17.5 18.5 19.5 19.8M11.5 23C14.5 22.5 17.5 23 19.5 24.3M11.5 27.5C14.5 27 17.5 27.5 19.5 28.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.7" />
    <path d="M36.5 18.5C33.5 18 30.5 18.5 28.5 19.8M36.5 23C33.5 22.5 30.5 23 28.5 24.3M36.5 27.5C33.5 27 30.5 27.5 28.5 28.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.7" />
    <path d="M16 36L24 41L32 36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M24 36V42" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </svg>
);

/** Pointed Islamic Mihrab Arch with hanging Fanous lantern */
export const MihrabArchIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M10 41V22C10 14.5 16 9 24 6C32 9 38 14.5 38 22V41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="currentColor" fillOpacity="0.06" />
    <path d="M15 41V23.5C15 18 19 14 24 11.8C29 14 33 18 33 23.5V41" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.65" />
    <line x1="24" y1="12" x2="24" y2="18.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <path d="M20.5 22L24 18.5L27.5 22L26 28.5H22L20.5 22Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" fill="currentColor" fillOpacity="0.18" />
    <line x1="8" y1="41" x2="40" y2="41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Mosque Dome & Minaret Silhouette with Crescent Finial */
export const DomeMinaretIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M24 6C24 6 25.5 7.5 25.5 8.8C25.5 9.8 24.8 10.5 24 10.5C23.2 10.5 22.5 9.8 22.5 8.8C22.5 7.5 24 6 24 6Z" fill="currentColor" />
    <line x1="24" y1="10.5" x2="24" y2="13.5" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M12 27C12 20 17 14 24 13.5C31 14 36 20 36 27H12Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.1" />
    <path d="M10 27H38V41H10V27Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M20 41V34C20 31.8 21.8 30 24 30C26.2 30 28 31.8 28 34V41" stroke="currentColor" strokeWidth="1.75" />
    <path d="M40 41V19L42 15L44 19V41" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" />
    <line x1="6" y1="41" x2="45" y2="41" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Curved Tasbeeh Rosary Beads with ornate Imam bead & tassel */
export const TasbeehBeadsIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <circle cx="24" cy="10" r="3" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.14" />
    <circle cx="15.5" cy="13.5" r="2.8" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.1" />
    <circle cx="32.5" cy="13.5" r="2.8" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.1" />
    <circle cx="11.5" cy="21.5" r="2.8" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.1" />
    <circle cx="36.5" cy="21.5" r="2.8" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.1" />
    <circle cx="15.5" cy="29.5" r="2.8" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.1" />
    <circle cx="32.5" cy="29.5" r="2.8" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.1" />
    <path d="M24 31.5L26.8 35.5L24 39.5L21.2 35.5L24 31.5Z" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.22" />
    <path d="M24 39.5V43.5M21.5 43L24 39.5L26.5 43" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

/** Illuminated Parchment Scroll & Seal for Verse Sharing */
export const ScrollShareEmblem: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M12 10H33C35.8 10 38 12.2 38 15V33C38 35.8 35.8 38 33 38H14C11.2 38 9 35.8 9 33V13C9 11.3 10.3 10 12 10Z" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.06" />
    <path d="M16 18H31M16 24H27" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="30" cy="31" r="4.5" stroke="currentColor" strokeWidth="1.75" fill="currentColor" fillOpacity="0.16" />
    <path d="M28.5 31L29.6 32.1L31.8 29.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/** Hilal Crescent & Hanging Star for Sleep Timer / Night Peace */
export const CrescentLanternIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M31.5 33.5C25.2 33.5 20 28.3 20 22C20 17.5 22.6 13.6 26.4 11.7C25.2 11.3 23.9 11 22.5 11C15.6 11 10 16.6 10 23.5C10 30.4 15.6 36 22.5 36C27.2 36 31.3 33.4 33.4 29.6C32.8 32 32.2 33.5 31.5 33.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.12" />
    <path d="M34 12L35.5 15.5L39 17L35.5 18.5L34 22L32.5 18.5L29 17L32.5 15.5L34 12Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" fill="currentColor" fillOpacity="0.3" />
  </svg>
);

/** Acoustic Mihrab Arch with harmonic bars */
export const SoundWaveArchIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M11 36V23C11 15.8 16.8 10 24 10C31.2 10 37 15.8 37 23V36" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.45" />
    <line x1="17" y1="24" x2="17" y2="33" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="21.5" y1="19" x2="21.5" y2="35" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="26.5" y1="17" x2="26.5" y2="35" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="31" y1="22" x2="31" y2="33" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    <line x1="9" y1="38" x2="39" y2="38" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Royal Octagonal Seal Emblem for Dialog Headers */
export const NobleSealIcon: React.FC<
  IslamicIconProps & { variant?: 'gold' | 'warning' | 'danger' }
> = ({ className = 'w-6 h-6', variant = 'gold' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <polygon points="17,7 31,7 41,17 41,31 31,41 17,41 7,31 7,17" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.09" />
    <polygon points="19,11 29,11 37,19 37,29 29,37 19,37 11,29 11,19" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.45" strokeLinejoin="round" />
    {variant === 'danger' || variant === 'warning' ? (
      <>
        <line x1="24" y1="17" x2="24" y2="26" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="24" cy="31" r="1.5" fill="currentColor" />
      </>
    ) : (
      <path d="M24 16L26.5 21.5L32 24L26.5 26.5L24 32L21.5 26.5L16 24L21.5 21.5L24 16Z" stroke="currentColor" strokeWidth="1.75" strokeLinejoin="round" fill="currentColor" fillOpacity="0.28" />
    )}
  </svg>
);

/** Octagonal Medallion Play Icon for Primary Tab & Player */
export const PlayMihrabIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <polygon points="16,7 32,7 41,16 41,32 32,41 16,41 7,32 7,16" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.08" />
    <circle cx="24" cy="24" r="11.5" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.45" />
    <path d="M20.5 17.5L31 24L20.5 30.5V17.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="currentColor" fillOpacity="0.24" />
  </svg>
);

/** Geometric 4-Tile Arabesque Mosaic Icon for More/Services Tab */
export const OrnamentalGridIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <rect x="9" y="9" width="12" height="12" rx="3.5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.09" />
    <rect x="27" y="9" width="12" height="12" rx="3.5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.09" />
    <rect x="9" y="27" width="12" height="12" rx="3.5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.09" />
    <path d="M33 27L35.2 31.2L39.5 33L35.2 34.8L33 39L30.8 34.8L26.5 33L30.8 31.2L33 27Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" fill="currentColor" fillOpacity="0.22" />
  </svg>
);

/** Bespoke Studio Microphone & Arch Icon for Uploading Recitations */
export const AudioUploadArchIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M11 39V22C11 14.5 16.8 9 24 9C31.2 9 37 14.5 37 22V39" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.4" strokeLinecap="round" />
    <path d="M24 31V17" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M18 22.5L24 16.5L30 22.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M15 35.5H33" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Illuminated Fanous Bell Icon for Notifications */
export const BellLanternIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <circle cx="24" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.8" />
    <path d="M15 28C15 19 18.5 14 24 14C29.5 14 33 19 33 28L36 33H12L15 28Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.1" />
    <path d="M20.5 36.5C21.3 38.2 22.5 39 24 39C25.5 39 26.7 38.2 27.5 36.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <path d="M24 19V25" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.55" />
  </svg>
);

/** Ornamental Reciter Medallion Seal */
export const ReciterPortraitSealIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <circle cx="24" cy="24" r="16.5" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.45" />
    <circle cx="24" cy="19" r="5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.12" />
    <path d="M14.5 34.5C16.2 29.8 19.8 27.5 24 27.5C28.2 27.5 31.8 29.8 33.5 34.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Starburst Crescent Analytics Emblem */
export const AnalyticsCrescentIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M10 38H38" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    <rect x="13" y="25" width="5.5" height="13" rx="2" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.14" />
    <rect x="21.25" y="18" width="5.5" height="20" rx="2" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.2" />
    <rect x="29.5" y="12" width="5.5" height="26" rx="2" stroke="currentColor" strokeWidth="1.8" fill="currentColor" fillOpacity="0.28" />
    <path d="M15.5 14L17 16.5L19.5 18L17 19.5L15.5 22L14 19.5L11.5 18L14 16.5L15.5 14Z" fill="currentColor" fillOpacity="0.7" />
  </svg>
);

/** Illuminated Diwan Crown & Pen Nib for Owner Workspace */
export const DiwanCrownIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <path d="M10 35H38L41 19L31 25L24 13L17 25L7 19L10 35Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" fill="currentColor" fillOpacity="0.1" />
    <circle cx="24" cy="9" r="2" fill="currentColor" />
    <circle cx="7" cy="15.5" r="1.8" fill="currentColor" />
    <circle cx="41" cy="15.5" r="1.8" fill="currentColor" />
    <path d="M13 39H35" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** Settings Astrolabe / Gear with 8-pointed core */
export const AstrolabeSettingsIcon: React.FC<IslamicIconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
    <circle cx="24" cy="24" r="13.5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.06" />
    <circle cx="24" cy="24" r="5" stroke="currentColor" strokeWidth="2" fill="currentColor" fillOpacity="0.18" />
    <path d="M24 6V10.5M24 37.5V42M6 24H10.5M37.5 24H42M11.3 11.3L14.5 14.5M33.5 33.5L36.7 36.7M36.7 11.3L33.5 14.5M14.5 33.5L11.3 36.7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

/** Bespoke Ayah Separator Rosette (۝ style) */
export const AyahEndRosette: React.FC<{ numberText: string; active?: boolean }> = ({
  numberText,
  active = false,
}) => (
  <span
    className={`inline-flex items-center justify-center relative align-middle mx-1.5 select-none ${
      active ? 'text-[var(--accent-primary)] scale-110' : 'text-[var(--accent-gold)]'
    } transition-transform duration-150`}
  >
    <svg viewBox="0 0 36 36" className="w-[1.65em] h-[1.65em]" fill="none" aria-hidden="true">
      <circle cx="18" cy="18" r="14" stroke="currentColor" strokeWidth="1.4" fill="currentColor" fillOpacity={active ? '0.18' : '0.07'} />
      <circle cx="18" cy="18" r="10.8" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.55" />
      <circle cx="18" cy="3.5" r="1.3" fill="currentColor" />
      <circle cx="18" cy="32.5" r="1.3" fill="currentColor" />
    </svg>
    <span className="absolute inset-0 flex items-center justify-center text-[0.52em] font-bold font-naskh tabular-nums text-[var(--ink-primary)] pt-[0.06em]">
      {numberText}
    </span>
  </span>
);

/** Handcrafted Islamic Corner Flourish for Ornamental Cartouches & Cards */
export const IslamicCornerFlourish: React.FC<IslamicIconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M3 14V5.5C3 4.1 4.1 3 5.5 3H14" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
    <path d="M6.5 10V6.5H10" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeOpacity="0.6" />
    <circle cx="6.5" cy="6.5" r="1.1" fill="currentColor" />
  </svg>
);

/** Ornamental Calligraphic Numeral Cartouche */
export const OrnateNumeral: React.FC<{
  value: React.ReactNode;
  className?: string;
  accent?: 'terracotta' | 'gold' | 'light';
}> = ({ value, className = '', accent = 'terracotta' }) => {
  const starColor = accent === 'light' ? 'text-[var(--accent-gold-soft)]' : 'text-[var(--accent-gold)]';
  return (
    <span className={`inline-flex items-center justify-center gap-1.5 font-naskh tabular-nums ${className}`}>
      <svg viewBox="0 0 16 16" fill="none" className={`w-3 h-3 shrink-0 ${starColor}`} aria-hidden="true">
        <path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" fill="currentColor" fillOpacity="0.82" />
      </svg>
      <span className="tracking-tight">{value}</span>
      <svg viewBox="0 0 16 16" fill="none" className={`w-3 h-3 shrink-0 ${starColor}`} aria-hidden="true">
        <path d="M8 1L9.6 6.4L15 8L9.6 9.6L8 15L6.4 9.6L1 8L6.4 6.4L8 1Z" fill="currentColor" fillOpacity="0.82" />
      </svg>
    </span>
  );
};

/** Continuous Islamic geometric rosette frieze */
export const GeometricArabesqueFrieze: React.FC<IslamicIconProps> = ({ className = 'w-full h-5' }) => (
  <svg viewBox="0 0 360 20" preserveAspectRatio="none" fill="none" className={className} aria-hidden="true">
    <defs>
      <pattern id="islamic-frieze-tile" width="36" height="20" patternUnits="userSpaceOnUse">
        <path d="M0 10L9 2L18 10L27 2L36 10L27 18L18 10L9 18L0 10Z" stroke="currentColor" strokeWidth="1.15" strokeOpacity="0.55" />
        <polygon points="18,4 21,7 24,10 21,13 18,16 15,13 12,10 15,7" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.7" />
        <circle cx="18" cy="10" r="1.6" fill="currentColor" fillOpacity="0.75" />
      </pattern>
    </defs>
    <rect x="0" y="0" width="360" height="20" fill="url(#islamic-frieze-tile)" />
  </svg>
);

/** Dedicated Brand-Accurate Platform Icons for Maker & Reciter Channels */
export const MakerPlatformIcon: React.FC<{ platform: MakerPlatform; className?: string }> = ({
  platform,
  className = 'w-5 h-5',
}) => {
  switch (platform) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="2.5" y="5.5" width="19" height="13" rx="4" stroke="currentColor" strokeWidth="1.8" />
          <path d="M10 9.5L15 12L10 14.5V9.5Z" fill="currentColor" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M21 4L3 11.2L9.4 13.5L17.2 7.8L11.8 14.5L18.4 19L21 4Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3.5C7.3 3.5 3.5 7.2 3.5 11.8C3.5 13.4 4 15 4.8 16.3L3.6 20.4L7.9 19.2C9.1 19.8 10.5 20.2 12 20.2C16.7 20.2 20.5 16.4 20.5 11.8C20.5 7.2 16.7 3.5 12 3.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9.5 9.2C9.3 8.8 9 8.8 8.7 8.8C8.4 8.8 7.9 9.1 7.9 9.8C7.9 10.6 8.4 12.1 10 13.7C11.6 15.3 13.2 15.8 14.1 15.8C14.8 15.8 15.2 15.2 15.2 14.8C15.2 14.5 15 14.3 14.6 14.1L13.3 13.5C13 13.4 12.8 13.5 12.6 13.7L12.1 14.2C11.9 14.4 11.6 14.4 11.3 14.2C10.9 14 9.9 13 9.7 12.5C9.5 12.2 9.6 11.9 9.8 11.7L10.2 11.2C10.4 11 10.4 10.7 10.3 10.4L9.5 9.2Z" fill="currentColor" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3.8" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="17" cy="7" r="1" fill="currentColor" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M4.5 4.5L10.8 13.2L4.5 19.5H6.5L11.7 14.4L15.4 19.5H19.5L12.8 10.2L18.6 4.5H16.6L11.9 9.1L8.6 4.5H4.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M14.5 4H12C9.8 4 8.5 5.4 8.5 7.8V10.5H6V13.8H8.5V20.5H12V13.8H14.8L15.3 10.5H12V8.2C12 7.5 12.4 7.1 13.2 7.1H15V4H14.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'github':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3C7 3 3 7.1 3 12.1C3 16.1 5.6 19.5 9.1 20.7C9.6 20.8 9.8 20.5 9.8 20.2V18.4C7.3 19 6.8 17.3 6.8 17.3C6.4 16.3 5.8 16 5.8 16C5 15.4 5.9 15.4 5.9 15.4C6.8 15.5 7.3 16.4 7.3 16.4C8.1 17.8 9.4 17.4 9.9 17.1C10 16.5 10.2 16.1 10.5 15.9C8.5 15.7 6.4 14.9 6.4 11.4C6.4 10.4 6.8 9.6 7.4 8.9C7.3 8.7 7 7.7 7.5 6.4C7.5 6.4 8.3 6.1 10 7.3C10.7 7.1 11.5 7 12.2 7C13 7 13.7 7.1 14.4 7.3C16.1 6.1 16.9 6.4 16.9 6.4C17.4 7.7 17.1 8.7 17 8.9C17.6 9.6 18 10.4 18 11.4C18 14.9 15.9 15.7 13.9 15.9C14.3 16.2 14.6 16.8 14.6 17.7V20.2C14.6 20.5 14.8 20.8 15.3 20.7C18.8 19.5 21.4 16.1 21.4 12.1C21 7.1 17 3 12 3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      );
    case 'email':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="5.5" width="18" height="13" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M4.5 7L12 12.8L19.5 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
          <ellipse cx="12" cy="12" rx="3.8" ry="8.5" stroke="currentColor" strokeWidth="1.5" />
          <line x1="3.5" y1="12" x2="20.5" y2="12" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
  }
};
