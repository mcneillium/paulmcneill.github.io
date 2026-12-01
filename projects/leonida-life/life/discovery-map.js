// In this view, one map unit is 32 game units. Source Y increases southward.
const discoverySource = 'https://github.com/fbritoferreira/gta6/tree/' + discoveryData.rev;
const discoveryCaptureBase = 'https://raw.githubusercontent.com/fbritoferreira/gta6/' +
  discoveryData.rev + '/public/screenshots/';
let discoveryIndex;
let discoveryView = null;

function discoveryRecords() {
  if (discoveryIndex) return discoveryIndex;
  const rows = discoveryData.rows.map(([id,name,type,kind,x,y,area,district,description,shot,confidence,sources]) => {
    const category = discoveryData.kinds[kind]?.[0] || kind;
    const query = normalise([name,type,category,area,district,description].join(' '));
    return {id,name,type,kind,x,y,area,district,description,shot,confidence,sources,category,query};
  });
  discoveryIndex = {rows, byId:new Map(rows.map(row => [row.id,row])),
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

function discoveryRoute() {
  if (location.hash.startsWith('#discover/trail/') && location.hash.length>6000) return {invalidTrail:true};
  const [,kind,value,ids,...extra] = location.hash.slice(1).split('/');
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
  return {id:kind || ''};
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
const discoveryPinHref = id => '#discover/' + encodeURIComponent(id);

function discoveryDefaults() {
  return {query:'',layer:'Easter eggs',hide:false,photosOnly:false,limit:28,
    x:discoveryWorld.x + discoveryWorld.w/2, y:discoveryWorld.y + discoveryWorld.h/2, zoom:1};
}

function rememberDiscovery() {
  const view = discoveryView;
  if (!view || !location.hash.startsWith('#discover')) return;
  const {query,layer,hide,photosOnly,limit,x,y,zoom} = view;
  history.replaceState({...history.state,discovery:{query,layer,hide,photosOnly,limit,x,y,zoom}},'');
}

function unmountDiscoveryMap() {
  if (!discoveryView) return;
  discoveryView.resize.disconnect();
  discoveryView.abort.abort();
  cancelAnimationFrame(discoveryView.frame);
  clearTimeout(discoveryView.rememberTimer);
  discoveryView = null;
}

function renderDiscoveryMap() {
  unmountDiscoveryMap();
  const source = discoveryRecords();
  const layers = [...new Set(source.rows.map(discoveryLayer))].sort((a,b) => a.localeCompare(b));
  const counts = new Map();
  for (const row of source.rows) counts.set(discoveryLayer(row),(counts.get(discoveryLayer(row)) || 0)+1);
  main.innerHTML = '<section class="discovery-page" aria-labelledby="discovery-heading">' +
    '<header class="discovery-head"><div><p class="discovery-brow">LEONIDA FIELD ATLAS</p><h1 id="discovery-heading">Discovery map</h1></div>' +
    '<a href="#atlas" data-action="nav" data-id="atlas">Return to print atlas <span aria-hidden="true">↗</span></a></header>' +
    '<div class="discovery-layout"><aside class="discovery-rail" aria-label="Discovery index">' +
    '<div class="discovery-tools"><label for="discovery-search">Search the map</label><input id="discovery-search" type="search" maxlength="120" placeholder="Place, clue or activity…" autocomplete="off">' +
    '<div class="discovery-filter"><label for="discovery-layer">Layer</label><select id="discovery-layer"><option value="">All locations</option>' +
    layers.map(layer=>'<option value="'+esc(layer)+'">'+esc(layer)+' ('+counts.get(layer)+')</option>').join('') +
    '</select></div><div class="discovery-switches"><label class="discovery-check"><input type="checkbox" id="discovery-photos"> With photo</label><label class="discovery-check"><input type="checkbox" id="discovery-hide"> Hide found locations</label></div>' +
    '<details class="coordinate-tool"><summary>Go to coordinates</summary><form id="discovery-coordinate-form"><label>Coordinate system<select name="system"><option value="map">Source map X / Y</option><option value="game">Game X / Y</option></select></label><div><label>X<input required type="number" step="any" name="x"></label><label>Y<input required type="number" step="any" name="y"></label></div><button type="submit">Show on map</button><small role="status"></small></form></details></div>' +
    '<div id="discovery-results"></div></aside><div class="discovery-map-column">' +
    '<div class="discovery-stage"><canvas id="discovery-canvas" tabindex="0" role="region" aria-label="Discovery map. Drag to pan, pinch to zoom or use the arrow and plus or minus keys. Every pin is also in the location index."></canvas>' +
    '<div class="discovery-map-buttons" aria-label="Map controls"><button type="button" data-discovery="in" aria-label="Zoom in">+</button><button type="button" data-discovery="out" aria-label="Zoom out">−</button><button type="button" data-discovery="fit" aria-label="Fit all matching locations">⛶</button></div>' +
    '<span class="discovery-north" aria-hidden="true">↑ N</span><span class="discovery-scale" aria-hidden="true"></span></div>' +
    '<div class="discovery-credit"><span>Community map · source positions</span><a href="'+discoverySource+'" target="_blank" rel="noopener noreferrer">Open GTA 6 Map</a></div>' +
    '<section id="discovery-trails" aria-label="Discovery itineraries"></section><div id="discovery-detail"></div></div></div></section>';
  const page=main.querySelector('.discovery-page'), canvas=page.querySelector('canvas');
  const view = discoveryView = {...discoveryDefaults(),source,layers,page,canvas,ctx:canvas.getContext('2d'),active:null,
    matches:[],hits:[],images:new Map(),pointers:new Map(),frame:0,rememberTimer:0,abort:new AbortController()};
  const on=(node,type,fn,options={})=>node.addEventListener(type,fn,{signal:view.abort.signal,...options});
  on(page,'click',discoveryClick);
  on(page,'submit',discoveryTrailSubmit);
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
    view.query=e.target.value; view.layer=''; discoveryFilterChanged();
  });
  on(page.querySelector('#discovery-layer'),'change',e=>{
    view.layer=e.target.value; discoveryFilterChanged();
  });
  on(page.querySelector('#discovery-hide'),'change',e=>{
    view.hide=e.target.checked; discoveryFilterChanged();
  });
  on(page.querySelector('#discovery-photos'),'change',e=>{
    view.photosOnly=e.target.checked; discoveryFilterChanged();
  });
  on(canvas,'pointerdown',discoveryDown); on(canvas,'pointermove',discoveryMove);
  on(canvas,'pointerup',discoveryUp); on(canvas,'pointercancel',e=>{view.pointers.delete(e.pointerId);});
  on(canvas,'lostpointercapture',e=>{view.pointers.delete(e.pointerId);});
  on(canvas,'wheel',e=>{e.preventDefault();discoveryZoom(Math.exp(-Math.sign(e.deltaY)*.21),discoveryPixel(e));},{passive:false});
  on(canvas,'keydown',discoveryKey);
  on(window,'online',()=>{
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
  const route = discoveryRoute();
  const stored = history.state?.discovery;
  const baseline = discoveryDefaults();
  const previous = stored || baseline;
  view.query = typeof previous.query === 'string' ? previous.query.slice(0,120) : '';
  view.layer = previous.layer === '' || view.layers.includes(previous.layer) ? previous.layer : baseline.layer;
  view.limit = Number.isInteger(previous.limit) ? clamp(previous.limit,28,view.source.rows.length) : 28;
  view.hide = previous.hide === true;
  view.photosOnly = previous.photosOnly === true;
  for (const key of ['x','y','zoom']) view[key]=Number.isFinite(previous[key]) ? previous[key] : baseline[key];
  discoveryClamp();
  view.active=view.source.byId.get(route.id) || null;
  view.previewTrail=route.trail || null;
  view.point=route.point || null;
  view.invalidTrail=Boolean(route.invalidTrail);
  if (!stored && 'query' in route) { view.query=route.query; view.layer=''; }
  if (view.point && !stored) {
    view.layer=''; view.query=''; view.hide=false; view.photosOnly=false;
    view.x=view.point.x; view.y=view.point.y; view.zoom=18;
  }
  if (view.active && !stored) {
    view.query=''; view.layer=discoveryLayer(view.active); view.hide=false;
    view.x=view.active.x; view.y=view.active.y; view.zoom=13;
  }
  view.stack=null;
  if (view.previewTrail) { view.layer='';view.query='';view.hide=false;view.photosOnly=false; }
  discoveryRefresh();
  if (view.previewTrail && !stored) discoveryFit(view.previewTrail.stops.map(id=>view.source.byId.get(id)));
  if (route.id && !view.active) view.page.querySelector('#discovery-detail').insertAdjacentHTML('afterbegin','<p role="status">This pin is missing from the current edition.</p>');
  if (route.invalidPoint) view.page.querySelector('#discovery-detail').insertAdjacentHTML('afterbegin','<p role="status">The linked coordinates are outside this atlas.</p>');
}

function discoveryFilterChanged() {
  const view=discoveryView;
  view.limit=28; view.stack=null; view.active=null;
  view.previewTrail=null;view.invalidTrail=false;view.point=null;
  history.replaceState({...history.state},'',view.query ? '#discover/search/'+encodeURIComponent(view.query) : '#discover');
  rememberDiscovery();
  discoveryRefresh();
}

function discoveryRefresh() {
  const view=discoveryView;
  view.found=new Set(Array.isArray(state.discoveryFound) ? state.discoveryFound : []);
  view.page.querySelector('#discovery-search').value=view.query;
  view.page.querySelector('#discovery-layer').value=view.layer;
  view.page.querySelector('#discovery-hide').checked=view.hide;
  view.page.querySelector('#discovery-photos').checked=view.photosOnly;
  const query=normalise(view.query),exactType=view.source.types.get(query);
  const terms=query.split(' ').filter(Boolean);
  view.matches=view.previewTrail ? view.previewTrail.stops.map(id=>view.source.byId.get(id)) : view.source.rows.filter(row=>(!view.layer || discoveryLayer(row)===view.layer) && (!view.photosOnly || row.shot) &&
    (!view.hide || !view.found.has(row.id)) && (exactType ? row.type===exactType : terms.every(term=>row.query.includes(term))));
  discoveryResults();
  discoveryDetails();
  discoveryTrailPanel();
  discoveryPaintSoon();
}

function discoveryResults() {
  const view=discoveryView, rows=view.stack || view.matches;
  const displayed=rows.slice(0,view.limit);
  if (view.active && !view.stack && rows.includes(view.active) && !displayed.includes(view.active)) displayed.unshift(view.active);
  const list=view.page.querySelector('#discovery-results');
  const count=rows.length.toLocaleString('en-GB');
  const heading=view.stack ? 'Pins at this point' : 'Location index';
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
  if (!view.matches.includes(row)) { next.query=''; next.layer=discoveryLayer(row); if (!row.shot) next.photosOnly=false; }
  if (location.hash===discoveryPinHref(row.id)) {
    history.replaceState({...history.state,discovery:next},'');
    syncDiscoveryRoute();
  } else navigate(discoveryPinHref(row.id),false,{discovery:next});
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

function discoveryDetails() {
  const view=discoveryView,row=view.active,panel=view.page.querySelector('#discovery-detail');
  if (view.point) {
    const point=view.point, distance=row=>(row.x-point.x)**2+(row.y-point.y)**2;
    const nearest=view.source.rows.map(row=>({row,d:distance(row)})).sort((a,b)=>a.d-b.d).slice(0,5);
    panel.innerHTML='<section class="coordinate-result"><h2 id="discovery-coordinate-heading" tabindex="-1">Map point '+esc(point.x)+' / '+esc(point.y)+'</h2>' +
      '<p>Game X / Y · '+discoveryNumber(point.x*32-16384)+' / '+discoveryNumber(16384-point.y*32)+'</p><h3>Closest mapped locations</h3><ol>'+
      nearest.map(({row})=>'<li><a data-discovery="pin" data-pin="'+esc(row.id)+'" href="'+discoveryPinHref(row.id)+'">'+esc(row.name)+'</a> <small>'+discoveryDirections(point,row)+'</small></li>').join('')+'</ol>'+
      '<a data-discovery="copy" href="'+esc(discoveryShareURL(location.hash))+'">Copy coordinates link</a></section>';
    return;
  }
  if (!row) {
    panel.innerHTML='<p class="discovery-hint">Select a pin for its location notes, coordinates and source. Numbered circles group nearby pins.</p>'+
      '<p class="discovery-attribution">Map data from <a href="'+discoverySource+'" target="_blank" rel="noopener noreferrer">Open GTA 6 Map (fbritoferreira)</a>, adapted for this atlas under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Game imagery belongs to its respective owners.</p>';
    return;
  }
  const found=view.found.has(row.id), direct=discoveryPinHref(row.id);
  const nearby=view.source.rows.filter(other=> other.id!==row.id && discoveryLayer(other)===discoveryLayer(row) && !view.found.has(other.id)).
    sort((a,b)=>((a.x-row.x)**2+(a.y-row.y)**2)-((b.x-row.x)**2+(b.y-row.y)**2)).slice(0,3);
  const guideLinks=companionGuides.filter(g=>allowed(g,state) && g.encounter?.discoveryStops?.some(stop=>stop.id===row.id));
  const confidence=row.confidence==='press'?'Press reference':row.confidence==='unverified'?'Unverified report':'Community-reported location';
  panel.innerHTML='<article class="discovery-record"><div class="discovery-record-title"><div><p class="discovery-brow">'+esc(row.type)+'</p>'+
    '<h2 id="discovery-record-heading" tabindex="-1">'+esc(row.name)+'</h2></div><label class="discovery-found"><input type="checkbox" data-discovery="found" '+(found?'checked':'')+'> Found</label></div>'+
    '<p class="discovery-area">'+esc(discoveryArea(row) || 'Leonida')+' · '+confidence+'</p>'+
    (row.description?'<p class="discovery-clue">'+esc(row.description)+'</p>':'<p class="discovery-hint">The contributor supplied a map position without an approach or trigger.</p>')+
    (guideLinks.length?'<div class="discovery-related">'+guideLinks.map(g=>'<a href="#guides/guide/'+esc(g.id)+'">'+esc(g.title)+' ↗</a>').join('')+'</div>':'')+
    (row.shot?'<div class="discovery-media"><button type="button" class="discovery-link" data-discovery="photo">View location capture ↗</button><div class="discovery-photo"></div></div>':'')+
    discoveryReference(row)+
    '<div class="discovery-facts"><span><small>Source map X / Y</small>'+row.x+' / '+row.y+'</span>'+
    '<span><small>Game X / Y · converted</small>'+discoveryNumber(row.x*32-16384)+' / '+discoveryNumber(16384-row.y*32)+'</span></div>'+
    '<div class="discovery-sources"><a href="https://fbritoferreira.github.io/gta6/?id='+encodeURIComponent(row.id)+'" target="_blank" rel="noopener noreferrer">Contributor map ↗</a>'+
    row.sources.map(url=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Evidence source ↗</a>').join('')+
    '<a href="'+esc(discoveryShareURL(direct))+'" data-discovery="copy">Copy pin link</a>'+
    discoveryAddButton(row.id)+'</div>'+
    (nearby.length?'<details class="discovery-near"><summary>Nearby unfound locations in this layer</summary><ul>'+nearby.map(other=>'<li><a href="'+discoveryPinHref(other.id)+'" data-discovery="pin" data-pin="'+esc(other.id)+'">'+esc(other.name)+'</a><small>'+discoveryDirections(row,other)+'</small></li>').join('')+'</ul></details>':'')+
    '<p class="discovery-attribution">Position and field notes from <a href="'+discoverySource+'" target="_blank" rel="noopener noreferrer">Open GTA 6 Map (fbritoferreira)</a>, reformatted under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>. Check individual reports in game.</p></article>';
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
        '<a class="discovery-link" data-discovery="copy" href="'+esc(discoveryShareURL(discoveryTrailHash(route)))+'">Copy itinerary link</a></div>'+
        '<p class="discovery-trail-note">The line shows stop order. The link shares the name and locations.</p>':'<p class="discovery-trail-note">Choose a map pin and select Add to itinerary.</p>'):'')+
    '<form data-trail-form="new"><label>New itinerary<input required maxlength="64" name="name" placeholder="Itinerary name"></label><button type="submit">Create</button></form></div></details>';
}
function discoveryTrailSubmit(event) {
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
      const wrapper=document.createElement('a');wrapper.href=url;wrapper.target='_blank';wrapper.rel='noopener noreferrer';
      const img=new Image(); img.alt=row.name+' · contributor capture';img.referrerPolicy='no-referrer';img.decoding='async';
      const caption=document.createElement('small');caption.textContent='Loading the contributor capture…';
      img.addEventListener('error',()=>{img.hidden=true;caption.textContent='Capture unavailable here. Open the source image ↗';});
      img.addEventListener('load',()=>{caption.textContent='Source capture · open full size ↗';});
      wrapper.append(img,caption); area.replaceChildren(wrapper); target.hidden=true; img.src=url;break;
    }
    case 'copy': {
      try { await navigator.clipboard.writeText(target.href); target.textContent='Link copied'; }
      catch { const range=document.createElement('input');range.value=target.href;range.readOnly=true;range.setAttribute('aria-label','Shareable map link');target.replaceWith(range);range.select(); }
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
  v.zoom=clamp(v.zoom,.75,96); v.x=clamp(v.x,discoveryWorld.x,discoveryWorld.x+discoveryWorld.w); v.y=clamp(v.y,discoveryWorld.y,discoveryWorld.y+discoveryWorld.h);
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
  v.zoom=clamp(v.zoom*factor,.75,96);
  const next=discoveryGeometry();
  v.x=gx-(px-g.w/2)/next.scale;v.y=gy-(py-g.h/2)/next.scale;discoveryCameraChanged();
}
function discoveryFit(rows) {
  const v=discoveryView;
  if (!rows.length) {const d=discoveryDefaults();v.x=d.x;v.y=d.y;v.zoom=d.zoom;}
  else {
    const xs=rows.map(r=>r.x),ys=rows.map(r=>r.y);
    const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
    const {w,h,scale}=discoveryGeometry();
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
  v.pointers.delete(e.pointerId);
  if(f.drag) return;
  const [px,py]=discoveryPixel(e);
  const hit=v.hits.map(h=>({h,d:Math.hypot(h.px-px,h.py-py)})).filter(c=>c.d<20).sort((a,b)=>a.d-b.d)[0]?.h;
  if(!hit)return;
  if(hit.rows.length===1) return discoverySelect(hit.rows[0]);
  const same=hit.rows.every(row=>Math.hypot(row.x-hit.rows[0].x,row.y-hit.rows[0].y)<.07);
  if (same || v.zoom>=80) {
    v.stack=hit.rows;v.limit=28;discoveryResults();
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
    case 'Home':discoveryFit(v.matches);break;default:return;
  }
  e.preventDefault();discoveryCameraChanged();
}
function discoveryPaintSoon() {
  const v=discoveryView;if(!v||v.frame)return;
  v.frame=requestAnimationFrame(()=>{if(discoveryView===v){v.frame=0;paintDiscovery();}});
}
function discoveryImage(name) {
  const v=discoveryView;
  if (v.images.has(name)) return v.images.get(name);
  const img=new Image();
  img.onload=()=>{if (discoveryView===v) discoveryPaintSoon();};
  img.src=ASSETS+'discovery/'+name;v.images.set(name,img);return img;
}

function paintDiscovery() {
  const v=discoveryView,c=v.ctx,g=discoveryGeometry();if(!g.scale||!c)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  if(v.canvas.width!==Math.round(g.w*dpr)||v.canvas.height!==Math.round(g.h*dpr)) {
    v.canvas.width=Math.round(g.w*dpr);v.canvas.height=Math.round(g.h*dpr);
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#10222c';c.fillRect(0,0,g.w,g.h);
  const px=x=>g.left+x*g.scale,py=y=>g.top+y*g.scale;
  const overview=discoveryImage('overview.webp');
  if(overview.complete && overview.naturalWidth) c.drawImage(overview,px(discoveryWorld.x),py(discoveryWorld.y),discoveryWorld.w*g.scale,discoveryWorld.h*g.scale);
  const step=discoveryData.tile;
  if(g.scale>3.1){
    for(let x=Math.floor(-g.left/g.scale/step)*step;x<=(g.w-g.left)/g.scale;x+=step){
      for(let y=Math.floor(-g.top/g.scale/step)*step;y<=(g.h-g.top)/g.scale;y+=step){
        const name=x+'-'+y;if(!discoveryTileSet.has(name))continue;
        const tile=discoveryImage(name+'.svg');
        if(tile.complete && tile.naturalWidth)c.drawImage(tile,px(x),py(y),step*g.scale+.2,step*g.scale+.2);
      }
    }
  }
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
  const span=Math.max(1,Math.round(64/g.scale*32));v.page.querySelector('.discovery-scale').textContent='64 px ≈ '+span+' game units';
}
