/* Keep menu observations attached to their character, colour and seller. */
const shopKey = value => normalise(value).replaceAll(' ','');
const shopAliases = {
  lshairbeauty:'loriscotthairbeauty', pearlhairsalon:'pearlhousehairsalon',
  whswehaveshoes:'whs', portgellhornyardsale:'yardsalearthurmorganhat',
};
const sellerKey = name => shopAliases[shopKey(name)] || shopKey(name);
const styleById=new Map(styleItems.map(item=>[item.id,item]));
const styleGroup=item=>item.kind==='Hairstyle'?'Hairstyles':'Clothes';
const styleHeroes=item=>item.who==='Both'?['Jason','Lucia']:[item.who];
const styleTitle=item=>[item.name,item.variant].filter(Boolean).join(' · ');
const styleFile=studioStyleFile;
const stylePrice=value=>Number.isFinite(value)?'$'+value.toLocaleString('en-US'):'Price unrecorded';
const styleQuote=item=>item.priceRange?.length>1?item.priceRange.map(stylePrice).join(' – '):stylePrice(item.price);
const styleProgressKey=(item,who)=>item.id+':'+who;
const linkedGarments=new Map();
const garmentStyles=new Map();
function linkPilotStyles() {
  const byName=new Map();
  for(const item of styleItems) {
    const key=shopKey(item.name);
    if(!byName.has(key)) byName.set(key,[]);
    byName.get(key).push(item);
  }
  for(const piece of garments) {
    const store=locations[piece.store], hair=piece.slot==='Hair';
    let item=byName.get(shopKey(piece.title))?.find(i=>styleHeroes(i).includes(piece.character) &&
      (hair?styleGroup(i)==='Hairstyles':shopKey(i.variant)===shopKey(piece.colour)));
    if(!item) {
      item={id:'pilot-'+piece.id,name:piece.title,variant:hair?'':piece.colour,who:piece.character,
        price:piece.price,kind:hair?'Hairstyle':piece.menu,shops:[],source:piece.source,image:'',note:''};
      styleById.set(item.id,item);
    }
    if(!item.shops.some(([s,,who,p])=>sellerKey(s)===sellerKey(store.title) &&
        (!who || who.toLowerCase()===piece.character.toLowerCase()) && (p===undefined?item.price:p)===piece.price))
      item.shops.push([store.title,'',piece.character,piece.price,piece.source]);
    garmentStyles.set(piece.id,item);
    const key=styleProgressKey(item,piece.character);
    if(!linkedGarments.has(key)) linkedGarments.set(key,[]);
    linkedGarments.get(key).push(piece.id);
  }
}
linkPilotStyles();

function validStyleChecklist(value) {
  return plain(value) && Object.entries(value).every(([key,tick])=>{
    const [id,who,...rest]=key.split(':'),item=styleById.get(id);
    const eligible=item ? styleHeroes(item).includes(who) : Object.hasOwn(archivedStyles,id) &&
      ['Jason','Lucia'].includes(who) && [who,'Both'].includes(archivedStyles[id]);
    return !rest.length && eligible && typeof tick==='boolean';
  });
}
function styleOwned(item,who) {
  const key=styleProgressKey(item,who);
  return state.styleChecklist[key] ?? (linkedGarments.get(key)||[]).some(id=>state.owned.includes(id));
}
function styleToggle(item,who) {
  const key=styleProgressKey(item,who);
  return '<label class="shop-tick"><input type="checkbox" data-style-check="'+esc(key)+'" '+
    (styleOwned(item,who)?'checked':'')+'> '+(styleGroup(item)==='Hairstyles'?'Tried':'Collected')+' as '+esc(who)+'</label>';
}
document.addEventListener('change',event=>{
  const input=event.target.closest('[data-style-check]');
  if(!input) return;
  const [id,who]=input.dataset.styleCheck.split(':'),item=styleById.get(id);
  if(!item || !styleHeroes(item).includes(who)) return;
  const key=styleProgressKey(item,who),previous=state.styleChecklist[key],oldOwned=state.owned;
  state.styleChecklist[key]=input.checked;
  if(styleGroup(item)==='Clothes') {
    const ids=linkedGarments.get(key)||[];
    state.owned=state.owned.filter(k=>!ids.includes(k));
    if(input.checked) state.owned.push(...ids);
  }
  if(!save()) {
    if(previous===undefined) delete state.styleChecklist[key];else state.styleChecklist[key]=previous;
    state.owned=oldOwned;input.checked=styleOwned(item,who);
  }
});

let sellerIndex;
const otherVendors=new Map();
function styleStores() {
  if(sellerIndex) return sellerIndex;
  sellerIndex=new Map();
  for(const pin of discoveryRecords().rows) {
    const match=pin.name.split(' - ')[0],key=sellerKey(match);
    if(['shop','food','leisure','landmark'].includes(pin.kind) || pin.type==='Named place') {
      const full=sellerKey(pin.name);
      if(!otherVendors.has(full)) otherVendors.set(full,[]);
      if(!otherVendors.get(full).some(p=>p.x===pin.x && p.y===pin.y)) otherVendors.get(full).push(pin);
    }
    if(!/^(clothing|haircut|footwear|ammu-nation)-/.test(pin.id) && !['yardsalearthurmorganhat','kinggatoradventuregolf'].includes(key)) continue;
    if(!sellerIndex.has(key)) sellerIndex.set(key,[]);
    sellerIndex.get(key).push(pin);
  }
  return sellerIndex;
}
function styleBranches(shop,area) {
  const key=sellerKey(shop);
  let candidates=styleStores().get(key)||otherVendors.get(key)||[];
  if(!candidates.length && shop.includes(' - ')) {
    const [chain,district]=shop.split(' - ');
    candidates=(sellerIndex.get(sellerKey(chain))||[]).filter(pin=>{
      const branch=pin.name.split(' - ')[1]||'';
      return shopKey(branch.replace(/\s+\d+$/,''))===shopKey(district);
    });
  }
  if(!area) return candidates;
  const district=normalise(area.split(' (')[0]);
  // The source identifies the mall but the community pins only identify its district.
  return candidates.filter(p=>[p.name,p.area,p.district].some(v=>normalise(v).includes(district)));
}
function styleShopRows(item) {
  return item.shops.map(([shop,area,who,price])=>{
    const pins=styleBranches(shop,area);
    const approx=Boolean(area.includes('(') || pins.length>1);
    const href=pin=>discoveryPinHref(pin.id)+'/style/'+item.id;
    return '<li><strong>'+esc(shop)+'</strong><small>'+esc([area,who && who[0].toUpperCase()+who.slice(1),price!==undefined?stylePrice(price):styleQuote(item)].filter(Boolean).join(' · '))+'</small>'+
      (approx && pins.length?'<p>Mapped branches'+(area?' in this district':'')+'. Exact branch for this offer is unconfirmed.</p>':'')+
      (pins.length?pins.map(p=>catalogAnchor(href(p),pins.length===1 && !approx?'Show shop on map · '+(discoveryArea(p)||p.name):p.name,'class="shop-map-link"')+pinPreviewButton(href(p),p.name)).join(''):
        '<p>Pin unconfirmed for this seller'+(area?' in '+esc(area):'')+'.</p>')+
      '</li>';
  }).join('');
}
function styleComplete(item) {
  return Boolean(item.shops.some(([name,area,,price])=>
    Number.isFinite(price===undefined?item.price:price) && !area.includes('(') && styleBranches(name,area).length===1));
}
function styleVariants(item) {
  if(!item.variant) return '';
  const options=[...styleById.values()].filter(other=>other.variant && shopKey(other.name)===shopKey(item.name) &&
    styleHeroes(item).some(h=>styleHeroes(other).includes(h)));
  if(options.length<2) return '';
  return '<label class="shop-variant">Colourway<select id="shop-variant">'+choices(options.map(r=>[r.id,r.variant+' · '+r.who]),item.id)+'</select></label>';
}
document.addEventListener('change',event=>{
  if(event.target.id==='shop-variant' && styleById.has(event.target.value)) navigate('#catalog/style/'+event.target.value);
});
function styleShopTargets(item) {
  const pins=new Map();
  for(const [shop,area] of item.shops) {
    const matches=styleBranches(shop,area);
    if(matches.length!==1 || area.includes('(')) return null;
    pins.set(matches[0].id,matches[0]);
  }
  return pins;
}
function styleQuickMap(item) {
  if(!item.shops.length) return '';
  const pins=styleShopTargets(item);
  if(!pins) return '<button type="button" class="button shop-jump">View sellers and map pins</button>';
  if(pins.size!==1) return '<button type="button" class="button shop-jump">Choose a shop on the map</button>';
  const [pin]=pins.values();
  const path=discoveryPinHref(pin.id)+'/style/'+item.id;
  return catalogAnchor(path,'Map · '+pin.name,'class="button primary shop-direct"')+pinPreviewButton(path,pin.name);
}
document.addEventListener('click',event=>{
  if(event.target.closest('.shop-jump')) document.querySelector('#shop-sellers-title')?.focus();
});
function styleArticle(item) {
  const photo='<figure class="shop-photo">'+picture(styleFile(item),'Studio illustration for '+styleTitle(item),'',false)+
    '<figcaption>Studio illustration · ELPABLO Studios · Appearance approximate</figcaption></figure>';
  const shopRows=styleShopRows(item);
  return '<div class="shop-quick">'+styleQuickMap(item)+' <button type="button" class="button" data-preferences="narration">Read aloud</button></div><div class="shop-detail">'+photo+'<div><p class="kicker">'+esc(item.kind||'Clothing')+' · '+esc(item.who)+'</p><p class="shop-price">'+esc(styleQuote(item))+'</p>'+
    styleVariants(item)+(item.note?'<p>'+esc(item.note)+'</p>':'')+
    '<div class="shop-collection">'+styleHeroes(item).map(who=>styleToggle(item,who)).join('')+'</div>'+
    '<h2 tabindex="-1" id="shop-sellers-title">Where to get it</h2>'+(shopRows?'<ul class="shop-sellers">'+shopRows+'</ul>':'<p>No retail seller is recorded for this item.</p>')+
    '<details><summary>About prices</summary><p>Prices are in-game menu observations. A discount, character or colour can change what you see.</p></details></div></div>';
}
function styleOfferAtPin(item,pin) {
  if(!item || !pin) return null;
  const quotes=new Set();
  let precise=false;
  for(const [shop,area,,price] of item.shops) {
    const branches=styleBranches(shop,area);
    if(!branches.some(branch=>branch.id===pin.id)) continue;
    quotes.add(price===undefined?styleQuote(item):stylePrice(price));
    if(branches.length===1 && !area.includes('(')) precise=true;
  }
  return quotes.size?{price:[...quotes].join(' / '),precise}:null;
}
function styleMapCard(view) {
  const parsed=discoveryRoute(),item=styleById.get(parsed.style);
  const offer=styleOfferAtPin(item,view.active);
  if(!offer) return '';
  return '<section class="shop-map-card" aria-label="Shopping checklist">'+picture(styleFile(item),'')+
    '<div><small>Shopping for · '+esc(offer.price)+(offer.precise?'':' · Availability at this branch unconfirmed')+'</small>'+
    catalogAnchor('#catalog/style/'+item.id,styleTitle(item))+'<div>'+styleHeroes(item).map(who=>styleToggle(item,who)).join('')+'</div></div></section>';
}
function styleTile(doc) {
  const item=doc.data.style;
  return '<a href="'+esc(doc.path)+'">'+picture(styleFile(item),'')+
    '<strong>'+esc(doc.title)+'</strong><small>'+esc(item.who+' · '+styleQuote(item))+
    (styleHeroes(item).some(w=>styleOwned(item,w))?' · ✓ In collection':'')+'</small></a>';
}
