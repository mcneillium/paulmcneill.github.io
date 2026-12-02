const isHosted = document.documentElement.dataset.edition !== 'portfolio' &&
  location.protocol === 'http:' && location.hostname === '127.0.0.1';
const uid = () => crypto.randomUUID();
const defaultProfile = { id: 'original', name: 'My playthrough', key: BASE_KEY };
let account = null,
  owner = 'guest',
  syncTimer = 0,
  syncBusy = false,
  syncAgain = false;
let syncStatus = '',
  profileImport = null,
  verifyingEmail = '';
const accountKey = (kind, who = owner) => 'leonida-' + kind + '-' + who;
function localJSON(key, fallback) {
  const raw = localStorage.getItem(key);
  return raw === null ? fallback : JSON.parse(raw);
}
function roster() {
  return localJSON(accountKey('profiles'), owner === 'guest' ? [defaultProfile] : []);
}
function writeRoster(rows) {
  localStorage.setItem(accountKey('profiles'), JSON.stringify(rows));
}
function activeProfile() {
  return roster().find((p) => p.key === STATE_KEY) || roster()[0];
}
function saveKey(who, id) {
  return 'leonida-save-' + who + '-' + id;
}
function resetView(view) {
  resetDispatch();
  cancelCamera();
  guideSearch = '';
  guideFilter = 'All';
  pendingImport = null;
  profileImport = null;
  clearTimeout(toastTimer);
  toast.hidden = true;
  toast.querySelector('button').onclick = null;
  player.pause();
  player.removeAttribute('src');
  player.load();
  radioRequest++;
  clearTimeout(radioTimer);
  radioPhase = 'idle';
  detailInvokers.clear();
  guideDraft = null;
  wardrobeCompare = '';
  fieldQuery = '';
  fieldKind = 'All';
  unmountAtlas();
  unmountDiscoveryMap();
  if (detailDialog.open) detailDialog.close();
  if (utilityDialog.open) closeUtility();
  route = null;
  navigate('#' + view, true);
  updateRadioUI();
}
function activateProfile(profile, view = 'profiles') {
  STATE_KEY = profile.key;
  localStorage.setItem('leonida-active-save', STATE_KEY);
  localStorage.setItem(accountKey('selected'), profile.id);
  storageProblem = '';
  state = loadState();
  allowWrites = !storageProblem;
  resetView(view);
}
function newProfile(name, snapshot = freshState(), id = uid()) {
  const profile = { id, name: name.trim().slice(0, 60) || 'New playthrough', key: saveKey(owner, id) };
  const current = roster();
  localStorage.setItem(profile.key, JSON.stringify(snapshot));
  try {
    writeRoster([...current, profile]);
  } catch (error) {
    // A quota failure must not leave an imported save stranded outside the roster.
    localStorage.removeItem(profile.key);
    throw error;
  }
  activateProfile(profile);
  return profile;
}
function deviceBundle() {
  return {
    version: 1,
    profiles: Object.fromEntries(
      roster().map((p) => [p.id, { name: p.name, save: localJSON(p.key, freshState()) }]),
    ),
  };
}
function validatePlaythrough(input) {
  if (!plain(input) || input.version !== 2 || !plain(input.records) || !Array.isArray(input.queue))
    throw Error('Choose a Leonida Life playthrough export.');
  const s = { ...freshState(), ...input };
  if (plain(s.map)) {
    const camera = freshMap();
    s.map = s.map.revision === camera.revision ? { ...camera, ...s.map } : camera;
  }
  if(!plain(s.legacy)||!legacyGames.some(g=>g.id===s.legacy.current)||!Array.isArray(s.legacy.stamps)||s.legacy.stamps.length>legacyGames.length||s.legacy.stamps.some(id=>!legacyGames.some(g=>g.id===id)))throw Error('Invalid legacy passport.');
  if (!validTripBook(s)) throw Error('Invalid saved routes.');
  if (!validStyleChecklist(s.styleChecklist)) throw Error('Invalid shopping checklist.');
  if (!validVehicleScans(s.vehicleScans)) throw Error('Invalid vehicle scan checklist.');
  if (!validDiscoveryFound(s.discoveryFound)) throw Error('Invalid discovery checklist.');
  if (!validDiscoveryTrailBook(s.discoveryTrails)) throw Error('Invalid discovery itineraries.');
  const core = validateImport({ ...s, format: 'leonida-life-session', version: 2 });
  for (const key of ['records', 'repeats', 'queue', 'notes']) s[key] = core[key];
  if (
    s.mode !== 'story' ||
    !plain(s.identity) ||
    typeof s.identity.name !== 'string' ||
    s.identity.name.length > 60 ||
    !findItem('region', s.identity.region) ||
    !plain(s.milestones) ||
    !Object.entries(s.milestones).every(([key, value]) =>
      milestones.some(
        ([label, max]) => slug(label) === key && Number.isInteger(value) && value >= 0 && value <= max,
      ),
    ) ||
    !plain(s.map) ||
    ![s.map.x, s.map.y, s.map.z].every(Number.isFinite) ||
    s.map.x < 0 || s.map.x > MAP.width || s.map.y < 0 || s.map.y > MAP.height ||
    s.map.z < 1 || s.map.z > 52 ||
    !['peek', 'expanded'].includes(s.map.sheet) ||
    typeof s.map.query !== 'string' ||
    typeof s.spoilers !== 'boolean' ||
    !plain(s.audio) ||
    ![s.audio.radio, s.audio.cues].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) ||
    !plain(s.mysteries) ||
    !Object.entries(s.mysteries).every(([id, n]) => findItem('entry', id)?.mystery && [0, 1, 2].includes(n))
  )
    throw Error('Invalid profile settings or progress counters.');
  if (
    !Number.isInteger(s.chapter) ||
    s.chapter < 0 ||
    s.chapter > 5 ||
    !entryViews.has(s.lastView) ||
    !plain(s.map) ||
    !plain(s.audio) ||
    !Array.isArray(s.reveals) ||
    !s.reveals.every((key) => typeof key === 'string') ||
    !Array.isArray(s.favourites) ||
    !s.favourites.every((id) => typeof id === 'string') ||
    !Array.isArray(s.followed) ||
    !s.followed.every((id) => typeof id === 'string') ||
    !Array.isArray(s.owned) ||
    !s.owned.every((id) => wardrobeItem(id)) ||
    !plain(s.mysteries) ||
    !Array.isArray(s.journal) ||
    !s.journal.every((j) => plain(j) && byKey(j.key) && Number.isFinite(Date.parse(j.date))) ||
    !Array.isArray(s.looks) ||
    !s.looks.every(
      (l) =>
        plain(l) &&
        typeof l.id === 'string' &&
        /^[a-zA-Z0-9-]{1,80}$/.test(l.id) &&
        typeof l.name === 'string' &&
        ['Jason', 'Lucia'].includes(l.character) &&
        Array.isArray(l.pieces) &&
        l.pieces.every((id) => wardrobeItem(id)?.character === l.character),
    )
  )
    throw Error('This playthrough contains invalid fields.');
  return s;
}
function installBundle(bundle) {
  if (
    !plain(bundle) ||
    bundle.version !== 1 ||
    !plain(bundle.profiles) ||
    !Object.keys(bundle.profiles).length
  )
    throw Error('Invalid account save.');
  const records = Object.entries(bundle.profiles).map(([id, p]) => {
    if (!/^[a-zA-Z0-9-]{1,80}$/.test(id) || !plain(p) || typeof p.name !== 'string')
      throw Error('Invalid playthrough.');
    return { id, name: p.name, key: saveKey(owner, id), save: validatePlaythrough(p.save) };
  });
  const before = records.map((p) => [p.key, localStorage.getItem(p.key)]);
  try {
    for (const p of records) localStorage.setItem(p.key, JSON.stringify(p.save));
    writeRoster(records.map(({ id, name, key }) => ({ id, name, key })));
  } catch (error) {
    for (const [key, raw] of before) if (raw === null) localStorage.removeItem(key);
    for (const [key, raw] of before) if (raw !== null) localStorage.setItem(key, raw);
    throw error;
  }
}
async function api(path, data, expectedOwner = account?.uid) {
  const response = await fetch('/api/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(expectedOwner && path !== 'me' ? { 'X-Leonida-Owner': expectedOwner } : {}),
    },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok)
    throw Object.assign(Error(result.error || 'Local service unavailable.'), { status: response.status });
  return result;
}
let dbPromise;
function profileDB() {
  if (!dbPromise)
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open('leonida-playthroughs', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('replicas');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return dbPromise;
}
async function replica(key, value) {
  const db = await profileDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('replicas', value === undefined ? 'readonly' : 'readwrite');
    const store = tx.objectStore('replicas');
    const req =
      value === undefined ? store.get(key) : value === null ? store.delete(key) : store.put(value, key);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
function equalSave(a, b) {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((v, i) => equalSave(v, b[i]));
  if (!plain(a) || !plain(b)) return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((k) => own(b, k) && equalSave(a[k], b[k]));
}
// Keep divergent edits to the same field as a separately named playthrough.
function mergeBundles(base, local, remote) {
  const profiles = { ...remote.profiles };
  for (const [id, mine] of Object.entries(local.profiles)) {
    const prior = base?.profiles?.[id],
      theirs = profiles[id];
    if (!theirs || equalSave(prior, theirs)) {
      profiles[id] = mine;
      continue;
    }
    if (equalSave(prior, mine) || equalSave(mine, theirs)) continue;
    let conflict = false;
    function merge(a, b, c, field) {
      if (equalSave(a, b)) return c;
      if (equalSave(a, c) || equalSave(b, c)) return b;
      if (['map', 'audio', 'lastView', 'lastGuide', 'intro'].includes(field)) return b;
      if (plain(b) && plain(c)) {
        const merged = Object.create(null);
        for (const k of new Set([...Object.keys(b), ...Object.keys(c)])) {
          const value = merge(a?.[k], b[k], c[k], k);
          if (value !== undefined) merged[k] = value;
        }
        return merged;
      }
      conflict = true;
      return c;
    }
    profiles[id] = merge(prior, mine, theirs);
    if (conflict) profiles[uid()] = { name: mine.name + ' · device copy', save: mine.save };
  }
  return { version: 1, profiles };
}
function syncMessage(message) {
  syncStatus = message;
  const el = document.querySelector('#sync-status');
  if (el) el.textContent = message;
}
async function syncAccount() {
  if (!isHosted || !account) return;
  if (syncBusy) {
    syncAgain = true;
    return;
  }
  syncBusy = true;
  const who = owner;
  try {
    const current = deviceBundle();
    let meta = (await replica(who)) || { revision: 0, base: null };
    if (!equalSave(meta.base, current) && !equalSave(meta.pending?.payload, current)) {
      meta = { ...meta, pending: { op: uid(), payload: current } };
      await replica(who, meta);
    }
    const latest = await api('save', undefined, who);
    if (owner !== who) return;
    let payload = current;
    if (latest.revision !== meta.revision && latest.body)
      payload = mergeBundles(meta.base, payload, latest.body);
    const op = meta.pending && equalSave(meta.pending.payload, payload) ? meta.pending.op : uid();
    const pending = { op, payload };
    await replica(who, { ...meta, pending });
    if (owner !== who) return;
    const unchanged = equalSave(payload, latest.body);
    const version = unchanged
      ? latest.revision
      : (await api('save', { op, expected: latest.revision, payload }, who)).revision;
    if (owner !== who) return;
    const now = deviceBundle();
    const result = equalSave(now, current) ? payload : mergeBundles(current, now, payload);
    if (!equalSave(now, result)) {
      const active = activeProfile()?.id;
      installBundle(result);
      const profile = roster().find((p) => p.id === active) || roster()[0];
      STATE_KEY = profile.key;
      state = loadState();
      if (route && !detailDialog.open && !utilityDialog.open) {
        if (atlas) {
          renderAtlasPanels();
          paintMap();
        } else renderView();
      }
    }
    await replica(who, { revision: version, base: payload });
    if (owner !== who) return;
    if (!equalSave(result, payload)) syncAgain = true;
    syncMessage('Saved to your local account.');
  } catch (err) {
    if (owner !== who) return;
    if (err.status === 409) syncAgain = true;
    syncMessage('Saved on this device. ' + err.message);
  } finally {
    syncBusy = false;
    if (syncAgain) {
      syncAgain = false;
      scheduleSync();
    }
  }
}
function scheduleSync() {
  if (!account) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(syncAccount, 700);
}
async function enterAccount(user) {
  const latest = await api('save', undefined, user.uid); // Keep the guest active until the owner's save arrives.
  const guestOwner = owner;
  const previouslyActive = STATE_KEY;
  owner = user.uid;
  try {
    if (!roster().length) {
      if (latest.body) installBundle(latest.body);
      else {
        const p = { id: uid(), name: 'My story', key: '' };
        p.key = saveKey(owner, p.id);
        localStorage.setItem(p.key, JSON.stringify(freshState()));
        writeRoster([p]);
      }
      await replica(owner, { revision: latest.revision, base: latest.body });
    }
    account = user;
    localStorage.setItem('leonida-device-owner', owner);
    const p = roster().find((x) => x.id === localStorage.getItem(accountKey('selected'))) || roster()[0];
    activateProfile(p);
    await syncAccount();
  } catch (error) {
    owner = guestOwner;
    STATE_KEY = previouslyActive;
    throw error;
  }
}
async function leaveAccount(remove = false) {
  const old = owner;
  if (!remove) {
    await syncAccount();
    if (syncBusy || !syncStatus.startsWith('Saved to your local account'))
      throw Error('Finish syncing or export your changes before signing out.');
  }
  await api(
    remove ? 'delete' : 'signout',
    remove ? { confirm: document.querySelector('#delete-confirm').value } : {},
  );
  await clearAccountCache(old);
  clearTimeout(syncTimer);
  account = null;
  owner = 'guest';
  myTips = [];
  localStorage.removeItem('leonida-device-owner');
  const selected = roster().find((p) => p.id === localStorage.getItem(accountKey('selected'))) || roster()[0];
  syncStatus = '';
  activateProfile(selected);
}
async function clearAccountCache(who) {
  const rows = localJSON(accountKey('profiles', who), []);
  for (const p of rows) {
    localStorage.removeItem(p.key);
    localStorage.removeItem('leonida-dispatch-reports-' + p.key);
  }
  for (const k of ['profiles', 'selected']) localStorage.removeItem(accountKey(k, who));
  localStorage.removeItem('leonida-trusted-owner');
  sessionStorage.removeItem('leonida-unlocked-' + who);
  await replica(who, null);
}
function downloadProfile() {
  const body = {
    format: 'leonida-playthrough',
    version: 1,
    name: activeProfile()?.name || 'My story',
    save: state,
  };
  saveDocument(new Blob([JSON.stringify(body)], {type:'application/json'}),'Leonida Life-playthrough.json');
}

;
let guideDraft = null,
  wardrobeCompare = '',
  fieldKind = 'All',
  fieldQuery = '',
  fieldLimit = 24,
  publicFinds = [],
  myTips = [];
const choices = (items, current) =>
  items
    .map(
      ([value, label]) =>
        '<option value="' +
        esc(value) +
        '" ' +
        (value === current ? 'selected' : '') +
        '>' +
        esc(label) +
        '</option>',
    )
    .join('');
const namedView = (view, label, style = '') => action('nav', label, style, view);
function pilotActions(place) {
  if (!['key-lento', 'vice-beach', shop.id].includes(place.id)) return '';
  const look = state.looks.find((l) => l.id === state.activeLook);
  const next = look?.pieces
    .map(wardrobeItem)
    .find((i) => !state.owned.includes(i.id) && locations[i.store].area.id === place.id);
  return (
    '<div class="field-inset">' +
    kicker(next ? look.character + ' · ' + look.name : 'KEYS TO VICE CITY') +
    (next
      ? '<strong>' +
        esc(next.title) +
        '</strong><p>' +
        esc(next.colour + ' · ' + locations[next.store].title + ' · ' + next.menu) +
        '</p>'
      : place.id === shop.id
        ? '<strong>Glass entrance · left of the display</strong><p>Swimwear is upstairs. Check the mannequin window as you approach.</p>'
        : '<strong>Plan a look for the coast</strong>') +
    action(
      'entry',
      place.id === 'key-lento' ? 'Barnacle Beauties' : 'De’Luge storefront',
      'quiet',
      place.id === 'key-lento' ? 'shop-barnacle' : 'shop-deluge',
    ) +
    (place.id === shop.id
      ? action('district-zoom', 'Zoom to street survey') + action('district-print', 'Show print map', 'quiet')
      : '') +
    namedView('wardrobe', 'Open wardrobe') +
    '</div>'
  );
}
function regionMapFiles(id) {
  const bounds = {
    'leonida-keys': [0, 4900, 5379, 7504],
    'vice-city': [2350, 2000, 5379, 5400],
    'port-gellhorn': [0, 1400, 2700, 4500],
    grassrivers: [0, 3450, 4050, 6250],
    ambrosia: [1250, 1000, 4450, 3600],
    'mount-kalaga-national-park': [300, 0, 5050, 2600],
  }[id];
  if (!bounds) return [];
  const files = [];
  for (let y = Math.floor(bounds[1] / 768); y < Math.ceil(bounds[3] / 768); y++)
    for (let x = Math.floor(bounds[0] / 768); x < Math.ceil(bounds[2] / 768); x++)
      for (const tier of ['tiles', 'tiles-half']) files.push(ASSETS + tier + '/' + x + '-' + y + '.webp');
  return files;
}
async function downloadPack(id) {
  const region = findItem('region', id);
  if(!region)return;
  const files=regionMapFiles(id);
  const worker=await offlineWorker();
  const channel = new MessageChannel();
  const result = new Promise((resolve, reject) => {
    channel.port1.onmessage = (e) => (e.data.ok ? resolve(e.data) : reject(Error(e.data.error)));
  });
  worker.postMessage({ type: 'region-pack', files }, [channel.port2]);
  try { await result; } finally { channel.port1.close(); }
  notifyUser(region.title + ' map saved for offline zoom.');
}
function regionalExtras(region) {
  return (
    '<div class="regional-extras">' +
    (region.id === 'vice-city' ? action('locate', 'De’Luge Swimwear', 'quiet', shop.id) : '') +
    publicFinds
      .filter((f) => f.region === region.id)
      .map((f) => '<p>' + esc(f.public_note) + '</p>')
      .join('') +
    action(
      'follow-region',
      state.followed.includes(region.id) ? 'Unfollow region' : 'Follow region',
      'quiet',
      region.id,
    ) +
    (canInstallWeb ? action('pack', 'Download regional map', 'quiet', region.id) : '') +
    '</div>'
  );
}
function paintSurvey({ scale }) {
  const node = atlas.frame.querySelector('.survey-layer');
  const show =
    scale > 0.42 &&
    state.map.survey !== false &&
    (!state.map.region || state.map.region === 'vice-city') &&
    Math.abs(state.map.x - 4742) < 850 &&
    Math.abs(state.map.y - 3737) < 650;
  if (node.dataset.visible === String(show)) return;
  node.dataset.visible = String(show);
  atlas.lastPercent = null;
  atlas.surveyVisible = show;
  // Three control points shared by the street reference and publisher poster.
  // The outline gives block-level uncertainty; the street view identifies the door.
  node.innerHTML = show
    ? '<img alt="" class="survey-art" src="' +
      ASSETS +
      'ocean-beach-survey.svg" style="position:absolute;left:4413px;top:3590px;width:534px;height:296px;max-width:none">'
    : '';
}
function districtCamera() {
  const z = phoneLayout() ? 32 : 29,
    scale = fitScale() * z;
  const frame = atlas.viewport.getBoundingClientRect(),
    sheet = atlas.sheet.getBoundingClientRect();
  const px = phoneLayout() ? frame.width * 0.5 : (frame.width - sheet.width) * 0.56;
  const py = phoneLayout() ? Math.max(118, (sheet.top - frame.top) * 0.55) : frame.height * 0.47;
  goCamera(
    shop.point[0] + (frame.width / 2 - px) / scale,
    shop.point[1] + (frame.height / 2 - py) / scale,
    z,
    true,
  );
}
function sessionDoorways() {
  const look = state.looks.find((l) => l.id === state.activeLook);
  return (
    '<div class="studio-strip">' +
    namedView('friends', 'Friends') +
    namedView('routes', 'Route book') +
    namedView('tonight', 'Tonight in Leonida') +
    namedView('wardrobe', look ? 'Resume ' + look.name : 'Build a look') +
    namedView('profiles', activeProfile()?.name || 'Profiles') +
    '</div>'
  );
}
function hero(eyebrow, title, summary, image) {
  return (
    '<header class="edition-hero"><img alt="" src="' +
    esc(image) +
    '"><div>' +
    kicker(eyebrow) +
    '<h1>' +
    esc(title) +
    '</h1><p>' +
    esc(summary) +
    '</p></div></header>'
  );
}
function newLook(character) {
  const pieces = [];
  const starter =
    character === 'Jason'
      ? ['Top', 'Bottom', 'Eyewear', 'Footwear', 'Hair']
      : ['Dress', 'Headwear', 'Eyewear', 'Footwear', 'Hair'];
  for (const slot of starter) {
    const item = garments.find((i) => i.character === character && i.slot === slot);
    if (item) pieces.push(item.id);
  }
  return {
    id: uid(),
    character,
    name: character === 'Jason' ? 'Ocean Beach linen' : 'Ocean Beach crochet',
    pieces,
  };
}
function draft() {
  if (!guideDraft)
    guideDraft = structuredClone(state.looks.find((l) => l.id === state.activeLook) || newLook('Jason'));
  return guideDraft;
}
const dollars = (n) => '$' + n.toLocaleString('en-US');
function renderWardrobe() {
  const look = draft(),
    items = garments.filter((g) => g.character === look.character);
  const selected = look.pieces.map(wardrobeItem).filter(Boolean);
  const missing = selected.filter((g) => !state.owned.includes(g.id));
  const other = state.looks.find((l) => l.id === wardrobeCompare);
  const wishlist = [...new Set(state.looks.flatMap((l) => l.pieces))].filter(
    (id) => !state.owned.includes(id),
  );
  main.innerHTML =
    '<div class="page-shell field-page">' +
    hero(
      'CHARACTER STUDIO',
      'The wardrobe',
      'Build a look in the Keys and Ocean Beach. Take the shopping list into the game.',
      ASSETS + (look.character === 'Jason' ? 'jason-duval' : 'lucia-caminos') + '.webp',
    ) +
    '<nav class="shop-browse" aria-label="Shopping catalog"><a href="#catalog/group/Clothes">Shop clothes</a><a href="#catalog/group/Hairstyles">Shop hairstyles</a></nav>'+
    '<div class="studio-layout"><section class="edition-panel"><div class="section-line"><h2>Fitting room</h2>' +
    action('new-look', 'New look', 'compact') +
    '</div><div class="form-grid"><label>Character<select id="look-character">' +
    choices(
      ['Jason', 'Lucia'].map((x) => [x, x]),
      look.character,
    ) +
    '</select></label><label>Look name<input id="look-name" maxlength="60" value="' +
    esc(look.name) +
    '"></label></div>' +
    [...new Set(items.map((g) => g.slot))]
      .map((slot) => {
        const rows = items.filter((g) => g.slot === slot),
          piece = selected.find((i) => i.slot === slot);
        return (
          '<div class="wardrobe-row"><label>' +
          esc(slot) +
          '<select data-slot="' +
          esc(slot) +
          '">' +
          choices(
            [['', 'Leave unchanged'], ...rows.map((g) => [g.id, g.title + ' · ' + g.colour])],
            piece?.id || '',
          ) +
          '</select></label>' +
          (piece
            ? '<label class="own-piece"><input type="checkbox" data-owned="' +
              piece.id +
              '" ' +
              (state.owned.includes(piece.id) ? 'checked' : '') +
              '>' +
              (slot === 'Hair' ? 'Applied' : 'Owned') +
              '</label><small>' +
              esc(locations[piece.store].title) +
              ' · ' +
              esc(piece.menu) +
              ' · ' +
              (piece.price === null ? 'Price unconfirmed' : dollars(piece.price)) +
              '</small>'
            : '') +
          '</div>'
        );
      })
      .join('') +
    '</section><aside class="edition-panel receipt">' +
    kicker('SHOPPING LIST') +
    '<h2>' +
    esc(look.name || 'Untitled look') +
    '</h2><p>' +
    missing.length +
    ' remaining · ' +
    dollars(missing.reduce((n, g) => n + (g.price || 0), 0)) +
    ' known subtotal' +
    (missing.some((g) => g.price === null) ? ' + unpriced items' : '') +
    '</p>' +
    [...new Set(missing.map((g) => g.store))]
      .map(
        (id) =>
          '<div class="receipt-store"><strong>' +
          esc(locations[id].title) +
          '</strong><ul>' +
          missing
            .filter((g) => g.store === id)
            .map((g) => '<li>' + esc(g.title) + ' <small>' + esc(g.colour) + '</small></li>')
            .join('') +
          '</ul>' +
          action('entry', 'Find this shop', 'quiet', 'shop-' + id) +
          '</div>',
      )
      .join('') +
    '<div class="studio-strip">' +
    action('save-look', 'Save look', 'primary') +
    action('queue-look', 'Plan shopping stops') +
    '</div><p class="fine">Prices observed in store menus can vary with discounts. Character portraits show the protagonist.</p>' +
    '</aside></div>' +
    shoppingMapDirectory() +
    '<section class="edition-panel"><h2>My looks</h2><p>My collection · ' +
    state.owned.length +
    ' owned or applied. My wishlist · ' +
    wishlist.length +
    ' missing pieces in saved looks.</p>' +
    (state.looks.length
      ? '<div class="studio-strip">' +
        state.looks.map((l) => action('load-look', l.name, '', l.id)).join('') +
        '</div><label>Compare with<select id="compare-look">' +
        choices(
          [
            ['', 'Choose a saved look'],
            ...state.looks.filter((l) => l.id !== look.id).map((l) => [l.id, l.name]),
          ],
          wardrobeCompare,
        ) +
        '</select></label>'
      : '<p>Save a look to reopen it or compare its pieces.</p>') +
    (other
      ? '<h3>' +
        esc(other.name) +
        '</h3><ul>' +
        other.pieces
          .map(wardrobeItem)
          .filter(Boolean)
          .map(
            (g) =>
              '<li>' +
              esc(g.slot + ' · ' + g.title + ' · ' + g.colour) +
              (look.pieces.includes(g.id) ? ' · shared' : '') +
              '</li>',
          )
          .join('') +
        '</ul>'
      : '') +
    '</section></div>';
}
function persistLook() {
  const look = structuredClone(draft());
  look.name = look.name.trim() || look.character + '’s look';
  const existing = state.looks.findIndex((l) => l.id === look.id);
  if (existing < 0) state.looks.push(look);
  else state.looks[existing] = look;
  state.activeLook = look.id;
  guideDraft = structuredClone(look);
  save();
  return look;
}
function fitPiece(piece) {
  const look = draft().character === piece.character ? draft() : newLook(piece.character);
  const blocked = new Set([piece.slot]);
  if (piece.slot === 'Dress') {
    blocked.add('Top');
    blocked.add('Bottom');
  }
  if (['Top', 'Bottom'].includes(piece.slot)) blocked.add('Dress');
  look.pieces = look.pieces.filter((id) => !blocked.has(wardrobeItem(id).slot));
  look.pieces.push(piece.id);
  guideDraft = look;
}
function queueLook() {
  const look = persistLook(),
    needed = look.pieces.map(wardrobeItem).filter((g) => !state.owned.includes(g.id));
  const stores = [...new Set(needed.map((g) => g.store))].sort(
    (a, b) => Number(locations[a].region !== keys) - Number(locations[b].region !== keys),
  );
  for (const store of stores) {
    const item = findItem('entry', 'shop-' + store),
      stop = addStop(item, { silent: true });
    stop.done = false;
  }
  state.goal = 'Finish a look';
  save();
  nav('session');
  notifyUser(needed.length ? 'Shopping stops added.' : 'Every piece is already owned.');
}
function broadcastTabs() {
  return (
    '<div class="studio-strip">' +
    ['Radio station', 'TV show', 'Official clip', 'Trailer']
      .map((k) =>
        action(
          'browse-kind',
          k === 'Radio station'
            ? 'Station directory'
            : k === 'TV show'
              ? 'Television'
              : k === 'Official clip'
                ? 'Clips'
                : 'Trailers',
          '',
          k,
        ),
      )
      .join('') +
    '</div>'
  );
}
function entryDetail(item) {
  const b = item.broadcast,
    store = locations[item.store],
    level = state.mysteries[item.id] || 0;
  const linked = state.looks.flatMap((l) => l.pieces.map(wardrobeItem).filter((g) => g.store === item.store));
  const body =
    (b?.file
      ? '<video controls playsinline preload="none" poster="' +
        esc(b.art) +
        '" src="' +
        esc(b.file) +
        '"></video>'
      : '') +
    (b?.watch ? sourceLink(b.watch, 'Watch film', 'media') : '') +
    (item.garment
      ? '<div class="studio-strip">' +
        action('try-piece', 'Try in wardrobe', 'primary', item.garment) +
        action('entry', 'Where to buy', '', 'shop-' + wardrobeItem(item.garment).store) +
        '</div>'
      : '') +
    (item.preview ? action('preview-entry', 'Play station preview', 'primary', item.preview) : '') +
    (b?.hosts?.length ? '<h3>Microphone</h3><p>' + b.hosts.map(esc).join(' · ') + '</p>' : '') +
    (b?.tracks?.length
      ? '<details class="source-box"><summary>' +
        b.tracks.length +
        ' credited tracks</summary><ol>' +
        b.tracks.map((t) => '<li>' + esc(t[0]) + ' <small>' + esc(t[1]) + '</small></li>').join('') +
        '</ol></details>'
      : '') +
    (b?.cast?.length
      ? '<details class="source-box"><summary>Credited cast</summary><ul>' +
        b.cast.map((t) => '<li>' + esc(t.join(' · ')) + '</li>').join('') +
        '</ul></details>'
      : '') +
    (item.id==='vehicle-scan'?'<p><a href="#garage">Open my vehicle scan checklist</a></p>':'')+
    (item.instructions ? '<p>' + esc(item.instructions) + '</p>' : '') +
    (item.sequence ? cheatSequence(item.sequence,'ps5') + '<a href="#cheats">Open controller cheat book</a>' : '') +
    (item.tracker ? storyTracker() : '') +
    (store
      ? '<p><a class="atlas-crosslink" href="' + discoveryPinHref(store.discoveryPin) + '">Locate ' + esc(store.title) + ' on the discovery map</a></p><div class="studio-strip">' +
        action(
          'shop-map',
          store.area === shop ? 'Show storefront block' : 'Show island reference',
          'primary',
          store.area.id,
        ) +
        namedView('wardrobe', 'Open wardrobe') +
        '</div>' +
        '<details class="source-box"><summary>Surveyed inventory · ' +
        garments.filter((g) => g.store === item.store).length +
        ' variants</summary>' +
        garments
          .filter((g) => g.store === item.store)
          .map(
            (g) =>
              '<p>' +
              esc(g.character + ' · ' + g.title + ' · ' + g.colour) +
              ' ' +
              (g.price === null ? '' : dollars(g.price)) +
              ' ' +
              action('try-piece', 'Try in wardrobe', 'quiet', g.id) +
              '</p>',
          )
          .join('') +
        '</details>' +
        (linked.length
          ? '<h3>From your looks</h3>' +
            [...new Set(linked)]
              .map(
                (g) =>
                  '<label class="purchase"><input type="checkbox" data-purchase="' +
                  g.id +
                  '" ' +
                  (state.owned.includes(g.id) ? 'checked' : '') +
                  '>' +
                  esc(g.title + ' · ' + g.colour) +
                  '</label>',
              )
              .join('')
          : '')
      : '') +
    (item.mystery
      ? '<div class="field-inset">' +
        kicker(['HINT', 'NARROWED AREA', 'SOLUTION'][level] || 'HINT') +
        item.mystery
          .slice(0, level)
          .map((t) => '<p>' + esc(t) + '</p>')
          .join('') +
        (level && item.anchor ? action('shop-map', 'Show area on map', '', item.anchor) : '') +
        (level < 2 ? action('unseal', level ? 'Reveal solution' : 'Narrow the area', '', item.id) : '') +
        '</div>'
      : '');
  return (
    '<div class="dialog-top">' +
    kicker(item.category) +
    closeButton('close-detail') +
    '</div><div class="guide-body field-detail"><h2 id="detail-title">' +
    esc(item.title) +
    '</h2><p>' +
    esc(item.summary) +
    '</p>' +
    body +
    '<div class="studio-strip">' +
    action('add', sessionStop(item) ? 'In My Session' : 'Add to session', '', itemKey(item)) +
    action('favourite', state.favourites.includes(item.id) ? 'Remove favourite' : 'Favourite', '', item.id) +
    action('close-detail', atlas ? 'Back to map' : 'Back') +
    '</div><p class="fine">Source checked ' +
    CHECKED +
    '</p>' +
    '</div>'
  );
}
function renderField() {
  const categories = [...new Set(collection.filter((i) => allowed(i, state)).map((i) => i.category))];
  main.innerHTML =
    '<div class="page-shell field-page">' +
    hero(
      'FIELD ENCYCLOPEDIA',
      'Inside Leonida',
      'Find a signal, follow a lead or look up a shop before you set out.',
      ASSETS + 'vice-dusk.webp',
    ) +
    '<p><a href="#database">Explore the Leonida database</a> · <a href="#garage">Vehicle compendium and scan checklist</a></p>' +
    '<div class="field-tools"><label>Search the encyclopedia<input type="search" id="field-query" placeholder="Show, song, shop or activity" value="' +
    esc(fieldQuery) +
    '"></label><label>Collection<select id="field-kind">' +
    choices(
      ['All', 'Favourites', ...categories].map((x) => [x, x]),
      fieldKind,
    ) +
    '</select></label></div><div id="field-results"></div>' +
    '<details class="edition-panel"><summary>Coverage and evidence</summary>' +
    coveragePanel() +
    '</details><section class="edition-panel"><h2>Discovery desk</h2>' +
    tipForm() +
    '</section></div>';
  renderFieldResults();
}
function renderFieldResults() {
  const q = normalise(fieldQuery),
    rows = collection.filter(
      (i) =>
        allowed(i, state) &&
        (fieldKind === 'All' ||
          (fieldKind === 'Favourites' ? state.favourites.includes(i.id) : i.category === fieldKind)) &&
        normalise([i.title, i.summary, ...i.aliases].join(' ')).includes(q),
    );
  const shelves =
    !q && fieldKind === 'All'
      ? [
          ['Shopping', 'vice-city-card.webp', 'Shop directory'],
          ['Mystery', 'grassrivers-card.webp', 'Follow a clue'],
          ['Radio station', 'flash-fm.webp', 'On the dial'],
        ]
      : [];
  const shelf = shelves.length
    ? '<div class="field-shelves">' +
      shelves
        .map(
          ([category, image, label]) =>
            '<button type="button" data-action="browse-kind" data-id="' +
            esc(category) +
            '">' +
            picture(ASSETS + image) +
            '<span>' +
            esc(label) +
            '</span></button>',
        )
        .join('') +
      '</div>'
    : '';
  document.querySelector('#field-results').innerHTML =
    shelf +
    (fieldKind === 'Shopping' && !q ? shoppingMapDirectory() : q ? discoverySearchLink(fieldQuery) : '') +
    '<p class="fine">' +
    rows.length +
    ' entries</p>' +
    rows
      .slice(0, fieldLimit)
      .map((i) => resultRow(i))
      .join('') +
    (rows.length > fieldLimit ? action('field-more', 'Show more entries') : '');
}
function coveragePanel() {
  return (
    '<dl class="counts">' +
    [
      ['Local walkthroughs', companionGuides.filter((i) => allowed(i, state)).length],
      ['Map labels', places.filter((p) => !p.precision).length],
      ['Storefront blocks', places.filter((p) => p.precision === 'block').length],
      ['Sampled store inventories', Object.keys(locations).length],
      ['Wardrobe variants', garments.length],
      ['Broadcast credit entries', broadcastCredits.filter((b) => !b.art).length],
      ['Local video clips', broadcastCredits.filter((b) => b.file).length],
      ['Bundled station previews', stations.length],
    ]
      .map(([l, n]) => '<div><dt>' + l + '</dt><dd>' + n + '</dd></div>')
      .join('') +
    '</dl>'
  );
}
function renderTonight() {
  const look = state.looks.find((l) => l.id === state.activeLook);
  const candidates = state.queue
    .filter((s) => !s.done && allowed(byKey(s.key), state))
    .map((s) => byKey(s.key));
  if (state.goal === 'Finish a look' && look)
    for (const g of look.pieces.map(wardrobeItem).filter((i) => !state.owned.includes(i.id)))
      candidates.unshift(findItem('entry', 'shop-' + g.store));
  if (state.goal === 'Find a mystery')
    candidates.unshift(
      ...collection.filter((i) => i.mystery && allowed(i, state) && (state.mysteries[i.id] || 0) < 2),
    );
  if (state.goal === 'Explore')
    candidates.push(
      ...companionGuides.filter(
        (i) =>
          allowed(i, state) &&
          i.region === (state.map.region || state.identity.region || keys) &&
          readProgress(i).first,
      ),
    );
  const list = [...new Set(candidates)].slice(0, state.minutes <= 15 ? 1 : state.minutes <= 30 ? 2 : 4);
  main.innerHTML =
    '<div class="page-shell field-page">' +
    hero(
      'MY SESSION',
      'Tonight in Leonida',
      'Choose a goal and how much time you have. Edit the stops in My Session.',
      ASSETS + 'keys-flight.webp',
    ) +
    '<section class="edition-panel"><div class="form-grid"><label>Goal<select id="night-goal">' +
    choices(
      ['Explore', 'Finish a look', 'Find a mystery', 'My queue'].map((x) => [x, x]),
      state.goal,
    ) +
    '</select></label><label>Time budget<select id="night-minutes">' +
    choices(
      [15, 30, 60].map((n) => [String(n), n + ' minutes']),
      String(state.minutes),
    ) +
    '</select></label></div>' +
    (list.length
      ? list
          .map(
            (i) =>
              '<div class="night-stop">' +
              resultRow(i) +
              '<small>' +
              esc(
                i.store
                  ? 'A shop for your look or shopping queue.'
                  : i.mystery
                    ? 'An unfinished discovery.'
                    : sessionStop(i)
                      ? 'Saved in your session.'
                      : 'A guide in your selected region.',
              ) +
              '</small>' +
              action('add', sessionStop(i) ? 'In My Session' : 'Add stop', 'quiet', itemKey(i)) +
              '</div>',
          )
          .join('')
      : '<p>No matching stops yet. Save a look or add a guide.</p>') +
    namedView('session', 'Open My Session', 'primary') +
    '</section>' +
    '<section class="edition-panel"><h2>Field journal</h2>' +
    ([...state.journal]
      .reverse()
      .filter((j) => allowed(byKey(j.key), state))
      .map(
        (j) =>
          '<p><time>' +
          esc(new Date(j.date).toLocaleDateString('en-GB')) +
          '</time> · ' +
          esc(byKey(j.key).title) +
          '</p>',
      )
      .join('') || '<p>Finish a session stop to record your outing.</p>') +
    (state.followed.length
      ? '<h3>From your regions</h3>' +
        state.followed
          .map((id) => {
            const r = findItem('region', id);
            return r
              ? '<p>' +
                  esc(r.title) +
                  ' · ' +
                  places.filter((p) => p.region === id).length +
                  ' atlas places in the ' +
                  fieldRevisions.story +
                  ' edition.</p>'
              : '';
          })
          .join('')
      : '') +
    '</section></div>';
}
function storyTracker() {
  const complete = milestones.filter(([label, max]) => (state.milestones[slug(label)] || 0) >= max).length;
  return (
    '<p id="story-count">' +
    complete +
    ' of ' +
    milestones.length +
    ' requirements met</p><div class="story-grid">' +
    milestones
      .map(([label, max]) => {
        const id = slug(label);
        return (
          '<label>' +
          esc(label) +
          ' <small>target ' +
          max.toLocaleString('en-GB') +
          '</small><input type="number" min="0" max="' +
          max +
          '" data-count="' +
          id +
          '" value="' +
          (Number(state.milestones[id]) || 0) +
          '"></label>'
        );
      })
      .join('') +
    '</div>'
  );
}
function tipForm() {
  const publicList = publicFinds
    .map((f) => '<p>' + esc(findItem('region', f.region)?.title) + ' · ' + esc(f.public_note) + '</p>')
    .join('');
  if (!account)
    return (
      publicList +
      '<p>Sign in to send private evidence for studio review.</p>' +
      namedView('profiles', 'Open profiles')
    );
  return (
    publicList +
    '<form id="tip-form" class="field-form"><label>Discovery<input name="title" required maxlength="100"></label><label>Region<select name="region">' +
    choices(
      regions.map((r) => [r.id, r.title]),
      state.map.region,
    ) +
    '</select></label><div class="form-grid"><label>Platform<select name="platform"><option>PS5</option><option>Xbox Series X|S</option></select></label><label>Game build<input name="build" required maxlength="70"></label></div><label>Evidence and location<textarea name="evidence" minlength="5" maxlength="1500" required></textarea></label><button class="button primary">Send for review</button></form>' +
    myTips.map((t) => '<p>' + esc(t.title) + ' · ' + esc(t.status) + '</p>').join('')
  );
}
function renderProfiles() {
  const profile = activeProfile(),
    picks = roster();
  main.innerHTML =
    '<div class="page-shell field-page">' +
    hero(
      'PLAYER FILE',
      'Your playthroughs',
      'Keep a separate map, wardrobe and checklist for each story.',
      ASSETS + 'vice-dusk-small.webp',
    ) +
    '<nav class="shop-browse" aria-label="Shopping catalog"><a href="#catalog/group/Clothes">Shop clothes</a><a href="#catalog/group/Hairstyles">Shop hairstyles</a></nav>'+
    '<div class="studio-layout"><section class="edition-panel"><h2>' +
    esc(profile?.name || 'My story') +
    '</h2><label>Current playthrough<select id="select-profile">' +
    choices(
      picks.map((p) => [p.id, p.name]),
      profile?.id,
    ) +
    '</select></label><form id="profile-form" class="field-form"><label>New playthrough<input name="name" required maxlength="60" placeholder="Playthrough name"></label><button class="button">Create playthrough</button></form>' +
    '<div class="character-file">' +
    kicker('PRIVATE CHARACTER CARD') +
    '<label>Character card name<input id="card-name" maxlength="60" placeholder="Name your character" value="' +
    esc(state.identity.name) +
    '"></label><label>Home region<select id="card-region">' +
    choices(
      regions.map((r) => [r.id, r.title]),
      state.identity.region,
    ) +
    '</select></label><p>' +
    esc(state.looks.find((l) => l.id === state.activeLook)?.name || 'Choose a look in the wardrobe') +
    '</p></div>' +
    '<div class="studio-strip">' +
    namedView('wardrobe', 'My wardrobe') +
    namedView('tonight', 'Plan tonight') +
    '</div><h3>Transfer a playthrough</h3>' +
    action('export-profile', 'Export this playthrough') +
    '<label>Import a copy<input id="profile-file" type="file" accept=".json"></label><div id="profile-preview"></div></section>' +
    '<aside class="edition-panel"><h2>Account</h2>' +
    (account
      ? '<p>' +
        esc(account.email) +
        '</p><div class="studio-strip">' +
        action('sync', 'Sync now', 'primary') +
        action('signout', 'Sign out here') +
        action('adopt-guest', 'Copy guest playthrough') +
        '</div><details><summary>Delete account</summary><label>Confirm your email<input id="delete-confirm" type="email"></label>' +
        action('delete-account', 'Delete account and synced saves') +
        '</details>'
      : isHosted
        ? '<form class="field-form" id="auth-form"><label>Email address<input id="auth-email" type="email" required autocomplete="email" value="' +
          esc(verifyingEmail) +
          '"></label>' +
          (verifyingEmail
            ? '<label>Sign-in code<input id="auth-code" required autocomplete="one-time-code" inputmode="numeric"></label><label class="purchase"><input id="trusted" type="checkbox">Stay signed in on this device</label>'
            : '') +
          '<button class="button primary">' +
          (verifyingEmail ? 'Verify code' : 'Send sign-in code') +
          '</button></form>' +
          (verifyingEmail
            ? sourceLink('http://127.0.0.1:48763', 'Open local test inbox', 'inbox') +
              ' ' +
              action('reset-code', 'Change email')
            : '')
        : canInstallWeb ? '<p>This edition saves playthroughs on this device. Export a playthrough or route postcard to take it to another device.</p>' : '<p>Open <strong>Launch Leonida Life Studio.cmd</strong> for private accounts and sync. Transfer your current file save with Export this playthrough.</p>') +
    '<p class="fine" id="sync-status" role="status">' +
    esc(syncStatus) +
    '</p></aside></div></div>';
}
const editionActions = {
  'field-more': () => {
    fieldLimit += 24;
    renderFieldResults();
  },
  'try-piece': (_, id) => {
    fitPiece(wardrobeItem(id));
    if (route.view === 'wardrobe') {
      navigate('#wardrobe');
      renderWardrobe();
    } else nav('wardrobe');
  },
  entry: (btn, id) => {
    const target = utilityDialog.open ? utilityInvoker : btn;
    closeUtility();
    showDetail(findItem('entry', id), target);
  },
  'shop-map': (_, id) => {
    closeUtility();
    const place = findItem('place', id);
    navigate(pathFor('atlas', place, place.region), false, { regionReset: true });
    if (id === shop.id) districtCamera();
  },
  'district-zoom': () => {
    state.map.survey = true;
    districtCamera();
    renderAtlasSheet();
  },
  'district-print': () => {
    state.map.survey = false;
    paintMap();
    save();
    renderAtlasSheet();
  },
  'preview-entry': (_, id) => {
    stationToggle(id);
    notifyUser('Station preview selected.');
  },
  'browse-kind': (_, id) => {
    fieldKind = id;
    fieldQuery = '';
    fieldLimit = 24;
    nav('field');
    if (route.view === 'field') renderField();
  },
  'new-look': () => {
    guideDraft = newLook(draft().character);
    wardrobeCompare = '';
    renderWardrobe();
  },
  'load-look': (_, id) => {
    guideDraft = structuredClone(state.looks.find((l) => l.id === id));
    state.activeLook = id;
    wardrobeCompare = '';
    save();
    renderWardrobe();
  },
  'save-look': () => {
    persistLook();
    renderWardrobe();
    notifyUser('Look saved.');
  },
  'queue-look': queueLook,
  unseal: (_, id) => {
    state.mysteries[id] = Math.min(2, (state.mysteries[id] || 0) + 1);
    save();
    renderDetail(findItem('entry', id));
  },
  favourite: (_, id) => {
    state.favourites = state.favourites.includes(id)
      ? state.favourites.filter((x) => x !== id)
      : [...state.favourites, id];
    save();
    renderDetail(findItem('entry', id));
    if (route.view === 'field') renderFieldResults();
  },
  sync: () => guarded(syncAccount),
  signout: () => guarded(() => leaveAccount()),
  'delete-account': () => guarded(() => leaveAccount(true)),
  'reset-code': () => {
    verifyingEmail = '';
    renderProfiles();
  },
  'adopt-guest': () => {
    const ps = localJSON(accountKey('profiles', 'guest'), [defaultProfile]),
      selected = localStorage.getItem(accountKey('selected', 'guest'));
    const p = ps.find((x) => x.id === selected) || ps[0];
    newProfile(p.name + ' · guest copy', validatePlaythrough(localJSON(p.key, freshState())));
  },
  'export-profile': downloadProfile,
  'apply-profile': () => {
    if (profileImport) newProfile(profileImport.name, profileImport.save);
  },
  pack: (_, id) => guarded(() => downloadPack(id)),
  'follow-region': (_, id) => {
    state.followed = state.followed.includes(id)
      ? state.followed.filter((i) => i !== id)
      : [...state.followed, id];
    save();
    if (atlas) renderAtlasPanels();
    if (utilityDialog.open) openUtility('regions');
  },
};
async function guarded(task) {
  try {
    await task();
  } catch (err) {
    syncMessage(err.message);
    notifyUser(err.message);
  }
}
function initEdition() {
  const cachedOwner = isHosted ? localStorage.getItem('leonida-device-owner') : null;
  owner =
    cachedOwner &&
    (sessionStorage.getItem('leonida-unlocked-' + cachedOwner) ||
      localStorage.getItem('leonida-trusted-owner') === cachedOwner)
      ? cachedOwner
      : 'guest';
  document.addEventListener('life-saved', scheduleSync);
  if (isHosted) {
    const reconnect = () =>
      api('me')
        .then(async (user) => {
          if (user.uid) {
            if (owner === user.uid && activeProfile()?.key === STATE_KEY) {
              account = user;
              await syncAccount();
            } else await enterAccount(user);
          } else if (owner !== 'guest') {
            account = null;
            myTips = [];
            owner = 'guest';
            localStorage.removeItem('leonida-device-owner');
            localStorage.removeItem('leonida-trusted-owner');
            activateProfile(roster()[0]);
          }
          if (route.view === 'profiles') renderProfiles();
          publicFinds = await api('discoveries');
          if (account) myTips = await api('tips');
          if (route.view === 'field') renderField();
          if (atlas) renderAtlasPanels();
        })
        .catch(() => {
          syncMessage('Offline · device copy');
        });
    reconnect();
    addEventListener('online', () => (account ? scheduleSync() : reconnect()));
    addEventListener('storage', (event) => {
      if (event.key === 'leonida-device-owner' && event.newValue !== owner) location.reload();
    });
    addEventListener('focus', scheduleSync);
  }
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'field-query') {
    fieldQuery = e.target.value;
    fieldLimit = 24;
    renderFieldResults();
  }
  if (e.target.id === 'look-name') draft().name = e.target.value;
});
document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'card-name' || el.id === 'card-region') {
    state.identity = {
      name: document.querySelector('#card-name').value.trim(),
      region: document.querySelector('#card-region').value,
    };
    save();
  }
  if (el.dataset.count) {
    state.milestones[el.dataset.count] = clamp(Math.floor(Number(el.value) || 0), 0, Number(el.max));
    el.value = state.milestones[el.dataset.count];
    save();
    document.querySelector('#story-count').textContent =
      milestones.filter(([label, max]) => (state.milestones[slug(label)] || 0) >= max).length +
      ' of ' +
      milestones.length +
      ' requirements met';
  }
  if (el.id === 'look-character') {
    guideDraft = newLook(el.value);
    wardrobeCompare = '';
    renderWardrobe();
    document.querySelector('#look-character').focus({ preventScroll: true });
  }
  if (el.dataset.slot) {
    const l = draft();
    if (el.value) fitPiece(wardrobeItem(el.value));
    else l.pieces = l.pieces.filter((id) => wardrobeItem(id).slot !== el.dataset.slot);
    renderWardrobe();
    main.querySelector('[data-slot="' + CSS.escape(el.dataset.slot) + '"]').focus({ preventScroll: true });
  }
  if (el.dataset.owned || el.dataset.purchase) {
    const id = el.dataset.owned || el.dataset.purchase,
      item = wardrobeItem(id);
    state.owned = state.owned.filter((x) => {
      const g = wardrobeItem(x);
      return (
        x !== id &&
        !(
          el.checked &&
          ['Hair', 'Facial hair'].includes(item.slot) &&
          g.slot === item.slot &&
          g.character === item.character
        )
      );
    });
    if (el.checked) state.owned.push(id);
    const shopping=garmentStyles.get(id);
    if(shopping) state.styleChecklist[styleProgressKey(shopping,item.character)]=el.checked;
    save();
    if (el.dataset.owned) {
      renderWardrobe();
      main.querySelector('[data-owned="' + CSS.escape(id) + '"]')?.focus({ preventScroll: true });
    }
  }
  if (el.id === 'compare-look') {
    wardrobeCompare = el.value;
    renderWardrobe();
  }
  if (el.id === 'field-kind') {
    fieldKind = el.value;
    fieldLimit = 24;
    renderFieldResults();
  }
  if (el.id === 'select-profile') activateProfile(roster().find((p) => p.id === el.value));
  if (el.id === 'night-goal' || el.id === 'night-minutes') {
    state.goal = document.querySelector('#night-goal').value;
    state.minutes = Number(document.querySelector('#night-minutes').value);
    save();
    renderTonight();
  }
  if (el.id === 'profile-file')
    guarded(async () => {
      profileImport = null;
      const out = document.querySelector('#profile-preview');
      out.textContent = '';
      const file = el.files[0];
      if (!file) return;
      if (file.size > 4000000) throw Error('Choose a file smaller than 4 MB.');
      const p = JSON.parse(await file.text());
      if (p.format !== 'leonida-playthrough' || p.version !== 1)
        throw Error('Choose a playthrough export. Session exports open in My Session.');
      profileImport = {
        name: String(p.name || 'Imported story').slice(0, 60),
        save: validatePlaythrough(p.save),
      };
      out.innerHTML =
        '<p>' +
        esc(profileImport.name) +
        ' · ' +
        p.save.queue.length +
        ' stops · ' +
        (p.save.looks || []).length +
        ' looks</p>' +
        action('apply-profile', 'Import as a new playthrough');
    });
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['profile-form', 'auth-form', 'tip-form'].includes(f.id)) return;
  e.preventDefault();
  guarded(async () => {
    if (f.id === 'profile-form') return newProfile(new FormData(f).get('name'));
    const submit = f.querySelector('button');
    submit.disabled = true;
    try {
      if (f.id === 'auth-form') {
        const email = document.querySelector('#auth-email').value;
        if (!verifyingEmail) {
          await api('code', { email });
          verifyingEmail = email;
          renderProfiles();
          document.querySelector('#auth-code').focus();
        } else {
          const trusted = document.querySelector('#trusted').checked;
          const user = await api('verify', {
            email,
            code: document.querySelector('#auth-code').value,
            trusted,
          });
          verifyingEmail = '';
          if (trusted) localStorage.setItem('leonida-trusted-owner', user.uid);
          sessionStorage.setItem('leonida-unlocked-' + user.uid, '1');
          await enterAccount(user);
          myTips = await api('tips');
        }
      } else {
        await api('tips', { id: uid(), ...Object.fromEntries(new FormData(f)) });
        myTips = await api('tips');
        renderField();
        notifyUser('Sent privately for studio review.');
      }
    } finally {
      submit.disabled = false;
    }
  });
});

;
let photoGroup = 'Featured',
  photoQuery = '',
  photoLimit = 24;
const groupNames = {
  artwork: 'Artwork',
  screenshots: 'Screenshots',
  'ultimate-edition': 'Ultimate Edition',
  'vintage-vice-city': 'Vintage Vice City',
};
function photoFilters() {
  return (
    '<div class="field-tools"><label>Collection<select id="photo-group">' +
    choices([['Featured', 'Studio selection'], ...Object.entries(groupNames)], photoGroup) +
    '</select></label><label>Search image titles<input type="search" id="photo-query" value="' +
    esc(photoQuery) +
    '" placeholder="Region, person or item"></label></div>'
  );
}
function photoRows() {
  const match = photoArchive.filter(
    (p) =>
      (photoGroup === 'Featured' || p.group === photoGroup) &&
      normalise(p.title).includes(normalise(photoQuery)),
  );
  // The shared lightbox has stable indices for the studio selection first.
  return (
    '<p class="fine">' +
    match.length +
    ' images</p><div class="gallery-grid">' +
    match
      .slice(0, photoLimit)
      .map(
        (p) =>
          '<button class="gallery-tile" data-action="lightbox" data-id="' +
          (featuredCount + photoArchive.indexOf(p)) +
          '">' +
          picture(p.file) +
          '<span>' +
          esc(p.title) +
          '</span></button>',
      )
      .join('') +
    '</div>' +
    (match.length > photoLimit ? action('more-photos', 'Show more images') : '')
  );
}
function renderPhotoGallery() {
  main.innerHTML =
    '<div class="page-shell field-page">' +
    pageHeading(
      'ROCKSTAR GAMES MEDIA',
      'Gallery',
      'Browse the official image collections supplied with this edition.',
    ) +
    photoFilters() +
    '<div id="photo-results">' +
    photoRows() +
    '</div></div>';
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'photo-group') {
    photoGroup = e.target.value;
    photoLimit = 24;
    renderGallery();
  }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'photo-query') {
    photoQuery = e.target.value;
    photoLimit = 24;
    if (!document.querySelector('#photo-results')) {
      renderPhotoGallery();
      const q = document.querySelector('#photo-query');
      q.focus();
      q.setSelectionRange(q.value.length, q.value.length);
    } else document.querySelector('#photo-results').innerHTML = photoRows();
  }
});
editionActions['more-photos'] = () => {
  photoLimit += 24;
  document.querySelector('#photo-results').innerHTML = photoRows();
};

;
// Map data from Open GTA 6 Map (fbritoferreira), CC BY 4.0. Selected fields.
// https://github.com/fbritoferreira/gta6/tree/a1eda8d82b21e452be02196f0f26a7b120d72d6d · https://creativecommons.org/licenses/by/4.0/
const communityPlaces = [["L1","Vice Regal","Washington Beach, Vice Beach","The Ritz-Carlton Bal Harbour, 10295 Collins Ave, Bal Harbour, FL 33154"],["L13","Albany Hotel","Washington Beach, Vice Beach","Cadillac Hotel & Beach Club, 3925 Collins Ave, Miami Beach, FL 33140"],["L16","Y Vice City","Washington Beach, Vice Beach","W South Beach, 2201 Collins Ave, Miami Beach, FL 33139"],["L17","Crystal","Ocean Beach, Vice Beach","The Ritz-Carlton South Beach, 1 Lincoln Rd, Miami Beach, FL 33139"],["L18","Sachem","Ocean Beach, Vice Beach","Decoplage, 100 Lincoln Rd, Miami Beach, FL 33139"],["L20","The Atoll","Ocean Beach, Vice Beach","Loews Miami Beach, 1601 Collins Ave, Miami Beach, FL 33139"],["L22","Bayfront Heights","Ocean Beach, Vice Beach","Royal Palm South Beach, 1545 Collins Ave, Miami Beach, FL 33139"],["L25","Dominion Hotel","Shore Dr, Ocean Beach, Vice Beach","Cardozo South Beach, 1300 Ocean Dr, Miami Beach, FL 33139"],["L32","Hotel Dixon","Shore Dr, Ocean Beach, Vice Beach","Hotel Victor, 1144 Ocean Dr, Miami Beach, FL 33139"],["L35","Paramour Hotel","Shore Dr, Ocean Beach, Vice Beach","Congress Hotel, 1036 Ocean Dr, Miami Beach, FL 33139"],["L36","Ocean View Hotel","Shore Dr, Ocean Beach, Vice Beach","Clevelander South Beach, 1020 Ocean Dr, Miami Beach, FL 33139"],["L39","Seven Seas Seafood","Shore Dr, Ocean Beach, Vice Beach","Edison Hotel, 960 Ocean Dr, Miami Beach, FL 33139"],["L40","Boardwalk","Shore Dr, Ocean Beach, Vice Beach","Hotel Breakwater, 940 Ocean Dr, Miami Beach, FL 33139"],["L41","Hotel Neptune","Shore Dr, Ocean Beach, Vice Beach","Shore Park Hotel, 820 Ocean Dr, Miami Beach, FL 33139"],["L42","Parsons Hotel","Shore Dr, Ocean Beach, Vice Beach","800 Ocean Dr, Miami Beach, FL 33139"],["L45","Seashell Hotel","Shore Dr, Ocean Beach, Vice Beach","Starlite Hotel, 750 Ocean Dr, Miami Beach, FL 33139"],["L47","Cortez Hotel","Shore Dr, Ocean Beach, Vice Beach","Colony Hotel, 736 Ocean Dr, Miami Beach, FL 33139"],["L48","Bobby Hurricane's","Shore Dr, Ocean Beach, Vice Beach","Johnny Rockets, 728 Ocean Dr, Miami Beach, FL 33139"],["L49","Atlantis Hotel","Shore Dr, Ocean Beach, Vice Beach","Beacon South Beach, 720 Ocean Dr, Miami Beach, FL 33139"],["L50","Seahorse","Shore Dr, Ocean Beach, Vice Beach","Gabriel South Beach, 640 Ocean Dr, Miami Beach, FL 33139"],["L51","Cordelia","Shore Dr, Ocean Beach, Vice Beach","Park Central Hotel, 640 Ocean Dr, Miami Beach, FL 33139"],["L85","Vice Museum of Art","Ocean Beach, Vice Beach","The Bass, 2100 Collins Ave, Miami Beach, FL 33139"],["L86","Fence","Vice Beach","The Gates Hotel South Beach, 2360 Collins Ave, Miami Beach, FL 33139"],["L87","Firefly Plaza","Vice Beach","2421 Lake Pancoast Dr, Miami Beach, FL 33140"],["L91","Supermarket","Port Gellhorn","4937 E Hwy 98, Panama City, FL 32404"],["L96","Hospital","Vice Beach","Polly & Baron DeHirsch Meyer Tower, 4300 Alton Rd, Miami, FL 33140"],["L101","Vice Beach Welcome Mural","Vice Beach","Miami Beach Welcome Mural, 770 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L104","Effluvia","Ocean Beach, Vice Beach","Juvia, 1111 Lincoln Rd, Miami Beach, FL 33139"],["L120","Vice Beach Marina","Ocean Beach, Vice Beach","Miami Beach Marina, 300 Alton Rd, Miami Beach, FL 33139"],["L127","Tennis Stadium","Catalan Key","Crandon Park Tennis Center, 7300 Crandon Blvd, Key Biscayne, FL 33149"],["L130","Pegassi Residences South Tower","Tequesta Retreat, Vice City","The Ritz-Carlton Residences, 15701 Collins Ave, Sunny Isles Beach, FL 33160"],["L131","Pegassi Residences North Tower","Tequesta Retreat, Vice City","Aston Martin Residences, 300 Biscayne Blvd Way, Miami, FL 33131"],["L151","Redwood Suites","Rialto Islands","Venetian Isle Condominium, 801 N Venetian Dr, Miami Beach, FL 33139"],["L160","Construction Site","Waning Sands",""],["L161","Arrow Gas Station","Waning Sands",""],["L163","Evergreen Mall","Waning Sands","Orlando Vineland Premium Outlets, 8200 Vineland Ave, Orlando, FL 32821"],["L164","Water Tower","Leonard County",""],["L165","Arrow Gas Station","Belville","9500 NW 7th Ave, Miami, FL 33150"],["L166","Parking Lot","Belville",""],["L168","Construction Site","Vice Decor District, Vice City","123 NE 36th St, Miami, FL 33137"],["L172","Jack of Hearts","Miramar Dr, Crosstown, Vice City","120 NE 19th Terrace, Miami, FL 33132"],["L174","Park","Crosstown, Vice City","1775 Biscayne Blvd, Miami, FL 33132"],["L175","Archez","Stockyard, Vice City","2451 NW 5th Ave, Miami, FL 33127"],["L178","Crescent","Bayside, Vice City","333 S Miami Ave, Miami, FL 33130"],["L179","Archipelago (N)","Bayside, Vice City","Quantum on the Bay, 1900 N Bayshore Dr, Miami, FL 33132"],["L180","Tennis court","Bayside, Vice City","Tennis Miami, 1745 N Bayshore Dr, Miami, FL 33132"],["L182","Gemini Tower","Delphino Cir, Bayside, Vice City","The Grand, 1717 N Bayshore Dr, Miami, FL 33132"],["L185","The Sumerian","Delphino Cir, Bayside, Vice City","Marriott Miami Biscayne Bay, 1633 N Bayshore Dr, Miami, FL 33132"],["L186","Galina Ballet Opera House","Catalan Blvd, Bayside, Vice City","Adrienne Arsht Center, 1300 Biscayne Blvd, Miami, FL 33132"],["L187","Sahara Arena","Catalan Blvd, Shoreline, Vice City","Kaseya Center, 601 Biscayne Blvd, Miami, FL 33132"],["L188","The Celtica Hotel","Catalan Blvd, Downtown, Vice City","Marquis Miami, 1100 Biscayne Blvd, Miami, FL 33132"],["L190","NINE1NINE","Downtown, Vice City","E11EVEN, 29 NE 11th St, Miami, FL 33132"],["L192","Venture Apts North","Rockridge, Vice City","Robert King High Towers, 1405 NW 7th St, Miami, FL 33125"],["L193","Venture Apts South","Rockridge, Vice City","800 NW 13th Ave, Miami, FL 33125"],["L194","7071 Warren Thacker Manor","Rockridge, Vice City","Martin Fine Villa, 780 NW 13th Ct, Miami, FL 33125"],["L195","Lou's","Rockridge, Vice City","Palace Cafe & Dairy, 1300 NW 7th St, Miami, FL 33125"],["L196","Fleeca Field","Rockridge, Vice City","LoanDepot Park, 501 Marlins Way, Miami, FL 33125"],["L197","Fleeca Field Metro Station","Rockridge, Vice City",""],["L199","Rockridge Neighborhood Service Center","Rockridge, Vice City","Miami Police Department, 2200 W Flagler St, Miami, FL 33135"],["L200","Navaro Shipping Terminal","Rockridge, Vice City","2974 Shipping Terminal, 2974 NW N River Dr, Miami, FL 33142"],["L205","Arcadia Towers (N)","Downtown, Vice City","Vizcayne North Condominium, 244 Biscayne Blvd, Miami, FL 33132"],["L208","Megamundo","Catalan Blvd, Downtown, Vice City","One Biscayne Tower, 2 Biscayne Blvd, Miami, FL 33131"],["L212","El Gabeto Center","Little Cuba, Vice City","St. John Bosco Catholic Church, 1349 W Flagler St, Miami, FL 33135"],["L216","Autograph Hangar 2","Vice City International Airport","Signature Aviation MIA, 5700 NW 36th St, Miami, FL 33122"],["L218","VCIA Metro Mover Station","Salton, Vice City","Miami International Airport Station, 3861 NW 21st St, Miami, FL 33142"],["L221","Heath Tower","Downtown, Vice City","Miami Tower, 100 SE 2nd St, Miami, FL 33131"],["L222","Piker Financial Center","Catalan Blvd, Downtown, Vice City","Southeast Financial Center, 200 S Biscayne Blvd, Miami, FL 33131"],["L223","Gico? Huxley Hotels","Downtown, Vice City","Epic Miami Residences, 200 Biscayne Blvd Way, Miami, FL 33131"],["L224","ShoreFront","Downtown, Vice City","Citigroup Center, 201 S Biscayne Blvd, Miami, FL 33131"],["L229","Vice Tower","Tequesta, Vice City","600 Brickell, 600 Brickell Ave, Miami, FL 33131"],["L232","Sahara HQ","Tequesta, Vice City","Brickell Arch, 1395 Brickell Ave, Miami, FL 33131"],["L240","Grand Majestic","Tequesta, Vice City","One Broadway, 1451 S Miami Ave, Miami, FL 33130"],["L241","International Online Unlimited","Tequesta, Vice City","1450 Brickell Ave, Miami, FL 33131"],["L255","Stiltsville Bridge","Mariana County","William M Powell Bridge, Miami, FL 33149"],["L256","Fuzzard Power Station (N)","Peregrine Bay","Turkey Point Nuclear Power Station, Homestead, FL 33033"],["L257","Beacon","Hamlet","Seminole Theatre, 18 N Krome Ave, Homestead, FL 33030"],["L258","Rattlers","Hamlet","141 N Krome Ave, Homestead, FL 33030"],["L259","Te Invito","Hamlet","1 S Krome Ave, Homestead, FL 33030"],["L260","LTD Gas Station","Hamlet","Chevron Florida City, 893 W Palm Dr, Homestead, FL 33034"],["L262","Hamlet Water Tower","Hamlet","Homestead Water Tower, FGFM+HQ2, Homestead, FL 33030"],["L263","Sewage Treatment Plant","Hamlet","3R76+2WG Raiford, Florida"],["L264","Radio Mast","Bluegrass","WDNA FM, 17107 SW 248th St, Homestead, FL 33031"],["L265","Sunrise RV Park","Mariana County","Everglades Alligator Farm, 40351 SW 192nd Ave, Homestead, FL 33034"],["L266","Jason's House","Key Lento","12522 FL-24, Cedar Key, FL 32625"],["L269","Cell Tower","Route 1, Key Lento","99353 Overseas Hwy, Key Largo, FL 33037"],["L273","Air Force Radar Station","Maroon Key","PF2V+2RW Cudjoe Key, FL 33042"],["L274","Blimp","Maroon Key","Fat Albert Blimp, PF2V+9H, Cudjoe Key, FL 33042"],["L276","Radio Tower","Mariana County",""],["L277","Guard Booth","Mariana County","US Navy Pass & ID Office, A641, Saratoga Ave, Key West, FL 33040"],["L278","Warehouse","Kelly County",""],["L279","Cell Tower","Kelly County",""],["L280","Water Tower","Kelly County","CRJ7+WV9 Augusta, Georgia"],["L281","Gellhorn International Raceway","Port Gellhorn","Sebring International Raceway, 113 Midway Dr, Sebring, FL 33870"],["L282","Mod shop","Port Gellhorn","Wine Country Motor Sports, 113 Midway Dr, Sebring, FL 33870"],["L283","Gas Stop","Port Gellhorn","4937 E Hwy 98, Panama City, FL 32404"],["L284","Bingo Hall","Port Gellhorn","Mr. Bingo, 5400 US-98 BUS, Panama City, FL 32404"],["L286","Fence","Port Gellhorn","Dan's Pawn, 3214 E Hwy 98, Panama City, FL 32401"],["L290","Police station","Port Gellhorn","Parker Police Station, 1001 W Park St, Panama City, FL 32404"],["L292","Supermarket","Port Gellhorn","Pier 98 Marina & Convenience Store, 5904 E Hwy 98 Unit A, Panama City, FL 32404"],["L295","Red Raccoon Diner","Port Gellhorn","Red Bird Café, 3200 E Hwy 98, Panama City, FL 32401"],["L298","Pawn & Gun","Port Gellhorn","6232 E Hwy 98, Panama City, FL 32404"],["L300","Lucky Plucker","Port Gellhorn","121 N Tyndall Pkwy, Panama City, FL 32404"],["L301","Radio Tower","Port Gellhorn","59V9+XM9 Cedar Grove, Florida"],["L302","Port Gellhorn Smokestack","Port Gellhorn","Aragon Mill, Aragon, GA 30104"],["L304","Starlet Motel","Historic Route 628, Kelly County","Economy Inn, 23750 US-301, Lawtey, FL 32058"],["L305","Radio Mast","Kelly County",""],["L306","Taco Bomb","Historic Route 628, Kelly County","1620 S 6th St, Macclenny, FL 32063"],["L307","Starlet Motel Sign","Kelly County","Dixie Motel, 551664 U.S. Rte 1, Hilliard, FL 32046"],["L308","Alpha Gas Station","Historic Route 628, Kelly County","9826 FL-121, Macclenny, FL 32063"],["L309","Easy Inn Motel","Moonstone Hwy, Port Gellhorn","Econo Lodge, 4411 US-98, Panama City, FL 32401"],["L310","Hank's Waffles","Port Gellhorn","536 Richard Jackson Blvd, Panama City Beach, FL 32407"],["L311","Tank","Port Gellhorn","7076 McElvey Rd, Panama City, FL 32408"],["L312","Bridge","Port Gellhorn",""],["L313","Uncle Jack's Liquor","Port Gellhorn","229 N Tyndall Pkwy, Panama City, FL 32404"],["L314","Water Tower","Port Gellhorn",""],["L315","Schlott Construction","Port Gellhorn","18635 SW 105th Ave, Miami, FL 33157"],["L316","Car Wash","Port Gellhorn","252 N Tyndall Pkwy, Panama City, FL 32404"],["L317","Bocamar Bridge","Port Gellhorn","Sunshine Skyway Bridge, St. Petersburg, FL 33711"],["L322","Dry Dock","Port Gellhorn",""],["L323","Container Crane (1)","Port Gellhorn","Port of Tampa Container Terminal, 2999 Guy N Verger Blvd, Tampa, FL 33605"],["L324","Hotel Valetta","Vice Beach","Motel Ankara, Miami Beach, FL 33139"],["L325","The Rusty Anchor","Key Lento","Caribbean Club, 104080 Overseas Hwy, Key Largo, FL 33037"],["L326","Brian's Boat Works & Marina","Key Lento","Marina Club at Blackwater Sound, 103950 Overseas Hwy, Key Largo, FL 33037"],["L328","Key Lento Marina Club","Key Lento","118 Poinsetta Dr, Key Largo, FL 33037"],["L332","Wonder Whale","Key Lento","Rain Barrel Village, 86700 Overseas Hwy, Islamorada, FL 33036"],["L333","Marina","Key Lento","IslaMarina, 85920 Overseas Hwy, Islamorada, FL 33036"],["L334","Hair salon","Route 1, Key Lento","82245 Overseas Hwy, Islamorada, FL 33036"],["L335","Clothes shop","Route 1, Key Lento","82661 Overseas Hwy, Islamorada, FL 33036"],["L336","Cell Tower","Key Lento",""],["L341","24/7 Supermarket","Key Lento","106501 Overseas Hwy, Key Largo, FL 33037"],["L345","VCIA Control Tower","Vice City International Airport","FAA Miami ATCT (MIA), 6400 NW 22nd St, Miami, FL 33122"],["L346","Three Toe Lake","Vice City",""],["L347","Burnout Scooters","Port Gellhorn","Wildfire Scooters, 3401 US-98 BUS, Panama City, FL 32401"],["L348","Watkins Auto Parts","Port Gellhorn","R&D Auto Electric, 5000 E Hwy 98, Panama City, FL 32404"],["L354","Mile Zero Air Station","Goose Key","Naval Air Station Key West, FL 33040"],["L357","Mexican Restaurant","Hamlet","27 N Krome Ave, Homestead, FL 33030"],["L360","Sara's Unisex Salon","Hamlet","51 N Krome Ave, Homestead, FL 33030"],["L363","Burger Shot","Hamlet","115 N Krome Ave, Homestead, FL 33030"],["L364","Vinylism","Hamlet","123 N Krome Ave, Homestead, FL 33030"],["L370","Kurt's Barber Shop","Route 61, Hamlet","Krome Barbershop, 25 S Krome Ave, Homestead, FL 33030"],["L371","Treasured Trash","Hamlet","102 S Krome Ave, Homestead, FL 33030"],["L373","Lifeguard Tower","Ocean Beach, Vice Beach","1st St Lifeguard Tower, QV99+MP Miami Beach, FL 33139"],["L374","Lifeguard Tower","Ocean Beach, Vice Beach","3rd St Lifeguard Tower, QVC9+GV Miami Beach, FL 33139"],["L375","Lifeguard Tower","Ocean Beach, Vice Beach","4th St Lifeguard Tower, QVF9+4X Miami Beach, FL 33139"],["L376","Lifeguard Tower","Ocean Beach, Vice Beach","5th St Lifeguard Tower, QVFC+Q3 Miami Beach, FL 33139"],["L377","Lifeguard Tower","Ocean Beach, Vice Beach","6th St Lifeguard Tower, QVGC+F7, Miami Beach, FL 33139"],["L378","Lifeguard Tower","Ocean Beach, Vice Beach","8th St Lifeguard Tower, QVHC+6F Miami Beach, Florida"],["L379","Lifeguard Tower","Ocean Beach, Vice Beach","10th St Lifeguard Tower, QVHC+XH, Miami Beach, FL 33139"],["L380","Lifeguard Tower","Ocean Beach, Vice Beach","12th St Lifeguard Tower, QVJC+WQ Miami Beach, FL 33139"],["L381","Lifeguard Tower","Ocean Beach, Vice Beach","14th St Lifeguard Tower, QVPC+7X Miami Beach, FL 33139"],["L383","Pegassi Residences West Tower","Tequesta Retreat, Vice City","Porsche Design Tower Miami, 18555 Collins Ave Apt 2701, Sunny Isles Beach, FL 33160"],["L387","Akio Hotel","Tequesta Retreat, Vice City","Mandarin Oriental, 500 Brickell Key Dr, Miami, FL 33131"],["L393","Bite House","Watson Bay","Seabreeze, 310 Dock St, Cedar Key, FL 32625"],["L399","Sugar Mill","Allied Crystal, Ambrosia","US Sugar Mill, Georgia Ave, Clewiston, FL 33440"],["L400","Silo","Allied Crystal, Ambrosia","1500 Sonora Ave, Clewiston, FL 33440"],["L401","Tank","Allied Crystal, Ambrosia","1500 Sonora Ave, Clewiston, FL 33440"],["L402","Tucker's Tower","Kelly County","3400 Transmitter Rd, Panama City, FL 32404"],["L403","W. Blanco's Cuban Foods","Ambrosia","100 E Sugarland Hwy, Clewiston, FL 33440"],["L406","Xero Gas Station","Ambrosia","517 E Sugarland Hwy, Clewiston, FL 33440"],["L408","Jeudy's Food Depot","La Perle, Vice City","9900 NW 27th Ave, Miami, FL 33147"],["L409","Conch King","La Perle, Vice City","9920 NW 27th Ave, Miami, FL 33147"],["L415","Pay 'n' Spray","La Perle, Vice City","247 NW 25th St #25th, Miami, FL"],["L419","Simon's Tires","La Perle, Vice City","George's Tires and Repair, 501 NW 54th St, Miami, FL 33127"],["L422","Rivo Bridge","Rialto Islands","West Venetian Causeway Bridge, North, Atlantic Ave, Miami, FL 33132"],["L431","Leaf Links Golf Club","Leaf Links, Vice Beach","Indian Creek Country Club, 55 Indian Creek Island Rd, Indian Creek, FL 33154"],["L432","Port Vice City Tunnel","Vice City","Port of Miami Tunnel, FL-887, Miami, FL 33132"],["L437","Palaestra Tower","Catalan Blvd, Bayside, Vice City","Sears Tower, 1300 US-1, Miami, FL 33132"],["L438","Dock Ring","Shoreline, Vice City","Skyviews Miami Observation Wheel, 401 Biscayne Blvd, Miami, FL 33132"],["L440","V-Rock Café","Shoreline, Vice City","Hard Rock Cafe, 401 Biscayne Blvd, Miami, FL 33132"],["L441","Vice City Arts Center Metro Station","Downtown, Vice City","Adrienne Arsht Metromover Station, Miami, FL 33132"],["L445","Presidential Bunker","Leonard County","Detachment Hotel, Peanut Island Park, 6500 Peanut Island Rd, Riviera Beach, FL 33404"],["L447","Underwater Research Station","Mariana County","Aquarius Research Station, Key Largo, FL"],["L449","What's Cooking","Crosstown, Vice City","1300 N Miami Ave, Miami, FL 33136"],["L456","Vice City Sign","Vice City International Airport","Ficticious Miami Sign, Miami, FL 33142"],["L465","Lake","Vice-Dale County",""],["L470","Lombank","Ocean Beach, Vice Beach","Lincoln Building, 350 Lincoln Rd, Miami Beach, FL 33139"],["L472","Waste Transfer Services","Ambrosia","Wheelabrator South Broward, 4400 South State Road 7, Fort Lauderdale, FL 33314"],["L475","Lucia's Apartment","Crosstown, Vice City","419 NE 4th Ave, Miami, FL 33132"],["L477","Allied Air Hangar","Vice City International Airport","American Airlines Aircraft Maintenance Hangar, Building 3095, NW 22nd St, Miami, FL 33126"],["L478","Glamour Clothing","Stockyard, Vice City","2401 NW 5th Ave Unit 2-3, Miami, FL 33127"],["L485","Goliath","Crosstown, Vice City","Titan America, 1801 NW Miami Ct, Miami, FL 33136"],["L486","Panos Plaza","Bayside, Vice City","Pérez Art Museum Miami, 1103 Biscayne Blvd, Miami, FL 33132"],["L490","Going Spare","Crosstown, Vice City","2700 South Main Street, Los Angeles, CA 90007"],["L491","Shunters","Crosstown, Vice City","15304 South San Pedro Street, Gardena, CA 90248"],["L493","Kirkwood Distribution","Crosstown, Vice City",""],["L499","Ficroth Capital","Tequesta, Vice City","1401 Brickell Ave, Miami, FL 33131"],["L501","Lombank","Tequesta, Vice City","1200 Brickell Ave, Miami, FL 33131"],["L504","House B","Key Lento",""],["L505","House C","Key Lento",""],["L506","House D","Key Lento","465 Big Pine Rd, Key Largo, FL 33037"],["L511","Hoodwinks Bar","Salton, Vice City","378 NW 5th St, Miami, FL 33128"],["L512","Thrillbilly Mud Club","Route 32, Kelly County","Redneck Mud Park, 44570 Bermont Rd, Punta Gorda, FL 33982"],["L513","Radio Mast","Kelly County",""],["L524","Buckme","Catalan Blvd, Downtown, Vice City","100 Biscayne Blvd, Miami, FL 33132"],["L527","Prison","Kelly County","Augusta State Medical Prison, 3001 Gordon Hwy, Grovetown, GA 30813"],["L528","Mount Waffles","Kelly County",""],["L529","Mount Mountain","Kelly County",""],["L530","Mount Kalaga","Lummox County","Table Rock Mountain, North Carolina 28655"],["L532","Easy Hill","Kelly County",""],["L533","Leaf Links Golf Club","Vice-Dale County","Indian Creek Country Club, 55 Indian Creek Island Rd, Indian Creek, FL 33154"],["L535","Refinery","Port Gellhorn","Vertex Energy Mobile Refinery, 400 Industrial Pkwy, Saraland, AL 36571"],["L536","Factory","Port Gellhorn","West Rock Paper Mill, 1 S Everitt Ave, Panama City, FL 32401"],["L537","Church","Port Gellhorn","New Foundation Church, 615 N Tyndall Pkwy, Panama City, FL 32404"],["L538","Port Gellhorn Train Station","Port Gellhorn","Waldo Amtrak Station, Waldo, FL 32694"],["L539","Vice City Pawn","Crosstown, Vice City","Americash Pawn Shop, 2518 NE 2nd Ave, Miami, FL 33137"],["L540","Tequesta Retreat Bridge","Tequesta Retreat, Vice City","Brickell Key Bridge, Brickell Key Dr, Miami, FL 33131"],["L544","Watson Bay Water Tower","Watson Bay","4XQ6+HJ7 Cedar Key, FL 32625"],["L549","Evergreen Mall Sign","Waning Sands","Bayfair Center San Leandro, 15555 E 14th St, San Leandro, CA 94578"],["L551","J.C. Anglin United States Courthouse","Crosstown, Vice City","C. Clyde Atkins U.S Courthouse, 301 N Miami Ave, Miami, FL 33128"],["L553","Xero Gas Station","Crosstown, Vice City","Caraf Oil Gas Station, 2522 NE 2nd Ave, Miami, FL 33137"],["L556","The Vault","Downtown, Vice City","Club Space, 34 NE 11th St, Miami, FL 33132"],["L564","Bridge","Rialto Islands","East Venetian Causeway Bridge, Venetian Way, Miami Beach, FL 33139"],["L565","X Hotel","Vice City","EB Hotel Miami, 4299 NW 36th St, Miami, FL 33166"],["L567","Marina","Shoreline, Vice City","QRH7+FXC Miami, Florida"],["L569","Clarissa Hotel","Downtown, Vice City","InterContinental Miami, 100 Chopin Plaza, Miami, FL 33131"],["L582","Parking Garage","Downtown, Vice City","Miami Parking Authority - Courthouse Garage, 40 NW 3rd St, Miami, FL 33128"],["L590","Ambrosia Raceway Park","Ambrosia","Hendry County Motorsports Park, 9985 US-27, Clewiston, FL 33440"],["L591","Ambrosia Station","Ambrosia","Orlando Station, 1400 Sligh Blvd, Orlando, FL 32806"],["L596","Repair & Salvage","Port Gellhorn",""],["L597","Train Bridge","Port Gellhorn","FEC Strauss Trunnion Bascule Bridge, Jacksonville, FL 32202"],["L602","Vice Pass","Rialto Islands","Venetian Toll Plaza, 877-853 Venetian Causeway, Miami Beach, FL 33139"],["L608","Xero Gas Station","Rockridge, Vice City","Valero Gas Station, 1705 NW 7th St, Miami, FL 33125"],["L611","Kington Hotel","Ocean Beach, Vice Beach","1221 Collins Ave, Miami Beach, FL 33139"],["L613","Metro Station","Crosstown, Vice City","School Board Station, Miami, FL 33132"],["L615","Crossroad Park Minimall","Port Gellhorn","Callaway Village Square, 229 N Tyndall Pkwy, Panama City, FL 32404"],["L619","Marina","Watson Bay","4XP9+8WH Cedar Key, Florida"],["L625","Grassrivers Visitor Center","Mariana County","Guy Bradley Visitor Center, 1 Flamingo Lodge Hwy, Homestead, FL 33034"],["L629","Delights","Interstate 404, Port Gellhorn","Bambi's Dollhouse, 2915 US-98 BUS, Panama City, FL 32401"],["L630","Tequesta Retreat Park","Tequesta Retreat, Vice City","Brickell Key Park, Brickell Key Dr, Miami, FL 33131"],["L631","Spaceship House","Leonida","1304 Panferio Dr, Pensacola Beach, FL 32561"],["L634","Vice River","Vice City","Miami River, Miami, FL"],["L635","Transformer Station","Port Gellhorn","Electrical Substation, 321 Transmitter Rd, Panama City, FL 32401"],["L644","The Amalfi","Ocean Beach, Vice Beach","Byblos Mediterranean Restaurant Miami, 1545 Collins Ave, Miami Beach, FL 33139"],["L651","Bridge","Mariana County",""],["L652","Bridge","Vice City","South Miami Avenue Bridge, 400 N Miami Ave, Miami, FL 33128"],["L653","Bridge","Vice-Dale County","Bear Cut Bridge, Key Biscayne, FL 33149"],["L654","Bridge","Vice-Dale County",""],["L655","Train Bridge","Kelly County",""],["L657","Water Tower","Ambrosia",""],["L671","Shoreline Market","Vice City","Bayside Marketplace, 401 Biscayne Blvd, Miami, FL 33132"],["L672","Train Bridge","Capri",""],["L677","Cipher Mall","Rockridge, Vice City","6660 Sunset Blvd, Los Angeles, CA 90028"],["L679","Gas Station","Stockyard, Vice City","3601 Biscayne Blvd, Miami, FL 33137"],["L685","Construction Site","Downtown, Vice City","ParkLine Miami, 100 NW 6th St, Miami, FL 33136"],["L687","Chariot Empire Suites","Catalan Blvd, Downtown, Vice City","YVE Hotel Miami, 146 Biscayne Blvd, Miami, FL 33132"],["L688","Main Prison Building","Hamlet","3R7C+C62 Raiford, Florida"],["L689","Container Crane #9","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L690","Container Crane #8","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L691","Container Crane #7","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L692","Container Crane #6","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L693","Container Crane #5","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L694","Container Crane #4","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L695","Container Crane #3","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L696","Container Crane #2","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L697","Container Crane #1","Port Vice City","South Florida Container Terminal, 2650 Port Blvd, Miami, FL 33132"],["L702","Status Auto Resort","Crosstown, Vice City","2060 Biscayne Blvd, Miami, FL 33137"],["L704","Judith's","Vice City",""],["L706","Arcadia Towers (S)","Downtown, Vice City","Vizcayne South Condominium, 253 NE 2nd St, Miami, FL 33132"],["L707","Bridge","Port Gellhorn",""],["L708","Autograph Hangar 1","Vice City International Airport","Signature Aviation MIA, 5700 NW 36th St, Miami, FL 33122"],["L710","Break Inn","Catalan Blvd, Downtown, Vice City","Holiday Inn Port of Miami-Downtown, 340 Biscayne Blvd, Miami, FL 33132"],["L714","Tennis Court","Rialto Islands","QRRC+4MG Miami, Florida"],["L720","Metro Station","Downtown, Vice City","First Street Station, Miami, FL 33132"],["L726","Hair salon","Watson Bay","Cedar Key Arts Center, 457 2nd St, Cedar Key, FL 32625"],["L733","Goliath","Mariana County","Titan America, 11000 NW 121st Way, Medley, FL 33178"],["L734","Submerged Tank","Vice-Dale County","RW65+FMG Miami Beach, Florida"],["L744","Archipelago (S)","Bayside, Vice City","Quantum on the Bay, 1900 N Bayshore Dr, Miami, FL 33132"],["L745","Calle Creativa","Little Cuba, Vice City","Cubaocho Museum & Performing Arts Center, 1465 SW 8th St #106, Miami, FL 33135"],["L746","Metro Station","Catalan Blvd, Downtown, Vice City",""],["L747","Temple Park","Tequesta, Vice City","Latitude on the River, 185 SW 7th St, Miami, FL 33130"],["L748","Lake","Crosstown, Vice City","QQQV+VVC Miami, Florida"],["L761","Donovan Roeder Jr. Community Center","Key Lento","17201 SW 103rd Ave, Miami, FL 33157"],["L762","Supermarket","Key Lento","90170 Overseas Hwy, Tavernier, FL 33070"],["L802","Train Tunnel","Kelly County",""],["L803","Water Tower","Port Gellhorn","3227 River Ave, Columbus, GA 31904"],["L804","Water Tank","Port Gellhorn",""],["L805","Soccer Field","Port Gellhorn","Springfield Sports Complex, 4901 Sports Ln, Panama City, FL 32404"],["L810","Bridge","Port Gellhorn","CJXR+RXP Sebring, Florida"],["L811","Repair & Salvage","Port Gellhorn",""],["L820","Guardhouse","Port Gellhorn","FJ2R+55R Sebring, FL 33870"],["L824","Shoreline Park","Downtown, Vice City","Bayfront Park, 301 Biscayne Blvd, Miami, FL 33132"],["L825","Bridge","Key Lento","Lake Surprise Viaduct, 5JH9+PRJ, North Key Largo, FL 33037"],["L826","Bridge","Key Lento",""],["L827","Control Tower","Mariana County","H8FC+HFQ Naval Air Station Key West, Florida"],["L828","Radar Tower","Mariana County","H8M6+V8G Naval Air Station Key West, Florida"],["L829","Hangar","Mariana County","VFC-111, 563 Intrepid Ave, Naval Air Station Key West, FL 33040"],["L830","Weather Radar","Mariana County","KBYX Doppler Weather Radar, Saratoga Ave, Key West, FL 33040"],["L832","Ambrosia Police Department","Ambrosia","DeSoto County Sheriff's Office, 208 E Cypress St, Arcadia, FL 34266"],["L835","Giant Fish Building","Leonida","The Fish House, 2860 W 6th St, Erie, PA 16505"],["L836","Watson Island Sea Port","Vice-Dale County","Miami Seaplane Base, 1000 MacArthur Cswy, Miami, FL 33132"],["L843","Bridge","Vice-Dale County","Broad Causeway Bridge, 53 Broad Cswy, Bay Harbor Islands, FL 33154"],["L844","Domed Hills","Lummox County",""],["L848","Cal's House","Key Lento",""],["L875","Hamilton Private Health Clinic","Key Lento","Baptist Health Cancer Care, 3426 N Roosevelt Blvd, Key West, FL 33040"],["L879","Fuzzard Power Station (S)","Peregrine Bay","Turkey Point Nuclear Power Station, Homestead, FL 33033"],["L880","Fuzzard Power Station (1)","Peregrine Bay","Turkey Point Nuclear Power Station, Homestead, FL 33033"],["L881","Fuzzard Power Station (2)","Peregrine Bay","Turkey Point Nuclear Power Station, Homestead, FL 33033"],["L882","Fuzzard Power Station (3)","Peregrine Bay","Turkey Point Nuclear Power Station, Homestead, FL 33033"],["L883","Sculpture","Shoreline, Vice City","QRG7+68R Miami, FL 33132"],["L884","Water Tower","Leonard County","Sebring Water Tower, Ethiopia Blvd, Sebring, FL 33875"],["L885","Water Tower","Balsero, Vice City",""],["L886","Bridge","Ambrosia","Blue Heron Blvd Bridge, Riviera Beach, FL 33404"],["L887","Parking Lot","Ambrosia","Parking Lot, Q36J+97W Clewiston, FL 33440"],["L888","Radio Tower","Ambrosia","113 E Ventura Ave, Clewiston, FL 33440"],["L893","Parking Lot","Ocean Beach, Vice Beach","Miami Beach Parking Lot, 2101 Collins Ave, Miami Beach, FL 33139"],["L902","Outdoor Movie Screen","Watson Bay",""],["L905","Train Bridge","Leonida","Hillman Bridge, 3646 205th Ln, Live Oak, FL 32060"],["L906","River","Leonida","Suwannee River"],["L907","Vice City Hall","Peacock Bay, Vice City","Miami City Hall, 3500 Pan American Dr, Miami, FL 33133"],["L909","Empty Lot","Crosstown, Vice City","Parking Lot, 1433 NE Miami Pl, Miami, FL 33132"],["L910","Fence","La Perle, Vice City",""],["L913","Limit HQ","Downtown, Vice City","Bank of America Financial Center, 150 W Flagler St, Miami, FL 33130"],["L914","Prison Tower (1)","Prison, Hamlet",""],["L915","Prison Tower (2)","Prison, Hamlet",""],["L916","Prison Tower (3)","Prison, Hamlet",""],["L917","Prison Tower (4)","Prison, Hamlet",""],["L918","Prison Tower (5)","Prison, Hamlet",""],["L919","Prison Tower (6)","Prison, Hamlet",""],["L921","Office Building","Allied Crystal, Ambrosia","US Sugar, Georgia Ave, Clewiston, FL 33440"],["L922","Warehouse","Allied Crystal, Ambrosia","US Sugar Mill, Georgia Ave, Clewiston, FL 33440"],["L926","Football Stadium","Ambrosia","Cane Field, 601 W Pasadena Ave, Clewiston, FL 33440"],["L943","Mason's Shrimp Shack","Port Gellhorn","The Shrimp Boat, 1201 Beck Ave, Panama City, FL 32401"],["L945","Pier","Port Gellhorn",""],["L946","Pier","Port Gellhorn","7933+9JF Lynn Haven, Florida"],["L947","Juice Fruit Sign","Port Gellhorn","2108 US-27, Lake Placid, FL 33852"],["L952","Hair salon","Port Gellhorn","6242 Tyndall Pkwy, Panama City, FL 32404"],["L955","Park","Port Gellhorn","4CH5+G7M Parker, Florida"],["L959","Welcome to Port Gellhorn Sign","Port Gellhorn",""],["L960","Wasteland Off-Road","Port Gellhorn",""],["L977","Lake","Crosstown, Vice City","QQQV+9XG Miami, Florida"],["L982","Cafe Carraway","SW 4th Ave, Tequesta, Vice City","The Hampton Social, 900 S Miami Ave, Miami, FL 33130"],["L990","Canal","Port Gellhorn","WHVR+4JR Mexico Beach, Florida"],["L996","MacAlister Gold Mine","Leonida",""],["L1000","Lake Leonida","Leonard County","Lake Okeechobee, FL"],["L1006","Tisha-Wocka Flea Market","Tisha-Wocka, Vice City","Opa-Locka Flea Market, 12705 NW 42nd Ave, Opa-locka, FL 33054"],["L1007","Mariana Island","Mariana County",""],["L1009","Pawn Shop","Salton, Vice City",""],["L1015","Muscle Sands","Ocean Beach, Vice Beach","Muscle Beach South Beach, 873 Ocean Dr, Miami Beach, FL 33139"],["L1017","Yellow House","Key Lento",""],["L1018","Mandy's House","Key Lento",""],["L1019","White House","Key Lento",""],["L1025","Parking Garage","Ocean Beach, Vice Beach","1100 Lincoln Rd, Miami Beach, FL 33139"],["L1030","Parking Lot","Downtown, Vice City",""],["L1039","Wonder Whale","Route 1, Key Lento","Lobster Statue, 86700 Overseas Hwy, Islamorada, FL 33036"],["L1042","Cell Tower","Key Lento",""],["L1043","Wholesale Furniture Outlet","Calderone Ave, Southside, Vice City","509 NW 72nd St, Miami, FL 33150"],["L1049","Warehouse","Allied Crystal, Ambrosia","US Sugar Mill, Georgia Ave, Clewiston, FL 33440"],["L1050","Warehouse","Allied Crystal, Ambrosia","US Sugar Mill, Georgia Ave, Clewiston, FL 33440"],["L1051","Warehouse","Allied Crystal, Ambrosia","US Sugar Mill, Georgia Ave, Clewiston, FL 33440"],["L1052","Tank","Allied Crystal, Ambrosia",""],["L1053","Tank","Allied Crystal, Ambrosia",""],["L1054","Warehouse","Allied Crystal, Ambrosia",""],["L1060","Cospace","Bayside, Vice City","1401 Biscayne Blvd, Miami, FL 33132"],["L1061","Catalan Boulevard Bridge","Vice City",""],["L1062","Trailer Park","Port Gellhorn","1700 US-98, Mexico Beach, FL 32456"],["L1063","Underwater Ruins","Vice-Dale County","Neptune Memorial Reef, PW55+XW, Miami, FL"],["L1064","Capri City Jackals Stadium","Capri","Firemen's Field, 101 Blue Streak Blvd, Sebring, FL 33870"],["L1065","Sugar Fields","Ambrosia","1010 US-27, Clewiston, FL 33440"],["L1068","Bobcat Key","Mariana County","Panther Key, Florida"],["L1069","Corkscrew Hill","Port Gellhorn",""],["L1074","Phil's Ammu-Nation","Leonida","11401 NW 12th St, Miami, FL 33172"],["L1086","Container Crane (2)","Port Gellhorn","Port of Tampa Container Terminal, 2999 Guy N Verger Blvd, Tampa, FL 33605"],["L1087","Container Crane (3)","Port Gellhorn","Port of Tampa Container Terminal, 2999 Guy N Verger Blvd, Tampa, FL 33605"],["L1091","Ammu-Nation","Rockridge, Vice City",""],["L1092","Bus Parking Lot","Vice City",""],["L1098","Bite","Rockridge, Vice City",""],["L1099","Bump & Grind","Rockridge, Vice City",""],["L1100","Harmon & Fenix","Rockridge, Vice City",""],["L1101","Core Software","Rockridge, Vice City",""],["L1102","ShoreFront","Rockridge, Vice City","6660 Sunset Blvd, Los Angeles, CA 90028"],["L1104","Pawn Shop","Port Gellhorn",""],["L1105","Happy Nails","Port Gellhorn","233 N Tyndall Pkwy, Panama City, FL 32404"],["L1106","Wet & Wild Pet Store","Port Gellhorn",""],["L1107","Game Horde","Port Gellhorn",""],["L1108","Marco Wholesale Footwear","Stockyard, Vice City","2451 NW 5th Ave, Miami, FL 33127"],["L1112","Guard Booth","Allied Crystal, Ambrosia","P3Q7+9JJ Clewiston, Florida"],["L1113","Autograph Flight Support Building","Vice City International Airport","Signature Flight Support Building, 5700 NW 36th St, Miami, FL 33122"],["L1117","Fence","Hamlet",""],["L1119","Radio Tower","Port Gellhorn","1123 S Tyndall Pkwy, Callaway, FL 32404"],["L1127","Train Bridge","Port Gellhorn",""],["L1129","Main Gate","Prison, Hamlet","New River Correctional Institution, 7819 NW 228th St, Raiford, FL 32026"],["L1139","Sandeep Plaza","Thompson Ave, Ocean Beach, Vice Beach","1651 Washington Ave, Miami Beach, FL 33139"],["L1149","Marina","Bayside, Vice City","Venetian Marina & Yacht Club, 1635 N Bayshore Dr, Miami, FL 33132"],["L1159","Pool","Starlet Motel, Kelly County","Surf Motel, 3204 Auburn Blvd, Sacramento, CA 95821"],["L1188","Gas Station","Mariana County","999 W Flagler St, Miami, FL 33130"],["L1203","Water Tower","Mariana County",""],["L1235","Lake Bonner","Waning Sands",""],["L1240","Whiz","Hamlet","Boost Mobile, 1485 NE 1st Ave, Florida City, FL 33034"],["L1257","Tequesta Station","Tequesta, Vice City",""],["L1274","Metromover station","Vice City International Airport","MIA Mover Station, Doral, FL 33126"],["L1275","Autograph","Vice City International Airport","Signature Aviation, 5700 NW 36th St, Miami, FL 33122"],["L1279","Metro station","Downtown, Vice City","Government Center Station, 111 NW 1st St, Miami, FL 33132"],["L1289","Runway","Vice City International Airport","RP27+HR5 Miami Springs, Florida"],["L1290","Runway","Vice City International Airport","QPV6+52P Miami, Florida"],["L1293","Vice Beach Police Department","Shorefront Ave, Ocean Beach, Vice Beach","Miami Beach Police Department, 1100 Washington Ave, Miami Beach, FL 33139"],["L1303","Parking Lot","Hamlet","403 N Krome Ave, Homestead, FL 33030"],["L1309","Golf Carts","Port Gellhorn","CJXV+M84 Sebring, Florida"],["L1310","Canal","Leonard County","St. Lucie Canal, Florida"],["L1311","Canal","Vice Beach","Collins Canal, Miami Beach, FL"],["L1312","Bridge","Vice Beach","Haulover Inlet Bridge, Collins Ave, Miami, FL 33154"],["L1313","Bridge","Vice Beach","Indian Creek Bridge, Northwest 63rd Street, Indian Creek, FL 33154"],["L1315","Marbles","Key Lento","106501 Overseas Hwy, Key Largo, FL 33037"],["L1316","Bridge","Mariana County","Card Sound Bridge, Card Sound Rd, Key Largo, FL 33037"],["L1320","Liquor Store","Miramar Dr, Crosstown, Vice City",""],["L1322","Lake","Leaf Links, Vice Beach","VVH7+VXG Indian Creek, Florida"],["L1328","Boat Ramp","Ambrosia","Q36J+H2 Clewiston, Florida"],["L1336","Bridge","Ambrosia",""],["L1337","Intersection","Key Lento","5JCF+97X Key Largo, Florida"],["L1338","Baseball Field","Ambrosia",""],["L1339","Star Island Bridge","Vice-Dale County","QRFX+9F8 Miami Beach, Florida"],["L1340","Maple Syrup Hill","Lummox County",""],["L1341","Manifest Canyon","Kelly County","8930 Canyon Rd, Lumpkin, GA 31815"],["L1344","Prison Building","Hamlet","3R7C+F9X Raiford, Florida"],["L1345","Prison Building","Hamlet","3R7C+CF8 Raiford, Florida"],["L1346","Prison Building","Hamlet","3R7F+92P Raiford, Florida"],["L1347","Prison Building","Hamlet",""],["L1350","River","Kelly County","Caloosahatchee Canal, Florida"],["L1353","Banner Hotel & Spa","Vice City","Sheraton Miami Airport Hotel & Executive Meeting Center, 3900 NW 21st St, Miami, FL 33142"],["L1354","Parking Garage","Crosstown, Vice City","401-499 NW 3rd Ave, Miami, FL 33128"],["L1356","River","Leonida","Kissimmee River, Florida"],["L1357","Fuzzard Drain Canal","Vice-Dale County",""],["L1362","Lighthouse","Catalan Key","Cape Florida Light, 1200 Crandon Blvd, Key Biscayne, FL 33149"],["L1366","Parking Lot","Ocean Beach, Vice Beach","QVWF+J62 Miami Beach, Florida"],["L1369","Euroform Automotive","Little Cuba, Vice City","1779 W Flagler St, Miami, FL 33135"],["L1373","P","SW 4th St, Vice Beach","765 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1377","Piano","Vice-Dale County","VR9Q+WMJ Miami Shores, Florida"],["L1378","162°S","Stockyard, Vice City","2750 NW 3rd Ave, Miami, FL 33127"],["L1379","Bohemia","Stockyard, Vice City","2562 NW 2nd Ave, Miami, FL 33127"],["L1381","Chip's Body Shop","Key Lento",""],["L1382","Peewees","Southside, Vice City",""],["L1383","Gellhorn Roadhouse","Port Gellhorn",""],["L1385","Prison Building","Hamlet","3R7C+5C7 Raiford, Florida"],["L1391","Airfield","Ambrosia","Airglades Airport, 1090 Airglades Blvd, Clewiston, FL 33440"],["L1406","Bridge","Leonida",""],["L1407","Escher Bridge","Leonida",""],["L1408","Bridge","Mariana County",""],["L1409","Bridge","Watson Bay","Cedar Key Bridge, SW 154 Ave, Cedar Key, FL 32625"],["L1412","Bus Stop","Washington Beach, Vice Beach","Collins Av & 24 St, Miami Beach, FL 33139"],["L1413","Bus Stop","Ocean Beach, Vice Beach","Collins Av & 21 St, Miami Beach, FL 33139"],["L1414","Bus Stop","Vice Beach",""],["L1415","Bus Stop","Ocean Beach, Vice Beach",""],["L1416","Bus Stop","Catalan Blvd, Shoreline, Vice City","Biscayne Blvd & NE 6 St, Miami, FL 33130"],["L1417","Bus Stop","Rockridge, Vice City",""],["L1418","Bus Stop","Rockridge, Vice City",""],["L1419","Bus Stop","Stockyard, Vice City",""],["L1421","Brian's Marina Workshop","Key Lento","103900 Overseas Hwy, Key Largo, FL 33037"],["L1427","Boat Ramp","Abismo Key","33767 Jimmy Buffett Mem Hwy, Big Pine Key, FL 33043"],["L1429","Gellhorn Roadhouse Sign","Port Gellhorn",""],["L1432","Parking Lot","Port Gellhorn","4CH5+53F Parker, Florida"],["L1442","Tank","Allied Crystal, Ambrosia",""],["L1458","Bridge","Mariana County",""],["L1461","Vake Island","Mariana County",""],["L1469","Tennis Court","Ocean Beach, Vice Beach","Murano Grande, 400 Alton Rd, Miami Beach, FL 33139"],["L1470","Pool","Ocean Beach, Vice Beach","Apogee Condominium, 800 South Pointe Dr, Miami Beach, FL 33139"],["L1472","National Coast Guard","Vice-Dale County","US Coast Guard Base Miami Beach, 100 MacArthur Cswy, Miami Beach, FL 33139"],["L1480","Tunnel Entrance","Port Vice City","QRGG+4RH Miami, Florida"],["L1482","Electric Fang Tattoo","Stockyard, Vice City","450 NW 28th St, Miami, FL 33127"],["L1488","Stock 305","Stockyard, Vice City","295 NW 26th St, Miami, FL 33127"],["L1491","PTT YOUNGIN$ Illegal Goods Store","Southside, Vice City",""],["L1495","Paradise Garage","Watson Bay",""],["L1504","Clothes shop","Vice Decor District, Vice City","BVLGARI, 140 NE 39th St Ste 127, Miami, FL 33137"],["L1506","Bus Stop","Rialto Cswy, Bayside, Vice City","NE 15 St & Herald Plaza, Miami, FL 33132"],["L1507","Fake Tunnel Mural","Vice Decor District, Vice City","Vortex, RR65+Q4 Miami, Florida"],["L1522","Tank","Allied Crystal, Ambrosia","1500 Sonora Ave, Clewiston, FL 33440"],["L1523","Tank","Allied Crystal, Ambrosia","1500 Sonora Ave, Clewiston, FL 33440"],["L1526","Warehouse","Allied Crystal, Ambrosia",""],["L1531","Train Tunnel","Lummox County",""],["L1536","Arrow Gas Station","Route 1, Key Lento","Olimar Stone - Key Largo, 106580 Overseas Hwy, Key Largo, FL 33037"],["L1540","Big House","Crosstown, Vice City","1000 NE 1st Ave, Miami, FL 33132"],["L1541","Gas Station","Port Gellhorn",""],["L1542","Airfield","Kelly County",""],["L1543","Supermarket","Port Gellhorn",""],["L1544","Turn 16","Gellhorn International Raceway","Eau Rouge, Circuit de Spa-Francorchamps, 4970 Stavelot, Belgium"],["L1545","Turn 18","Gellhorn International Raceway","Caracciola-Karussell, 53518 Herschbroich, Germany"],["L1546","Turn 20","Gellhorn International Raceway","The Corkscrew, California 93908"],["L1547","Turn 32","Gellhorn International Raceway","J75M+9F Monza, Province of Monza and Brianza, Italy"],["L1548","Bridge","Capri","Hart Bridge, Commodore Point Expy, Jacksonville, FL 32207"],["L1550","Mount Leonida","Lummox County",""],["L1551","Tortoise Lake","Capri","Lake Mirror, 22VX+89, Lakeland, FL 33801"],["L1554","Airfield","Port Gellhorn",""],["L1555","Hobbs Milford","SW 4th St, Vice Beach","Wells Fargo, 750 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1559","Dudz Island","Mariana County",""],["L1560","Airfield","Lummox County","Blue Ridge Skyport, 526 Red Bush School Rd, Blue Ridge, GA 30513"],["L1561","Henry J Edwards Airport","Watson Bay","Cedar Key Airport, 1 SW Airport Rd, Cedar Key, FL 32625"],["L1562","Southpoint Airfield","Mariana County","Ocean Reef Club Airport, 60 Barracuda Ln, Key Largo, FL 33037"],["L1563","Dawson Dam","Lummox County","Tallulah Falls Dam, GA-15, Tallulah Falls, GA 30573"],["L1565","Airfield","Leonard County","CJP3+W83 Immokalee, Florida"],["L1566","Sundown Private Airfield","Sundown, Waning Sands",""],["L1567","Racetrack","Leonard County",""],["L1568","Airfield","Mariana County","Cedars Airfield (FA71), Cedar Key, FL 32625"],["L1570","Boone Speedway","Hamlet","Bubba Raceway Park, 9050 NW Gainesville Rd, Ocala, FL 34482"],["L1571","Church","Hamlet","17201 SW 103rd Ave, Miami, FL 33157"],["L1574","Supermarket","Hamlet","Azteca Supermarket, 212 W Mowry Dr, Homestead, FL 33030"],["L1587","Hospital","Southside, Vice City","16501 S Dixie Hwy, Miami, FL 33157"],["L1589","Gas Station","Southside, Vice City","Chevron, 18400 S Dixie Hwy, Miami, FL 33157"],["L1590","Strip Mall","El Joven Blvd, Southside, Vice City","10200 SW 183rd St, Miami, FL 33157"],["L1594","Baller Dealership","El Joven Blvd, Southside, Vice City","16750 S Dixie Hwy, Miami, FL 33157"],["L1596","Juicy Joes","Southside, Vice City","18640 SW 104th Ave, Cutler Bay, FL 33157"],["L1598","Gator Plaza","Southside, Vice City","Dolphin Mall, 11401 NW 12th St Ste 514, Miami, FL 33172"],["L1599","Marlin Motors","El Joven Blvd, Southside, Vice City","16165 S Dixie Hwy, Miami, FL 33157"],["L1601","WLC Community Centre","Southside, Vice City","17201 SW 103rd Ave, Miami, FL 33157"],["L1603","Railyard","Balsero, Vice City","CSX Hialeah Yard, 4835 E 11th Ave, Hialeah, FL 33013"],["L1604","Vice City Casino Racetrack","Vice-Dale County","Magic City Casino Track, QPGV+P6, Miami, FL 33125"],["L1605","Schlott Construction","Calderone Ave, Southside, Vice City","18635 SW 105th Ave, Miami, FL 33157"],["L1608","Motorcycle Customs Shop","Southside, Vice City","10490 Quail Roost Dr, Cutler Bay, FL 33157"],["L1609","Mattress Madness","Calderone Ave, Southside, Vice City","18640 SW 104th Ct, Cutler Bay, FL 33157"],["L1610","Vapid Dealership","Southside, Vice City","Merecedes-Benz of Cutler Bay, 10701 SW 211 St, Cutler Bay, FL 33189"],["L1612","Xero Gas Station","Capri","7916 U.S. Hwy 27 S, Sebring, FL 33876"],["L1614","Clothes shop","Capri","10404 U.S. Hwy 27 S, Sebring, FL 33876"],["L1615","Welcome Sign","Capri","Welcome To Naples Sign, 56FH+H46 Naples, FL 34105"],["L1619","Xero Gas Station","Capri","3030 U.S. Hwy 27 S, Sebring, FL 33870"],["L1622","Spender's","Southside, Vice City","20507 S Dixie Hwy, Cutler Bay, FL 33189"],["L1625","Bridge","Vice City","W Flagler St Drawbrige, Miami, FL 33131"],["L1646","Vice City Shopping Plaza","Crosstown, Vice City","1764 Biscayne Blvd, Miami, FL 33132"],["L1654","Parking Garage","Downtown, Vice City","Parking Garage, 444 SW 2nd Ave, Miami, FL 33130"],["L1655","Redford Gallery","Stockyard, Vice City","444 NW 28th St, Miami, FL 33127"],["L1656","Avis","Stockyard, Vice City","175 NE 36th St, Miami, FL 33137"],["L1660","Lârss & Elbö","Stockyard, Vice City","3600 NE 2nd Ave, Miami, FL 33137"],["L1668","84","Stockyard, Vice City","299 NW 25th St, Miami, FL 33127"],["L1669","Bean Machine","Crosstown, Vice City","1752 Biscayne Blvd, Miami, FL 33132"],["L1670","247 Supermarket","Crosstown, Vice City","1770 Biscayne Blvd, Miami, FL 33132"],["L1671","Al Dentes","Crosstown, Vice City",""],["L1672","Allure Resort Services","Crosstown, Vice City","1786 Biscayne Blvd, Miami, FL 33132"],["L1673","Orion K","Crosstown, Vice City","1788 Biscayne Blvd Space C, Miami, FL 33132"],["L1676","Gun shop","Lummox County","The General Store, 100 Main St, Tallulah Falls, GA 30573"],["L1696","Shoreline Market","Vice City","401 Biscayne Blvd, Miami, FL 33132"],["L1698","Downtown Metro Station","NE 5th St, Downtown, Vice City","Miami Worldcenter Station, Miami, FL 33130"],["L1709","The Hub Gallery","Stockyard, Vice City","450 NW 28th St, Miami, FL 33127"],["L1716","We Have Shoes","Port Gellhorn",""],["L1717","Tobacco","Port Gellhorn",""],["L1724","Deadzombie","Stockyard, Vice City",""],["L1725","Evoke","Stockyard, Vice City",""],["L1726","Footbridge","Capri",""],["L1728","Pier","Capri","Naples Pier, 25 12th Ave S, Naples, FL 34102"],["L1734","Water Tank","Capri",""],["L1735","Water Tower","Capri",""],["L1742","Park","El Joven Blvd, Southside, Vice City","Perrine Wayside Water Dog Park, 16425 S Dixie Hwy, Palmetto Bay, FL 33157"],["L1743","Church","SW 4th St, Salton, Vice City","511 NW 4th St, Miami, FL 33128"],["L1745","Chacey's","El Joven Blvd, Southside, Vice City",""],["L1746","Cell Tower Lot","Southside, Vice City",""],["L1750","Church","Southside, Vice City",""],["L1751","Lock","Peregrine Bay",""],["L1752","Lock","Vice-Dale County",""],["L1753","Lock","Vice City",""],["L1756","Bridge","Mariana County",""],["L1781","Vice Vinyl","Stockyard, Vice City",""],["L1782","Marina","Buckskin","Miccosukee Airboat Rides, Mile Marker 36, US-41, Miami, FL 33194"],["L1786","Fleeca","SW 4th St, Vice Beach","First Citizens Bank, 555 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1789","Eye & Dry","SW 4th St, Vice Beach","552 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1790","Diamond Dawgs","SW 4th St, Vice Beach","Sibbling Jewelers, 546 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1797","Glazin' Glory","SW 4th St, Vice Beach","341 FL-112, Miami Beach, FL 33140"],["L1817","Sandbars","Kelly County","Anclote Keys, Florida 34691"],["L1825","Corsair Key","Mariana County","North Key Largo, FL 33037"],["L1826","Train Tunnel","Kelly County",""],["L1829","Casino","Buckskin","Miccosukee Casino & Resort, 500 SW 177th Ave, Miami, FL 33194"],["L1831","Dam","Lummox County","Blue Ridge Dam, Blue Ridge, GA 30513"],["L1846","Turn 34","Gellhorn International Raceway","W6P6+G7, 72100 Le Mans, France"],["L1847","Turn 2","Gellhorn International Raceway","Spoon, RGXF+83M Suzuka, Mie, Japan"],["L1848","Ambrosia Hill","Kelly County",""],["L1849","Train Tunnel","Lummox County",""],["L1850","Bridge Ridge","Kelly County",""],["L1851","Lollipop Ridge","Kelly County",""],["L1852","Thrillbilly Hill","Kelly County",""],["L1859","Turn 27","Gellhorn International Raceway","4GH2+Q8H Dunfermline, United Kingdom"],["L1860","Train Bridge","Leonida",""],["L1861","Train Bridge","Vice-Dale County",""],["L1862","Public Restrooms","Ocean Beach, Vice Beach","Public Restrooms, 2111 Miami Beach Dr, Miami Beach, FL 33139"],["L1863","Drawbridge","Capri",""],["L1867","Catalyst Realty","SW 4th St, Vice Beach","756 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1868","Lulu","SW 4th St, Vice Beach","764 Arthur Godfrey Rd, Miami Beach, FL 33140"],["L1869","Ajax Gym","SW 4th St, Vice Beach","768 W 41st St, Miami Beach, FL 33140"],["L1870","Papasco's","Vickery Dr, Vice Beach","4017 Prairie Ave, Miami Beach, FL 33140"],["L1871","Bridge","Vice-Dale County",""],["L1872","Bus Stop","Rialto Cswy, Bayside, Vice City","NE 15 St & Herald Plaza, Miami, FL 33132"],["L1874","Public Restrooms","Gloriana Key","Public Restroom, 6747 Crandon Blvd, Key Biscayne, FL 33149"],["L1875","Bridge","Rialto Islands",""],["L1876","Bridge","Rialto Islands",""],["L1878","Train Station","Capri","Lakeland Train Station, 600 Lake Mirror Dr, Lakeland, FL 33801"],["L1886","Parking Lot","Gloriana Key","Crandon Parking Lot #3, Unnamed Road, Key Biscayne, FL 33149"],["L1892","Breakwater","Capri","35WX+45H, Naples, Florida"],["L1915","Train Station","Waning Sands",""],["L1916","Train Station","Millport",""],["L1917","Train Station","Redhill",""],["L1919","Turn 31","Gellhorn International Raceway","XC68+MX4 Tuzla, İstanbul, Türkiye"],["L1920","River","Lummox County",""],["L1922","Carousell Hill","Kelly County",""],["L1926","Kelly Hill","Kelly County",""],["L1927","Starlet Hill","Kelly County",""],["L1928","River","Kelly County",""],["L1930","Stage","Hamlet","Stage, Losner Park, 104 N Krome Ave, Homestead, FL 33030"],["L1932","Perkins Deli","Catalan Blvd, Crosstown, Vice City","1800 Biscayne Blvd, Miami, FL 33132"],["L1933","Josefina","Crosstown, Catalan Blvd, Vice City","1800 Biscayne Blvd, Miami, FL 33132"],["L1934","Bruiser? Skate Shop","Catalan Blvd, Crosstown, Vice City","1800 Biscayne Blvd, Miami, FL 33132"],["L1947","Railyard","Lummox County",""],["L1954","Police station","Tequesta, Vice City","1324 SW 1st Ave, Miami, FL 33130"],["L1984","Port","Millport","315 N 2nd St, Fernandina Beach, FL 32034"],["L2000","Mount Lummox","Moreau",""],["L2019","Whiz","Port Gellhorn","241 N Tyndall Pkwy, Panama City, FL 32404"],["L2026","Vice City Oceanarium","Catalan Key","4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2027","Vice City Oceanarium","Catalan Key","The Golden Dome, Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2028","Train Station","Belville",""],["L2029","Train Station","Vice-Dale County",""],["L2030","Vice City Casino","Vice-Dale County","Magic City Casino, 450 NW 37th Ave, Miami, FL 33125"],["L2031","Broadcast Tower","Leonard County",""],["L2032","Crys","Leonard County",""],["L2033","Riquezas Keys","Mariana County","Barracuda Keys, Florida"],["L2034","Parlor WO13","SW 4th St, Vice Beach",""],["L2035","The Anderson","Ocean Beach, Vice Beach","401 Jefferson Ave, Miami Beach, FL 33139"],["L2036","Palometa Seafood Restaurant","Ocean Beach, Vice Beach","730 1st St, Miami Beach, FL 33139"],["L2100","Bite","Hamlet","Subway, 1485 NE 1st Ave, Florida City, FL 33034"],["L2104","Train Station","Lummox County",""],["L2150","Fleeca","Ocean Beach, Vice Beach","830 5th St, Miami Beach, FL 33139"],["L2151","Frills & Fancy","Shorefront Ave, Ocean Beach, Vice Beach","1224 Washington Ave, Miami Beach, FL 33139"],["L2155","Lombank","Ocean Beach, Vice Beach","704 1st St, Miami Beach, FL 33139"],["L2161","Pharmacy","Ocean Beach, Vice Beach","1011 Alton Rd, Miami Beach, FL 33139"],["L2165","Bean Machine","Ocean Beach, Vice Beach","601 Washington Ave, Miami Beach, FL 33139"],["L2173","Electrical","Ocean Beach, Vice Beach","QVQ8+X2H Miami Beach, Florida"],["L2178","Hobbs Milford","Ocean Beach, Vice Beach","1679 Washington Ave, Miami Beach, FL 33139"],["L2181","Void","Ocean Beach, Vice Beach","546 Lincoln Rd, Miami Beach, FL 33139"],["L2183","Ocean Beach Pharmacy","Thompson Ave, Ocean Beach, Vice Beach","Lincoln Building, 350 Lincoln Rd, Miami Beach, FL 33139"],["L2187","Train Tunnel","Kelly County",""],["L2188","Juxta Gallery","Ocean Beach, Vice Beach","1626 Michigan Ave, Miami Beach, FL 33139"],["L2189","Lickety Split","Ocean Beach, Vice Beach","1626 Michigan Ave, Miami Beach, FL 33139"],["L2193","Pharaoh","Ocean Beach, Vice Beach",""],["L2195","Electrotoke","Ocean Beach, Vice Beach","1635 Washington Ave, Miami Beach, FL 33139"],["L2198","Train Bridge","Leonida",""],["L2210","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2211","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2212","Vice City Oceanarium","Catalan Key","PRJM+JPP Miami, Florida"],["L2213","Vice City Oceanarium","Catalan Key","3400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2215","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2216","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2217","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2219","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2220","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2224","Vice City Oceanarium","Catalan Key","Miami Seaquarium, 4400 Rickenbacker Cswy, Key Biscayne, FL 33149"],["L2229","Oceanside Style","Thompson Ave, Ocean Beach, Vice Beach",""],["L2230","Luna","Ocean Beach, Vice Beach",""],["L2233","City Picnic Market","Ocean Beach, Vice Beach",""],["L2244","Train Tunnel","Lummox County",""],["L2245","Gas Station","Kelly County","17696 SW 8th St, Miami, FL 33194"],["L2262","Lifeguard Tower","Washington Beach, Vice Beach",""],["L2263","Lifeguard Tower","Washington Beach, Vice Beach",""],["L2264","Bus Stop","Stockyard, Vice City",""],["L2265","Fufu","Vice Decor District, Vice City","Loewe, 110 NE 39th St, Miami, FL 33137"],["L2276","Car Park","SW 7th Ave, Salton, Vice City","Car Park, 600 NW 6th St, Miami, FL 33136"],["L2291","Parking Lot","Downtown, Vice City",""],["L2292","Excavator Parking Lot","Downtown, Vice City",""],["L2301","Café Coyote","Little Cuba, Vice City","950 FL-90, Miami, FL 33130"],["L2311","DJB Shipyard","Westbrook Dr, Salton, Vice City","Chamonix Marina, 3480 NW 21st St, Miami, FL 33142"],["L2313","City of Vice Fire Rescue Station","Salton, Vice City","1111 NW 7th St, Miami, FL 33136"],["L2324","Parking Lot","Downtown, Vice City","40 NW 1st St, Miami, FL 33128"],["L2326","Parking Lot","Downtown, Vice City",""],["L2337","Parking Lot","Downtown, Vice City",""],["L2351","Partytown USA","Salton, Vice City","742 NW 5th Ave #33136, Miami, FL 33136"],["L2352","Perfecto Boatyard & Marina","Little Cuba, Vice City","1270 NW 11th St, Miami, FL 33125"],["L2355","Parking Lot","Downtown, Vice City",""],["L2356","Parking Lot","Downtown, Vice City",""],["L2360","Mami's Grocery Market","El Joven Blvd, Southside, Vice City","10200 SW 183rd St, Miami, FL 33157"],["L2361","A1 Fashions","El Joven Blvd, Southside, Vice City","10200 SW 183rd St, Miami, FL 33157"],["L2375","Rideout Customs","Crosstown, Vice City",""],["L2376","The Flamingrill","Crosstown, Vice City","2156 NW 7th Ave, Miami, FL 33127"],["L2377","Carnicero","Crosstown, Vice City","723-735 NW 20th St, Miami, FL 33127"],["L2380","Hair salon","Capri",""],["L2381","Clothes shop","Capri",""],["L2382","Shoe shop","Capri","123 N Ridgewood Dr, Sebring, FL 33870"],["L2383","Clothes shop","Capri",""],["L2400","Vetiver Minimarket","La Perle, Vice City","Little Haiti Supermarket, 5600 NE 2nd Ave Unit B, Miami, FL 33137"],["L2403","Hair salon","Belville",""],["L2404","Electronics shop","Belville",""],["L2406","Gun shop","Watson Bay",""],["L2413","Gun shop","Port Gellhorn",""],["L2420","Construction Site","Ocean Beach, Vice Beach",""],["L2423","Banner Parking Garage","Salton, Vice City","3900 Northwest 21st Street Miami Parking, 4000 NW 21st St, Miami, FL 33142"],["L2424","Gas Station","Salton, Vice City",""],["L2425","Parking Lot","Vice City International Airport",""],["L2428","G. Hanson","Salton, Vice City","3275 NW 42nd Ave, Miami, FL 33142"],["L2431","Hangars","Vice City International Airport",""],["L2433","Service Gate","Vice City International Airport","South East Gate, Doral, FL 33126"],["L2436","Electric Substation","Vice City International Airport","11775 SW 99th Ave, Miami, FL 33176"],["L2440","Food","SW 3rd Ave, Southside, Vice City","Mamalou's Kitchen, 10000 SW 182nd St, Miami, FL 33157"],["L2444","Gator's Piano Bar","Vice City",""],["L2445","X Hotel Parking Lot","Vice City",""],["L2446","Covered Parking Lot","Vice City","4101 NW 31st St, Miami, FL 33142"],["L2451","Cash For Scrap Scrapyard","Southside, Vice City",""],["L2452","Gator Plaza Sign","Southside, Vice City",""],["L2453","Apollo Aggregates","Peregrine Bay",""],["L2454","Lake","Balsero, Vice City","Palmer Lake, Florida 33142"],["L2467","Train Bridge","Kelly County",""],["L2471","Break Inn","Salton, Vice City","Holiday Inn Miami International Airport, 1111 S Royal Poinciana Blvd, Miami Springs, FL 33166"],["L2473","Bridge","Vice City","5th Street Bridge, NW 5th St, Miami, FL 33128"],["L2475","Money Shift","Port Gellhorn","243 N Tyndall Pkwy, Callaway, FL 32404"],["L2478","Complete Tools","Port Gellhorn",""],["L2483","Train Bridge","Leonida",""],["L2485","Lake","Millport, Lummox County",""],["L2487","Lake","Mariana County","8PGF+9JP North Key Largo, FL 33037"],["L2488","Lake","Lummox County",""],["L2489","Kalaga Reservoir","Lummox County",""],["L2490","Lake Tallaloko","Lummox County","Lake Kissimmee, VQV2+GP, Indian, Kenansville, FL 34739"],["L2492","Metro Station","Tequesta, Vice City","Fifth Street Station, Miami, FL 33131"],["L2494","Lake","Lummox County",""],["L2495","Bus Loop","Bayside, Vice City",""],["L2497","Lake","Lummox County",""],["L2498","Train Bridge","Redhill",""],["L2501","Park","Downtown, Vice City",""],["L2503","Lake","Mariana County",""],["L2505","Vicycle","Rockridge, Vice City","726 W Flagler St, Miami, FL 33130"],["L2506","Go Postal","Rockridge, Vice City","236 SW 22nd Ave, Miami, FL 33135"],["L2507","Welcome to Hamlet\" Sign","Hamlet",""],["L2517","R","Vice Decor District, Vice City",""],["L2518","Infinity Tower","Vice Decor District, Vice City",""],["L2525","Marina","Peacock Bay, Vice City","Dinner Key Marina, SW 27th Ave, Miami, FL 33133"],["L2537","Alpha","Ocean Beach, Vice Beach","TD Bank, 500 South Pointe Dr, Miami Beach, FL 33139"],["L2541","Ride & Glide","Salton, Vice City","Park N Fly, 3901 NW 28th St, Miami, FL 33142"],["L2552","Electric Substation","Vice City International Airport",""],["L2553","Parking Lot","Salton, Vice City",""],["L2558","Parking Lot","Salton, Vice City",""],["L2559","Gas Station","Salton, Vice City",""],["L2565","Park","Vice City",""],["L2573","Parking Lot","Downtown, Vice City","Lot 19 Section 4, 384 NE 2nd St, Miami, FL 33132"],["L2574","Parking Lot","Downtown, Vice City","Lot 19-3, Miami, FL 33132"],["L2575","Parking Lot","Downtown, Vice City",""],["L2584","Go Postal Office","Ocean Beach, Vice Beach","1621 Alton Rd, Miami Beach, FL 33139"],["L2585","Ficroth Capital Garage","Tequesta, Vice City","151 SE 14th Terrace, Miami, FL 33131"],["L2591","Bus Station","Salton, Vice City",""],["L2598","Overkeel","Lummox County",""],["L2599","Adelphila? Jewelry","Ocean Beach, Vice Beach","500 South Pointe Dr, Miami Beach, FL 33139"],["L2600","Key Lento Sign","Key Lento","Key Largo Sign, 106309 Overseas Hwy, Key Largo, FL 33037"],["L2603","Cell Tower","Capri",""],["L2604","Cell Tower","Calderone Ave, Southside, Vice City",""],["L2606","Welcome to Hamlet\" Sign","Hamlet",""],["L2607","Hamlet Platinum(?) Plaza","Hamlet","Golden Plaza, 1485 NE 1st Ave, Florida City, FL 33034"],["L2608","Park","Ocean Beach, Vice Beach",""],["L2609","Binco","Hamlet","Edible Arrangements, 1485 NE 1st Ave, Florida City, FL 33034"],["L2611","Mio","Hamlet","Domino's, 1485 NE 1st Ave, Florida City, FL 33034"],["L2612","Fleeca","Hamlet","Advance America, 1485 NE 1st Ave, Florida City, FL 33034"],["L2613","Cash...","Hamlet","Pawn Empeno, 1485 NE 1st Ave, Florida City, FL 33034"],["L2615","Paperclips","Hamlet","Florida City Insurance Inc., 1485 NE 1st Ave, Florida City, FL 33034"],["L2616","Construction Site","Peregrine Bay",""],["L2620","Bocamar Bay","Port Gellhorn","Firth of Forth, United Kingdom"],["L2624","Third Eye","Ocean Beach, Vice Beach","1623 Alton Rd, Miami Beach, FL 33139"],["L2628","Y Vice City","Washington Beach, Vice Beach","QVXF+47H Miami Beach, Florida"],["L2640","Paño Rojo","Ocean Beach, Vice Beach","448 Española Wy, Miami Beach, FL 33139"],["L2643","Train Bridge","Ambrosia",""],["L2644","Train Bridge","Leonard County",""],["L2645","Bridge","Port Gellhorn",""],["L2646","Tunnel","Lummox County",""],["L2647","River","Lummox County",""],["L2649","Train Tunnel","Lummox County",""],["L2650","Train Tunnel","Lummox County",""],["L2651","Train Tunnel","Lummox County",""],["L2652","Train Tunnel","Lummox County",""],["L2653","Saint Attaway Islands","Lummox County",""],["L2654","Train Bridge","Lummox County",""],["L2655","Bridge","Leonida",""],["L2656","River","Lummox County",""],["L2657","Train Bridge","Port Gellhorn",""],["L2658","Train Bridge","Port Gellhorn",""],["L2659","Train Bridge","Port Gellhorn",""],["L2660","River","Lummox County",""],["L2661","Bridge","Kelly County",""],["L2662","Bridge","Kelly County",""],["L2663","Bridge","Kelly County",""],["L2664","Turn 6B","Gellhorn International Raceway","9GQW+8R7 Zandvoort, Netherlands"],["L2668","Turn 5","Gellhorn International Raceway","8WWG+69Q Quiddelbach"],["L2670","Turn 6","Gellhorn International Raceway","8WWG+P84 Quiddelbach"],["L2671","Turn 10","Gellhorn International Raceway",""],["L2672","Turn 11","Gellhorn International Raceway","9W8J+56V Adenau"],["L2673","Turn 12","Gellhorn International Raceway","9W8J+CJP Adenau"],["L2674","Turn 13","Gellhorn International Raceway","9W8J+QF3 Adenau"],["L2675","Turn 14","Gellhorn International Raceway",""],["L2676","Turn 15","Gellhorn International Raceway",""],["L2677","Turn","Gellhorn International Raceway","8WVH+3XG Quiddelbach"],["L2678","Turn 7","Gellhorn International Raceway",""],["L2679","Turn 3","Gellhorn International Raceway",""],["L2680","Turn 4","Gellhorn International Raceway",""],["L2681","Turn 41","Gellhorn International Raceway","CJXR+9RM Sebring, Florida"],["L2682","Turn 42","Gellhorn International Raceway","FJ2V+249 Sebring, Florida"],["L2683","Turn 1","Gellhorn International Raceway",""],["L2684","Turn 22","Gellhorn International Raceway",""],["L2685","Turn 37","Gellhorn International Raceway",""],["L2686","Turn 38","Gellhorn International Raceway",""],["L2687","Turn 39","Gellhorn International Raceway",""],["L2688","Turn 40","Gellhorn International Raceway",""],["L2689","Turn 4B","Gellhorn International Raceway","4FJQ+7W3 Dunfermline, United Kingdom"],["L2690","Turn 4C","Gellhorn International Raceway","4FJQ+C2P Dunfermline, United Kingdom"],["L2691","Turn 25","Gellhorn International Raceway","4FJX+672 Dunfermline, United Kingdom"],["L2692","Turn 26","Gellhorn International Raceway","4FHX+XJ3 Dunfermline, United Kingdom"],["L2693","Turn 28","Gellhorn International Raceway","4GH2+952 Dunfermline, United Kingdom"],["L2694","Turn 29","Gellhorn International Raceway","4FHX+5M2 Dunfermline, United Kingdom"],["L2695","Turn 30","Gellhorn International Raceway","4FHX+3H4 Dunfermline, United Kingdom"],["L2696","Turn 33","Gellhorn International Raceway","W6M5+GW, 72230 Le Mans, France"],["L2697","Turn 35","Gellhorn International Raceway","W6P6+J5H Le Mans, France"],["L2698","Turn 36","Gellhorn International Raceway","W6Q5+4JM Le Mans, France"],["L2699","Turn","Gellhorn International Raceway",""],["L2700","Turn","Gellhorn International Raceway",""],["L2701","Turn 5B","Gellhorn International Raceway",""],["L2702","Turn 8C","Gellhorn International Raceway",""],["L2703","Turn 9C","Gellhorn International Raceway",""],["L2704","Turn 10C","Gellhorn International Raceway",""],["L2705","Turn 11C","Gellhorn International Raceway",""],["L2706","Turn 23","Gellhorn International Raceway",""],["L2707","Turn 24","Gellhorn International Raceway",""],["L2708","Prison Building","Hamlet","3R6C+QHC Raiford, Florida"],["L2709","Prison Building","Hamlet","3R6C+WCW Raiford, Florida"],["L2710","Prison Building","Hamlet","3R7C+5RQ Raiford, Florida"],["L2711","Prison Building","Hamlet","3R7C+2X7 Raiford, Florida"],["L2712","Prison Building","Hamlet","3R6C+QR2 Raiford, Florida"],["L2713","Prison Building","Hamlet","3R6C+VX6 Raiford, Florida"],["L2714","Prison Building","Hamlet","3R6F+Q44 Raiford, Florida"],["L2715","Prison Building","Hamlet","3R6F+G5M Raiford, Florida"],["L2716","Prison Building","Hamlet",""],["L2717","Prison Building","Hamlet",""],["L2718","Prison Building","Hamlet",""],["L2719","Prison Building","Hamlet",""],["L2720","Prison Building","Hamlet",""],["L2721","Prison Building","Hamlet",""],["L2723","Prison Building","Hamlet",""],["L2724","Prison Building","Hamlet","3R7C+4PC Raiford, Florida"],["L2731","Vercetti Estate","Starfish Island","21 W Star Island Dr, Miami Beach, FL 33139"],["L2732","Bridge","Waning Sands",""],["L2733","Bridge","Waning Sands",""],["L2734","Turn 8","Gellhorn International Raceway",""],["L2735","Turn 9","Gellhorn International Raceway",""],["L2737","Train Bridge","Ambrosia",""],["L2738","Guard Booth","Allied Crystal, Ambrosia",""],["L2739","Lake","Vice-Dale County",""],["L2740","Lake","Leonard County",""],["L2742","Welcome to The Keys\" Sign","Route 1, Key Lento","Key Largo Sign, 106309 Overseas Hwy, Key Largo, FL 33037"],["L2743","Fruitshots","Huevo St, Ocean Beach, Vice Beach",""],["L2744","The Grain of Truth","Downtown, Vice City",""],["L2745","Diangelo","Downtown, Vice City","200 S Miami Ave, Miami, FL 33130"],["L2747","Little Gems Jewellery","Rockridge, Vice City","210 SW 22nd Ave, Miami, FL 33135"],["L2755","Berth","Kelly County","492P+5GQ, Bonita Bay, FL 32403"],["L2757","Zeke's Gadgets","Rockridge, Vice City","A Superior Insurance, 1761 NW 7th St, Miami, FL 33125"],["L2758","Video Forever","Rockridge, Vice City","Ernesto Ferro's Salon Spa, 1763 NW 7th St, Miami, FL 33125"],["L2759","Joyeria Empenos","Rockridge, Vice City","Joyeria Empenos, 1757 NW 7th St, Miami, FL 33125"],["L2760","Vice City Hospital","Rockridge, Vice City","Jackson Behavioral Health Hospital, 1695 NW 9th Ave, Miami, FL 33136"],["L2761","Bridge","Vice-Dale County",""],["L2762","Tennis Court","Catalan Key",""],["L2763","Tennis Court","Catalan Key",""],["L2764","Tennis Court","Catalan Key",""],["L2781","Bridge","Buckskin","76QXQ66G+V4"],["L2784","Interchange","Kelly County","4FH2+CMG Greater Northdale, Florida"],["L2785","Fire Station","La Perle","City Of Miami Fire Station 6, 701 NW 36th St, Miami, FL 33127"],["L2805","Train Bridge","Kelly County",""],["L2814","Parking Lot","Downtown, Vice City",""],["L2816","Bridge","Lummox County","PJQ3+JRH Tallulah Falls, Georgia"],["L2824","El Rincón Notorio","Little Cuba, Vice City","1388 SW 8th St, Miami, FL 33135"],["L2852","Crude Islands","Kelly County","Snake Key, Florida 32625"],["L2867","Hair salon","Vice Decor District, Vice City",""],["L2875","Gas station","Port Gellhorn","5904 E Hwy 98, Panama City, FL 32404"],["L2881","Train Bridge","Kelly County",""],["L2882","Train Bridge","Kelly County",""],["L2883","Tunnel","Kelly County",""],["L2884","Marina","Goose Key","7001 Shrimp Rd, Key West, FL 33040"],["L2888","Tunnel","Port Gellhorn International Raceway",""],["L2890","Cove","Bobcat Key",""],["L2891","Marina","Mariana County",""],["L2894","Tamarro","Ocean Beach, Vice Beach",""],["L2895","Turn 17","Gellhorn International Raceway","Eau Rouge, Circuit de Spa-Francorchamps, 4970 Stavelot, Belgium"],["L2896","Turn 21","Gellhorn International Raceway","The Corkscrew, California 93908"],["L2897","Turn 19","Gellhorn International Raceway","9XFQ+33Q Herschbroich"],["L2898","Turn 33B","Gellhorn International Raceway",""],["L2899","Cave","Emerald Springs",""],["L2904","Copyshop","Downtown, Vice City","200 S Miami Ave, Miami, FL 33130"],["L2905","The Captain's Cabins","Key Lento",""],["L2911","Metro Station","Downtown, Vice City","Tenth Street Promenade Station, Miami, FL 33131"],["L2936","Parking Lot","Key Lento",""],["L2937","Footbridge","Lummox County",""],["L2939","Footbridge","Lummox County","Amicalola Falls, Georgia 30534"],["L2941","Waterfall","Lummox County","Amicalola Falls, Georgia 30534"],["L2942","Lighthouse","Lummox County","XR22+R4V West Point, Georgia"],["L2972","Nirvana Spa","Crosstown, Vice City",""],["L2973","Royals","Ocean Beach, Vice Beach","1000 Lincoln Rd, Miami Beach, FL 33139"],["L2975","La Perle River","Leonida",""],["L2976","River","Leonida",""],["L2977","Canal","Leonida",""],["L2995","Marina","Vice Beach","RRXM+XV9 Miami, Florida"],["L2996","Bridge","Mariana County",""],["L2997","Bridge","Mariana County",""],["L2998","Bridge","Mariana County",""],["L2999","Bridge","Leonida",""],["L3000","Port VC Tunnel","Vice-Dale County","Port Miami Tunnel Miami, FL 33132"],["L3001","Bridge","Leonida",""],["L3002","Peewees","Rockridge, Vice City",""],["L3018","Park","Downtown, Vice City",""],["L3019","Park","Downtown, Vice City",""],["L3020","Grandstands","Gellhorn International Raceway",""],["L3021","Grandstands","Gellhorn International Raceway",""],["L3023","Covered Grandstands","Gellhorn International Raceway",""],["L3042","Bridge","Leonard County",""],["L3044","Shirley's House","Key Lento",""],["L3046","Parking Lot","Southside, Vice City",""],["L3078","Farmacia","Little Cuba, Vice City","1266 W Flagler St, Miami, FL 33135"],["L3079","Little Cuba Souvenir Shop","Little Cuba, Vice City","1442 SW 8th St, Miami, FL 33135"],["L3081","Riverbank","Little Cuba, Vice City","400 NW N River Dr, Miami, FL 33128"],["L3093","Xero Gas Station","Waning Sands",""],["L3094","Billie Bob's","Waning Sands",""],["L3098","Flash FM","Vice-Dale County","3925 N Federal Hwy, Miami, FL 33137"],["L3099","Gas Station","Vice Decor District, Vice City","5402 Biscayne Blvd, Miami, FL 33137"],["L3102","Construction Site","Downtown, Vice City",""],["L3103","Lake","Belville","CH8M+MRC, Immokalee, FL 34142"],["L3104","Leonard County Sheriff's Office","Belville","112 S 1st St, Immokalee, FL 34142"],["L3106","Bus Stop","Little Cuba",""],["L3107","Bus Stop","Westbrook Dr, Salton, Vice City",""],["L3108","Bus Stop","Vice Decor District, Vice City",""],["L3109","Bus Stop","Vice Decor District, Vice City",""],["L3110","Bus Stop","Catalan Blvd, Crosstown",""],["L3111","Bus Stop","Admiral Cswy, Ferry Island",""],["L3112","Bus Stop","Ocean Beach, Vice Beach",""],["L3113","Bus Stop","Cicada Ave, Southside, Vice City",""],["L3114","Bus Stop","Cicada Ave, Southside, Vice City",""],["L3116","Bus Stop","Calderone Ave, Southside, Vice City",""],["L3117","Bus Stop","Calderone Ave, Southside, Vice City",""],["L3118","Waning Sands Police Department","Waning Sands",""],["L3119","Bus Stop","Mirimar Dr, Crosstown, Vice City",""],["L3120","Bus Stop","Mirimar Dr, Crosstown, Vice City",""],["L3121","Bus Stop","Crosstown, Vice City",""],["L3122","Bus Stop","Crosstown, Vice City",""],["L3123","Bus Stop","Crosstown, Vice City",""],["L3124","Bus Stop","Mirimar Dr, Crosstown, Vice City",""],["L3125","Bus Stop","Catalan Blvd, Crosstown, Vice City",""],["L3128","Interchange","Vice-Dale County","XV83+545 Aventura, Florida"],["L3129","Park","Little Cuba, Vice City","Domino Park, 1444 SW 8th St, Miami, FL 33135"],["L3133","Bus Stop","Calderone Ave, Southside, Vice City",""],["L3135","Bridge","Vice-Dale County",""],["L3145","Metro Station","Peacock Bay, Vice City",""],["L3146","VCIA Train Station","Salton, Vice City",""],["L3147","VCIA Metro Station","Salton, Vice City",""],["L3148","Metro Mover Station","Salton, Vice City",""],["L3149","Train Station","Draper Island",""],["L3166","Gas Station","Southside, Vice City",""],["L3189","Tennis Court","Y Vice Beach, Washington Beach, Vice Beach",""],["L3196","Bus Stop","Catalan Blvd, Shoreline, Vice Beach",""],["L3205","Metro Station","Crosstown, Vice City","School Board Station, Miami, FL 33132"],["L3208","Construction Site","Tequesta, Vice City","QR95+QHH Miami, Florida"],["L3213","Parking Lot","Tequesta, Vice City",""],["L3214","Construction Site","Port Gellhorn",""],["L3215","Roasters Coffee Cafe","Downtown, Vice City",""],["L3217","Fenestra Plaza","Tequesta, Vice City","QR85+WWQ Miami, Florida"],["L3219","Gate Building","Prison, Hamlet","3R6F+M9J Raiford, Florida"],["L3228","Mammacita's","Downtown, Vice City","200 S Biscayne Blvd, Miami, FL 33131"],["L3239","Billie Bob's","Vice-Dale County",""],["L3240","August Hill Farm","Leonard County",""],["L3245","Docks","Balsero, Vice City","QPXV+QH, Miami, Florida, USA, FL 33142"],["L3246","Bus Stop","Tequesta",""],["L3252","Hamlet Police Department","Route 61, Hamlet","419 E Beaver St, Jacksonville, FL 32202"],["L3264","Peninsula","Yorktown","Lake Wood Park, 670 Lakewood Rd, Pensacola, FL 32507"],["L3269","Brian's Marina Boat Racks","Key Lento","4JV2+8P6 Key Largo, Florida"],["L3281","Conch King","La Perle, Vice City","Chef Créole, 200 NW 54th St, Miami, FL 33127"],["L3287","Gas Station","Waning Sands",""],["L3288","Arrow Gas Station","Belville",""],["L3290","Tattoo parlour","Key Lento",""],["L3291","Fast food","Key Lento",""],["L3294","Food","Southside, Vice City",""],["L3295","Gas station","Southside, Vice City",""],["L3298","Bus Stop","SW 4th St, Tequesta",""],["L3302","Shoe shop","Vice Decor District, Vice City",""],["L3303","Clothes shop","Vice Decor District, Vice City",""],["L3305","Mount Redhill","Lummox County",""],["L3312","Bus Stop","Thompson Ave, Ocean Beach, Vice City",""],["L3331","Bridge","Lummox County",""],["L3332","Train Bridge","Leonard County",""],["L3338","Street vendor","Ocean Beach, Vice Beach",""],["L3339","Street vendor","Ocean Beach, Vice Beach",""],["L3340","Street vendor","Ocean Beach, Vice Beach",""],["L3341","Street vendor","Ocean Beach, Vice Beach",""],["L3343","Street vendor","Washington Beach, Vice Beach",""],["L3344","Lifeguard Tower","Ocean Beach, Vice Beach",""],["L3345","Lifeguard Tower","Ocean Beach, Vice Beach",""],["L3352","Beach Volleyball","Ocean Beach, Vice Beach",""],["L3355","Turn 7B","Gellhorn International Raceway",""],["L3356","Turn 8B","Gellhorn International Raceway",""],["L3357","Turn 6C","Gellhorn International Raceway",""],["L3358","Turn 7C","Gellhorn International Raceway",""],["L3389","Bridge","Grassrivers",""],["L3390","Bridge","Peregrine Bay",""],["L3396","The Old Mill Barber Shop","Millport","18761 GA-85, Gay, GA 30218"],["L3397","Trotman's Super Market","Millport","18751 GA-85, Gay, GA 30218"],["L3398","Jacob's Tavern Bar","Millport","23427 GA-85, Gay, GA 30218"],["L3399","Reynold's Pharmacy","Millport","18735 GA-85, Gay, GA 30218"],["L3400","Gator Plaza Sign","Southside, Vice City",""],["L3401","Bridge","Leonida",""],["L3402","Tennis Courts","Port Vice City","QRHF+5FH Miami, Florida"],["L3408","Ricardo's Tires","La Perle, Vice City","Al's Auto Services Center, 17501 NW 27th Ave, Miami Gardens, FL 33056"],["L3411","RES TRADE PAINT","La Perle, Vice City",""],["L3416","The Atoll Bar & Grill","Ocean Beach, Vice Beach",""],["L3434","Wild Hog Point","Kelly County",""],["L3435","Partridge Bay","Lummox County",""],["L3436","Okchiloha Bay","Lummox County",""],["L3437","Millport Basin","Lummox County",""],["L3438","San Malo Bay","Lummox County",""],["L3439","Permit Keys","Mariana County",""],["L3440","Tola Bay","Mariana County",""],["L3441","Big Pine","Mariana County",""],["L3442","Nehrling River","Mariana County",""],["L3443","Bobcat Bight","Mariana County",""],["L3444","Capri Sound","Leonida",""],["L3445","Borrachero Sound","Kelly County",""],["L3446","Wetman Bay","Mariana County",""],["L3447","Gullet Marsh","Mariana County",""],["L3448","Pelican River","Mariana County",""],["L3450","Gambit Bay","Mariana County",""],["L3451","Shoeless Keys","Mariana County",""],["L3492","Mod shop","Key Lento",""],["L3658","Gellhorn Drive-In Theatre","Port Gellhorn",""],["L3744","Effete","Decor District, Vice City",""],["L3745","Food","Decor District, Vice City",""],["L3746","Food","Decor District, Vice City",""],["L3747","Clothes shop","Decor District, Vice City",""],["L3748","Cottonmouth Lake","Mariana County",""],["L3749","Sharktooth Island","Leonard County",""],["L3750","Peregrine Bay","Leonida",""],["L3751","Leith River","Leonard County",""],["L3752","Moreau River","Lummox County",""],["L3754","The Monument of Leonidan Supremacy","Leonida",""]];

;
// The private PNG ancillary chunk is safe for standard photo viewers to ignore.
// Its only payload is the bounded itinerary. Keep notes and account identifiers out of the postcard.
const ticketChunk = 'llRt';
function pngCRC(bytes) {
  let value = 0xffffffff;
  for (const b of bytes) {
    value ^= b;
    for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  }
  return (value ^ 0xffffffff) >>> 0;
}
function ticketBytes(trip) {
  const data = new TextEncoder().encode(
    JSON.stringify({ version: 1, name: trip.name, stops: trip.stops, visited: trip.visited }),
  );
  const out = new Uint8Array(12 + data.length),
    view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  out.set(new TextEncoder().encode(ticketChunk), 4);
  out.set(data, 8);
  view.setUint32(8 + data.length, pngCRC(out.subarray(4, 8 + data.length)));
  return out;
}
async function readPostcard(file) {
  if (file.size > 8 * 1024 * 1024 || file.size < 45)
    throw Error('Choose an original Leonida Life PNG postcard under 8 MB.');
  const bytes = new Uint8Array(await file.arrayBuffer()),
    view = new DataView(bytes.buffer);
  if (view.getUint32(0) !== 0x89504e47 || view.getUint32(4) !== 0x0d0a1a0a)
    throw Error('Choose a Leonida Life PNG postcard.');
  for (let at = 8; at + 12 <= bytes.length; ) {
    const length = view.getUint32(at),
      end = at + 8 + length;
    if (end + 4 > bytes.length) break;
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    if (type === ticketChunk) {
      if (length > 16384 || view.getUint32(end) !== pngCRC(bytes.subarray(at + 4, end))) break;
      let payload;
      try {
        payload = JSON.parse(new TextDecoder().decode(bytes.subarray(at + 8, end)));
      } catch {
        break;
      }
      if (payload?.version === 1 && validTrip(payload)) return payload;
      break;
    }
    if (type === 'IEND') break;
    at = end + 4;
  }
  throw Error('Route data is missing or damaged. Import the original PNG from Files.');
}
async function exportPostcard(original) {
  const trip = { name: original.name, stops: [...original.stops], visited: [...original.visited] };
  if (!trip.stops.length) return;
  await document.fonts.ready;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 708;
  const c = canvas.getContext('2d');
  function text(value, x, y, font, colour, max) {
    c.font = font;
    c.fillStyle = colour;
    c.fillText(value, x, y, max || 1000);
  }
  const bg = c.createLinearGradient(0, 0, 1080, 708);
  bg.addColorStop(0, '#292E32');
  bg.addColorStop(0.68, '#1B1E20');
  bg.addColorStop(1, '#111315');
  c.fillStyle = bg;
  c.fillRect(0, 0, 1080, 708);
  c.strokeStyle = '#444B50';
  c.lineWidth = 1;
  for (let x = 0; x < 1080; x += 48) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, 708);
    c.stroke();
  }
  for (let y = 0; y < 708; y += 48) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(1080, y);
    c.stroke();
  }
  text('LEONIDA LIFE   /   ROUTE POSTCARD', 54, 66, 'bold 24px monospace', '#FF9E69');
  text(trip.name, 50, 165, '84px Yellowtail, cursive', '#fff1da', 975);
  const first = placeOf(trip.stops[0]),
    last = placeOf(trip.stops.at(-1));
  text(first.title + '  →  ' + last.title, 54, 215, '32px sans-serif', '#c2e6db', 960);
  const coords = trip.stops.map((id) => placeOf(id).point),
    xs = coords.map((p) => p[0]),
    ys = coords.map((p) => p[1]);
  const minX = Math.min(...xs),
    minY = Math.min(...ys),
    dx = Math.max(...xs) - minX,
    dy = Math.max(...ys) - minY;
  const scale = Math.min(370 / (dx || 1), 230 / (dy || 1));
  const dots = coords.map(([x, y]) => [294 + (x - minX - dx / 2) * scale, 402 + (y - minY - dy / 2) * scale]);
  c.beginPath();
  dots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = '#FF9E69';
  c.lineWidth = 5;
  c.setLineDash([10, 8]);
  c.stroke();
  c.setLineDash([]);
  const labels = placeTripLabels(dots, 535, 570, 18);
  c.lineWidth = 2;
  labels.forEach(([x, y], i) => {
    c.beginPath();
    c.moveTo(...dots[i]);
    c.lineTo(x, y);
    c.stroke();
  });
  labels.forEach(([x, y], i) => {
    c.fillStyle = trip.visited.includes(trip.stops[i]) ? '#8bd5c5' : '#FF712C';
    c.beginPath();
    c.arc(x, y, 16, 0, 2 * Math.PI);
    c.fill();
    c.textAlign = 'center';
    text(String(i + 1), x, y + 6, 'bold 17px monospace', '#211d28');
    c.textAlign = 'left';
  });
  text('STOP ORDER', 565, 277, 'bold 23px monospace', '#ffcbab');
  for (const [i, id] of trip.stops.slice(0, 5).entries()) {
    text(
      String(i + 1).padStart(2, '0') + '   ' + placeOf(id).title,
      565,
      323 + i * 44,
      '26px sans-serif',
      '#fff1da',
      455,
    );
  }
  if (trip.stops.length > 5)
    text('+' + (trip.stops.length - 5) + ' more in the route file', 565, 547, '22px sans-serif', '#a9dbd4');
  c.fillStyle = '#F6F0E3';
  c.fillRect(0, 591, 1080, 117);
  text(
    trip.visited.length + ' / ' + trip.stops.length + ' visited',
    52,
    643,
    'bold 32px sans-serif',
    '#322333',
  );
  text('IMPORT THE ORIGINAL PNG IN ROUTE BOOK', 54, 679, '19px monospace', '#554458');
  c.textAlign = 'right';
  text('ELPABLO Studios', 1028, 653, 'bold 22px monospace', '#111315', 390);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw Error('This browser could not create the postcard.');
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const bundled = new Blob([bytes.subarray(0, -12), ticketBytes(trip), bytes.subarray(-12)], {
    type: 'image/png',
  });
  saveDocument(bundled,(slug(trip.name)||'Leonida Life')+'-route.png');
  notifyUser('Route postcard exported.');
}
