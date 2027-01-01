'use strict';
const closed = "<!doctype html>\n<html lang=\"en-AU\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1, viewport-fit=cover\">\n<meta name=\"theme-color\" content=\"#090a0c\">\n<meta name=\"referrer\" content=\"no-referrer\">\n<title>Footy Forge has moved to the App Store</title>\n<style>\n*{box-sizing:border-box}\nbody{margin:0;background:#090a0c;color:#fffaf0;font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif}\nmain{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:clamp(16px,4svh,48px) 20px;background:radial-gradient(ellipse 60% 55% at 50% 30%,#30241475,transparent)}\nimg{width:clamp(68px,18svh,152px);height:auto;border-radius:50%;box-shadow:0 5px 40px #0005}\nh1{font-size:clamp(1.95rem,min(7.1vw,7svh),4.25rem);font-weight:800;line-height:1.06;letter-spacing:-.05em;max-width:14em;margin:clamp(16px,4svh,36px) 0;text-wrap:balance}\nspan{color:#ffcd62;white-space:nowrap}\na{background:#ffcd62;border-radius:14px;color:#151109;font-weight:750;text-decoration:none;padding:16px 26px;font-size:clamp(1rem,3.8vw,1.18rem)}\na:hover{background:#ffe2a1}a:focus-visible{outline:3px solid white;outline-offset:5px}\n@media(max-height:400px){img{width:60px}h1{font-size:1.85rem;margin:15px 0}}\n</style>\n</head>\n<body><main>\n<h1>Footy Forge has moved to the <span>App Store.</span></h1>\n<a href=\"https://apps.apple.com/au/app/footy-forge/id6852977324\">Get Footy Forge on iPhone</a>\n</main></body>\n</html>\n";
const cachePrefix = 'footy-forge-';
const head = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  // This is the old site's cache namespace. Do not touch IndexedDB, local storage or other apps.
  try {
    const keys = await caches.keys();
    await Promise.allSettled(keys.filter(key=>key.startsWith(cachePrefix)).map(key=>caches.delete(key)));
  } catch { /* Storage can be unavailable. Still replace the previous worker. */ }
  await self.clients.claim();
  // The original app registers this worker when an old Home Screen shortcut
  // wakes up. Refresh only stale entry pages, never an in-progress match,
  // an account link or a support form. Once per worker installation.
  const tabs = await self.clients.matchAll({type:'window'});
  await Promise.allSettled(tabs.map(async tab => {
    const url = new URL(tab.url);
    if (url.origin === self.location.origin && tab.frameType === 'top-level' &&
        /^\/(?:index\.html|offline\.html|install(?:\.html|\/)?)?$/.test(url.pathname) &&
        !url.hash && !url.search) await tab.navigate(self.location.origin + '/?app=iphone');
  }));
})()));
self.addEventListener('fetch', event => {
  const r = event.request;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;
  const read = r.method === 'GET' || r.method === 'HEAD';
  if (read && /^\/stadium(?:\/|\/(?:index\.html|ground\.jpg|chair\.jpg|seats\.json))?$/.test(u.pathname)) return;
  // Leave update requests alone so that a replacement worker can still take over.
  if (read && /^\/(?:sw\.js|favicon\.ico|apple-touch-icon\.png|footy-forge-icon-(?:192|512)\.png|howzat\/shared\/VOICE-CREDITS\.txt|email-unsubscribe\.js)$/.test(u.pathname)) return;
  if (read && /^\/(?:|index\.html|(?:privacy|support|contact|account|delete-account|email-unsubscribe)(?:\.html|\/(?:index\.html)?)?)$/.test(u.pathname)) {
    event.respondWith(fetch(r,{cache:'no-store'}).catch(()=>new Response(r.method === 'HEAD'? null : closed, {headers:{...head,'Content-Type':'text/html; charset=utf-8'}})));
    return;
  }
  const api = /^\/(?:api|\.netlify)(?:\/|$)/.test(u.pathname);
  if (read && r.mode === 'navigate' && !api) {
    event.respondWith(new Response(r.method === 'HEAD' ? null : closed, {
      status:410, headers:{...head,'Content-Type':'text/html; charset=utf-8'}
    }));
    return;
  }
  event.respondWith(new Response(r.method === 'HEAD' ? null : JSON.stringify({
    error:'Footy Forge web play has closed. This request was not saved.'
  }), {status:410,headers:{...head,'Content-Type':'application/json; charset=utf-8'}}));
});
// No notification content, tracking, navigation or push binding from the former game.
self.addEventListener('notificationclick', event => event.notification.close());
