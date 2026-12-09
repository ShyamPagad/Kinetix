import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Evict any previously registered dev service worker that may cache stale HTML without React Refresh preamble
if (import.meta.env.DEV && typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const reg of registrations) {
      reg.unregister();
    }
  });
  if (typeof caches !== 'undefined') {
    caches.keys().then((keys) => {
      for (const key of keys) {
        if (key.includes('workbox')) {
          caches.delete(key);
        }
      }
    });
  }
}

createRoot(document.getElementById('root')!).render(<App />);
