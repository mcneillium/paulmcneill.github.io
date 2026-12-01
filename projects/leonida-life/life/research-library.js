// Published facts and pictures live in the app. Map records retain their own source notes.
const vehiclePhotos = {
  "'95 Grotti Cheetah":'95-grotti-cheetah-01.webp',
  "'67 Vapid Dominator Buggy":'67-vapid-dominator-buggy-01.webp',
  'Dinka Enduro':'dinka-enduro-motorcycle.webp',
  'Shitzu Squalo':'shitzu-squalo-01.webp',
};
const ratingLabels = ['Speed','Acceleration','Asphalt handling','Off-road handling','Strength'];

function researchView() {
  const section = ['vehicles','wildlife','locations'].includes(location.hash.split('/')[1])
    ? location.hash.split('/')[1] : 'vehicles';
  const vehicles = section === 'vehicles', wildlife = section === 'wildlife';
  const pins = discoveryRecords().rows;
  const byVehicle = new Map();
  if (vehicles) for (const row of pins) {
    if (!['Standout vehicle','Vehicle spawn'].includes(row.type)) continue;
    const key = normalise(row.name);
    if (!byVehicle.has(key)) byVehicle.set(key,[]);
    byVehicle.get(key).push(row);
  }
  const visiblePins = pins.filter(p=>!state.spoilers || publicDiscoveryKinds.has(p.kind));
  const records = vehicles ? vehicleResearch.map(([name,maker,group,stats])=>{
    const locations = byVehicle.get(normalise(name)) || [];
    const capture = locations.find(p=>p.shot);
    const image = vehiclePhotos[name] ? 'Studio-Kit/assets/ultimate-edition/'+vehiclePhotos[name] :
      capture ? discoveryCaptureBase+encodeURIComponent(capture.shot) : '';
    return {name,group,info:maker,stats,image,credit:vehiclePhotos[name]?'Rockstar Games · game artwork':'Community map capture',locations};
  }) : wildlife ? wildlifeResearch.map(row=>({...row,info:row.photo?.species || '',
    image:row.photo?ASSETS+'wildlife/'+row.photo.file:'',credit:row.photo?'Real-world species · '+row.photo.credit+' / iNaturalist · CC0':''})) :
    visiblePins.map(p=>({name:p.name,group:p.type,info:discoveryArea(p),image:p.shot?discoveryCaptureBase+encodeURIComponent(p.shot):'',
      credit:'Community map capture',locations:[p]}));
  const groups=[...new Set(records.map(r=>r.group))].sort();
  main.innerHTML='<section class="page-shell research-page">'+
    pageHeading('FIELD ENCYCLOPEDIA','Leonida database','Look up a model, identify an animal or find a place on the map.')+
    '<nav class="research-tabs" aria-label="Database collections">'+
    [['vehicles','Vehicles'],['wildlife','Wildlife'],['locations','Locations']].map(([id,label])=>
      '<a href="#database/'+id+'" '+(section===id?'aria-current="page"':'')+'>'+label+'</a>').join('')+'</nav>'+
    '<p>'+ (vehicles?'The five tuning-menu ratings use a ten-point scale. Entries include named variants and vehicles identified in footage.' :
      wildlife?'Study wildlife with binoculars. In water, swim near the animal for the study prompt. Species photographs are real-world identification references.' :
      'Location photographs, coordinates and source notes open in the discovery map. Your spoiler settings apply here.')+'</p>'+
    '<div class="research-filters"><label>Search records<input type="search" maxlength="100"></label><label>Category<select>'+
    choices([['','All categories'],...groups.map(g=>[g,g])],'')+'</select></label><label><input class="photos-only" type="checkbox"> With pictures</label></div>'+
    '<p class="research-count" role="status"></p><ul class="research-grid"></ul><button class="button research-more">Show more</button>'+
    '<p class="fine">'+(vehicles?'Vehicle records and ratings · NiaMeowDB, 1 December 2026.':wildlife?'Checklist research · PowerPyx. Each photograph has its own credit.':'Coordinates and captures · Open GTA 6 Map contributors.')+'</p></section>';
  const page=main.querySelector('.research-page'),search=page.querySelector('[type=search]'),category=page.querySelector('select');
  const photos=page.querySelector('.photos-only'),more=page.querySelector('.research-more'),list=page.querySelector('ul');
  const params=new URLSearchParams(location.hash.split('/')[2] || '');
  search.value=params.get('q') || '';
  const restored=history.state?.researchFilters;
  let limit=24;
  if (restored?.section===section) {
    search.value=restored.query;category.value=restored.group;photos.checked=restored.photos;limit=restored.limit;
  }
  function paint() {
    const query=normalise(search.value);
    const found=records.filter(r=>(!category.value || category.value===r.group) && (!photos.checked || r.image) &&
      (!query || normalise([r.name,r.info,r.group].join(' ')).includes(query)));
    page.querySelector('.research-count').textContent=found.length+' of '+records.length+' records';
    list.innerHTML=found.slice(0,limit).map(r=>'<li>'+
      (r.image?'<figure><img loading="lazy" src="'+esc(r.image)+'" alt="'+esc((wildlife?'Real-world photograph of ':'')+r.name)+'"><figcaption>'+esc(r.credit)+'</figcaption></figure>':'')+
      '<div><small>'+esc(r.group)+'</small><h2>'+esc(r.name)+'</h2>'+(r.info?'<p>'+esc(r.info)+'</p>':'')+
      (r.stats?'<dl>'+r.stats.map((v,i)=>'<div><dt>'+ratingLabels[i]+'</dt><dd>'+v.toFixed(1)+'</dd></div>').join('')+'</dl>':'')+
      (r.locations || []).map(p=>'<a href="'+discoveryPinHref(p.id)+'">Open map location'+(r.locations.length>1?' · '+esc(discoveryArea(p)):'')+'</a>').join('')+
      '</div></li>').join('');
    if(!found.length) list.innerHTML='<li><p>No matching records. Try a different name or category.</p></li>';
    more.hidden=found.length<=limit;
    history.replaceState({...history.state,researchFilters:{section,query:search.value,group:category.value,photos:photos.checked,limit}},'');
  }
  for(const input of [search,category,photos]) input.addEventListener(input===search?'input':'change',()=>{limit=24;paint();});
  more.onclick=()=>{limit+=24;paint();};
  paint();
}
