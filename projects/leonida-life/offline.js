self.LEONIDA_SHOWCASE = {"revision": "f7d4da78ec0d18bd", "bundledSources": ["guides.js", "missions.js", "life/content.js", "life/broadcast-data.js", "life/photo-data.js", "life/code-data.js", "life/pilot-stock.js", "life/community-reference-data.js", "life/community-reference.js", "life/vehicle-research-data.js", "life/wildlife-research-data.js", "life/research-library.js", "life/edition-data.js", "life/encounter-guides.js", "life/completion-guides.js", "life/landmark-hunts.js", "life/finders.js", "life/chapter-five-guides.js", "life/mission-evidence-data.js", "life/mission-fieldwork.js", "life/early-mission-guides.js", "life/vice-mission-guides.js", "life/late-mission-guides.js", "life/open-map-search.js", "life/open-map-data.js", "life/discovery-data.js", "life/card-sets-data.js", "life/card-guides.js", "life/style-items-data.js", "life/meowdb-style-data.js", "life/preferences.js", "life/narration.js", "life/style-art.js", "life/style-shopping.js", "life/state.js", "life/hd-data.js", "life/legacy-data.js", "life/glyphs.js", "life/map.js", "life/interface.js", "life/profiles.js", "life/edition.js", "life/archive.js", "life/route-places.js", "life/route-postcard.js", "life/route-book.js", "life/legacy.js", "life/dispatch.js", "life/release-config.js", "life/dispatch-sources.js", "life/hd-gallery.js", "life/street-vectors.js", "life/discovery-map.js", "life/companion-map.js", "life/friends.js", "life/plates-data.js", "life/florida-places.js", "life/controller-shortcuts.js", "life/vehicle-studies.js", "life/detail-catalogue-data.js", "life/catalog-search.js", "life/mobile-navigation.js", "life/secondary.js", "life/interface.css", "life/edition.css", "life/route-book.css", "life/hd-gallery.css", "life/archive-room.css", "life/fieldwork.css", "life/discovery-map.css", "life/friends.css", "life/beta.css"], "files": ["play.html", "life/web-start-0.js?v=57a3c7927027", "life/discovery-data.js?v=8fc35629d196", "life/web-start-1.js?v=d2680627d96c", "life/style-items-data.js?v=3cf631402e62", "life/web-start-2.js?v=6dfc951ac51a", "life/detail-catalogue-data.js?v=36a58a9ef3b9", "life/web-start-3.js?v=66d99f523a84", "life/web-app.css?v=209595afd733", "showcase/site.js", "showcase/site.css", "showcase/wardrobe.webp", "showcase/discover.webp", "showcase/atlas.webp", "showcase/routes.webp", "showcase/legacy.webp"]};
// Each edition installs its own shell; account responses never enter Cache Storage.
const EDITION = 'll-field-7cc1686bc3fe';
const MAP_PACKS = 'leonida-map-rockstar-print-2026-11-crop1';
const scopePath = new URL(self.registration.scope).pathname;
const shellPrefix = scopePath === '/' ? 'll-field-' : 'll-project:' + scopePath + ':';
const shellName = shellPrefix + (self.LEONIDA_SHOWCASE?.revision || EDITION.slice('ll-field-'.length));
const bundledSources = new Set(self.LEONIDA_SHOWCASE?.bundledSources || []);
const base = [
  ...(self.LEONIDA_SHOWCASE?.files || []),
  './',
  'life/assets/discovery/street-network.js','life/assets/media-index.json',
  'life/florida-places.js',
  'life/mobile-navigation.js',
  'life/landmark-hunts.js','life/controller-shortcuts.js','life/vehicle-studies.js',
  ...['ps5','xbox'].flatMap(p=>['left','right','up','exit','rest','door','stick','trigger'].map(b=>'life/assets/controller/'+p+'-'+b+'.webp')),
  ...['zorrusso','tsunami-zorrusso','toros','twinstripe-vigero','comet-s2','comet-s2-cabrio'].flatMap(s=>
    ['thumb','three-quarter','front','rear','side-left','side-right'].map(a=>'life/assets/vehicle-studies/'+s+'/'+a+'.webp')),
  ...['gtadb-leonida-v15','gtadb-leonida-v15-thumb'].map(id=>'life/assets/plates/'+id+'.webp'),
  ...['gta6-hidden-package-123','standout-vehicle-086','magazine-041'].map(id=>'life/assets/discovery/captures/'+id+'.webp'),
  'life/assets/florida/kaseya-center.webp',
  ...['landmark-010','nightclub-001','food-and-drink-002','landmark-022'].map(id=>'life/assets/discovery/captures/'+id+'.jpg'),
  ...['vice-city-03','leonida-keys-02','port-gellhorn-01','mount-kalaga-national-park-06'].map(id=>'Studio-Kit/assets/screenshots/'+id+'.webp'),
  ...['landscape','portrait'].flatMap(shape=>['screen','detail'].map(size=>
    'life/assets/hd/jason-and-lucia-rooftop-'+shape+'-'+size+'.webp')),
  ...['bungee','unifrakturmaguntia','monoton'].map(f=>'life/assets/type/'+f+'.woff2'),
  'life/assets/studio-style/cuban-anthracite.webp',
  'life/assets/studio-style/long-slick-back.webp',
  'index.html',
  'manifest.webmanifest',
  'life/route-book.css',
  'life/archive-room.css',
  'life/hd-gallery.css',
  'life/fieldwork.css',
  'life/friends.css','life/beta.css','life/assets/reference-data-notices.txt',
  'life/discovery-map.css',
  'life/assets/discovery/overview.webp',
  'Studio-Kit/assets/screenshots/vice-city-24.webp',
  ...['leonida-keys-07','vice-city-26','port-gellhorn-06','grassrivers-08','ambrosia-06',
    'mount-kalaga-national-park-06','jason-and-lucia-rooftop-landscape',
    'jason-and-lucia-rooftop-portrait','florida-moonlight'].map(id => 'life/assets/hd/'+id+'-thumb.webp'),
  'life/privacy.html',
  'Studio-Kit/assets/studio/icons/atlas.svg',
  'guides.js',
  'missions.js',
  'Studio-Kit/design/tokens.css',
  'life/assets/studio-signature.svg',
  'life/assets/studio-mark.svg',
  'life/assets/studio-icon.svg',
  'Studio-Kit/assets/artwork/game-logo.webp',
  'life/interface.css',
  'life/edition.css',
  ...[
    'preferences','narration','street-vectors','style-art','content','style-shopping','style-items-data','meowdb-style-data','card-sets-data','card-guides','catalog-search','detail-catalogue-data','plates-data',
    'encounter-guides',
    'completion-guides',
    'finders',
    'friends',
    'vehicle-research-data',
    'wildlife-research-data',
    'research-library',
    'chapter-five-guides',
    'mission-evidence-data',
    'mission-fieldwork',
    'early-mission-guides',
    'vice-mission-guides',
    'late-mission-guides',
    'open-map-search',
    'open-map-data',
    'discovery-data',
    'discovery-map',
    'companion-map',
    'broadcast-data',
    'photo-data',
    'code-data',
    'pilot-stock',
    'community-reference-data','community-reference',
    'edition-data',
    'state',
    'glyphs',
    'map',
    'interface',
    'profiles',
    'edition',
    'archive',
    'route-places',
    'route-postcard',
    'route-book',
    'legacy-data',
    'hd-data','hd-gallery',
    'legacy',
    'dispatch',
    'dispatch-sources','release-config',
    'secondary',
  ].map((s) => 'life/' + s + '.js'),
  ...[
    'map-overview.webp',
    'legacy-0.webp','legacy-1.webp','legacy-2.webp','legacy-3.webp',
    'ocean-beach-survey.svg',
    'deluge-entrance.svg',
    'barlow.woff2',
    'inter.woff2',
    'yellowtail.woff2',
    'plex.woff2',
    'vice-dusk.webp',
    'vice-dusk-small.webp',
    'keys-flight.webp',
    'app-180.png',
    'app-192.png',
    'app-512.png',
    'jason-duval.webp',
    'lucia-caminos.webp',
  ].map((s) => 'life/assets/' + s),
  ...[
    'vice-city',
    'leonida-keys',
    'port-gellhorn',
    'grassrivers',
    'ambrosia',
    'mount-kalaga-national-park',
  ].flatMap((s) => ['card', 'thumb'].map((t) => 'life/assets/' + s + '-' + t + '.webp')),
];
self.addEventListener('install', (e) =>
  e.waitUntil(
    caches
      .open(shellName)
      .then((c) => c.addAll(base.filter(path => !bundledSources.has(path))))
      .then(() => self.skipWaiting()),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(shellPrefix) && k !== shellName) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  const appPath = new URL(self.registration.scope).pathname;
  if (
    e.request.method !== 'GET' ||
    u.origin !== self.location.origin ||
    !u.pathname.startsWith(appPath) ||
    u.pathname.slice(appPath.length).startsWith('api/')
  )
    return;
  e.respondWith(
    (async () => {
      const cache = await caches.open(shellName);
      const hit = await cache.match(e.request);
      if (hit) return hit;
      const path = u.pathname.slice(appPath.length);
      if (/^life\/assets\/vehicle-profiles\/[a-z0-9-]+\.webp$/.test(path) || /^life\/assets\/plates\/[a-z0-9-]+\.webp$/.test(path) ||
          /^life\/assets\/meowdb-style\/[\w-]+\.webp$/.test(path) ||
          /^life\/assets\/wildlife\/\d+\.webp$/.test(path) ||
          /^life\/assets\/hd\/[a-z0-9-]+-(?:screen\.webp|detail\.webp|original\.jpg)$/.test(path) ||
          /^life\/assets\/discovery\/(?:\d+-\d+\.svg|captures\/[\w.-]+|icons\/pins\/[\w-]+\.webp|raster\/(?:day|night)\/-?\d\/[-\d,]+\.webp)$/.test(path)) {
        const response = await fetch(e.request);
        if (response.ok) {
          try { await cache.put(e.request,response.clone()); } catch { /* A full cache can still display the image. */ }
        }
        return response;
      }
      if(u.pathname.slice(appPath.length).startsWith('life/pocket/')){
        const pocket=await caches.open('leonida-pocket-smollm2-135m-q4-v1');
        const modelPart=await pocket.match(e.request);if(modelPart)return modelPart;
      }
      if (u.pathname.slice(appPath.length).startsWith('life/assets/tiles')) {
        const pack = await caches.open(MAP_PACKS);
        const tile = await pack.match(e.request);
        if (tile) return tile;
      }
      return fetch(e.request);
    })(),
  );
});
self.addEventListener('message', (e) => {
  if (e.data?.type !== 'region-pack' || !e.ports[0]) return;
  const port = e.ports[0];
  e.waitUntil(
    (async () => {
      try {
        const list = e.data.files;
        if (
          !Array.isArray(list) ||
          list.length > 200 ||
          !list.every((p) => /^life\/assets\/tiles(?:-half)?\/[0-7]-[0-9]\.webp$/.test(p))
        )
          throw Error('Invalid map pack.');
        const cache = await caches.open(MAP_PACKS);
        const existing = new Set((await cache.keys()).map((request) => request.url));
        const missing = [...new Set(list)].filter(
          (path) => !existing.has(new URL(path, self.registration.scope).href),
        );
        if (missing.length) await cache.addAll(missing);
        port.postMessage({ ok: true, count: list.length });
      } catch (error) {
        port.postMessage({ error: error.message });
      }
    })(),
  );
});
