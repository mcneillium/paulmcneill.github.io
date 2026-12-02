const packagedAndroid=location.hostname==='appassets.androidplatform.net' && !!window.LeonidaFiles;
const canInstallWeb =
  !packagedAndroid && isSecureContext && ['https:', 'http:'].includes(location.protocol) && 'serviceWorker' in navigator;
let installPrompt = null;
let installFinished = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
let shellRegistration;
if (canInstallWeb) {
  shellRegistration = navigator.serviceWorker.register('offline.js').catch(() => null);
}
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
});
async function offlineWorker() {
  const registration = await shellRegistration;
  if (!registration) throw Error('Open the secure web app and retry the map download.');
  if (registration.active) return registration.active;
  const worker = registration.installing || registration.waiting;
  if (!worker) throw Error('Offline setup is unavailable. Reload to retry.');
  return new Promise((resolve, reject) => {
    function check() {
      if (!['activated', 'redundant'].includes(worker.state)) return;
      worker.removeEventListener('statechange', check);
      if (worker.state === 'activated') resolve(worker);
      else reject(Error('Offline setup did not finish. Reconnect and reload to retry.'));
    }
    worker.addEventListener('statechange', check);
    check();
  });
}
window.addEventListener('appinstalled', () => {
  installPrompt = null;
  installFinished = true;
  document.querySelectorAll('[data-action="install"]').forEach((button) => button.remove());
  if (utilityKind === 'install') closeUtility();
});
function installAction(style = '') {
  return installFinished || packagedAndroid ? '' : action('install', 'Install app', style);
}
function installationHelp() {
  const apple =
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const message = !canInstallWeb
    ? 'Open Leonida Life through the Studio launcher on your computer or a trusted HTTPS address on your phone to install it.'
    : apple
      ? 'In Safari, tap Share, then Add to Home Screen. If prompted, enable Open as Web App and tap Add.'
      : 'Open your browser menu and choose Install app or Add to Home screen if offered. On a computer, look for the install icon in the address bar.';
  return (
    '<div class="install-note"><img src="life/assets/app-192.png" width="72" height="72" alt=""><p>' +
    message +
    '</p><p class="fine">Your route book saves on this device. Download the map regions for each route before going offline.</p></div>'
  );
}
async function installLife() {
  if (!installPrompt) return openUtility('install');
  const prompt = installPrompt;
  installPrompt = null;
  try {
    await prompt.prompt();
    await prompt.userChoice;
  } catch {
    openUtility('install');
  }
}

const coastSample = {
  name: 'Keys to Ocean Beach',
  stops: ['key-lento', 'corsair-key', 'deluge-ocean-beach'],
  visited: [],
};
const placeOf = (id) => findItem('place', id);
const currentTrip = () => state.trips.find((trip) => trip.id === state.activeTrip);
const nextStop = (trip) => trip.stops.find((id) => !trip.visited.includes(id));
function validTrip(trip) {
  if (!plain(trip) || typeof trip.name !== 'string' || !trip.name.trim() || trip.name.length > 64)
    return false;
  if (
    ![trip.stops, trip.visited].every(
      (list) => Array.isArray(list) && list.length <= places.length && new Set(list).size === list.length,
    )
  )
    return false;
  return (
    trip.stops.every((id) => typeof id === 'string' && placeOf(id)) &&
    trip.visited.every((id) => trip.stops.includes(id))
  );
}
function validTripBook(s) {
  return (
    Array.isArray(s.trips) &&
    s.trips.length <= 200 &&
    s.trips.every((t) => validTrip(t) && typeof t.id === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(t.id)) &&
    new Set(s.trips.map((t) => t.id)).size === s.trips.length &&
    (s.activeTrip === '' || s.trips.some((t) => t.id === s.activeTrip))
  );
}
function addTrip(data) {
  if (!validTrip(data) || state.trips.length >= 200)
    throw Error('Check the route name, stops and route book capacity (200 routes).');
  const trip = { id: uid(), name: data.name.trim(), stops: [...data.stops], visited: [...data.visited] };
  state.trips.push(trip);
  state.activeTrip = trip.id;
  return trip;
}
function persistTrip(message, focus) {
  const saved = save();
  if (route.view === 'routes') renderRouteBook();
  if (atlas) {
    renderAtlasPanels();
    paintTripLine();
  }
  if (focus) main.querySelector(focus)?.focus({ preventScroll: true });
  if (message && saved) notifyUser(message);
}
function routeSheetActions(place) {
  const trip = currentTrip();
  if (!trip?.stops.includes(place.id))
    return (
      '<div class="route-sheet-tools">' +
      action('trip-pin', 'Add to route', 'quiet', place.id) +
      namedView('routes', 'Route book', 'quiet') +
      '</div>'
    );
  const visited = trip.visited.includes(place.id);
  return (
    '<div class="route-sheet-tools"><span>' +
    esc(trip.name) +
    ' · Stop ' +
    (trip.stops.indexOf(place.id) + 1) +
    '</span>' +
    action('trip-visit', visited ? 'Undo visit' : 'Mark visited', '', place.id) +
    namedView('routes', 'Route book', 'quiet') +
    '</div>'
  );
}
function paintTripLine() {
  const layer = atlas?.frame.querySelector('.journey-layer');
  if (!layer) return;
  const ids = currentTrip()?.stops || [];
  const line = ids.join('/');
  if (layer.dataset.line === line) return;
  layer.dataset.line = line;
  layer.innerHTML =
    ids.length < 2
      ? ''
      : '<svg width="' +
        MAP.width +
        '" height="' +
        MAP.height +
        '" viewBox="0 0 ' +
        MAP.width +
        ' ' +
        MAP.height +
        '"><polyline points="' +
        ids.map((id) => placeOf(id).point.join(',')).join(' ') +
        '" fill="none" stroke="#ffe1ae" stroke-width="2.5" stroke-dasharray="7 6" vector-effect="non-scaling-stroke"/></svg>';
}
function placeTripLabels(marks, w, h, padding) {
  const step = 2 * padding + 1;
  const labels = [];
  for (const [px, py] of marks) {
    let located = false;
    for (const radius of [0, step, step * 2, step * 3]) {
      for (let n = 0; n < 8; n++) {
        const angle = (n * Math.PI) / 4;
        const lx = clamp(px + radius * Math.cos(angle), padding, w - padding),
          ly = clamp(py + radius * Math.sin(angle), padding, h - padding);
        if (labels.every(([a, b]) => Math.hypot(a - lx, b - ly) >= step - 2)) {
          labels.push([lx, ly]);
          located = true;
          break;
        }
      }
      if (located) break;
    }
    if (!located) labels.push([px, py]);
  }
  return labels;
}
// Fit the route and preserve the poster aspect ratio inside the ticket's map window.
function tripPlot(trip, w = 300, h = 228) {
  const points = trip.stops.map((id) => placeOf(id).point);
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  let x = MAP.width / 2,
    y = MAP.height / 2,
    span = MAP.height;
  if (points.length) {
    x = (Math.min(...xs) + Math.max(...xs)) / 2;
    y = (Math.min(...ys) + Math.max(...ys)) / 2;
    span = Math.max(
      900,
      (Math.max(...xs) - Math.min(...xs)) * 1.35,
      ((Math.max(...ys) - Math.min(...ys)) * 1.3 * w) / h,
    );
  }
  const scale = w / span;
  if (span <= MAP.width) x = clamp(x, span / 2, MAP.width - span / 2);
  const visibleHeight = h / scale;
  if (visibleHeight <= MAP.height) y = clamp(y, visibleHeight / 2, MAP.height - visibleHeight / 2);
  const projectPoint = ([px, py]) => [w / 2 + (px - x) * scale, h / 2 + (py - y) * scale];
  const marks = points.map(projectPoint);
  const labels = placeTripLabels(marks, w, h, 12);
  return (
    '<svg class="ticket-map" viewBox="0 0 ' +
    w +
    ' ' +
    h +
    '" role="img" aria-label="Stop order plotted on the Leonida print map">' +
    '<image href="life/assets/map-overview.webp" x="' +
    projectPoint([0, 0])[0] +
    '" y="' +
    projectPoint([0, 0])[1] +
    '" width="' +
    MAP.width * scale +
    '" height="' +
    MAP.height * scale +
    '" preserveAspectRatio="none"/>' +
    '<rect width="100%" height="100%" fill="#141321" opacity=".45"/><polyline fill="none" stroke="#ffdfaa" stroke-width="2.5" stroke-dasharray="5 4" points="' +
    marks.map((p) => p.join(',')).join(' ') +
    '"/>' +
    labels
      .map(
        ([x, y], i) =>
          '<line x1="' +
          marks[i][0] +
          '" y1="' +
          marks[i][1] +
          '" x2="' +
          x +
          '" y2="' +
          y +
          '" stroke="#fff1d8" stroke-width="1.5"/>',
      )
      .join('') +
    labels
      .map(
        ([x, y], i) =>
          '<g transform="translate(' +
          x +
          ' ' +
          y +
          ')"><circle r="11" fill="' +
          (trip.visited.includes(trip.stops[i]) ? '#99e0d4' : '#ffbc96') +
          '" stroke="#251c2b" stroke-width="2"/><text text-anchor="middle" y="4" fill="#281b29" font-size="12" font-weight="bold">' +
          (i + 1) +
          '</text></g>',
      )
      .join('') +
    '</svg>'
  );
}
function communityRows(items) {
  return items
    .map(
      ([id, name, area, real]) =>
        '<li>' +
        '<a href="'+discoveryPinHref(id)+'">'+esc(name)+'</a>' +
        '<small>' +
        esc(area) +
        '</small>' +
        (real ? '<small>Community real-world match · ' + esc(real) + '</small>' : '') +
        '</li>',
    )
    .join('');
}
function searchCommunity(limit = 20) {
  const input = main.querySelector('#community-search'),
    results = main.querySelector('#community-results');
  const words = normalise(input.value).split(' ').filter(Boolean);
  const rows = communityPlaces.filter(([, name, area, real]) => {
    const text = normalise([name, area, real].join(' '));
    return words.every((word) => text.includes(word));
  });
  results.innerHTML =
    '<p class="fine" role="status">' +
    rows.length +
    ' matches</p><ul>' +
    communityRows(rows.slice(0, limit)) +
    '</ul>' +
    (rows.length > limit ? action('community-more', 'Show more places', '', String(limit + 20)) : '');
}
function localArea(place) {
  if (!place) return '';
  const title = place.id === shop.id ? 'ocean beach' : normalise(place.title);
  const nearby = communityPlaces.filter(
    ([, name, area]) => area.split(',').some((s) => normalise(s) === title) || normalise(name) === title,
  );
  if (!nearby.length) return '';
  return (
    '<details class="area-directory"><summary>Places around ' +
    esc(place.title) +
    ' <small>' +
    nearby.length +
    '</small></summary><ul>' +
    communityRows(nearby) +
    '</ul></details>'
  );
}
function communityCredit(credit) {
  return (
    credit('https://github.com/fbritoferreira/gta6', 'Open GTA 6 Map · fbritoferreira') +
    ' · ' +
    credit('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') +
    ' · Selected fields grouped by area.'
  );
}
function tripRow(trip, id, i) {
  const p = placeOf(id),
    done = trip.visited.includes(id);
  const move = (direction, label, disabled) =>
    '<button type="button" class="route-arrow" data-action="trip-' +
    direction +
    '" data-id="' +
    id +
    '" aria-label="' +
    label +
    ' ' +
    esc(p.title) +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    (direction === 'up' ? '↑' : '↓') +
    '</button>';
  return (
    '<li class="trip-stop ' +
    (done ? 'visited' : '') +
    '"><button class="stop-stamp" type="button" aria-label="' +
    (done ? 'Undo visit to ' : 'Mark visited: ') +
    esc(p.title) +
    '" aria-pressed="' +
    done +
    '" data-action="trip-visit" data-id="' +
    id +
    '">' +
    (done ? '✓' : String(i + 1).padStart(2, '0')) +
    '</button><div class="stop-copy"><button data-action="locate" data-id="' +
    id +
    '">' +
    esc(p.title) +
    '</button><small>' +
    esc(findItem('region', p.region).title) +
    ' · ' +
    esc(p.grid) +
    '</small></div><div class="stop-edit">' +
    move('up', 'Move up', !i) +
    move('down', 'Move down', i === trip.stops.length - 1) +
    '<button type="button" class="route-arrow" data-action="trip-remove" data-id="' +
    id +
    '" aria-label="Remove ' +
    esc(p.title) +
    '">×</button></div></li>'
  );
}
const chartResize = new ResizeObserver((entries) => {
  for (const { target, contentRect } of entries) {
    if (!target.isConnected) {
      chartResize.unobserve(target);
      continue;
    }
    if (contentRect.width > 0 && contentRect.height > 0)
      target.innerHTML = tripPlot(currentTrip() || coastSample, contentRect.width, contentRect.height);
  }
});
function renderRouteBook() {
  chartResize.disconnect();
  const active = currentTrip(),
    trip = active || coastSample,
    next = nextStop(trip);
  const first = placeOf(trip.stops[0]),
    last = placeOf(trip.stops.at(-1));
  const regionIds = new Set(trip.stops.map((id) => placeOf(id).region));
  const art =
    first && first.region !== 'leonida-keys'
      ? ASSETS + first.region + '-card.webp'
      : ASSETS + 'keys-flight.webp';
  const menu = state.trips.map((t) => [t.id, t.name]);
  const available = places
    .filter((p) => !trip.stops.includes(p.id))
    .sort((a, b) => a.title.localeCompare(b.title));
  main.innerHTML =
    '<div class="route-page"><header class="route-mast"><div>' +
    kicker('MY SESSION') +
    '<h1>Route book</h1></div><div class="route-library">' +
    (menu.length
      ? '<label>Saved routes<select id="choose-trip">' + choices(menu, state.activeTrip) + '</select></label>'
      : '') +
    action('trip-new', 'New route') +
    '</div></header>' +
    '<article class="pass"><div class="pass-photo" style="background-image:linear-gradient(0deg,rgba(21,14,29,.95),rgba(21,14,29,.09) 88%),url(&quot;' +
    art +
    '&quot;)">' +
    '<span class="pass-label">' +
    (active ? 'PERSONAL ITINERARY' : 'FEATURED ITINERARY') +
    '</span><div><h2>' +
    esc(trip.name) +
    '</h2><p>' +
    esc(first?.title || 'Choose your first stop') +
    (last && last !== first ? ' <span>→</span> ' + esc(last.title) : '') +
    '</p></div></div>' +
    '<div class="pass-chart"><div class="plot-window">' +
    tripPlot(trip) +
    '</div><div class="pass-folio"><b>' +
    trip.stops.length +
    ' stops</b><span>' +
    regionIds.size +
    ' ' +
    (regionIds.size === 1 ? 'region' : 'regions') +
    '</span></div></div></article>' +
    '<div class="route-body"><section class="trip-main"><div class="route-line"><h2>Itinerary</h2><span>' +
    (active ? trip.visited.length + ' / ' + trip.stops.length + ' visited' : 'Preview') +
    '</span></div>' +
    (active
      ? '<ol class="trip-stops">' +
        trip.stops.map((id, i) => tripRow(trip, id, i)).join('') +
        '</ol><div class="add-stop"><label>Add a place<select id="new-stop">' +
        choices(
          available.map((p) => [p.id, p.title]),
          available[0]?.id,
        ) +
        '</select></label>' +
        (available.length ? action('trip-add', 'Add stop') : '') +
        '</div>'
      : '<ol class="sample-stops">' +
        trip.stops
          .map(
            (id, i) => '<li><b>' + String(i + 1).padStart(2, '0') + '</b>' + esc(placeOf(id).title) + '</li>',
          )
          .join('') +
        '</ol>' +
        action('trip-sample', 'Save this route', 'primary')) +
    (active ? localArea(placeOf(next)) : localArea(first)) +
    '<details class="area-directory" id="community-directory"><summary>Community place directory <small>' +
    communityPlaces.length.toLocaleString('en-GB') +
    '</small></summary><label>Search places or real-world counterparts<input id="community-search" type="search"></label><div id="community-results"></div><p class="fine">' +
    '</p></details>' +
    '</section><aside class="trip-tools">' +
    (active
      ? '<div class="next-destination">' +
        kicker(next ? 'NEXT STOP' : 'ROUTE STATUS') +
        '<h2>' +
        esc(next ? placeOf(next).title : trip.stops.length ? 'Route complete' : 'Ready to plan') +
        '</h2>' +
        (next ? action('locate', 'Open on atlas', 'primary', next, 'waypoint') : '') +
        '</div>' +
        '<label>Route name<input id="trip-name" maxlength="64" value="' +
        esc(trip.name) +
        '"></label>' +
        (canInstallWeb && trip.stops.length
          ? action('trip-pack', 'Download route maps') +
            '<p id="trip-pack-status" class="fine" role="status"></p>'
          : '') +
        (trip.stops.length ? action('trip-postcard', 'Export route postcard') : '') +
        action('trip-delete', 'Delete route', 'quiet')
      : '<h2>Carry a route</h2><p>Save an itinerary, mark places as you visit and take its map regions offline.</p>') +
    (packagedAndroid?'<p class="fine">All six map regions are installed for offline use.</p>':'')+'<label class="route-upload">Import route postcard<input type="file" accept="image/png,.png" id="trip-file"></label><p class="fine">An original Leonida Life postcard carries its stop order and visited places.</p>' +
    installAction('quiet') +
    '</aside></div></div>';
  chartResize.observe(main.querySelector('.plot-window'));
  updateTripPackStatus();
  main.querySelector('#community-directory').addEventListener('toggle', (e) => {
    if (e.target.open) searchCommunity();
  });
  main.querySelector('#community-search').addEventListener('input', () => searchCommunity());
}
async function updateTripPackStatus() {
  const el = main.querySelector('#trip-pack-status');
  if (!el) return;
  const regions = new Set(currentTrip().stops.map((id) => placeOf(id).region));
  try {
    const cache = await caches.open('leonida-map-' + MAP.revision);
    const saved = new Set((await cache.keys()).map((req) => req.url));
    const complete = [...regions].filter((id) =>
      regionMapFiles(id).every((file) => saved.has(new URL(file, document.baseURI).href)),
    ).length;
    el.textContent = complete + ' of ' + regions.size + ' map regions ready offline on this device.';
  } catch {
    el.textContent = 'Offline map storage is unavailable.';
  }
}
function addTripStop(id) {
  if (!placeOf(id)) return;
  const trip = currentTrip() || addTrip({ name: 'My route', stops: [], visited: [] });
  if (!trip.stops.includes(id)) trip.stops.push(id);
  persistTrip('Added to ' + trip.name + '.');
}
function shiftStop(id, direction) {
  const trip = currentTrip(),
    i = trip.stops.indexOf(id),
    j = i + direction;
  if (i < 0 || j < 0 || j >= trip.stops.length) return;
  [trip.stops[i], trip.stops[j]] = [trip.stops[j], trip.stops[i]];
  persistTrip('Stop order saved.', '[data-action="locate"][data-id="' + id + '"]');
}
const tripActions = {
  'community-more': (_, limit) => searchCommunity(Number(limit)),
  install: () => guarded(installLife),
  'trip-sample': () =>
    guarded(() => {
      addTrip(coastSample);
      persistTrip('Route saved.');
    }),
  'trip-new': () =>
    guarded(() => {
      addTrip({ name: 'My route', stops: [], visited: [] });
      persistTrip('', '#trip-name');
      document.querySelector('#trip-name')?.select();
    }),
  'trip-pin': (_, id) => guarded(() => addTripStop(id)),
  'trip-add': () => guarded(() => addTripStop(document.querySelector('#new-stop').value)),
  'trip-up': (_, id) => shiftStop(id, -1),
  'trip-down': (_, id) => shiftStop(id, 1),
  'trip-visit': (_, id) => {
    const t = currentTrip();
    if (!t?.stops.includes(id)) return;
    t.visited = t.visited.includes(id) ? t.visited.filter((s) => s !== id) : [...t.visited, id];
    persistTrip('', '[data-action="trip-visit"][data-id="' + id + '"]');
  },
  'trip-remove': (_, id) => {
    const t = currentTrip(),
      before = [...t.stops],
      visited = [...t.visited];
    t.stops = t.stops.filter((s) => s !== id);
    t.visited = t.visited.filter((s) => s !== id);
    persistTrip();
    notifyUser('Stop removed.', () => {
      t.stops = before;
      t.visited = visited;
      persistTrip();
    });
  },
  'trip-delete': () => {
    const trip = currentTrip();
    if (!trip) return;
    state.trips = state.trips.filter((t) => t !== trip);
    state.activeTrip = state.trips.at(-1)?.id || '';
    persistTrip();
    notifyUser('Route deleted.', () => {
      state.trips.push(trip);
      state.activeTrip = trip.id;
      persistTrip();
    });
  },
  'trip-pack': (button) =>
    guarded(async () => {
      const trip = currentTrip(),
        ids = new Set(trip.stops.map((id) => placeOf(id).region));
      button.disabled = true;
      button.textContent = 'Downloading…';
      try {
        if (!(await shellRegistration)) throw Error('Offline setup failed. Reopen the secure app and retry.');
        for (const region of ids) await downloadPack(region);
        await updateTripPackStatus();
        notifyUser('Route maps ready offline.');
      } finally {
        button.disabled = false;
        button.textContent = 'Download route maps';
      }
    }),
  'trip-postcard': () => guarded(() => exportPostcard(currentTrip())),
};
document.addEventListener('change', (e) => {
  if (e.target.id === 'choose-trip') {
    state.activeTrip = e.target.value;
    persistTrip('', '#choose-trip');
  }
  if (e.target.id === 'trip-name') {
    const t = currentTrip();
    t.name = e.target.value.trim() || t.name;
    // Keep other controls mounted so a tap away from the input still activates its target.
    e.target.value = t.name;
    main.querySelector('.pass h2').textContent = t.name;
    main.querySelector('#choose-trip').selectedOptions[0].textContent = t.name;
    save();
  }
  if (e.target.id === 'trip-file') {
    const file = e.target.files[0],
      key = STATE_KEY;
    if (file)
      guarded(async () => {
        const data = await readPostcard(file);
        if (key !== STATE_KEY || route.view !== 'routes') return;
        addTrip(data);
        persistTrip('Imported as a new route.');
      });
    e.target.value = '';
  }
});

;
function museumGame() {
  return legacyGames.find((g) => g.id === state.legacy.current) || legacyGames[0];
}
const cityReturns = [
  { city: 'Liberty City', ids: ['gta', 'lcs', 'advance', 'iii', 'iv', 'lost', 'tony', 'ctw'] },
  { city: 'Vice City', ids: ['vcs', 'vice', 'vi'] },
  { city: 'Los Santos', ids: ['sa', 'v', 'online'] },
  { city: 'London', ids: ['london61', 'london69'] },
];
function museumConnections(game) {
  const group = cityReturns.find((row) => row.ids.includes(game.id));
  if (!group) return '';
  return (
    '<section class="city-return"><h2>Revisit ' +
    group.city +
    '</h2><div>' +
    group.ids
      .filter((id) => id !== game.id)
      .map((id) => {
        const other = legacyGames.find((g) => g.id === id);
        return action('museum-go', other.short + ' · ' + other.year, 'quiet', id);
      })
      .join('') +
    '</div></section>'
  );
}
function moveMuseum(id) {
  const game = legacyGames.find((g) => g.id === id);
  if (!game) return;
  state.legacy.current = id;
  save();
  if (location.hash.startsWith('#legacy/game/')) history.replaceState(history.state, '', '#legacy/game/'+id);
  renderLegacy();
  document.querySelector('#museum-title').focus({ preventScroll: true });
}
function renderLegacy() {
  const [, kind, id] = location.hash.slice(1).split('/');
  if (kind === 'game' && legacyGames.some(game => game.id === id) && state.legacy.current !== id) {
    state.legacy.current = id;
    save();
  }
  const game = museumGame(),
    i = legacyGames.indexOf(game),
    seen = state.legacy.stamps.includes(game.id);
  const select = legacyGames.map((g) => [g.id, g.year + ' · ' + g.short]);
  main.innerHTML =
    '<div class="museum"><header class="museum-head"><div>' +
    kicker('ELPABLO Studios') +
    '<h1>The GTA legacy</h1></div><label>Jump to a release<select id="museum-select">' +
    choices(select, game.id) +
    '</select></label></header>' +
    '<nav class="era-tabs" aria-label="Series eras">' +
    legacyEras
      .map(
        (e, n) =>
          '<button data-action="museum-go" data-id="' +
          legacyGames.find((g) => g.era === n).id +
          '" aria-pressed="' +
          (n === game.era) +
          '">' +
          e +
          '</button>',
      )
      .join('') +
    '</nav>' +
    '<article class="museum-exhibit era-' +
    game.era +
    '"><div class="museum-cover" style="background-image:linear-gradient(0deg,#171320 1%,transparent 72%),url(life/assets/legacy-' +
    game.era +
    '.webp)"><span class="museum-year">' +
    game.year +
    '</span><div>' +
    kicker(legacyEras[game.era]) +
    '<h2 id="museum-title" tabindex="-1">' +
    esc(game.short) +
    '</h2><p>' +
    esc(game.setting) +
    '</p></div></div>' +
    '<div class="museum-story"><h3>' +
    esc(game.headline) +
    '</h3><p>' +
    esc(game.story) +
    '</p><p class="museum-cast">' +
    esc(game.people) +
    '</p>' +
    '</div></article>' +
    '<div class="museum-challenge"><div>' +
    kicker('ON YOUR NEXT PLAYTHROUGH') +
    '<p>' +
    esc(game.challenge) +
    '</p></div>' +
    action('museum-stamp', seen ? 'Stamped ✓' : 'Stamp my passport', seen ? '' : 'primary', game.id) +
    '</div>' +
    '<div class="museum-controls">' +
    (i ? action('museum-go', '← Previous', '', legacyGames[i - 1].id) : '') +
    action('museum-ask', 'Ask about ' + game.short, '', game.id) +
    (i < legacyGames.length - 1
      ? action('museum-go', 'Next release →', 'primary', legacyGames[i + 1].id)
      : namedView('atlas', 'Explore Leonida', 'primary')) +
    '</div>' +
    (game.id==='sa'?'<section class="city-return"><h2>Cheats for San Andreas</h2><a href="#classic-codes">Browse keyboard and PlayStation inputs</a></section>':'') +
    museumConnections(game) +
    '<section class="passport"><div><h2>My passport</h2><span>' +
    state.legacy.stamps.length +
    ' / ' +
    legacyGames.length +
    ' stamped</span></div><ol>' +
    legacyGames
      .map(
        (g) =>
          '<li><button data-action="museum-go" data-id="' +
          g.id +
          '" aria-current="' +
          (g.id === game.id ? 'step' : 'false') +
          '"><small>' +
          g.year +
          (state.legacy.stamps.includes(g.id) ? ' ✓' : '') +
          '</small>' +
          esc(g.short) +
          '</button></li>',
      )
      .join('') +
    '</ol></section></div>';
}
const museumActions = {
  'museum-go': (_, id) => moveMuseum(id),
  'museum-stamp': (_, id) => {
    const s = state.legacy.stamps;
    state.legacy.stamps = s.includes(id) ? s.filter((v) => v !== id) : [...s, id];
    save();
    renderLegacy();
    main.querySelector('[data-action="museum-stamp"]').focus({ preventScroll: true });
  },
  'museum-ask': (_, id) => {
    resetDispatch();
    dispatchGame = id;
    nav('assistant');
  },
};
document.addEventListener('change', (e) => {
  if (e.target.id === 'museum-select') moveMuseum(e.target.value);
});

;
let dispatchGame = 'auto',
  dispatchEngine = isHosted ? 'studio' : location.protocol === 'file:' ? 'reference' : 'pocket';
let dispatchRecall = false,
  dispatchTurns = [],
  dispatchRun = null,
  dispatchStatus = '',
  pocketLoad = null;
const pocketCache = 'leonida-pocket-smollm2-135m-q4-v1';
const gameAliases = {
  gta: ['gta 1', 'gta i', 'first gta', 'original gta'],
  gta2: ['gta 2', 'gta ii', 'anywhere city', 'claude speed'],
  iii: ['gta iii', 'gta 3', 'claude'],
  iv: ['gta iv', 'gta 4', 'niko bellic', 'niko'],
  v: ['gta v', 'gta 5', 'franklin clinton', 'michael de santa', 'trevor philips'],
  vi: ['gta vi', 'gta 6', 'leonida', 'jason duval', 'lucia caminos'],
  sa: ['san andreas', 'cj', 'carl johnson', 'grove street families'],
  vice: ['vice city', 'tommy vercetti'],
  vcs: ['vice city stories', 'victor vance'],
  lcs: ['liberty city stories', 'toni cipriani'],
  lost: ['lost and damned', 'johnny klebitz'],
  tony: ['ballad of gay tony', 'luis lopez', 'luis fernando lopez'],
  ctw: ['chinatown wars', 'huang lee'],
  online: ['gta online'],
  advance: ['gta advance'],
};
async function saveDocument(blob, name) {
  if (packagedAndroid) {
    const reader = new FileReader();
    reader.onload = () => window.LeonidaFiles.save(name, blob.type, String(reader.result).split(',')[1]);
    reader.onerror = () => notifyUser('Could not read the export.');
    reader.readAsDataURL(blob);
    return;
  }
  const link = document.createElement('a'),
    url = URL.createObjectURL(blob);
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function detectGames(question) {
  const q = ' ' + normalise(question).replaceAll('grand theft auto', 'gta') + ' ';
  const matches = legacyGames
    .flatMap((game) => (gameAliases[game.id] || [game.short]).map((a) => [game.id, normalise(a)]))
    .filter(([, a]) => q.includes(' ' + a + ' '))
    .sort((a, b) => b[1].length - a[1].length);
  return [
    ...new Set(
      matches
        .filter(([, a], i) => !matches.slice(0, i).some(([, longer]) => longer.includes(a)))
        .map(([id]) => id),
    ),
  ];
}
function retrieveDispatch(question, ids) {
  const ignore = new Set(
    'the a an gta auto theft grand how where what do does can my as is it that tell me for in of on to and are who i you about game games play'.split(
      ' ',
    ),
  );
  const words = [
    ...new Set(
      normalise(question)
        .split(' ')
        .filter((w) => w.length > 1 && !ignore.has(w)),
    ),
  ];
  const candidates = [];
  function add(title, text, url, boost = 0, extra = '', pinId = '', localPath = '') {
    if (!text || !/^https:\/\//.test(url || '')) return;
    const head = normalise(title),
      body = normalise(text + ' ' + extra);
    let score = boost;
    for (const word of words) {
      if ((' ' + head + ' ').includes(' ' + word + ' ')) score += 5;
      if ((' ' + body + ' ').includes(' ' + word + ' ')) score += 1;
    }
    if (head.length > 3 && normalise(question).includes(head)) score += 10;
    if (score > 0) candidates.push({ title, text, url, score, pinId, localPath });
  }
  for (const g of legacyGames.filter((g) => ids.includes(g.id))) {
    add(
      g.title,
      'First release: ' + g.year + '. Setting: ' + g.setting + '. Playable: ' + g.people + '. ' + g.story,
      g.source,
      3,
      'characters protagonist', '', '#legacy/game/'+g.id,
    );
  }
  if (ids.includes('vi')) {
    const phrase = ' ' + normalise(question) + ' ';
    if (/rating|speed|acceleration|handling|strength|tuning/i.test(question)) {
      for (const [name,maker,,stats] of vehicleResearch) {
        const shortName=normalise(name).replace(normalise(maker),'').trim();
        if (!stats || !(phrase.includes(' '+normalise(name)+' ') || (shortName.length>3 && phrase.includes(' '+shortName+' ')))) continue;
        add(name, name+' · '+ratingLabels.map((label,i)=>label+' '+stats[i].toFixed(1)+'/10').join(', ')+'.',
          'https://meowdb.com/gta6/vehicles',30,'','','#database/vehicles/q='+encodeURIComponent(name));
      }
    }
    if (/animal|wildlife|species|study|bird|fish/i.test(question)) {
      for (const row of wildlifeResearch) if (phrase.includes(' '+normalise(row.name)+' ')) {
        add(row.name,row.name+' appears in the '+row.group+' checklist.'+(row.photo?' Its real-world identification photo is available in the database.':''),
          row.source,26,'','','#database/wildlife/q='+encodeURIComponent(row.name));
      }
    }
    const questionField = /reward|earn|payout/i.test(question) ? 'reward' :
      /require|unlock|prerequisite/i.test(question) ? 'requirement' :
      /objective|task/i.test(question) ? 'objectives' : /where|start|contact/i.test(question) ? 'start' : '';
    if (questionField) for (const mission of missions) {
      if (!allowed(mission,state) || !phrase.includes(' '+normalise(mission.title)+' ')) continue;
      const facts = missionEvidence[mission.source];
      const guide = findItem('guide',mission.guide);
      if (!facts || !guide || !allowed(guide,state)) continue;
      const value = facts[questionField];
      const fieldName = {reward:'Reward',requirement:'Requirements',objectives:'Listed objectives',start:'Starting location'}[questionField];
      if (value) add(mission.title,fieldName+' · '+(Array.isArray(value)?value.join(' → '):value),mission.source,35,'','','#guides/guide/'+guide.id);
    }
    for(const [model,gameName,category] of communityReference.vehicles) {
      if(![model,gameName].some(id=>phrase.includes(' '+normalise(id)+' '))) continue;
      add(model,model+' is listed under '+category+' in the GTA VI vehicle compendium. Its game-name identifier is '+gameName+'.',
        repositoryURL(0),12,'vehicle model scan','','#garage/model/'+encodeURIComponent(model));
    }
    if (words.length) for (const row of discoveryRecords().rows) {
      if (state.spoilers && !publicDiscoveryKinds.has(row.kind)) continue;
      const name = normalise(row.name);
      if (name.length < 4 || !phrase.includes(' ' + name + ' ')) continue;
      const text = [row.type, discoveryArea(row), 'Community map coordinates ' + row.x + ', ' + row.y].filter(Boolean).join('. ') + '.';
      add(row.name, text, discoverySource, 15, row.category, row.id);
    }
    for (const i of library) {
      if (!allowed(i, state)) continue;
      const steps = (i.steps || []).map((s) => [s.title, s.body].filter(Boolean).join(' ')).join(' ');
      add(
        i.title,
        [i.summary, i.encounter?.landmark, i.prerequisite, i.instructions, steps, i.caption].filter(Boolean).join(' ').slice(0, 1600),
        i.source,
        0,
        i.category, '', pathFor(({guide:'guides',mission:'guides',entry:'field',station:'radio',region:'atlas',place:'atlas'})[i.type],i,i.region),
      );
      if (i.broadcast) {
        const b = i.broadcast;
        for (const [song, artist] of b.tracks || [])
          add(song, artist + ' performs ' + song + ' on ' + b.title + '.', CREDIT_SOURCE, 0, b.title);
        if (b.hosts?.length)
          add(b.title + ' hosts', b.title + ' is hosted by ' + b.hosts.join(', ') + '.', CREDIT_SOURCE);
      }
    }
  }
  if(ids.includes('sa')) {
    const requested= /playstation|\bps[2-5]?\b/i.test(question)?'PlayStation':/\bpc\b|keyboard/i.test(question)?'PC keyboard':'';
    const terms=words.filter(word=>!['san','andreas','cheat','cheats','code','codes','playstation','pc','keyboard','ps2','ps3','ps4','ps5'].includes(word));
    if(terms.length) for(const [platform,category,effect,code] of communityReference.classic) {
      if(requested && platform!==requested || classicConflicts.has(platform+'|'+code)) continue;
      if(!terms.some(term=>normalise(effect+' '+code).split(' ').includes(term))) continue;
      add(effect+' · '+platform,effect+' in classic GTA San Andreas. '+platform+' input: '+code+'.',
        repositoryURL(2),words.includes(normalise(code))?40:requested || /cheat|code/i.test(question)?18:0,category,'','#classic-codes/'+(platform==='PlayStation'?'ps':'pc')+'/'+encodeURIComponent(code));
    }
  }
  return candidates.sort((a, b) => b.score - a.score).slice(0, 4);
}
function stopDispatch() {
  if (dispatchRun) {
    dispatchRun.abort();
    dispatchRun = null;
  }
  dispatchStatus = '';
}

function checkedDispatchAnswer(question, ids, notes, proposed) {
  const game = ids.length===1 && legacyGames.find(g=>g.id===ids[0]);
  if (game && /^(?:who (?:do|can) (?:you|we|i) play as|who (?:is|are) the (?:playable characters?|main protagonists?))\b/i.test(question) &&
      !/\b(mission|chapter|heist)\b/i.test(question)) {
    return game.people + ' · ' + game.title;
  }
  const quote = proposed.trim();
  if (quote.length>=9 && notes.some(n=>n.text.includes(quote))) return quote;
  const first=notes[0];
  return first ? first.title + '\n' + first.text : 'The current guide has no matching reference for this question.';
}
function resetDispatch() {
  stopDispatch();
  dispatchTurns = [];
  dispatchGame = 'auto';
  dispatchRecall = false;
}
function dispatchRefresh() {
  if (route?.view === 'assistant') renderDispatch();
}
async function pocketModel(signal) {
  if (!pocketLoad) {
    pocketLoad = (async () => {
      const count = Number(document.documentElement.dataset.pocketParts) || 1;
      const modelFiles = count === 1 ? ['life/pocket/guide.gguf'] :
        Array.from({length:count}, (_, i) => 'life/pocket/guide-' + (i + 1) + '.bin');
      const cache = !packagedAndroid && 'caches' in window ? await caches.open(pocketCache) : null;
      if (cache) {
        for (const path of ['life/pocket/wllama.mjs', 'life/pocket/wllama.wasm', ...modelFiles])
          if (!(await cache.match(path))) await cache.add(path);
      }
      const { Wllama } = await import('./pocket/wllama.mjs');
      const runner = new Wllama(
        { 'single-thread/wllama.wasm': new URL('life/pocket/wllama.wasm', document.baseURI).href },
        { suppressNativeLog: true },
      );
      try {
        const pieces = [];
        for (const path of modelFiles) {
          const response = (await cache?.match(path)) || (await fetch(path));
          if (!response.ok) throw Error('The Pocket model could not be opened.');
          pieces.push(await response.blob());
        }
        const model = pieces.length === 1 ? pieces[0] : new Blob(pieces);
        await runner.loadModel([model], { n_ctx: 1536, n_threads: 1, n_batch: 64 });
        return runner;
      } catch (error) {
        await runner.exit().catch(() => {});
        throw error;
      }
    })().catch((error) => {
      pocketLoad = null;
      throw error;
    });
  }
  const runner = await pocketLoad;
  signal.throwIfAborted();
  return runner;
}
let pocketGeneration = Promise.resolve();
function pocketReply(question, evidence, recall, history, signal) {
  const run = async () => {
    signal.throwIfAborted();
    const model = await pocketModel(signal);
    const messages = [
      {
        role: 'system',
        content:
          'You answer questions about Grand Theft Auto games. Give a short, direct answer. ' +
          (recall ? 'Say when uncertain.' : 'Select the shortest complete passage from the reference that answers the question. Copy the passage exactly.'),
      },
      ...history.slice(-2).map((m) => ({ ...m, content: m.content.slice(0, 200) })),
      {
        role: 'user',
        content: (evidence ? 'Reference: ' + evidence.slice(0, 1850) + '\n\n' : '') + question,
      },
    ];
    return model.createChatCompletion(messages, {
      nPredict: 92,
      abortSignal: signal,
      sampling: { temp: 0.1, top_k: 10 },
      useCache: true,
    });
  };
  const result = pocketGeneration.then(run);
  pocketGeneration = result.catch(() => {});
  return result;
}
async function askDispatch(question) {
  question = question.trim().slice(0, 700);
  if (!question || dispatchRun) return;
  const found = detectGames(question);
  const ids = [
    ...(found.length
      ? found
      : dispatchGame !== 'auto'
        ? [dispatchGame]
        : dispatchTurns.at(-1)?.ids || ['vi']),
  ];
  if (ids.includes('iv') && /episodes?|expansions?/i.test(question)) {
    for (const id of ['lost', 'tony']) if (!ids.includes(id)) ids.push(id);
  }
  const notes = retrieveDispatch(question, ids);
  const history = dispatchTurns.slice(-2).flatMap((t) => [
    { role: 'user', content: t.question },
    { role: 'assistant', content: t.answer.slice(0, 600) },
  ]);
  const scope = ids.map((id) => legacyGames.find((g) => g.id === id).short).join(' / ');
  const recall = dispatchRecall;
  const engine = dispatchEngine;
  const controller = new AbortController();
  dispatchRun = controller;
  const turn = { question, ids, scope, notes, answer: '', label: '', recall };
  dispatchTurns.push(turn);
  dispatchTurns = dispatchTurns.slice(-10);
  dispatchStatus = engine === 'pocket' ? 'Opening Pocket AI and reading the guide…' : 'Reading the guide…';
  dispatchRefresh();
  try {
    const evidence = notes
      .map((n) => n.title + ' — ' + n.text)
      .join('\n')
      .slice(0, 5500);
    if (engine === 'reference' || (!notes.length && !recall)) {
      turn.answer =
        notes[0]?.text ||
        'I could not find a matching entry. Try the game title and a character, shop or mission name.';
      turn.label = 'Guide lookup';
    } else if (engine === 'studio') {
      const res = await api('assistant', {
        question,
        evidence: 'Selected game: ' + scope + '\n' + evidence,
        history,
        recall,
      });
      if (controller.signal.aborted) return;
      turn.answer = res.answer;
      turn.label = 'Studio AI · ' + res.model;
    } else {
      turn.answer = (
        await pocketReply(scope + ' · ' + question, evidence, recall, history, controller.signal)
      ).trim();
      if (!turn.answer) throw Error('The model returned an empty answer.');
      turn.label = 'Pocket AI · SmolLM2';
    }
    if (!recall && notes.length) {
      const checked=checkedDispatchAnswer(question,ids,notes,turn.answer);
      if (checked!==turn.answer && engine!=='reference') turn.label+=' · guide reference';
      turn.answer=checked;
    }
  } catch (err) {
    if (controller.signal.aborted) return;
    turn.label = 'Guide lookup · AI unavailable';
    turn.answer =
      (engine === 'studio'
        ? 'Choose Pocket AI to use the bundled model. '
        : 'Pocket AI could not run on this device. ') +
      (notes[0]?.text || 'No matching reference was found.');
  } finally {
    if (dispatchRun === controller) {
      dispatchRun = null;
      dispatchStatus = '';
      dispatchRefresh();
      if (matchMedia('(pointer:fine)').matches)
        main.querySelector('#dispatch-input')?.focus({ preventScroll: true });
    }
  }
}
function dispatchBubble(t) {
  return (
    '<article class="dispatch-turn"><p class="dispatch-question">' +
    esc(t.question) +
    '</p><p class="kicker">' +
    esc(t.label || dispatchStatus || 'Stopped') +
    '</p>' +
    (t.answer ? '<p class="dispatch-answer">' + esc(t.answer) + '</p>' : '') +
    (t.recall && t.label.includes('AI')
      ? '<small>Includes model recall. Check details against a reference.</small>'
      : '') +
    (t.notes.length
      ? '<details><summary>Guide references · ' +
        t.notes.length +
        '</summary>' +
        t.notes
          .map((n) => '<p>' + '<strong>' + esc(n.title) + '</strong>' + '<br>' + esc(n.text.slice(0, 550)) +
            (n.pinId ? '<br><a href="' + discoveryPinHref(n.pinId) + '">Open ' + esc(n.title) + ' on the discovery map</a>' : '') +
            (n.localPath ? '<br><a href="'+esc(n.localPath)+'">Open catalogue entry</a>' : '') + '</p>')
          .join('') +
        '</details>'
      : '') +
    (t.answer ? action('dispatch-report', 'Flag answer', 'quiet', String(dispatchTurns.indexOf(t))) : '') +
    '</article>'
  );
}
function renderDispatch() {
  const engines = [
    ...(isHosted ? [['studio', 'Studio AI · this PC']] : []),
    ...(location.protocol !== 'file:'
      ? [['pocket', packagedAndroid ? 'Pocket AI · installed' : 'Pocket AI · 105 MB on first use']]
      : []),
    ['reference', 'Guide lookup'],
  ];
  main.innerHTML =
    '<section class="dispatch-page"><header class="dispatch-head"><div>' +
    kicker('LEONIDA LIFE · FIELD DESK') +
    '<h1>Ask Dispatch</h1><p>Ask about a place, a playthrough or the history of GTA.</p></div><span class="dispatch-wave" aria-hidden="true">▂▄▆▃▇▂▅▃</span></header>' +
    '<div class="dispatch-layout"><div><div class="dispatch-transcript" aria-live="polite">' +
    dispatchTurns.map(dispatchBubble).join('') +
    '</div><form id="dispatch-form"><label for="dispatch-input">Your question</label><textarea id="dispatch-input" rows="3" maxlength="700" required placeholder="Who do you play as in San Andreas?"></textarea><div><button type="submit" class="button primary" ' +
    (dispatchRun ? 'disabled' : '') +
    '>Ask Dispatch</button>' +
    (dispatchRun ? action('dispatch-stop', 'Stop') : '') +
    '</div></form>' +
    (!dispatchTurns.length
      ? '<div class="dispatch-prompts">' +
        [
          'Who do you play as in San Andreas?',
          'Where is De’Luge Swimwear in GTA VI?',
          'How do GTA IV’s episodes connect?',
        ]
          .map((q) => action('dispatch-prompt', q, 'quiet', q))
          .join('') +
        '</div>'
      : '') +
    '</div>' +
    '<aside><h2>Field desk</h2><label>Game<select id="dispatch-game">' +
    choices([['auto', 'Detect from question'], ...legacyGames.map((g) => [g.id, g.short])], dispatchGame) +
    '</select></label><label>Answer engine<select id="dispatch-engine">' +
    choices(engines, dispatchEngine) +
    '</select></label><label class="recall-option"><input type="checkbox" id="dispatch-recall" ' +
    (dispatchRecall ? 'checked' : '') +
    '> Allow general model knowledge and spoilers</label>' +
    '<p class="fine">Guide references respect your chapter. AI can make mistakes. Chat history clears when you switch profiles or close the app.</p>' +
    action('dispatch-clear', 'Clear conversation', 'quiet') +
    namedView('legacy', 'Open the GTA legacy') +
    (pendingFlags().length
      ? '<p>' +
        pendingFlags().length +
        ' reports on this device.</p>' +
        action('flag-export', 'Export reports') +
        (isHosted || studioFeedbackURL ? action('flag-retry', 'Retry submission') : '') +
        action('flag-clear', 'Clear local reports', 'quiet')
      : '') +
    '</aside></div></section>';
}
const dispatchActions = {
  'dispatch-prompt': (_, q) => askDispatch(q),
  'dispatch-stop': () => {
    stopDispatch();
    dispatchRefresh();
  },
  'dispatch-clear': () => {
    stopDispatch();
    dispatchTurns = [];
    dispatchRefresh();
  },
};
document.addEventListener('submit', (e) => {
  if (e.target.id === 'dispatch-form') {
    e.preventDefault();
    askDispatch(document.querySelector('#dispatch-input').value);
  }
});
document.addEventListener('change', (e) => {
  if (!['dispatch-engine', 'dispatch-game', 'dispatch-recall'].includes(e.target.id)) return;
  stopDispatch();
  if (e.target.id === 'dispatch-engine') dispatchEngine = e.target.value;
  else if (e.target.id === 'dispatch-game') {
    dispatchGame = e.target.value;
    dispatchTurns = [];
  } else {
    dispatchRecall = e.target.checked;
    dispatchTurns = [];
  }
  dispatchRefresh();
});

;
// Android packaging can set this same-origin-independent studio reporting endpoint.
const studioFeedbackURL = '';

;
const flagKey = () => 'leonida-dispatch-reports-' + STATE_KEY;
function pendingFlags() {
  try {
    return JSON.parse(localStorage.getItem(flagKey()) || '[]');
  } catch {
    return [];
  }
}
function flagPanel(index) {
  const turn = dispatchTurns[index];
  if (!turn) return '';
  const endpoint = isHosted || studioFeedbackURL;
  return (
    '<p>Include this question, answer and engine name in your report.</p><label>Reason<select id="flag-reason">' +
    choices(
      ['Inaccurate answer', 'Spoiler', 'Unsafe or offensive', 'Other'].map((s) => [s, s]),
      'Inaccurate answer',
    ) +
    '</select></label><p class="fine">' +
    (endpoint
      ? 'The studio receives the report when you submit it.'
      : 'This build saves reports on this device. Export them to share with the studio.') +
    '</p>' +
    action('flag-submit', endpoint ? 'Submit report' : 'Flag on this device', 'primary', String(index))
  );
}
async function sendFlags(key) {
  const address = isHosted ? '/api/assistant-report' : studioFeedbackURL;
  if (!address) return false;
  const reports = JSON.parse(localStorage.getItem(key) || '[]');
  for (const item of reports) {
    const result = await fetch(address, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      body: JSON.stringify(item),
      signal: AbortSignal.timeout(12000),
    });
    if (!result.ok) throw Error('Report saved on this device. Retry when connected.');
    const remaining = JSON.parse(localStorage.getItem(key) || '[]').filter((r) => r.id !== item.id);
    localStorage.setItem(key, JSON.stringify(remaining));
  }
  return true;
}
const flagActions = {
  'dispatch-report': (_, i) => openUtility('flag', Number(i)),
  'flag-submit': (_, i) =>
    guarded(async () => {
      const t = dispatchTurns[Number(i)];
      if (!t) return;
      const key = flagKey(),
        rows = pendingFlags();
      if (rows.length >= 100) throw Error('Export the pending reports first.');
      rows.push({
        id: uid(),
        reason: document.querySelector('#flag-reason').value,
        game: t.scope,
        engine: t.label,
        question: t.question,
        answer: t.answer.slice(0, 4000),
      });
      localStorage.setItem(key, JSON.stringify(rows));
      closeUtility();
      dispatchRefresh();
      try {
        const sent = await sendFlags(key);
        notifyUser(sent ? 'Report received.' : 'Report flagged on this device.');
      } finally {
        dispatchRefresh();
      }
    }),
  'flag-retry': () =>
    guarded(async () => {
      await sendFlags(flagKey());
      dispatchRefresh();
      notifyUser('Reports submitted.');
    }),
  'flag-export': () =>
    saveDocument(
      new Blob([JSON.stringify(pendingFlags(), null, 2)], { type: 'application/json' }),
      'Dispatch-reports.json',
    ),
  'flag-clear': () => {
    localStorage.removeItem(flagKey());
    dispatchRefresh();
    notifyUser('Local reports cleared.');
  },
};

;
let hdIndex = 0;
let hdZoom = false;
const hdFile = (item, size) => ASSETS + 'hd/' + item.id + '-' + size + '.webp';

function hdTiles(items) {
  return items
    .map(
      (item) =>
        '<button class="hd-tile" data-action="hd-open" data-id="' +
        hdPhotos.indexOf(item) +
        '">' +
        picture(hdFile(item, 'thumb'), '', '', true) +
        '<span><small>' +
        esc(item.region) +
        '</small><strong>' +
        esc(item.title) +
        '</strong></span></button>',
    )
    .join('');
}
function renderHdGallery() {
  const films = broadcastCredits.filter(row => row.watch && row.art);
  main.innerHTML =
    '<div class="page-shell hd-page">' +
    pageHeading(
      'FIELD PHOTOGRAPHY',
      'Leonida in HD',
      'Six regions in six frames. Open a photograph to inspect the details or view the original here.',
    ) +
    '<div class="hd-grid">' +
    hdTiles(hdPhotos.slice(0, 6)) +
    '</div>' +
    '<section><h2>Rooftop wallpapers</h2><p>Rockstar composed separate frames for wide screens and phones.</p><div class="hd-grid hd-pair">' +
    hdTiles(hdPhotos.slice(6, 8)) +
    '</div></section>' +
    '<section class="hd-orbit"><div><h2>Florida from space</h2><p>A real-world reference from NASA’s astronaut photography collection. Follow the light along the coast from Miami towards the Keys.</p></div>' +
    hdTiles(hdPhotos.slice(8)) +
    '</section>' +
    '<section><h2>Film room</h2><p>Four trailers in 720p and the complete 26-minute extended look in 360p. Choose a film to play here.</p><div class="hd-links">' +
    films.map(row => sourceLink(row.watch,row.title, 'media')).join('') +
    '</div></section>' +
    catalogAnchor('#catalog/group/Wallpapers','Browse wallpapers','class="button"') + ' ' + namedView('gallery', 'All gallery collections') +
    '</div>';
}
function hdViewer() {
  return (
    '<div id="hd-stage" tabindex="0" aria-label="Photo detail"></div><div class="hd-caption" aria-live="polite"></div><div class="hd-controls">' +
    action('hd-prev', 'Previous') +
    action('hd-zoom', 'Inspect detail') +
    action('hd-next', 'Next') +
    '</div>'
  );
}
function updateHdViewer() {
  const item = hdPhotos[hdIndex];
  const stage = utilityDialog.querySelector('#hd-stage');
  const zoom = utilityDialog.querySelector('[data-action="hd-zoom"]');
  stage.classList.toggle('zoomed', hdZoom);
  const image = new Image();
  image.alt = item.caption;
  if (!hdZoom) {
    image.sizes = '(max-width: 750px) 92vw, (max-width: 1160px) 94vw, 1120px';
    image.srcset = ['screen', 'detail']
      .map((key) => hdFile(item, key) + ' ' + item.sizes[key][0] + 'w')
      .join(', ');
  } else {
    image.style.width = item.sizes.detail[0] + 'px';
  }
  image.onerror = () => {
    if (!image.isConnected) return;
    const preview = new Image();
    preview.alt = item.caption;
    preview.onerror = () => {
      if (preview.isConnected)
        utilityDialog.querySelector('.hd-image-status').textContent = 'Image unavailable. Reconnect to try again.';
    };
    stage.replaceChildren(preview);
    preview.src = hdFile(item, 'thumb');
    stage.classList.remove('zoomed');
    zoom.textContent = 'Retry HD image';
    zoom.setAttribute('aria-pressed', 'false');
    hdZoom = false;
    utilityDialog.querySelector('.hd-image-status').textContent =
      'HD image unavailable. Showing the small preview.';
  };
  stage.replaceChildren(image);
  image.src = hdFile(item, hdZoom ? 'detail' : 'screen');
  stage.scrollTop = stage.scrollLeft = 0;
  zoom.textContent = hdZoom ? 'Fit image' : 'Inspect detail';
  zoom.setAttribute('aria-pressed', String(hdZoom));
  utilityDialog.querySelector('.hd-caption').innerHTML =
    kicker(item.region) +
    '<h3>' +
    esc(item.title) +
    '</h3><p>' +
    esc(item.caption) +
    '</p><p class="fine">' +
    esc(item.author) +
    '</p><p class="hd-image-status" role="status"></p><div class="hd-links">' +
    sourceLink(item.original, 'View full resolution · ' + item.dimensions.join(' × '), 'media') +
    '</div>';
}
function moveHd(step) {
  hdIndex = (hdIndex + step + hdPhotos.length) % hdPhotos.length;
  hdZoom = false;
  updateHdViewer();
}
const hdActions = {
  'hd-open': (_, id) => {
    hdIndex = Number(id);
    hdZoom = false;
    openUtility('hd');
  },
  'hd-prev': () => moveHd(-1),
  'hd-next': () => moveHd(1),
  'hd-zoom': () => {
    hdZoom = !hdZoom;
    updateHdViewer();
  },
};

;
let streetLoad=null;
let streetGrid=null;
function streetDetail(ctx,g){
  if(typeof streetNetwork==='undefined'){
    if(!streetLoad){
      streetLoad=document.createElement('script');
      streetLoad.src=ASSETS+'discovery/street-network.js';
      streetLoad.onload=discoveryPaintSoon;
      streetLoad.onerror=()=>{const hint=document.querySelector('#street-legend');if(hint)hint.textContent='Street geometry unavailable. The daylight map is still available.';};
      document.head.append(streetLoad);
    }
    return;
  }
  if(!streetGrid){
    streetGrid=new Map();
    for(const [kind,coords] of streetNetwork){
      const path=new Path2D();let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
      for(let i=0;i<coords.length;i+=2){
        const x=coords[i]/100,y=coords[i+1]/100;
        if(i===0)path.moveTo(x,y);else path.lineTo(x,y);
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
      }
      const segment={kind,path};
      for(let x=Math.floor(x0/32);x<=Math.floor(x1/32);x++)for(let y=Math.floor(y0/32);y<=Math.floor(y1/32);y++){
        const cell=x+','+y;if(!streetGrid.has(cell))streetGrid.set(cell,[]);
        streetGrid.get(cell).push(segment);
      }
    }
  }
  const visible=new Set();
  for(let x=Math.floor(-g.left/g.scale/32);x<=Math.floor((g.w-g.left)/g.scale/32);x++)
    for(let y=Math.floor(-g.top/g.scale/32);y<=Math.floor((g.h-g.top)/g.scale/32);y++)
      for(const s of streetGrid.get(x+','+y)||[])visible.add(s);
  ctx.save();ctx.fillStyle='rgba(14,22,28,.62)';ctx.fillRect(0,0,g.w,g.h);
  ctx.translate(g.left,g.top);ctx.scale(g.scale,g.scale);ctx.lineCap='round';ctx.lineJoin='round';
  for(const [kind,ink,width,min] of [['minor','#a7b8a6',.9,4],['street','#f2e8d4',1.2,2],['main','#9de0de',1.65,1],['highway','#ffc16f',2.3,0],['rail','#ffb8cc',1.6,2]]){
    if(g.scale<min)continue;
    ctx.strokeStyle=ink;ctx.lineWidth=width/g.scale;ctx.setLineDash(kind==='rail'?[5/g.scale,3/g.scale]:[]);
    ctx.beginPath();
    const combined=new Path2D();
    for(const s of visible)if(s.kind===kind)combined.addPath(s.path);
    ctx.stroke(combined);
  }
  ctx.restore();
}

;
// In this view, one map unit is 32 game units. Source Y increases southward.
const discoverySource = 'https://github.com/fbritoferreira/gta6/tree/' + discoveryData.rev;
const discoveryCaptureBase = ASSETS + 'discovery/captures/';
const discoveryThemes = ['day','night','field','street'];
const discoveryIconNames = new Set(openMapData.icons);
let discoveryIndex;
let discoveryView = null;

function discoveryRecords() {
  if (discoveryIndex) return discoveryIndex;
  const rows = discoveryData.rows.map(([id,name,type,kind,x,y,area,district,description,shot,confidence,sources]) => {
    const category = discoveryData.kinds[kind]?.[0] || kind;
    const [counterpart,service,latitude,longitude] = openMapData.notes[id] || [];
    const query = normalise([name,type,category,area,district,description,counterpart,service].join(' '));
    return {id,name,type,kind,x,y,area,district,description,shot,confidence,sources,category,counterpart,service,latitude,longitude,query};
  });
  discoveryIndex = {rows, byId:new Map(rows.map(row => [row.id,row])),
    searchIndex:rows.map(it=>({it,name:normalise(it.name),text:it.query})),
    types:new Map(rows.map(row=>[normalise(row.type),row.type])),
    landmarks:rows.filter(row=>row.type==='Named place' && row.confidence!=='unverified')};
  return discoveryIndex;
}

function validDiscoveryFound(ids) {
  if (!Array.isArray(ids) || ids.length > discoveryData.rows.length || new Set(ids).size !== ids.length) return false;
  return !ids.length || ids.every(id => discoveryRecords().byId.has(id));
}

const discoveryTrailLimit=40;
function validDiscoveryTrail(trail) {
  return plain(trail) && typeof trail.name==='string' && trail.name.length>0 && trail.name.length<=64 &&
    trail.name.trim()===trail.name && !/[\u0000-\u001f\u007f\ud800-\udfff]/u.test(trail.name) &&
    Array.isArray(trail.stops) && trail.stops.length<=discoveryTrailLimit && validDiscoveryFound(trail.stops);
}
function validDiscoveryTrailBook(book) {
  return plain(book) && Array.isArray(book.routes) && book.routes.length<=200 &&
    book.routes.every(trail=> validDiscoveryTrail(trail) && typeof trail.id==='string' && /^[a-zA-Z0-9-]{1,80}$/.test(trail.id)) &&
    new Set(book.routes.map(trail=>trail.id)).size===book.routes.length &&
    (book.active==='' || book.routes.some(trail=>trail.id===book.active));
}
function discoveryShareURL(hash) {
  const hosted=location.protocol==='https:' && location.hostname!=='appassets.androidplatform.net' &&
    !['localhost','127.0.0.1','[::1]'].includes(location.hostname);
  const url=new URL(hosted?location.href:'https://paulmartinmcneill.com/projects/leonida-life/play.html');
  url.search='';url.hash=hash;
  return url.href;
}
const discoveryTrailHash=trail=>'#discover/trail/'+encodeURIComponent(trail.name)+'/'+trail.stops.join(',');
// Progress bits follow the ordered pin IDs. Refuse a link if its catalogue changed.
function discoveryChecklistHash(found) {
  const rows=discoveryRecords().rows, bytes=new Uint8Array(Math.ceil(rows.length/8));
  rows.forEach((row,i)=>{if(found.has(row.id)) bytes[i>>3]|=1<<(i%8);});
  const code=btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  return '#discover/checklist/'+discoveryData.rev+'/'+code;
}
function readDiscoveryChecklist(rev,code) {
  const rows=discoveryRecords().rows;
  if(rev!==discoveryData.rev || typeof code!=='string' || code.length!==Math.ceil(Math.ceil(rows.length/8)*4/3) || !/^[\w-]+$/.test(code)) return null;
  const bits=atob(code.replaceAll('-','+').replaceAll('_','/'));
  return rows.filter((_,i)=>bits.charCodeAt(i>>3)&(1<<(i%8))).map(row=>row.id);
}

function discoveryRoute() {
  if (location.hash.startsWith('#discover/trail/') && location.hash.length>6000) return {invalidTrail:true};
  const [,kind,value,ids,...extra] = location.hash.slice(1).split('/');
  if(kind==='view') {
    const p=new URLSearchParams(value),x=Number(p.get('x')),y=Number(p.get('y')),zoom=Number(p.get('z'));
    if(!value || value.length>1400 || ids || extra.length || !p.has('x') || !p.has('y') ||
        !validDiscoveryPoint(x,y) || zoom<.75 || zoom>192 || !Number.isFinite(zoom)) return {invalidView:true};
    return {camera:{x,y,zoom,theme:p.get('style'),district:p.get('district') || '',layer:p.get('layer') || '',
      query:p.get('q') || '',photosOnly:p.has('photos'),hide:p.has('hide')},id:p.get('pin') || ''};
  }
  if(kind==='checklist') return {checklist:extra.length?null:readDiscoveryChecklist(value,ids)};
  if(kind==='district') {
    try { return {district:decodeURIComponent(value || '')}; } catch { return {district:''}; }
  }
  if (kind === 'point') {
    const x = Number(value), y = Number(ids);
    return value && ids && !extra.length && validDiscoveryPoint(x,y) ? {point:{x,y}} : {invalidPoint:true};
  }
  if (kind==='trail') {
    if (extra.length || !ids) return {invalidTrail:true};
    try {
      const trail={name:decodeURIComponent(value),stops:ids.split(',')};
      return validDiscoveryTrail(trail) ? {trail} : {invalidTrail:true};
    } catch { return {invalidTrail:true}; }
  }
  if (kind === 'search') {
    try { return {query:decodeURIComponent(value || '').slice(0,120)}; }
    catch { return {query:''}; }
  }
  return {id:kind || '',style:value==='style' && !extra.length ? ids : ''};
}

const discoveryWorld = (() => {
  const [x,y,w,h] = discoveryData.extent;
  return {x,y,w,h};
})();
const discoveryTileSet = new Set(discoveryData.tiles);
function validDiscoveryPoint(x,y) {
  const world=discoveryWorld;
  return Number.isFinite(x) && Number.isFinite(y) && x>=world.x && x<=world.x+world.w && y>=world.y && y<=world.y+world.h;
}
const discoveryLayer = row => row.type === 'Easter Egg' ? 'Easter eggs' : row.category;
const discoveryArea = row => {
  if (!row.district || normalise(row.area).includes(normalise(row.district))) return row.area;
  return [row.district,row.area].filter(Boolean).join(' · ');
};
const discoveryNumber = value => Number(value.toFixed(2)).toString();
const discoveryPinHref = id => '#discover/' + encodeURIComponent(openMapData.aliases[id] || id);

function discoveryDefaults() {
  return {theme:'field',district:'',query:'',layer:'Easter eggs',hide:false,photosOnly:false,limit:28,
    x:discoveryWorld.x + discoveryWorld.w/2, y:discoveryWorld.y + discoveryWorld.h/2, zoom:1};
}

function rememberDiscovery() {
  const view = discoveryView;
  if (!view || !location.hash.startsWith('#discover')) return;
  const {theme,district,query,layer,hide,photosOnly,limit,x,y,zoom} = view;
  history.replaceState({...history.state,discovery:{theme,district,query,layer,hide,photosOnly,limit,x,y,zoom}},'');
}

function unmountDiscoveryMap() {
  if (!discoveryView) return;
  discoveryView.resize.disconnect();
  discoveryView.abort.abort();
  cancelAnimationFrame(discoveryView.frame);
  clearTimeout(discoveryView.rememberTimer);
  clearTimeout(discoveryView.pressTimer);
  discoveryView = null;
}

function renderDiscoveryMap() {
  unmountDiscoveryMap();
  const source = discoveryRecords();
  const layers = [...new Set(source.rows.map(discoveryLayer))].sort((a,b) => a.localeCompare(b));
  const counts = new Map();
  for (const row of source.rows) counts.set(discoveryLayer(row),(counts.get(discoveryLayer(row)) || 0)+1);
  main.innerHTML = '<section class="discovery-page" data-pane="map" aria-labelledby="discovery-heading">' +
    '<header class="discovery-head"><div><p class="discovery-brow">LEONIDA FIELD ATLAS</p><h1 id="discovery-heading">Discovery map</h1></div>' +
    '<a href="#atlas" data-action="nav" data-id="atlas">Regional atlas <span aria-hidden="true">↗</span></a></header>' +
    '<div class="discovery-layout"><aside class="discovery-rail" aria-label="Discovery index">' +
    '<div class="discovery-tools"><label for="discovery-search">Search the map</label><input id="discovery-search" type="search" maxlength="120" placeholder="Place, clue or activity…" autocomplete="off">' +
    '<details class="discovery-extra"><summary>Map filters</summary><div class="discovery-filter"><label for="discovery-layer">Layer</label><select id="discovery-layer"><option value="">All locations</option>' +
    layers.map(layer=>'<option value="'+esc(layer)+'">'+esc(layer)+' ('+counts.get(layer)+')</option>').join('') +
    '</select></div><div class="discovery-filter"><label for="discovery-district">District</label><select id="discovery-district"><option value="">All districts</option>'+
    [...new Set(source.rows.map(row=>row.district).filter(Boolean))].sort().map(d=>'<option>'+esc(d)+'</option>').join('')+
    '</select></div><div class="discovery-switches"><label class="discovery-check"><input type="checkbox" id="discovery-photos"> With photo</label><label class="discovery-check"><input type="checkbox" id="discovery-hide"> Hide found locations</label></div>' +
    '<details class="coordinate-tool"><summary>Go to coordinates</summary><form id="discovery-coordinate-form"><label>Coordinate system<select name="system"><option value="map">Source map X / Y</option><option value="game">Game X / Y</option></select></label><div><label>X<input required type="number" step="any" name="x"></label><label>Y<input required type="number" step="any" name="y"></label></div><button type="submit">Show on map</button><small role="status"></small></form></details></details><div class="map-pane-switch" aria-label="Location display"><button type="button" data-pane-choice="map" aria-pressed="true">Map</button><button type="button" data-pane-choice="list" aria-pressed="false">Results</button></div></div>' +
    '<details class="map-in-view"><summary>In view</summary><ol></ol></details><div id="discovery-results"></div></aside><div class="discovery-map-column">' +
    '<div id="shop-map-context"></div><div class="discovery-stage"><canvas id="discovery-canvas" tabindex="0" role="region" aria-label="Discovery map. Drag to pan, pinch to zoom or use the arrow and plus or minus keys. Press Enter to inspect the centre. Every pin is also in the location index."></canvas>' +
    '<div class="discovery-map-buttons" aria-label="Map controls"><button type="button" data-discovery="in" aria-label="Zoom in">+</button><button type="button" data-discovery="out" aria-label="Zoom out">−</button><button type="button" data-discovery="fit" aria-label="Fit all matching locations">⛶</button></div>' +
    '<label class="map-style"><span id="map-style-label">Map style</span><select id="discovery-theme" aria-labelledby="map-style-label"><option value="field">Field atlas</option><option value="day">Daylight</option><option value="night">After dark</option><option value="street">Street and rail detail</option></select></label><span class="discovery-north" aria-hidden="true">↑ N</span><span class="discovery-scale" aria-hidden="true"></span></div>' +
    '<p id="street-legend" hidden>Gold · highways &nbsp; Teal · main roads &nbsp; Ivory · streets &nbsp; Dashed pink · rail</p><div class="discovery-credit"><button type="button" class="discovery-link" data-discovery="copy-view">Copy this map view</button></div>' +
    '<section id="discovery-trails" aria-label="Discovery itineraries"></section><details class="map-checklist"><summary>Share found checklist</summary><div></div></details><div id="discovery-detail"></div></div></div></section>';
  const page=main.querySelector('.discovery-page'), canvas=page.querySelector('canvas');
  const view = discoveryView = {...discoveryDefaults(),source,layers,page,canvas,ctx:canvas.getContext('2d'),active:null,
    matches:[],hits:[],images:new Map(),rasters:new Map(),pointers:new Map(),frame:0,rememberTimer:0,abort:new AbortController()};
  const on=(node,type,fn,options={})=>node.addEventListener(type,fn,{signal:view.abort.signal,...options});
  on(page,'click',discoveryClick);
  on(page,'click',event=>{
    const choice=event.target.closest('[data-pane-choice]');
    if(choice) discoveryPane(choice.dataset.paneChoice);
  });
  on(page,'submit',discoveryTrailSubmit);
  on(page.querySelector('.map-in-view'),'toggle',discoveryPaintSoon);
  on(document,'keydown',event=>{
    if(document.querySelector('dialog[open]') || event.altKey || event.metaKey || event.ctrlKey) return;
    const search=page.querySelector('#discovery-search');
    if(event.key==='/' && !event.target.matches('input,select,textarea,[contenteditable=true]')) {
      event.preventDefault();search.focus();return;
    }
    const results=[...page.querySelectorAll('#discovery-results .discovery-result')];
    const index=results.indexOf(event.target);
    if(event.target!==search && index<0) return;
    if(event.key==='Escape'){search.value='';view.query='';discoveryFilterChanged();search.focus();}
    else if(event.key==='Enter' && event.target===search && results[0]) results[0].click();
    else if(event.key==='ArrowDown') results[Math.min(index+1,results.length-1)]?.focus();
    else if(event.key==='ArrowUp' && index>=0) (results[index-1] || search).focus();
    else return;
    event.preventDefault();
  });
  on(page.querySelector('#discovery-coordinate-form'),'submit',event=>{
    event.preventDefault();
    const form=event.currentTarget, fields=form.elements;
    let x=fields.x.valueAsNumber, y=fields.y.valueAsNumber;
    if (fields.system.value==='game') { x=(x+16384)/32; y=(16384-y)/32; }
    const hint=form.querySelector('[role=status]');
    if (!validDiscoveryPoint(x,y)) { hint.textContent='Outside the discovery map. Check the coordinate system and both numbers.'; return; }
    hint.textContent='';
    rememberDiscovery();
    navigate('#discover/point/'+x+'/'+y);
    page.querySelector('#discovery-coordinate-heading')?.focus({preventScroll:true});
    if (matchMedia('(max-width:760px)').matches) page.querySelector('.discovery-stage').scrollIntoView({block:'center'});
  });
  on(page,'change',event=>{
    if (event.target.id==='discovery-trail-select') discoverySetActiveTrail(event.target.value);
  });
  on(page.querySelector('#discovery-search'),'input',e=>{
    discoveryPane(e.target.value?'list':'map');
    view.query=e.target.value; view.layer=''; discoveryFilterChanged();
  });
  on(page.querySelector('#discovery-layer'),'change',e=>{
    view.layer=e.target.value; discoveryFilterChanged();
  });
  on(page.querySelector('#discovery-theme'),'change',event=>{
    view.theme=event.target.value;
    page.querySelector('#street-legend').hidden=view.theme!=='street';
    rememberDiscovery();
    discoveryPaintSoon();
  });
  on(page.querySelector('#discovery-district'),'change',event=>{
    view.district=event.target.value;
    view.layer='';
    discoveryFilterChanged();
    if(view.matches.length) discoveryFit(view.matches);
  });
  on(page.querySelector('#discovery-hide'),'change',e=>{
    view.hide=e.target.checked; discoveryFilterChanged();
  });
  on(page.querySelector('#discovery-photos'),'change',e=>{
    view.photosOnly=e.target.checked; discoveryFilterChanged();
  });
  on(canvas,'pointerdown',discoveryDown); on(canvas,'pointermove',discoveryMove);
  on(canvas,'pointerup',discoveryUp);
  // Pointer handlers select the marker. A second, synthetic tap can land on a newly opened result.
  on(canvas,'touchend',event=>event.preventDefault(),{passive:false});
  for(const event of ['pointercancel','lostpointercapture']) on(canvas,event,e=>{clearTimeout(view.pressTimer);view.pointers.delete(e.pointerId);});
  on(canvas,'contextmenu',e=>{e.preventDefault();clearTimeout(view.pressTimer);discoveryInspect(discoveryPixel(e));});
  on(canvas,'wheel',e=>{e.preventDefault();discoveryZoom(Math.exp(-Math.sign(e.deltaY)*.21),discoveryPixel(e));},{passive:false});
  on(canvas,'keydown',discoveryKey);
  on(window,'online',()=>{
    for (const [key,img] of view.rasters) if(img.complete && !img.naturalWidth) view.rasters.delete(key);
    for (const [name,image] of view.images) if (image.complete && !image.naturalWidth) view.images.delete(name);
    discoveryPaintSoon();
  });
  view.resize = new ResizeObserver(discoveryPaintSoon);
  view.resize.observe(canvas);
  syncDiscoveryRoute();
}

function syncDiscoveryRoute() {
  const view = discoveryView;
  if (!view) return;
  view.pendingFit=null;
  const route = discoveryRoute();
  const stored = history.state?.discovery;
  const baseline = discoveryDefaults();
  const previous = stored || route.camera || baseline;
  view.query = typeof previous.query === 'string' ? previous.query.slice(0,120) : '';
  view.layer = previous.layer === '' || view.layers.includes(previous.layer) ? previous.layer : baseline.layer;
  view.limit = Number.isInteger(previous.limit) ? clamp(previous.limit,28,view.source.rows.length) : 28;
  view.theme=discoveryThemes.includes(previous.theme)?previous.theme:baseline.theme;
  view.district=previous.district && view.source.rows.some(row=>row.district===previous.district)?previous.district:'';
  view.hide = previous.hide === true;
  view.photosOnly = previous.photosOnly === true;
  for (const key of ['x','y','zoom']) view[key]=Number.isFinite(previous[key]) ? previous[key] : baseline[key];
  discoveryClamp();
  view.active=view.source.byId.get(openMapData.aliases[route.id] || route.id) || null;
  view.sharedChecklist=route.checklist;
  view.previewTrail=route.trail || null;
  view.point=route.point || null;
  view.invalidTrail=Boolean(route.invalidTrail);
  if (!stored && 'query' in route) { view.query=route.query; view.layer=''; }
  if(!stored && route.district) {view.district=route.district;view.layer='';}
  if (view.point && !stored) {
    view.layer=''; view.query=''; view.hide=false; view.photosOnly=false;
    view.x=view.point.x; view.y=view.point.y; view.zoom=18;
  }
  if (view.active && !stored && !route.camera) {
    view.query=''; view.layer=discoveryLayer(view.active); view.hide=false;
    view.x=view.active.x; view.y=view.active.y; view.zoom=13;
  }
  discoveryPane(route.camera || view.active || view.point || !view.query?'map':'list');
  view.stack=null;
  if (view.previewTrail) { view.layer='';view.query='';view.hide=false;view.photosOnly=false; }
  discoveryRefresh();
  if(!stored && route.district && view.matches.length) discoveryFit(view.matches);
  if (view.previewTrail && !stored) discoveryFit(view.previewTrail.stops.map(id=>view.source.byId.get(id)));
  if (route.id && !view.active) view.page.querySelector('#discovery-detail').insertAdjacentHTML('afterbegin','<p role="status">This pin is missing from the current edition.</p>');
  if (route.invalidPoint) view.page.querySelector('#discovery-detail').insertAdjacentHTML('afterbegin','<p role="status">The linked coordinates are outside this atlas.</p>');
  if (route.invalidView) view.page.querySelector('#discovery-detail').insertAdjacentHTML('afterbegin','<p role="status">This shared view contains invalid map coordinates.</p>');
}

function discoveryFilterChanged() {
  const view=discoveryView;
  view.limit=28; view.stack=null; view.active=null;view.pendingFit=null;
  view.previewTrail=null;view.invalidTrail=false;view.point=null;
  view.sharedChecklist=undefined;
  history.replaceState({...history.state},'',view.query ? '#discover/search/'+encodeURIComponent(view.query) : view.district?'#discover/district/'+encodeURIComponent(view.district):'#discover');
  rememberDiscovery();
  discoveryRefresh();
}

function discoveryRefresh() {
  const view=discoveryView;
  view.found=new Set(Array.isArray(state.discoveryFound) ? state.discoveryFound : []);
  view.page.querySelector('#discovery-search').value=view.query;
  view.page.querySelector('#discovery-layer').value=view.layer;
  view.page.querySelector('#discovery-theme').value=view.theme;
  view.page.querySelector('#street-legend').hidden=view.theme!=='street';
  view.page.querySelector('#discovery-district').value=view.district;
  view.page.querySelector('#discovery-hide').checked=view.hide;
  view.page.querySelector('#discovery-photos').checked=view.photosOnly;
  const query=normalise(view.query),exactType=view.source.types.get(query);
  let candidates=view.source.rows;
  view.fuzzy=false;
  if(query && !exactType) {
    if(view.lastSearch?.query!==query) {
      const result=query.length<2?{items:candidates.filter(row=>row.query.includes(query)),fuzzy:false}:
        searchOpenMap(view.source.searchIndex,query,[],[],candidates.length);
      view.lastSearch={query,result};
    }
    candidates=view.lastSearch.result.items;
    view.fuzzy=view.lastSearch.result.fuzzy && candidates.length>0;
  }
  view.matches=view.previewTrail ? view.previewTrail.stops.map(id=>view.source.byId.get(id)) : candidates.filter(row=>
    (!view.district || row.district===view.district) && (!view.layer || discoveryLayer(row)===view.layer) &&
    (!view.photosOnly || row.shot) && (!view.hide || !view.found.has(row.id)) && (!exactType || row.type===exactType));
  discoveryResults();
  const checklist=view.page.querySelector('.map-checklist');
  if(view.sharedChecklist!==undefined) checklist.open=true;
  checklist.querySelector('div').innerHTML=view.sharedChecklist===null?'<p>This checklist link is invalid or belongs to a different map edition.</p>':
    Array.isArray(view.sharedChecklist)?'<p>Shared checklist · '+view.sharedChecklist.length+' found locations. Add these to the current playthrough?</p><button type="button" class="button" data-discovery="merge-found">Add finds to my checklist</button>':
    '<p>'+view.found.size+' found in this playthrough. The link includes only the marked map pins.</p><a data-discovery="copy" href="'+discoveryChecklistHash(view.found)+'">Copy checklist link</a>';
  discoveryDetails();
  discoveryTrailPanel();
  discoveryPaintSoon();
}

function discoveryPane(pane) {
  const page=discoveryView.page;
  page.dataset.pane=pane;
  for(const button of page.querySelectorAll('[data-pane-choice]'))
    button.setAttribute('aria-pressed',String(button.dataset.paneChoice===pane));
  if(pane==='map') {
    if(discoveryView.pendingFit) discoveryFit(discoveryView.pendingFit);
    discoveryPaintSoon();
  }
}
function discoveryResults() {
  const view=discoveryView, rows=view.stack || view.matches;
  const displayed=rows.slice(0,view.limit);
  if (view.active && !view.stack && rows.includes(view.active) && !displayed.includes(view.active)) displayed.unshift(view.active);
  const list=view.page.querySelector('#discovery-results');
  const count=rows.length.toLocaleString('en-GB');
  view.page.querySelector('[data-pane-choice=list]').textContent='Results ('+count+')';
  const heading=view.stack ? 'Pins at this point' : view.fuzzy?'Closest spelling matches':'Location index';
  list.innerHTML='<div class="discovery-list-title"><h2>'+heading+'</h2><span role="status">'+count+' '+(rows.length===1?'result':'results')+'</span></div>'+
    (view.stack?'<button class="discovery-link" data-discovery="all">Back to results</button>':'')+
    (rows.length?'<ol>'+displayed.map(row=>{
      const active=row.id===view.active?.id;
      return '<li><a class="discovery-result" href="'+discoveryPinHref(row.id)+'" data-discovery="pin" data-pin="'+esc(row.id)+'"'+(active?' aria-current="location"':'')+'>'+
        '<span class="discovery-result-mark" aria-hidden="true">'+(view.found.has(row.id)?'✓':'◆')+'</span><span><strong>'+esc(row.name)+'</strong><small>'+
        esc([row.type,discoveryArea(row)].filter(Boolean).join(' · '))+'</small></span></a></li>';
    }).join('')+'</ol>':'<p class="discovery-empty">No matches. Try a shorter search or another layer.</p>')+
    (rows.length>view.limit?'<button type="button" class="discovery-more" data-discovery="more">Show more locations</button>':'');
}

function discoverySelect(row) {
  const view=discoveryView;
  if (!row) return;
  rememberDiscovery();
  const foundHidden=view.hide && view.found.has(row.id);
  const next={...history.state?.discovery,x:row.x,y:row.y,zoom:Math.max(view.zoom,13),
    hide:foundHidden?false:view.hide};
  if (!view.matches.includes(row)) { next.query=''; if(row.district!==next.district) next.district=''; next.layer=discoveryLayer(row); if (!row.shot) next.photosOnly=false; }
  if (location.hash===discoveryPinHref(row.id)) {
    history.replaceState({...history.state,discovery:next},'');
    syncDiscoveryRoute();
  } else navigate(discoveryPinHref(row.id),false,{discovery:next});
  discoveryPane('map');
  const title=view.page.querySelector('#discovery-record-heading');
  title?.focus({preventScroll:true});
  if (matchMedia('(max-width:760px)').matches) title?.scrollIntoView({block:'nearest'});
}

function discoveryDirections(row,other) {
  const dx=other.x-row.x, dy=other.y-row.y;
  const directions=['N','NE','E','SE','S','SW','W','NW'];
  const bearing=(Math.atan2(dx,-dy)*180/Math.PI+360)%360;
  const distance=Math.hypot(dx,dy);
  return distance<.02?'Same map point':directions[Math.round(bearing/45)%8]+' · '+discoveryNumber(distance)+' map units';
}

function discoveryReference(row) {
  let nearest=null, best=Infinity;
  for (const candidate of discoveryRecords().landmarks) {
    if (candidate.id===row.id || candidate.name===row.name) continue;
    const distance=(row.x-candidate.x)**2+(row.y-candidate.y)**2;
    if (distance<best) { nearest=candidate; best=distance; }
  }
  if (!nearest) return '';
  const link='<a href="'+discoveryPinHref(nearest.id)+'" data-discovery="pin" data-pin="'+esc(nearest.id)+'">'+esc(nearest.name)+'</a>';
  return '<p class="discovery-reference"><strong>Nearest named reference</strong> '+link+
    ' · '+discoveryDirections(nearest,row)+' to this pin, measured straight across the map.</p>';
}

function discoveryInspect([px,py]) {
  const g=discoveryGeometry();
  const x=Number(((px-g.left)/g.scale).toFixed(4)),y=Number(((py-g.top)/g.scale).toFixed(4));
  if(!validDiscoveryPoint(x,y)) {notifyUser('Choose a point inside the Leonida atlas.');return;}
  rememberDiscovery();
  navigate('#discover/point/'+x+'/'+y,false,{discovery:history.state?.discovery});
  const heading=discoveryView.page.querySelector('#discovery-coordinate-heading');
  heading?.focus({preventScroll:true});
  heading?.scrollIntoView({block:'nearest'});
}

function discoveryReportForm(missing) {
  return '<details class="map-report"><summary>'+ (missing?'Record a missing location':'Record a map correction')+'</summary>'+
    '<form class="map-report-form"><label>Observation<textarea name="note" required maxlength="1600" rows="3" placeholder="What did you find here?"></textarea></label>'+
    '<label>Gameplay photo (optional)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp"></label>'+
    '<p>Download a field report with this position, your note and an optional photo. It stays on your device.</p>'+
    '<button class="button" type="submit">Download field report</button><small role="status"></small></form></details>';
}
async function exportDiscoveryReport(form) {
  const row=discoveryView.point || discoveryView.active,button=form.querySelector('button'),status=form.querySelector('[role=status]');
  const text=form.elements.note.value.trim();
  if(!row || !text){status.textContent='Describe your observation first.';return;}
  const report={edition:discoveryData.rev,pin:row.id || null,place:row.name || null,
    map:{x:row.x,y:row.y},game:{x:row.x*32-16384,y:16384-row.y*32},note:text};
  const file=form.elements.photo.files[0];
  button.disabled=true;
  try {
    if(file) {
      if(file.size>8*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)) {
        status.textContent='Choose a JPEG, PNG or WebP up to 8 MB.';return;
      }
      const image=await createImageBitmap(file);
      try {
        const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(image.width,image.height));
        canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
        canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
        report.photo=canvas.toDataURL('image/jpeg',.84);
      } finally {image.close();}
    }
    await saveDocument(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),'Leonida-field-report-'+(row.id || row.x+'-'+row.y)+'.json');
    status.textContent='Field report ready to save.';
  } catch {status.textContent='Could not prepare the report. Try again or choose a different photo.';}
  finally {button.disabled=false;}
}

function discoveryDetails() {
  const view=discoveryView,row=view.active,panel=view.page.querySelector('#discovery-detail');
  const shopping=view.page.querySelector('#shop-map-context');
  shopping.innerHTML=styleMapCard(view);
  shopping.hidden=!shopping.firstElementChild;
  if (view.point) {
    const point=view.point, distance=row=>(row.x-point.x)**2+(row.y-point.y)**2;
    const nearest=view.source.rows.map(row=>({row,d:distance(row)})).sort((a,b)=>a.d-b.d).slice(0,5);
    panel.innerHTML='<section class="coordinate-result"><h2 id="discovery-coordinate-heading" tabindex="-1">Map point '+esc(point.x)+' / '+esc(point.y)+'</h2>' +
      '<p>Game X / Y · '+discoveryNumber(point.x*32-16384)+' / '+discoveryNumber(16384-point.y*32)+'</p><h3>Closest mapped locations</h3><ol>'+
      nearest.map(({row})=>'<li><a data-discovery="pin" data-pin="'+esc(row.id)+'" href="'+discoveryPinHref(row.id)+'">'+esc(row.name)+'</a> <small>'+discoveryDirections(point,row)+'</small></li>').join('')+'</ol>'+
      '<a data-discovery="copy" href="'+esc(location.hash)+'">Copy coordinates link</a>'+discoveryReportForm(true)+'</section>';
    return;
  }
  if (!row) {
    panel.innerHTML='<p class="discovery-hint">Select a pin for its location notes, coordinates and source. Right-click or hold the map to inspect a point and record a find.</p>'+
      '<p class="discovery-attribution">Choose a pin to see its location details.</p>';
    return;
  }
  const found=view.found.has(row.id), direct=discoveryPinHref(row.id);
  const nearby=view.source.rows.filter(other=> other.id!==row.id && (!view.district || view.district===other.district) && discoveryLayer(other)===discoveryLayer(row) && !view.found.has(other.id)).
    sort((a,b)=>((a.x-row.x)**2+(a.y-row.y)**2)-((b.x-row.x)**2+(b.y-row.y)**2)).slice(0,3);
  const guideLinks=companionGuides.filter(g=>allowed(g,state) && g.encounter?.discoveryStops?.some(stop=>stop.id===row.id));
  const confidence=row.confidence==='press'?'Press reference':row.confidence==='unverified'?'Unverified report':'Community-reported location';
  panel.innerHTML='<article class="discovery-record"><div class="discovery-record-title"><div><p class="discovery-brow">'+esc(row.type)+'</p>'+
    '<h2 id="discovery-record-heading" tabindex="-1">'+esc(row.name)+'</h2></div><label class="discovery-found"><input type="checkbox" data-discovery="found" '+(found?'checked':'')+'> Found</label></div>'+
    '<p class="discovery-area">'+esc(discoveryArea(row) || 'Leonida')+' · '+confidence+'</p>'+
    (row.counterpart?'<p class="discovery-reference"><strong>Real-world counterpart</strong> '+esc(row.counterpart)+(Number.isFinite(row.latitude)?'<br>'+esc(row.latitude)+'°, '+esc(row.longitude)+'°':'')+'</p>':'')+
    (row.service?'<p><strong>Service</strong> '+esc(row.service)+'</p>':'')+
    (row.description?'<p class="discovery-clue">'+esc(row.description)+'</p>':'<p class="discovery-hint">The contributor supplied a map position without an approach or trigger.</p>')+
    (guideLinks.length?'<div class="discovery-related">'+guideLinks.map(g=>'<a href="#guides/guide/'+esc(g.id)+'">'+esc(g.title)+' ↗</a>').join('')+'</div>':'')+
    (row.shot?'<div class="discovery-media"><button type="button" class="discovery-link" data-discovery="photo">View location capture</button><div class="discovery-photo"></div></div>':'')+
    discoveryReference(row)+
    '<div class="discovery-facts"><span><small>Source map X / Y</small>'+row.x+' / '+row.y+'</span>'+
    '<span><small>Game X / Y · converted</small>'+discoveryNumber(row.x*32-16384)+' / '+discoveryNumber(16384-row.y*32)+'</span></div>'+
    '<div class="discovery-sources">'+
    '<a href="'+esc(direct)+'" data-discovery="copy">Copy pin link</a>'+
    discoveryAddButton(row.id)+'</div>'+discoveryReportForm(false)+
    (nearby.length?'<details class="discovery-near"><summary>Nearby unfound locations in this layer</summary><ul>'+nearby.map(other=>'<li><a href="'+discoveryPinHref(other.id)+'" data-discovery="pin" data-pin="'+esc(other.id)+'">'+esc(other.name)+'</a><small>'+discoveryDirections(row,other)+'</small></li>').join('')+'</ul></details>':'')+
    '<p class="discovery-attribution">Community-reported position. Check individual reports in game.</p></article>';
}

function activeDiscoveryTrail() {
  const book=state.discoveryTrails;
  const active=Array.isArray(book?.routes) && book.routes.find(row=>row?.id===book.active);
  return validDiscoveryTrail(active) ? active : undefined;
}
function discoveryAddButton(id) {
  const trail=activeDiscoveryTrail(), index=trail?.stops.indexOf(id) ?? -1;
  return '<button type="button" class="discovery-link" data-discovery="'+(index<0?'trail-add':'trail-open')+'">'+
    (index<0?'Add to itinerary':'Itinerary stop '+(index+1))+'</button>';
}
function persistDiscoveryBook(next) {
  if (!validDiscoveryTrailBook(next)) { notifyUser('Check the itinerary name and stops.');return false; }
  const previous=state.discoveryTrails;
  state.discoveryTrails=next;
  if (!save()) { state.discoveryTrails=previous;notifyUser('Could not save this itinerary on this device.');return false; }
  return true;
}
function discoveryCreateTrail(name,stops=[]) {
  const book=state.discoveryTrails;
  if (book.routes.length>=200) {notifyUser('This playthrough already has 200 itineraries.');return false;}
  const trail={id:uid(),name,stops:[...stops]};
  return persistDiscoveryBook({active:trail.id,routes:[...book.routes,trail]});
}
function discoverySetActiveTrail(id) {
  if (persistDiscoveryBook({...state.discoveryTrails,active:id})) discoveryRefresh();
}
function discoveryEditTrail(changes) {
  const trail=activeDiscoveryTrail();
  if (!trail) return false;
  return persistDiscoveryBook({...state.discoveryTrails,
    routes:state.discoveryTrails.routes.map(item=>item.id===trail.id ? {...item,...changes} : item)});
}
function discoveryTrailList(trail,editable) {
  const {byId}=discoveryRecords();
  const control=(action,label,symbol,id,disabled)=>'<button type="button" data-discovery="trail-'+action+
    '" data-pin="'+esc(id)+'" aria-label="'+esc(label)+'"'+(disabled?' disabled':'')+'>'+symbol+'</button>';
  return '<ol class="discovery-trail-list">'+trail.stops.map((id,i)=>{
    const row=byId.get(id);
    return '<li><span class="discovery-step">'+(i+1)+'</span><a href="'+discoveryPinHref(id)+'" data-discovery="pin" data-pin="'+esc(id)+'">'+esc(row.name)+'</a>'+
      (editable?'<span class="discovery-step-actions">'+
        control('up','Move '+row.name+' earlier','↑',id,i===0)+
        control('down','Move '+row.name+' later','↓',id,i===trail.stops.length-1)+
        control('remove','Remove '+row.name+' from itinerary','×',id,false)+'</span>':'')+'</li>';
  }).join('')+'</ol>';
}
function discoveryTrailPanel() {
  const view=discoveryView,holder=view.page.querySelector('#discovery-trails');
  const issued=view.previewTrail, book=state.discoveryTrails;
  if (!validDiscoveryTrailBook(book)) {
    holder.innerHTML='<p class="discovery-trail-warning">Saved itineraries could not be read. Export your playthrough before editing itineraries.</p>';
    return;
  }
  if (view.invalidTrail) {
    holder.innerHTML='<p class="discovery-trail-warning" role="status">This link contains an invalid or unavailable itinerary. Your saved routes are intact.</p>';
    return;
  }
  if (issued) {
    holder.innerHTML='<div class="discovery-trail-preview"><p class="discovery-brow">Shared itinerary</p><h2>'+esc(issued.name)+'</h2>'+
      '<p class="discovery-trail-note">The line connects stops in visit order.</p>'+discoveryTrailList(issued,false)+'<button type="button" class="button primary" data-discovery="trail-import">Save to this playthrough</button></div>';
    return;
  }
  const wasOpen=holder.querySelector('details')?.open;
  const route=activeDiscoveryTrail(),total=book.routes.length;
  holder.innerHTML='<details class="discovery-trail-book"'+(wasOpen?' open':'')+'><summary>My itineraries <small>'+
    (route?esc(route.name)+' · '+route.stops.length+' stops':total+' saved')+'</small></summary><div class="discovery-trail-inside">'+
    (total?'<label for="discovery-trail-select">Saved itinerary</label><select id="discovery-trail-select">'+book.routes.map(r=>
      '<option value="'+esc(r.id)+'"'+(r.id===book.active?' selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select>':'')+
    (route?'<form data-trail-form="rename"><label>Itinerary name<input required maxlength="64" name="name" value="'+esc(route.name)+'"></label><button type="submit">Rename</button></form>'+
      (route.stops.length?discoveryTrailList(route,true)+'<div class="discovery-trail-actions"><button class="discovery-link" type="button" data-discovery="trail-fit">Fit itinerary on map</button>'+
        '<a class="discovery-link" data-discovery="copy" href="'+esc(discoveryTrailHash(route))+'">Copy itinerary link</a></div>'+
        '<p class="discovery-trail-note">The line shows stop order. The link shares the name and locations.</p>':'<p class="discovery-trail-note">Choose a map pin and select Add to itinerary.</p>'):'')+
    '<form data-trail-form="new"><label>New itinerary<input required maxlength="64" name="name" placeholder="Itinerary name"></label><button type="submit">Create</button></form></div></details>';
}
function discoveryTrailSubmit(event) {
  if(event.target.matches('form.map-report-form')) {
    event.preventDefault();exportDiscoveryReport(event.target);return;
  }
  const form=event.target.closest('form[data-trail-form]');if (!form) return;
  event.preventDefault();
  const name=form.elements.namedItem('name').value.trim();
  if (!name || !validDiscoveryTrail({name,stops:[]})) {notifyUser('Use an itinerary name of 1–64 characters.');return;}
  const done=form.dataset.trailForm==='new' ? discoveryCreateTrail(name) : discoveryEditTrail({name});
  if (done) {
    discoveryRefresh();notifyUser('Itinerary saved.');
    discoveryView.page.querySelector('#discovery-trail-select')?.focus({preventScroll:true});
  }
}
function discoveryTrailAction(cmd,target) {
  const view=discoveryView,trail=activeDiscoveryTrail(),book=state.discoveryTrails;
  if (!validDiscoveryTrailBook(book)) {notifyUser('Could not read saved itineraries.');return;}
  if (cmd==='trail-open') {
    const summary=view.page.querySelector('.discovery-trail-book');if(summary){summary.open=true;summary.querySelector('summary').focus();}
    return;
  }
  if (cmd==='trail-import') {
    const shared=view.previewTrail;if (!shared || !validDiscoveryTrail(shared)) return;
    const prior=book.routes.find(r=>r.name===shared.name && r.stops.length===shared.stops.length && r.stops.every((id,i)=>id===shared.stops[i]));
    const done=prior?persistDiscoveryBook({...book,active:prior.id}):discoveryCreateTrail(shared.name,shared.stops);
    if (!done) return;
    view.previewTrail=null;view.invalidTrail=false;
    history.replaceState({...history.state},'','#discover');
    rememberDiscovery();discoveryRefresh();discoveryTrailAction('trail-open',target);
    notifyUser(prior?'This itinerary is already saved.':'Itinerary saved to this playthrough.');
    return;
  }
  if (cmd==='trail-add') {
    const id=view.active?.id;if(!id)return;
    if (trail && trail.stops.length>=discoveryTrailLimit) {notifyUser('This itinerary holds up to '+discoveryTrailLimit+' stops.');return;}
    if (trail?.stops.includes(id)) return;
    const added=trail?discoveryEditTrail({stops:[...trail.stops,id]}):discoveryCreateTrail('Field itinerary',[id]);
    if(added){discoveryRefresh();notifyUser('Stop added to '+activeDiscoveryTrail().name+'.');view.page.querySelector('[data-discovery=trail-open]')?.focus({preventScroll:true});}
    return;
  }
  if (!trail) return;
  if (cmd==='trail-fit') {discoveryFit(trail.stops.map(id=>view.source.byId.get(id)));view.canvas.focus({preventScroll:true});return;}
  const id=target.dataset.pin,idx=trail.stops.indexOf(id);if(idx<0)return;
  const stops=[...trail.stops];
  if(cmd==='trail-remove') stops.splice(idx,1);
  else {
    const dest=cmd==='trail-up'?idx-1:idx+1;
    if(!['trail-up','trail-down'].includes(cmd)||dest<0||dest>=stops.length)return;
    [stops[idx],stops[dest]]=[stops[dest],stops[idx]];
  }
  if (discoveryEditTrail({stops})) {
    discoveryRefresh();
    const retained=view.page.querySelector('.discovery-trail-list [data-pin="'+CSS.escape(id)+'"]');
    (retained || view.page.querySelector('.discovery-trail-book summary'))?.focus({preventScroll:true});
  }
}

async function discoveryClick(event) {
  const target=event.target.closest('[data-discovery]');
  if (!target || (target.tagName==='A' && (event.metaKey||event.ctrlKey||event.shiftKey||event.altKey))) return;
  const view=discoveryView,cmd=target.dataset.discovery;
  if (target.tagName==='A') event.preventDefault();
  if (cmd.startsWith('trail-')) {discoveryTrailAction(cmd,target);return;}
  switch(cmd) {
    case 'merge-found': {
      if(!Array.isArray(view.sharedChecklist)) break;
      const prior=state.discoveryFound;
      state.discoveryFound=[...new Set([...prior,...view.sharedChecklist])];
      if(!save()){state.discoveryFound=prior;notifyUser('Could not save this checklist.');break;}
      view.sharedChecklist=undefined;history.replaceState(history.state,'','#discover');
      discoveryRefresh();notifyUser('Map finds added to this playthrough.');break;
    }
    case 'pin': discoverySelect(view.source.byId.get(target.dataset.pin)); break;
    case 'found': {
      const id=view.active.id;
      const previous=state.discoveryFound;
      if (target.checked) view.found.add(id); else view.found.delete(id);
      state.discoveryFound=[...view.found];
      if (!save()) { state.discoveryFound=previous;notifyUser('Could not save this location on this device.'); }
      discoveryRefresh(); view.page.querySelector('[data-discovery=found]')?.focus({preventScroll:true}); break;
    }
    case 'photo': {
      const row=view.active,url=discoveryCaptureBase+encodeURIComponent(row.shot);
      const area=view.page.querySelector('.discovery-photo');
      const wrapper=document.createElement('button');
      wrapper.type='button'; wrapper.disabled=true;
      const img=new Image(); img.alt=row.name+' · contributor capture'; img.decoding='async';
      const caption=document.createElement('small');caption.textContent='Loading location capture…';
      img.onerror=()=>{wrapper.replaceWith(caption);caption.textContent='This capture could not load.';target.hidden=false;};
      img.onload=()=>{caption.textContent='Enlarge location capture';wrapper.disabled=false;};
      wrapper.onclick=()=>openUtility('capture',img);
      wrapper.append(img,caption); area.replaceChildren(wrapper); target.hidden=true; img.src=url;break;
    }
    case 'copy':
    case 'copy-view': {
      let hash=target.hash;
      if(cmd==='copy-view') {
        const params=new URLSearchParams({x:String(view.x),y:String(view.y),z:String(view.zoom),style:view.theme,layer:view.layer});
        for(const [key,value] of Object.entries({q:view.query,district:view.district,pin:view.active?.id,photos:view.photosOnly,hide:view.hide}))
          if(value) params.set(key,String(value));
        hash='#discover/view/'+params;
      }
      const url=discoveryShareURL(hash);
      try { await navigator.clipboard.writeText(url); notifyUser('Map link copied.'); }
      catch { const range=document.createElement('input');range.value=url;range.readOnly=true;range.setAttribute('aria-label','Shareable map link');target.after(range);range.focus();range.select();range.onblur=()=>range.remove(); }
      break;
    }
    case 'all': view.stack=null;discoveryResults();break;
    case 'more': {
      view.limit+=28;discoveryResults();rememberDiscovery();
      view.page.querySelectorAll('.discovery-result')[view.limit-28]?.focus({preventScroll:true});break;
    }
    case 'in': discoveryZoom(1.6);break;
    case 'out': discoveryZoom(1/1.6);break;
    case 'fit': discoveryFit(view.matches);break;
  }
}

function discoveryGeometry() {
  const {canvas,x,y,zoom}=discoveryView;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const scale=Math.min(w/discoveryWorld.w,h/discoveryWorld.h)*zoom;
  return {w,h,scale,left:w/2-x*scale,top:h/2-y*scale};
}
function discoveryClamp() {
  const v=discoveryView;
  v.zoom=clamp(v.zoom,.75,192); v.x=clamp(v.x,discoveryWorld.x,discoveryWorld.x+discoveryWorld.w); v.y=clamp(v.y,discoveryWorld.y,discoveryWorld.y+discoveryWorld.h);
}
function discoveryCameraChanged() {
  discoveryClamp(); discoveryPaintSoon();
  clearTimeout(discoveryView.rememberTimer);
  discoveryView.rememberTimer=setTimeout(rememberDiscovery,120);
}
function discoveryZoom(factor, pixel) {
  const v=discoveryView,g=discoveryGeometry();if (!g.scale) return;
  const [px,py]=pixel || [g.w/2,g.h/2];
  const gx=(px-g.left)/g.scale,gy=(py-g.top)/g.scale;
  v.zoom=clamp(v.zoom*factor,.75,192);
  const next=discoveryGeometry();
  v.x=gx-(px-g.w/2)/next.scale;v.y=gy-(py-g.h/2)/next.scale;discoveryCameraChanged();
}
function discoveryFit(rows) {
  const v=discoveryView;
  const {w,h,scale}=discoveryGeometry();
  if (!scale) {
    // The phone's results pane hides the canvas until the player switches back to Map.
    v.pendingFit=rows;
    return;
  }
  v.pendingFit=null;
  if (!rows.length) {const d=discoveryDefaults();v.x=d.x;v.y=d.y;v.zoom=d.zoom;}
  else {
    const xs=rows.map(r=>r.x),ys=rows.map(r=>r.y);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    v.x=(left+right)/2;v.y=(top+bottom)/2;
    v.zoom=clamp(Math.min(w*.82/Math.max(1,right-left),h*.82/Math.max(1,bottom-top))/(scale/v.zoom),.75,64);
  }
  discoveryCameraChanged();
}
function discoveryPixel(event) {
  const rect=discoveryView.canvas.getBoundingClientRect();return [event.clientX-rect.left,event.clientY-rect.top];
}
function discoveryDown(e) {
  if(e.button!==0) return;
  const v=discoveryView,p=discoveryPixel(e);v.canvas.setPointerCapture(e.pointerId);
  v.pointers.set(e.pointerId,{p,start:p,drag:false});
  clearTimeout(v.pressTimer);
  if(e.pointerType==='touch' && v.pointers.size===1) v.pressTimer=setTimeout(()=>{
    const finger=v.pointers.get(e.pointerId);
    if(finger && !finger.drag){finger.drag=true;discoveryInspect(p);}
  },600);
  if(v.pointers.size>1) for(const finger of v.pointers.values()) finger.drag=true;
}
function discoveryMove(e) {
  const v=discoveryView,f=v.pointers.get(e.pointerId);if(!f) return;
  const p=discoveryPixel(e),before=f.p,g=discoveryGeometry();if (!g.scale) return;
  f.p=p;
  const fingers=[...v.pointers.values()];
  if(fingers.length===2) {
    const second=fingers.find(t=>t!==f).p;
    const prior=Math.hypot(before[0]-second[0],before[1]-second[1]);
    const now=Math.hypot(p[0]-second[0],p[1]-second[1]);
    const cx=(before[0]+second[0])/2,cy=(before[1]+second[1])/2;
    discoveryZoom(now/Math.max(1,prior),[cx,cy]);
    const s=discoveryGeometry().scale;v.x-=(p[0]-before[0])/(2*s);v.y-=(p[1]-before[1])/(2*s);
  } else {
    if(!f.drag && Math.hypot(p[0]-f.start[0],p[1]-f.start[1])<4) return;
    const origin=f.drag ? before : f.start;f.drag=true;
    v.x-=(p[0]-origin[0])/g.scale; v.y-=(p[1]-origin[1])/g.scale;
  }
  discoveryCameraChanged();
}
function discoveryUp(e) {
  const v=discoveryView,f=v.pointers.get(e.pointerId);if(!f) return;
  clearTimeout(v.pressTimer);
  v.pointers.delete(e.pointerId);
  if(f.drag) return;
  const [px,py]=discoveryPixel(e);
  const hit=v.hits.map(h=>({h,d:Math.hypot(h.px-px,h.py-py)})).filter(c=>c.d<20).sort((a,b)=>a.d-b.d)[0]?.h;
  if(!hit)return;
  if(hit.rows.length===1) return discoverySelect(hit.rows[0]);
  const same=hit.rows.every(row=>Math.hypot(row.x-hit.rows[0].x,row.y-hit.rows[0].y)<.07);
  if (same || v.zoom>=80) {
    v.stack=hit.rows;v.limit=28;discoveryResults();discoveryPane('list');
    v.page.querySelector('#discovery-results .discovery-result')?.focus();
  } else {
    const g=discoveryGeometry();v.x=(hit.px-g.left)/g.scale;v.y=(hit.py-g.top)/g.scale;v.zoom*=2.8;discoveryCameraChanged();
  }
}
function discoveryKey(e) {
  const v=discoveryView,g=discoveryGeometry(),step=(e.shiftKey?140:50)/g.scale;
  switch(e.key) {
    case 'ArrowLeft':v.x-=step;break;case 'ArrowRight':v.x+=step;break;
    case 'ArrowUp':v.y-=step;break;case 'ArrowDown':v.y+=step;break;
    case '+':case '=':discoveryZoom(1.6);break;case '-':discoveryZoom(1/1.6);break;
    case 'Enter':discoveryInspect([g.w/2,g.h/2]);e.preventDefault();return;
    case 'Home':discoveryFit(v.matches);break;default:return;
  }
  e.preventDefault();discoveryCameraChanged();
}
function discoveryPaintSoon() {
  const v=discoveryView;if(!v||v.frame)return;
  v.frame=requestAnimationFrame(()=>{if(discoveryView===v){v.frame=0;paintDiscovery();}});
}
function loadDiscoveryImage(images,name,onLoad) {
  if (images.has(name)) return images.get(name);
  const img=new Image();
  img.onload=onLoad;
  img.src=ASSETS+'discovery/'+name;images.set(name,img);return img;
}
function discoveryImage(name) {
  const v=discoveryView;
  return loadDiscoveryImage(v.images,name,()=>{if(discoveryView===v) discoveryPaintSoon();});
}
function drawFieldAtlasTiles(ctx,g,imageFor) {
  if(g.scale<=3.1) return;
  const step=discoveryData.tile;
  for(let x=Math.floor(-g.left/g.scale/step)*step;x<=(g.w-g.left)/g.scale;x+=step){
    for(let y=Math.floor(-g.top/g.scale/step)*step;y<=(g.h-g.top)/g.scale;y+=step){
      const name=x+'-'+y;if(!discoveryTileSet.has(name))continue;
      const tile=imageFor(name+'.svg');
      if(tile.complete && tile.naturalWidth)ctx.drawImage(tile,g.left+x*g.scale,g.top+y*g.scale,step*g.scale+.2,step*g.scale+.2);
    }
  }
}

function mapPixelRatio(width,height) {
  return Math.min(window.devicePixelRatio || 1,Math.sqrt(8_000_000/Math.max(1,width*height)));
}
function drawDiscoveryRaster(view,ctx,g,dpr,requestPaint) {
  const level=clamp(Math.ceil(Math.log2(g.scale*dpr/4)),-2,5);
  const visible=new Set();
  // The overview fills gaps while a zoomed-in tile is decoding.
  for(const z of new Set([-2,level])) {
    const size=256/2**z;
    const base=view.theme==='street'?'day':view.theme;
    const [xmin,ymin,xmax,ymax]=openMapData.bounds[base][z];
    const left=Math.max(xmin,Math.floor(-g.left/g.scale/size));
    const top=Math.max(ymin,Math.floor(-g.top/g.scale/size));
    const right=Math.min(xmax,Math.floor((g.w-g.left)/g.scale/size));
    const bottom=Math.min(ymax,Math.floor((g.h-g.top)/g.scale/size));
    for(let y=top;y<=bottom;y++) for(let x=left;x<=right;x++) {
      const name=base+'/'+z+'/'+[z,y,x].join(',')+'.webp';
      visible.add(name);
      let image=view.rasters.get(name);
      if(!image) {
        image=new Image();
        image.onload=requestPaint;
        image.src=ASSETS+'discovery/raster/'+name;
        view.rasters.set(name,image);
      }
      if(image.complete && image.naturalWidth) {
        const ax=Math.round((g.left+x*size*g.scale)*dpr)/dpr, ay=Math.round((g.top+y*size*g.scale)*dpr)/dpr;
        const bx=Math.round((g.left+(x+1)*size*g.scale)*dpr)/dpr, by=Math.round((g.top+(y+1)*size*g.scale)*dpr)/dpr;
        ctx.drawImage(image,ax,ay,bx-ax,by-ay);
      }
    }
  }
  for(const key of view.rasters.keys()) {
    if(view.rasters.size<=24) break;
    if(!visible.has(key)) view.rasters.delete(key);
  }
}

function paintDiscovery() {
  const v=discoveryView,c=v.ctx,g=discoveryGeometry();if(!g.scale||!c)return;
  const dpr=mapPixelRatio(g.w,g.h);
  if(v.canvas.width!==Math.round(g.w*dpr)||v.canvas.height!==Math.round(g.h*dpr)) {
    v.canvas.width=Math.round(g.w*dpr);v.canvas.height=Math.round(g.h*dpr);
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.imageSmoothingQuality='high';c.fillStyle='#10222c';c.fillRect(0,0,g.w,g.h);
  const px=x=>g.left+x*g.scale,py=y=>g.top+y*g.scale;
  const overview=discoveryImage('overview.webp');
  const baseImage=overview.naturalWidth ? overview : window.leonidaAtlasOverview;
  if(baseImage?.naturalWidth) c.drawImage(baseImage,px(discoveryWorld.x),py(discoveryWorld.y),discoveryWorld.w*g.scale,discoveryWorld.h*g.scale);
  if(v.theme==='field') drawFieldAtlasTiles(c,g,discoveryImage);
  else drawDiscoveryRaster(v,c,g,dpr,()=>{if(discoveryView===v) discoveryPaintSoon();});
  if(v.theme==='street')streetDetail(c,g);
  c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
  const labelBoxes=[];
  const annotate=(name,x,y,colour,font)=>{
    if(x<15||x>g.w-15||y<12||y>g.h-12)return;
    c.font=font;
    const half=c.measureText(name).width/2+5;
    if(x-half<0 || x+half>g.w || labelBoxes.some(b=>Math.abs(b.y-y)<16 && x+half>b.left && x-half<b.right))return;
    labelBoxes.push({left:x-half,right:x+half,y});
    c.lineWidth=3;c.strokeStyle='#162126';c.strokeText(name,x,y);
    c.fillStyle=colour;c.fillText(name,x,y);
  };
  if(v.zoom>3) for(const [name,x,y] of discoveryData.routes)annotate(name,px(x),py(y),'#ecc69a','11px monospace');
  for(const [name,x,y] of discoveryData.districts)annotate(name.toUpperCase(),px(x),py(y),'#efe9db','600 11px system-ui');
  if(v.zoom>=9) for(const place of v.source.landmarks) {
    if(place===v.active || place.name.length>45)continue;
    annotate(place.name,px(place.x),py(place.y)+12,'#c3cfc5','11px system-ui');
  }
  const trail=v.previewTrail || activeDiscoveryTrail();
  const trailRows=(trail?.stops || []).map(id=>v.source.byId.get(id)).filter(Boolean);
  const trailSet=new Set(trailRows);
  if(trailRows.length>1){
    c.beginPath();
    trailRows.forEach((row,i)=>i ? c.lineTo(px(row.x),py(row.y)) : c.moveTo(px(row.x),py(row.y)));
    c.strokeStyle='#111b20';c.lineWidth=4;c.stroke();
    c.setLineDash([7,5]);c.lineWidth=2;c.strokeStyle='#ffb477';c.stroke();c.setLineDash([]);
  }
  const bins=new Map(),res=v.zoom>=80?12:36;
  const rows=v.matches;
  for(const row of rows) {
    if(row===v.active || trailSet.has(row))continue;
    const x=px(row.x),y=py(row.y);if(x< -12||x>g.w+12||y< -12||y>g.h+12)continue;
    const id=Math.floor(x/res)+'/'+Math.floor(y/res);
    let bin=bins.get(id);if(!bin){bin={px:0,py:0,rows:[]};bins.set(id,bin);}
    bin.px+=x;bin.py+=y;bin.rows.push(row);
  }
  const hits=[];
  for(const bin of bins.values()){
    const n=bin.rows.length;bin.px/=n;bin.py/=n;
    hits.push(bin);
    const x=bin.px,y=bin.py,done=n===1&&v.found.has(bin.rows[0].id);
    c.beginPath();c.arc(x,y,n>1?12:5.5,0,2*Math.PI);c.fillStyle=n>1?'#1b303a':done?'#a4d6c6':'#f5c69f';
    c.fill();c.strokeStyle=n>1?'#e89a63':'#132026';c.lineWidth=2;c.stroke();
    if(n===1 && !done && v.zoom>=8) {
      const key=bin.rows[0].id.replace(/-\d+$/,'');
      if(discoveryIconNames.has(key)) {
        const pin=discoveryImage('icons/pins/'+key+'.webp');
        if(pin.complete && pin.naturalWidth) c.drawImage(pin,x-10,y-10,20,20);
      }
    }
    if(n>1){c.fillStyle='#f7eee2';c.font='bold 10px system-ui';c.fillText(n>999?'999+':String(n),x,y+.5);}
  }
  trailRows.forEach((row,i)=>{
    const x=px(row.x),y=py(row.y);
    if(x< -15||x>g.w+15||y< -15||y>g.h+15)return;
    c.beginPath();c.arc(x,y,row===v.active?13:10.5,0,Math.PI*2);
    c.fillStyle='#ffb477';c.fill();c.strokeStyle='#142029';c.lineWidth=2;c.stroke();
    c.fillStyle='#142029';c.font='bold 11px system-ui';c.fillText(String(i+1),x,y+.5);
    hits.unshift({px:x,py:y,rows:[row]});
  });
  if(v.active && !trailSet.has(v.active)){
    const row=v.active,x=px(row.x),y=py(row.y);
    if(x>=0&&x<=g.w&&y>=0&&y<=g.h){
      c.beginPath();c.arc(x,y,13,0,Math.PI*2);c.fillStyle='#111b20';c.fill();
      c.strokeStyle='#ff712c';c.lineWidth=2.5;c.stroke();
      c.beginPath();c.arc(x,y,4,0,Math.PI*2);c.fillStyle='#ff712c';c.fill();
      c.font='600 12px system-ui';
      const name=row.name.length>38 ? row.name.slice(0,36)+'…' : row.name;
      const width=c.measureText(name).width+16, labelX=clamp(x,width/2+4,g.w-width/2-4), labelY=y>45?y-27:y+27;
      c.fillStyle='#10191ef0';c.fillRect(labelX-width/2,labelY-10,width,21);
      c.fillStyle='#ffe5c9';c.fillText(name,labelX,labelY);
      hits.unshift({px:x,py:y,rows:[row]});
    }
  }
  if (v.point) {
    const x=px(v.point.x),y=py(v.point.y);
    c.beginPath();c.moveTo(x-13,y);c.lineTo(x+13,y);c.moveTo(x,y-13);c.lineTo(x,y+13);
    c.strokeStyle='#142027';c.lineWidth=5;c.stroke();c.strokeStyle='#8bf1db';c.lineWidth=2;c.stroke();
  }
  v.hits=hits;
  const inView=v.page.querySelector('.map-in-view');
  if(inView.open) {
    const nearest=v.matches.filter(row=>px(row.x)>=0 && px(row.x)<=g.w && py(row.y)>=0 && py(row.y)<=g.h)
      .sort((a,b)=>Math.hypot(a.x-v.x,a.y-v.y)-Math.hypot(b.x-v.x,b.y-v.y)).slice(0,30);
    const list=inView.querySelector('ol'),signature=nearest.map(r=>r.id).join(',');
    if(list.dataset.pins!==signature) {
      list.dataset.pins=signature;
      list.innerHTML=nearest.length?nearest.map(row=>'<li><a href="'+discoveryPinHref(row.id)+'" data-discovery="pin" data-pin="'+esc(row.id)+'">'+esc(row.name)+'</a></li>').join(''):'<li>No matching pins in view.</li>';
    }
  }
  const span=Math.max(1,Math.round(64/g.scale*32));v.page.querySelector('.discovery-scale').textContent='64 px ≈ '+span+' game units';
}
