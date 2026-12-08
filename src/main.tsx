import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/sora/400.css';
import '@fontsource/sora/600.css';
import '@fontsource/sora/800.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/caveat/600.css';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App';

if (typeof window !== 'undefined') {
  const registerIdle = () => {
    const start = () => registerSW({ immediate: true });
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(start, { timeout: 4000 });
    } else {
      globalThis.setTimeout(start, 2000);
    }
  };
  window.addEventListener('pointerdown', registerIdle, { once: true, passive: true });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
