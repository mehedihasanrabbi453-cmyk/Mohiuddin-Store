// পরিবর্তন করলে CACHE নাম বাড়ান, যাতে ফোনে নতুন ফাইল নামে
const CACHE = 'mohiuddin-store-v4';
const SHELL = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  // Supabase-এর ডেটা কখনো ক্যাশ হবে না
  if (u.hostname.endsWith('supabase.co')) return;

  if (u.origin === self.location.origin) {
    // নিজের ফাইল: আগে নেট, না থাকলে ফোনের কপি
    e.respondWith(
      fetch(e.request)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
          return res;
        })
        .catch(() => caches.match(e.request).then(h => h || caches.match('./index.html')))
    );
    return;
  }

  // CDN লাইব্রেরি ও ফন্ট: আগে ফোনের কপি
  e.respondWith(
    caches.match(e.request).then(h => h || fetch(e.request).then(res => {
      if (res.ok) caches.open(CACHE).then(c => c.put(e.request, res.clone()));
      return res;
    }))
  );
});
