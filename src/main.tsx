import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { ThemeProvider } from './context/ThemeContext.tsx'
import { I18nProvider } from './context/I18nContext.tsx'
import { HelmetProvider } from 'react-helmet-async';
import { registerServiceWorker } from './lib/registerServiceWorker.ts';

const PRELOAD_RELOAD_KEY = 'iarty_tools_preload_reload';
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    try {
      const now = Date.now();
      const last = Number(sessionStorage.getItem(PRELOAD_RELOAD_KEY) || '0');
      if (!last || now - last > 30_000) {
        sessionStorage.setItem(PRELOAD_RELOAD_KEY, String(now));
        window.location.reload();
      }
    } catch {
      // ignore
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <I18nProvider>
        <ThemeProvider>
          <App />
        </ThemeProvider>
      </I18nProvider>
    </HelmetProvider>
  </StrictMode >,
)

registerServiceWorker();
