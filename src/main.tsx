import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/sora/400.css';
import '@fontsource/sora/600.css';
import '@fontsource/sora/800.css';
import { registerSW } from 'virtual:pwa-register';
import './index.css';
import App from './App';

if (typeof window !== 'undefined') {
  window.addEventListener('load', () => {
    window.setTimeout(() => {
      registerSW({ immediate: true });
    }, 3500);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
