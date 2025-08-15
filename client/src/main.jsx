import 'regenerator-runtime/runtime';
import { createRoot } from 'react-dom/client';
import './locales/i18n';
import App from './App';
import './style.css';
import './mobile.css';
import { ApiErrorBoundaryProvider } from './hooks/ApiErrorBoundaryContext';
import 'katex/dist/katex.min.css';
import 'katex/dist/contrib/copy-tex.js';

// Optional: Service worker unregister-once based on build id
if ('serviceWorker' in navigator) {
  const buildId = import.meta?.env?.VITE_BUILD_ID;
  const prev = localStorage.getItem('BUILD_ID');
  if (buildId && prev && prev !== buildId) {
    navigator.serviceWorker.getRegistrations().then((regs) => regs.forEach((r) => r.unregister()));
  }
  if (buildId && prev !== buildId) localStorage.setItem('BUILD_ID', buildId);
}

const container = document.getElementById('root');
const root = createRoot(container);

root.render(
  <ApiErrorBoundaryProvider>
    <App />
  </ApiErrorBoundaryProvider>,
);
