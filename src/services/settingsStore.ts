import type { SettingsState, ThemeId } from '../types';
import { setGlobalDigitsMode } from '../utils/arabicNumbers';

const SETTINGS_STORAGE_KEY = 'fareed_app_settings_v2';
const LEGACY_KEYS = {
  theme: 'fareed_theme',
  fontSize: 'fareed_font_size',
  readingMode: 'fareed_reading_mode',
  playbackRate: 'fareed_playback_rate',
  volume: 'fareed_volume',
  repeatOne: 'fareed_repeat_one',
};

export const DEFAULT_SETTINGS: SettingsState = {
  version: 2,
  theme: 'dawn_manuscript',
  fontSizeScale: 1,
  readingMode: 'mushaf',
  digitsMode: 'arabic',
  hapticsEnabled: true,
  masbahaSoundEnabled: false,
  syncOffsetMs: 0,
  tapReactionLatencyMs: 140,
  downloadWifiOnly: false,
  notifNewRecitations: false,
  notifAdhan: false,
  notifAzkarMorning: false,
  notifAzkarEvening: false,
  autoPlayNextSurah: true,
  autoScrollToAyah: true,
  playbackRate: 1,
  volume: 1,
  repeatOne: false,
  introShortAfterFirst: true,
};

function mapLegacyTheme(raw: string | null): ThemeId {
  if (raw === 'dark' || raw === 'mihrab_night') return 'mihrab_night';
  if (raw === 'emerald_garden') return 'emerald_garden';
  if (raw === 'living_horizon') return 'living_horizon';
  return 'dawn_manuscript';
}

export function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SettingsState>;
      const merged: SettingsState = {
        ...DEFAULT_SETTINGS,
        ...parsed,
        version: 2,
        syncOffsetMs: clampNumber(parsed.syncOffsetMs ?? 0, -500, 500),
        tapReactionLatencyMs: clampNumber(parsed.tapReactionLatencyMs ?? 140, 0, 350),
        fontSizeScale: clampNumber(parsed.fontSizeScale ?? 1, 0.85, 1.45),
        playbackRate: clampNumber(parsed.playbackRate ?? 1, 0.5, 2.0),
        volume: clampNumber(parsed.volume ?? 1, 0, 1),
      };
      setGlobalDigitsMode(merged.digitsMode);
      return merged;
    }

    // One-time migration from legacy v1 keys
    const legacyFontSize = Number(localStorage.getItem(LEGACY_KEYS.fontSize));
    const migrated: SettingsState = {
      ...DEFAULT_SETTINGS,
      theme: mapLegacyTheme(localStorage.getItem(LEGACY_KEYS.theme)),
      fontSizeScale:
        Number.isFinite(legacyFontSize) && legacyFontSize >= 0.85 && legacyFontSize <= 1.45
          ? legacyFontSize
          : 1,
      readingMode:
        localStorage.getItem(LEGACY_KEYS.readingMode) === 'ayah' ? 'ayah' : 'mushaf',
      playbackRate: clampNumber(Number(localStorage.getItem(LEGACY_KEYS.playbackRate) || 1), 0.5, 2),
      volume: clampNumber(Number(localStorage.getItem(LEGACY_KEYS.volume) || 1), 0, 1),
      repeatOne: localStorage.getItem(LEGACY_KEYS.repeatOne) === 'true',
    };
    saveSettings(migrated);
    setGlobalDigitsMode(migrated.digitsMode);
    return migrated;
  } catch {
    setGlobalDigitsMode(DEFAULT_SETTINGS.digitsMode);
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(next: SettingsState): SettingsState {
  const sanitized: SettingsState = {
    ...DEFAULT_SETTINGS,
    ...next,
    version: 2,
    syncOffsetMs: clampNumber(next.syncOffsetMs, -500, 500),
    tapReactionLatencyMs: clampNumber(next.tapReactionLatencyMs, 0, 350),
    fontSizeScale: clampNumber(next.fontSizeScale, 0.85, 1.45),
    playbackRate: clampNumber(next.playbackRate, 0.5, 2.0),
    volume: clampNumber(next.volume, 0, 1),
  };
  setGlobalDigitsMode(sanitized.digitsMode);
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
  return sanitized;
}

function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.min(max, Math.max(min, val));
}
