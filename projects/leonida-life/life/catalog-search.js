/* A single local index serves the header search, guide search and browsable collections. */
let companionIndex;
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
  const views={guide:'guides',mission:'guides',entry:'field',region:'atlas',place:'atlas',station:'radio'};
  for(const item of library) {
    const path=item.type==='region'?'#atlas/'+item.id:pathFor(views[item.type],item,item.region || '');
    register(item.title,'Guides & places',item.category || item.type,path,{item},
      [item.summary,...item.aliases || [],...item.searchMetadata || [],...(item.steps || []).map(s=>s.title+' '+s.body)].join(' '));
  }
  for(const pin of discoveryRecords().rows)
    register(pin.name,'Map locations',[pin.type,discoveryArea(pin)].filter(Boolean).join(' · '),discoveryPinHref(pin.id),{pin},pin.description);
  for(const [section, rows] of [['Vehicles',vehicleResearch],['Wildlife',wildlifeResearch]]) {
    for(const row of rows) {
      const [name,meta] = section==='Vehicles'?[row[0],row.slice(1,3).join(' · ')]:[row.name,row.group];
      register(name,section,meta,'#database/'+section.toLowerCase()+'/q='+encodeURIComponent(name),{});
    }
  }
  for(const [set,source,cards] of cardSets) for(const [name,county,district,number] of cards)
    register(name,'Trading cards',set+' · '+district+' · '+county,'#catalog/card/'+cardRecordId(set,number),{set,source,number,county,district});
  for(const plate of betaPlates) register(plate.title,plate.group,
    plate.group==='Wardrobe'?plate.edition.replaceAll('-',' '):plate.variant,'#catalog/plate/'+plate.id,{plate},
    plate.group==='Wardrobe'?'clothes clothing looks hairstyle shops':plate.group==='Wallpapers'?'art artwork wallpaper background':'map poster');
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
  if(!query.trim()) return index.docs.filter(accepts);
  const words=[...new Set(finderTerms(catalogFold(query)))].filter(Boolean).slice(0,14);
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
    return [doc,score+(doc.name===phrase?180:doc.name.startsWith(phrase)?28:0)+(doc.data.table?0:3)];
  }).sort((a,b)=>b[1]-a[1] || a[0].title.localeCompare(b[0].title)).map(pair=>pair[0]);
}
const catalogAnchor=(path,title,attrs='')=>'<a href="'+esc(path)+'" '+attrs+'>'+esc(title)+'</a>';
const catalogPlateFile=(plate,thumb=false)=>ASSETS+'plates/'+plate.id+(thumb?'-thumb':'')+'.webp';
function catalogRow(doc) {
  return '<li>'+catalogAnchor(doc.path,doc.title,'data-action="discovery-search"')+' <small>'+esc([doc.group,doc.meta].filter(Boolean).join(' · '))+'</small></li>';
}
function catalogGlobal(query,save) {
  const matches=catalogSearch(query);
  const items=matches.filter(d=>d.data.item).slice(0,8).map(d=>d.data.item);
  const pins=matches.filter(d=>d.data.pin).slice(0,4);
  const detail=matches.filter(d=>!d.data.item && !d.data.pin).slice(0,6);
  const section=(title,docs)=>docs.length?'<section class="map-search-matches"><h3>'+title+'</h3><ul>'+docs.map(catalogRow).join('')+'</ul></section>':'';
  return finderLinks(finderTerms(query))+section('Catalog matches',detail)+section('Matching map locations',pins)+
    (items.length?items.map(item=>resultRow(item,save)).join(''):'')+
    (matches.length?catalogAnchor('#catalog/search/'+encodeURIComponent(query),'See all '+matches.length.toLocaleString()+' results','class="button" data-action="discovery-search"'):'<p>No catalog matches. Try a name, district or shorter spelling.</p>')+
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
  if(plate) {
    const address=catalogPlateFile(plate);
    const shopPin = [['stock-305','clothing-001'],['sara-s','haircut-001'],['electric-fang','tattoo-001']].find(([prefix])=>plate.id.startsWith(prefix));
    return '<figure class="catalog-figure">'+picture(address,plate.title)+'<figcaption>Rockstar Games · '+esc(plate.edition.replaceAll('-',' '))+' · '+plate.size.join(' × ')+'</figcaption></figure>'+
      (doc.group==='Maps'?catalogAnchor('#discover','Explore the interactive map','class="button primary"'):
       shopPin?catalogAnchor(discoveryPinHref(shopPin[1]),'Show shop on map','class="button primary"'):'')+
      (doc.group==='Wallpapers' || doc.group==='Maps'?' '+action('save-plate','Save image','',plate.id):'')+
      ' '+sourceLink(plate.source,'Publisher credit');
  }
  if(set) return '<p>Card '+number+' in '+esc(set)+'.</p><dl><dt>District</dt><dd>'+esc(district)+'</dd><dt>County</dt><dd>'+esc(county)+'</dd></dl>'+
    catalogAnchor('#guides/guide/'+cardGuideId(set),'Open set checklist','class="button primary"')+catalogLocationLinks(doc)+'<p>'+sourceLink(source,'PowerPyx · card set locations')+'</p>';
  const facts=Object.fromEntries(table.fields.map((k,i)=>[k,row[i+2]]));
  let related='';
  if(table.group==='Traffic areas' && facts.world_x && facts.world_y) {
    const x=(Number(facts.world_x)+16384)/32,y=(16384-Number(facts.world_y))/32;
    if(validDiscoveryPoint(x,y)) related=catalogAnchor('#discover/point/'+x+'/'+y,'Show traffic area reference point','class="button"');
  }
  return '<p>Community reference · '+esc(table.path.replaceAll('/',' / '))+'</p><dl>'+
    Object.entries(facts).filter(([,v])=>v).map(([k,v])=>'<dt>'+esc(k.replaceAll('_',' '))+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+related+
    '<details><summary>Data source and licence</summary><p>NotHGM and contributors · GTA 6 hash database. Some names are inferred from save data. Confidence is shown where the source supplies it.</p><a href="life/assets/reference-data-notices.txt">Read the bundled notices</a></details>';
}
function renderCatalog() {
  const parts=location.hash.slice(1).split('/');
  const decode=value=>{try{return decodeURIComponent(value||'').slice(0,160);}catch{return '';}};
  if(['plate','card','record'].includes(parts[1])) {
    const doc=catalogIndex().byPath.get(location.hash);
    const available=doc && catalogVisible(doc);
    main.innerHTML='<article class="page-shell catalog-page catalog-article">'+catalogAnchor('#catalog','Browse catalog')+
      pageHeading(available?doc.group:'Catalog',available?doc.title:'Record unavailable',available?doc.meta:'Check your spoiler settings or browse another collection.')+(available?catalogArticle(doc):'')+'</article>';
    return;
  }
  const group=parts[1]==='group'?decode(parts[2]):'';
  const query=parts[1]==='search'?decode(parts[2]):decode(parts[3]);
  const groups=[...new Set(catalogIndex().docs.filter(catalogVisible).map(d=>d.group))];
  main.innerHTML='<section class="page-shell catalog-page">'+pageHeading('ELPABLO STUDIOS · BETA','Field catalog','Find an item, a card, a place or an image from Leonida.')+
    '<nav class="catalog-shelves" aria-label="Visual collections">'+['Wardrobe','Wallpapers','Maps'].map(name=>{
      const plate=betaPlates.find(p=>p.group===name);
      return '<a href="#catalog/group/'+name+'">'+picture(catalogPlateFile(plate,true),'')+'<strong>'+name+'</strong></a>';
    }).join('')+'</nav><div class="research-filters"><label>Search the catalog<input id="catalog-query" type="search" maxlength="120" value="'+esc(query)+'"></label><label>Collection<select id="catalog-group">'+choices([['','All collections'],...groups.map(g=>[g,g])],group)+'</select></label></div><div id="catalog-list"></div></section>';
  const search=main.querySelector('#catalog-query'),filter=main.querySelector('#catalog-group'),output=main.querySelector('#catalog-list');
  let limit=32;
  const draw=()=>{
    const matches=catalogSearch(search.value,filter.value),shown=matches.slice(0,limit);
    const visual=shown.length && shown.every(d=>d.data.plate);
    const list=visual?'<div class="catalog-plates">'+shown.map(d=>'<a href="'+esc(d.path)+'">'+picture(catalogPlateFile(d.data.plate,true),'')+'<strong>'+esc(d.title)+'</strong><small>'+esc(d.meta)+'</small></a>').join('')+'</div>':'<ul class="catalog-hits">'+shown.map(catalogRow).join('')+'</ul>';
    output.innerHTML='<p role="status">'+matches.length.toLocaleString()+' results</p>'+(matches.length?list:'<p>Try a shorter name or another collection.</p>')+(matches.length>limit?'<button type="button" class="button" id="catalog-more">Show more results</button>':'');
    const more=output.querySelector('#catalog-more');if(more) more.onclick=()=>{limit+=32;draw();};
  };
  const change=()=>{
    limit=32;
    const hash=filter.value?'#catalog/group/'+encodeURIComponent(filter.value)+(search.value?'/'+encodeURIComponent(search.value):''):search.value?'#catalog/search/'+encodeURIComponent(search.value):'#catalog';
    history.replaceState(history.state,'',hash);draw();
  };
  search.oninput=change;filter.onchange=change;draw();
}
