/* UF HD – เก็บหน้าแอปไว้ในเครื่อง เพื่อให้เปิดได้แม้ไม่มีอินเทอร์เน็ต
   เมื่อแก้ไข index.html ให้เปลี่ยนเลขเวอร์ชันด้านล่าง (เช่น v2 → v3) */
const CACHE = 'uf-hd-v4';
const SHELL = ['./', './index.html', './config.js', './manifest.webmanifest',
  './icon-180.png', './icon-192.png', './icon-512.png', './favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // ไม่ยุ่งกับการส่งข้อมูลขึ้น Sheet
  const url = new URL(req.url);
  const isFont = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (url.origin !== location.origin && !isFont) return;

  if (req.mode === 'navigate' || /\.(html|js)$/.test(url.pathname)) {
    // หน้าแอปและไฟล์ตั้งค่า: ใช้เวอร์ชันล่าสุดถ้ามีเน็ต ไม่มีเน็ตใช้ที่เก็บไว้
    const key = req.mode === 'navigate' ? './index.html' : req;
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(key, copy)); }
      return res;
    }).catch(() => caches.match(key)));
    return;
  }
  // ไอคอนและฟอนต์: ใช้ที่เก็บไว้ก่อน
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  })));
});
