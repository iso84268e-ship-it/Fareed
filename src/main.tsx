import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/amiri-quran/400.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/tajawal/400.css';
import '@fontsource/tajawal/500.css';
import '@fontsource/tajawal/700.css';
import '@fontsource/tajawal/800.css';
import '@fontsource/reem-kufi/600.css';
import '@fontsource/reem-kufi/700.css';
import App from './App.tsx';
import './index.css';
import { registerSW } from 'virtual:pwa-register';
import { isNativePlatform } from './platform';

// Register PWA Service Worker ONLY in standard web browsers (never inside Capacitor / Tauri native shells)
if (!isNativePlatform() && 'serviceWorker' in navigator) {
  registerSW({
    immediate: true,
    onRegistered(r) {
      if (r) {
        setInterval(() => {
          r.update().catch(() => {});
        }, 60 * 60 * 1000);
      }
    },
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
