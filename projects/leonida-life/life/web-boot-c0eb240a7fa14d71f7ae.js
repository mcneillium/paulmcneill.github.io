/* A single local index serves the header search, guide search and browsable collections. */
let companionIndex;
const catalogPlates=[...betaPlates,{
  id:'gtadb-leonida-v15',title:'Leonida coastline revisions · Yanis V15',group:'Maps',variant:'Community map comparison',
  edition:'August 2026',author:'GTADB.ORG and contributors',size:[4000,4000],
  source:'https://github.com/rolux/gtadb.org/blob/ab8ea601dbdd5ff508eabf9d54e5f336aa244d00/files/LeonidaV15GainsAndLosses.png',
  note:'This August 2026 study highlights changes to the community’s outline of Leonida. For a present-day game location, open the interactive map.',
}];
catalogPlates.push(...[
  {
    "id": "gtadb-gta4relief",
    "title": "GTA IV terrain profile",
    "group": "Maps",
    "variant": "Terrain profile",
    "edition": "Community cartography",
    "author": "GTADB.ORG and contributors",
    "size": [
      5190,
      420
    ],
    "source": "https://github.com/rolux/gtadb.org/blob/ab8ea601dbdd5ff508eabf9d54e5f336aa244d00/files/GTA4Relief.png",
    "note": "Swipe or scroll across the elevation profile to compare the terrain.",
    "panorama": true
  },
  {
    "id": "gtadb-gta5relief",
    "title": "GTA V terrain profile",
    "group": "Maps",
    "variant": "Terrain profile",
    "edition": "Community cartography",
    "author": "GTADB.ORG and contributors",
    "size": [
      7625,
      804
    ],
    "source": "https://github.com/rolux/gtadb.org/blob/ab8ea601dbdd5ff508eabf9d54e5f336aa244d00/files/GTA5Relief.png",
    "note": "Swipe or scroll across the elevation profile to compare the terrain.",
    "panorama": true
  },
  {
    "id": "gtadb-gta6relief",
    "title": "GTA VI terrain profile",
    "group": "Maps",
    "variant": "Terrain profile",
    "edition": "Community cartography",
    "author": "GTADB.ORG and contributors",
    "size": [
      11960,
      405
    ],
    "source": "https://github.com/rolux/gtadb.org/blob/ab8ea601dbdd5ff508eabf9d54e5f336aa244d00/files/GTA6Relief.png",
    "note": "Swipe or scroll across the elevation profile to compare the terrain.",
    "panorama": true
  },
  {
    "id": "gtadb-gta456relief",
    "title": "GTA IV, V and VI terrain profile",
    "group": "Maps",
    "variant": "Terrain profile",
    "edition": "Community cartography",
    "author": "GTADB.ORG and contributors",
    "size": [
      11960,
      804
    ],
    "source": "https://github.com/rolux/gtadb.org/blob/ab8ea601dbdd5ff508eabf9d54e5f336aa244d00/files/GTA456Relief.png",
    "note": "Swipe or scroll across the elevation profile to compare the terrain.",
    "panorama": true
  }
]);
const detailGroups = new Set(['Gang operations','Recorded tasks']);
const catalogFold = value => normalise(value).replace(/\b(cars|automobiles?|vehicles)\b/g,'vehicle').replace(/\bclothes\b/g,'clothing');
function catalogIndex() {
  if (companionIndex) return companionIndex;
  const docs = [], terms = new Map(), byPath = new Map();
  const register = (title, group, meta, path, data, searchText='') => {
    const doc = {title,group,meta,path,data,name:catalogFold(title)};
    const weights = new Map();
    const tokenize = (value,weight) => {
      for(const word of catalogFold(value).split(' ')) if(word && word.length<=64) weights.set(word,weight);
    };
    tokenize(searchText,1); tokenize(group+' '+meta,3); tokenize(title,8);
    const id = docs.push(doc)-1;
    byPath.set(path,doc);
    for(const [word,weight] of weights) {
      if(!terms.has(word)) terms.set(word,[]);
      terms.get(word).push(id,weight);
    }
  };
  register('Cheat codes','App destinations','Controller inputs','#cheats',{},'cheats PS5 Xbox D-pad directions story codes');
  register('GTA Online','App destinations','Expansion preview','#online',{},
    'GTA 6 online multiplayer roadmap online map crew progress planned features');
  const views={guide:'guides',mission:'guides',entry:'field',region:'atlas',place:'atlas',station:'radio'};
  for(const item of library) {
    const path=item.type==='region'?'#atlas/'+item.id:pathFor(views[item.type],item,item.region || '');
    register(item.title,'Guides & places',item.category || item.type,path,{item},
      [item.summary,...item.aliases || [],...item.searchMetadata || [],...(item.steps || []).map(s=>s.title+' '+s.body)].join(' '));
  }
  for(const pin of discoveryRecords().rows)
    register(pin.name,'Map locations',[pin.type,discoveryArea(pin)].filter(Boolean).join(' · '),discoveryPinHref(pin.id),{pin},pin.description);
  for(const place of floridaPlaces) {
    const region=findItem('region',place.region);
    register(place.name,place.sighting?'Leonida sightings':'Florida counterparts',region.title,'#catalog/florida/'+place.id,{florida:place},
      place.place+' real world inspiration comparison '+place.confidence);
  }
  for(const [section, rows] of [['Vehicles',vehicleResearch],['Wildlife',wildlifeResearch]]) {
    for(const row of rows) {
      const [name,meta] = section==='Vehicles'?[row[0],row.slice(1,3).join(' · ')]:[row.name,row.group];
      const media=section==='Wildlife' && row.photo ? [ASSETS+'wildlife/'+row.photo.file,'Real-world species photograph'] :
        section==='Vehicles'?vehicleCatalogImage(name):null;
      register(name,section,meta,'#database/'+section.toLowerCase()+'/q='+encodeURIComponent(name),{media});
    }
  }
  for(const [set,source,cards] of cardSets) for(const [name,county,district,number] of cards)
    register(name,'Trading cards',set+' · '+district+' · '+county,'#catalog/card/'+cardRecordId(set,number),{set,source,number,county,district});
  for(const study of carStudies)
    register(study.name,'Vehicle studies','Five illustrated views','#catalog/study/'+study.id,{study},'car vehicle image angles '+(study.aliases || ''));
  for(const control of consoleShortcuts)
    register(control.title,'Console controls',control.context,'#catalog/control/'+control.id,{control},
      control.tags+' controller buttons PS5 Xbox '+control.inputs.flatMap(([,id])=>controlButtons[id]).join(' '));
  for(const plate of catalogPlates) register(plate.title,plate.group,
    plate.group==='Wardrobe'?plate.edition.replaceAll('-',' '):plate.variant,'#catalog/plate/'+plate.id,{plate},
    plate.group==='Wardrobe'?'clothes clothing looks hairstyle shops':plate.group==='Wallpapers'?'art artwork wallpaper background':'map poster');
  for(const style of styleById.values())
    register(styleTitle(style),styleGroup(style),styleCharacter(style)+' · '+styleQuote(style),
      '#catalog/style/'+style.id,{style},[style.kind,styleGroup(style)==='Hairstyles'?'hair haircut barber salon':'clothes clothing outfit',
      ...style.shops.map(([name,area])=>name+' '+area)].join(' '));
  for(const table of detailTables) for(const row of table.rows)
    register(row[1],table.group,table.group==='Radio tracks'?row.slice(2).filter(Boolean).join(' · '):'', '#catalog/record/'+row[0],{table,row},row.slice(2).join(' '));
  companionIndex={docs,terms,byPath,vocab:[...terms.keys()].sort(),cache:new Map()};
  return companionIndex;
}
function catalogVisible(doc) {
  if(!state.spoilers) return true;
  if(doc.data.item) return allowed(doc.data.item,state);
  if(doc.data.pin) return publicDiscoveryKinds.has(doc.data.pin.kind);
  return !detailGroups.has(doc.group);
}
// Adjacent transpositions, a missing letter, an extra letter, or a substitution.
function oneEdit(a,b) {
  if(Math.abs(a.length-b.length)>1) return false;
  let i=0;
  while(i<a.length && a[i]===b[i]) i++;
  if(a.length!==b.length) return a.length<b.length?a.slice(i)===b.slice(i+1):a.slice(i+1)===b.slice(i);
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2));
}
function catalogWords(term,index) {
  if(index.cache.has(term)) return index.cache.get(term);
  const matches=[];
  for(const word of index.vocab) {
    if(word===term) matches.push([word,8]);
    else if(term.length>=2 && word.startsWith(term)) matches.push([word,4]);
    else if(term.length>=4 && oneEdit(term,word)) matches.push([word,1]);
  }
  if(index.cache.size>=150) index.cache.clear();
  index.cache.set(term,matches);
  return matches;
}
function catalogSearch(query,group='') {
  const index=catalogIndex();
  const accepts=d=>catalogVisible(d) && (!group || d.group===group);
  const queryText=catalogFold(query).replace(/\b(?:grand theft auto|gta)\s*(?:vi|6)\b/g,'').trim();
  if(!queryText) {
    const matches=index.docs.filter(accepts);
    if(group==='Clothes' || group==='Hairstyles') matches.sort((a,b)=>
      Number(Boolean(meowStylePhotos[b.data.style.id]))-Number(Boolean(meowStylePhotos[a.data.style.id])) ||
      a.title.localeCompare(b.title));
    return matches;
  }
  const words=[...new Set(finderTerms(queryText))].filter(Boolean).slice(0,14);
  if(!words.length) return [];
  let scores;
  for(const term of words) {
    const next=new Map();
    for(const [word,quality] of catalogWords(term,index)) {
      const postings=index.terms.get(word);
      for(let i=0;i<postings.length;i+=2) {
        const id=postings[i];
        if(scores && !scores.has(id)) continue;
        next.set(id,Math.max(next.get(id)||0,(scores?.get(id)||0)+quality*postings[i+1]));
      }
    }
    scores=next;
    if(!scores.size) break;
  }
  const phrase=words.join(' ');
  return [...scores].filter(([id])=>accepts(index.docs[id])).map(([id,score])=>{
    const doc=index.docs[id];
    const style=doc.data.style;
    const shoppingDetail=style ? Number(Number.isFinite(style.price))+Number(Boolean(meowStylePhotos[style.id])) : 0;
    return [doc,score+(doc.name===phrase?180:doc.name.startsWith(phrase)?28:0)+(doc.data.table?0:3)+shoppingDetail];
  }).sort((a,b)=>b[1]-a[1] || a[0].title.localeCompare(b[0].title)).map(pair=>pair[0]);
}
const catalogAnchor=(path,title,attrs='')=>'<a href="'+esc(path)+'" '+attrs+'>'+esc(title)+'</a>';
const catalogPlateFile=(plate,thumb=false)=>ASSETS+'plates/'+plate.id+(thumb?'-thumb':'')+'.webp';
function catalogRow(doc) {
  let preview=doc.data.pin?pinPreviewButton(doc.path,doc.title):'';
  if(doc.data.style) {
    const pins=styleShopTargets(doc.data.style);
    if(pins?.size===1) {
      const [pin]=pins.values();
      preview=pinPreviewButton(discoveryPinHref(pin.id)+'/style/'+doc.data.style.id,pin.name);
    }
  }
  return '<li>'+(doc.data.style?picture(styleFile(doc.data.style),'','shop-match-thumb'):'')+catalogAnchor(doc.path,doc.title,'data-action="discovery-search"')+' <small>'+esc([doc.group,doc.meta].filter(Boolean).join(' · '))+'</small>'+preview+'</li>';
}
function catalogGlobal(query,save) {
  const matches=catalogSearch(query);
  const items=matches.filter(d=>d.data.item).slice(0,8).map(d=>d.data.item);
  const pins=matches.filter(d=>d.data.pin).slice(0,4);
  const detail=matches.filter(d=>!d.data.item && !d.data.pin).slice(0,6);
  const section=(title,docs)=>docs.length?'<section class="map-search-matches"><h3>'+title+'</h3><ul>'+docs.map(catalogRow).join('')+'</ul></section>':'';
  return finderLinks(finderTerms(query))+section('Catalog matches',detail)+section('Matching map locations',pins)+
    (items.length?items.map(item=>resultRow(item,save)).join(''):'')+
    (matches.length?catalogAnchor('#catalog/search/'+encodeURIComponent(query),(matches.length===1?'See 1 result':'See all '+matches.length.toLocaleString()+' results'),'class="button" data-action="discovery-search"'):'<p>No catalog matches. Try a name, district or shorter spelling.</p>')+
    discoverySearchLink(finderTerms(query).join(' ')||query);
}
function catalogLocationLinks(doc) {
  if(!doc.data.set) return '';
  const person=normalise(doc.title.replace(/\s*\([^)]*\)\s*$/,''));
  const pins=discoveryRecords().rows.filter(p=>p.kind==='card' && normalise(p.type).includes(normalise(doc.data.set)) &&
    normalise(p.name.split(':').pop())===person);
  return pins.length?'<h2>Reported map sightings</h2><p>Compare the district and card colour when you arrive.</p><ul>'+pins.map(p=>'<li>'+catalogAnchor(discoveryPinHref(p.id),discoveryArea(p) || p.name)+(p.shot?' · Location photo':'')+'</li>').join('')+'</ul>':'<p>The checklist identifies the district. A matching map pin has yet to be documented here.</p>';
}
function catalogArticle(doc) {
  const {plate,set,number,source,table,row,district,county}=doc.data;
  if(doc.data.control) return controllerArticle(doc.data.control);
  if(doc.data.study) return carStudyArticle(doc.data.study);
  if(doc.data.style) return styleArticle(doc.data.style);
  if(doc.data.florida) {
    const place=doc.data.florida;
    const region=findItem('region',place.region);
    const pin=discoveryRecords().byId.get(place.pin);
    // The motel's game record describes a chapter change. Other matched sites are public venues.
    const gameMap=pin && (!state.spoilers || pin.kind!=='safehouse')
      ? pinPreviewButton(discoveryPinHref(pin.id),pin.name)+' '+catalogAnchor(discoveryPinHref(pin.id),'Open full game map','class="button"')
      : catalogAnchor('#atlas/'+region.id,'Explore '+region.title,'class="button"');
    const photo=place.photo?'<figure class="catalog-figure">'+picture(ASSETS+'florida/'+place.photo+'.webp','Exterior of the Kaseya Center in Miami')+
      '<figcaption>Kaseya Center, Miami · Photograph by Phillip Pessar</figcaption></figure>':'';
    const gameImage=place.frame?KIT+'screenshots/'+place.frame+'.webp':
      pin?.shot?discoveryCaptureBase+encodeURIComponent(pin.shot):'';
    const frame=gameImage?'<figure class="catalog-figure">'+picture(gameImage,place.name+' in GTA VI')+
      '<figcaption>'+esc(place.name)+(place.frame?' · GTA VI regional still, Rockstar Games':' · Gameplay photograph at the recorded pin')+'</figcaption></figure>':'';
    const coordinates=Number.isFinite(place.latitude) && Number.isFinite(place.longitude)?
      '<dt>Real-world coordinates</dt><dd>'+esc(place.latitude.toFixed(5)+'°, '+place.longitude.toFixed(5)+'°')+'</dd>':'';
    const confidence={press:'Press reporting',community:'Community identification',official:'Official material cited by Mapheist',unverified:'Unverified identification'};
    return '<h2>'+(place.sighting?'Leonida sighting':'Florida counterpart')+'</h2><p>'+esc(place.place || 'A Florida counterpart has yet to be identified.')+'</p><dl>'+coordinates+'<dt>Source classification</dt><dd>'+
      esc(confidence[place.confidence] || place.confidence)+'</dd></dl>'+gameMap+
      (frame || photo?'<div class="landmark-images">'+frame+photo+'</div>':'')+
      (coordinates?'<p class="fine">Game pins use the Leonida atlas. The coordinates above locate the Florida site.</p>':'');
  }
  if(plate) {
    const address=catalogPlateFile(plate);
    const shopPin = [['stock-305','clothing-001'],['sara-s','haircut-001'],['electric-fang','tattoo-001']].find(([prefix])=>plate.id.startsWith(prefix));
    return '<figure class="catalog-figure">'+(plate.panorama?'<div tabindex="0" aria-label="Scrollable terrain profile" class="relief-scroll">'+picture(address,plate.title)+'</div>':picture(address,plate.title))+'<figcaption>'+esc(plate.author || 'Rockstar Games')+' · '+esc(plate.edition.replaceAll('-',' '))+' · '+plate.size.join(' × ')+'</figcaption></figure>'+
      (plate.note?'<p>'+esc(plate.note)+'</p>':'')+
      (doc.group==='Maps'?catalogAnchor('#discover','Explore the interactive map','class="button primary"'):
       shopPin?catalogAnchor(discoveryPinHref(shopPin[1]),'Show shop on map','class="button primary"')+
         pinPreviewButton(discoveryPinHref(shopPin[1]),doc.title):'')+
      (doc.group==='Wallpapers' || doc.group==='Maps'?' '+action('save-plate','Save image','',plate.id):'');
  }
  if(set) return '<p>Card '+number+' in '+esc(set)+'.</p><dl><dt>District</dt><dd>'+esc(district)+'</dd><dt>County</dt><dd>'+esc(county)+'</dd></dl>'+
    catalogAnchor('#guides/guide/'+cardGuideId(set),'Open set checklist','class="button primary"')+catalogLocationLinks(doc);
  const facts=Object.fromEntries(table.fields.map((k,i)=>[k,row[i+2]]));
  let related='';
  if(table.group==='Traffic areas' && facts.world_x && facts.world_y) {
    const x=(Number(facts.world_x)+16384)/32,y=(16384-Number(facts.world_y))/32;
    if(validDiscoveryPoint(x,y)) related=catalogAnchor('#discover/point/'+x+'/'+y,'Show traffic area reference point','class="button"');
  }
  return '<p>Community reference · '+esc(table.path.replaceAll('/',' / '))+'</p><dl>'+
    Object.entries(facts).filter(([,v])=>v).map(([k,v])=>'<dt>'+esc(k.replaceAll('_',' '))+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+related+
    '<p class="fine">Some names are inferred from save data. Confidence is shown where the source supplies it.</p>';
}
function catalogImage(doc,who) {
  const {pin,study,plate,media,style,florida}=doc.data;
  if(media) return media;
  if(pin?.shot) return [discoveryCaptureBase+encodeURIComponent(pin.shot),'Gameplay location'];
  if(study) return [studyFile(study.id,'thumb'),'Vehicle illustration'];
  if(plate) return [catalogPlateFile(plate,true),plate.variant || plate.group];
  if(style) {
    const photo=styleCapture(style,who);
    if(photo) return [stylePhotoFile(photo),['Gameplay capture',photo.who].filter(Boolean).join(' · ')];
    const sketch=studioStylePortrait(style);
    if(sketch) return [sketch,'Studio illustration'];
  }
  if(florida?.frame) return [KIT+'screenshots/'+florida.frame+'.webp','Regional still'];
  if(florida?.photo) return [ASSETS+'florida/'+florida.photo+'.webp','Florida landmark photograph'];
  return null;
}
async function renderMediaIndex() {
  main.innerHTML='<section class="page-shell catalog-page">'+catalogAnchor('#catalog','Field catalog')+
    pageHeading('FIELD CATALOG','Media archive','Search the files included in this edition. Open a row to preview its original artwork or recording.')+
    '<div class="research-filters"><label>Find a file<input id="media-query" type="search" maxlength="120"></label><label>Media type<select id="media-kind" aria-label="Media type">'+
    choices([['','All media'],...['Image','Audio','Video','Font'].map(k=>[k,k])],'')+'</select></label></div>'+
    '<p id="media-count" role="status">Opening archive…</p><div id="media-files"></div><button class="button" id="media-more" hidden>Show more files</button></section>';
  const list=main.querySelector('#media-files'),count=main.querySelector('#media-count'),more=main.querySelector('#media-more');
  const search=main.querySelector('#media-query'),kind=main.querySelector('#media-kind');
  let files;
  try {
    const response=await fetch(ASSETS+'media-index.json');
    if(!response.ok) throw new Error('Media index unavailable');
    files=(await response.json()).files;
  } catch {
    count.textContent='The media archive could not load. Reopen it when your connection is available.';
    return;
  }
  if(!list.isConnected) return;
  let limit=30;
  const draw=()=>{
    const words=normalise(search.value).split(' ').filter(Boolean);
    const found=files.filter(([path,type])=>(!kind.value || type===kind.value) &&
      (!words.length || words.every(word=>normalise(path).includes(word))));
    count.textContent=found.length.toLocaleString()+' of '+files.length.toLocaleString()+' files';
    list.innerHTML=found.slice(0,limit).map(([path,type,size])=>'<details class="media-file"><summary><strong>'+esc(path.split('/').pop())+
      '</strong><small>'+esc(type)+' · '+Math.max(1,Math.round(size/1024)).toLocaleString()+' KB</small></summary><div><small>'+esc(path)+'</small></div></details>').join('');
    more.hidden=limit>=found.length;
    [...list.children].forEach((row,index)=>row.ontoggle=()=>{
      const [path,type]=found[index],body=row.lastElementChild;
      if(!row.open) {body.querySelector('img,video,audio')?.remove();return;}
      if(body.childElementCount>1 || type==='Font') return;
      const node=document.createElement({Image:'img',Audio:'audio',Video:'video'}[type]);
      if(type==='Image') node.alt=path.split('/').pop();else {node.controls=true;node.preload='metadata';}
      node.src=path;body.append(node);
    });
  };
  search.oninput=kind.onchange=()=>{limit=30;draw();};
  more.onclick=()=>{limit+=30;draw();};
  draw();
}
function renderCatalog() {
  const parts=location.hash.slice(1).split('/');
  if(parts[1]==='assets') return renderMediaIndex();
  const decode=value=>{try{return decodeURIComponent(value||'').slice(0,160);}catch{return '';}};
  if(['plate','card','record','style','florida','study','control'].includes(parts[1])) {
    const doc=catalogIndex().byPath.get(location.hash);
    const available=doc && catalogVisible(doc);
    const parentGroup=available && (doc.data.style || doc.data.study || doc.data.control || doc.data.florida) ? doc.group : '';
    main.innerHTML='<article class="page-shell catalog-page catalog-article'+(available && doc.data.style?' shop-article':'')+'">'+catalogAnchor(parentGroup?'#catalog/group/'+encodeURIComponent(parentGroup):'#catalog',parentGroup?'Browse '+parentGroup.toLowerCase():'Browse catalog')+
      pageHeading(available?doc.group:'Catalog',available?doc.title:'Record unavailable',available?doc.meta:'Check your spoiler settings or browse another collection.')+(available?catalogArticle(doc):'')+'</article>';
    if(available && doc.data.style) scrollTo(0,0);
    if(available && doc.data.study) mountCarStudy();
    return;
  }
  const photos=parts[1]==='photos';
  const group=['owned','group','photos'].includes(parts[1])?decode(parts[2]):'';
  const query=parts[1]==='search'?decode(parts[2]):decode(parts[3]);
  const groups=[...new Set(catalogIndex().docs.filter(catalogVisible).map(d=>d.group))];
  main.innerHTML='<section class="page-shell catalog-page">'+pageHeading('ELPABLO STUDIOS · BETA','Field catalog','Find an item, a card, a place or an image from Leonida.')+
    '<nav class="shop-browse" aria-label="Catalog collections"><a id="catalog-picture-link" href="'+(photos?'#catalog':'#catalog/photos')+'">'+(photos?'All catalog records':'Browse by picture')+'</a><a href="#catalog/assets">Media archive</a><a href="#catalog/group/Clothes">Shop clothes</a><a href="#catalog/group/Hairstyles">Shop hairstyles</a><a href="#catalog/group/Vehicle%20studies">Vehicle studies</a><a href="#catalog/group/Console%20controls">Console controls</a><a href="#catalog/group/Florida%20counterparts">Florida counterparts</a></nav>'+
    '<nav class="catalog-shelves" aria-label="Visual collections">'+['Wardrobe','Wallpapers','Maps'].map(name=>{
      const plate=catalogPlates.find(p=>p.group===name);
      return '<a href="#catalog/group/'+name+'">'+picture(catalogPlateFile(plate,true),'')+'<strong>'+name+'</strong></a>';
    }).join('')+'</nav><div class="research-filters"><label>Search the catalog<input id="catalog-query" type="search" maxlength="120" value="'+esc(query)+'"></label><label>Collection<select id="catalog-group" aria-label="Collection">'+choices([['','All collections'],...groups.map(g=>[g,g])],group)+'</select></label></div><div id="shop-filters" class="research-filters"><label>Character<select id="shop-who"><option>Both characters</option><option>Jason</option><option>Lucia</option></select></label><label>Shopping checklist<select id="shop-status"><option>All items</option><option>Still to get</option><option>In collection</option></select></label><label class="shop-ready"><input id="shop-ready" type="checkbox"> With price and exact shop pin</label></div><div id="catalog-list"></div></section>';
  const search=main.querySelector('#catalog-query'),filter=main.querySelector('#catalog-group'),output=main.querySelector('#catalog-list');
  const filters=main.querySelector('#shop-filters'),who=main.querySelector('#shop-who'),status=main.querySelector('#shop-status');
  who.value=history.state?.shopWho || 'Both characters';status.value=parts[1]==='owned'?'In collection':history.state?.shopStatus || 'All items';
  const ready=main.querySelector('#shop-ready');ready.checked=history.state?.shopReady===true;
  let limit=32;
  const draw=()=>{
    const shopping=['Clothes','Hairstyles'].includes(filter.value);
    const florida=filter.value==='Florida counterparts';
    filters.hidden=!shopping;
    const queryPart=encodeURIComponent(search.value),groupPart=encodeURIComponent(filter.value);
    main.querySelector('#catalog-picture-link').href=photos?
      (groupPart?'#catalog/group/'+groupPart+'/'+queryPart:queryPart?'#catalog/search/'+queryPart:'#catalog'):
      '#catalog/photos/'+groupPart+'/'+queryPart;
    const controls=filter.value==='Console controls',studies=filter.value==='Vehicle studies';
    main.querySelector('.catalog-shelves').hidden=shopping || florida || controls || studies;
    main.querySelector('.page-heading h1').textContent=shopping || florida || controls || studies?filter.value:'Field catalog';
    main.querySelector('.page-heading h1 + p').textContent=studies?'Inspect each car from five angles, then look up its recorded locations.':
      controls?'Find a shortcut for PlayStation 5 or Xbox Series X|S.':florida?'Look up a Leonida landmark by its in-game name or its Florida counterpart.':shopping?
      (filter.value==='Clothes'?'Find a colourway, check its price and mark it collected at the shop.':'Find a cut for Jason or Lucia and keep a record of the styles you have tried.'):'Find an item, a card, a place or an image from Leonida.';
    if(photos) {
      main.querySelector('.catalog-shelves').hidden=true;
      main.querySelector('.page-heading h1').textContent='Picture catalog';
      main.querySelector('.page-heading h1 + p').textContent='Open a photo or illustration to see its record. Location photos take you straight to their map pin.';
    }
    for(const link of main.querySelectorAll('.shop-browse a')) {
      if(link.hash==='#catalog/group/'+encodeURIComponent(filter.value)) link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
    }
    const matches=catalogSearch(search.value,filter.value).filter(doc=>{
      if(photos && !catalogImage(doc,who.value)) return false;
      if(!shopping) return true;
      if(ready.checked && !styleComplete(doc.data.style)) return false;
      if(who.value==='Both characters' && status.value==='All items') return true;
      const heroes=styleHeroes(doc.data.style).filter(h=>who.value==='Both characters' || who.value===h);
      return heroes.some(h=>status.value==='All items' || styleOwned(doc.data.style,h)===(status.value==='In collection'));
    });
    const shown=matches.slice(0,limit);
    const visual=shown.length && shown.every(d=>d.data.plate);
    if(studies && !photos) {
      output.innerHTML='<p role="status">'+matches.length+' studies</p><div class="catalog-plates">'+shown.map(d=>'<a href="'+esc(d.path)+'">'+
        picture(studyFile(d.data.study.id,'thumb'),'')+'<strong>'+esc(d.title)+'</strong></a>').join('')+'</div>';
      if(!shown.length) output.insertAdjacentHTML('beforeend','<p>Try another model name.</p>');
      return;
    }
    const list=photos?'<div class="catalog-plates photo-index">'+shown.map(doc=>{
      const [src,kind]=catalogImage(doc,who.value);
      return '<a href="'+esc(doc.path)+'">'+picture(src,'')+'<small>'+esc(kind)+'</small><strong>'+esc(doc.title)+'</strong><small>'+esc(doc.meta)+'</small></a>';
    }).join('')+'</div>':shopping?'<div class="catalog-plates shop-tiles">'+shown.map(d=>styleTile(d,who.value)).join('')+'</div>':visual?'<div class="catalog-plates">'+shown.map(d=>'<a href="'+esc(d.path)+'">'+picture(catalogPlateFile(d.data.plate,true),'')+'<strong>'+esc(d.title)+'</strong><small>'+esc(d.meta)+'</small></a>').join('')+'</div>':'<ul class="catalog-hits">'+shown.map(catalogRow).join('')+'</ul>';
    output.innerHTML='<p role="status">'+matches.length.toLocaleString()+(matches.length===1?' result':' results')+'</p>'+(matches.length?list:'<p>Try a shorter name or another collection.</p>')+(matches.length>limit?'<button type="button" class="button" id="catalog-more">Show more results</button>':'');
    const more=output.querySelector('#catalog-more');if(more) more.onclick=()=>{limit+=32;draw();};
  };
  const change=()=>{
    limit=32;
    const hash=photos?'#catalog/photos/'+encodeURIComponent(filter.value)+'/'+encodeURIComponent(search.value):filter.value?'#catalog/group/'+encodeURIComponent(filter.value)+(search.value?'/'+encodeURIComponent(search.value):''):search.value?'#catalog/search/'+encodeURIComponent(search.value):'#catalog';
    history.replaceState({...history.state,shopWho:who.value,shopStatus:status.value,shopReady:ready.checked},'',hash);draw();
  };
  search.oninput=change;filter.onchange=change;who.onchange=change;status.onchange=change;ready.onchange=change;draw();
}

;
const mobileNavigation = matchMedia('(max-width: 820px), (pointer: coarse) and (max-width: 1024px) and (max-height: 540px)');
const drawerSections = [
  ['Map & guides','atlas',[
    ['discover','Discovery map'],['cheats','Cheat codes'],['atlas','Regional atlas'],['guides','Walkthroughs'],
    ['catalog','Field catalog'],['field','Field encyclopedia'],['database','Leonida database']]],
  ['My playthrough','session',[
    ['session','My Session'],['friends','Friends'],['profiles','Profiles and playthroughs'],
    ['wardrobe','Character wardrobe'],['tonight','Tonight in Leonida'],['assistant','Ask Dispatch']]],
  ['Radio, photos & history','radio',[
    ['radio','Broadcasts'],['gallery','Gallery'],['hd','HD gallery'],['legacy','The GTA legacy'],['classic-codes','Classic cheat book']]],
  ['Studio','chapter',[['welcome','Replay intro'],['style','Production style guide']]],
];

function drawerGlyph(name) {
  const paths={
    car:'<path d="m4 10 2-5h10l3 5 2 2v5h-3m-12 0H3v-5l1-2h15"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/><path d="M10 17h4"/>',
    shirt:'<path d="m8 3-6 4 3 5 3-1v10h8V11l3 1 3-5-6-4c-1 4-7 4-8 0Z"/>',
    scissors:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M8 8l12 12M8 16 20 4"/>',
    route:'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 6h8a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/>',
  };
  return paths[name]?'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>':icon(name);
}

function mobileDirectory() {
  const shortcuts=[['garage','Cars','car'],['catalog/group/Clothes','Clothes','shirt'],
    ['catalog/group/Hairstyles','Hairstyles','scissors'],['routes','Routes','route']];
  const current=location.hash.slice(1);
  const link=(path,label,symbol='')=>{
    const selected=path===current || current.startsWith(path+'/') && !path.includes('/') && path!=='catalog';
    return '<a href="#'+path+'" data-action="drawer-link"'+(selected?' aria-current="page"':'')+'>'+
      (symbol?drawerGlyph(symbol):'')+esc(label)+'</a>';
  };
  const groups=drawerSections.map(([title,symbol,rows])=>
    '<details class="drawer-group"><summary>'+drawerGlyph(symbol)+'<span>'+esc(title)+'</span></summary>'+
    rows.map(([path,label])=>link(path,label)).join('')+
    (title==='Studio'?'<a href="life/privacy.html">Privacy</a>':'')+'</details>').join('');
  return '<nav class="drawer-shortcuts" aria-label="Quick destinations">'+shortcuts.map(row=>link(...row)).join('')+
    '</nav>'+onlineMenuLink()+'<nav class="drawer-directory" aria-label="All destinations">'+groups+'</nav>'+
    '<div class="drawer-tools">'+action('search','Search','', '', 'search')+
    action('spoilers','Spoiler settings','','','spoiler-lock')+action('sound','Sound settings','','','volume')+
    '<button class="button" type="button" data-preferences="narration">'+icon('radio')+'Voice studio</button>'+
    installAction()+'</div><footer class="directory-footer">'+link('credits','Credits')+'</footer>';
}

// Give Android Back one history entry for the open panel. Following a destination
// consumes that entry in navigate(), so Back then returns to the original page.
let drawerOrigin='';
function rememberDrawer() {
  drawerOrigin=location.href;
  if (!history.state?.studioDrawer) history.pushState({...history.state,studioDrawer:true},'',location.href);
}
window.addEventListener('popstate',event=>{
  if (event.state?.studioDrawer && mobileNavigation.matches) {
    event.stopImmediatePropagation();
    openUtility('menu');
  } else if (drawerOrigin && drawerOrigin===location.href) {
    drawerOrigin='';
    event.stopImmediatePropagation();
    if (utilityDialog.open) utilityDialog.close();
  } else drawerOrigin='';
},true);
utilityDialog.addEventListener('close',()=>{
  if (utilityDialog.open) return;
  if (history.state?.studioDrawer && drawerOrigin===location.href) history.back();
  else drawerOrigin='';
});
function restoreMobileDrawer() {
  if (history.state?.studioDrawer) {
    drawerOrigin=location.href;
    openUtility('menu');
  }
}
mobileNavigation.addEventListener('change',()=>{
  if (utilityDialog.open && utilityKind==='menu') openUtility('menu');
});

// Track only one deliberate, mostly horizontal touch. A map, an input or a
// horizontal scroller keeps its own gestures, as do Android's screen edges.
let drawerDrag=null;
function endDrawerDrag(cancelled=false) {
  const drag=drawerDrag;
  if (!drag) return;
  drawerDrag=null;
  if (drag.trackPage) window.removeEventListener('touchmove',moveDrawerDrag,true);
  if (!drag.started) return;
  utilityDialog.classList.remove('drawer-dragging');
  utilityDialog.style.removeProperty('--drawer-offset');
  utilityDialog.style.removeProperty('--drawer-scrim');
  const travel=drag.opening?drag.dx:-drag.dx;
  const complete=!cancelled && (travel>=drag.width*.32 || (travel>=56 && performance.now()-drag.time<440));
  if (drag.opening && complete && utilityDialog.open && utilityKind==='menu') rememberDrawer();
  if (drag.opening!==complete && utilityDialog.open && utilityKind==='menu') closeUtility();
}
function moveDrawerDrag(event) {
  const drag=drawerDrag;
  if (!drag) return;
  if (event.touches.length!==1) return endDrawerDrag(true);
  const touch=event.touches[0];
  drag.dx=touch.clientX-drag.x;
  const dy=Math.abs(touch.clientY-drag.y);
  const distance=drag.opening?drag.dx:-drag.dx;
  if (!drag.started) {
    if (dy>10 && dy>Math.abs(drag.dx) || distance < -10) return endDrawerDrag(true);
    if (distance<12 || distance<dy*1.5) return;
    drag.started=true;
    if (drag.opening) {
      openUtility('menu');
      utilityInvoker=document.querySelector('.menu-button');
    }
    drag.width=utilityDialog.getBoundingClientRect().width;
    utilityDialog.classList.add('drawer-dragging');
  }
  if (event.cancelable) event.preventDefault();
  const offset=Math.max(-drag.width,Math.min(0,drag.opening?drag.dx-drag.width:drag.dx));
  utilityDialog.style.setProperty('--drawer-offset',offset+'px');
  utilityDialog.style.setProperty('--drawer-scrim',String(1+offset/drag.width));
}
window.addEventListener('touchstart',event=>{
  if (drawerDrag) endDrawerDrag(true);
  if (!mobileNavigation.matches || event.touches.length!==1) return;
  const target=event.target;
  const touch=event.touches[0];
  if (!(target instanceof Element) || touch.clientX<24 || touch.clientX>innerWidth-24) return;
  const opening=!utilityDialog.open;
  if (opening) {
    if (document.querySelector('dialog[open]')) return;
    const handle=target.closest('.menu-button,.dock-menu');
    if (!handle) {
      if (target.closest('#main') && (route?.view==='discover' || route?.view==='atlas')) return;
      if (touch.clientX>64 || !target.closest('#main,.brand')) return;
      if (target.closest('canvas,.map-viewport,.discovery-stage,.atlas-frame,.field-doors,.postcard-grid,input,select,textarea,button,a:not(.brand),[role=slider],video')) return;
      for (let el=target;el && el!==document.body;el=el.parentElement) {
        if (el.scrollWidth>el.clientWidth+2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return;
      }
    }
  } else if (utilityKind!=='menu' || !utilityDialog.contains(target)) return;
  const trackPage=!target.closest('#topbar,#utility-dialog');
  drawerDrag={opening,x:touch.clientX,y:touch.clientY,dx:0,time:performance.now(),started:false,trackPage};
  if (trackPage) window.addEventListener('touchmove',moveDrawerDrag,{capture:true,passive:false});
},{capture:true,passive:true});
for (const surface of [document.querySelector('#topbar'), utilityDialog])
  surface.addEventListener('touchmove',moveDrawerDrag,{capture:true,passive:false});
window.addEventListener('touchend',()=>endDrawerDrag(),{capture:true,passive:true});
window.addEventListener('touchcancel',()=>endDrawerDrag(true),{capture:true,passive:true});

;
let guideFilter = 'All';
let guideSearch = '';
let dragKey = '';
let pendingImport = null;
let galleryIndex = 0;

function pageHeading(label, title, description, extra = '') {
  return (
    '<header class="page-heading"><div>' +
    kicker(label) +
    '<h1>' +
    esc(title) +
    '</h1><p>' +
    esc(description) +
    '</p></div>' +
    extra +
    '</header>'
  );
}
function onlineMenuLink() {
  return '<a class="online-menu-link" href="#online" data-action="drawer-link"'+
    (route?.view==='online'?' aria-current="page"':'')+'>'+icon('waypoint')+
    '<strong>GTA Online</strong><span>Expansion preview</span></a>';
}

function renderOnline() {
  main.replaceChildren(document.querySelector('#online-template').content.cloneNode(true));
}

function resumeItem() {
  const guide = [
    state.lastGuide,
    ...Object.keys(state.repeats).reverse(),
    ...Object.keys(state.records).reverse(),
  ].map((id) => findItem('guide', id));
  return guide.find(
    (item) => allowed(item, state) && readProgress(item).done > 0 && readProgress(item).first,
  );
}
function resumeCard(guide) {
  const { done, total, first } = readProgress(guide);
  return (
    '<section class="resume-card">' +
    icon('guide') +
    '<div>' +
    kicker('PICK UP WHERE YOU LEFT OFF') +
    '<h2>' +
    esc(guide.title) +
    '</h2><p>' +
    esc(first?.title || 'Objective ' + (guide.steps.indexOf(first) + 1)) +
    ' · ' +
    esc(progressLabel(done, total)) +
    '</p></div>' +
    action('resume', 'Resume guide', 'primary', guide.id) +
    '</section>'
  );
}
function renderGuides() {
  const resume = resumeItem();
  main.innerHTML =
    '<div class="page-shell">' +
    pageHeading(
      'THE FIELD LIBRARY',
      'Guides',
      'Walkthroughs, unlock requirements and rewards, organised by chapter.',
      action('spoilers', chapterName(state.chapter), '', '', 'chapter'),
    ) +
    action('nav','Field encyclopedia','', 'field','guide') +
    '<details class="mission-field completion-directory"><summary>100% completion and collectibles</summary><ul>' +
    ['completion-story','completion-exploration','completion-discovery','sculpture-scans','playlist-posters'].map(id=>{
      const guide=findItem('guide',id);
      return '<li><a href="'+pathFor('guides',guide)+'">'+esc(guide.title)+'</a></li>';
    }).join('')+'</ul></details>' +
    chapterReminders() +
    (resume ? resumeCard(resume) : '') +
    '<div class="library-toolbar"><label class="search-box">' +
    icon('search') +
    '<input type="search" id="guide-search" aria-label="Search the companion" maxlength="120" placeholder="Try a car, shop, card or song…" value="' +
    esc(guideSearch) +
    '"></label><div class="pills" aria-label="Library views">' +
    ['All', 'Walkthroughs', 'Mission index', 'Side missions', 'Saved', 'Completed', 'Coverage']
      .map(
        (label) =>
          '<button class="pill" type="button" aria-pressed="' +
          (guideFilter === label) +
          '" data-action="guide-filter" data-id="' +
          esc(label) +
          '">' +
          esc(label) +
          '</button>',
      )
      .join('') +
    '</div></div><div id="library-results"></div></div>';
  renderGuideResults();
}
function resultRow(item, save = false) {
  const region = findItem('region', item.region);
  const meta = {
    guide: 'Walkthrough · ' + chapterName(item.chapter),
    mission: 'Mission briefing · ' + chapterName(item.chapter),
    place: 'Map place · ' + region?.title,
    region: 'Region · ' + item.district,
    station: 'Radio preview · ' + item.category,
    entry: item.category,
  }[item.type];
  const glyph = { guide: 'guide', mission: 'chapter', place: 'place', region: 'atlas', station: 'radio', entry:'guide' }[
    item.type
  ];
  const method = {
    guide: 'guide',
    mission: 'mission',
    place: 'locate',
    region: 'explore',
    station: 'find-station',
    entry: 'entry',
  }[item.type];
  return (
    '<article class="result-row"><button class="result-main" data-action="' +
    method +
    '" data-id="' +
    item.id +
    '"><span class="row-icon">' +
    icon(glyph) +
    '</span><span><small>' +
    esc(meta) +
    '</small><strong>' +
    esc(item.title) +
    '</strong></span><span class="result-arrow" aria-hidden="true">↗</span></button><div class="result-actions">' +
    (save && ['guide', 'mission'].includes(item.type)
      ? '<button class="icon-button" data-action="add" data-id="' +
        itemKey(item) +
        '" aria-label="' +
        (sessionStop(item) ? 'In My Session' : 'Add to session') +
        '">' +
        icon(sessionStop(item) ? 'complete' : 'bookmark') +
        '</button>'
      : '') +
    '</div></article>'
  );
}
function renderGuideResults() {
  const output = main.querySelector('#library-results');
  if (!output) return;
  if (normalise(guideSearch)) {
    output.innerHTML = catalogGlobal(guideSearch, true);
    return;
  }
  const visibleGuides = companionGuides.filter((guide) => allowed(guide, state));
  const visibleMissions = missions.filter((item) => allowed(item, state));
  if (guideFilter === 'Coverage') {
    const group = (labels, value) =>
      labels
        .map(
          (label) =>
            '<tr><th scope="row">' +
            esc(label) +
            '</th><td>' +
            visibleGuides.filter((item) => value(item) === label).length +
            '</td><td>' +
            visibleMissions.filter((item) => value(item) === label).length +
            '</td></tr>',
        )
        .join('');
    const activity = [...new Set([...visibleGuides, ...visibleMissions].map((item) => item.category))].sort();
    const chapters = [...new Set([...visibleGuides, ...visibleMissions].map((item) => item.chapter))]
      .sort((a, b) => (a ?? -1) - (b ?? -1))
      .map(chapterName);
    output.innerHTML =
      '<section class="coverage"><h2>Coverage</h2><p>Your spoiler settings show ' + visibleGuides.length + ' local checklists and ' + visibleMissions.length +
      ' indexed mission briefings. A mission with a local checklist appears in both columns.</p>' +
      '<table><thead><tr><th scope="col">Chapter</th><th scope="col">Checklists</th><th scope="col">Mission index</th></tr></thead><tbody>' +
      group(chapters, (item) => chapterName(item.chapter)) +
      '</tbody></table><table><thead><tr><th scope="col">Activity</th><th scope="col">Checklists</th><th scope="col">Mission index</th></tr></thead><tbody>' +
      group(activity, (item) => item.category) +
      '</tbody></table></section>';
    return;
  }
  if (guideFilter === 'Side missions') {
    const optionalMissions = visibleMissions.filter(m => ['Side mission','Strangers and Freaks'].includes(missionEvidence[m.source]?.kind));
    const linked = optionalMissions.map(m => allowed(findItem('guide',m.guide),state) ? findItem('guide',m.guide) : m);
    const rows = [...new Set([...visibleGuides.filter(g => g.encounter && g.category !== 'Story missions'), ...linked])];
    output.innerHTML = '<p class="result-count">' + rows.length + ' entries available at your chapter</p>' + rows.map(item => resultRow(item,true)).join('');
    return;
  }
  if (guideFilter === 'Mission index') {
    const chapters = [...new Set(visibleMissions.map((item) => item.chapter))];
    output.innerHTML =
      chapters
        .map((chapter) => {
          const group = visibleMissions.filter((item) => item.chapter === chapter);
          return (
            '<details class="chapter-group"><summary>' +
            esc(chapterName(chapter)) +
            ' <span>' +
            group.length +
            '</span></summary>' +
            group
              .map((item) =>
                resultRow(
                  allowed(findItem('guide', item.guide), state) ? findItem('guide', item.guide) : item,
                  true,
                ),
              )
              .join('') +
            '</details>'
          );
        })
        .join('') || emptyState('No chapters available', 'Change your spoiler settings to see more.');
    return;
  }
  const rows =
    guideFilter === 'Saved'
      ? visibleGuides.filter((item) => recordFor(item).saved)
      : guideFilter === 'Completed'
        ? visibleGuides.filter((item) => !readProgress(item).first)
        : visibleGuides;
  output.innerHTML =
    '<p class="result-count" role="status">' +
    rows.length +
    ' walkthroughs</p>' +
    (rows.length
      ? rows.map((item) => resultRow(item, true)).join('')
      : emptyState('Nothing here yet', 'Saved and completed walkthroughs will appear here.'));
}
function searchResults(matches, save = false) {
  return (
    '<p class="result-count" role="status">' +
    matches.length +
    ' ' +
    (matches.length === 1 ? 'result' : 'results') +
    '</p>' +
    (matches.length
      ? matches.map((item) => resultRow(item, save)).join('')
      : emptyState('No matches', 'Try a different title, region or station.'))
  );
}
function emptyState(title, description, extra = '') {
  return (
    '<div class="empty-state"><h2>' + esc(title) + '</h2><p>' + esc(description) + '</p>' + extra + '</div>'
  );
}
function addStop(item, options = {}) {
  if (!allowed(item, state)) return;
  let stop = sessionStop(item);
  if (!stop) {
    stop = { key: itemKey(item), done: false, note: '' };
    state.queue.push(stop);
    if (item.type === 'guide') updateRecord(item, { saved: true });
    if (!state.active && options.makeActive !== false) state.active = stop.key;
    save();
    refreshStopControls(item);
    if (!options.silent) {
      cue('done');
      notifyUser('Added to My Session.', () => removeStop(stop.key, false));
    }
  } else if (!options.silent) notifyUser('Already in My Session.');
  return stop;
}
function refreshStopControls(item) {
  if (route.view === 'session') renderSession();
  if (route.view === 'guides') renderGuideResults();
  if (atlas) paintMap();
  const button = [...detailDialog.querySelectorAll('[data-action="add"]')].find(
    (button) => button.dataset.id === itemKey(item),
  );
  if (button) button.innerHTML = icon('session') + (sessionStop(item) ? 'In My Session' : 'Add to session');
}
function renderSession() {
  const previous = document.activeElement?.dataset;
  const visible = state.queue.filter((stop) => allowed(byKey(stop.key), state));
  const activeItem = byKey(visible.find((stop) => stop.key === state.active && !stop.done)?.key);
  const completed = visible.filter((stop) => stop.done).length;
  main.innerHTML =
    '<div class="page-shell session-page">' +
    pageHeading(
      'YOUR PLAY PLAN',
      'My Session',
      'Order your stops, take notes and pick up where you left off.',
      '<div class="session-tools">' + action('export', 'Export') + action('import', 'Import') + '</div>',
    ) +
    (activeItem?.type === 'guide' && readProgress(activeItem).first ? resumeCard(activeItem) : '') +
    sessionDoorways() +
    '<nav class="shop-browse" aria-label="My shopping collection"><a href="#catalog/owned/Clothes">My collected clothes</a><a href="#catalog/owned/Hairstyles">My tried hairstyles</a></nav>'+
    discoveryNotebook() +
    '<div class="section-line queue-heading"><h2>Session queue</h2><span class="kicker">' +
    completed +
    ' / ' +
    visible.length +
    ' DONE</span></div>' +
    (visible.length
      ? '<ol class="queue">' + visible.map(queueRow).join('') + '</ol>'
      : emptyState(
          'Your queue is empty',
          'Add a map place or guide to build your next session.',
          action('nav', 'Explore the atlas', 'primary', 'atlas', 'atlas'),
        )) +
    '<p class="fine session-foot">'+(account?'This playthrough saves to this device and syncs to your local account.':'Progress is saved in this browser. Export a copy to move it to another device.')+'</p></div>';
  if (previous?.action && previous?.id)
    [...main.querySelectorAll('[data-action]')]
      .find((el) => el.dataset.action === previous.action && el.dataset.id === previous.id)
      ?.focus({ preventScroll: true });
}
function queueRow(stop, index, visible) {
  const item = byKey(stop.key);
  const active = stop.key === state.active;
  const heading =
    item.type === 'guide'
      ? readProgress(item).first?.title || progressLabel(readProgress(item).done, item.steps.length)
      : findItem('region', item.region)?.title || chapterName(item.chapter);
  const method = {
    guide: 'resume',
    mission: 'mission',
    region: 'explore',
    place: 'locate',
    station: 'find-station',
    entry: 'entry',
  }[item.type];
  const openLabel = {
    guide: 'Resume',
    mission: 'Open reference',
    region: 'Explore',
    place: 'Show on map',
    station: 'Open station',
    entry: 'Open entry',
  }[item.type];
  return (
    '<li class="stop' +
    (active ? ' current' : '') +
    (stop.done ? ' done' : '') +
    '" data-stop="' +
    esc(stop.key) +
    '">' +
    '<div class="stop-number" draggable="true" aria-hidden="true">' +
    String(index + 1).padStart(2, '0') +
    '</div><div class="stop-main">' +
    kicker(
      stop.done
        ? 'DONE'
        : active
          ? 'ACTIVE STOP'
          : item.repeatable
            ? 'REPEATABLE ACTIVITY'
            : item.type.toUpperCase(),
    ) +
    '<h3>' +
    esc(item.title) +
    '</h3><p>' +
    esc(heading) +
    '</p><div class="stop-actions">' +
    action(method, openLabel, active ? 'primary' : '', item.id) +
    (!stop.done && !active ? action('active', 'Set active', '', stop.key, 'waypoint') : '') +
    action('done', stop.done ? 'Restore stop' : 'Mark done', '', stop.key, 'complete') +
    '</div>' +
    '<details class="stop-note"' +
    (stop.note ? ' open' : '') +
    '><summary>Personal note</summary><label class="note-field"><span class="sr-only">Note for ' +
    esc(item.title) +
    '</span><textarea maxlength="600" data-field="stop-note" data-id="' +
    esc(stop.key) +
    '" placeholder="Add a reminder…">' +
    esc(stop.note) +
    '</textarea></label></details></div>' +
    '<div class="stop-sort"><button class="icon-button" data-action="reorder" data-id="' +
    esc(stop.key) +
    '" data-direction="-1" aria-label="Move up" ' +
    (!index ? 'disabled' : '') +
    '>↑</button>' +
    '<button class="icon-button" data-action="reorder" data-id="' +
    esc(stop.key) +
    '" data-direction="1" aria-label="Move down" ' +
    (index === visible.length - 1 ? 'disabled' : '') +
    '>↓</button>' +
    '<button class="icon-button" data-action="remove" data-id="' +
    esc(stop.key) +
    '" aria-label="Remove stop">×</button></div></li>'
  );
}
function moveStop(key, targetKey) {
  if (!targetKey || targetKey === key) return;
  const from = state.queue.findIndex((stop) => stop.key === key);
  const to = state.queue.findIndex((stop) => stop.key === targetKey);
  if (from < 0 || to < 0) return;
  const [stop] = state.queue.splice(from, 1);
  state.queue.splice(to, 0, stop);
  save();
  renderSession();
  notifyUser('Moved stop.');
}
function removeStop(key, withUndo = true) {
  const index = state.queue.findIndex((stop) => stop.key === key);
  if (index < 0) return;
  const [stop] = state.queue.splice(index, 1);
  const wasActive = state.active === key;
  const item = byKey(key);
  if (wasActive) state.active = '';
  if (item.type === 'guide') updateRecord(item, { saved: false });
  save();
  refreshStopControls(item);
  if (withUndo)
    notifyUser('Removed stop.', () => {
      if (!sessionStop(item)) state.queue.splice(Math.min(index, state.queue.length), 0, stop);
      if (wasActive && !state.active) state.active = key;
      if (item.type === 'guide') updateRecord(item, { saved: true });
      save();
      refreshStopControls(item);
      notifyUser('Restored stop.');
    });
}
function doneStop(key) {
  const stop = state.queue.find((stop) => stop.key === key);
  if (!stop) return;
  const previousActive = state.active;
  stop.done = !stop.done;
  const journalBefore = state.journal.slice();
  if (stop.done) state.journal.push({id:crypto.randomUUID(),key,date:new Date().toISOString()});
  else {
    const index=state.journal.findLastIndex(entry=>entry.key===key);
    if(index>=0)state.journal.splice(index,1);
  }
  if (stop.done && state.active === key) state.active = '';
  save();
  renderSession();
  cue('done');
  notifyUser(stop.done ? 'Marked stop done.' : 'Restored stop.', () => {
    stop.done = !stop.done;
    state.journal = journalBefore;
    if (previousActive === key && !state.active) state.active = key;
    save();
    renderSession();
  });
}
function exportPlan() {
  const blob = new Blob([JSON.stringify(sessionExport(), null, 2)], { type: 'application/json' });
  saveDocument(blob,'Leonida Life-session.json');
}
async function previewImport(input) {
  pendingImport = null;
  const output = utilityDialog.querySelector('#transfer-preview');
  const button = utilityDialog.querySelector('[data-action="apply-import"]');
  button.disabled = true;
  try {
    const file = input.files[0];
    if (!file) return;
    if (file.size > 2_000_000) throw Error('Choose an export smaller than 2 MB.');
    const data = validateImport(JSON.parse(await file.text()));
    const count = [...Object.values(data.records), ...Object.values(data.repeats)].reduce(
      (sum, record) => sum + record.steps.length,
      0,
    );
    pendingImport = data;
    output.textContent =
      data.queue.length +
      ' stops · ' +
      count +
      ' completed objectives · ' + data.discoveryFound.length + ' found locations · ' +
      Object.keys(data.notes).length +
      ' map notes · ' +
      Object.keys(data.archive).length +
      ' archive entries.';
    button.disabled = false;
  } catch (error) {
    output.textContent =
      error instanceof SyntaxError ? 'This file is not valid JSON. Your session was kept.' : error.message;
  }
}

const player = new Audio();
player.preload = 'none';
const cueFiles = { click: 'click_002', open: 'open_001', back: 'back_002', done: 'confirmation_001' };
let cuePlayer = null;
let radioPhase = 'idle';
let radioRequest = 0;
let radioTimer = 0;
const searchHint = () =>
  '<p class="fine">Try Key Lento, ' +
  (allowed(findItem('guide', 'gone-fishing'), state) ? 'Gone Fishing or ' : 'or ') +
  'Flash FM.</p>';
const currentStation = () => findItem('station', state.audio.station) || stations[0];
function cue(name) {
  if (!state.audio.effects || state.audio.mute || !state.audio.cues) return;
  cuePlayer?.pause();
  cuePlayer = new Audio(KIT + 'interface-sounds/' + cueFiles[name] + '.ogg');
  cuePlayer.volume = state.audio.cues;
  cuePlayer.play().catch(() => {});
}
function updateVolume() {
  player.volume = state.audio.radio;
  player.muted = state.audio.mute;
  if (state.audio.mute) cuePlayer?.pause();
  save();
}
function stationToggle(id) {
  const station = findItem('station', id) || currentStation();
  const current = station.id === state.audio.station;
  if (current && ['loading', 'playing'].includes(radioPhase)) {
    radioRequest++;
    clearTimeout(radioTimer);
    radioPhase = 'paused';
    player.pause();
    updateRadioUI();
    return;
  }
  const request = ++radioRequest;
  if (!current || !player.getAttribute('src') || radioPhase === 'error') {
    player.pause();
    state.audio.station = station.id;
    player.src = station.stream;
  }
  radioPhase = 'loading';
  updateVolume();
  updateRadioUI();
  clearTimeout(radioTimer);
  radioTimer = setTimeout(() => failRadio(request), 9500);
  player
    .play()
    .then(() => {
      if (request !== radioRequest) return;
      clearTimeout(radioTimer);
      radioPhase = 'playing';
      updateRadioUI();
    })
    .catch(() => failRadio(request));
}
function failRadio(request) {
  if (request !== radioRequest) return;
  radioRequest++;
  clearTimeout(radioTimer);
  player.pause();
  radioPhase = 'error';
  updateRadioUI();
}
player.addEventListener('ended', () => {
  radioPhase = 'idle';
  updateRadioUI();
});
player.addEventListener('error', () => {
  if (['loading', 'playing'].includes(radioPhase)) failRadio(radioRequest);
});
addEventListener('pagehide', () => {
  player.pause();
  cuePlayer?.pause();
  if (['loading', 'playing'].includes(radioPhase)) radioPhase = 'paused';
});
addEventListener('pageshow', () => updateRadioUI());
const stationStatus = () =>
  ({
    idle: 'Preview ready',
    loading: 'Connecting…',
    playing: 'Playing preview',
    paused: 'Paused',
    error: 'Preview unavailable. Reconnect and select Retry preview.',
  })[radioPhase];
const stationAction = () =>
  ({
    idle: 'Play preview',
    loading: 'Cancel',
    playing: 'Pause',
    paused: 'Resume preview',
    error: 'Retry preview',
  })[radioPhase];
function renderRadio() {
  const station = currentStation();
  main.innerHTML =
    '<div class="page-shell">' +
    pageHeading(
      'LEONIDA AIRWAVES',
      'Broadcasts',
      'Official station previews from Rockstar Games.',
      action('sound', 'Sound settings', '', '', 'volume'),
    ) +
    broadcastTabs() + '<section class="radio-tuner"><div class="radio-art">' +
    picture(station.art, '', '', false) +
    '</div><div>' +
    kicker('SELECTED STATION') +
    '<h2>' +
    esc(station.title) +
    '</h2><p>' +
    esc(station.category) +
    '</p><div class="tuner-actions">' +
    action('tune', stationAction(), 'primary', station.id, radioPhase === 'playing' ? 'pause' : 'play') +
    '</div><p class="radio-status" role="status">' +
    esc(stationStatus()) +
    '</p></div></section>' +
    '<div class="station-grid">' +
    stations
      .map(
        (row) =>
          '<button class="station-card" data-action="tune" data-id="' +
          row.id +
          '" aria-pressed="' +
          (row === station) +
          '">' +
          picture(row.art) +
          '<span><strong>' +
          esc(row.title) +
          '</strong><small>' +
          esc(row.category) +
          '</small></span>' +
          icon(row === station && radioPhase === 'playing' ? 'pause' : 'play') +
          '</button>',
      )
      .join('') +
    '</div></div>';
}
function updateRadioUI() {
  const mini = document.querySelector('#mini');
  const station = currentStation();
  const show = radioPhase !== 'idle';
  mini.hidden = !show;
  document.body.classList.toggle('has-mini', show);
  if (show)
    mini.innerHTML =
      picture(station.art, '', '', false) +
      '<button class="mini-label" data-action="nav" data-id="radio"><strong>' +
      esc(station.title) +
      '</strong><small>' +
      esc(radioPhase === 'error' ? 'Preview unavailable' : stationStatus()) +
      '</small></button><button class="icon-button" data-action="tune" data-id="' +
      station.id +
      '" aria-label="' +
      esc(stationAction()) +
      '">' +
      icon(radioPhase === 'playing' || radioPhase === 'loading' ? 'pause' : 'play') +
      '</button><button class="icon-button mute-button" data-action="mute" aria-label="' +
      (state.audio.mute ? 'Unmute' : 'Mute') +
      ' all audio" aria-pressed="' +
      state.audio.mute +
      '">' +
      icon('volume') +
      '</button>';
  if (route?.view === 'radio') {
    const previous = document.activeElement?.dataset.id;
    const wasStation = document.activeElement?.classList.contains('station-card');
    renderRadio();
    if (previous)
      main
        .querySelector(
          (wasStation ? '.station-card' : '.tuner-actions button') +
            '[data-id="' +
            CSS.escape(previous) +
            '"]',
        )
        ?.focus({ preventScroll: true });
  }
}
const gallery = [
  [ASSETS + 'vice-dusk.webp', 'Vice City at dusk', ASSETS + 'vice-dusk-small.webp'],
  [ASSETS + 'keys-flight.webp', 'Over the Leonida Keys'],
  ...regions.map((region) => [region.image, region.title + ' postcard', region.thumb]),
  [ASSETS + 'jason-duval.webp', 'Jason Duval'],
  [ASSETS + 'lucia-caminos.webp', 'Lucia Caminos'],
  [ASSETS + 'boobie-ike.webp', 'Boobie Ike'],
  [ASSETS + 'cal-hampton.webp', 'Cal Hampton'],
  [ASSETS + 'brian-heder.webp', 'Brian Heder'],
];
const featuredCount=gallery.length;
gallery.push(...photoArchive.map(p=>[p.file,p.title]));
function renderGallery() {
  if(photoGroup!=='Featured'||photoQuery)return renderPhotoGallery();
  main.innerHTML =
    '<div class="page-shell">' +
    pageHeading('ROCKSTAR GAMES MEDIA', 'Gallery', 'Postcards, screenshots and character clips.') +
    namedView('hd','Open HD gallery') +
    photoFilters() +
    '<div class="gallery-grid">' +
    gallery.slice(0,featuredCount)
      .map(
        ([image, title, thumb], index) =>
          '<button class="gallery-tile" data-action="lightbox" data-id="' +
          index +
          '">' +
          picture(thumb || image) +
          '<span>' +
          esc(title) +
          '</span></button>',
      )
      .join('') +
    '</div><div class="clip-grid">' +
    ['Jason Duval', 'Lucia Caminos']
      .map(
        (name) =>
          '<figure><video controls playsinline preload="none" src="' +
          KIT +
          'clips/' +
          slug(name) +
          '-video-clip.mp4" poster="' +
          ASSETS +
          slug(name) +
          '.webp"></video><figcaption>' +
          name +
          ' · official character clip</figcaption></figure>',
      )
      .join('') +
    '</div><p>' +
    namedView('hd', 'Watch trailers in the film room') +
    '</p></div>';
}
function renderCredits() {
  const credit = (url, label) => sourceLink(url, label, 'credits');
  main.innerHTML =
    '<div class="page-shell credits-page">' +
    pageHeading('STUDIO & SOURCES', 'Credits', 'Independent Grand Theft Auto VI player companion.') +
    '<img class="credits-logo" src="' +
    ASSETS +
    'studio-signature.svg" alt="ELPABLO Studios"><h2>Created by ELPABLO Studios</h2>' +
    '<p>Leonida Life’s interface, studio identity and companion glyphs are studio work. Grand Theft Auto VI, the map, game art and music assets belong to Rockstar Games / Take-Two and their respective rightsholders.</p>' +
    '<ul><li>' +
    credit(ART_SOURCE, 'Rockstar artwork and print map') +
    '</li><li>' + communityCredit(credit) +
    '</li><li>' + credit(discoverySource,'Open GTA 6 Map · fbritoferreira and contributors') + ' · ' +
    credit('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0') + '. Adapted map records, day and night artwork, vector layers, pin symbols and coordinates. Individual location references are listed below.' +
    '</li><li>' + credit('https://github.com/google/fonts/tree/e77fdf0f4f6757f773feeea5603898e7d875dceb/apache/yellowtail','Yellowtail · Brian J. Bonislawsky / Astigmatic') + ' · <a href="life/assets/yellowtail-LICENSE.txt">Apache 2.0 licence</a>' +
    '</li><li>' +
    credit('https://www.rockstargames.com/VI/media/screenshots', 'Rockstar screenshots') +
    '</li><li>' +
    credit(MUSIC_SOURCE, 'Rockstar music and station previews') +
    '</li><li>NiaDB / MeowDB · '+credit('https://meowdb.com/gta6/clothes','Clothing captures and shop menus')+' · '+
    credit('https://meowdb.com/gta6/barbers','Hairstyle captures and salon menus')+
    '</li><li>' +
    credit('https://kenney.nl/assets/interface-sounds', 'Kenney Interface Sounds · CC0') +
    '</li><li>' +
    credit(
      'https://github.com/google/fonts/tree/main/ofl',
      'Barlow Condensed, Inter and IBM Plex Mono · SIL OFL',
    ) +
    '</li><li><a href="review/asset-provenance.json">Local asset provenance ↗</a></li><li><a href="#style" data-action="nav" data-id="style">Production style guide ↗</a></li></ul>' +
    '<h2>Appearance and narration</h2><p>Game-inspired colour and type presets by ELPABLO Studios. Studio shopping illustrations are approximate. Voice performances in the original trailers are from Rockstar Games. Script narration uses the selected narrator.</p><p>Additional typefaces licensed under the SIL Open Font License: <a href="life/assets/type/bungee-OFL.txt">Bungee</a>, <a href="life/assets/type/monoton-OFL.txt">Monoton</a> and <a href="life/assets/type/unifrakturmaguntia-OFL.txt">UnifrakturMaguntia</a>.</p>' +
    communityCredits() + '<p>GTA 6 hash database · NotHGM and contributors. <a href="life/assets/reference-data-notices.txt">Bundled data and licence notices</a></p>' +
    '<p>The Ocean Beach street survey and entrance illustration interpret the official print map and a storefront observation.</p>'+credit(shopSource,'Ocean Beach storefront evidence')+
    '<h2>Source catalogue</h2><p>Find the research behind a guide, map record, wardrobe entry or photograph. Story credits follow your spoiler settings.</p>' +
    '<label>Find a credit<input id="credit-query" type="search" maxlength="100" placeholder="Title or publisher"></label><p id="credit-count" role="status"></p><ul id="credit-list"></ul><button class="button" id="credit-more" type="button">Show more credits</button></div>';
  const records = new Map();
  function add(source, title) {
    if (!source || !title || !(source.startsWith('https://') || source.startsWith('research-gta-6-'))) return;
    if (!records.has(source)) records.set(source, new Set());
    records.get(source).add(title);
  }
  for (const item of library.filter(item => allowed(item, state))) {
    add(item.source, item.title);
    for (const [title, url] of item.references || []) add(url, title);
  }
  for (const game of legacyGames) add(game.source, game.title);
  for (const photo of hdPhotos) {
    add(photo.source, photo.title);
    add(photo.original, photo.title + ' · full resolution');
  }
  for (const row of broadcastCredits) add(row.watch, row.title);
  for (const row of catalogPlates) add(row.source, row.title);
  for (const study of carStudies) add('https://grindcoast.com/gta-6-vehicles/'+study.id,study.name+' · Grind Coast illustrations');
  add('https://grindcoast.com/gta-6-vehicles-checklist','Vehicle profile illustrations · Grind Coast');
  for (const control of consoleShortcuts) {
    add(controlSources.grind,control.title+' · Grind Coast research');
    for(const key of control.sources) add(controlSources[key],control.title+' · console input');
  }
  add('https://thoseawesomeguys.com/prompts/','Controller prompts · Nicolae Berbece and Paul Paun · CC0');
  for (const place of floridaPlaces) add('https://mapheist.com/en/case/'+place.id+'/',place.name+' · Florida counterpart');
  add('https://www.flickr.com/photos/southbeachcars/53633246122/','Kaseya Center · Florida photograph by Phillip Pessar · CC BY 2.0');
  for (const [title, url] of cardSets) add(url, title);
  for (const item of styleById.values()) {
    add(item.source, item.name);
    add(item.photoSource, item.name);
    for (const [shop,,,, url] of item.shops) add(url, shop + ' · ' + item.name);
  }
  for (const row of discoveryRecords().rows) {
    if (!state.spoilers || publicDiscoveryKinds.has(row.kind)) for (const url of row.sources) add(url, row.name);
  }
  for (const row of wildlifeResearch) {
    add(row.source, row.name);
    if (row.photo?.observation) add('https://www.inaturalist.org/observations/'+row.photo.observation, row.name+' · '+row.photo.credit+' · '+row.photo.license);
  }
  add('https://meowdb.com/gta6/vehicles','Vehicle records and tuning ratings');
  add('https://meowdb.com/gta6/clothes','NiaDB / MeowDB · Clothing captures and shop menus');
  add('https://meowdb.com/gta6/barbers','NiaDB / MeowDB · Hairstyle captures and salon menus');
  add(clothesSource,'Clothing menus'); add(salonSource,'Salon survey'); add(hairLucia,'Lucia’s salon options');
  const rows = [...records].map(([source, names]) => {
    const url = source.startsWith('https://') ? source : '';
    const publisher = url ? new URL(url).hostname : 'PowerPyx';
    const titles = [...names];
    return {url, publisher, titles, query:normalise([publisher,source,...titles].join(' '))};
  });
  const search = main.querySelector('#credit-query'), list = main.querySelector('#credit-list'), more = main.querySelector('#credit-more');
  let limit = 20;
  function update() {
    const query = normalise(search.value);
    const matches = rows.filter(row => row.query.includes(query));
    main.querySelector('#credit-count').textContent = matches.length + (matches.length === 1 ? ' source' : ' sources');
    list.innerHTML = matches.slice(0,limit).map(({url,publisher,titles}) => {
      const title = (query && titles.find(value => normalise(value).includes(query))) || titles[0];
      return '<li>'+(url ? credit(url,title) : esc(title))+' <small>'+esc(publisher)+'</small></li>';
    }).join('');
    more.hidden = matches.length <= limit;
  }
  search.oninput = () => { limit = 20; update(); };
  more.onclick = () => { limit += 20; update(); };
  update();
}
function renderStyleGuide() {
  main.innerHTML =
    '<div class="page-shell style-page">' +
    pageHeading(
      'ELPABLO Studios',
      'Production style guide',
      'Leonida Life components and their live states.',
    ) +
    '<div class="style-grid"><section><h2>Palette & type</h2><div class="palette">' +
    [['ink','Carbon'], ['panel','Gunmetal'], ['bone','Ivory'], ['muted','Alloy'], ['signal','Signal'], ['tide','Waypoint'], ['success','Complete'], ['focus','Focus']]
      .map(([token, label]) => '<div><i style="background:var(--ll-' + token + ')"></i>' + label + '</div>')
      .join('') +
    '</div><p class="sample-display">Barlow Condensed Bold</p><p>Inter · Follow the route into the wetlands.</p><p class="mono">IBM Plex Mono · GRID K8 · 01 / 04</p></section>' +
    '<section><h2>Postcard</h2>' +
    regionCard(findItem('region', keys)) +
    '</section>' +
    '<section><h2>Map symbols</h2><div class="symbol-list">' +
    [
      ['place', 'Named place'],
      ['waypoint', 'Active waypoint'],
      ['note', 'Personal note'],
      ['complete', 'Completed'],
      ['spoiler-lock', 'Chapter locked'],
      ['guide', 'Walkthrough'],
      ['radio', 'Radio preview'],
    ]
      .map(([glyph, label]) => '<span>' + icon(glyph) + esc(label) + '</span>')
      .join('') +
    '<span><b class="cluster-sample">3</b> Cluster</span></div><p>The aqua ring identifies the active waypoint. Selected places use signal orange.</p></section>' +
    '<section><h2>Search row & checklist</h2>' +
    resultRow(findItem('guide', 'return-check')) +
    '<ol class="steps"><li><label><input type="checkbox"><span><span class="step-title">Review the map</span>Find the first stop.</span></label></li><li><label><input type="checkbox" checked><span><span class="step-title">Save the guide</span>Stored in My Session.</span></label></li></ol></section>' +
    '<section><h2>Controls and states</h2><div class="style-controls">' +
    action('sample-toast', 'Show toast', 'primary') +
    action('sample-dialog', 'Open dialog', '') +
    '<button class="button" disabled>Disabled</button><button class="pill" aria-pressed="true">Selected</button><button class="button sample-pressed">Pressed</button>' +
    action('sample-sheet', 'Show bottom sheet', '', '', 'atlas') +
    '</div><p>Tab to see the focus ring. At narrow widths the map index becomes a draggable bottom sheet.</p>' +
    '<div class="locked-sample">' +
    icon('spoiler-lock') +
    ' Chapter locked</div>' +
    emptyState('No matches', 'Try a different title.') +
    '</section>' +
    '<section><h2>Radio and interface cues</h2><div class="style-mini">' +
    picture(currentStation().art) +
    '<span>' +
    esc(currentStation().title) +
    '<small>Radio preview</small></span>' +
    action('tune', 'Play preview', '', '', 'play') +
    '</div><p class="radio-status">Connecting…</p><p class="radio-status">Preview unavailable. Station credits.</p>' +
    '<table><thead><tr><th>Action</th><th>Kenney cue</th></tr></thead><tbody>' +
    Object.entries(cueFiles)
      .map(([name, file]) => '<tr><td>' + name + '</td><td class="mono">' + file + '.ogg</td></tr>')
      .join('') +
    '</tbody></table></section></div></div>';
}
function openUtility(kind, data = null) {
  if (!utilityDialog.open) utilityInvoker = document.activeElement;
  utilityKind = kind;
  const titles = {
    palette:'Colour scheme',typeface:'Title font',narration:'Voice studio',
    menu: mobileNavigation.matches ? 'Leonida Life' : 'Studio menu',
    regions: 'Pick a postcard',
    search: 'Search Leonida Life',
    spoilers: 'Spoiler settings',
    sound: 'Sound settings',
    cluster: 'Places in this area',
    import: 'Import a session',
    hd: 'HD gallery viewer',
    capture: 'Gameplay photograph',
    lightbox: 'Gallery viewer',
    sample: 'Style preview',
    flag: 'Flag this answer',
    install: 'Install Leonida Life',
  };
  const content = {
    flag: ()=>flagPanel(data),
    install: installationHelp,
    palette:()=>appearancePanel('palette'),typeface:()=>appearancePanel('typeface'),narration:voicePanel,
    menu: () => mobileNavigation.matches ? mobileDirectory() : studioDirectory(),
    regions: () =>
      '<div class="postcard-grid picker-grid">' +
      regions.map(regionCard).join('') +
      '</div><p>' +
      action('all-regions', 'Fit all Leonida', '', '', 'atlas') +
      '</p>' +
      (mapChoice() ? '<div class="region-resources">' + regionResources(mapChoice()) + '</div>' : ''),
    search: () =>
      '<label class="search-box">' +
      icon('search') +
      '<input id="global-search" type="search" aria-label="Search guides, places, missions and stations" maxlength="120" placeholder="Try a car, shop, card or song…"></label>' +
      '<div id="global-results">' +
      (resumeItem() ? resumeCard(resumeItem()) : searchHint()) +
      '</div>',
    spoilers: () =>
      '<div class="settings-list"><label class="settings-row"><span>Current chapter</span><select data-field="chapter">' +
      [0, 1, 2, 3, 4, 5]
        .map(
          (chapter) =>
            '<option value="' +
            chapter +
            '" ' +
            (state.chapter === chapter ? 'selected' : '') +
            '>' +
            chapterName(chapter) +
            '</option>',
        )
        .join('') +
      '</select></label>' +
      '<label class="settings-row"><span>Hide later chapters</span><input type="checkbox" data-field="spoilers" ' +
      (state.spoilers ? 'checked' : '') +
      '></label>' +
      '<p>Revealing an individual entry keeps other chapters hidden.</p>' +
      action('clear-reveals', 'Clear individual reveals') +
      '</div>',
    sound: () =>
      '<div class="settings-list"><label class="settings-row"><span>Radio preview volume</span><input type="range" min="0" max="1" step="0.01" data-field="radio" value="' +
      state.audio.radio +
      '"></label>' +
      '<label class="settings-row"><span>Interface cue volume</span><input type="range" min="0" max="1" step="0.01" data-field="cues" value="' +
      state.audio.cues +
      '"></label>' +
      '<label class="settings-row"><span>Interface sounds</span><input type="checkbox" data-field="effects" ' +
      (state.audio.effects ? 'checked' : '') +
      '></label>' +
      '<label class="settings-row"><span>Mute all audio</span><input type="checkbox" data-field="mute" ' +
      (state.audio.mute ? 'checked' : '') +
      '></label></div>',
    cluster: () => data.map((item) => resultRow(item)).join(''),
    import: () =>
      '<p>Preview then merge stops, checklist progress and notes by their stable IDs.</p><input type="file" accept="application/json,.json" data-field="import" aria-label="Choose session export">' +
      '<p id="transfer-preview" role="status"></p><button type="button" class="button primary" data-action="apply-import" disabled>Merge session</button>',
    hd: hdViewer,
    capture: () => '<p>' + esc(data.alt) + ' · ' + data.naturalWidth + ' × ' + data.naturalHeight + '</p>' +
      '<label class="capture-scale"><input type="checkbox"> View actual pixels</label>' +
      '<div class="capture-viewport" tabindex="0" aria-label="Pan enlarged photograph"><img referrerpolicy="no-referrer" src="' + esc(data.src) + '" alt="' + esc(data.alt) + '"></div>',
    lightbox: () =>
      '<div id="lightbox-art"></div><div class="light-controls">' +
      action('light-prev', 'Previous') +
      '<span id="lightbox-label"></span>' +
      action('light-next', 'Next') +
      '</div><div id="official-formats" class="official-formats"></div>',
    sample: () =>
      data || '<p>Entrances use the panel transition and return focus to the opening control.</p>',
  }[kind];
  const restoreToast = toast.parentElement === utilityDialog;
  utilityDialog.dataset.utility = kind;
  utilityDialog.innerHTML =
    '<div class="dialog-top"><h2 id="utility-title">' +
    titles[kind] +
    '</h2>' +
    closeButton('close-utility') +
    '</div><div class="utility-body">' +
    content() +
    '</div>';
  if (restoreToast) utilityDialog.append(toast);
  if (!utilityDialog.open) utilityDialog.showModal();
  if (kind==='menu' && mobileNavigation.matches && !drawerDrag?.opening) rememberDrawer();
  utilityDialog.scrollTop = 0;
  if (kind === 'search') utilityDialog.querySelector('input').focus();
  else utilityDialog.querySelector('[data-action="close-utility"]').focus({ preventScroll: true });
  if (kind === 'lightbox') updateLightbox();
  if (kind === 'hd') updateHdViewer();
  if (kind === 'narration') mountVoicePanel();
}
function updateLightbox() {
  const [image, title] = gallery[galleryIndex];
  utilityDialog.querySelector('#lightbox-art').innerHTML = picture(image, title, '', false);
  utilityDialog.querySelector('#lightbox-label').textContent = title;
  const media = photoArchive[galleryIndex-featuredCount];
  const originals = (media?.originals || []).filter(([,url]) => hdPhotos.some(item => item.original === url));
  utilityDialog.querySelector('#official-formats').innerHTML = '<span>Rockstar Games · gallery photograph</span>' +
    originals.map(([label,url])=>sourceLink(url,'View full resolution · '+label,'media')).join('');
}
function closeUtility() {
  if (!utilityDialog.open) return;
  cue('back');
  utilityDialog.close();
}
function changeSpoilers() {
  resetDispatch();
  dispatchRefresh();
  save();
  if (atlas) renderAtlasPanels();
  if (route.view === 'guides') renderGuides();
  if (route.view === 'session') renderSession();
  if (detailDialog.open) renderDetail(route.detail);
  if (route.view === 'field') renderField();
  if (route.view === 'tonight') renderTonight();
}

const clickActions = {
  'drawer-link': link => {
    closeUtility();
    state.intro=true;
    if (link.hash.includes('/')) navigate(link.hash);
    else nav(link.hash.slice(1));
  },
  'save-plate': async (button,id)=>{
    const plate=catalogPlates.find(p=>p.id===id);
    if(!plate) return;
    button.disabled=true;
    try {
      const response=await fetch(catalogPlateFile(plate));
      if(!response.ok) throw new Error();
      await saveDocument(new Blob([await response.arrayBuffer()],{type:'image/webp'}),plate.id+'.webp');
    } catch { notifyUser('Image unavailable. Reconnect and try again.'); }
    finally { button.disabled=false; }
  },
  'discovery-search': link => {
    closeUtility();
    navigate(link.hash);
  },
  nav: (_, id) => {
    closeUtility();
    if(route?.view==='welcome' && id==='discover' && document.startViewTransition && !reduced.matches){
      const root=document.documentElement;
      if(root.classList.contains('entering-atlas')) return;
      root.classList.add('entering-atlas');
      const transition=document.startViewTransition(()=>{if(route?.view==='welcome')nav(id);});
      transition.finished.finally(()=>root.classList.remove('entering-atlas'));
      return;
    }
    nav(id);
  },
  skip: () => leaveWelcome(),
  'skip-content': () => main.focus(),
  explore: (button, id) => {
    closeUtility();
    selectRegion(id, button);
  },
  regions: () => openUtility('regions'),
  'all-regions': () => {
    closeUtility();
    explorePlaces();
  },
  place: (button, id) => selectPlace(id, button),
  locate: (button, id) => {
    closeUtility();
    const place = findItem('place', id);
    if (
      atlas &&
      state.map.region === place.region &&
      !(state.map.query || state.map.category !== 'All places')
    )
      return selectPlace(id, button);
    navigate(pathFor('atlas', place, place.region), false, { regionReset: true });
  },
  guide: (button, id) => {
    const invoker = utilityDialog.open ? utilityInvoker : button;
    closeUtility();
    showDetail(findItem('guide', id), invoker);
  },
  resume: (button, id) => {
    const invoker = utilityDialog.open ? utilityInvoker : button;
    closeUtility();
    showDetail(findItem('guide', id), invoker, { resume: true });
  },
  mission: (button, id) => {
    const invoker = utilityDialog.open ? utilityInvoker : button;
    closeUtility();
    showDetail(findItem('mission', id), invoker);
  },
  'close-detail': () => closeDetail(),
  'close-utility': () => closeUtility(),
  menu: () => openUtility('menu'),
  search: () => openUtility('search'),
  spoilers: () => openUtility('spoilers'),
  sound: () => openUtility('sound'),
  reveal: (_, key) => {
    state.reveals = [...new Set([...state.reveals, key])];
    changeSpoilers();
  },
  'clear-reveals': () => {
    state.reveals = [];
    changeSpoilers();
    notifyUser('Cleared individual reveals.');
  },
  'zoom-in': () => zoomMap(1.32),
  'zoom-out': () => zoomMap(1 / 1.32),
  fit: () => goCamera(MAP.width / 2, MAP.height / 2, 1, true),
  recenter: () => {
    const active = byKey(state.active);
    const selection = findItem('place', state.map.selected) || (active?.type === 'place' ? active : null);
    if (!selection) return regionCamera(mapChoice(), true);
    const offset = phoneLayout() ? 105 / (fitScale() * state.map.z) : 0;
    goCamera(selection.point[0], selection.point[1] + offset, state.map.z, true);
  },
  cluster: (_, id) => clusterOpen(id),
  sheet: () => setSheet(state.map.sheet === 'expanded' ? 'peek' : 'expanded'),
  waypoint: (_, id) => {
    const place = findItem('place', id);
    const stop = addStop(place, { silent: true });
    stop.done = false;
    state.active = stop.key;
    save();
    renderAtlasSheet();
    setMapFilter();
    atlas.sheet.querySelector('[data-action="waypoint"]')?.focus({ preventScroll: true });
    notifyUser('Set active waypoint.');
  },
  add: (button, key) => {
    const inResults = route.view === 'guides' && !detailDialog.open && !utilityDialog.open;
    addStop(byKey(key));
    if (inResults)
      main
        .querySelector('[data-action="add"][data-id="' + CSS.escape(key) + '"]')
        ?.focus({ preventScroll: true });
  },
  active: (_, key) => {
    state.active = key;
    save();
    renderSession();
    notifyUser('Set active stop.');
  },
  done: (_, key) => doneStop(key),
  remove: (_, key) => removeStop(key),
  'restart-activity': (_, id) => {
    const guide = findItem('guide', id);
    if (!guide?.repeatable || readProgress(guide).first) return;
    const previous = structuredClone(recordFor(guide));
    const stop = sessionStop(guide);
    const previousDone = stop?.done;
    if (stop) stop.done = false;
    updateRecord(guide, { steps: [], runs: [...(previous.runs || []), new Date().toISOString()] });
    save();
    renderDetail(guide, true);
    notifyUser('Started another run.', () => {
      updateRecord(guide, { ...previous, runs: previous.runs || [] });
      if (stop) stop.done = previousDone;
      save();
      if (route.detail === guide) renderDetail(guide);
    });
  },
  reorder: (button, key) => {
    const visible = state.queue.filter((stop) => allowed(byKey(stop.key), state));
    moveStop(
      key,
      visible[visible.findIndex((stop) => stop.key === key) + Number(button.dataset.direction)]?.key,
    );
  },
  'guide-filter': (button, id) => {
    guideFilter = id;
    guideSearch = '';
    renderGuides();
    main.querySelector('[data-id="' + CSS.escape(id) + '"]')?.focus();
  },
  export: () => exportPlan(),
  import: () => openUtility('import'),
  'apply-import': () => {
    if (!pendingImport) return;
    try {
      mergeImport(pendingImport);
      pendingImport = null;
      closeUtility();
      renderSession();
      notifyUser('Merged session.');
    } catch (error) {
      utilityDialog.querySelector('#transfer-preview').textContent = error.message;
    }
  },
  tune: (_, id) => stationToggle(id),
  mute: () => {
    state.audio.mute = !state.audio.mute;
    updateVolume();
    updateRadioUI();
    document.querySelector('.mute-button')?.focus();
  },
  'find-station': (_, id) => {
    closeUtility();
    if (id !== state.audio.station) {
      player.pause();
      player.removeAttribute('src');
      player.load();
      radioRequest++;
      clearTimeout(radioTimer);
      radioPhase = 'idle';
      state.audio.station = id;
      save();
      updateRadioUI();
    }
    nav('radio');
  },
  lightbox: (_, id) => {
    galleryIndex = Number(id);
    openUtility('lightbox');
  },
  'light-prev': () => {
    galleryIndex = (galleryIndex + gallery.length - 1) % gallery.length;
    updateLightbox();
  },
  'light-next': () => {
    galleryIndex = (galleryIndex + 1) % gallery.length;
    updateLightbox();
  },
  'sample-toast': () => notifyUser('Marked objective complete.', () => notifyUser('Restored objective.')),
  'sample-dialog': () => openUtility('sample'),
  'sample-sheet': () => {
    const place = findItem('place', 'key-lento');
    navigate(pathFor('atlas', null, place.region), false, { regionReset: true });
    selectPlace(place.id);
    setSheet('expanded');
  },
};
document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  if (button instanceof HTMLAnchorElement) event.preventDefault();
  if (
    ![
      'tune',
      'skip',
      'guide',
      'mission',
      'resume',
      'explore',
      'place',
      'close-detail',
      'close-utility',
      'done',
    ].includes(button.dataset.action)
  )
    cue('click');
  clickActions[button.dataset.action]?.(button, button.dataset.id);
});
document.addEventListener('input', (event) => {
  const input = event.target;
  const field = input.dataset.field;
  if (input.id === 'guide-search') {
    guideSearch = input.value;
    renderGuideResults();
  }
  if (input.id === 'global-search')
    utilityDialog.querySelector('#global-results').innerHTML = normalise(input.value)
      ? catalogGlobal(input.value)
      : searchHint();
  if (input.id === 'map-query' || input.id === 'sheet-query') {
    state.map.query = input.value;
    for (const other of atlas.frame.querySelectorAll('input[type="search"]'))
      if (other !== input) other.value = input.value;
    setMapFilter();
  }
  if (field === 'radio' || field === 'cues') {
    state.audio[field] = Number(input.value);
    updateVolume();
  }
  if (field === 'stop-note') {
    const stop = state.queue.find((stop) => stop.key === input.dataset.id);
    if (stop) stop.note = input.value;
    save();
  }
  if (field === 'place-note') {
    state.notes[input.dataset.id] = input.value;
    save();
    paintMap();
  }
});
document.addEventListener('change', (event) => {
  const control = event.target;
  switch (control.dataset.field) {
    case 'category':
      state.map.category = control.value;
      for (const item of atlas.frame.querySelectorAll('[data-field="category"]')) item.value = control.value;
      setMapFilter();
      break;
    case 'chapter':
      state.chapter = Number(control.value);
      changeSpoilers();
      break;
    case 'spoilers':
      state.spoilers = control.checked;
      changeSpoilers();
      break;
    case 'step':
      tickStep(control);
      break;
    case 'effects':
      state.audio.effects = control.checked;
      if (!control.checked) cuePlayer?.pause();
      updateVolume();
      cue('click');
      break;
    case 'mute':
      state.audio.mute = control.checked;
      updateVolume();
      updateRadioUI();
      break;
    case 'import':
      previewImport(control);
      break;
  }
});
document.addEventListener('keydown', (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (!detailDialog.open) openUtility('search');
  }
  if (event.key === 'Escape' && utilityDialog.open) {
    event.preventDefault();
    closeUtility();
    return;
  }
  if (event.key === 'Escape' && route.detail?.type === 'place') closeDetail();
  if (utilityDialog.open && utilityKind === 'hd' && ['ArrowLeft', 'ArrowRight'].includes(event.key) &&
      !(hdZoom && event.target.id === 'hd-stage')) {
    event.preventDefault();
    moveHd(event.key === 'ArrowLeft' ? -1 : 1);
  }
  if (utilityDialog.open && utilityKind === 'lightbox' && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    clickActions[event.key === 'ArrowLeft' ? 'light-prev' : 'light-next']();
  }
});
document.addEventListener('dragstart', (event) => {
  const handle = event.target.closest('.stop-number');
  if (!handle) return;
  dragKey = handle.closest('[data-stop]').dataset.stop;
  event.dataTransfer.setData('text/plain', dragKey);
  event.dataTransfer.effectAllowed = 'move';
});
document.addEventListener('dragover', (event) => {
  if (dragKey && event.target.closest('[data-stop]')) event.preventDefault();
});
document.addEventListener('drop', (event) => {
  const row = event.target.closest('[data-stop]');
  if (dragKey && row) {
    event.preventDefault();
    moveStop(dragKey, row.dataset.stop);
    dragKey = '';
  }
});
document.addEventListener('dragend', () => {
  dragKey = '';
});
for (const dialog of [detailDialog, utilityDialog])
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (
      event.clientX < bounds.left ||
      event.clientX > bounds.right ||
      event.clientY < bounds.top ||
      event.clientY > bounds.bottom
    ) {
      if (dialog === detailDialog) closeDetail();
      else closeUtility();
    }
  });
Object.assign(clickActions,editionActions,tripActions,museumActions,dispatchActions,flagActions,hdActions);
function startCompanion() {
  initialise();
  initEdition();
  restoreMobileDrawer();
}
if (window.leonidaStartCompanion) window.leonidaStartCompanion(startCompanion);
else startCompanion();
