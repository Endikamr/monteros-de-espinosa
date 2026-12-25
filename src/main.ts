import './styles.css';
import { Game } from './engine/Game';

// Register service worker in production builds for offline PWA support
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

// Prevent default context menu on long-press mobile touch
window.addEventListener('contextmenu', (e) => {
  if ((e.target as HTMLElement)?.closest('canvas, .joystick-base')) {
    e.preventDefault();
  }
});

new Game();
