import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { WifiOff, Loader2 } from 'lucide-react';
import type {
  AppMakerConfig,
  AppTab,
  Recitation,
  ReciterProfile,
  SettingsState,
  UserProfile,
} from './types';
import {
  DEFAULT_MAKER_CONFIG,
  DEFAULT_RECITER_PROFILE,
  auth,
  ensureUserProfile,
  incrementRecitationListenCount,
  subscribeToMakerConfig,
  subscribeToRecitations,
  subscribeToReciterProfile,
} from './services/firebase';
import { loadSettings, saveSettings } from './services/settingsStore';
import {
  AUDIO_CACHE_UPDATED_EVENT,
  getCachedAudioList,
  getCachedAudioUrl,
} from './services/audioCache';
import { HorizonPhase, getResolvedPrayerTimesFromPrefs } from './services/prayerTimes';
import { SURAHS_META } from './data/quranData';
import { registerNativeBackListener, updateMediaSession } from './platform';
import { SplashScreen } from './components/SplashScreen';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { PlayerScreen } from './components/PlayerScreen';
import { SurahsListScreen } from './components/SurahsListScreen';
import { MoreHubScreen } from './components/MoreHubScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { AuthModal } from './components/AuthModal';
import { LogoutFlowModal } from './components/LogoutFlowModal';
import { LegalModal } from './components/LegalModal';

const PrayerTimesScreen = React.lazy(() =>
  import('./components/PrayerTimesScreen').then((m) => ({ default: m.PrayerTimesScreen }))
);
const AzkarScreen = React.lazy(() =>
  import('./components/AzkarScreen').then((m) => ({ default: m.AzkarScreen }))
);
const MasbahaScreen = React.lazy(() =>
  import('./components/MasbahaScreen').then((m) => ({ default: m.MasbahaScreen }))
);
const AboutReciterScreen = React.lazy(() =>
  import('./components/AboutReciterScreen').then((m) => ({ default: m.AboutReciterScreen }))
);
const MihrabScreen = React.lazy(() =>
  import('./components/MihrabScreen').then((m) => ({ default: m.MihrabScreen }))
);
const DiwanScreen = React.lazy(() =>
  import('./components/DiwanScreen').then((m) => ({ default: m.DiwanScreen }))
);
const SyncTimingModal = React.lazy(() =>
  import('./components/SyncTimingModal').then((m) => ({ default: m.SyncTimingModal }))
);

const DARK_HORIZON_PHASES: HorizonPhase[] = ['fajr_dawn', 'maghrib_dusk', 'isha_night'];

const FavoritesStorageKey = 'fareed_favorite_surahs_v2';
const IntroSeenKey = 'fareed_intro_seen_v2';

function computeInitialHorizonPhase(): HorizonPhase {
  try {
    const { prayerTimes } = getResolvedPrayerTimesFromPrefs('latin');
    return prayerTimes.horizonPhase;
  } catch {
    return 'noon_parchment';
  }
}

export function App() {
  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [horizonPhase, setHorizonPhase] = useState<HorizonPhase>(computeInitialHorizonPhase);

  const [showSplash, setShowSplash] = useState(true);
  const [isRepeatVisit] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(IntroSeenKey));
    } catch {
      return false;
    }
  });

  const [activeTab, setActiveTab] = useState<AppTab>('player');
  const [tabHistory, setTabHistory] = useState<AppTab[]>([]);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [recitations, setRecitations] = useState<Recitation[]>([]);
  const [reciterProfile, setReciterProfile] = useState<ReciterProfile>(DEFAULT_RECITER_PROFILE);
  const [makerConfig, setMakerConfig] = useState<AppMakerConfig>(DEFAULT_MAKER_CONFIG);

  const [selectedSurahNumber, setSelectedSurahNumber] = useState<number>(() => {
    const params = new URLSearchParams(window.location.search);
    const s = Number(params.get('surah'));
    return Number.isInteger(s) && s >= 1 && s <= 114 ? s : 1;
  });
  const [deepLinkAyah, setDeepLinkAyah] = useState<number | null>(() => {
    const params = new URLSearchParams(window.location.search);
    const a = Number(params.get('ayah'));
    return Number.isInteger(a) && a >= 1 ? a : null;
  });

  const [favorites, setFavorites] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(FavoritesStorageKey);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);
  const [syncModalRec, setSyncModalRec] = useState<Recitation | null>(null);

  // Audio Transport State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [resolvedAudioUrl, setResolvedAudioUrl] = useState<string>('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(0);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const pendingAutoPlayRef = useRef(false);
  const pendingSeekSecRef = useRef<number | null>(null);
  const listenedSessionSetRef = useRef<Set<string>>(new Set());

  // Apply theme & Living Horizon attributes to documentElement
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-horizon-phase', horizonPhase);
    const isDark =
      settings.theme === 'mihrab_night' ||
      (settings.theme === 'living_horizon' && DARK_HORIZON_PHASES.includes(horizonPhase));
    root.setAttribute('data-horizon-dark', isDark ? 'true' : 'false');
  }, [settings.theme, horizonPhase]);

  // Periodically refresh horizon phase every 5 minutes when living_horizon active
  useEffect(() => {
    if (settings.theme !== 'living_horizon') return;
    setHorizonPhase(computeInitialHorizonPhase());
    const id = window.setInterval(() => {
      setHorizonPhase(computeInitialHorizonPhase());
    }, 300_000);
    return () => window.clearInterval(id);
  }, [settings.theme]);

  // Online/offline watcher
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  const [downloadedCount, setDownloadedCount] = useState(0);

  // Firebase Subscriptions & Auth
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        const profile = await ensureUserProfile(fbUser);
        setUser(profile);
      } else {
        setUser(null);
      }
    });

    const unsubRecs = subscribeToRecitations(setRecitations);
    const unsubProfile = subscribeToReciterProfile(setReciterProfile);
    const unsubMaker = subscribeToMakerConfig(setMakerConfig);

    return () => {
      unsubAuth();
      unsubRecs();
      unsubProfile();
      unsubMaker();
    };
  }, []);

  const currentRecitation = useMemo(() => {
    return (
      recitations.find((r) => r.surahNumber === selectedSurahNumber && r.status !== 'draft') ||
      null
    );
  }, [recitations, selectedSurahNumber]);

  // Resolve cached audio URL whenever recitation changes
  useEffect(() => {
    let active = true;
    let objUrlToRevoke: string | null = null;

    if (!currentRecitation?.audioUrl) {
      setResolvedAudioUrl('');
      setIsPlaying(false);
      setCurrentTimeSec(0);
      setDurationSec(0);
      return;
    }

    getCachedAudioUrl(currentRecitation.audioUrl).then((url) => {
      if (!active) {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
        return;
      }
      if (url.startsWith('blob:')) objUrlToRevoke = url;
      setResolvedAudioUrl(url);
      setDurationSec(currentRecitation.duration || 0);
    });

    return () => {
      active = false;
      if (objUrlToRevoke) URL.revokeObjectURL(objUrlToRevoke);
    };
  }, [currentRecitation?.id, currentRecitation?.audioUrl]);

  // Sync audio playbackRate & volume
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = settings.playbackRate;
    audio.volume = settings.volume;
  }, [settings.playbackRate, settings.volume]);

  // Auto-play when resolvedAudioUrl finishes loading after surah change
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !resolvedAudioUrl || !pendingAutoPlayRef.current) return;
    pendingAutoPlayRef.current = false;
    audio
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false));
  }, [resolvedAudioUrl]);

  // Sleep Timer Countdown
  useEffect(() => {
    if (!sleepTimerMinutes || sleepTimerMinutes <= 0) return;
    const timeout = window.setTimeout(() => {
      audioRef.current?.pause();
      setIsPlaying(false);
      setSleepTimerMinutes(null);
    }, sleepTimerMinutes * 60_000);
    return () => window.clearTimeout(timeout);
  }, [sleepTimerMinutes]);

  // Count authentic listens once per session after 10s of playback
  useEffect(() => {
    if (!isPlaying || !currentRecitation) return;
    if (currentTimeSec >= 10 && !listenedSessionSetRef.current.has(currentRecitation.id)) {
      listenedSessionSetRef.current.add(currentRecitation.id);
      incrementRecitationListenCount(currentRecitation.id);
    }
  }, [isPlaying, currentTimeSec, currentRecitation]);

  const navigateTab = useCallback(
    (next: AppTab) => {
      if (next === activeTab) return;
      setTabHistory((prev) => [...prev.slice(-15), activeTab]);
      setActiveTab(next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [activeTab]
  );

  const handleBack = useCallback(() => {
    if (tabHistory.length > 0) {
      const prev = tabHistory[tabHistory.length - 1];
      setTabHistory((h) => h.slice(0, -1));
      setActiveTab(prev);
      return true;
    }
    if (activeTab !== 'player') {
      setActiveTab('player');
      return true;
    }
    return false;
  }, [tabHistory, activeTab]);

  // Android Hardware Back & Browser History Back
  useEffect(() => {
    return registerNativeBackListener(handleBack);
  }, [handleBack]);

  const handleUpdateSettings = useCallback((partial: Partial<SettingsState>) => {
    setSettings((prev) => saveSettings({ ...prev, ...partial }));
  }, []);

  const handleToggleFavorite = useCallback((surahNum: number) => {
    setFavorites((prev) => {
      const next = prev.includes(surahNum)
        ? prev.filter((n) => n !== surahNum)
        : [...prev, surahNum];
      try {
        localStorage.setItem(FavoritesStorageKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const handleSelectSurah = useCallback(
    (surahNum: number, autoPlay = false) => {
      setDeepLinkAyah(null);
      if (surahNum !== selectedSurahNumber) {
        setSelectedSurahNumber(surahNum);
        setCurrentTimeSec(0);
      }
      pendingAutoPlayRef.current = autoPlay;
      if (autoPlay && surahNum === selectedSurahNumber && audioRef.current) {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
      navigateTab('player');
    },
    [selectedSurahNumber, navigateTab]
  );

  const handleTogglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !resolvedAudioUrl) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  }, [resolvedAudioUrl]);

  const handleSeekSec = useCallback((sec: number) => {
    const clamped = Math.max(0, sec);
    setCurrentTimeSec(clamped);
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.readyState >= 1) {
      pendingSeekSecRef.current = null;
      audio.currentTime = clamped;
    } else {
      pendingSeekSecRef.current = clamped;
    }
  }, []);

  const handleNextSurah = useCallback(() => {
    const nextNum = selectedSurahNumber >= 114 ? 1 : selectedSurahNumber + 1;
    const hasAudio = recitations.some((r) => r.surahNumber === nextNum && r.status !== 'draft');
    handleSelectSurah(nextNum, hasAudio);
  }, [selectedSurahNumber, recitations, handleSelectSurah]);

  const handlePrevSurah = useCallback(() => {
    const prevNum = selectedSurahNumber <= 1 ? 114 : selectedSurahNumber - 1;
    const hasAudio = recitations.some((r) => r.surahNumber === prevNum && r.status !== 'draft');
    handleSelectSurah(prevNum, hasAudio);
  }, [selectedSurahNumber, recitations, handleSelectSurah]);

  // OS Lockscreen Media Session
  useEffect(() => {
    if (!currentRecitation) return;
    const meta = SURAHS_META.find((s) => s.number === currentRecitation.surahNumber);
    updateMediaSession({
      title: `سورة ${meta?.name || currentRecitation.surahName}`,
      artist: reciterProfile.name,
      album: `القارئ فريد حسين — ${currentRecitation.rewaya}`,
      artworkUrl: `${import.meta.env.BASE_URL || '/'}app-icon-512.png`,
      isPlaying,
      durationSec,
      currentSec: currentTimeSec,
      playbackRate: settings.playbackRate,
      onPlay: () => {
        audioRef.current?.play().catch(() => {});
        setIsPlaying(true);
      },
      onPause: () => {
        audioRef.current?.pause();
        setIsPlaying(false);
      },
      onPrev: handlePrevSurah,
      onNext: handleNextSurah,
      onSeekTo: handleSeekSec,
    });
  }, [
    currentRecitation,
    reciterProfile.name,
    isPlaying,
    durationSec,
    currentTimeSec,
    settings.playbackRate,
    handlePrevSurah,
    handleNextSurah,
    handleSeekSec,
  ]);

  useEffect(() => {
    let active = true;
    const urls = Array.from(
      new Set(
        recitations
          .filter((r) => r.status !== 'draft' && r.audioUrl)
          .map((r) => r.audioUrl)
      )
    );

    const refreshCachedCount = () => {
      if (urls.length === 0) {
        if (active) setDownloadedCount(0);
        return;
      }
      getCachedAudioList(urls)
        .then((map) => {
          if (!active) return;
          const count = Object.values(map).filter(Boolean).length;
          setDownloadedCount(count);
        })
        .catch(() => {});
    };

    refreshCachedCount();
    window.addEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshCachedCount);
    return () => {
      active = false;
      window.removeEventListener(AUDIO_CACHE_UPDATED_EVENT, refreshCachedCount);
    };
  }, [recitations]);

  return (
    <div dir="rtl" className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] bg-manuscript-grid">
      {/* Global Persistent Audio Element */}
      <audio
        ref={audioRef}
        src={resolvedAudioUrl || undefined}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTimeSec(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDurationSec(d);
          if (pendingSeekSecRef.current !== null) {
            const target = pendingSeekSecRef.current;
            pendingSeekSecRef.current = null;
            e.currentTarget.currentTime = target;
          }
        }}
        onEnded={() => {
          setIsPlaying(false);
          if (sleepTimerMinutes === -1) {
            setSleepTimerMinutes(null);
            return;
          }
          if (settings.repeatOne && audioRef.current) {
            audioRef.current.currentTime = 0;
            audioRef.current.play().catch(() => {});
            setIsPlaying(true);
            return;
          }
          if (settings.autoPlayNextSurah) {
            handleNextSurah();
          }
        }}
      />

      {showSplash && (
        <SplashScreen
          makerConfig={makerConfig}
          isRepeatVisit={isRepeatVisit && settings.introShortAfterFirst}
          onDismiss={() => {
            try {
              localStorage.setItem(IntroSeenKey, '1');
            } catch {
              // ignore
            }
            setShowSplash(false);
          }}
        />
      )}

      <Header
        reciterProfile={reciterProfile}
        user={user}
        onOpenAuth={() => setShowAuthModal(true)}
        onOpenLogoutFlow={() => setShowLogoutModal(true)}
        onNavigateMihrab={() => navigateTab('mihrab')}
        onNavigateDiwan={() => navigateTab('diwan')}
        onNavigateHome={() => navigateTab('player')}
        showBack={activeTab !== 'player'}
        onBack={handleBack}
      />

      {isOffline && (
        <div className="lg:pr-64 bg-amber-500/15 border-b border-amber-500/35 px-4 py-1.5 text-center text-[11px] font-bold text-[var(--accent-primary)] flex items-center justify-center gap-1.5">
          <WifiOff className="w-3.5 h-3.5" />
          <span>أنت تتصفح الآن في وضع عدم الاتصال — نص المصحف والأذكار والمواقيت متاحة بالكامل</span>
        </div>
      )}

      {/* Main Content Area offset for RTL Desktop Sidebar */}
      <main className="lg:pr-64 min-h-[calc(100dvh-3.5rem)]">
        <Suspense
          fallback={
            <div className="py-20 flex items-center justify-center gap-2 text-xs font-bold text-[var(--ink-muted)]">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
              <span>جاري الفتح...</span>
            </div>
          }
        >
          {activeTab === 'player' && (
            <PlayerScreen
              surahNumber={selectedSurahNumber}
              recitation={currentRecitation}
              allRecitations={recitations}
              reciterProfile={reciterProfile}
              settings={settings}
              isPlaying={isPlaying}
              currentTimeSec={currentTimeSec}
              durationSec={durationSec}
              onTogglePlayPause={handleTogglePlayPause}
              onSeekSec={handleSeekSec}
              onSelectSurah={handleSelectSurah}
              onNextSurah={handleNextSurah}
              onPrevSurah={handlePrevSurah}
              onUpdateSettings={handleUpdateSettings}
              onOpenSyncStudio={(rec) => setSyncModalRec(rec)}
              onNavigateMihrab={() => navigateTab('mihrab')}
              onNavigateSettings={() => navigateTab('settings')}
              userRole={user?.role || 'listener'}
              isFavorite={favorites.includes(selectedSurahNumber)}
              onToggleFavorite={handleToggleFavorite}
              sleepTimerMinutes={sleepTimerMinutes}
              onSelectSleepTimer={setSleepTimerMinutes}
              initialFocusAyah={deepLinkAyah}
            />
          )}

          {activeTab === 'surahs' && (
            <SurahsListScreen
              recitations={recitations}
              currentRecitationId={currentRecitation?.id}
              currentSurahNumber={selectedSurahNumber}
              isPlaying={isPlaying}
              digitsMode={settings.digitsMode}
              downloadWifiOnly={settings.downloadWifiOnly}
              favorites={favorites}
              onToggleFavorite={handleToggleFavorite}
              onSelectSurah={handleSelectSurah}
              onTogglePlayPause={handleTogglePlayPause}
              onNavigatePlayer={() => navigateTab('player')}
              reciterProfile={reciterProfile}
              hapticsEnabled={settings.hapticsEnabled}
            />
          )}

          {activeTab === 'prayer' && (
            <PrayerTimesScreen
              digitsMode={settings.digitsMode}
              onPrayerPhaseUpdate={setHorizonPhase}
            />
          )}

          {activeTab === 'azkar' && (
            <AzkarScreen
              hapticsEnabled={settings.hapticsEnabled}
              masbahaSoundEnabled={settings.masbahaSoundEnabled}
              onOpenMasbaha={() => navigateTab('masbaha')}
            />
          )}

          {activeTab === 'more' && (
            <MoreHubScreen
              user={user}
              makerConfig={makerConfig}
              downloadedCount={downloadedCount}
              onNavigate={navigateTab}
              onOpenAuth={() => setShowAuthModal(true)}
            />
          )}

          {activeTab === 'masbaha' && (
            <MasbahaScreen
              hapticsEnabled={settings.hapticsEnabled}
              masbahaSoundEnabled={settings.masbahaSoundEnabled}
              onToggleMasbahaSound={() =>
                handleUpdateSettings({ masbahaSoundEnabled: !settings.masbahaSoundEnabled })
              }
            />
          )}

          {activeTab === 'about' && (
            <AboutReciterScreen reciterProfile={reciterProfile} onBack={handleBack} />
          )}

          {activeTab === 'settings' && (
            <SettingsScreen
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              user={user}
              onUserUpdated={setUser}
              makerConfig={makerConfig}
              onOpenAuth={() => setShowAuthModal(true)}
              onOpenLogoutFlow={() => setShowLogoutModal(true)}
              onOpenLegal={(doc) => setLegalDoc(doc)}
            />
          )}

          {activeTab === 'mihrab' && (
            <MihrabScreen
              recitations={recitations}
              reciterProfile={reciterProfile}
              userRole={user?.role || 'listener'}
              currentUserId={user?.uid || ''}
              settings={settings}
              onRefreshRecitations={() => {}}
              onUpdateProfile={setReciterProfile}
              onBack={handleBack}
            />
          )}

          {activeTab === 'diwan' && (
            <DiwanScreen
              user={user}
              recitations={recitations}
              makerConfig={makerConfig}
              settings={settings}
              onRefreshRecitations={() => {}}
              onBack={handleBack}
            />
          )}
        </Suspense>
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={navigateTab}
        userRole={user?.role || 'listener'}
        makerConfig={makerConfig}
        hapticsEnabled={settings.hapticsEnabled}
      />

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onSuccess={() => {}}
          onOpenLegal={() => {
            setShowAuthModal(false);
            setLegalDoc('privacy');
          }}
        />
      )}

      <LogoutFlowModal
        isOpen={showLogoutModal}
        userName={user?.displayName}
        userEmail={user?.email}
        onCancel={() => setShowLogoutModal(false)}
        onCompleteLogout={() => {
          setShowLogoutModal(false);
          setUser(null);
          if (activeTab === 'mihrab' || activeTab === 'diwan') setActiveTab('player');
        }}
        onAccountDeleted={() => {
          setShowLogoutModal(false);
          setUser(null);
          setActiveTab('player');
        }}
      />

      {legalDoc && (
        <LegalModal
          isOpen={true}
          activeDoc={legalDoc}
          onSwitchDoc={setLegalDoc}
          onClose={() => setLegalDoc(null)}
        />
      )}

      {syncModalRec && (
        <Suspense fallback={null}>
          <SyncTimingModal
            isOpen={true}
            recitation={syncModalRec}
            settings={settings}
            currentUserId={user?.uid}
            onClose={() => setSyncModalRec(null)}
            onSaved={() => {}}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
