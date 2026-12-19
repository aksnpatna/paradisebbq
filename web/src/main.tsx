import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './styles.css';

const AdminPanel = lazy(() => import('./AdminPanel'));

function isAdminRoute(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === '/admin') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('admin') === '1';
}

const showAdmin = isAdminRoute();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {showAdmin ? (
      <Suspense
        fallback={
          <div
            style={{
              minHeight: '100vh',
              display: 'grid',
              placeItems: 'center',
              background: '#120c07',
              color: '#f6f0ea',
              fontSize: 15
            }}
          >
            Loading Owner Console...
          </div>
        }
      >
        <AdminPanel />
      </Suspense>
    ) : (
      <App />
    )}
  </React.StrictMode>
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Service worker registration is non-critical; ignore if blocked.
    });
  });
}
