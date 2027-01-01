// Bump the version on every release: phones keep the old files until this changes.
const CACHE = 'petal-v3';
importScripts(`alerts.js?${CACHE}`); // the version keeps an old copy from being reused
const FILES = ['./', 'style.css', 'app.js', 'scene.js', 'docx.js', 'flowers.js', 'understand.js', 'ai.js', 'smalltalk.js', 'hours.js', 'alerts.js', 'manifest.webmanifest', 'fonts/AlloVariable.woff2', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));

// Only its own caches: Glam Book lives on the same address.
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('petal-') && k !== CACHE).map(k => caches.delete(k))))));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit ?? fetch(e.request)));
});

// --- notifications: the push is only a wake-up call, the words come from this phone's storage ---
const done = request => new Promise((resolve, reject) => {
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});
async function takeDue() {
  const db = await done(indexedDB.open('petal'));
  try {
    const t = db.transaction(['notes', 'meta'], 'readwrite');
    const [notes, last] = await Promise.all([done(t.objectStore('notes').getAll()), done(t.objectStore('meta').get('shown'))]);
    navigator.setAppBadge?.(overdue(notes)).catch(() => {});
    const shown = last?.keys ?? [], due = dueAlerts(notes, shown);
    await done(t.objectStore('meta').put({ id: 'shown', keys: [...shown, ...due.map(a => a.key)].slice(-200) }));
    return due;
  } finally {
    db.close();
  }
}

self.addEventListener('push', e => e.waitUntil((async () => {
  let due = [];
  try { due = await takeDue(); } catch { /* the fallback below still shows */ }
  // iPhone cuts off an app that gets a push and shows nothing, so there is always one.
  if (!due.length) due = [{ key: 'none', title: 'Petal', body: 'Open the app to see your reminders.' }];
  due = due.filter((a, i) => !due.slice(i + 1).some(b => b.of && b.of === (a.of ?? a.key))); // of an alarm only the latest ring
  if (due.some(a => a.of)) for (const old of await self.registration.getNotifications().catch(() => [])) if (due.some(a => a.of && old.tag.startsWith(a.of))) old.close(); // one alarm, one alert on the screen
  await Promise.all(due.map(a => self.registration.showNotification(a.title, { body: a.body, tag: a.key, icon: 'icon-180.png' })));
})()));

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: 'window' }).then(open => (open[0] ? open[0].focus() : clients.openWindow('./'))));
});
