import { registerSW } from 'virtual:pwa-register';

// A phone keeps the app open in the background for days, so it rarely loads the page again and
// never notices a new version. Look for one every time the app comes back on screen (and every
// half hour while it's open). A new version downloads in the background; the app then reloads
// itself, but only on a screen where that loses nothing (see App.jsx), never mid-round.
const CHECK_EVERY = 30 * 60 * 1000;
let ready = false;
const waiting = new Set();

export function startUpdates() {
  if (!('serviceWorker' in navigator)) return;
  registerSW({
    immediate: true,
    onNeedReload() {
      ready = true;
      waiting.forEach((f) => f());
    },
    onRegisteredSW(url, reg) {
      if (!reg) return;
      const check = () => {
        if (document.visibilityState === 'visible' && navigator.onLine) reg.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', check);
      setInterval(check, CHECK_EVERY);
    },
  });
}

// Calls back once a new version is ready to show (straight away if it already is).
export function onUpdateReady(f) {
  if (ready) { f(); return () => {}; }
  waiting.add(f);
  return () => waiting.delete(f);
}
