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
