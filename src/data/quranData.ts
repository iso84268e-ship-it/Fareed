import type { QuranVerse, SurahMeta } from '../types';
import surahsMetaRaw from './quran/surahs-meta.json';

export const QURAN_VERSION = 'hafs-kufi-uthmani-1.0.0';
export const TOTAL_QURAN_SURAHS = 114;
export const TOTAL_QURAN_AYAHS = 6236;
export const BASMALAH_TEXT = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';

export const SURAHS_META: SurahMeta[] = surahsMetaRaw as SurahMeta[];

interface CompactVerse {
  id: number;
  text: string;
  p: number;
  j: number;
  q: number;
  s?: number;
}

interface QuranBundlePayload {
  version: string;
  surahCount: number;
  ayahCount: number;
  sha256: string;
  surahs: Record<string, CompactVerse[]>;
}

let cachedBundle: QuranBundlePayload | null = null;
let bundlePromise: Promise<QuranBundlePayload> | null = null;
const surahVerseCache = new Map<number, QuranVerse[]>();

export function tokenizeQuranVerse(text: string): string[] {
  return text
    .trim()
    .split(/\s+/)
    .filter((token) => token.length > 0 && !/^[\u06DD\u06DE\u06E9]$/.test(token));
}

export async function loadQuranBundle(): Promise<QuranBundlePayload> {
  if (cachedBundle) return cachedBundle;
  if (!bundlePromise) {
    bundlePromise = import('./quran/quran-uthmani.json').then((mod) => {
      cachedBundle = (mod.default ?? mod) as QuranBundlePayload;
      return cachedBundle;
    });
  }
  return bundlePromise;
}

export function getSurahMeta(surahNumber: number): SurahMeta {
  return SURAHS_META.find((s) => s.number === surahNumber) || SURAHS_META[0];
}

export async function getSurahVerses(surahNumber: number): Promise<QuranVerse[]> {
  const cached = surahVerseCache.get(surahNumber);
  if (cached) return cached;

  const bundle = await loadQuranBundle();
  const compact = bundle.surahs[String(surahNumber)];
  if (!compact) {
    throw new Error(`Surah ${surahNumber} not found in verified local Quran bundle`);
  }

  const verses: QuranVerse[] = compact.map((v) => ({
    id: v.id,
    text: v.text,
    page: v.p,
    juz: v.j,
    hizbQuarter: v.q,
    sajdah: Boolean(v.s),
    words: tokenizeQuranVerse(v.text),
  }));

  surahVerseCache.set(surahNumber, verses);
  return verses;
}

export async function getSurahVersesSyncSafe(
  surahNumber: number
): Promise<{ meta: SurahMeta; verses: QuranVerse[] }> {
  const meta = getSurahMeta(surahNumber);
  const verses = await getSurahVerses(surahNumber);
  return { meta, verses };
}
