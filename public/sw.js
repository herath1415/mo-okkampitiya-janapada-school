/* Janapada School app-shell service worker.
   Purpose: a refresh paints instantly from Cache Storage in the visitor's
   saved theme (dark/light caches are separate), instead of showing the
   browser's default canvas while no-store HTML is fetched over the network.
   Every cached navigation is revalidated in the background
   (stale-while-revalidate), so deploys are never stuck: the next refresh
   after a background update serves the fresh HTML. */
const VERSION = 'v1-20261219';
const PAGE_CACHE = {
  dark: `janapada-pages-dark-${VERSION}`,
  light: `janapada-pages-light-${VERSION}`,
};
const STATIC_CACHE = `janapada-static-${VERSION}`;
const META_CACHE = 'janapada-meta'; // survives version cleanup (holds theme)
const THEME_KEY = '/__school-theme';
const ROUTES = ['/', '/about', '/news', '/academics', '/pass-papers',
  '/pass-papers/ol', '/admissions', '/staff', '/gallery', '/feedback',
  '/contact', '/privacy', '/terms'];
const BG = { dark: '#0a1626', light: '#f4f9ff' };

const normPath = (p) => (p.length > 1 ? p.replace(/\/+$/, '') : '/');
const pageKey = (url) => new Request(url.origin + normPath(url.pathname));

async function getTheme() {
  try {
    const meta = await caches.open(META_CACHE);
    const res = await meta.match(THEME_KEY);
    if (res) {
      const t = (await res.text()).trim();
      if (t === 'dark' || t === 'light') return t;
    }
  } catch (e) { /* fall through */ }
  return null;
}

async function setTheme(theme) {
  if (theme !== 'dark' && theme !== 'light') return;
  try {
    const meta = await caches.open(META_CACHE);
    await meta.put(THEME_KEY, new Response(theme, {
      headers: { 'Content-Type': 'text/plain' },
    }));
  } catch (e) { /* ignore */ }
}

/* Rewrite a cached page's theme paint to the other mode. Page content is
   identical between modes; only data-theme + critical background differ. */
function retint(html, theme) {
  const bg = BG[theme];
  return html
    .replace(/data-theme="(?:dark|light)"/, `data-theme="${theme}"`)
    .replace(/(<html[^>]*style="background:)#[0-9a-fA-F]{6}/, `$1${bg}`)
    .replace(/(<html[^>]*color-scheme:)(?:dark|light)/, `$1${theme}`)
    .replace(/(<meta name="theme-color" content=")#[0-9a-fA-F]{6}/, `$1${bg}`)
    .replace(/(<meta name="color-scheme" content=")(?:dark|light)/, `$1${theme}`)
    .replace(/html\{background:#[0-9a-fA-F]{6}!important;color-scheme:(?:dark|light)\}/,
      `html{background:${bg}!important;color-scheme:${theme}}`)
    .replace(/body\{background:#[0-9a-fA-F]{6}!important\}/,
      `body{background:${bg}!important}`);
}

function htmlResponse(html, theme) {
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-School-Theme': theme || '',
      'X-School-SW': VERSION,
    },
  });
}

/* Store a network navigation response in the cache for the theme it was
   actually rendered in (parsed from the HTML), as a fresh Response so the
   origin's no-store headers never block Cache Storage. */
async function storePage(url, response) {
  try {
    if (!response || response.status !== 200) return null;
    const ct = response.headers.get('content-type') || '';
    if (!ct.includes('text/html')) return null;
    const html = await response.clone().text();
    const m = html.match(/data-theme="(dark|light)"/);
    const theme = m ? m[1] : 'light';
    const cache = await caches.open(PAGE_CACHE[theme]);
    await cache.put(pageKey(url), htmlResponse(html, theme));
    return { html, theme };
  } catch (e) { return null; }
}

async function matchPage(url, theme) {
  if (!theme) return null;
  const cache = await caches.open(PAGE_CACHE[theme]);
  const hit = await cache.match(pageKey(url));
  if (hit) return hit;
  // Other mode has it: retint instantly instead of waiting on the network.
  const other = theme === 'dark' ? 'light' : 'dark';
  const otherCache = await caches.open(PAGE_CACHE[other]);
  const otherHit = await otherCache.match(pageKey(url));
  if (!otherHit) return null;
  const html = retint(await otherHit.text(), theme);
  const res = htmlResponse(html, theme);
  try { await cache.put(pageKey(url), res.clone()); } catch (e) { /* ignore */ }
  return res;
}

async function precache() {
  const results = await Promise.allSettled(ROUTES.map(async (route) => {
    const url = new URL(route, self.location.origin);
    const res = await fetch(url.href, { credentials: 'same-origin' });
    return storePage(url, res);
  }));
  // Cache the JS/CSS/hero assets the shell HTML references, so the first
  // SW-controlled refresh needs no network at all to paint.
  try {
    const home = results[0] && results[0].value;
    if (home && home.html) {
      const assets = new Set();
      const re = /(?:src|href)="(\/(?:_next\/static\/|images\/hero|logo\.webp|favicon\.ico)[^"]*)"/g;
      let m;
      while ((m = re.exec(home.html))) assets.add(new URL(m[1], self.location.origin).href);
      const cache = await caches.open(STATIC_CACHE);
      await Promise.allSettled([...assets].map(async (a) => {
        if (await cache.match(a)) return;
        const r = await fetch(a, { credentials: 'same-origin' });
        if (r && r.status === 200) await cache.put(a, r);
      }));
    }
  } catch (e) { /* runtime caching will fill gaps */ }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([PAGE_CACHE.dark, PAGE_CACHE.light, STATIC_CACHE, META_CACHE]);
    const names = await caches.keys();
    await Promise.all(names
      .filter((n) => n.startsWith('janapada-') && !keep.has(n))
      .map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'THEME') event.waitUntil(setTheme(data.theme));
  if (data.type === 'CACHE_ASSETS' && Array.isArray(data.urls)) {
    event.waitUntil((async () => {
      const cache = await caches.open(STATIC_CACHE);
      await Promise.allSettled(data.urls.slice(0, 60).map(async (u) => {
        const url = new URL(u, self.location.origin);
        if (url.origin !== self.location.origin) return;
        if (await cache.match(url.href)) return;
        const r = await fetch(url.href, { credentials: 'same-origin' });
        if (r && r.status === 200) await cache.put(url.href, r);
      }));
    })());
  }
});

function isStaticAsset(url) {
  return url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/images/') ||
    url.pathname.startsWith('/data/') ||
    /\.(?:css|js|mjs|webp|png|jpg|jpeg|svg|ico|woff2|webmanifest)$/.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Never cache APIs/auth/paper proxy/admin: always live.
  if (url.pathname.startsWith('/api/') || url.pathname === '/admin' ||
      url.pathname.startsWith('/admin/') || url.searchParams.has('_rsc')) return;

  const isNav = req.mode === 'navigate' ||
    (req.headers.get('accept') || '').includes('text/html');

  if (isNav) {
    event.respondWith((async () => {
      const theme = await getTheme();
      const cached = theme ? await matchPage(url, theme) : null;
      const network = fetch(req).then(async (res) => {
        await storePage(url, res.clone());
        return res;
      });
      if (cached) {
        // Instant themed paint; refresh the cache in the background.
        event.waitUntil(network.catch(() => null));
        return cached;
      }
      try {
        return await network;
      } catch (e) {
        // Offline with no themed copy: any cached copy beats an error page.
        const any = await matchPage(url, 'dark') || await matchPage(url, 'light');
        if (any) return any;
        throw e;
      }
    })());
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith((async () => {
      const cache = await caches.open(STATIC_CACHE);
      const cached = await cache.match(req, { ignoreSearch: false });
      const network = fetch(req).then(async (res) => {
        if (res && res.status === 200) {
          try { await cache.put(req, res.clone()); } catch (e) { /* ignore */ }
        }
        return res;
      });
      if (cached) {
        event.waitUntil(network.catch(() => null));
        return cached;
      }
      return network;
    })());
  }
});
