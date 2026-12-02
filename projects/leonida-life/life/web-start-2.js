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
const entryViews = new Set(['welcome','atlas','radio', ...Object.keys(primaryViews), 'gallery', 'hd', 'discover', 'credits', 'style', 'wardrobe','profiles','field','tonight','routes','legacy','assistant','garage','classic-codes','database','friends']);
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
    scrollTo(0, oldScroll[next.view] || 0);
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
    '<a class="brand" href="#discover" data-action="nav" data-id="discover" aria-label="Your GTA 6 companion app · Map">' +
    '<img class="brand-emblem" src="life/assets/studio-mark.svg" alt=""><span>Your GTA 6 companion app<small>ELPABLO Studios · Beta</small></span></a>' +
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
    '<p class="hero-deck">Your GTA 6 companion app</p>' +
    '<div class="hero-actions">' +
    action('nav', 'Open the map', 'primary', 'discover', 'atlas') +
    action('nav', 'Browse catalog', 'ghost', 'catalog') + installAction('ghost') +
    '</div></div>' +
    '<img class="game-mark" src="' +
    KIT +
    'artwork/game-logo.webp" alt="Grand Theft Auto VI">' +
    '</div></section><nav class="field-doors" aria-label="Explore the companion">' +
    menuLink('routes','Plan a route') + menuLink('guides','Mission library') + menuLink('legacy','Explore the GTA legacy') + menuLink('assistant','Ask Dispatch') +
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

;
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

;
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
  return {theme:'day',district:'',query:'',layer:'Easter eggs',hide:false,photosOnly:false,limit:28,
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
    '<label class="map-style"><span id="map-style-label">Map style</span><select id="discovery-theme" aria-labelledby="map-style-label"><option value="day">Daylight</option><option value="night">After dark</option><option value="street">Street and rail detail</option><option value="field">Field atlas</option></select></label><span class="discovery-north" aria-hidden="true">↑ N</span><span class="discovery-scale" aria-hidden="true"></span></div>' +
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
function discoveryImage(name) {
  const v=discoveryView;
  if (v.images.has(name)) return v.images.get(name);
  const img=new Image();
  img.onload=()=>{if (discoveryView===v) discoveryPaintSoon();};
  img.src=ASSETS+'discovery/'+name;v.images.set(name,img);return img;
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
  if(overview.complete && overview.naturalWidth) c.drawImage(overview,px(discoveryWorld.x),py(discoveryWorld.y),discoveryWorld.w*g.scale,discoveryWorld.h*g.scale);
  const step=discoveryData.tile;
  if(v.theme==='field' && g.scale>3.1){
    for(let x=Math.floor(-g.left/g.scale/step)*step;x<=(g.w-g.left)/g.scale;x+=step){
      for(let y=Math.floor(-g.top/g.scale/step)*step;y<=(g.h-g.top)/g.scale;y+=step){
        const name=x+'-'+y;if(!discoveryTileSet.has(name))continue;
        const tile=discoveryImage(name+'.svg');
        if(tile.complete && tile.naturalWidth)c.drawImage(tile,px(x),py(y),step*g.scale+.2,step*g.scale+.2);
      }
    }
  }
  if(v.theme!=='field') drawDiscoveryRaster(v,c,g,dpr,()=>{if(discoveryView===v) discoveryPaintSoon();});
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

;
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
      drawDiscoveryRaster(v,c,g,dpr,()=>{if(view===v)requestPaint();});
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
    // The highest bundled level supplies 128 image pixels per source unit.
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
      x:previous?.x??pin.x,y:previous?.y??pin.y,scale:previous?.scale??20,theme:'day',rasters:new Map(),overview:new Image(),frame:0};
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
