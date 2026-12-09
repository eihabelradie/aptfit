/* AptFit Coach service worker — offline app shell.
   The app is one self-contained file (CSS/JS/icons are inlined), so caching it makes the whole app work offline.
   Bump CACHE when you publish a new index.html. */
const CACHE = 'aptfit-v5-7-0';
const PHOTOS = ["./img/ex/b_boxsquat.webp", "./img/ex/b_csrevfly.webp", "./img/ex/b_csrow.webp", "./img/ex/b_floorbridge.webp", "./img/ex/b_pallof.webp", "./img/ex/b_pullthrough.webp", "./img/ex/b_rdlelev.webp", "./img/ex/b_rdlshin.webp", "./img/ex/b_seatcalf.webp", "./img/ex/b_splitsupp.webp", "./img/ex/b_suitcase.webp", "./img/ex/b_tkpulldown.webp", "./img/ex/bc_abduct.webp", "./img/ex/bc_birddog.webp", "./img/ex/bc_brace.webp", "./img/ex/bc_bridge.webp", "./img/ex/bc_clam.webp", "./img/ex/bc_curlup.webp", "./img/ex/bc_deadbug.webp", "./img/ex/bc_hipflexor.webp", "./img/ex/bc_pallof.webp", "./img/ex/bc_sideplank.webp", "./img/ex/bc_walk.webp", "./img/ex/fri_2.webp", "./img/ex/fri_5.webp", "./img/ex/h_bw_birddog.webp", "./img/ex/h_bw_calf.webp", "./img/ex/h_bw_closepush.webp", "./img/ex/h_bw_hamslide.webp", "./img/ex/h_bw_pike.webp", "./img/ex/h_bw_revlunge.webp", "./img/ex/h_bw_slbridge.webp", "./img/ex/h_bw_snow.webp", "./img/ex/h_bw_split.webp", "./img/ex/h_bw_towelcurl.webp", "./img/ex/h_bw_wallangel.webp", "./img/ex/h_bw_ytw.webp", "./img/ex/h_chairpress.webp", "./img/ex/h_dbboxsquat.webp", "./img/ex/h_dbbridge.webp", "./img/ex/h_dbfloorfly.webp", "./img/ex/h_dbfloorpress.webp", "./img/ex/h_dbpullover.webp", "./img/ex/h_dbrow.webp", "./img/ex/h_dbsplit.webp", "./img/ex/h_walk.webp", "./img/ex/home_1.webp", "./img/ex/home_2.webp", "./img/ex/home_3.webp", "./img/ex/home_4.webp", "./img/ex/home_5.webp", "./img/ex/mon_1.webp", "./img/ex/mon_2.webp", "./img/ex/mon_3.webp", "./img/ex/mon_4.webp", "./img/ex/mon_5.webp", "./img/ex/thu_1.webp", "./img/ex/thu_2.webp", "./img/ex/thu_3.webp", "./img/ex/thu_4.webp", "./img/ex/thu_5.webp", "./img/ex/thu_6.webp", "./img/ex/tue_2.webp", "./img/ex/tue_5.webp", "./img/ex/x_bike.webp", "./img/ex/x_cablecurl.webp", "./img/ex/x_cablelat.webp", "./img/ex/x_cablepress.webp", "./img/ex/x_cablerow.webp", "./img/ex/x_dbcurl.webp", "./img/ex/x_dbfly.webp", "./img/ex/x_dbrow.webp", "./img/ex/x_dbtri.webp", "./img/ex/x_elliptical.webp", "./img/ex/x_hipthrust.webp", "./img/ex/x_pushdown.webp", "./img/ex/x_recbike.webp"]; // filled by build.py: exercise photos precached so form photos work offline
const NAV_TIMEOUT_MS = 3500;
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  // no skipWaiting: a new version waits until the app asks (the "Update ready — tap to refresh" bar) or every tab is closed
  // v5.6.9: the app shell must install completely and fresh from the network (not the browser's HTTP cache) or the update waits;
  // photos stay best-effort so one missing image never blocks an update
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))
    .then(() => Promise.all(PHOTOS.map(u => c.add(u).catch(() => {}))))));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('aptfit-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') { // network first (picks up updates), cache fallback when offline
    // v5.6.9: on weak gym signal, open the cached app after NAV_TIMEOUT_MS instead of a blank screen; the network copy is still saved when it arrives
    e.respondWith(new Promise(resolve => {
      let done = false; const finish = r => { if (!done && r) { done = true; resolve(r); } };
      const cached = () => caches.match('./index.html').then(r => r || caches.match('./'));
      const t = setTimeout(() => cached().then(finish), NAV_TIMEOUT_MS);
      fetch(req).then(res => { if (res.ok && res.type !== 'opaqueredirect') { const copy = res.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); } clearTimeout(t); finish(res); })
        .catch(() => { clearTimeout(t); cached().then(r => finish(r || Response.error())); });
    }));
    return;
  }
  if (url.origin === location.origin) { // same-origin assets: cache first, refresh in background
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); } return res; }).catch(() => hit);
      return hit || net;
    }));
  }
});
