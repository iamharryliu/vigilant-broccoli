import { lazy, StrictMode, Suspense } from 'react';
import * as ReactDOM from 'react-dom/client';
import ReadOnlyApp from './app/app';
import './styles.css';

// Vite replaces the mode at build time, so the deployed bundles drop the
// editing app and its chunk entirely.
const App =
  import.meta.env.MODE === 'editable'
    ? lazy(() => import('./app/local-app').then(m => ({ default: m.LocalApp })))
    : ReadOnlyApp;

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement,
);

root.render(
  <StrictMode>
    <Suspense fallback={null}>
      <App />
    </Suspense>
  </StrictMode>,
);
