import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import './index.css';

// Broken remote images (e.g. Unsplash unreachable) fall back to the local hero image.
document.addEventListener('error', (e) => {
  const t = e.target;
  if (t && t.tagName === 'IMG' && !t.dataset.fallbackApplied) {
    t.dataset.fallbackApplied = '1';
    t.src = "hero.webp";
  }
}, true);

// Failsafe: if the lazy animation chunk is slow/blocked, show the hero anyway.
window.setTimeout(() => {
  document.documentElement.classList.remove('ts-anim-pending');
}, 1500);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
