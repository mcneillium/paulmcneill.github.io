/* Studio interpretations of series artwork. Each title links to its reference in the Legacy collection. */
const studioLooks = {
  studio:['#111315','#292e32','#ff712c','#7bedda','Barlow Condensed'],
  gta:['#211512','#44302a','#ffb344','#fa7953','Bungee'],
  london69:['#0c1727','#243752','#ef8279','#9dbfea','Georgia'],
  london61:['#201c14','#42392b','#e2cc83','#a5c8ae','Georgia'],
  gta2:['#1c1911','#40392c','#efb545','#b6ca82','IBM Plex Mono'],
  iii:['#111a22','#293944','#b0c7d7','#f1c775','Bungee'],
  vice:['#211527','#442d49','#ff9acb','#7ee3e3','Yellowtail'],
  advance:['#151e18','#293d2f','#b9db72','#e1c587','IBM Plex Mono'],
  sa:['#211c14','#40382b','#e9bb76','#add895','UnifrakturMaguntia'],
  lcs:['#111c24','#2a3946','#9accdf','#e6bd84','Barlow Condensed'],
  vcs:['#271a27','#483044','#fa9cc3','#a9dced','Yellowtail'],
  iv:['#17191c','#323437','#cbd0d5','#bad9de','Barlow Condensed'],
  lost:['#211715','#40302d','#e79680','#d2c2a5','Barlow Condensed'],
  ctw:['#201515','#432c29','#ff9d75','#e8cf76','Bungee'],
  tony:['#201327','#402944','#eaa1e8','#a3d6ff','Monoton'],
  v:['#111d17','#293d31','#a5d3a1','#e2d7a4','Georgia'],
  online:['#201417','#402a30','#ff8b94','#dbccab','Bungee'],
  trilogy:['#1c1824','#393046','#e7b680','#c2b5ed','Barlow Condensed'],
  vi:['#211527','#412c49','#ffad93','#e8a5e2','Yellowtail']
};
function activeLook(field) {
  const value=state.appearance?.[field];
  return Object.hasOwn(studioLooks,value)?value:'studio';
}
function applyAppearance() {
  const root=document.documentElement, scheme=activeLook('palette'), font=activeLook('typeface');
  const [ink,panel,accent,second]=studioLooks[scheme];
  const surface=scheme==='studio'?'#1b1e20':ink;
  for(const [key,val] of Object.entries({'--ll-ink':ink,'--ll-panel':panel,'--ll-asphalt':surface,'--surface':surface,
    '--surface-2':panel,'--ll-signal':accent,'--ll-tide':second,'--ll-coral':second})) root.style.setProperty(key,val);
  const face=studioLooks[font][4];
  root.style.setProperty('--ll-display','"'+face+'",Impact,system-ui');
  root.style.setProperty('--ll-body',face==='IBM Plex Mono'?'"IBM Plex Mono",monospace':face==='Georgia'?'Georgia,serif':'Inter,system-ui,sans-serif');
  root.dataset.studioPalette=scheme;
}
function appearancePanel(field) {
  const palette=field==='palette';
  return '<p>'+ (palette?'Choose a colour scheme inspired by a GTA release.':'Choose a GTA-inspired title style. The font family appears beside each game.')+'</p>'+
    '<fieldset class="era-options"><legend class="sr-only">'+(palette?'Colour scheme':'Title font')+'</legend>'+
    [['studio','ELPABLO Studios'],...legacyGames.map(g=>[g.id,g.title])].filter(([key])=>Object.hasOwn(studioLooks,key)).map(([key,title])=>{
      const v=studioLooks[key],selected=activeLook(field)===key;
      const sample=palette?'<span class="era-swatches" aria-hidden="true">'+[v[1],v[2],v[3]].map(c=>'<i style="background:'+c+'"></i>').join('')+'</span>':
        '<span class="era-font" aria-hidden="true" style="font-family:'+esc(v[4])+',serif">Aa</span>';
      return '<label>'+sample+'<span>'+esc(title)+(palette?'':'<small>'+esc(v[4])+'</small>')+'</span><input type="radio" name="'+field+'" data-appearance="'+field+'" value="'+key+'" '+(selected?'checked':'')+'></label>';
    }).join('')+'</fieldset>';
}
document.addEventListener('change',event=>{
  const field=event.target.dataset.appearance;
  if(!['palette','typeface'].includes(field)||!Object.hasOwn(studioLooks,event.target.value))return;
  state.appearance={...state.appearance,[field]:event.target.value};applyAppearance();save();
});
document.addEventListener('click',event=>{
  const button=event.target.closest('[data-preferences]');
  if(button) openUtility(button.dataset.preferences);
});

;
let voiceCancel=null;
let voiceAudio=null;
let voiceGeneration=0;
function stopReading(){
  voiceGeneration++;
  voiceCancel?.abort();voiceCancel=null;
  window.speechSynthesis?.cancel();
  window.LeonidaFiles?.stopReading?.();
  if(voiceAudio){voiceAudio.pause();URL.revokeObjectURL(voiceAudio.src);voiceAudio=null;}
}
function currentScript(){
  const selected=styleById.get(location.hash.split('/').at(-1));
  if(selected){
    const sellers=[...new Set(selected.shops.map(([name,area])=>[name,area].filter(Boolean).join(', ')))];
    return [styleTitle(selected),selected.who,styleQuote(selected),sellers.length?'Reported sellers include '+sellers.slice(0,4).join(', '):''].filter(Boolean).join('. ')+'.';
  }
  const guide=route?.detail;
  if(guide && allowed(guide,state)){
    const next=guide.steps?.find(step=>!recordFor(guide).steps.includes(step.id));
    return [guide.title,guide.summary||guide.description,next && 'Next step',next?.body].filter(Boolean).join('. ').slice(0,2000);
  }
  return 'Welcome to Leonida Life. Open the field catalog, choose an item, then tap its shop to find it on the map.';
}
function voicePanel(){
  return '<label class="voice-field">Script<textarea id="voice-script" rows="4" maxlength="2000">'+esc(currentScript())+
    '</textarea></label><label class="voice-field">Narrator<select id="voice-select"></select></label>'+
    '<div id="voice-provider-note" hidden><p>Read script sends this text to ElevenLabs.</p><label id="voice-access-label">Studio access code<input type="password" autocomplete="off" id="voice-access"></label></div>'+
    '<div class="voice-actions"><button class="button primary" id="voice-play" type="button">Read script</button><button class="button" id="voice-stop" type="button">Stop</button></div>'+
    '<p id="voice-status" role="status"></p><details class="voice-trailers"><summary>Hear the original performances</summary>'+
    '<p>Hear Lucia and Jason in Rockstar’s original trailers. For your own script, choose a narrator above.</p><label>Official trailer<select id="performance"><option value="1">Lucia · Trailer 1</option><option value="2">Jason and Lucia · Trailer 2</option></select></label>'+
    '<video id="performance-film" controls playsinline preload="none" aria-label="Original GTA VI trailer"></video></details>';
}
function mountVoicePanel(){
  stopReading();
  const select=utilityDialog.querySelector('#voice-select'),status=utilityDialog.querySelector('#voice-status');
  const player=utilityDialog.querySelector('#performance-film');
  const script=utilityDialog.querySelector('#voice-script');
  let linkedVoice='',needsCode=false,voices=[];
  const endpoint=isHosted?'/api/narration':new URL('/narration',friendEndpoint).href;
  const options=()=>{
    const previous=select.value;
    voices=window.speechSynthesis?.getVoices()||[];
    select.replaceChildren(new Option(window.LeonidaFiles?.readScript?'Android system voice':'Device default voice','device'));
    voices.forEach((voice,i)=>select.add(new Option(voice.name+' · '+voice.lang,String(i))));
    if(linkedVoice)select.add(new Option('ElevenLabs · '+linkedVoice,'elevenlabs'));
    if([...select.options].some(o=>o.value===previous))select.value=previous;
  };
  options();
  const available=()=>{if(select.isConnected)options();};
  window.speechSynthesis?.addEventListener('voiceschanged',available);
  const clean=()=>{stopReading();player.pause();window.speechSynthesis?.removeEventListener('voiceschanged',available);};
  utilityDialog.addEventListener('close',clean,{once:true});
  if(location.protocol!=='file:') fetch(endpoint,{cache:'no-store'}).then(r=>r.ok?r.json():null).then(cfg=>{
    if(cfg?.voice && select.isConnected){linkedVoice=cfg.voice;needsCode=!!cfg.accessCode;options();}
  }).catch(()=>{});
  select.onchange=()=>{
    utilityDialog.querySelector('#voice-provider-note').hidden=select.value!=='elevenlabs';
    utilityDialog.querySelector('#voice-access-label').hidden=!needsCode;
  };
  const selectFilm=()=>{
    const trailer=utilityDialog.querySelector('#performance').value==='2'?'2':'1';
    player.src=ASSETS+'films/grand-theft-auto-vi-trailer-'+trailer+'.mp4';
  };
  utilityDialog.querySelector('.voice-trailers').ontoggle=e=>{if(e.target.open&&!player.getAttribute('src'))selectFilm();else if(!e.target.open)player.pause();};
  utilityDialog.querySelector('#performance').onchange=selectFilm;
  player.onplay=()=>{stopReading();if(state.audio.mute)player.muted=true;};
  utilityDialog.querySelector('#voice-stop').onclick=()=>{stopReading();player.pause();status.textContent='Stopped.';};
  utilityDialog.querySelector('#voice-play').onclick=async()=>{
    stopReading();player.pause();const text=script.value.trim().slice(0,2000);
    if(!text){status.textContent='Enter a script to read.';script.focus();return;}
    if(state.audio.mute){status.textContent='Turn off Mute all audio in Sound settings to listen.';return;}
    const generation=voiceGeneration;
    try{
      if(select.value==='elevenlabs'){
        voiceCancel=new AbortController();status.textContent='Generating speech with ElevenLabs…';
        const headers={'Content-Type':'application/json'};
        if(needsCode)headers.Authorization='Bearer '+utilityDialog.querySelector('#voice-access').value;
        const response=await fetch(endpoint,{method:'POST',headers,body:JSON.stringify({text}),signal:voiceCancel.signal});
        if(!response.ok)throw Error('ElevenLabs could not generate this reading.');
        const data=await response.blob();if(generation!==voiceGeneration)return;
        voiceAudio=new Audio(URL.createObjectURL(data));voiceAudio.onended=()=>{stopReading();status.textContent='Finished.';};await voiceAudio.play();status.textContent=linkedVoice+' is reading.';
      }else if(select.value==='device' && window.LeonidaFiles?.readScript){
        status.textContent=window.LeonidaFiles.readScript(text)?'Reading with the Android system voice.':'Android speech is unavailable. Check the text-to-speech engine in device settings.';
      }else if(window.speechSynthesis && window.SpeechSynthesisUtterance){
        const speech=new SpeechSynthesisUtterance(text);
        if(select.value!=='device')speech.voice=voices[Number(select.value)]||null;
        speech.onend=()=>{if(generation===voiceGeneration)status.textContent='Finished.';};
        speech.onerror=()=>{if(generation===voiceGeneration)status.textContent='This voice is unavailable. Select another device voice.';};
        status.textContent='Reading…';window.speechSynthesis.speak(speech);
      }else status.textContent='Speech synthesis is unavailable in this browser.';
    }catch(error){if(generation===voiceGeneration)status.textContent=error.message||'Playback unavailable.';}
  };
}

;
/* Original ELPABLO Studios field sketches. Geometry and inks are selected from menu names alone. */
const stylePalette = [
  [/anthracite|charcoal|graphite/i,'#494c52'], [/black|noir|onyx/i,'#34363a'],
  [/navy|midnight/i,'#35445d'], [/denim|indigo/i,'#506988'], [/aqua|turquoise|teal/i,'#388d8c'],
  [/blue|cobalt|azure/i,'#547caa'], [/olive|khaki|sage|army/i,'#858663'], [/green|emerald|lime/i,'#59926d'],
  [/wine|burgundy|maroon/i,'#824958'], [/red|crimson|scarlet/i,'#ba5344'], [/rose|pink|coral/i,'#d78a9a'],
  [/yellow|gold|mustard/i,'#c6a047'], [/orange|rust/i,'#be764c'], [/lilac|violet|lavender|purple/i,'#927fa9'],
  [/white|pearl|cream|ivory/i,'#eee4d0'], [/beige|sand|tan|nude/i,'#c4ac8d'],
  [/brown|chocolate|cedar|coffee/i,'#835f49'], [/grey|gray|silver/i,'#9b9d9c']
];
// Each entry has a cut outline and its construction lines in the same 160-unit view.
const styleCuts = [
  [/headphone|earbud/i,'M34 91V76a46 46 0 0 1 92 0v15h-10V74a36 36 0 0 0-72 0v17z M29 84q8-9 22-3v36q-14 6-22-3z M109 81q14-6 22 3v30q-8 9-22 3z','M36 91v17m88-17v17'],
  [/glasses|shades|eyewear|sunglass/i,'M14 62q26-8 57 0l9 4 9-4q29-8 57 0l-4 13-4 2q-2 27-27 26-19-1-21-23-11-11-20 0-2 22-21 23-25 1-27-26l-5-2z','M29 70q19-5 32 0m37 0q17-5 34 0'],
  [/watch|bracelet|bangle/i,'M64 16h32l5 43q15 22-1 42l-5 43H65l-5-43q-16-21-1-42z','M63 56h34M63 105h34 M80 63a18 18 0 1 0 .1 0m0 8v11l8 4'],
  [/necklace|chain|pendant|jewel|earring/i,'M34 41c0 37 24 59 46 67 22-8 46-30 46-67l-5 1c-3 34-21 53-41 61-20-8-38-27-41-61z M80 109l9 10-9 14-9-14z','M52 78l4 3m47-3-4 3'],
  [/cap\b|caps\b|hat|beanie|headwear/i,'M32 90q0-51 43-59 40-4 51 53l17 10q-8 10-24 7l-40-9q-28 11-54 5z','M75 36Q56 57 56 88 M32 89q46-14 94-5'],
  [/boot/i,'M46 22h39l-2 64 14 15 30 7q12 5 7 18H30v-15l12-13z','M33 117h99 M45 34h38 M80 85l11-4m-6 11 11-4'],
  [/sneaker|shoe|loafer|espadrille|brogue|heel|sandal|slide|flip.flop|uggl/i,'M28 74q17 10 31 2l9-24 13 6 12 26 31 12q17 7 13 20l-109 1q-8-17 0-43z','M27 107q52 5 109-3 M67 70l15-5m-11 13 15-4m-9 12 14-3'],
  [/skirt/i,'M55 37h50l25 86q-47 15-100 0z','M53 48h54 M63 53l-9 69m24-67-2 70m14-69 9 68'],
  [/shorts|briefs|trunks|swim bottom|boxer/i,'M38 38q40 6 84 0l9 75-43 8-9-27-7 27-43-8z','M39 49q40 5 82 0 M79 53v40 M43 55q-1 16-10 21m84-21q2 16 10 21'],
  [/trous|pants|jeans|cargo|legging|jogger|sweatpant/i,'M46 20q32 5 67 0l7 119-30 2-11-76-9 76-30-2z','M47 31q29 4 65 0 M79 34v26 M55 37q-3 12-11 15m58-15q4 11 11 14'],
  [/dress|gown|one.piece/i,'M58 23l12-4q10 14 21 0l11 4-5 34 6 16-7 9q14 26 29 52-42 14-89 0 15-30 29-52l-8-9 6-16z','M66 78q12 4 29 0 M75 88l-9 38m20-38 10 38'],
  [/bra\b|bras\b|bikini/i,'M28 91l16-48 4 1-10 36q17-18 35 3l7 5 7-5q18-21 35-3l-10-36 4-1 16 48q-16 23-46 8H74q-30 15-46-8z','M33 91q15 12 34 3m26 0q19 9 34-3'],
  [/tank|vest|halter|bodysuit|swimsuit|camisole/i,'M58 24l11-2q8 23 22 0l11 2q-7 27 10 40l-5 67q-28 5-55 0l-5-67q17-13 11-40z','M65 31q12 22 30 0 M55 122q25 5 49 0'],
  [/jacket|hood|sweatshirt|blazer|coat|long sleeve|jersey|sweater/i,'M52 34l17-12 21 1 19 11 13 10 17 79-19 4-13-46 3 57H50l3-57-13 46-19-4 17-79z','M68 28l12 18 13-18 M80 47v86 M57 112l14-10m19 0 13 10'],
  [/shirt|polo|tee|top|blouse|corset/i,'M50 34l17-10q13 6 26 0l17 10 26 30-19 18-12-9 3 58q-28 7-56 0l2-58-12 9-19-18z','M67 26q10 20 26 0 M51 124q27 6 55 0'],
];
function studioStylePortrait(item) {
  if(item.name==='Cuban Shirt' && item.variant==='Anthracite Snakeskin') return ASSETS+'studio-style/cuban-anthracite.webp';
  if(item.name==='Long Slick Back' && item.who==='Jason') return ASSETS+'studio-style/long-slick-back.webp';
  return '';
}
function studioStyleFile(item) {
  const portrait=studioStylePortrait(item);
  if(portrait) return portrait;
  const title=[item.kind,item.name,item.variant].join(' ');
  const ink=stylePalette.find(([pattern])=>pattern.test(item.variant||item.name))?.[1]||'#9c9387';
  const paper='#eee6d8', outline='#433e39';
  let subject;
  if(item.kind==='Hairstyle'){
    const long=/long|lob|shoulder|braid|ponytail|waves/i.test(item.name);
    const tuft=/quiff|hawk|spik|pompadour|bun|top knot/i.test(item.name);
    const cropped=/buzz|induction|fade|shaved|crew/i.test(item.name);
    const braid=/braid|cornrow|plait/i.test(item.name);
    const pony=/ponytail|pigta(il|ils)/i.test(item.name);
    const bun=/bun|top knot|updo/i.test(item.name);
    const curl=/curly|curls|afro|coils/i.test(item.name);
    const crown=tuft?'M40 78Q36 57 47 41L40 36Q58 36 62 26L62 19Q81 33 98 22L95 30Q121 35 119 57':cropped?'M41 78Q36 40 71 32Q101 25 119 53':'M40 77Q28 42 58 30Q94 12 117 43L120 54';
    const ends=long?'Q89 48 79 70Q66 88 72 128Q47 126 37 114Q45 97 40 77Z':'Q95 48 82 64L69 85Q58 73 57 86L46 92Z';
    subject='<path d="M46 132l14-28q-19-16-15-46 3-31 38-32 27 0 33 24l1 15 10 16-10 4q3 25-18 26l-4 21z" fill="#cdab91" stroke="'+outline+'"/><path d="M102 71l8-1m1 25h-8" fill="none" stroke="'+outline+'"/><path d="'+crown+ends+'" fill="#504239" stroke="'+outline+'"/><path d="M45 60q12-25 43-28m-36 27q15-21 45-24" stroke="#a99279" fill="none"/>';
    if(braid) subject+='<g fill="none" stroke="#b49c82" stroke-width="2.6"><path d="M46 87q-6-41 42-55M52 82q-3-33 42-49M60 71q9-25 42-34" stroke-dasharray="4 2"/></g>';
    if(pony) subject+='<path d="M45 65q-32 7-23 50 3 17-7 23 24-1 24-31-1-20 12-29" fill="#504239" stroke="'+outline+'"/><path d="M41 65l7 12" stroke="#d27857" stroke-width="4"/>';
    if(bun) subject+='<ellipse cx="49" cy="36" rx="17" ry="16" fill="#59483d" stroke="'+outline+'"/><path d="M38 37q5-13 18-9m-16 14q5-11 16-10" stroke="#a99279" fill="none"/>';
    if(curl) subject+='<path d="M41 84q-12-4-9-16-10-6-2-16-4-12 9-17 1-13 14-13 7-13 19-7 13-9 23 1 17-2 21 11 15 4 12 19-4 15-18 11-9 7-17 0-8 8-18 6-13 10-15 22z" fill="#514138" stroke="'+outline+'"/>';
  } else {
    const cut=styleCuts.find(([pattern])=>pattern.test(title));
    if(cut) {
      const collar=/cuban|button|polo/i.test(item.name)?'M66 26l-5 16 12 8 7-10 7 10 12-8-6-16 M80 42v87':'';
      const print=/snake|animal|leopard|camo|plaid|stripe|check|floral|polka/i.test(title);
      subject='<path d="'+cut[1]+'" fill="'+ink+'" stroke="'+outline+'"/>'+(print?'<path d="'+cut[1]+'" fill="url(#weave)"/>':'')+'<path d="'+cut[2]+' '+collar+'" fill="none" stroke="'+outline+'"/>';
    } else {
      // A fabric swatch avoids assigning an undocumented garment cut.
      subject='<path d="M40 38l75-5 9 84-76 9z" fill="'+ink+'" stroke="'+outline+'"/><path d="M49 49l55-4 7 61-56 7z" fill="url(#weave)" stroke="'+outline+'" stroke-dasharray="2 3"/>';
    }
  }
  let repeat='<path d="M0 8l8-8" stroke="#fff" opacity=".32"/>';
  if(/plaid|check/i.test(title)) repeat='<path d="M2 0v8M0 3h8" stroke="#fff" opacity=".48" stroke-width="2"/>';
  if(/snake|scale/i.test(title)) repeat='<path d="M0 0q4 7 8 0m-12 4q4 7 8 0t8 0" fill="none" stroke="#29282a" opacity=".5"/>';
  if(/dot|floral|leopard|animal/i.test(title)) repeat='<circle cx="3" cy="3" r="2" fill="#463d37" opacity=".6"/><circle cx="5" cy="2" r="1" fill="#e6d8c2"/>';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160"><defs><pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse">'+repeat+'</pattern></defs><rect width="160" height="160" fill="'+paper+'"/><ellipse cx="80" cy="142" rx="43" ry="3" fill="#c9bba7"/><g stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">'+subject+'</g></svg>';
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
}

;
/* Keep menu observations attached to their character, colour and seller. */
const shopKey = value => normalise(value).replaceAll(' ','');
const shopAliases = {
  lshairbeauty:'loriscotthairbeauty', pearlhairsalon:'pearlhousehairsalon',
  whswehaveshoes:'whs', portgellhornyardsale:'yardsalearthurmorganhat',
};
const sellerKey = name => shopAliases[shopKey(name)] || shopKey(name);
const styleById=new Map([...styleItems,...meowStyleItems].map(item=>[item.id,item]));
for(const [id,offers] of Object.entries(meowStyleOffers)) {
  const item=styleById.get(id);
  for(const offer of offers) {
    const [shop,area,who,price,,note]=offer;
    const exists=item.shops.some(([s,a,w,p,,n])=>sellerKey(s)===sellerKey(shop) && a===area &&
      normalise(w||item.who)===normalise(who||item.who) && (p===undefined?item.price:p)===price && (n||'')===(note||''));
    if(!exists) item.shops.push(offer);
  }
}
const styleGroup=item=>item.kind==='Hairstyle'?'Hairstyles':'Clothes';
const styleHeroes=item=>item.who==='Both'?['Jason','Lucia']:['Jason','Lucia'].includes(item.who)?[item.who]:[];
const styleCharacter=item=>item.who==='Unrecorded'?'Character unrecorded':item.who;
const styleTitle=item=>[item.name,item.variant].filter(Boolean).join(' · ');
const stylePhotoFile=photo=>ASSETS+'meowdb-style/'+photo.file;
function styleCapture(item,who) {
  const photos=meowStylePhotos[item.id];
  if(!photos?.length) return null;
  if(!['Jason','Lucia'].includes(who)) return photos[0];
  return photos.find(p=>p.who===who) || photos.find(p=>!p.who) || null;
}
function styleFile(item,who) {
  const photo=styleCapture(item,who);
  return photo?stylePhotoFile(photo):studioStyleFile(item);
}
const stylePrice=value=>Number.isFinite(value)?'$'+value.toLocaleString('en-US'):'Price unrecorded';
const styleBaseQuote=item=>item.priceRange?.length>1?item.priceRange.map(stylePrice).join(' – '):stylePrice(item.price);
const styleQuotes=new Map();
function styleQuote(item) {
  if(!styleQuotes.has(item.id)) {
    const prices=[item.price,...(item.priceRange||[]),...item.shops.map(row=>row[3])].filter(Number.isFinite);
    const low=Math.min(...prices),high=Math.max(...prices);
    const quote=low<high?stylePrice(low)+' – '+stylePrice(high):stylePrice(low);
    styleQuotes.set(item.id,quote);
  }
  return styleQuotes.get(item.id);
}
const styleProgressKey=(item,who)=>item.id+':'+who;
const linkedGarments=new Map();
const garmentStyles=new Map();
function linkPilotStyles() {
  const byName=new Map();
  for(const item of styleById.values()) {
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
  const mapped=new Set();
  const offers=item.shops.map(offer=>{
    const [shop,area]=offer,pins=styleBranches(shop,area);
    return {offer,pins,approx:area.includes('(') || pins.length>1};
  });
  // Show a confirmed branch before a general chain offer that also lists that pin.
  offers.sort((a,b)=>Number(a.approx)-Number(b.approx));
  return offers.map(({offer,pins,approx})=>{
    const [shop,area,who,price,,note]=offer;
    const href=pin=>discoveryPinHref(pin.id)+'/style/'+item.id;
    const links=pins.filter(pin=>!mapped.has(pin.id));
    for(const pin of links) mapped.add(pin.id);
    return '<li><strong>'+esc(shop)+'</strong><small>'+esc([area,who && who[0].toUpperCase()+who.slice(1),price!==undefined?stylePrice(price):styleBaseQuote(item),note].filter(Boolean).join(' · '))+'</small>'+
      (approx && pins.length?'<p>Mapped branches'+(area?' in this district':'')+'. Exact branch for this offer is unconfirmed.</p>':'')+
      (pins.length?links.map(p=>catalogAnchor(href(p),pins.length===1 && !approx?'Show shop on map · '+(discoveryArea(p)||p.name):p.name,'class="shop-map-link"')+pinPreviewButton(href(p),p.name)).join(''):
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
    (item.who===other.who || styleHeroes(item).some(h=>styleHeroes(other).includes(h))));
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
function styleGallery(item) {
  const photos=meowStylePhotos[item.id]||[],references=meowGarmentPhotos[item.id]||[];
  const figure=(p,lazy,reference=false)=>{
    const description=reference?item.name:styleTitle(item);
    const caption=[reference?'Garment reference · Colour unconfirmed':'Gameplay capture',p.who,p.shop].filter(Boolean).join(' · ');
    return '<figure class="'+(reference?'shop-garment-reference':'shop-photo')+'">'+
      picture(stylePhotoFile(p),[description,caption].join(' · '),'',lazy)+'<figcaption>'+esc(caption)+'</figcaption></figure>';
  };
  const primary=photos.length?figure(photos[0],false):'<figure class="shop-photo">'+
    picture(studioStyleFile(item),'Studio illustration for '+styleTitle(item),'',false)+
    '<figcaption>Studio illustration · ELPABLO Studios · Appearance approximate</figcaption></figure>';
  const additional=photos.length>1?'<details><summary>More captures ('+(photos.length-1)+')</summary>'+
    photos.slice(1).map(p=>figure(p,true)).join('')+'</details>':'';
  const garment=references.length?'<details class="garment-views"><summary>Garment photos · colour unconfirmed</summary>'+
    references.map(p=>figure(p,true,true)).join('')+'</details>':'';
  return '<div class="shop-gallery">'+primary+additional+garment+'</div>';
}
function styleArticle(item) {
  const photo=styleGallery(item);
  const shopRows=styleShopRows(item);
  return '<div class="shop-quick">'+styleQuickMap(item)+' <button type="button" class="button" data-preferences="narration">Read aloud</button></div><div class="shop-detail">'+photo+'<div><p class="kicker">'+esc(item.kind||'Clothing')+' · '+esc(styleCharacter(item))+'</p><p class="shop-price">'+esc(styleQuote(item))+'</p>'+
    styleVariants(item)+(item.note?'<p>'+esc(item.note)+'</p>':'')+
    '<div class="shop-collection">'+styleHeroes(item).map(who=>styleToggle(item,who)).join('')+'</div>'+
    '<h2 tabindex="-1" id="shop-sellers-title">Where to get it</h2>'+(shopRows?'<ul class="shop-sellers">'+shopRows+'</ul>':'<p>No retail seller is recorded for this item.</p>')+
    '<details><summary>About prices</summary><p>Prices are in-game menu observations. A discount, character or colour can change what you see.</p></details></div></div>';
}
function styleOfferAtPin(item,pin) {
  if(!item || !pin) return null;
  const exactQuotes=new Set(),chainQuotes=new Set();
  for(const [shop,area,,price] of item.shops) {
    const branches=styleBranches(shop,area);
    if(!branches.some(branch=>branch.id===pin.id)) continue;
    const quotes=branches.length===1 && !area.includes('(')?exactQuotes:chainQuotes;
    quotes.add(price===undefined?styleBaseQuote(item):stylePrice(price));
  }
  const quotes=exactQuotes.size?exactQuotes:chainQuotes;
  return quotes.size?{price:[...quotes].join(' / '),precise:exactQuotes.size>0}:null;
}
function styleMapCard(view) {
  const parsed=discoveryRoute(),item=styleById.get(parsed.style);
  const offer=styleOfferAtPin(item,view.active);
  if(!offer) return '';
  return '<section class="shop-map-card" aria-label="Shopping checklist">'+picture(styleFile(item),'')+
    '<div><small>Shopping for · '+esc(offer.price)+(offer.precise?'':' · Availability at this branch unconfirmed')+'</small>'+
    catalogAnchor('#catalog/style/'+item.id,styleTitle(item))+'<div>'+styleHeroes(item).map(who=>styleToggle(item,who)).join('')+'</div></div></section>';
}
function styleTile(doc,who) {
  const item=doc.data.style;
  return '<a href="'+esc(doc.path)+'">'+picture(styleFile(item,who),'')+
    '<strong>'+esc(doc.title)+'</strong><small>'+esc(styleCharacter(item)+' · '+styleQuote(item))+
    (styleHeroes(item).some(w=>styleOwned(item,w))?' · ✓ In collection':'')+'</small></a>';
}

;
const BASE_KEY = 'leonida-life-v2';
let STATE_KEY = BASE_KEY;
try { STATE_KEY = localStorage.getItem('leonida-active-save') || BASE_KEY; } catch {}
try {
  const previous=localStorage.getItem('leonida-device-owner');
  if(previous && !sessionStorage.getItem('leonida-unlocked-'+previous) && localStorage.getItem('leonida-trusted-owner')!==previous)STATE_KEY=BASE_KEY;
} catch {}
const OLD_KEY = 'leonida-handbook-v1';
const BACKUP_KEY = 'leonida-life-legacy-backup-v1';
const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const plain = (value) => value && typeof value === 'object' && !Array.isArray(value);
const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
const freshMap = () => ({
  revision: MAP.revision,
  x: MAP.width / 2,
  y: MAP.height / 2,
  z: 1,
  region: '',
  category: 'All places',
  query: '',
  sheet: 'peek',
  selected: '',
});
const freshState = () => ({
  version: 2,
  intro: false,
  lastView: 'atlas',
  appearance:{palette:'studio',typeface:'studio'},
  discoveryFound: [],
  missionObjectives: {},
  vehicleScans: [],
  discoveryTrails: {active:'', routes:[]},
  lastGuide: '',
  chapter: 1,
  spoilers: true,
  reveals: [],
  records: {},
  repeats: {},
  queue: [],
  active: '',
  notes: {},
  trips: [], activeTrip: '',
  legacy:{current:'gta',stamps:[]},
  archive: {},
  mode:'story', identity:{name:'',region:'leonida-keys'}, looks:[], owned:[], styleChecklist:{}, mysteries:{}, milestones:{}, favourites:[], journal:[], followed:[], activeLook:'', goal:'Explore', minutes:30,
  migrated: false,
  map: freshMap(),
  audio: { station: stations[0].id, radio: 0.62, cues: 0.24, effects: false, mute: false },
});
function readLegacy(target, raw, oldSound) {
  const original = JSON.parse(raw || '{}');
  if (!plain(original)) throw Error('Legacy save must contain an object.');
  for (const [title, value] of Object.entries(original)) {
    const id = own(legacyKeyMap, title) && legacyKeyMap[title];
    if (!id || !plain(value)) {
      target.archive = Object.fromEntries([...Object.entries(target.archive), [title, value]]);
      continue;
    }
    const guide = findItem('guide', id);
    const steps = Array.isArray(value.steps)
      ? value.steps.flatMap((index) =>
          Number.isInteger(index) && guide.steps[index] ? [guide.steps[index].id] : [],
        )
      : [];
    const current = target.records[id] || {};
    target.records[id] = {
      saved: Boolean(value.saved || current.saved),
      steps: [...new Set([...(current.steps || []), ...steps])],
    };
    if (
      Object.keys(value).some((key) => key !== 'steps' && key !== 'saved') ||
      (Array.isArray(value.steps) &&
        value.steps.some((index) => !Number.isInteger(index) || !guide.steps[index]))
    ) {
      target.archive[title] = value;
    }
    const key = itemKey(guide);
    if (value.saved && !target.queue.some((stop) => stop.key === key))
      target.queue.push({ key, done: false, note: '' });
  }
  if (Object.keys(target.records).length) {
    target.intro = true;
    target.lastView = 'guides';
  }
  if (oldSound === 'on') target.audio.effects = true;
  target.migrated = true;
  return target;
}

let storageProblem = '';
function loadState() {
  const defaults = freshState();
  try {
    const existing = localStorage.getItem(STATE_KEY);
    if (existing) {
      const saved = JSON.parse(existing);
      if (saved.version !== 2) throw Error('Unexpected save version');
      if (STATE_KEY === BASE_KEY && !own(saved,'looks') && !localStorage.getItem('leonida-before-field-edition'))
        localStorage.setItem('leonida-before-field-edition',existing);
      return {
        ...defaults,
        ...saved,
        styleChecklist: plain(saved.styleChecklist) ? Object.fromEntries(
          Object.entries(saved.styleChecklist).filter(([key,value])=>validStyleChecklist({[key]:value}))
        ) : {},
        vehicleScans: Array.isArray(saved.vehicleScans) ? [...new Set(saved.vehicleScans.filter(id=>vehicleModels.has(id)))] : [],
        missionObjectives: validMissionObjectives(saved.missionObjectives) ? saved.missionObjectives : {},
        discoveryFound: Array.isArray(saved.discoveryFound) ? [...new Set(saved.discoveryFound.filter(id => typeof id === 'string'))] : [],
        audio: { ...defaults.audio, ...saved.audio },
        map: saved.map?.revision === MAP.revision ? { ...defaults.map, ...saved.map } : defaults.map,
      };
    }
    if (STATE_KEY !== BASE_KEY) return defaults;
    const raw = localStorage.getItem(OLD_KEY);
    const sound = localStorage.getItem('leonida-sound');
    if (raw !== null || sound !== null) {
      if (localStorage.getItem(BACKUP_KEY) === null) {
        localStorage.setItem(BACKUP_KEY, JSON.stringify({ records: raw, sound }));
      }
      const migrated = readLegacy(defaults, raw, sound);
      localStorage.setItem(STATE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    storageProblem = 'Browser save could not be read. Existing data has been left in place.';
  }
  return defaults;
}
let state = loadState();
let allowWrites = !storageProblem;
function save() {
  if (!allowWrites) return false;
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
    document.dispatchEvent(new Event('life-saved'));
    return true;
  } catch {
    storageProblem = 'Browser storage is unavailable. Export this session to keep the latest changes.';
    document.querySelector('#storage-warning').textContent = storageProblem;
    return false;
  }
}
const progressStore = (guide) => (guide.repeatable ? state.repeats : state.records);
const recordFor = (guide) => progressStore(guide)[guide.id] || { saved: false, steps: [] };
function updateRecord(guide, changes) {
  progressStore(guide)[guide.id] = { ...recordFor(guide), ...changes };
}
const sessionStop = (item) => state.queue.find((stop) => stop.key === itemKey(item));

function sessionExport() {
  const { records, repeats, queue, notes, active, archive, discoveryFound, missionObjectives, vehicleScans } = state;
  return { format: 'leonida-life-session', version: 2, records, repeats, queue, notes, active, archive, discoveryFound, missionObjectives, vehicleScans };
}

function validateImport(data) {
  if (
    !plain(data) ||
    data.format !== 'leonida-life-session' ||
    data.version !== 2 ||
    !plain(data.records) ||
    !Array.isArray(data.queue) ||
    !plain(data.notes) ||
    !plain(data.archive) ||
    typeof data.active !== 'string'
  ) {
    throw Error('Choose a Leonida Life version 2 session export.');
  }
  function recordsFrom(value, repeatable) {
    if (!plain(value)) throw Error('This file contains an invalid progress list.');
    return Object.fromEntries(
      Object.entries(value).map(([id, record]) => {
        const guide = findItem('guide', id);
        if (
          !guide ||
          Boolean(guide.repeatable) !== repeatable ||
          !plain(record) ||
          typeof record.saved !== 'boolean' ||
          !Array.isArray(record.steps) ||
          !record.steps.every((step) => guide.steps.some((row) => row.id === step))
        ) {
          throw Error('This file contains an unknown guide or checklist step.');
        }
        const runs = record.runs ?? [];
        if (
          !Array.isArray(runs) ||
          runs.some((run) => typeof run !== 'string' || Number.isNaN(Date.parse(run)))
        )
          throw Error('This file contains an invalid activity history.');
        return [
          id,
          { saved: record.saved, steps: [...new Set(record.steps)], ...(repeatable ? { runs } : {}) },
        ];
      }),
    );
  }
  const records = recordsFrom(data.records, false);
  const repeats = recordsFrom(data.repeats ?? {}, true);
  const vehicleScans = data.vehicleScans === undefined ? [] : data.vehicleScans;
  if (!validVehicleScans(vehicleScans)) throw Error('This file contains an invalid vehicle checklist.');
  const missionObjectives = data.missionObjectives === undefined ? {} : data.missionObjectives;
  if (!validMissionObjectives(missionObjectives)) throw Error("Unknown mission objective in this session.");
  const discoveries = data.discoveryFound === undefined ? [] : data.discoveryFound;
  if (!validDiscoveryFound(discoveries)) throw Error('This file contains an invalid discovery checklist.');
  const seen = new Set();
  const queue = data.queue.map((stop) => {
    if (
      !plain(stop) ||
      !byKey(stop.key) ||
      typeof stop.done !== 'boolean' ||
      typeof stop.note !== 'string' ||
      stop.note.length > 600 ||
      seen.has(stop.key)
    ) {
      throw Error('This file contains an invalid or duplicate session stop.');
    }
    seen.add(stop.key);
    return { key: stop.key, done: stop.done, note: stop.note };
  });
  const notes = Object.entries(data.notes);
  if (notes.some(([key, value]) => !byKey(key) || typeof value !== 'string' || value.length > 600))
    throw Error('This file contains an invalid note.');
  if (data.active && !seen.has(data.active)) throw Error('The active stop is missing from this file.');
  return { ...data, records, repeats, queue, vehicleScans, missionObjectives, discoveryFound:discoveries, notes: Object.fromEntries(notes) };
}
function mergeImport(data) {
  const current = structuredClone(state);
  for (const group of ['records', 'repeats']) {
    for (const [id, incoming] of Object.entries(data[group])) {
      const local = current[group][id] || { saved: false, steps: [] };
      current[group][id] = {
        saved: local.saved || incoming.saved,
        steps: [...new Set([...local.steps, ...incoming.steps])],
      };
      if (group === 'repeats')
        current[group][id].runs = [...new Set([...(local.runs || []), ...incoming.runs])].sort();
    }
  }
  for (const incoming of data.queue) {
    const local = current.queue.find((stop) => stop.key === incoming.key);
    if (local) {
      local.done ||= incoming.done;
      local.note ||= incoming.note;
    } else current.queue.push(incoming);
  }
  current.notes = { ...data.notes, ...current.notes };
  for (const [id,keys] of Object.entries(data.missionObjectives)) {
    current.missionObjectives[id] = [...new Set([...(current.missionObjectives[id] || []), ...keys])];
  }
  current.vehicleScans = [...new Set([...current.vehicleScans, ...data.vehicleScans])];
  current.discoveryFound = [...new Set([...current.discoveryFound, ...data.discoveryFound])];
  current.archive = { ...data.archive, ...current.archive };
  current.active =
    [current.active, data.active].find((key) =>
      current.queue.some((stop) => stop.key === key && !stop.done),
    ) || '';
  if (!allowWrites) throw Error('Browser storage is unavailable. Your current session was kept.');
  localStorage.setItem(STATE_KEY, JSON.stringify(current));
  state = current;
  save();
}

;
const hdPhotos = [
  {
    "id": "leonida-keys-07",
    "title": "Under the reef",
    "region": "Leonida Keys",
    "caption": "A diver passes the cave opening, with a lionfish close to the reef.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/screenshots",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Leonida_Keys_07.0z9tb69ssp4rq.jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "7a9f67b7c1c31720be8bcd86ab171102e40fc9e3bc546e0498bca095e2376c30",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "vice-city-26",
    "title": "Above the hotel pool",
    "region": "Vice City",
    "caption": "From directly overhead, the pool, palms and rows of loungers form a pattern.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/screenshots",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Vice_City_26.0.bvvu2216_mj.jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "10da27be706375cdba48d2348ca11ad0bc86c5ac98e3dd098083c6a29dbbeed9",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "port-gellhorn-06",
    "title": "Low sun over Gellhorn",
    "region": "Port Gellhorn",
    "caption": "Long shadows fall across the low roofs, yards and palms.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/screenshots",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Port_Gellhorn_06.13ghhmb440r6e.jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "094c23fcef7629ed2949e33fd29462a225762da4ffa0af08fcbfe2565d36b94f",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "grassrivers-08",
    "title": "After dark in the marsh",
    "region": "Grassrivers",
    "caption": "Lights on a boat pick out an alligator at the waterline under a crescent moon.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/screenshots",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Grassrivers_08.0x-z0h-he35zo.jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "18250f000f1636b016e42313dfce7804734af89cb3b7051e975e41710bc4e6f7",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "ambrosia-06",
    "title": "Mud on the lens",
    "region": "Ambrosia",
    "caption": "Two riders pose for a photo at a crowded mud run.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/screenshots",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Ambrosia_06.0j9c7-8nfb_xf.jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "bb6db1d226ef253f56bb8c27f3efb1625a1fdb00369596cf2db61cb6230494ef",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "mount-kalaga-national-park-06",
    "title": "Paddling under the bridge",
    "region": "Mount Kalaga",
    "caption": "A kayaker approaches a steel bridge beside a water-level gauge.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/screenshots",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Mount_Kalaga_National_Park_06.166ouq5pjd7h0.jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "290b5eb17a45ab4c8c318fb173e6c400bf0e80a74b529591da554d214fddd32a",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "jason-and-lucia-rooftop-landscape",
    "title": "Jason and Lucia on the roof",
    "region": "Wallpaper · landscape",
    "caption": "The wide composition leaves space for the water and skyline behind Jason and Lucia.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/artwork-wallpapers",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Rooftop_landscape.0c6p5do~-8~7..jpg",
    "dimensions": [
      3840,
      2160
    ],
    "sha256": "73be5d427997f180c120c1a98d4ead6a131a671a0c94c66ddfe912199b58429a",
    "sizes": {
      "thumb": [
        480,
        270
      ],
      "screen": [
        1080,
        608
      ],
      "detail": [
        2560,
        1440
      ]
    }
  },
  {
    "id": "jason-and-lucia-rooftop-portrait",
    "title": "Rooftop, portrait edition",
    "region": "Wallpaper · portrait",
    "caption": "The portrait artwork keeps both characters in frame against the evening sky.",
    "author": "Rockstar Games",
    "source": "https://www.rockstargames.com/VI/media/artwork-wallpapers",
    "original": "https://www.rockstargames.com/VI/_next/static/media/Jason_Lucia_Rooftop_portrait.0zqtzhla4_kel.jpg",
    "dimensions": [
      2160,
      3840
    ],
    "sha256": "9c30f8b9a6fd8711edecf8e8d4178431ee6e20775c6c0113ca207eaeffd2d38f",
    "sizes": {
      "thumb": [
        270,
        480
      ],
      "screen": [
        607,
        1080
      ],
      "detail": [
        1440,
        2560
      ]
    }
  },
  {
    "id": "florida-moonlight",
    "title": "Florida from orbit",
    "region": "Real Florida · NASA",
    "caption": "Moonlight catches the water between Florida and Cuba. An astronaut photographed the peninsula from the International Space Station on 19 March 2025.",
    "author": "NASA / Johnson Space Center, ISS072-E-807123",
    "source": "https://science.nasa.gov/earth/earth-observatory/city-lights-glow-along-moonlit-waters/",
    "original": "https://assets.science.nasa.gov/content/dam/science/esd/eo/images/iotd/2025/city-lights-glow-along-moonlit-waters/iss072e807123_lrg.jpg",
    "dimensions": [
      4128,
      2752
    ],
    "sha256": "9a776b3109bd33e199dd38e6af5641a3e91db3dc9fb5c66ffcf01dc4f9ee48d3",
    "sizes": {
      "thumb": [
        480,
        320
      ],
      "screen": [
        1080,
        720
      ],
      "detail": [
        2560,
        1707
      ]
    }
  }
];

;
// Original editorial notes. Release years refer to the first release, not the year in the story.
const rockstarGames = 'https://www.rockstargames.com/games/';
const legacyEras = ['Overhead cities', 'The 3D streets', 'Parallel lives', 'Living worlds'];
const legacyGames = [
  ['gta','Grand Theft Auto','GTA 1',1997,0,'Liberty City / San Andreas / Vice City','Multiple playable characters','gta','Three cities on one screen of asphalt','The first game looks down on traffic. Payphones lead to jobs, points buy progress, and crossing into the next city changes the shape of the streets.','Watch a junction for a moment before taking a job. Traffic and the street grid are the landmarks.'],
  ['london69','London 1969','London 1969',1999,0,'London, 1969','Choice of London characters','gtalondon','The map crosses the Atlantic','The first mission pack moves the original overhead game to London. Familiar districts, British slang and left-hand traffic change what a simple getaway feels like.','Look at which side of the road traffic approaches from before pulling out.'],
  ['london61','London 1961','London 1961',1999,0,'London, 1961','Choice of London characters','https://gta.wiki/w/Grand_Theft_Auto:_London_1961','A prequel on the same streets','A free PC expansion revisits London eight story years earlier. It requires the original game and London 1969. The dates in the two titles describe their settings.','Compare the story dates with the release years on the two London tickets.'],
  ['gta2','Grand Theft Auto 2','GTA 2',1999,0,'Anywhere City','Claude Speed','gta2','A city that takes sides','Rival gangs divide Anywhere City. Working for one changes your respect with the others, so the order in which you take jobs matters.','Find the respect indicators and watch what changes after a gang job.'],
  ['iii','Grand Theft Auto III','GTA III',2001,1,'Liberty City, 2001','Claude','grandtheftauto3','Down at street level','Liberty City becomes a navigable 3D skyline. Claude begins on Portland. Bridges and tunnels tie Portland, Staunton Island and Shoreside Vale together.','Take a slow circuit of Portland and find a landmark you can recognise without the radar.'],
  ['vice','Grand Theft Auto: Vice City','Vice City',2002,1,'Vice City, 1986','Tommy Vercetti','vicecity','The city becomes a business','Tommy Vercetti arrives in a pastel coastal city. Property and asset missions turn buildings you pass early in the game into part of your progress.','Cruise Ocean Drive at dusk, then compare its silhouette with the later versions of Vice City.'],
  ['advance','Grand Theft Auto Advance','GTA Advance',2004,1,'Liberty City, 2000','Mike','https://gta.wiki/w/Grand_Theft_Auto_Advance','Liberty City in a pocket','An original Game Boy Advance story follows Mike before the events of GTA III. An overhead view translates Liberty City back to a small screen.','Compare the view at an intersection with GTA III’s street-level view of the same city.'],
  ['sa','Grand Theft Auto: San Andreas','San Andreas',2004,1,'San Andreas, 1992','Carl “CJ” Johnson','sanandreas','Beyond the city limits','CJ comes home to Los Santos. The state also includes San Fierro, Las Venturas, small towns and countryside. Players can choose CJ’s clothes and haircut and develop his fitness and driving skills.','Visit a barber or clothing shop and save a look before setting out across the state.'],
  ['lcs','Liberty City Stories','Liberty City Stories',2005,1,'Liberty City, 1998','Toni Cipriani','libertycitystories','Return before the bridges opened','Toni Cipriani returns to Liberty City before GTA III. Its portable debut reuses a familiar city while changing its construction sites, neighbourhoods and transport.','Look for construction where you remember a finished landmark in GTA III.'],
  ['vcs','Vice City Stories','Vice City Stories',2006,1,'Vice City, 1984','Victor “Vic” Vance','vicecitystories','Vice City before Tommy','Vic Vance navigates Vice City two years before Tommy arrives. The empire-building system makes neighbourhood businesses part of the campaign.','Compare one business district with its 1986 counterpart.'],
  ['iv','Grand Theft Auto IV','GTA IV',2008,2,'Liberty City and Alderney, 2008','Niko Bellic','IV','An arrival by sea','Niko Bellic comes to Liberty City to meet his cousin Roman. The mobile phone connects missions, contacts and social calls in the new HD-era city.','Ride as a taxi passenger and watch the city from the back seat.'],
  ['lost','The Lost and Damned','The Lost and Damned',2009,2,'Liberty City and Alderney, 2008','Johnny Klebitz','episodesfromlibertycity','Another rider on the same road','The first GTA IV episode follows Johnny Klebitz and the Lost motorcycle club. Its events overlap Niko’s story from another side of Liberty City.','Ride with the club and compare a formation ride with Niko’s solo arrival.'],
  ['ctw','Chinatown Wars','Chinatown Wars',2009,2,'Liberty City, 2009','Huang Lee','chinatownwars','A city built for touch','Huang Lee arrives in Liberty City. The Nintendo DS original mixes an angled overhead camera with touch interactions, then the game reached PSP and mobile.','Pay attention to an action that the original handheld translated into a touch gesture.'],
  ['tony','The Ballad of Gay Tony','The Ballad of Gay Tony',2009,2,'Liberty City, 2008','Luis Fernando Lopez','episodesfromlibertycity','Liberty City after dark','Luis Lopez works with nightclub owner Tony Prince. Nightlife and aerial set pieces offer a third perspective on the events surrounding GTA IV.','Visit a nightclub, then revisit its neighbourhood as Niko or Johnny.'],
  ['v','Grand Theft Auto V','GTA V',2013,3,'Los Santos and Blaine County','Michael De Santa, Franklin Clinton and Trevor Philips','V','Three lives in one county','Three playable protagonists share a story around Los Santos and Blaine County. Character switching changes perspective, including during some missions.','Switch characters during free roam and notice where each one resumes life.'],
  ['online','GTA Online','GTA Online',2013,3,'Los Santos and beyond','Your custom character','gtaonline','The player moves in','GTA Online gives you a custom character and persistent progress. Jobs, races, businesses and cooperative heists expanded over years of updates.','Make a second outfit for your character and save it for another session.'],
  ['trilogy','The Trilogy – The Definitive Edition','Definitive Edition',2021,3,'Liberty City / Vice City / San Andreas','Claude, Tommy Vercetti and CJ','GTATrilogy','Three cities revisited','This remastered collection contains GTA III, Vice City and San Andreas. It revisits three existing stories with updated presentation and controls.','Choose one street and compare its lighting with the original edition.'],
  ['vi','Grand Theft Auto VI','GTA VI',2026,3,'Leonida, including Vice City','Jason Duval and Lucia Caminos','https://www.rockstargames.com/VI','Back to the coast','Jason and Lucia share a story in Leonida. Vice City, the Keys, Grassrivers, Port Gellhorn, Ambrosia and Mount Kalaga form the six regional starting points in this companion.','Open the Leonida Keys postcard, choose a verified place and save your next stop.'],
].map(([id,title,short,year,era,setting,people,url,headline,story,challenge])=>({id,title,short,year,era,setting,people,source:url.startsWith('https:')?url:rockstarGames+url,headline,story,challenge}));

;
// Studio companion glyphs, embedded for file:// launch. See Studio-Kit/assets/studio/icons.
const glyphs = {
  "atlas": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2z M9 3v16 M15 5v16\"/></svg>",
  "bookmark": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3h12v18l-6-4-6 4z\"/></svg>",
  "chapter": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4h13v16H4z M8 9h5 M8 13h4 M20 7v14\"/></svg>",
  "complete": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 12l6 6L21 5\"/></svg>",
  "filter": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 6h18 M3 12h18 M3 18h18 M8 4v4 M16 10v4 M10 16v4\"/></svg>",
  "gallery": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 4h18v16H3z M3 17l6-6 4 4 3-3 5 6 M17 8h.1\"/></svg>",
  "guide": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4h7l1 2 1-2h7v15h-7l-1 2-1-2H4z M12 6v13\"/></svg>",
  "note": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 4h16v11l-6 6H4z M14 21v-6h6 M7 8h9 M7 12h6\"/></svg>",
  "pause": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M7 4v16 M17 4v16\"/></svg>",
  "place": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/></svg>",
  "play": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 3l14 9-14 9z\"/></svg>",
  "radio": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 9l15-6 M3 10h18v11H3z M6 14h6 M6 17h6 M18 16a2 2 0 1 1-4 0 2 2 0 1 1 4 0\"/></svg>",
  "recenter": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2v4 M12 18v4 M2 12h4 M18 12h4 M18 12a6 6 0 1 1-12 0 6 6 0 1 1 12 0\"/></svg>",
  "search": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M16 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M15 15l6 6\"/></svg>",
  "session": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M4 5h3v3H4z M10 7h10 M4 11h3v3H4z M10 13h10 M4 17h3v3H4z M10 19h10\"/></svg>",
  "spoiler-lock": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 14v3\"/></svg>",
  "volume": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M3 10h4l5-5v14l-5-5H3z M15 8q5 4 0 8 M18 5q8 7 0 14\"/></svg>",
  "waypoint": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"#fff4e3\" stroke-width=\"1.8\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 2l9 10-9 10-9-10z M12 9v6 M9 12h6\"/></svg>"
};

;
let atlas = null;
const mapChoice = () => findItem('region', state.map.region);
const visiblePlaces = () =>
  places.filter(
    (place) =>
      (!state.map.region || place.region === state.map.region) &&
      (state.map.category === 'All places' || place.category === state.map.category) &&
      normalise(place.title + ' ' + place.aliases.join(' ')).includes(normalise(state.map.query)),
  );

function mountAtlas() {
  const template = document.querySelector('#atlas-template');
  main.replaceChildren(template.content.cloneNode(true));
  const frame = main.firstElementChild;
  const viewport = frame.querySelector('.map-viewport');
  atlas = {
    frame,
    viewport,
    layer: frame.querySelector('.map-layer'),
    tiles: frame.querySelector('.map-tiles'),
    markers: frame.querySelector('.map-markers'),
    index: frame.querySelector('.atlas-index'),
    sheet: frame.querySelector('.map-sheet'),
    caption: frame.querySelector('.map-caption'),
    footer: frame.querySelector('.map-footer'),
    pointers: new Map(),
    tileNodes: new Map(),
    markerNodes: new Map(),
  };
  frame.querySelector('.map-controls').innerHTML =
    mapButton('zoom-in', '+', 'Zoom in') +
    mapButton('zoom-out', '−', 'Zoom out') +
    mapButton('fit', 'atlas', 'Fit map') +
    mapButton('recenter', 'recenter', 'Recenter selection');
  atlas.viewport.addEventListener('keydown', mapKeyboard);
  atlas.viewport.addEventListener('wheel', mapWheel, { passive: false });
  atlas.viewport.addEventListener('pointerdown', mapDown);
  atlas.viewport.addEventListener('pointermove', mapMove);
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    atlas.viewport.addEventListener(event, mapUp);
  atlas.sheet.addEventListener('pointerdown', sheetDown);
  atlas.sheet.addEventListener('pointerup', sheetUp);
  atlas.sheet.addEventListener('pointercancel', () => {
    if (atlas) atlas.sheetStart = null;
  });
  atlas.resize = new ResizeObserver(() => {
    if (atlas?.frame === frame) paintMap();
  });
  atlas.resize.observe(viewport);
  renderAtlasPanels();
  paintMap();
}
function unmountAtlas() {
  atlas?.resize.disconnect();
  cancelCamera();
  atlas = null;
}
function fitScale() {
  return Math.min(atlas.viewport.clientWidth / MAP.width, atlas.viewport.clientHeight / MAP.height);
}
function mapGeometry() {
  const width = atlas.viewport.clientWidth;
  const height = atlas.viewport.clientHeight;
  const scale = fitScale() * state.map.z;
  return {
    width,
    height,
    scale,
    left: width / 2 - state.map.x * scale,
    top: height / 2 - state.map.y * scale,
  };
}
function project(point, geometry) {
  return [geometry.left + point[0] * geometry.scale, geometry.top + point[1] * geometry.scale];
}
function paintMap() {
  if (!atlas) return;
  const geometry = mapGeometry();
  if (!geometry.scale) return;
  atlas.layer.style.transform =
    'translate(' + geometry.left + 'px,' + geometry.top + 'px) scale(' + geometry.scale + ')';
  paintTiles(geometry);
  paintSurvey(geometry);
  paintTripLine();
  paintMarkers(geometry);
  const percent = Math.round(state.map.z * 100);
  if (atlas.lastPercent !== percent) {
    atlas.lastPercent = percent;
    atlas.footer.innerHTML = '<span>'+(atlas.surveyVisible?'STUDIO DISTRICT SURVEY · OCEAN BEACH':'ROCKSTAR GAMES · OFFICIAL PRINT MAP')+'</span><span>' + percent + '%</span>';
  }
}
function paintTiles({ width, height, scale, left, top }) {
  const needed = new Set();
  if (scale > 0.20) {
    const half = scale <= 0.52;
    const size = MAP.tile;
    const firstColumn = Math.max(0, Math.floor(-left / (scale * size)));
    const firstRow = Math.max(0, Math.floor(-top / (scale * size)));
    const endColumn = Math.min(Math.ceil(MAP.width / size), Math.ceil((width - left) / (scale * size)));
    const endRow = Math.min(Math.ceil(MAP.height / size), Math.ceil((height - top) / (scale * size)));
    for (let row = firstRow; row < endRow; row++) {
      for (let column = firstColumn; column < endColumn; column++) {
        const filename = column + '-' + row;
        const key = (half ? 'half/' : 'full/') + filename;
        needed.add(key);
        if (atlas.tileNodes.has(key)) continue;
        const node = new Image();
        node.alt = '';
        node.decoding = 'async';
        node.style.left = column * size + 'px';
        node.style.top = row * size + 'px';
        node.width = Math.min(size, MAP.width - column * size);
        node.height = Math.min(size, MAP.height - row * size);
        node.addEventListener(
          'error',
          () => {
            node.hidden = true;
          },
          { once: true },
        );
        node.src = ASSETS + (half ? 'tiles-half/' : 'tiles/') + filename + '.webp';
        atlas.tileNodes.set(key, node);
        atlas.tiles.append(node);
      }
    }
  }
  for (const [key, node] of atlas.tileNodes) {
    if (needed.has(key)) continue;
    node.remove();
    atlas.tileNodes.delete(key);
  }
}
function markerRows(geometry) {
  const m = state.map;
  const pin = findItem('place', m.selected);
  const waypoint = byKey(state.active);
  const choices = visiblePlaces().filter((place) => place !== pin && place !== waypoint);
  if (m.z < 1.45 && !m.region && !m.query && m.category === 'All places') {
    return [
      ...regions.map((region) => ({ ...region, kind: 'region' })),
      ...[pin, waypoint === pin ? null : waypoint]
        .filter((item) => item?.type === 'place')
        .map((place) => ({ ...place, kind: 'place' })),
    ];
  }
  const groups = [];
  for (const place of choices) {
    const [x, y] = project(place.point, geometry);
    if (x < -50 || x > geometry.width + 50 || y < -45 || y > geometry.height + 45) continue;
    const group =
      m.z < 6 && groups.find((group) => Math.hypot(group.x - x, group.y - y) < (m.z < 3 ? 68 : 36));
    if (group) group.places.push(place);
    else groups.push({ x, y, places: [place] });
  }
  const rows = groups.map(({ places: items }) =>
    items.length === 1
      ? { ...items[0], kind: 'place' }
      : {
          id: items.map((item) => item.id).join(','),
          kind: 'cluster',
          point: [0, 1].map((axis) => items.reduce((sum, item) => sum + item.point[axis], 0) / items.length),
          count: items.length,
        },
  );
  for (const place of new Set([pin, waypoint]))
    if (place?.type === 'place') rows.push({ ...place, kind: 'place' });
  return rows;
}
function paintMarkers(geometry) {
  const visible = new Set();
  for (const row of markerRows(geometry)) {
    const [x, y] = project(row.point, geometry);
    if (x < -40 || x > geometry.width + 40 || y < -30 || y > geometry.height + 30) continue;
    const key = row.kind + '/' + row.id;
    const active = row.kind === 'place' && state.active === 'place/' + row.id;
    const selected = row.kind === 'place' && state.map.selected === row.id;
    const noted = row.kind === 'place' && Boolean(state.notes['place/' + row.id]);
    const named = row.kind === 'region' || active || selected || (state.map.z >= 3 && row.id === 'key-lento');
    const signature = [active, selected, noted, named].join();
    visible.add(key);
    let node = atlas.markerNodes.get(key);
    if (!node) {
      node = document.createElement('button');
      node.type = 'button';
      node.dataset.marker = key;
      atlas.markerNodes.set(key, node);
      atlas.markers.append(node);
    }
    if (node.dataset.signature !== signature) {
      node.dataset.signature = signature;
      node.className =
        'marker marker-' + row.kind + (active ? ' waypoint' : '') + (selected ? ' selected' : '');
      node.dataset.action = row.kind === 'region' ? 'explore' : row.kind === 'cluster' ? 'cluster' : 'place';
      node.dataset.id = row.id;
      node.setAttribute(
        'aria-label',
        row.kind === 'cluster'
          ? row.count + ' nearby places'
          : row.title + (active ? ', active waypoint' : '') + (noted ? ', personal note' : ''),
      );
      if (row.kind === 'place') node.setAttribute('aria-pressed', String(selected));
      node.innerHTML =
        '<span class="marker-symbol">' +
        (row.kind === 'cluster'
          ? row.count
          : icon(active ? 'waypoint' : row.kind === 'region' ? 'atlas' : 'place')) +
        '</span>' +
        (noted ? '<span class="note-dot"></span>' : '') +
        (named ? '<span class="pin-label">' + esc(row.title) + '</span>' : '');
    }
    node.style.transform = 'translate3d(' + Math.round(x) + 'px,' + Math.round(y) + 'px,0)';
  }
  for (const [key, node] of atlas.markerNodes) {
    if (visible.has(key)) continue;
    if (node === document.activeElement) atlas.viewport.focus({ preventScroll: true });
    node.remove();
    atlas.markerNodes.delete(key);
  }
}
function mapButton(action, glyph, label) {
  return (
    '<button type="button" class="map-button" data-action="' +
    action +
    '" aria-label="' +
    label +
    '" title="' +
    label +
    '">' +
    (glyph.length === 1 ? glyph : icon(glyph)) +
    '</button>'
  );
}
function setCamera(x, y, z) {
  state.map.x = clamp(x, 0, MAP.width);
  state.map.y = clamp(y, 0, MAP.height);
  state.map.z = clamp(z, 1, 52);
  paintMap();
}
let cameraFrame = 0;
function cancelCamera() {
  cancelAnimationFrame(cameraFrame);
  cameraFrame = 0;
}
function goCamera(x, y, z, animate = false) {
  cancelCamera();
  if (!atlas || reduced.matches || !animate) {
    setCamera(x, y, z);
    save();
    return;
  }
  const from = { ...state.map };
  const start = performance.now();
  function tick(now) {
    const t = clamp((now - start) / 590, 0, 1);
    const progress = 1 - (1 - t) ** 3;
    setCamera(
      from.x + (x - from.x) * progress,
      from.y + (y - from.y) * progress,
      from.z + (z - from.z) * progress,
    );
    if (t < 1) cameraFrame = requestAnimationFrame(tick);
    else {
      cameraFrame = 0;
      save();
    }
  }
  cameraFrame = requestAnimationFrame(tick);
}
function zoomMap(factor, point) {
  const geometry = mapGeometry();
  const [x, y] = point || [geometry.width / 2, geometry.height / 2];
  const zoom = clamp(state.map.z * factor, 1, 52);
  if (zoom === 1) return goCamera(MAP.width / 2, MAP.height / 2, 1);
  const newScale = fitScale() * zoom;
  const worldX = (x - geometry.left) / geometry.scale;
  const worldY = (y - geometry.top) / geometry.scale;
  goCamera(worldX - (x - geometry.width / 2) / newScale, worldY - (y - geometry.height / 2) / newScale, zoom);
}
function mapKeyboard(event) {
  if (event.target !== atlas.viewport) return;
  const moves = { ArrowLeft: [-74, 0], ArrowRight: [74, 0], ArrowUp: [0, -74], ArrowDown: [0, 74] };
  if (event.key === '+' || event.key === '=') zoomMap(1.3);
  else if (event.key === '-') zoomMap(1 / 1.3);
  else if (moves[event.key]) {
    const [dx, dy] = moves[event.key];
    const { scale } = mapGeometry();
    goCamera(state.map.x + dx / scale, state.map.y + dy / scale, state.map.z);
  } else return;
  event.preventDefault();
}
function mapWheel(event) {
  event.preventDefault();
  const bounds = atlas.viewport.getBoundingClientRect();
  zoomMap(event.deltaY < 0 ? 1.17 : 1 / 1.17, [event.clientX - bounds.left, event.clientY - bounds.top]);
}
function mapDown(event) {
  if (event.button !== 0 || event.target.closest('button')) return;
  cancelCamera();
  atlas.viewport.setPointerCapture(event.pointerId);
  atlas.pointers.set(event.pointerId, [event.clientX, event.clientY]);
  atlas.viewport.classList.add('dragging');
}
function mapMove(event) {
  if (!atlas.pointers.has(event.pointerId)) return;
  const previous = atlas.pointers.get(event.pointerId);
  const other = [...atlas.pointers].find(([id]) => id !== event.pointerId)?.[1];
  const next = [event.clientX, event.clientY];
  atlas.pointers.set(event.pointerId, next);
  const before = mapGeometry();
  if (other) {
    const distance = (point) => Math.hypot(point[0] - other[0], point[1] - other[1]);
    const zoom = clamp((state.map.z * distance(next)) / Math.max(1, distance(previous)), 1, 52);
    const bounds = atlas.viewport.getBoundingClientRect();
    const origin = [(previous[0] + other[0]) / 2 - bounds.left, (previous[1] + other[1]) / 2 - bounds.top];
    const end = [(next[0] + other[0]) / 2 - bounds.left, (next[1] + other[1]) / 2 - bounds.top];
    const scale = fitScale() * zoom;
    setCamera(
      (origin[0] - before.left) / before.scale - (end[0] - before.width / 2) / scale,
      (origin[1] - before.top) / before.scale - (end[1] - before.height / 2) / scale,
      zoom,
    );
  } else {
    setCamera(
      state.map.x - (next[0] - previous[0]) / before.scale,
      state.map.y - (next[1] - previous[1]) / before.scale,
      state.map.z,
    );
  }
}
function mapUp(event) {
  if (!atlas?.pointers.delete(event.pointerId)) return;
  if (!atlas.pointers.size) {
    atlas.viewport.classList.remove('dragging');
    save();
  }
}
const phoneLayout = () => matchMedia('(max-width: 820px)').matches;
function regionCamera(region, animate) {
  const z = phoneLayout() ? 3.35 : 3.05;
  const [x, y] = region?.point || [MAP.width / 2, MAP.height / 2];
  const offset = phoneLayout() && region ? 65 / (fitScale() * z) : 0;
  goCamera(x, y + offset, region ? z : 1, animate);
}
function fitSelection(place) {
  const { width, height, scale } = mapGeometry();
  const [px, py] = project(place.point, mapGeometry());
  const phone = phoneLayout();
  const room = phone
    ? atlas.sheet.offsetHeight + 77 + (document.body.classList.contains('has-mini') ? 58 : 0)
    : 82;
  const sheetTop = atlas.sheet.getBoundingClientRect().top - atlas.viewport.getBoundingClientRect().top;
  const right = width - (phone ? 70 : py > sheetTop - 25 ? atlas.sheet.offsetWidth + 66 : 85);
  const wantedX = clamp(px, 60, right);
  const wantedY = clamp(py, 118, Math.max(122, height - room));
  if (wantedX !== px || wantedY !== py) {
    goCamera(state.map.x + (px - wantedX) / scale, state.map.y + (py - wantedY) / scale, state.map.z, true);
  }
}
function clusterOpen(id) {
  const cluster = id
    .split(',')
    .map((id) => findItem('place', id))
    .filter(Boolean);
  if (state.map.z >= 5.3) {
    openUtility('cluster', cluster);
    return;
  }
  const midpoint = [0, 1].map(
    (axis) => cluster.reduce((sum, item) => sum + item.point[axis], 0) / cluster.length,
  );
  goCamera(midpoint[0], midpoint[1] + (phoneLayout() ? 250 : 0), Math.min(6, state.map.z * 1.75), true);
}
function sheetDown(event) {
  if (!event.target.closest('.sheet-grip')) return;
  atlas.sheetStart = event.clientY;
  event.target.setPointerCapture(event.pointerId);
}
function sheetUp(event) {
  if (atlas.sheetStart == null) return;
  const distance = event.clientY - atlas.sheetStart;
  atlas.sheetStart = null;
  if (Math.abs(distance) >= 30) setSheet(distance < 0 ? 'expanded' : 'peek');
}
function setSheet(sheet) {
  const previous = document.activeElement?.dataset.action;
  state.map.sheet = sheet;
  renderAtlasSheet();
  if (previous === 'sheet')
    atlas.sheet.querySelector('[data-action="sheet"]')?.focus({ preventScroll: true });
  const select = findItem('place', state.map.selected);
  if (select && sheet === 'expanded') fitSelection(select);
  save();
}

;
const main = document.querySelector('#main');
const detailDialog = document.querySelector('#detail-dialog');
const utilityDialog = document.querySelector('#utility-dialog');
const toast = document.querySelector('#toast');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const icon = (name) =>
  '<span class="icon icon-' + name + '" aria-hidden="true">' + (glyphs[name] || '') + '</span>';
const action = (name, label, cls = '', id = '', symbol = '') =>
  '<button type="button" class="button ' +
  cls +
  '" data-action="' +
  name +
  '" data-id="' +
  esc(id) +
  '">' +
  (symbol ? icon(symbol) : '') +
  esc(label) +
  '</button>';
function sourceLink(url, label, purpose = '') {
  let id;
  if (purpose === 'media') {
    const photo = hdPhotos.find(item => item.original === url);
    const movie = broadcastCredits.find(row => row.watch === url && row.art);
    if (photo) id = 'photo:' + photo.id;
    else if (movie) id = 'film:' + movie.art.split('/').pop();
  } else if (purpose === 'credits') {
    try {
      const target = new URL(url);
      if (target.protocol === 'https:' && !target.username && !target.password) id = target.href;
    } catch { /* A source entry can omit its publisher address. */ }
  } else if (purpose === 'inbox' && isHosted && url === 'http://127.0.0.1:48763') {
    return '<a href="http://127.0.0.1:48763/" target="_blank" rel="noopener noreferrer">' + esc(label) + '</a>';
  }
  return id ? '<button type="button" class="source-credit" data-source="' + esc(id) + '">' + esc(label) + '</button>' : '';
}
const sourceDialog = document.querySelector('#source-dialog');
function openSourceRecord(button) {
  const id = button.dataset.source;
  const photo = hdPhotos.find(item => id === 'photo:' + item.id);
  const film = broadcastCredits.find(row => row.watch && row.art && id === 'film:' + row.art.split('/').pop());
  let body;
  if (film) {
    const file = film.art.split('/').pop().replace(/\.webp$/, '.mp4');
    body = '<video controls playsinline preload="none" poster="'+esc(film.art)+'" src="'+esc(ASSETS+'films/'+file)+'"></video>';
  } else if (photo) {
    body = '<img class="source-image" src="'+esc(ASSETS+'hd/'+photo.id+'-original.jpg')+'" alt="'+esc(photo.title)+'"><p>'+esc(photo.author)+'</p>';
  } else if (button.closest('.credits-page') && id.startsWith('https://')) {
    body = '<p class="source-address">'+esc(id)+'</p>';
    if ([discoverySource,'https://github.com/fbritoferreira/gta6','https://creativecommons.org/licenses/by/4.0/'].includes(id)) {
      body += '<details><summary>Map licence and attribution</summary><pre>'+esc(openMapData.license)+'</pre></details>'+
        '<details><summary>Icon licence</summary><pre>'+esc(openMapData.iconLicense)+'</pre></details>';
    }
  } else return;
  sourceDialog.innerHTML='<div class="source-reader"><form method="dialog"><button class="button" autofocus>Close</button></form>'+
    kicker(film?'Film':photo?'Full resolution':'Source credit')+'<h2 id="source-title">'+esc(button.textContent)+'</h2>'+body+'<p role="status"></p></div>';
  const medium=sourceDialog.querySelector('video,img');
  if(medium) medium.addEventListener('error',()=>{const status=sourceDialog.querySelector('[role=status]');
    if(!status || !medium.isConnected) return;
    status.textContent=photo?'The full-resolution photo is unavailable on this device. Close this viewer to return to the gallery preview.':'The film is unavailable on this device. Reconnect and open it again.';});
  sourceDialog.showModal();
}
document.addEventListener('click', event=>{
  const button=event.target.closest('[data-source]');
  if(button) openSourceRecord(button);
  if(event.target.closest('#source-dialog a')) sourceDialog.close();
});
sourceDialog.addEventListener('close',()=>sourceDialog.replaceChildren());
window.addEventListener('hashchange',()=>{if(sourceDialog.open) sourceDialog.close();});
const picture = (src, alt = '', cls = '', lazy = true) =>
  '<img class="' +
  cls +
  '" src="' +
  esc(src) +
  '" alt="' +
  esc(alt) +
  '" ' +
  (lazy ? 'loading="lazy" ' : '') +
  'decoding="async">';
const kicker = (label) => '<p class="kicker">' + esc(label) + '</p>';
const primaryViews = {
  discover: ['Map', 'atlas'],
  catalog: ['Catalog', 'search'],
  guides: ['Guides', 'guide'],
  session: ['My Session', 'session'],

};
const entryViews = new Set(['welcome','atlas','radio', ...Object.keys(primaryViews), 'gallery', 'hd', 'discover', 'credits', 'style', 'wardrobe','profiles','field','tonight','routes','legacy','assistant','garage','classic-codes','database','friends','online','cheats']);
let route = null;
const detailInvokers = new Map();
let dismissedItem = null;
let utilityInvoker = null;
let utilityKind = '';
let toastTimer = 0;
let oldScroll = {};
let atlasIndexScroll = 0;
let transition = null;

function pathFor(view, detail, region = state.map.region) {
  return (
    '#' + view + (view === 'atlas' && region ? '/' + region : '') + (detail ? '/' + itemKey(detail) : '')
  );
}
function readRoute() {
  const [raw, ...parts] = location.hash.slice(1).split('/');
  const aliases = { home: 'welcome', missions: 'guides', media: 'gallery' };
  const rawView = aliases[raw] || raw;
  const explicit = entryViews.has(rawView);
  const view = explicit ? rawView : state.intro ? state.lastView : 'welcome';
  const region =
    view === 'atlas' ? (findItem('region', parts[0]) ? parts.shift() : explicit ? '' : state.map.region) : '';
  const [type, id] = parts;
  const detail = byKey(type + '/' + id) || (view === 'guides' && type ? findItem('guide', type) : null);
  return { view, region, detail };
}
function navigate(hash, replace = false, meta = {}) {
  if (location.hash === hash && !replace) return;
  const method = replace || history.state?.studioDrawer ? 'replaceState' : 'pushState';
  if (history.state?.studioDrawer) drawerOrigin='';
  history[method]({ life: true, ...meta }, '', hash);
  applyRoute();
}
function nav(view, replace = false) {
  if (view !== 'welcome') state.intro = true;
  const retained = view === 'atlas' ? findItem('place', state.map.selected) : null;
  navigate(pathFor(view, retained), replace);
}
function showDetail(item, invoker = document.activeElement, options = {}) {
  cancelCamera();
  save();
  detailInvokers.set(itemKey(item), invoker);
  cue('open');
  const returnMap = item.type === 'place' && atlas ? { ...state.map } : null;
  navigate(pathFor(route.view, item), false, { detail: true, resume: Boolean(options.resume), returnMap });
}
function closeDetail() {
  if (!route.detail) return;
  cue('back');
  if (history.state?.detail) history.back();
  else navigate(pathFor(route.view), true);
}
function leaveWelcome(id, invoker) {
  state.intro = true;
  if (id) selectRegion(id, invoker);
  else nav('atlas');
}
let finishOpening = null;
function applyRoute() {
  const next = readRoute();
  const previous = route;
  if (previous?.view !== next.view) {
    if (previous?.view === 'welcome') finishOpening?.();
    if(previous?.view==='assistant')stopDispatch();
    if (previous?.view === 'discover') unmountDiscoveryMap();
    if (previous) {
      oldScroll[previous.view] = scrollY;
      if (atlas) atlasIndexScroll = atlas.index.scrollTop;
    }
    cancelTransition();
    unmountAtlas();
  }
  const regionChanged = next.view === 'atlas' && next.region !== state.map.region;
  const resetRegion = Boolean(history.state?.regionReset);
  const animate = Boolean(history.state?.animate);
  const returnMap = previous?.returnMap;
  next.returnMap = history.state?.returnMap;
  if (resetRegion || animate)
    history.replaceState({ ...history.state, regionReset: false, animate: false }, '');
  if (regionChanged || resetRegion) {
    state.map.region = next.region;
    state.map.selected = '';
    state.map.category = 'All places';
    state.map.query = '';
    state.map.sheet = 'peek';
  }
  route = next;
  if (next.view === 'discover' && previous?.view === 'discover') syncDiscoveryRoute();
  if (next.view === 'database' && previous?.view === 'database') researchView();
  if (next.view === 'catalog' && previous?.view === 'catalog') renderCatalog();
  if (next.view === 'friends' && previous?.view === 'friends') renderFriends();
  if (next.view===previous?.view && ['garage','classic-codes'].includes(next.view)) renderReferenceCollection(next.view);
  if (next.view !== 'welcome') state.intro = true;
  if (next.view !== 'welcome' && entryViews.has(next.view)) state.lastView = next.view;
  if (previous?.view !== next.view) {
    renderHeader();
    renderView();
    if (atlas) atlas.index.scrollTop = atlasIndexScroll;
    scrollTo(0, location.hash.startsWith('#catalog/style/')?0:oldScroll[next.view] || 0);
  }
  if (next.view === 'atlas' && (regionChanged || resetRegion)) {
    renderAtlasPanels();
    regionCamera(mapChoice(), animate && !next.detail);
  }
  if (next.detail?.type === 'place' && atlas) {
    const isNewSelection = state.map.selected !== next.detail.id;
    state.map.selected = next.detail.id;
    if (isNewSelection || previous?.view !== 'atlas') {
      renderAtlasPanels();
      paintMap();
      if (previous) fitSelection(next.detail);
      if (!detailDialog.open)
        atlas.sheet
          .querySelector('[data-action="guide"], .sheet-actions button')
          ?.focus({ preventScroll: true });
    }
  } else if (atlas && previous?.detail?.type === 'place' && !next.detail) {
    if (returnMap && returnMap.region === next.region) state.map = returnMap;
    else state.map.selected = '';
    renderAtlasPanels();
    paintMap();
    focusAtlasInvoker(previous.detail);
  }
  const atlasLink = document.querySelector('.primary-nav a[data-id="atlas"]');
  if (atlasLink) atlasLink.href = pathFor('atlas', findItem('place', state.map.selected));
  const asSheet = atlas && next.detail?.type === 'place';
  if (next.detail && !asSheet) renderDetail(next.detail, Boolean(history.state?.resume));
  else if (detailDialog.open) {
    dismissedItem = previous?.detail;
    detailDialog.close();
    restoreDetailFocus();
    if (atlas) renderAtlasCaption();
  }
  if (previous && previous.view !== next.view && !next.detail) main.focus({ preventScroll: true });
  save();
}
function renderHeader() {
  applyAppearance();
  const bar = document.querySelector('#topbar');
  const view = route.view;
  bar.innerHTML =
    '<a class="brand" href="#discover" data-action="nav" data-id="discover" aria-label="GTA VI Companion App · Map">' +
    '<img class="brand-emblem" src="life/assets/studio-mark.svg" alt=""><span>GTA VI Companion App<small>ELPABLO Studios · Beta</small></span></a>' +
    '<nav class="primary-nav" aria-label="Main navigation">' +
    Object.entries(primaryViews)
      .map(
        ([id, [label, glyph]]) =>
          '<a href="' +
          pathFor(id) +
          '" data-action="nav" data-id="' +
          id +
          '" ' +
          (view === id ? 'aria-current="page"' : '') +
          '>' +
          icon(glyph) +
          esc(label) +
          '</a>',
      )
      .join('') +
    '<button type="button" class="dock-menu" data-action="menu" aria-label="More destinations" aria-haspopup="dialog" aria-controls="utility-dialog"><span class="dock-dots" aria-hidden="true">•••</span>More</button></nav><div class="header-actions">' +
    '<button type="button" class="header-button era-tool" data-preferences="palette" aria-label="Change colour scheme" title="Colour scheme" aria-haspopup="dialog"><span class="palette-wheel" aria-hidden="true"></span></button>'+
    '<button type="button" class="header-button era-tool" data-preferences="typeface" aria-label="Change font" title="Font" aria-haspopup="dialog"><span class="font-symbol" aria-hidden="true">Aa</span></button>'+
    action('search', 'Search', 'header-button', '', 'search') +
    '<button class="header-button menu-button" data-action="menu" aria-haspopup="dialog" aria-controls="utility-dialog" aria-label="Studio menu"><span class="menu-lines" aria-hidden="true"></span><span>Menu</span></button></div>';
  document.body.dataset.view = view;
}
function renderView() {
  switch (route.view) {
    case 'discover': renderDiscoveryMap(); break;
    case 'routes': renderRouteBook(); break;
    case 'catalog': renderCatalog(); break;
    case 'database': researchView(); break;
    case 'cheats': renderCheatCodes(); break;
    case 'garage': case 'classic-codes': renderReferenceCollection(route.view); break;
    case 'legacy': renderLegacy(); break;
    case 'assistant': renderDispatch(); break;
    case 'profiles': renderProfiles(); break;
    case 'wardrobe': renderWardrobe(); break;
    case 'field': renderField(); break;
    case 'tonight': renderTonight(); break;
    case 'welcome':
      renderIntro();
      break;
    case 'atlas':
      mountAtlas();
      break;
    case 'guides':
      renderGuides();
      break;
    case 'online': renderOnline(); break;
    case 'friends': renderFriends(); break;
    case 'session':
      renderSession();
      break;
    case 'radio':
      renderRadio();
      break;
    case 'hd':
      renderHdGallery();
      break;
    case 'gallery':
      renderGallery();
      break;
    case 'credits':
      renderCredits();
      break;
    case 'style':
      renderStyleGuide();
      break;
  }
}
function renderIntro() {
  main.innerHTML =
    '<section class="opening cinematic-opening" aria-label="Welcome to Leonida Life">' +
    '<picture class="opening-photo"><source media="(max-width: 700px) and (orientation: portrait)" srcset="' +
    ASSETS + 'hd/jason-and-lucia-rooftop-portrait-screen.webp 607w, ' + ASSETS + 'hd/jason-and-lucia-rooftop-portrait-detail.webp 1440w" sizes="100vw">' +
    '<img fetchpriority="high" decoding="async" src="'+ASSETS+'hd/jason-and-lucia-rooftop-landscape-screen.webp" srcset="'+
    ASSETS+'hd/jason-and-lucia-rooftop-landscape-screen.webp 1080w, '+ASSETS+'hd/jason-and-lucia-rooftop-landscape-detail.webp 2560w" sizes="100vw" alt="Jason and Lucia on a rooftop above Vice City">' +
    '</picture><div class="opening-scrim"></div>' +
    '<svg class="opening-aperture" aria-hidden="true" focusable="false" viewBox="0 0 1200 760" preserveAspectRatio="xMidYMid slice">' +
    '<path fill="#100e17" fill-rule="evenodd" d="M0 0H1200V760H0Z M381 246H463L519 430L595 246H680L556 517H472Z M700 246H779L719 517H640Z"/></svg>' +
    '<div class="opening-inner"><div class="opening-meta"><span>' +
    icon('waypoint') +
    ' VICE CITY</span>' +
    action('skip', 'Skip intro', 'ghost') +
    '</div><div class="hero-copy">' +
    '<img class="studio-signature" src="' +
    ASSETS +
    'studio-signature.svg" alt="ELPABLO Studios">' +
    '<h1 class="beta-name">Leonida<br><span>Life</span></h1>' +
    '<p class="hero-deck">GTA VI Companion App</p>' +
    '<div class="hero-actions">' +
    action('nav', 'Open the map', 'primary', 'discover', 'atlas') +
    action('nav', 'Browse catalog', 'ghost', 'catalog') + installAction('ghost') +
    '</div></div>' +
    '<img class="game-mark" src="' +
    KIT +
    'artwork/game-logo.webp" alt="Grand Theft Auto VI">' +
    '</div></section><nav class="field-doors" aria-label="Explore the companion">' +
    menuLink('routes','Plan a route') + menuLink('guides','Mission library') + menuLink('legacy','Explore the GTA legacy') + menuLink('assistant','Ask Dispatch') + menuLink('online','GTA Online preview') +
    '</nav><section class="postcard-section" aria-labelledby="postcards-title"><div class="section-line"><div>' +
    '<h2 id="postcards-title">Pick a postcard</h2></div><span class="kicker">SIX REGIONS</span></div>' +
    '<div class="postcard-grid">' +
    regions.map((region) => regionCard(region)).join('') +
    '</div></section>';
  animateOpening(main.querySelector('.cinematic-opening'));
}

function animateOpening(scene) {
  finishOpening?.();
  const aperture=scene.querySelector('.opening-aperture');
  if(reduced.matches || !aperture.animate) return;
  const duration=1700;
  const zoom=aperture.animate([
    {transform:'scale(1)',opacity:1,offset:0},
    {transform:'scale(1.06)',opacity:1,offset:.20},
    {transform:'scale(4.5)',opacity:1,offset:.67},
    {transform:'scale(32)',opacity:0,offset:1},
  ],{duration,easing:'cubic-bezier(.45,.04,.65,1)',fill:'both'});
  // Scrolling advances the reveal without trapping the page or hijacking a swipe.
  const firstScroll=scrollY;
  const advance=()=>{
    const fraction=Math.min(1,Math.max(0,scrollY-firstScroll)/Math.max(1,scene.clientHeight*.42));
    if(fraction>0) zoom.currentTime=Math.max(zoom.currentTime || 0,duration*fraction);
  };
  const finish=()=>{
    removeEventListener('scroll',advance);
    reduced.removeEventListener('change',finish);
    zoom.onfinish=null;
    zoom.oncancel=null;
    zoom.cancel();
    aperture.remove();
    finishOpening=null;
  };
  finishOpening=finish;
  zoom.onfinish=finish;
  zoom.oncancel=finish;
  reduced.addEventListener('change',finish,{once:true});
  addEventListener('scroll',advance,{passive:true});
}
function regionCard(region) {
  return (
    '<button type="button" class="postcard" style="--region-accent:' +
    region.accent +
    '" data-action="explore" data-id="' +
    region.id +
    '">' +
    '<span class="postcard-art"><img src="' +
    region.thumb +
    '" srcset="' +
    region.thumb +
    ' 400w, ' +
    region.image +
    ' 780w" sizes="(max-width: 820px) 46vw, 32vw" alt="" loading="lazy" decoding="async"></span>' +
    '<span class="postcard-copy"><span><strong>' +
    esc(region.title) +
    '</strong><small>' +
    esc(region.district) +
    '</small></span><span class="arrow" aria-hidden="true">↗</span></span></button>'
  );
}
function selectRegion(id, invoker) {
  const region = findItem('region', id);
  if (!region) return;
  const image = invoker?.querySelector('img');
  const from = image?.getBoundingClientRect();
  cancelCamera();
  cue('open');
  if (route.view === 'welcome') state.intro = true;
  navigate(pathFor('atlas', null, id), false, { animate: true, regionReset: true });
  if (from && atlas && !reduced.matches) playPostcard(region, from);
}
function cancelTransition() {
  if (!transition) return;
  transition.cancel();
  transition = null;
}
function playPostcard(region, from) {
  cancelTransition();
  const box = atlas.viewport.getBoundingClientRect();
  const node = document.createElement('img');
  node.src = region.image;
  node.alt = '';
  node.className = 'postcard-flight';
  node.style.cssText =
    'top:' + from.top + 'px;left:' + from.left + 'px;width:' + from.width + 'px;height:' + from.height + 'px';
  document.body.append(node);
  const scale = Math.min(3.4, Math.max(1, box.width / from.width));
  const x = box.left + box.width / 2 - from.left - from.width / 2;
  const y = box.top + box.height * 0.4 - from.top - from.height / 2;
  const animation = node.animate(
    [
      { transform: 'translate(0,0) scale(1)', opacity: 0.98, borderRadius: '8px' },
      {
        transform: 'translate(' + x * 0.85 + 'px,' + y * 0.85 + 'px) scale(' + scale * 0.87 + ')',
        opacity: 0.79,
        offset: 0.45,
      },
      {
        transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')',
        opacity: 0,
        borderRadius: '28px',
      },
    ],
    { duration: 620, easing: 'cubic-bezier(.2,.75,.2,1)' },
  );
  animation.onfinish = animation.oncancel = () => {
    node.remove();
    if (transition === animation) transition = null;
  };
  transition = animation;
}
function explorePlaces() {
  navigate(pathFor('atlas', null, ''), false, { animate: true, regionReset: true });
}
function renderAtlasPanels() {
  const region = mapChoice();
  const title = region?.title || 'Explore Leonida';
  const scroll = atlas.index.scrollTop;
  atlas.frame.style.setProperty('--region-accent', region?.accent || '#ffbc88');
  atlas.index.innerHTML =
    '<div class="index-heading">' +
    kicker('THE FIELD ATLAS') +
    '<h1>' +
    esc(title) +
    '</h1>' +
    '<p>' +
    esc(region?.summary || 'Browse the six regions and find named places on Rockstar’s print map.') +
    '</p></div>' +
    (region
      ? '<button class="index-postcard" data-action="regions" aria-label="Change region">' +
        picture(region.thumb, '', '', false) +
        '<span>Change region <span aria-hidden="true">↗</span></span></button>'
      : '<div class="mini-regions">' + regions.map(regionCard).join('') + '</div>') +
    '<div class="index-places"><div class="index-subhead"><h2>Place index</h2><span>' +
    visiblePlaces().length +
    '</span></div>' +
    '<label class="search-box atlas-search">' +
    icon('search') +
    '<input type="search" id="map-query" aria-label="Find a map place" placeholder="Find a place…" value="' +
    esc(state.map.query) +
    '"></label>' +
    '<div class="map-filter">' +
    filterPicker() +
    '</div><div class="place-list">' +
    placeList() +
    '</div></div>' +
    (region
      ? '<details class="index-region-details"><summary>Region guides and notes</summary><div class="region-resources">' +
        regionResources(region) +
        '</div></details>'
      : '');
  atlas.index.scrollTop = scroll;
  renderAtlasCaption();
  renderAtlasSheet();
}
function renderAtlasCaption() {
  const region = mapChoice();
  const resume = !state.map.selected && resumeItem();
  atlas.caption.innerHTML =
    '<button type="button" class="map-region-chip" data-action="regions" aria-label="Choose region">' +
    '<i></i><span>' +
    esc(region?.title || 'All Leonida') +
    '</span><span aria-hidden="true">⌄</span></button>' +
    '<a class="map-mode-link" href="#discover">Discovery map <span aria-hidden="true">↗</span></a>' +
    (resume ? action('resume', 'Resume guide', 'map-resume', resume.id, 'guide') : '');
}
function filterPicker() {
  return (
    '<label class="filter-control">' +
    icon('filter') +
    '<span class="sr-only">Map category</span><select data-field="category">' +
    POI_CATEGORIES.map(
      (category) =>
        '<option' + (category === state.map.category ? ' selected' : '') + '>' + esc(category) + '</option>',
    ).join('') +
    '</select></label>'
  );
}
function placeList() {
  const list = visiblePlaces();
  return list.length
    ? list
        .map(
          (place) =>
            '<button class="place-row" data-action="place" data-id="' +
            place.id +
            '" ' +
            (place.id === state.map.selected ? 'aria-current="location"' : '') +
            '>' +
            '<span class="row-icon">' +
            icon(state.active === itemKey(place) ? 'waypoint' : 'place') +
            '</span><span><strong>' +
            esc(place.title) +
            '</strong><small>' +
            esc(place.category) +
            ' · ' +
            place.grid +
            '</small></span><span aria-hidden="true">›</span></button>',
        )
        .join('')
    : '<p class="fine empty-inline">No places match these filters.</p>';
}
function renderAtlasSheet() {
  const place = findItem('place', state.map.selected);
  const region = mapChoice();
  const expanded = state.map.sheet === 'expanded';
  atlas.sheet.dataset.sheet = state.map.sheet;
  atlas.sheet.dataset.hasPlace = String(Boolean(place));
  const sheetBar =
    '<div class="sheet-mobile-head"><button class="sheet-grip" type="button" data-action="sheet" aria-label="' +
    (expanded ? 'Collapse' : 'Expand') +
    ' map sheet" aria-expanded="' +
    expanded +
    '"><span></span></button></div>';
  const dismiss =
    '<button type="button" class="icon-button close-sheet" data-action="close-detail" aria-label="Close place detail">×</button>';
  if (!place) {
    atlas.sheet.innerHTML =
      sheetBar +
      '<div class="sheet-body region-sheet"><div class="sheet-summary"><div>' +
      kicker(region ? region.district : 'OFFICIAL PRINT MAP') +
      '<h2>' +
      esc(region?.title || 'Explore Leonida') +
      '</h2></div>' +
      '<button class="icon-button" data-action="regions" aria-label="Choose a postcard">' +
      icon('atlas') +
      '</button></div>' +
      '<p>' +
      esc(region?.summary || 'Choose a region or browse the official map.') +
      '</p>' +
      '<button class="button compact sheet-places" type="button" data-action="sheet" aria-expanded="' +
      expanded +
      '">' +
      (expanded ? 'Collapse' : 'Browse ' + visiblePlaces().length + ' places') +
      '</button>' +
      '<div class="region-extra"><label class="search-box sheet-search">' +
      icon('search') +
      '<input type="search" id="sheet-query" aria-label="Find a map place" placeholder="Find a place…" value="' +
      esc(state.map.query) +
      '"></label>' +
      '<div class="map-filter">' +
      filterPicker() +
      '</div><div class="place-list">' +
      placeList() +
      '</div>' +
      (region ? '<div class="sheet-meta">' + regionResources(region) + '</div>' : '') +
      '</div></div>';
    return;
  }
  const guide = findItem('guide', place.guide);
  const canRead = allowed(guide, state);
  const art =
    place.id === shop.id ? ASSETS+'deluge-entrance.svg' : place.id === 'key-lento' ? ASSETS + 'keys-flight.webp' : '';
  const active = state.active === itemKey(place);
  atlas.sheet.innerHTML =
    sheetBar +
    '<div class="sheet-art">' +
    (art ? picture(art, '', '', false) : posterLocator(place)) +
    '<span class="sheet-art-caption">' + (place.id === shop.id ? 'Studio entrance illustration' : art ? 'Leonida Keys · region photograph' : 'Rockstar print map · ' + esc(place.grid)) + '</span>' +
    dismiss +
    '</div>' +
    '<div class="sheet-body"><div class="sheet-summary"><div>' +
    kicker('MAP PLACE · GRID ' + place.grid) +
    '<h2>' +
    esc(place.title) +
    '</h2></div>' +
    '<span class="place-seal" title="'+(place.precision?'Source-aligned storefront block':'Labelled on the official map')+'">' +
    icon('place') +
    '</span></div>' +
    '<p class="place-summary">' +
    esc(place.summary) +
    '</p>' +
    '<div class="sheet-actions">' +
    (canRead
      ? action('guide', 'Open guide', 'primary', guide.id, 'guide')
      : guide
        ? action('guide', 'View locked guide', 'primary', guide.id, 'spoiler-lock')
        : action('add', 'Add to session', 'primary', itemKey(place), 'session')) +
    action(
      'waypoint',
      active ? 'Waypoint set' : 'Set waypoint',
      active ? 'active-waypoint' : '',
      place.id,
      'waypoint',
    ) +
    '</div>' +
    placeMissionIndex(place) + routeSheetActions(place) + pilotActions(place) + '<div class="sheet-meta"><p class="fine">' +
    esc(place.caption || 'Named on Rockstar’s print map') +
    '</p>' +
    (canRead
      ? '<button class="inline-button" data-action="add" data-id="' +
        itemKey(place) +
        '">Add place to session</button>'
      : '') +
    '<label class="note-field"><span>' +
    icon('note') +
    ' Personal note</span><textarea data-field="place-note" maxlength="600" data-id="' +
    itemKey(place) +
    '" placeholder="Add a reminder for this stop…">' +
    esc(state.notes[itemKey(place)] || '') +
    '</textarea></label>' +
    '<p class="fine mono">' +
    place.point.join(' / ') +
    ' · ' +
    place.revision +
    '</p>' +
    sourceLink(place.source, place.precision ? 'Storefront reference' : 'Official map source') +
    '</div></div>';
}
function regionResources(region) {
  const guideRows = companionGuides.filter((guide) => guide.region === region.id && allowed(guide, state));
  const photo = hdPhotos.findIndex(item => item.id.startsWith(region.id + '-'));
  return (
    '<h3>Regional guides</h3>' +
    regionalExtras(region) +
    (guideRows.length
      ? guideRows.map((guide) => action('guide', guide.title, 'quiet', guide.id, 'guide')).join('')
      : '<p class="fine">There are no chapter-eligible local guides for this region.</p>') +
    '<label class="note-field"><span>' +
    icon('note') +
    ' Region note</span><textarea maxlength="600" data-field="place-note" data-id="' +
    itemKey(region) +
    '" placeholder="Add a note for this region…">' +
    esc(state.notes[itemKey(region)] || '') +
    '</textarea></label>' +
    (photo >= 0 ? action('hd-open', 'View region in HD', '', photo) : '') +
    sourceLink(region.source, 'Postcard source')
  );
}
function setMapFilter() {
  for (const list of atlas.frame.querySelectorAll('.place-list')) list.innerHTML = placeList();
  const count = atlas.index.querySelector('.index-subhead span');
  if (count) count.textContent = visiblePlaces().length;
  const toggle = atlas.sheet.querySelector('.sheet-places');
  if (toggle && state.map.sheet === 'peek')
    toggle.textContent = 'Browse ' + visiblePlaces().length + ' places';
  paintMap();
  save();
}
function selectPlace(id, invoker) {
  const place = findItem('place', id);
  if (!place) return;
  if (!atlas) return navigate(pathFor('atlas', place, place.region));
  if (route.detail === place) return fitSelection(place);
  showDetail(place, invoker);
}
function readProgress(guide) {
  const done = recordFor(guide).steps.length;
  return {
    done,
    total: guide.steps.length,
    first: guide.steps.find((step) => !recordFor(guide).steps.includes(step.id)),
  };
}
function renderDetail(item, resume = false) {
  const focusAfter = !detailDialog.open;
  const restoreToast = toast.parentElement === detailDialog;
  if (!allowed(item, state)) {
    detailDialog.innerHTML =
      '<div class="dialog-top">' +
      kicker('SPOILER HIDDEN') +
      closeButton('close-detail') +
      '</div>' +
      '<div class="locked-detail">' +
      icon('spoiler-lock') +
      '<h2 id="detail-title">Chapter locked</h2>' +
      '<p>This entry is beyond the chapter selected in your spoiler settings.</p>' +
      action('reveal', 'Reveal this entry', 'primary', itemKey(item), 'spoiler-lock') +
      '</div>';
  } else if (item.type === 'entry') {
    detailDialog.innerHTML = entryDetail(item);
  } else if (item.type === 'guide') {
    const { done, total } = readProgress(item);
    const huntPin=item.huntPin && discoveryRecords().byId.get(item.huntPin);
    detailDialog.innerHTML =
      '<div class="dialog-top">' +
      kicker('FIELD GUIDE · ' + chapterName(item.chapter)) +
      closeButton('close-detail') +
      '</div>' +
      (item.id === 'gone-fishing'
        ? '<div class="guide-art">' + picture(ASSETS + 'keys-flight.webp', '', '', false) + '</div>'
        : '') +
      '<div class="guide-body"><div class="guide-heading"><h2 id="detail-title">' +
      esc(item.title) +
      '</h2>' +
      (item.summary ? '<p>' + esc(item.summary) + '</p>' : '') +
      (huntPin?.shot?'<figure class="hunt-photo">'+picture(discoveryCaptureBase+encodeURIComponent(huntPin.shot),huntPin.name)+
        '<figcaption>Gameplay capture at the recorded pin</figcaption></figure>':'')+
      (item.id==='randys-wish-list'?catalogAnchor('#catalog/study/zorrusso','See five views of the Zorrusso','class="button"'):'')+
      '</div>' +
      '<div class="guide-actions">' +
      action(
        'add',
        sessionStop(item) ? 'In My Session' : 'Add to session',
        'primary',
        itemKey(item),
        'session',
      ) +
      '<button type="button" class="button" data-preferences="narration">Read aloud</button>' +
      action('close-detail', atlas ? 'Back to map' : 'Back', '', '', 'atlas') +
      '</div>' +
      (item.prerequisite
        ? '<p class="prerequisite"><strong>Before you start</strong> ' + esc(item.prerequisite) + '</p>'
        : '') +
      encounterDirections(item) +
      (item.repeatable
        ? '<p class="fine">Earlier runs: ' +
          (recordFor(item).runs?.length || 0) +
          '</p>' +
          (done === total ? action('restart-activity', 'Start another run', '', item.id) : '')
        : '') +
      '<div class="checklist-heading"><h3>Walkthrough steps</h3><span id="step-status" aria-live="polite">' +
      progressLabel(done, total) +
      '</span></div>' +
      '<progress id="guide-progress" aria-label="Objective progress" value="' +
      done +
      '" max="' +
      total +
      '"></progress>' +
      '<ol class="steps">' +
      item.steps
        .map(
          (step, index) =>
            '<li><label><input type="checkbox" data-field="step" data-id="' +
            step.id +
            '" ' +
            (recordFor(item).steps.includes(step.id) ? 'checked' : '') +
            '>' +
            '<span><span class="step-title">' +
            (step.title ? esc(step.title) : 'Step ' + (index + 1)) +
            '</span><span>' +
            esc(step.body) +
            '</span></span></label>' +
            (item.stepPaths?.[index] ? '<a class="step-reference" href="'+esc(item.stepPaths[index])+'">'+
              (item.stepPaths[index].startsWith('#discover/search/') ? 'Find locations in the atlas' :
               item.stepPaths[index].startsWith('#discover/') ? 'Open map location' :
               item.stepPaths[index].startsWith('#catalog/card/') ? 'Card details and sightings' :
               item.stepPaths[index] === '#garage' ? 'Open vehicle compendium' : 'Open guide')+'</a>'+pinPreviewButton(item.stepPaths[index],step.title) : '')+'</li>',
        )
        .join('') +
      '</ol>' +
      (item.optional
        ? '<details class="optional"><summary>Optional objective · before leaving camp</summary><p>' +
          esc(item.optional) +
          '</p></details>'
        : '') +
      (item.planning
        ? '<details class="optional"><summary>' +
          esc(item.planning.title) +
          '</summary><ul>' +
          item.planning.items.map((instruction) => '<li>' + esc(instruction) + '</li>').join('') +
          '</ul></details>'
        : '') +
      missionReferencePanel(item) +
      (item.platform ? '<p class="fine">'+esc(item.platform)+'</p>' : '') + '</div>';
  } else {
    detailDialog.innerHTML =
      '<div class="dialog-top">' +
      kicker((item.type === 'mission' ? 'MISSION INDEX' : 'ATLAS') + ' · ' + chapterName(item.chapter)) +
      closeButton('close-detail') +
      '</div><div class="guide-body">' +
      '<h2 id="detail-title">' +
      esc(item.title) +
      '</h2><p>' +
      esc(item.summary || 'Mission reference and field notes.') +
      '</p>' +
      '<div class="guide-actions">' +
      (item.guide ? action('guide', 'Open walkthrough', 'primary', item.guide, 'guide') : '') +
      action('add', sessionStop(item) ? 'In My Session' : 'Add to session', '', itemKey(item), 'session') +
      '</div>' +
      (item.type === 'mission' ? missionReferencePanel(item) : '') +
      sourceLink(item.source, item.type === 'mission' ? 'Walkthrough source · PowerPyx' : 'View source') +
      '</div>';
  }
  if (restoreToast) detailDialog.append(toast);
  if (!detailDialog.open) detailDialog.showModal();
  detailDialog.scrollTop = 0;
  if (resume && allowed(item, state) && item.type === 'guide') {
    const first = detailDialog.querySelector('input[data-field="step"]:not(:checked)');
    first?.focus({ preventScroll: true });
    first?.closest('li').scrollIntoView({ block: 'center' });
  } else if (focusAfter)
    detailDialog.querySelector('[data-action="close-detail"]')?.focus({ preventScroll: true });
}
function closeButton(name) {
  return '<button type="button" class="icon-button" data-action="' + name + '" aria-label="Close">×</button>';
}
function progressLabel(done, total) {
  return done === total ? 'Complete · ' + total + '/' + total : done + ' of ' + total + ' complete';
}
function tickStep(input) {
  const guide = route.detail;
  if (!allowed(guide, state) || guide.type !== 'guide') return;
  const id = input.dataset.id;
  const record = recordFor(guide);
  record.steps = input.checked
    ? [...new Set([...record.steps, id])]
    : record.steps.filter((step) => step !== id);
  updateRecord(guide, record);
  state.lastGuide = guide.id;
  save();
  const { done, total } = readProgress(guide);
  detailDialog.querySelector('#step-status').textContent = progressLabel(done, total);
  detailDialog.querySelector('#guide-progress').value = done;
  cue(input.checked ? 'done' : 'click');
  if (
    guide.repeatable &&
    (done === total || detailDialog.querySelector('[data-action="restart-activity"]'))
  ) {
    renderDetail(guide);
    detailDialog.querySelector('[data-id="' + id + '"]')?.focus();
  }
  if (input.checked)
    notifyUser('Marked objective complete.', () => {
      if (input.isConnected) input.checked = false;
      const latest = recordFor(guide);
      latest.steps = latest.steps.filter((step) => step !== id);
      updateRecord(guide, latest);
      save();
      if (route.detail === guide) renderDetail(guide);
    });
}
function notifyUser(message, undo) {
  const inside = detailDialog.open ? detailDialog : utilityDialog.open ? utilityDialog : document.body;
  if (toast.parentElement !== inside) inside.append(toast);
  toast.querySelector('span').textContent = message;
  const button = toast.querySelector('button');
  button.hidden = !undo;
  button.onclick = undo
    ? () => {
        toast.hidden = true;
        undo();
      }
    : null;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toast.hidden = true), undo ? 8000 : 3200);
}
function focusAtlasInvoker(item) {
  const invoker = detailInvokers.get(itemKey(item));
  const marker = atlas.markers.querySelector('[data-id="' + item.id + '"]');
  const row = atlas.frame.querySelector(
    (phoneLayout() ? '.map-sheet' : '.atlas-index') + ' .place-row[data-id="' + item.id + '"]',
  );
  const fallback = invoker?.matches('.place-row') ? row : marker || row;
  (invoker?.isConnected ? invoker : fallback || atlas.viewport)?.focus({ preventScroll: true });
}
function restoreDetailFocus() {
  if (!dismissedItem) return;
  const invoker = detailInvokers.get(itemKey(dismissedItem));
  if (invoker?.isConnected && invoker !== document.body) invoker.focus({ preventScroll: true });
  else if (route.detail?.type === 'place' && atlas) {
    atlas.sheet.querySelector('[data-action="guide"], .sheet-actions button')?.focus({ preventScroll: true });
  }
  dismissedItem = null;
  if (toast.parentElement === detailDialog) document.body.append(toast);
}
function initialise() {
  document.querySelector('#storage-warning').textContent = storageProblem;
  if (!location.hash || location.hash === '#main') {
    const view = readRoute().view;
    history.replaceState(
      { life: true },
      '',
      pathFor(view, view === 'atlas' ? findItem('place', state.map.selected) : null),
    );
  }
  const entry = readRoute();
  if (entry.detail && !history.state?.detail) {
    const deepLink = location.hash;
    history.replaceState({ life: true }, '', pathFor(entry.view, null, entry.region));
    history.pushState({ life: true, detail: true }, '', deepLink);
  }
  applyRoute();
  const header = document.querySelector('#topbar');
  new ResizeObserver(() =>
    document.body.style.setProperty('--bar-actual', header.offsetHeight + 'px'),
  ).observe(header);
  addEventListener('popstate', applyRoute);
  addEventListener('hashchange', () => {
    const next = readRoute();
    if (['friends','database','garage','classic-codes','discover'].includes(next.view) || next.view !== route.view || next.region !== route.region || next.detail !== route.detail)
      applyRoute();
  });
  detailDialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDetail();
  });
  detailDialog.addEventListener('close', restoreDetailFocus);
  utilityDialog.addEventListener('close', () => {
    const fallback = document.querySelector('.menu-button');
    if (!utilityDialog.open && (!utilityInvoker?.isConnected || document.activeElement===document.body || utilityInvoker===document.activeElement))
      (utilityInvoker?.isConnected ? utilityInvoker : fallback)?.focus({ preventScroll: true });
    if (toast.parentElement === utilityDialog) document.body.append(toast);
  });
  document.addEventListener(
    'error',
    (event) => {
      if (event.target instanceof HTMLImageElement) {
        event.target.classList.add('missing-art');
        if (event.target.matches('.map-base')) {
          atlas?.caption.insertAdjacentHTML(
            'beforeend',
            '<span class="map-warning" role="status">Map image missing. The place index is still available.</span>',
          );
        }
      }
    },
    true,
  );
}
