// Mission details refer to the same publisher page as the original index entry.
const missionsBySource = new Map(missions.map(m => [m.source.replace(/\/$/, ''), m]));
const startsByPlace = new Map();
const publicDiscoveryKinds = new Set(['shop','food','hotel','transport','leisure','civic','nature']);
for (const mission of missions) {
  const evidence = missionEvidence[mission.source];
  if (!evidence) continue;
  const parts = (evidence.start || '').split(/\s*>\s*/).reverse();
  const area = parts.map(part => places.find(p => normalise(p.title) === normalise(part))).find(Boolean);
  mission.startArea = area?.id || '';
  mission.summary = [evidence.kind, evidence.start, evidence.character].filter(Boolean).join(' · ');
  mission.searchMetadata = [evidence.giver, evidence.kind, ...parts].filter(Boolean);
  if (area) {
    if (!startsByPlace.has(area.id)) startsByPlace.set(area.id, []);
    startsByPlace.get(area.id).push(mission);
  }
}

function missionForGuide(item) {
  if (item.type === 'mission') return item;
  return item.missionId ? findItem('mission', item.missionId) : missions.find(m => m.guide === item.id);
}

function registerMissionGuides(chapter, entries) {
  for (const entry of entries) {
    const mission = findItem('mission',entry.id);
    if (!mission || mission.chapter !== chapter || mission.guide) continue;
    const facts = missionEvidence[mission.source];
    const area = findItem('place',mission.startArea);
    const stops = (entry.stops || []).map(([id,label]) => ({id,label}));
    const category = facts.kind === 'Story mission' ? 'Story missions' : 'Side missions';
    const guide = addGuide('walk-' + mission.id,mission.title,category,chapter,entry.landmark,entry.steps,{
      checked:'2026-12-01', missionId:mission.id, region:area?.region || mission.region || '',
      source:mission.source, sourceLabel:'Walkthrough and gameplay captures · PowerPyx',
      encounter:{landmark:facts.start, placeId:area?.id || '', precision:'', discoveryStops:stops, media:[]},
    });
    mission.guide=guide.id;
    companionGuides.push(guide);
    library.push(guide);
  }
}

function missionReferencePanel(item) {
  const mission = missionForGuide(item);
  const facts = mission && missionEvidence[mission.source];
  if (!facts) return '';
  const area = findItem('place', mission.startArea);
  const prior = (facts.priorSources || []).map(url => missionsBySource.get(url)).filter(m => m && allowed(m, state));
  const fields = [['Start', facts.start], ['Contact', facts.giver], ['Playable', facts.character]];
  const frameCount = facts.frames.reduce((count, group) => count + group.photos.length, 0);
  return '<section class="mission-field"><h3>Mission briefing</h3><dl>' +
    fields.filter(([, value]) => value).map(([label, value]) => '<div><dt>' + label + '</dt><dd>' + esc(value) + '</dd></div>').join('') +
    '</dl>' + (area ? '<a href="' + pathFor('atlas', area, area.region) + '">View ' + esc(area.title) + ' on the print map</a><small>Area label on Rockstar’s poster.</small>' : '') +
    (prior.length ? '<p>Missions mentioned in the unlock notes</p><ul>' + prior.map(m => '<li><a href="' + pathFor('guides',m) + '">' + esc(m.title) + '</a></li>').join('') + '</ul>' : '') +
    pinDirections(mission, item) +
    (frameCount ? '<details class="mission-frames" data-mission="' + esc(mission.id) + '"><summary>' + (item.encounter?.media?.length ? 'Full mission photo sequence' : 'View gameplay photographs') + ' <span>' + frameCount + '</span></summary><div class="frame-reader"></div></details>' : '') + '</section>';
}

const venuePins = {
  "Jason's House": 'safehouse-001',
  'Starlet Motel': 'safehouse-003',
  'Thrillbilly Mud Club': 'landmark-022',
  'VCIA': 'landmark-011',
  'Y Hotel': 'safehouse-004',
  'Gellhorn Outfitters (Ammu-Nation Gun Shop)': 'ammu-nation-023',
};
const guidePinStops = {
  'gone-fishing': [['landmark-002', 'Landing at Brian’s Marina']],
  'shirleys-errand': [['random-event-075', 'Meet Shirley'], ['liquor-store-002', 'Three Sheets Liquor']],
  'necklace': [['smash-n-grab-001', 'The Siren’s Chest storefront']],
  'get-the-chop': [['haircut-004', 'Barnacle Beauties']],
  'groceries': [['safehouse-001', 'Deliver the groceries to Jason’s house']],
  'flowers': [['safehouse-001', 'Jason’s house (delivery address)']],
  'reveal-gellhorn': [['safehouse-003', 'Starlet Motel']],
};
let discoveryDistrictNames;
function pinDirections(mission, item) {
  const parts = (missionEvidence[mission.source].start || '').split('>').map(part => part.trim()).reverse();
  const stopName = parts[0].replaceAll('’',"'");
  const stops = [...(guidePinStops[item.type === 'guide' ? item.id : mission.guide] || [])];
  if (venuePins[stopName] && !stops.some(([id]) => id === venuePins[stopName]))
    stops.unshift([venuePins[stopName], stopName]);
  if (!stops.length) {
    discoveryDistrictNames ||= new Set(discoveryRecords().rows.flatMap(row=>[normalise(row.area),normalise(row.district)]));
    const district = parts.map(part=>part.replace(/\s*\([^)]*\)$/, '')).find(part =>
      part && discoveryDistrictNames.has(normalise(part)));
    return district ? '<p><a href="#discover/search/' + encodeURIComponent(district) + '">Explore locations in ' + esc(district) + '</a><small>Area search from the published starting location.</small></p>' : '';
  }
  return '<h4>On the discovery map</h4><ul>' + stops.map(([id,label]) =>
    '<li><a href="#discover/' + encodeURIComponent(id) + '">' + esc(label) + '</a></li>').join('') + '</ul>';
}

function openMissionFrames(details) {
  const guide = details.dataset.guide && findItem('guide', details.dataset.guide);
  const item = guide || findItem('mission', details.dataset.mission);
  if (!allowed(item, state)) return;
  const reader = details.querySelector('.frame-reader');
  if (reader.hasChildNodes()) return;
  let sequence = 0;
  const frames = guide ? guide.encounter.media.filter(m => m.kind === 'image') : missionEvidence[item.source].frames.flatMap(group => {
    const label = group.start ? 'Starting location' : 'Walkthrough sequence ' + (++sequence);
    return group.photos.map((file, i) => ({ url: 'https://www.powerpyx.com/wp-content/uploads/' + encodeURIComponent(file), label: label + ' · frame ' + (i + 1) }));
  });
  if (!frames.length) return;
  reader.innerHTML = '<figure><div class="frame-photo"></div><figcaption></figcaption></figure>' +
    '<label>Photograph <select></select></label><div class="frame-controls"><button type="button">Previous</button><button type="button">Next</button><button type="button" disabled>Enlarge photograph</button></div>' +
    '<p class="fine">' + sourceLink(item.source, guide ? guide.sourceLabel : 'Gameplay captures by PowerPyx') + ' · <a class="frame-original" target="_blank" rel="noopener noreferrer">Original photograph ↗</a></p>';
  const select = reader.querySelector('select');
  frames.forEach(({ label }, i) => select.add(new Option(label, String(i))));
  const [previous, next, enlarge] = reader.querySelectorAll('button');
  function paint(i) {
    select.selectedIndex = i;
    previous.disabled = i === 0;
    next.disabled = i === frames.length - 1;
    enlarge.disabled = true;
    const {url: src, label} = frames[i];
    const slot = reader.querySelector('.frame-photo');
    const image = new Image();
    image.alt = item.title + ' · ' + label;
    image.referrerPolicy = 'no-referrer';
    image.onload = () => {
      if (image.parentElement !== slot) return;
      enlarge.disabled = false;
      enlarge.onclick = () => openUtility('capture',image);
    };
    image.onerror = () => {
      if (image.parentElement === slot) slot.textContent = 'This photograph could not load. Open the original or choose another frame.';
    };
    reader.querySelector('figcaption').textContent = label + ' · ' + (i + 1) + ' of ' + frames.length;
    reader.querySelector('.frame-original').href = src;
    slot.replaceChildren(image);
    image.src = src;
  }
  previous.onclick = () => paint(select.selectedIndex - 1);
  next.onclick = () => paint(select.selectedIndex + 1);
  select.onchange = () => paint(select.selectedIndex);
  paint(0);
}
document.addEventListener('toggle', event => {
  if (event.target.matches?.('.mission-frames[open]')) openMissionFrames(event.target);
}, true);

function posterLocator(place) {
  const scale = 0.48;
  const style = 'background-size:' + (MAP.width * scale) + 'px ' + (MAP.height * scale) + 'px;' +
    'background-position:calc(50% + ' + ((MAP.width/2-place.point[0])*scale) + 'px) calc(50% + ' + ((MAP.height/2-place.point[1])*scale) + 'px)';
  return '<div class="sheet-locator" role="img" aria-label="' + esc(place.title + ' on the official print map') +
    '" style="' + style + '"><i aria-hidden="true"></i></div>';
}

function encounterDirections(item) {
  const e = item.encounter;
  if (!e) return '';
  const area = findItem('place', e.placeId);
  const photographs = e.media.filter(m => m.kind === 'image');
  const otherMedia = e.media.filter(m => m.kind !== 'image');
  return '<section class="mission-field"><h3>Find the start</h3><p>' + esc(e.landmark) + '</p>' +
    (e.precision ? '<small>' + esc(e.precision) + '</small>' : '') +
    (area ? '<a href="' + pathFor('atlas',area,area.region) + '">Open ' + esc(area.title) + ' on the print map</a>' : '') +
    (e.discoveryStops || []).map(pin => '<a href="#discover/' + encodeURIComponent(pin.id) + '">' + icon('waypoint') + esc(pin.label) + '</a>').join('') +
    (photographs.length ? '<details class="mission-frames" data-guide="' + esc(item.id) + '"><summary>Photos from this playthrough <span>' + photographs.length + '</span></summary><div class="frame-reader"></div></details>' : '') +
    otherMedia.map(m => '<p>' + sourceLink(m.url,m.label) + '</p>').join('') + '</section>';
}

function placeMissionIndex(place) {
  const starts = (startsByPlace.get(place.id) || []).filter(m => allowed(m, state));
  const encounters = companionGuides.filter(g => g.encounter?.placeId === place.id && allowed(g, state));
  if (!starts.length && !encounters.length) return '';
  const rows = [...encounters, ...starts.map(m => findItem('guide',m.guide) || m)];
  const unique = rows.filter((r,i) => allowed(r,state) && rows.indexOf(r) === i);
  return '<details class="mission-field place-missions"><summary>Walkthroughs in this area <span>' + unique.length + '</span></summary><ul>' +
    unique.map(m => '<li><a href="' + pathFor('guides',m) + '">' + esc(m.title) + '</a></li>').join('') + '</ul></details>';
}

function discoverySearchLink(query) {
  return '<a class="atlas-crosslink" data-action="discovery-search" href="#discover/search/' + encodeURIComponent(query) + '">Search the discovery map for “' + esc(query) + '”</a>';
}

function shoppingMapDirectory() {
  const types = [['Clothes shop','Clothes shops'],['Hair salon','Hair salons'],['Shoe shop','Shoe shops'],['Tattoo parlour','Tattoo parlours']];
  const rows = discoveryRecords().rows;
  return '<nav class="edition-panel shop-map-index" aria-label="Shop locations"><h2>Shop locations</h2><ul>' +
    types.map(([type,label]) => '<li><a href="#discover/search/' + encodeURIComponent(type) + '">' + label +
      ' <small>' + rows.filter(row => row.type === type).length + '</small></a></li>').join('') + '</ul></nav>';
}

function discoveryNotebook() {
  const saved = state.discoveryFound;
  if (!saved?.length) return '';
  const catalog = discoveryRecords();
  const groups = new Map();
  for (const id of saved) {
    const row = catalog.byId.get(id);
    if (!row) continue;
    const name = discoveryLayer(row);
    groups.set(name,(groups.get(name)||0)+1);
  }
  return '<details class="edition-panel found-notebook"><summary>My map discoveries · ' + saved.length + '</summary>' +
    [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([name,count])=>
      '<details data-found-layer="' + esc(name) + '"><summary>' + esc(name) + ' · ' + count + ' of ' +
      catalog.rows.filter(row=>discoveryLayer(row)===name).length + ' mapped</summary><ul></ul></details>').join('') + '</details>';
}

document.addEventListener('toggle', event => {
  const details = event.target;
  if (!details.matches?.('details[data-found-layer][open]')) return;
  const catalog = discoveryRecords();
  const visits = state.discoveryFound.map(id=>catalog.byId.get(id)).filter(row=>row && discoveryLayer(row)===details.dataset.foundLayer);
  details.querySelector('ul').innerHTML = visits.reverse().map(row=>'<li><a href="' + discoveryPinHref(row.id) + '">' +
    esc(row.name) + '</a> <small>' + esc(discoveryArea(row)) + '</small></li>').join('');
}, true);

function menuLink(view, label) {
  return '<a href="#' + view + '" data-action="nav" data-id="' + view + '">' + esc(label) + '</a>';
}

function studioDirectory() {
  const groups = [
    ['Maps & guides', [['atlas','Regional atlas'],['discover','Discovery map'],['guides','Walkthroughs'],['routes','Route book'],['field','Field encyclopedia']]],
    ['Your playthrough', [['session','My Session'],['profiles','Profiles and playthroughs'],['wardrobe','Character wardrobe'],['tonight','Tonight in Leonida'],['assistant','Ask Dispatch']]],
    ['Media & history', [['legacy','The GTA legacy'],['radio','Broadcasts'],['gallery','Gallery'],['hd','HD gallery']]],
  ];
  return '<nav class="studio-directory" aria-label="Studio directory">' + groups.map(([heading,links]) =>
    '<section><h3>' + heading + '</h3>' + links.map(([view,label]) => menuLink(view,label)).join('') + '</section>').join('') +
    '<section><h3>Studio</h3>' + menuLink('credits','Credits') + menuLink('style','Production style guide') +
    menuLink('welcome','Replay intro') + '<a href="life/privacy.html">Privacy</a></section></nav>' +
    '<div class="directory-settings">' + action('sound','Sound settings') + action('spoilers','Spoiler settings') + installAction() + '</div>';
}
