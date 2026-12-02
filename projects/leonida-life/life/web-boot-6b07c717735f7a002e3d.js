// Open a recorded pin without unmounting the originating search, shop or guide.
function pinPreviewButton(path,title) {
  const pin=/^#discover\/([\w-]+)(?:\/style\/[\w-]+)?$/.exec(path || '')?.[1];
  if (!pin || !discoveryRecords().byId.has(pin)) return '';
  return '<button type="button" class="pin-preview-trigger" aria-haspopup="dialog" data-preview-path="'+esc(path)+
    '" aria-label="Preview map for '+esc(title || discoveryRecords().byId.get(pin).name)+'">'+icon('waypoint')+'Preview map</button>';
}

(() => {
  const dialog=document.createElement('dialog');
  dialog.id='companion-map';
  dialog.setAttribute('aria-labelledby','pin-preview-title');
  document.body.append(dialog);
  const positions=new Map();
  let view=null;

  function geometry(v) {
    const w=v.canvas.clientWidth,h=v.canvas.clientHeight,scale=v.scale;
    return {w,h,scale,left:w/2-v.x*scale,top:h/2-v.y*scale};
  }

  function requestPaint() {
    if(!view || view.frame) return;
    const v=view;
    v.frame=requestAnimationFrame(()=>{
      v.frame=0;
      if(view!==v) return;
      const g=geometry(v),dpr=mapPixelRatio(g.w,g.h),c=v.ctx;
      if(!g.w || !g.h) return;
      if(v.canvas.width!==Math.round(g.w*dpr) || v.canvas.height!==Math.round(g.h*dpr)) {
        v.canvas.width=Math.round(g.w*dpr);v.canvas.height=Math.round(g.h*dpr);
      }
      c.setTransform(dpr,0,0,dpr,0,0);c.imageSmoothingQuality='high';
      c.fillStyle='#19333e';c.fillRect(0,0,g.w,g.h);
      if(v.overview.naturalWidth) c.drawImage(v.overview,g.left+discoveryWorld.x*g.scale,g.top+discoveryWorld.y*g.scale,
        discoveryWorld.w*g.scale,discoveryWorld.h*g.scale);
      drawFieldAtlasTiles(c,g,name=>loadDiscoveryImage(v.images,name,()=>{if(view===v)requestPaint();}));
      const x=g.left+v.pin.x*g.scale,y=g.top+v.pin.y*g.scale;
      c.save();c.translate(x,y);
      c.strokeStyle='#fff5df';c.fillStyle='#d3511a';c.lineWidth=2.5;
      c.shadowColor='#18252b';c.shadowBlur=5;
      c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-3,-6,-13,-13,-13,-23);
      c.arc(0,-23,13,Math.PI,0);c.bezierCurveTo(13,-13,3,-6,0,0);c.closePath();c.fill();c.stroke();
      c.shadowBlur=0;c.fillStyle='#fff5df';c.beginPath();c.arc(0,-23,4,0,2*Math.PI);c.fill();c.restore();
      dialog.querySelector('.pin-map-scale').textContent=Math.round(64/g.scale*32)+' game units';
      dialog.querySelector('[data-pin-zoom="in"]').disabled=v.scale>=maxScale();
      dialog.querySelector('[data-pin-zoom="out"]').disabled=v.scale<=1;
    });
  }

  function maxScale() {
    // Bound magnification on mobile devices with high pixel density.
    const {w,h}=geometry(view);
    return Math.max(20,128/mapPixelRatio(w,h));
  }
  function placeCamera(x,y,scale) {
    view.x=clamp(x,discoveryWorld.x,discoveryWorld.x+discoveryWorld.w);
    view.y=clamp(y,discoveryWorld.y,discoveryWorld.y+discoveryWorld.h);
    view.scale=clamp(scale,1,maxScale());
    requestPaint();
  }
  function zoom(factor,x=0,y=0) {
    const v=view,next=clamp(v.scale*factor,1,maxScale());
    placeCamera(v.x+x/v.scale-x/next,v.y+y/v.scale-y/next,next);
  }
  function wire(v) {
    const canvas=v.canvas,points=new Map();
    const on=(type,fn,opts={})=>canvas.addEventListener(type,fn,{...opts,signal:v.abort.signal});
    const point=e=>{const box=canvas.getBoundingClientRect();return [e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2];};
    on('wheel',e=>{e.preventDefault();zoom(Math.exp(-Math.sign(e.deltaY)*.21),...point(e));},{passive:false});
    on('pointerdown',e=>{
      if(e.button!==0 || points.size>=2)return;
      points.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);
    });
    on('pointermove',e=>{
      const prev=points.get(e.pointerId);if(!prev)return;
      const now=point(e);
      if(points.size===2) {
        const other=[...points.values()].find(p=>p!==prev);
        const oldDistance=Math.hypot(prev[0]-other[0],prev[1]-other[1]);
        const distance=Math.hypot(now[0]-other[0],now[1]-other[1]);
        const from=[(prev[0]+other[0])/2,(prev[1]+other[1])/2];
        zoom(distance/Math.max(1,oldDistance),...from);
        placeCamera(v.x-(now[0]-prev[0])/(2*v.scale),v.y-(now[1]-prev[1])/(2*v.scale),v.scale);
      } else placeCamera(v.x-(now[0]-prev[0])/v.scale,v.y-(now[1]-prev[1])/v.scale,v.scale);
      points.set(e.pointerId,now);
    });
    for(const type of ['pointerup','pointercancel','lostpointercapture']) on(type,e=>points.delete(e.pointerId));
    on('keydown',e=>{
      const pan={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
      if(pan) placeCamera(v.x+pan[0]*60/v.scale,v.y+pan[1]*60/v.scale,v.scale);
      else if(['+','='].includes(e.key))zoom(1.6);
      else if(e.key==='-')zoom(1/1.6);
      else if(e.key==='Home')placeCamera(v.pin.x,v.pin.y,20);
      else return;
      e.preventDefault();
    });
  }
  function show(button,push=true) {
    const path=button.dataset.previewPath,pin=discoveryRecords().byId.get(path.split('/')[1]);
    if(!pin || view) return;
    const randy=pin.type==='Vehicle request' && /\(Randy's request\)/i.test(pin.name);
    const title=randy?pin.name.replace(/\s*\(Randy's request\)/i,''):pin.name;
    const missionCar=pin.id==='vehicle-request-013';
    const note=missionCar?'After Crosstown Traffic, wait for Randy’s message. In Clonin’ Keys, Makin’ Gs, check the east side of the ground-floor parking area at Hathaway Apartments.':
      pin.id==='vehicle-request-006'?'When Randy gives you his Waning Sands lead, check the garage on the right at the mansion on the southeastern tip.':
      pin.description?.replace(/\.\s*;\s*/g,'. ') || (randy?'A player reported this vehicle here. Check Randy’s current lead in the game for its spawn condition.':'A player recorded this map position without additional approach notes.');
    const style=path.split('/')[2]==='style'?styleById.get(path.split('/')[3]):null;
    const offer=styleOfferAtPin(style,pin);
    const region=missionCar?'Hathaway Apartments · Ocean Beach':[discoveryArea(pin) || 'Leonida',pin.service].filter(Boolean).join(' · ');
    dialog.innerHTML='<header class="pin-preview-head"><div><p class="kicker">'+esc(randy?'Randy’s vehicle request':pin.type)+'</p>'+
      '<h2 id="pin-preview-title">'+esc(title)+'</h2><p>'+esc(region)+'</p></div>'+
      '<button type="button" class="pin-preview-close" data-pin-close aria-label="Close map preview" autofocus>×</button></header>'+
      '<div class="pin-preview-body"><div class="pin-map-stage"><canvas tabindex="0" role="region" aria-label="Location map. Use the arrow keys to pan, plus or minus to zoom, and Home to centre the pin."></canvas>'+
      '<span class="pin-map-north" aria-hidden="true">↑ N</span><div class="pin-map-tools"><button type="button" data-pin-zoom="in" aria-label="Zoom in">+</button><button type="button" data-pin-zoom="out" aria-label="Zoom out">−</button>'+
      '<button type="button" data-pin-zoom="centre" aria-label="Centre on location">'+icon('recenter')+'</button></div><span class="pin-map-scale" aria-hidden="true"></span></div>'+
      '<section class="pin-map-notes" aria-label="Location details">'+(offer?'<p class="pin-map-item">'+esc(styleTitle(style))+' · '+esc(offer.price)+(offer.precise?'':' · Availability at this branch unconfirmed')+'</p>':'')+
      '<p>'+esc(note)+'</p><dl><dt>Map X / Y</dt><dd>'+pin.x+' / '+pin.y+'</dd><dt>Game X / Y</dt><dd>'+discoveryNumber(pin.x*32-16384)+' / '+discoveryNumber(16384-pin.y*32)+'</dd></dl>'+
      (pin.shot?'<figure><img decoding="async" src="'+esc(discoveryCaptureBase+encodeURIComponent(pin.shot))+'" alt="'+esc(title)+' location capture"><figcaption>Gameplay photograph at this pin</figcaption></figure>':'')+
      '<p class="pin-map-status">Community-reported position'+(pin.confidence==='unverified'?' · unverified':'')+'</p>'+
      '<a class="button" href="'+esc(path)+'" data-pin-atlas>Open full map '+icon('waypoint')+'</a></section></div>';
    const canvas=dialog.querySelector('canvas'),previous=positions.get(pin.id);
    const v=view={pin,path,button,url:location.href,canvas,ctx:canvas.getContext('2d'),abort:new AbortController(),
      x:previous?.x??pin.x,y:previous?.y??pin.y,scale:previous?.scale??20,images:new Map(),overview:new Image(),frame:0};
    if(push) history.pushState({...history.state,companionPin:path},'',location.href);
    dialog.showModal();wire(v);
    v.resize=new ResizeObserver(requestPaint);v.resize.observe(canvas);
    v.overview.onload=()=>{if(v===view)requestPaint();};
    v.overview.src=ASSETS+'discovery/overview.webp';
    const capture=dialog.querySelector('figure img');
    if(capture)capture.onerror=()=>{capture.hidden=true;dialog.querySelector('figcaption').textContent='Photograph unavailable on this device.';};
    requestPaint();
  }

  function finish() {
    const v=view;if(!v)return;
    v.resize.disconnect();v.abort.abort();cancelAnimationFrame(v.frame);
    positions.delete(v.pin.id);positions.set(v.pin.id,{x:v.x,y:v.y,scale:v.scale});
    if(positions.size>24) positions.delete(positions.keys().next().value);
    view=null;dialog.close();dialog.replaceChildren();
    if(v.button.isConnected)v.button.focus({preventScroll:true});
    if(v.toAtlas){closeUtility();navigate(v.path);}
  }
  function close(toAtlas=false) {
    if(!view || view.closing) return;
    view.toAtlas=toAtlas;view.closing=true;
    if(history.state?.companionPin===view.path) history.back();
    else finish();
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  dialog.addEventListener('keydown',event=>{
    event.stopPropagation();
    if(event.key==='Escape'){event.preventDefault();close();}
  });
  dialog.addEventListener('click',event=>{
    if(event.target.closest('[data-pin-close]')) close();
    if(event.target.closest('[data-pin-atlas]') && !event.metaKey && !event.ctrlKey && !event.shiftKey) {
      event.preventDefault();close(true);
    }
    const action=event.target.closest('[data-pin-zoom]')?.dataset.pinZoom;
    if(action==='centre')placeCamera(view.pin.x,view.pin.y,20);
    else if(action)zoom(action==='in'?1.6:1/1.6);
    if(event.target===dialog) {
      const r=dialog.getBoundingClientRect();
      if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom)close();
    }
  });
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-preview-path]');
    if(button)show(button);
  });
  window.addEventListener('popstate',event=>{
    if(view) {
      const sameOriginPage=location.href===view.url;
      if(sameOriginPage) event.stopImmediatePropagation();
      finish();
    } else if(event.state?.companionPin) {
      const buttons=[...document.querySelectorAll('[data-preview-path]')];
      const button=buttons.find(b=>b.dataset.previewPath===event.state.companionPin && b.getClientRects().length);
      if(button){event.stopImmediatePropagation();show(button,false);}
    }
  },true);
})();

;
const friendEndpoint = 'https://leonida-life-friends.paulmartinmcneill.workers.dev/card';
const friendToken = /^[A-Za-z0-9_-]{43}$/;
const friendGroups = {missions:'Missions',objectives:'Mission objectives',steps:'Guide steps',finds:'Map finds',scans:'Vehicle scans'};
const friendStorage = () => 'leonida-friends-v1:'+STATE_KEY;
const friendBook = key => JSON.parse(localStorage.getItem(key) || '{"contacts":[]}');
const writeFriendBook = (key,book) => localStorage.setItem(key,JSON.stringify(book));
const friendBytes = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
let friendCatalogue;
const friendSyncTimers = new Map();
const friendJobs = new Map();

function catalogueForFriends() {
  if(friendCatalogue)return friendCatalogue;
  const groups=Object.fromEntries(Object.keys(friendGroups).map(k=>[k,new Map()]));
  for(const m of missions){
    groups.missions.set(m.id,{label:m.title,guard:m});
    for(const [i,obj] of objectiveRows(m).entries())
      groups.objectives.set(m.id+'/'+i,{label:m.title+' · '+obj.label,guard:m});
  }
  for(const g of companionGuides)for(const s of g.steps)
    groups.steps.set(g.id+'/'+s.id,{label:g.title+' · '+(s.title || s.body),guard:g});
  for(const p of discoveryRecords().rows)groups.finds.set(p.id,{label:p.name,mapKind:p.kind});
  for(const [id,name] of communityReference.vehicles)groups.scans.set(String(id),{label:typeof name==='string'?name:String(id)});
  friendCatalogue=groups;return groups;
}
function myFriendCard(name) {
  const card={name,missions:[],objectives:[],steps:[],finds:[...state.discoveryFound],scans:state.vehicleScans.map(String)};
  for(const m of missions){
    const rows=objectiveRows(m), ticks=new Set(state.missionObjectives[m.id] || []);
    rows.forEach((r,i)=>{if(ticks.has(r.key))card.objectives.push(m.id+'/'+i);});
    const guide=m.guide && findItem('guide',m.guide);
    if((rows.length && rows.every(r=>ticks.has(r.key))) || (guide?.steps.length && readProgress(guide).done===guide.steps.length) ||
       state.queue.some(s=>s.key===itemKey(m) && s.done))card.missions.push(m.id);
  }
  for(const g of companionGuides)for(const id of recordFor(g).steps)card.steps.push(g.id+'/'+id);
  for(const key of Object.keys(friendGroups))card[key]=[...new Set(card[key])].sort();
  return card;
}
async function friendRequest(method,token,card) {
  const res=await fetch(friendEndpoint,{method,credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',
    headers:{Authorization:'Bearer '+token,...(card?{'Content-Type':'application/json'}:{})},body:card?JSON.stringify(card):undefined,
    signal:AbortSignal.timeout(15000)});
  if(!res.ok){
    const error=Error(res.status===404?'This friend code is unavailable. Ask for a current code.':res.status===429?'Too many requests. Try again in a minute.':'The progress service could not save or load this card. Try again.');
    error.status=res.status;throw error;
  }
  return res.json();
}
function serializeFriendJob(key,fn) {
  const previous=friendJobs.get(key) || Promise.resolve();
  const job=previous.catch(()=>{}).then(fn);
  friendJobs.set(key,job);
  job.finally(()=>{if(friendJobs.get(key)===job)friendJobs.delete(key);}).catch(()=>{});
  return job;
}
function publishFriendCard(key,owner,card) {
  return serializeFriendJob(key,async()=>{
    const book=friendBook(key);
    if(book.sharing?.owner!==owner)return;
    const digest=friendBytes(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(card)))));
    if(digest===book.sharing.digest && Date.now()-book.sharing.sent<86400000)return;
    const revision=Math.max(Date.now(),(book.sharing.sent || 0)+1);
    await friendRequest('PUT',book.sharing.owner,{...card,revision});
    const fresh=friendBook(key);
    if(fresh.sharing?.owner===book.sharing.owner){
      Object.assign(fresh.sharing,{sent:revision,digest});writeFriendBook(key,fresh);
    }
  });
}
function scheduleFriendSync(){
  const key=friendStorage(),sharing=friendBook(key).sharing;
  if(!sharing)return;
  // A player can leave this playthrough before the delayed write runs.
  const card=myFriendCard(sharing.name);
  clearTimeout(friendSyncTimers.get(key));
  friendSyncTimers.set(key,setTimeout(()=>{
    friendSyncTimers.delete(key);
    publishFriendCard(key,sharing.owner,card).catch(()=>{});
  },900));
}
document.addEventListener('life-saved',scheduleFriendSync);
window.addEventListener('online',scheduleFriendSync);
window.addEventListener('pageshow',scheduleFriendSync);

function renderFriends() {
  const key=friendStorage(),book=friendBook(key),sharing=book.sharing;
  const fromHash=location.hash.split('/')[1] || '';
  const selected=book.contacts.find(c=>c.code===book.selected) || book.contacts[0];
  main.innerHTML='<section class="page-shell crew-page">'+pageHeading('MY SESSION','Friends','Compare the missions, checklist steps and map finds you each mark in Leonida Life.')+
    '<div class="crew-tools"><section><h2>Your friend code</h2>'+
    (sharing?'<p>Sharing as <strong>'+esc(sharing.name)+'</strong>. Anyone with this code can see your recorded progress.</p><label>Share this code<input readonly class="crew-code" value="'+esc(sharing.code)+'"></label><div class="crew-actions"><button data-crew="share">Share code</button><button data-crew="stop">Stop sharing</button></div>':
    '<p>Choose a display name to share your progress. Notes, email and saved routes stay private.</p><form data-crew-form="start"><label>Display name<input name="name" required maxlength="48" autocomplete="off"></label><button>Start sharing</button></form>')+
    '</section><section><h2>Add a friend</h2><form data-crew-form="add"><label>Their code or invite link<input name="invite" required maxlength="320" value="'+esc(friendToken.test(fromHash)?fromHash:'')+'" autocomplete="off" autocapitalize="none" spellcheck="false"></label><button>Add friend</button></form><p>Exchange codes so you can both see each other’s progress.</p></section></div>'+
    '<p class="crew-status" role="status"></p><section class="crew-compare"><h2>Compare playthroughs</h2>'+
    (!selected?'<p>Your first comparison appears here when you add a friend.</p>':
    '<label>Friend<select class="crew-select">'+book.contacts.map(c=>'<option value="'+esc(c.code)+'" '+(selected.code===c.code?'selected':'')+'>'+esc(c.card.name)+'</option>').join('')+'</select></label><div class="crew-actions"><button data-crew="refresh">Refresh progress</button><button data-crew="remove">Remove friend</button></div><div class="crew-results"></div>')+'</section></section>';
  const panel=main.querySelector('.crew-page'),status=panel.querySelector('[role=status]');
  const message=s=>{if(panel.isConnected)status.textContent=s;};
  const repaint=s=>{if(panel.isConnected){renderFriends();main.querySelector('.crew-status').textContent=s;}};
  async function loadContact(code){
    const card=await friendRequest('GET',code);
    if(typeof card.name!=='string' || !Object.keys(friendGroups).every(g=>Array.isArray(card[g])))throw Error('Unrecognized progress card.');
    const current=friendBook(key);
    if(current.sharing?.code===code)throw Error('This is your own code. Paste your friend’s code here.');
    const existing=current.contacts.find(c=>c.code===code);
    if(existing)existing.card=card;else current.contacts.push({code,card});
    current.selected=code;writeFriendBook(key,current);
  }
  async function perform(button,fn){
    button.disabled=true;
    try{await fn();}catch(e){message(e instanceof TypeError?'Could not connect. Check your connection and try again.':e.message);}
    finally{button.disabled=false;}
  }
  panel.onsubmit=e=>{
    e.preventDefault();const form=e.target;
    perform(form.querySelector('button'),async()=>{
      if(form.dataset.crewForm==='start'){
        const name=form.elements.name.value.trim();if(!name)throw Error('Enter a display name.');
        const owner=friendBytes(crypto.getRandomValues(new Uint8Array(32)));
        const code=friendBytes(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(owner))));
        const current=friendBook(key);current.sharing={name,owner,code};writeFriendBook(key,current);
        try{await publishFriendCard(key,owner,myFriendCard(name));}catch(e){const latest=friendBook(key);if(latest.sharing?.owner===owner){delete latest.sharing;writeFriendBook(key,latest);}throw e;}
        repaint('Your progress is ready to share.');
      }else{
        let code=form.elements.invite.value.trim();
        if(code.includes('#friends/'))code=code.split('#friends/').pop();
        if(!friendToken.test(code))throw Error('Paste the full friend code or invitation link.');
        if(code===sharing?.code)throw Error('This is your own code. Paste your friend’s code here.');
        await loadContact(code);repaint('Friend added. Their shared progress is shown below.');
      }
    });
  };
  panel.onclick=e=>{
    const btn=e.target.closest('[data-crew]');if(!btn)return;
    perform(btn,async()=>{
      const action=btn.dataset.crew;
      if(action==='share'){
        const url='https://paulmartinmcneill.com/projects/leonida-life/play.html#friends/'+sharing.code;
        if(navigator.share){try{await navigator.share({title:'Leonida Life friend invite',url});}catch(e){if(e.name!=='AbortError')throw e;}}
        else {try{await navigator.clipboard.writeText(url);message('Invite link copied.');}catch{panel.querySelector('.crew-code').select();message('Copy the selected code and send it to your friend.');}}
      }
      if(action==='stop'){
        await serializeFriendJob(key,async()=>{await friendRequest('DELETE',sharing.owner);const current=friendBook(key);if(current.sharing?.owner===sharing.owner){delete current.sharing;writeFriendBook(key,current);}});
        repaint('Sharing stopped. This code has expired.');
      }
      if(action==='remove'){const current=friendBook(key);current.contacts=current.contacts.filter(c=>c.code!==selected.code);writeFriendBook(key,current);repaint('Friend removed.');}
      if(action==='refresh'){await loadContact(selected.code);repaint('Latest shared progress loaded.');}
    });
  };
  if(selected){
    panel.querySelector('.crew-select').onchange=e=>{const current=friendBook(key);current.selected=e.target.value;writeFriendBook(key,current);renderFriends();};
    renderFriendComparison(panel.querySelector('.crew-results'),selected.card);
    friendRequest('GET',selected.code).then(card=>{
      if(!panel.isConnected || key!==friendStorage())return;
      const current=friendBook(key),contact=current.contacts.find(c=>c.code===selected.code);
      if(!contact || card.revision<=contact.card.revision)return;
      contact.card=card;writeFriendBook(key,current);
      renderFriendComparison(panel.querySelector('.crew-results'),card);
    }).catch(err=>{
      if(!panel.isConnected)return;
      if(err.status===404){
        const current=friendBook(key);current.contacts=current.contacts.filter(c=>c.code!==selected.code);writeFriendBook(key,current);
        repaint('This friend code is no longer shared. Ask for a new code.');
      }else message('Showing the last comparison saved on this device.');
    });
  }
}
function renderFriendComparison(target,other) {
  const mine=myFriendCard('You'),catalog=catalogueForFriends();
  const filters=[...target.querySelectorAll('.crew-filters select')].map(select=>select.value);
  const date=new Date(other.revision).toLocaleString();
  target.innerHTML='<p>Last shared '+esc(date)+'</p><table><thead><tr><th>Progress</th><th>You</th><th>'+esc(other.name)+'</th><th>Both</th></tr></thead><tbody>'+
    Object.entries(friendGroups).map(([id,label])=>{const yours=new Set(mine[id]);return '<tr><th>'+label+'</th><td>'+yours.size+'</td><td>'+other[id].length+'</td><td>'+other[id].filter(x=>yours.has(x)).length+'</td></tr>';}).join('')+
    '</tbody></table><div class="crew-filters"><label>Activity<select>'+Object.entries(friendGroups).map(([id,label])=>'<option value="'+id+'">'+label+'</option>').join('')+'</select></label>'+
    '<label>Show<select><option value="them">Only '+esc(other.name)+'</option><option value="me">Only you</option><option value="both">Both</option></select></label></div><div class="crew-items"></div>';
  const [group,which]=target.querySelectorAll('select'),items=target.querySelector('.crew-items');
  if(filters.length===2){group.value=filters[0];which.value=filters[1];}
  let limit=40;
  function paint(){
    const a=new Set(mine[group.value]),b=new Set(other[group.value]);
    const chosen=which.value==='me'?[...a].filter(x=>!b.has(x)):which.value==='them'?[...b].filter(x=>!a.has(x)):[...a].filter(x=>b.has(x));
    let hidden=0;const labels=[];
    for(const id of chosen){
      const row=catalog[group.value].get(id);if(!row)continue;
      if((row.guard && !allowed(row.guard,state)) || (row.mapKind && state.spoilers && !publicDiscoveryKinds.has(row.mapKind))){hidden++;continue;}
      labels.push(String(row.label));
    }
    labels.sort((a,b)=>a.localeCompare(b));
    items.innerHTML=(labels.length?'<ul>'+labels.slice(0,limit).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>':'<p>No visible entries in this comparison.</p>')+
      (hidden?'<p>'+hidden+' hidden by your spoiler settings.</p>':'')+(labels.length>limit?'<button type="button">Show more</button>':'');
    if(labels.length>limit)items.querySelector('button').onclick=()=>{limit+=40;paint();};
  }
  group.onchange=which.onchange=()=>{limit=40;paint();};paint();
}

;
const betaPlates = [{"id":"leonida-map-cover-art-poster-map","title":"Leonida Map & Cover Art Poster","variant":"map","group":"Maps","edition":"artwork","size":[2805,3840],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Leonida_Map_Poster.08ir77j-.26ny.jpg","sha256":"689554e17d8ce324f8d7c1bf213355c668ed990dbca113864694af07f3b4cc2d"},{"id":"jason-and-lucia-rooftop-with-logos-landscape","title":"Jason and Lucia Rooftop (With Logos)","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Rooftop_With_Logos_landscape.04l3xybfa4~6m.jpg","sha256":"5e5f5314dbb9e82139f10dbdaa865d2e8d37581c30817378113e23d52845224b"},{"id":"jason-and-lucia-rooftop-landscape","title":"Jason and Lucia Rooftop","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Rooftop_landscape.0c6p5do~-8~7..jpg","sha256":"73be5d427997f180c120c1a98d4ead6a131a671a0c94c66ddfe912199b58429a"},{"id":"jason-and-lucia-rooftop-phone","title":"Jason and Lucia Rooftop","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Rooftop_phone.0xvj_ahfbhpyd.jpg","sha256":"25e9424ceafbc324d9dc6b27e1f9cdb675af0ff8e0c3a0fceb29233930539da7"},{"id":"jason-and-lucia-lock-and-load-with-logos-landscape","title":"Jason and Lucia Lock and Load (With Logos)","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Lock_And_Load_With_Logos_landscape.13z.1pzvhq5dn.jpg","sha256":"86f7c609d3a06474e60f3f7b0727b1b78981ff659225c5077eb6d6ccaf451503"},{"id":"jason-and-lucia-lock-and-load-landscape","title":"Jason and Lucia Lock and Load","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Lock_And_Load_landscape.0l9s5w7ih9p~3.jpg","sha256":"70ff911e69ddd7464f59885b8dbf03a7cf0214170c0072f79c315255aad38784"},{"id":"jason-and-lucia-lock-and-load-phone","title":"Jason and Lucia Lock and Load","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Lock_And_Load_phone.0ie39e_.q3v2a.jpg","sha256":"1a83287dea979b4c3398424ab6b7d46941bf2df0e8c28dc035c01b172f1cdb91"},{"id":"the-album-cover-art-landscape","title":"The Album Cover Art","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/The_Album_Cover_Art_landscape.000ifb9a.j-gp.jpg","sha256":"8d95b54d55a05b2b6ec2762f9d2ad8561dee06bbe4a28d671c264ccadfd10511"},{"id":"jason-and-lucia-robbery-with-logo-landscape","title":"Jason and Lucia Robbery (With Logo)","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Robbery_With_Logo_landscape.0sjdgaq91u2yn.jpg","sha256":"d2f83c04c297860eb19e6d6979b72e974cc5d9e12705103f1c01f20badab24fa"},{"id":"jason-and-lucia-robbery-landscape","title":"Jason and Lucia Robbery","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Robbery_landscape.09c8a~do21h4p.jpg","sha256":"93b7d77f6e36d45b2c0f28cc502ce1113f7b44bb623819ffb0e416c4b9d60615"},{"id":"jason-and-lucia-robbery-phone","title":"Jason and Lucia Robbery","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Robbery_phone.17u-34gj0wjex.jpg","sha256":"47456c3d74fd0dc67ca491ad18bc60c2ccf624d77d1fb4bb776bde966f5184c3"},{"id":"official-cover-art-landscape","title":"Official Cover Art","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Official_Cover_Art_landscape.12.uu2irr.2_a.jpg","sha256":"e2e213e7f5163a188cc8430005e02e2b86c397c99b088ae2895e142abcd3ef79"},{"id":"official-cover-art-phone","title":"Official Cover Art","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Official_Cover_Art_phone.0ufu1o6l.ijdb.jpg","sha256":"cd2eab92e005ea1b08793284f0a9b2bdffd848028844ba18783a8446aebd07e9"},{"id":"jason-and-lucia-beach-with-logos-landscape","title":"Jason and Lucia Beach (With Logos)","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Beach_With_Logos_landscape.0-pt.f1zv6g5j.jpg","sha256":"acc1085944b8e3fb75597f4004bc40c552ae6e86c4fdbc694c57a5da6985f881"},{"id":"jason-and-lucia-beach-landscape","title":"Jason and Lucia Beach","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Beach_landscape.0419q._86ukpt.jpg","sha256":"cb6ead2b6ba6f9b3041384f7b94db9133715decf6887130b18ca745d79526c6a"},{"id":"jason-and-lucia-beach-phone","title":"Jason and Lucia Beach","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Beach_phone.0_stuhzopjvgo.jpg","sha256":"048dcec5e0285cd58a09ffbf969177819ccedd5b8edff8c0e4fb58adad029e22"},{"id":"jason-and-lucia-02-with-logos-landscape","title":"Jason and Lucia 02 (With Logos)","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_02_With_Logos_landscape.06dxl36hnr3~4.jpg","sha256":"a3823c3c9da04fb1441a76960c39c08441e6e926f6664876611fb934d74dd6fd"},{"id":"jason-and-lucia-02-landscape","title":"Jason and Lucia 02","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_02_landscape.0cosv-uzbpt91.jpg","sha256":"f90ef8611677397e9b989c28d41dfa8d542fcce577d339c0a3beab3bc78830cf"},{"id":"jason-and-lucia-02-phone","title":"Jason and Lucia 02","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_02_phone_B.05ardai.7063o.jpg","sha256":"0d08ddbbf7eeab95d679bc679a485cd777d80a5cdf86b0e8c5645da42ce05215"},{"id":"jason-and-lucia-01-with-logos-landscape","title":"Jason and Lucia 01 (With Logos)","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_01_With_Logos_landscape.04a3h9o2l4tmn.jpg","sha256":"2dff304ba88ba87d5b770fe4c59caa728fdadeae37c79a3a4ac702477782e455"},{"id":"jason-and-lucia-01-landscape","title":"Jason and Lucia 01","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_01_landscape.12x2gvspcm_3m.jpg","sha256":"613da4597a6c63da703fd3bc5c82a4ba606d4dc03739ed77fe0b7317d6adc4ab"},{"id":"jason-and-lucia-01-phone","title":"Jason and Lucia 01","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_01_phone.16wvfdwd_p8f0.jpg","sha256":"c9027af3fe603210eec2aa229c71787992009d54598c3fc430f2721aff5cf1e7"},{"id":"jason-and-lucia-motel-landscape","title":"Jason and Lucia Motel","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Motel_landscape.08edvuwtm-20v.jpg","sha256":"db46ccf7629cb52113d699cc1f8f5efa379b249ee2e82ae9103fbf5b03db6dca"},{"id":"jason-and-lucia-motel-phone","title":"Jason and Lucia Motel","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Jason_and_Lucia_Motel_phone.06-dpvw7ja6mj.jpg","sha256":"e28f656790351088df1a6a6d19a7bd461990017d931906f15e96cede64e0ac2d"},{"id":"cal-hampton-landscape","title":"Cal Hampton","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Cal_Hampton_landscape.17k7bnt3myg.2.jpg","sha256":"f833d68e8916e9d423bbb512e519f3be2278a08dcbf0ab507d88f6f085b14d84"},{"id":"cal-hampton-phone","title":"Cal Hampton","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Cal_Hampton_phone.0phbjn0pxhjdv.jpg","sha256":"46bd22b1623e2f12e016b7901aebf2d68b688cdf956978591e96d407b44a720c"},{"id":"boobie-ike-landscape","title":"Boobie Ike","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Boobie_Ike_landscape.0ldnbn87k-8mq.jpg","sha256":"dfd30edf1e47fb2b248eb6350da4d45873127db3f2cd7a232f667987bde2ac85"},{"id":"boobie-ike-phone","title":"Boobie Ike","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Boobie_Ike_phone.03yyy23tn2-z~.jpg","sha256":"22260f7150615637d455fc7b91bac9ea67492a10c3401bc312bc9efc41280b4e"},{"id":"dre-quan-priest-landscape","title":"Dre'Quan Priest","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/DreQuan_Priest_landscape.0_b7hszyze6cy.jpg","sha256":"b8b5f7dcfc39af94a43495154d2a4aad27b72207443d2ee45e64ee6dd2a51018"},{"id":"dre-quan-priest-phone","title":"Dre'Quan Priest","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/DreQuan_Priest_phone.003sj-0bd6.ug.jpg","sha256":"b5d0b1b8daed520ffa78864f8e85937e8d8e6dda729049eefac63e882dca7793"},{"id":"real-dimez-landscape","title":"Real Dimez","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Real_Dimez_landscape.0637akp_a5a_q.jpg","sha256":"176732220cb815d3e0bbda6e88698b91935f902d08b31719b07e95a7cd8574dd"},{"id":"real-dimez-phone","title":"Real Dimez","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Real_Dimez_phone.12tkoe_bos_9m.jpg","sha256":"ec0d52f62ffe46615abdf78bca853fcfc51c251b42db1715c57d1354d12f6b0e"},{"id":"raul-bautista-landscape","title":"Raul Bautista","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Raul_Bautista_landscape.11_3hd0fr69~j.jpg","sha256":"164bb35b2380fd155babccfe30010fb5b1fd782185d25c024c840c51157d4b8d"},{"id":"raul-bautista-phone","title":"Raul Bautista","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Raul_Bautista_phone.00y6zluvo8x5t.jpg","sha256":"c40d05926611e5e4d9bc82515d9ff95eaeb094d258579c407d959ea56bbc21c2"},{"id":"brian-heder-landscape","title":"Brian Heder","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Brian_Heder_landscape.0a-egj5b8yo1q.jpg","sha256":"166cbdcdbf859b8f147cd1c8650261024a5af11a6a901f60e5c66cfcbe6345e4"},{"id":"brian-heder-phone","title":"Brian Heder","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Brian_Heder_phone.01h8mp2helcq..jpg","sha256":"da3e4c829537414a7942c8501ab5dd09918aabe9ef4da15361f41ff902047286"},{"id":"vice-city-postcard-landscape","title":"Vice City Postcard","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Vice_City_Postcard_landscape.0v2njmlk2n-qm.jpg","sha256":"22dfcf80d515e79426e3564003ceffc47d39c074cdc2321374bf7f8c9eb6119a"},{"id":"vice-city-postcard-phone","title":"Vice City Postcard","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Vice_City_Postcard_phone.0s0gk7s4jw1l7.jpg","sha256":"3680e3219c6f98fafdb344a91d72910090f92be982f6b09d7e8885d42850f7bf"},{"id":"leonida-keys-postcard-landscape","title":"Leonida Keys Postcard","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Leonida_Keys_Postcard_landscape.05oezf2h--~ed.jpg","sha256":"212f7e080b885b83899e463e669c962bf3a9899707b1d5ba6b0f019e1732dbef"},{"id":"leonida-keys-postcard-phone","title":"Leonida Keys Postcard","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Leonida_Keys_Postcard_phone.0v9d~fcsd78is.jpg","sha256":"15eab1e5bd09e1245c249f46ac744ddbc29ecfd57ddacb8a3ad1d495069fd278"},{"id":"port-gellhorn-postcard-landscape","title":"Port Gellhorn Postcard","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Port_Gellhorn_Postcard_landscape.176c2o75nmcr8.jpg","sha256":"d3f04f3a7974d4809533d9f766c6dba196042a33ea989dd989b7467aa200bbc5"},{"id":"port-gellhorn-postcard-phone","title":"Port Gellhorn Postcard","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Port_Gellhorn_Postcard_phone.0tu6jtext22g2.jpg","sha256":"f82bda66b4e1924fb684d6a2610d84b713897550de67590bd275d85b6f2d2f4f"},{"id":"ambrosia-postcard-landscape","title":"Ambrosia Postcard","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Ambrosia_Postcard_landscape.0gd~9a41ia-rt.jpg","sha256":"be66e0e25fa6b8344b5605cca4af2986a62c44fab7a7ee947c5047521f131378"},{"id":"ambrosia-postcard-phone","title":"Ambrosia Postcard","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Ambrosia_Postcard_phone.0mfggo2i8ch~q.jpg","sha256":"6037858d9516db9d162933608df0b66bd2d961d3615bc49e0eb8d32e7d8dabff"},{"id":"grassrivers-postcard-landscape","title":"Grassrivers Postcard","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Grassrivers_Postcard_landscape.15-10i39nhex2.jpg","sha256":"d1ab3ca7f3a42d5b1bd57fde791b4f73ed3b889bd5349c79db69f749deb2893f"},{"id":"grassrivers-postcard-phone","title":"Grassrivers Postcard","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Grassrivers_Postcard_phone.0atno.f2ul8v2.jpg","sha256":"8c3b6d8db580cd23100999780dd6c11ff3499824ab4c2a7eb93d4353e9ca9210"},{"id":"mount-kalaga-national-park-postcard-landscape","title":"Mount Kalaga National Park Postcard","variant":"landscape","group":"Wallpapers","edition":"artwork","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Mount_Kalaga_National_Park_Postcard_landscape.0c1cb4ocq16n3.jpg","sha256":"e7dd736f699de4a7fffbc4cdad07f9402a7d95db45dfc243481ad33b8ce4fba8"},{"id":"mount-kalaga-national-park-postcard-phone","title":"Mount Kalaga National Park Postcard","variant":"phone","group":"Wallpapers","edition":"artwork","size":[1152,2560],"source":"https://www.rockstargames.com/VI/media/artwork-wallpapers","original":"https://www.rockstargames.com/VI/_next/static/media/Mount_Kalaga_National_Park_Postcard_phone.0ptlsg7.zmd5f.jpg","sha256":"4fbaac1096bfa010a856bb21770a8ae51ecb3a1897ad4457bd812d81e4a385eb"},{"id":"vice-city-style-01-1","title":"Vice City Style 01","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_VICE_CITY_STYLE_01.0.u1gt~99yzks.jpg","sha256":"c255874fee509eae0baa6f546861e483ec0b32efbfe8d013ec36888013d923c9"},{"id":"vice-city-style-02-1","title":"Vice City Style 02","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_VICE_CITY_STYLE_02.0c-r4s-x7srt5.jpg","sha256":"079fae77a5f2ad90a6a6756a7490b769aaab631bc384fb4c8dd6daed5b1c68d1"},{"id":"vice-city-style-03-1","title":"Vice City Style 03","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_VICE_CITY_STYLE_03.08.sic8sgqk4u.jpg","sha256":"b6c5e09df38080d87c314f382c86799f0929d6ea61b026304ad631c5a3b62d04"},{"id":"vice-city-style-04-1","title":"Vice City Style 04","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_VICE_CITY_STYLE_04.1572kk.expq-n.jpg","sha256":"5ac0352c439184b3da9338a0f8488f875abccd63dd696dacff4b3e80f94b3443"},{"id":"vice-city-style-05-1","title":"Vice City Style 05","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_VICE_CITY_STYLE_05.0img~prrjg.bc.jpg","sha256":"03d42f0b85cc37ce5da2936805f1882add36336f5a8a273fa69409886da509c8"},{"id":"sara-s-unisex-salon-01-1","title":"Sara’s Unisex Salon 01","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_SARAS_SALON_01.0gn7dwlvcgz17.jpg","sha256":"beecccd2ccdedc1f46029847e73a73084225c49f803446c1b680c986c330325b"},{"id":"sara-s-unisex-salon-02-1","title":"Sara’s Unisex Salon 02","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_SARAS_SALON_02.170lw.lgxdghm.jpg","sha256":"90760c8b65a84b4c6b7ac2bbbfaca159814407b81f44bd1fbcd12ae4c6ab4da3"},{"id":"sara-s-unisex-salon-03-1","title":"Sara’s Unisex Salon 03","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_SARAS_SALON_03.0w1t10_u0yv~b.jpg","sha256":"ec97360173aca9fdbcdc7d8c28a58014b4b0337c311189d4447366208a250e53"},{"id":"stock-305-clothing-store-01-1","title":"Stock 305 Clothing Store 01","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_STOCK_305_01.0vuq0m5_1j-17.jpg","sha256":"1bf310c07a74be74553040b3ce853dea56f89459ecd12159320416934794d84b"},{"id":"stock-305-clothing-store-02-1","title":"Stock 305 Clothing Store 02","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_STOCK_305_02.0va5ldrhsejht.jpg","sha256":"6b034a143a5069ed2055b8435902f6e31975f569963e2f2f205d8fb7f9c109a5"},{"id":"stock-305-clothing-store-03-1","title":"Stock 305 Clothing Store 03","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_STOCK_305_03.00wltke54q_n0.jpg","sha256":"172c05a2429e444f5e54384fdf1bb22831f2d830dc358cc7f359dc6b54ac49e1"},{"id":"stock-305-clothing-store-04-1","title":"Stock 305 Clothing Store 04","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_STOCK_305_04.0ipze9~3u6eok.jpg","sha256":"104bfee4e606a2b42530e47d52b425a5ffb5d45b3a44e8a95f99905c21e03189"},{"id":"electric-fang-tattoo-01-1","title":"Electric Fang Tattoo 01","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_ELECTRIC_FANG_01.04tsytu7qp2b-.jpg","sha256":"e8b418e73972905830aab76ca0c02b14c881797c7c8d2d5c91332e63cc1b438c"},{"id":"electric-fang-tattoo-02-1","title":"Electric Fang Tattoo 02","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_ELECTRIC_FANG_02.0a0h59s0zvhgc.jpg","sha256":"7fe2c55a601079ece8e384b9ca315297043266fd86058c05691f31fada56d288"},{"id":"electric-fang-tattoo-03-1","title":"Electric Fang Tattoo 03","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_ELECTRIC_FANG_03.0wd4urd9xwy5..jpg","sha256":"24bc9d3ba8bb5b9c2adcb554da281c72221e91d216e3f05f68b5a7a2ee96c767"},{"id":"electric-fang-tattoo-04-1","title":"Electric Fang Tattoo 04","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_ELECTRIC_FANG_04.0p0qga4w7y5yl.jpg","sha256":"e107852bc4afa61f7ab4509e4a9048e3cc8160a9ece699ba44f0111c31765a9b"},{"id":"goodtime-gear-1","title":"Goodtime Gear","variant":"1","group":"Wardrobe","edition":"ultimate-edition","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/ULTIMATE_EDITION_GOODTIME_GEAR_01.0t7de8dow381q.jpg","sha256":"c4e8856ce3677bb99cc130ab795a8033a57f70b3d4cfceae40b0c2ac99ffd8ad"},{"id":"vintage-vice-city-outfits-and-hairstyles-01-1","title":"Vintage Vice City Outfits and Hairstyles 01","variant":"1","group":"Wardrobe","edition":"vintage-vice-city","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/VINTAGE_VICE_CITY_PACK_EXCLUSIVE_LOOKS_01.15zo0h-xdm91b.jpg","sha256":"2db03163cb93ad6b8dccb0244adbf79b573ede770b48ca1688db48b193902296"},{"id":"vintage-vice-city-outfits-and-hairstyles-02-1","title":"Vintage Vice City Outfits and Hairstyles 02","variant":"1","group":"Wardrobe","edition":"vintage-vice-city","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/VINTAGE_VICE_CITY_PACK_EXCLUSIVE_LOOKS_02.12udfnroe-lah.jpg","sha256":"163eaf69144eb40c26753ca33571a152a99937bf97fdab2974ee51ce17e82fe8"},{"id":"vintage-vice-city-outfits-and-hairstyles-03-1","title":"Vintage Vice City Outfits and Hairstyles 03","variant":"1","group":"Wardrobe","edition":"vintage-vice-city","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/VINTAGE_VICE_CITY_PACK_EXCLUSIVE_LOOKS_03.0au1tphsftqm5.jpg","sha256":"d4bb2c3b16bb5feaeaf67d0bd8febbf5a581544e6cd3fde910b2dfee17f77ac0"},{"id":"vintage-vice-city-outfits-and-hairstyles-04-1","title":"Vintage Vice City Outfits and Hairstyles 04","variant":"1","group":"Wardrobe","edition":"vintage-vice-city","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/VINTAGE_VICE_CITY_PACK_EXCLUSIVE_LOOKS_04.04mve901t8b.i.jpg","sha256":"bb90c07874aadb28d2cc08c568395b224589c7136d6458243db88b09c1111af0"},{"id":"vintage-vice-city-outfits-and-hairstyles-05-1","title":"Vintage Vice City Outfits and Hairstyles 05","variant":"1","group":"Wardrobe","edition":"vintage-vice-city","size":[2560,1440],"source":"https://www.rockstargames.com/VI/media/screenshots","original":"https://www.rockstargames.com/VI/_next/static/media/VINTAGE_VICE_CITY_PACK_EXCLUSIVE_LOOKS_05.01rxi8y_wrmf1.jpg","sha256":"385b27ff5cd0d737106cfc4a31a5bd04a216a22379dd4b360d133573c45e08ac"}];

;
// Mapheist export, CC BY 4.0. Local frame and pin matches by ELPABLO Studios.
const floridaPlaces = [
  {
    "id": "place-kaseya",
    "name": "Sahara Arena",
    "region": "vice-city",
    "place": "Kaseya Center, 601 Biscayne Blvd, Miami, FL 33132",
    "confidence": "community",
    "latitude": 25.78115,
    "longitude": -80.18788,
    "pin": "landmark-010",
    "photo": "kaseya-center"
  },
  {
    "id": "place-caribbean-club",
    "name": "The Rusty Anchor",
    "region": "leonida-keys",
    "place": "Caribbean Club, 104080 Overseas Highway, Key Largo, FL 33037",
    "confidence": "community",
    "latitude": 25.14507,
    "longitude": -80.39686,
    "pin": "food-and-drink-002"
  },
  {
    "id": "port-gellhorn-01",
    "name": "The Starlet Motel",
    "region": "port-gellhorn",
    "place": "Dixie Motel, 551666 Kings Road (US-1), Hilliard, FL 32046",
    "confidence": "community",
    "latitude": 30.68925,
    "longitude": -81.91612,
    "pin": "safehouse-003",
    "frame": "port-gellhorn-01"
  },
  {
    "id": "place-redneck-mud-park",
    "name": "Thrillbilly Mud Club",
    "region": "ambrosia",
    "place": "Redneck Mud Park, Charlotte County, Florida",
    "confidence": "community",
    "latitude": 26.95995,
    "longitude": -81.72231,
    "pin": "landmark-022"
  },
  {
    "id": "place-us-sugar",
    "name": "Allied Crystal",
    "region": "ambrosia",
    "place": "U.S. Sugar, South W C Owen Avenue, Clewiston, FL 33440",
    "confidence": "community",
    "latitude": 26.73639,
    "longitude": -80.9364,
    "pin": "landmark-025"
  },
  {
    "id": "place-e11even",
    "name": "NINE1NINE",
    "region": "vice-city",
    "place": "E11EVEN, 29 NE 11th Street, Miami, FL 33132",
    "confidence": "press",
    "latitude": 25.7838,
    "longitude": -80.195,
    "pin": "nightclub-001"
  },
  {
    "id": "place-everglades-city",
    "name": "Watson Bay",
    "region": "grassrivers",
    "place": "Everglades City, Florida",
    "confidence": "community",
    "latitude": 25.8584,
    "longitude": -81.3859
  },
  {
    "id": "vice-city-03",
    "name": "Hotel Valetta",
    "region": "vice-city",
    "place": "The Gates Hotel South Beach, 2360 Collins Ave, Miami Beach",
    "confidence": "community",
    "latitude": 25.79978,
    "longitude": -80.12796,
    "frame": "vice-city-03"
  },
  {
    "id": "leonida-keys-02",
    "name": "Old Florida",
    "region": "leonida-keys",
    "place": "Rain Barrel Village and Betsy the Lobster, 86700 Overseas Highway, Islamorada, FL 33036",
    "confidence": "community",
    "latitude": 24.95933,
    "longitude": -80.57124,
    "frame": "leonida-keys-02"
  },
  {
    "id": "mount-kalaga-06",
    "name": "Kayak and train",
    "region": "mount-kalaga-national-park",
    "place": "Hillman Bridge, 3646 205th Ln, Live Oak, FL 32060",
    "confidence": "community",
    "latitude": 30.38462,
    "longitude": -83.174635,
    "frame": "mount-kalaga-national-park-06"
  },
  {
    "id": "place-mia-airport",
    "name": "Vice City airport",
    "region": "vice-city",
    "place": "Miami International Airport, Miami",
    "confidence": "community",
    "latitude": 25.79565,
    "longitude": -80.28242
  },
  {
    "id": "place-wynwood",
    "name": "Stockyard",
    "region": "vice-city",
    "place": "Wynwood, Miami",
    "confidence": "community",
    "latitude": 25.7997,
    "longitude": -80.1993
  },
  {
    "id": "vice-city-01",
    "name": "The Vice City sign",
    "region": "vice-city",
    "place": "NW 67th Ave by the end of the Miami airport runways, FL 33122",
    "confidence": "community",
    "latitude": 25.8019,
    "longitude": -80.30538,
    "frame": "vice-city-01"
  },
  {
    "id": "place-w-south-beach",
    "name": "The W South Beach hotel",
    "region": "vice-city",
    "place": "W South Beach, 2201 Collins Avenue, Miami Beach",
    "confidence": "community",
    "latitude": 25.79738,
    "longitude": -80.12719
  },
  {
    "id": "vice-city-05",
    "name": "Vice Beach",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true,
    "frame": "vice-city-05"
  },
  {
    "id": "leonida-keys-04",
    "name": "Underwater",
    "region": "leonida-keys",
    "place": "",
    "confidence": "community",
    "sighting": true,
    "frame": "leonida-keys-04"
  },
  {
    "id": "leonida-keys-05",
    "name": "Sandbar party",
    "region": "leonida-keys",
    "place": "",
    "confidence": "community",
    "sighting": true,
    "frame": "leonida-keys-05"
  },
  {
    "id": "port-gellhorn-04",
    "name": "Delights strip club",
    "region": "port-gellhorn",
    "place": "Bambi’s Dollhouse, 2915 US-98 BUS, Panama City, FL 32401",
    "confidence": "community",
    "latitude": 30.15659,
    "longitude": -85.62197,
    "frame": "port-gellhorn-04"
  },
  {
    "id": "place-hanks-waffles",
    "name": "Hank’s Waffles",
    "region": "port-gellhorn",
    "place": "Waffle Shoppe, 536 Richard Jackson Blvd, Panama City Beach, FL 32407 (now Mr. Maine’s Pizzeria)",
    "confidence": "community",
    "latitude": 30.18589,
    "longitude": -85.81837
  },
  {
    "id": "ambrosia-01",
    "name": "Final Chapter MC",
    "region": "ambrosia",
    "place": "543 E Sugarland Hwy, Clewiston, FL 33440",
    "confidence": "community",
    "latitude": 26.7546,
    "longitude": -80.92635,
    "frame": "ambrosia-01"
  },
  {
    "id": "ambrosia-04",
    "name": "The view over Ambrosia",
    "region": "ambrosia",
    "place": "The cane fields and the U.S. Sugar refinery by Clewiston, Florida",
    "confidence": "community",
    "sighting": true,
    "frame": "ambrosia-04"
  },
  {
    "id": "grassrivers-01",
    "name": "Alligator hunt",
    "region": "grassrivers",
    "place": "",
    "confidence": "community",
    "sighting": true,
    "frame": "grassrivers-01"
  },
  {
    "id": "grassrivers-04",
    "name": "Swamp chase",
    "region": "grassrivers",
    "place": "",
    "confidence": "community",
    "sighting": true,
    "frame": "grassrivers-04"
  },
  {
    "id": "mount-kalaga-04",
    "name": "Mount Kalaga National Park",
    "region": "mount-kalaga-national-park",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-little-haiti",
    "name": "La Perle",
    "region": "vice-city",
    "place": "Little Haiti, Miami, Florida",
    "confidence": "community",
    "latitude": 25.8236,
    "longitude": -80.193
  },
  {
    "id": "vice-city-04",
    "name": "Two men from La Perle",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true,
    "frame": "vice-city-04"
  },
  {
    "id": "place-seven-mile",
    "name": "Seven Mile Bridge",
    "region": "leonida-keys",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-shark-valley",
    "name": "Shark Valley",
    "region": "grassrivers",
    "place": "Shark Valley Visitor Center, 36000 SW 8th St, Miami, FL 33194",
    "confidence": "community",
    "latitude": 25.75694,
    "longitude": -80.76538
  },
  {
    "id": "veh-squalo",
    "name": "The Shitzu Squalo",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "veh-ganado",
    "name": "The Vapid Ganado retro build",
    "region": "leonida-keys",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "veh-enduro",
    "name": "The Dinka Enduro",
    "region": "leonida-keys",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "veh-crest-kayak",
    "name": "The Crest kayak",
    "region": "leonida-keys",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-jason",
    "name": "Jason Duval",
    "region": "leonida-keys",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-cal",
    "name": "Cal Hampton",
    "region": "leonida-keys",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-brian",
    "name": "Brian Heder",
    "region": "leonida-keys",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-donnie",
    "name": "Donnie",
    "region": "leonida-keys",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-yasmani",
    "name": "Yasmani",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-lucia",
    "name": "Lucia Caminos",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-boobie",
    "name": "Boobie Ike",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-drequan",
    "name": "Dre'Quan Priest",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-dimez",
    "name": "Real Dimez",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-raul",
    "name": "Raul Bautista",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-detective",
    "name": "Captain Aldo Méndez",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "chr-phil",
    "name": "Phil Cassidy",
    "region": "vice-city",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "place-venetian-causeway",
    "name": "The Venetian Causeway",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-venetian-toll",
    "name": "The Venetian Causeway toll plaza",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-broward-jail",
    "name": "Leonida Penitentiary",
    "region": "vice-city",
    "place": "New River Correctional Institution, Raiford, Florida (by design)",
    "confidence": "community",
    "latitude": 30.0615,
    "longitude": -82.1779
  },
  {
    "id": "place-sandbar",
    "name": "The boat anchorage off Monument Island",
    "region": "vice-city",
    "place": "Monument Island, Biscayne Bay, Miami Beach",
    "confidence": "community",
    "latitude": 25.78601,
    "longitude": -80.14803
  },
  {
    "id": "place-us1-homestead",
    "name": "The road with the Angstipan billboard",
    "region": "vice-city",
    "place": "Prototype not found; the pin sits provisionally north of Vice City, where Broward is",
    "confidence": "community",
    "latitude": 26.0112,
    "longitude": -80.1495
  },
  {
    "id": "place-tresor-tower",
    "name": "The Trésor tower at the Fontainebleau",
    "region": "vice-city",
    "place": "Trésor Tower, 4401 Collins Avenue, Miami Beach",
    "confidence": "community",
    "latitude": 25.81652,
    "longitude": -80.12297
  },
  {
    "id": "place-wynwood-ways",
    "name": "The Wynwood Ways crossing",
    "region": "vice-city",
    "place": "NW 2nd Avenue at NW 25th Street, Wynwood, Miami",
    "confidence": "community",
    "latitude": 25.80058,
    "longitude": -80.19925
  },
  {
    "id": "place-gellhorn-pawn",
    "name": "The Pawn & Gun shop",
    "region": "port-gellhorn",
    "place": "6232 E Hwy 98, Panama City, FL 32404",
    "confidence": "community",
    "latitude": 30.11267,
    "longitude": -85.60159
  },
  {
    "id": "place-gellhorn-watkins",
    "name": "Watkins Auto Parts",
    "region": "port-gellhorn",
    "place": "2533 E Hwy 98, Panama City, FL 32401",
    "confidence": "community",
    "latitude": 30.15703,
    "longitude": -85.62635
  },
  {
    "id": "place-keys-pier",
    "name": "The dock and the tiki bar",
    "region": "leonida-keys",
    "place": "Jimmy Johnson’s Big Chill, Key Largo",
    "confidence": "community",
    "latitude": 25.14464,
    "longitude": -80.39811
  },
  {
    "id": "place-lummus",
    "name": "Lummus Park",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-muscle-beach",
    "name": "Muscle Beach",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-ocean-drive",
    "name": "Ocean Drive at night",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-portmiami",
    "name": "PortMiami",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-jason-house",
    "name": "Jason's house",
    "region": "leonida-keys",
    "place": "Garden Cove, North Key Largo, Florida Keys",
    "confidence": "community",
    "latitude": 25.17167,
    "longitude": -80.37804
  },
  {
    "id": "place-clewiston-town",
    "name": "Clewiston, Sugarland Highway",
    "region": "ambrosia",
    "place": "Clewiston, Florida",
    "confidence": "community",
    "latitude": 26.75403,
    "longitude": -80.95675
  },
  {
    "id": "place-twisted-tonic",
    "name": "Effluvia",
    "region": "vice-city",
    "place": "The Twisted Tonic, 723 Lincoln Lane North, Miami Beach",
    "confidence": "community",
    "latitude": 25.79139,
    "longitude": -80.13611
  },
  {
    "id": "place-macarthur-causeway",
    "name": "MacArthur Causeway",
    "region": "vice-city",
    "place": "MacArthur Causeway, Miami",
    "confidence": "community",
    "latitude": 25.7778,
    "longitude": -80.1645
  },
  {
    "id": "place-floridian",
    "name": "The Floridian on West Avenue",
    "region": "vice-city",
    "place": "The Floridian, 650 West Avenue, Miami Beach",
    "confidence": "community",
    "latitude": 25.77707,
    "longitude": -80.14217
  },
  {
    "id": "place-washington-ave",
    "name": "Sandeep Plaza",
    "region": "vice-city",
    "place": "Washington Avenue, Miami Beach",
    "confidence": "community",
    "latitude": 25.78314,
    "longitude": -80.13234
  },
  {
    "id": "place-north-venetian-drive",
    "name": "North Venetian Drive on Biscayne Island",
    "region": "vice-city",
    "place": "North Venetian Drive, Biscayne Island, Miami",
    "confidence": "community",
    "latitude": 25.79042,
    "longitude": -80.17608
  },
  {
    "id": "place-indian-creek",
    "name": "Star Island and the Flagler obelisk",
    "region": "vice-city",
    "place": "Star Island and Monument Island, Biscayne Bay, Miami Beach",
    "confidence": "community",
    "latitude": 25.77404,
    "longitude": -80.14889
  },
  {
    "id": "place-miami-river",
    "name": "The Miami River at the viaduct",
    "region": "vice-city",
    "place": "Miami River, Miami",
    "confidence": "community",
    "latitude": 25.7726,
    "longitude": -80.2003
  },
  {
    "id": "place-king-of-diamonds",
    "name": "Jack of Hearts",
    "region": "vice-city",
    "place": "King of Diamonds, Miami",
    "confidence": "community",
    "latitude": 25.9417,
    "longitude": -80.1926
  },
  {
    "id": "venue-only-raw",
    "name": "Only Raw Records",
    "region": "vice-city",
    "place": "Slip-N-Slide Records, Miami",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-41st-street",
    "name": "41st Street in Mid-Beach",
    "region": "vice-city",
    "place": "41st Street at Chase Avenue, Miami Beach",
    "confidence": "community",
    "latitude": 25.81365,
    "longitude": -80.13186
  },
  {
    "id": "place-bayside",
    "name": "Shoreline",
    "region": "vice-city",
    "place": "Bayside Marketplace, Miami",
    "confidence": "community",
    "latitude": 25.77745,
    "longitude": -80.18787
  },
  {
    "id": "place-jade-ocean",
    "name": "The Jade Ocean tower, the jump spot",
    "region": "vice-city",
    "place": "Jade Ocean, 17121 Collins Avenue, Sunny Isles Beach",
    "confidence": "community",
    "latitude": 25.93434,
    "longitude": -80.12102
  },
  {
    "id": "place-autodrome",
    "name": "The circuit race at the speedway",
    "region": "port-gellhorn",
    "place": "Homestead-Miami Speedway, Homestead",
    "confidence": "community",
    "latitude": 25.4497,
    "longitude": -80.408
  },
  {
    "id": "place-hialeah-strip",
    "name": "The Hialeah strip mall",
    "region": "vice-city",
    "place": "Hialeah and Little Havana, Miami",
    "confidence": "community",
    "latitude": 25.86668,
    "longitude": -80.30744
  },
  {
    "id": "place-belmar-condo",
    "name": "Boobie Ike’s apartment block, the Belmar condo",
    "region": "vice-city",
    "place": "Belmar Condo, Edgewater, Miami",
    "confidence": "community",
    "latitude": 25.7951,
    "longitude": -80.18774
  },
  {
    "id": "place-espanola-way",
    "name": "The Spanish block on Española Way",
    "region": "vice-city",
    "place": "Española Way, Miami Beach",
    "confidence": "community",
    "latitude": 25.78685,
    "longitude": -80.13189
  },
  {
    "id": "place-one-biscayne-tower",
    "name": "One Biscayne Tower and the elevated line",
    "region": "vice-city",
    "place": "One Biscayne Tower, 2 South Biscayne Boulevard, Miami",
    "confidence": "community",
    "latitude": 25.77393,
    "longitude": -80.18796
  },
  {
    "id": "place-edgewater-bayfront",
    "name": "The Edgewater towers over the bay",
    "region": "vice-city",
    "place": "Edgewater, North Bayshore Drive, Miami",
    "confidence": "community",
    "latitude": 25.79158,
    "longitude": -80.18624
  },
  {
    "id": "place-brickell-pooldeck",
    "name": "The rooftop pool deck in Brickell",
    "region": "vice-city",
    "place": "Brickell, the mouth of the Miami River",
    "confidence": "community",
    "latitude": 25.77056,
    "longitude": -80.18852
  },
  {
    "id": "place-skyviews-wheel",
    "name": "The observation wheel",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-i395-overpass",
    "name": "The I-395 overpass",
    "region": "vice-city",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "venue-stock-305",
    "name": "Stock 305",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-electric-fang",
    "name": "Electric Fang Tattoo",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-shore-court",
    "name": "The Shore Court garage",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-ptt-youngins",
    "name": "Kamar Devon Community Center",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-kingfishers-shacks",
    "name": "Fishing Shacks",
    "region": "grassrivers",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "venue-saras-salon",
    "name": "Sara’s Unisex Salon",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-rideout-customs",
    "name": "Rideout Customs",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-goodtime-gear",
    "name": "Goodtime Gear",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-wymans-world",
    "name": "Wyman’s World Auto Salvage Co.",
    "region": "grassrivers",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "venue-chacers",
    "name": "Chacey’s",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-paradise-garage",
    "name": "Paradise Garage",
    "region": "grassrivers",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-one-eyed-willies",
    "name": "One-Eyed Willie’s",
    "region": "ambrosia",
    "place": "",
    "confidence": "community",
    "sighting": true
  },
  {
    "id": "place-keys-welcome",
    "name": "The Welcome to The Keys sign",
    "region": "leonida-keys",
    "place": "The US 1 entrance to the Florida Keys, Key Largo",
    "confidence": "community",
    "latitude": 25.175,
    "longitude": -80.371
  },
  {
    "id": "place-seaquarium",
    "name": "The Vice City Oceanarium",
    "region": "vice-city",
    "place": "Miami Seaquarium, Virginia Key, Miami",
    "confidence": "community",
    "latitude": 25.7334,
    "longitude": -80.1662
  },
  {
    "id": "place-rickenbacker-road",
    "name": "The highway to the Vice City Oceanarium",
    "region": "vice-city",
    "place": "The Rickenbacker Causeway, Miami",
    "confidence": "community",
    "latitude": 25.7366,
    "longitude": -80.1675
  },
  {
    "id": "place-brians-marina",
    "name": "Brian's Marina",
    "region": "leonida-keys",
    "place": "The Marina Club at Blackwater Sound, Key Largo (GTA Wiki's reading)",
    "confidence": "community",
    "latitude": 25.14297,
    "longitude": -80.3987
  },
  {
    "id": "venue-la-cascara-motel",
    "name": "La Cascara Motel",
    "region": "port-gellhorn",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-brooks-boatworks",
    "name": "Brooks Boatworks",
    "region": "port-gellhorn",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-june-warehouse",
    "name": "June Warehouse",
    "region": "port-gellhorn",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "chr-kenton",
    "name": "Kenton",
    "region": "leonida-keys",
    "place": "",
    "confidence": "official",
    "sighting": true
  },
  {
    "id": "venue-exotic-animals-front",
    "name": "Exotic Animals Front",
    "region": "leonida-keys",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-slator-towing",
    "name": "Slator Towing Inc",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-nova-junkyard",
    "name": "Nova Auto Junkyard",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-lombank-ocean-beach",
    "name": "Lombank – Ocean Beach",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-biker-hideout",
    "name": "Biker Hideout",
    "region": "ambrosia",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-saber-shipping-yard",
    "name": "Saber Shipping Yard",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "veh-zombie-bobber",
    "name": "Western Searing Zombie Bobber",
    "region": "ambrosia",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "veh-bourbon-windsor",
    "name": "Buckingham Bourbon Windsor",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "veh-nightlight-schafer",
    "name": "Benefactor Nightlight Schafer",
    "region": "vice-city",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  },
  {
    "id": "venue-victoria-lee-jeweler",
    "name": "Victoria Lee Jeweler",
    "region": "port-gellhorn",
    "place": "",
    "confidence": "unverified",
    "sighting": true
  }
];

;
// Default console bindings from the credited play reports; the pictures depict inputs.
const controlSources = {
  grind:'https://grindcoast.com/gta-6-news/gta-6-hidden-controls-the-game-doesnt-explain',
  pc:'https://www.pcgamer.com/games/grand-theft-auto/15-hidden-gta-6-controls-and-features-you-should-know-about/',
  intel:'https://rockstarintel.com/30-hidden-gta-6-controls-and-secret-mechanics-you-probably-missed/',
  kotaku:'https://kotaku.com/here-are-some-super-useful-control-shortcuts-gta-6-doesnt-tell-you-about-2000759100',
};
const controlButtons = {
  exit:['Triangle','Y'],door:['Square','X'],rest:['Circle','B'],stick:['R3','RS'],
  trigger:['L2','LT'],left:['D-pad left','D-pad left'],right:['D-pad right','D-pad right'],up:['D-pad up','D-pad up'],
};
const consoleShortcuts = [
  {id:'idle-engine',title:'Leave the engine running',context:'Driving',note:'Use the exit button twice as you get out. The parked car keeps its engine and lights on.',inputs:[['Double-tap','exit']],tags:'park ignition headlights leave radio on',sources:['pc','kotaku']},
  {id:'radio-power',title:'Switch the car radio on or off',context:'Driving',note:'Use this while seated in a vehicle to toggle the music without opening the station selector.',inputs:[['Double-tap','left']],tags:'mute stereo silence music',sources:['pc','kotaku']},
  {id:'indicators',title:'Use the turn signals',context:'Driving',note:'Choose the direction of your turn while driving.',inputs:[['Indicate left','left'],['Indicate right','right']],tags:'indicators blinkers signal driving',sources:['pc','intel']},
  {id:'driver-door',title:'Swing open the driver’s door',context:'Driving',note:'Press the button from the driver’s seat to swing the door outward.',inputs:[['Tap','door']],tags:'car open driver door',sources:['pc','intel']},
  {id:'talk-from-car',title:'Talk from the driver’s seat',context:'Driving',note:'Pull up near a pedestrian and hold the directional button to bring up interaction options.',inputs:[['Hold','up']],tags:'greet talk locals interact window',sources:['pc']},
  {id:'road-rage',title:'Shout at another driver',context:'Driving',note:'Click the right stick while driving to trigger the road-rage interaction.',inputs:[['Click','stick']],tags:'road rage yell traffic',sources:['pc','kotaku']},
  {id:'boat-deck',title:'Walk on the deck while cruising',context:'Boating',note:'At the helm of a moving boat, use the exit input twice to leave the controls and walk on deck while the boat continues ahead.',inputs:[['Double-tap','exit']],tags:'deck boat helm cruise water',sources:['intel','kotaku']},
  {id:'inspect-first-person',title:'Read a sign in first person',context:'On foot',note:'Stand still near the sign. Keep the trigger held as you click the right stick to look around from the character’s viewpoint.',inputs:[['Hold','trigger'],['Then click','stick']],tags:'first person inspect poster look closer',sources:['pc','intel']},
  {id:'rest',title:'Lean against the scenery',context:'On foot',note:'Stand beside a wall or the edge of a dock. The nearby surface determines the resting pose.',inputs:[['Hold','rest']],tags:'rest lean relax sit waterfront',sources:['pc','intel']},
  {id:'headlights',title:'Cycle the headlights',context:'Driving',note:'Reports differ on the timing. PC Gamer describes one press and Kotaku describes two. Check for a change in the beams between attempts.',inputs:[['Try a tap or double-tap','rest']],tags:'headlights high beams light switch',sources:['pc','kotaku']},
];

function controllerArticle(control) {
  const panels=['PS5','Xbox Series X|S'].map((label,index)=>{
    const prefix=index?'xbox':'ps5';
    const inputs=control.inputs.map(([action,button])=>'<li><img width="54" height="54" alt="" src="'+
      ASSETS+'controller/'+prefix+'-'+button+'.webp"><span>'+esc(action)+'<strong>'+
      esc(controlButtons[button][index])+'</strong></span></li>').join('');
    return '<section><h2>'+label+'</h2><ul>'+inputs+'</ul></section>';
  });
  return '<p class="controller-note">'+esc(control.note)+'</p><div class="controller-panels">'+panels.join('')+
    '</div>'+catalogAnchor('#catalog/group/Console%20controls','All console controls','class="button"');
}
function cheatSequence(sequence,platform,active=-1) {
  const prefix=platform==='xbox'?'xbox':'ps5';
  return '<ol class="cheat-sequence" aria-label="Buttons in order">'+sequence.map((input,index)=>{
    const direction=input.toLowerCase();
    const file=direction==='down'?'up':direction;
    return '<li'+(index===active?' aria-current="step"':'')+'><small>'+String(index+1).padStart(2,'0')+'</small>'+
      '<img width="48" height="48" alt="" class="pad-'+direction+'" src="'+ASSETS+'controller/'+prefix+'-'+file+'.webp">'+
      '<strong>'+esc(input)+'</strong></li>';
  }).join('')+'</ol>';
}

function renderCheatCodes() {
  const all=collection.filter(row=>row.sequence);
  main.innerHTML='<section class="page-shell cheat-book">'+pageHeading('Story mode','Cheat codes',
    'Keep this open beside your controller. Read each row from left to right.')+
    '<div class="cheat-filters"><label>Find a cheat<input type="search" placeholder="Money, weather, a vehicle…" maxlength="100"></label>'+
    '<label>Controller<select name="controller"><option value="ps5">PlayStation 5</option><option value="xbox">Xbox Series X|S</option></select></label>'+
    '<label>GTA VI code<select name="code"></select></label></div><div class="cheat-reader"></div>'+
    '<p><a class="button" href="#classic-codes">San Andreas cheat book · PlayStation and PC</a></p></section>';
  const page=main.querySelector('.cheat-book'), reader=page.querySelector('.cheat-reader');
  const search=page.querySelector('input'), controller=page.querySelector('[name=controller]'), list=page.querySelector('[name=code]');
  let revealed=false, step=0;
  function choose() {
    const previous=list.value;
    const rows=all.filter(row=>(revealed||allowed(row,state)) && normalise(row.title).includes(normalise(search.value)));
    list.innerHTML=rows.map(row=>'<option value="'+esc(row.id)+'">'+esc(row.title)+'</option>').join('');
    if(rows.some(row=>row.id===previous))list.value=previous;
    list.disabled=!rows.length; step=0;paint();
  }
  function paint() {
    const item=all.find(row=>row.id===list.value);
    if(!item){
      reader.innerHTML=!revealed && all.some(row=>!allowed(row,state))?
        '<p>Your spoiler settings hide Chapter 5 codes.</p><button class="button" data-cheat="reveal">Show story codes for this visit</button>':
        '<p role="status">No matching codes. Try a different search.</p>';
      return;
    }
    const xbox=controller.value==='xbox', seq=item.sequence;
    reader.innerHTML='<article><h2>'+esc(item.title)+'</h2><p>'+esc(item.summary)+'</p>'+
      '<p>Open the phone with D-pad Up. Hold <kbd>'+(xbox?'LB':'L1')+'</kbd> and press <kbd>'+(xbox?'RB':'R1')+'</kbd>, then enter the sequence.</p>'+
      cheatSequence(seq,controller.value,step)+
      '<p class="cheat-progress" aria-live="polite">'+(step<seq.length?'Step '+(step+1)+' of '+seq.length+' · '+esc(seq[step]):'Sequence complete')+'</p>'+
      '<div class="cheat-actions"><button class="button" data-cheat="previous" '+(!step?'disabled':'')+'>Previous</button>'+
      '<button class="button primary" data-cheat="'+(step===seq.length?'restart':'next')+'">'+(step===seq.length?'Start again':'Next input')+'</button></div></article>';
  }
  page.addEventListener('click',event=>{
    const action=event.target.closest('[data-cheat]')?.dataset.cheat;if(!action)return;
    if(action==='reveal'){revealed=true;choose();return;}
    step=action==='restart'?0:step+(action==='next'?1:-1);paint();
    const target=reader.querySelector('[data-cheat="'+action+'"]:not(:disabled)')||reader.querySelector('.primary');
    target?.focus({preventScroll:true});
  });
  search.oninput=choose; list.onchange=()=>{step=0;paint();}; controller.onchange=paint; choose();
}

;
const studyAngles = [
  ['three-quarter','Three-quarter'],['front','Front'],['rear','Rear'],['side-left','Left side'],['side-right','Right side'],
];
const carStudies = [
  {id:'zorrusso',name:'Granforma Zorrusso',pins:['vehicle-request-013','vehicle-spawn-055'],aliases:'Randy car wish list'},
  {id:'tsunami-zorrusso',name:'Granforma Tsunami Zorrusso',pins:['standout-vehicle-068']},
  {id:'toros',name:'Pegassi Toros',pins:['vehicle-spawn-027','vehicle-spawn-072','vehicle-spawn-114']},
  {id:'twinstripe-vigero',name:'Declasse Twinstripe Vigero',pins:['standout-vehicle-088']},
  {id:'comet-s2',name:'Pfister Comet S2',pins:['vehicle-spawn-119']},
  {id:'comet-s2-cabrio',name:'Pfister Comet S2 Cabrio',pins:[]},
];
const studyFile=(id,angle)=>ASSETS+'vehicle-studies/'+id+'/'+angle+'.webp';

function carStudyArticle(study) {
  const frames=studyAngles.map(([angle,label])=>'<figure>'+picture(studyFile(study.id,angle),study.name+' · '+label)+
    '<figcaption>'+esc(label)+'</figcaption></figure>').join('');
  const tabs=studyAngles.map(([angle,label],i)=>'<button type="button" aria-pressed="'+(i===0)+'" data-angle="'+i+'">'+label+'</button>').join('');
  const pins=study.pins.map(id=>discoveryRecords().byId.get(id)).filter(Boolean);
  const spots=pins.map(pin=>'<li><div><strong>'+esc(pin.name)+'</strong><small>'+esc(discoveryArea(pin) || 'Recorded vehicle location')+'</small></div>'+
    pinPreviewButton(discoveryPinHref(pin.id),pin.name)+'</li>').join('');
  return '<section class="vehicle-study"><div class="study-film" tabindex="0" aria-label="Five illustrated views of '+esc(study.name)+'">'+frames+
    '</div><div class="study-angles" aria-label="Choose an angle">'+tabs+'</div><p class="fine">Fan illustrations by Grind Coast. Bodywork and trim are interpreted.</p></section>'+
    (spots?'<h2>Find it in Leonida</h2><ul class="study-pins">'+spots+'</ul>':'<p>This catalog has no matched location for the Cabrio.</p>')+
    (study.id==='zorrusso'?catalogAnchor('#guides/guide/randys-wish-list','Open Randy’s car checklist','class="button primary"'):'');
}

function mountCarStudy() {
  const film=main.querySelector('.study-film');
  const buttons=Array.from(main.querySelectorAll('.study-angles button'));
  const current=()=>Math.round(film.scrollLeft/Math.max(1,film.clientWidth));
  const select=i=>film.scrollTo({left:Math.max(0,Math.min(buttons.length-1,i))*film.clientWidth,behavior:reduced.matches?'instant':'smooth'});
  for(const button of buttons) button.onclick=()=>select(Number(button.dataset.angle));
  film.onscroll=()=>buttons.forEach((btn,i)=>btn.setAttribute('aria-pressed',String(i===current())));
  film.onkeydown=e=>{
    if(e.key==='ArrowLeft' || e.key==='ArrowRight'){
      e.preventDefault();
      select(current()+(e.key==='ArrowRight'?1:-1));
    }
  };
}

const vehicleProfiles = {
  "Gallivanter Baller ST-D": "baller-st-d",
  "Bravado Banshee": "banshee",
  "Grotti Itali RSX": "itali-rsx",
  "Pfister Neon": "neon",
  "Grotti Carbonizzare": "carbonizzare",
  "Invetero Coquette D10": "coquette-d10",
  "Vapid Sandking XL": "sandking-xl",
  "JoBuilt Phantom": "phantom",
  "HVY Bulldozer": "dozer",
  "Maibatsu Sanchez": "sanchez",
  "Crest Kayak": "crest-kayak",
  "Mammoth Dodo": "dodo"
};
