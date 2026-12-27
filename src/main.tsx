import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { initTemporal } from './lib/dates';
import './styles/tokens.css';
import './styles/app.css';

async function bootstrap() {
  await initTemporal();

  if (
    typeof navigator !== 'undefined' &&
    'serviceWorker' in navigator &&
    window.location.protocol === 'https:'
  ) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => undefined);
    });
  }

  const root = document.getElementById('root');
  if (!root) return;
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

void bootstrap();
