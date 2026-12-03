function rooftopPicture(className,small=false) {
  const root='https://mcneillium.github.io/leonida-life-media/life/assets/hd/jason-and-lucia-rooftop-';
  const variants=shape=>root+shape+'-screen.webp '+(shape==='portrait'?607:1080)+'w'+(small?'':', '+root+shape+'-detail.webp '+(shape==='portrait'?1440:2560)+'w');
  return '<picture class="'+className+'"><source media="(max-aspect-ratio: 4/5)" srcset="'+variants('portrait')+'" sizes="100vw">'+
    '<img src="'+root+'landscape-screen.webp" srcset="'+variants('landscape')+'" sizes="100vw" fetchpriority="high" alt="Jason and Lucia overlooking Vice City at sunset"></picture>';
}

let endStudioIntro;
function showLeonidaArrival(replay=false,full=false) {
  endStudioIntro?.();
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!replay){
    if(reducedMotion.matches)return;
    try {
      if(localStorage.getItem('leonida.arrival.glass'))return;
      localStorage.setItem('leonida.arrival.glass','1');
    } catch {return;}
  }
  const card=document.createElement(full?'dialog':'div');
  card.className=full?'vi-screening':'arrival-card';
  if(full){
    card.setAttribute('aria-label','GTA VI opening');
    card.innerHTML='<video playsinline preload="auto" poster="life/assets/vi-opening.webp" aria-label="GTA VI opening, with music"></video>'+
      '<p role="status" hidden>The opening could not be played.</p><div class="intro-film-controls">'+
      '<button type="button" data-film-retry hidden>Play intro</button><button type="button" autofocus data-film-close>Skip intro</button></div>';
  }else{
    card.setAttribute('aria-hidden','true');
    card.innerHTML='<img class="vi-arrival-art" src="life/assets/vi-opening.webp" alt="" width="960" height="540">';
  }
  document.body.append(card);
  const video=card.querySelector('video');
  const events=new AbortController();
  const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
  let timeout;
  function dismiss(){
    events.abort();clearTimeout(timeout);
    if(video){video.pause();video.removeAttribute('src');video.load();card.close();}
    card.remove();endStudioIntro=null;
  }
  endStudioIntro=dismiss;
  for(const type of ['hashchange','pagehide'])listen(window,type,dismiss);
  listen(reducedMotion,'change',dismiss);
  if(full){
    const retry=card.querySelector('[data-film-retry]'),status=card.querySelector('[role=status]');
    card.showModal();
    video.volume=state.audio.cues;
    video.muted=state.audio.mute || !state.audio.cues;
    function play(){
      status.hidden=true;retry.hidden=true;
      if(!video.getAttribute('src') || video.error)video.src='life/assets/vi-opening.mp4';
      video.play().catch(()=>{if(card.isConnected){retry.hidden=false;status.hidden=false;}});
    }
    listen(video,'error',()=>{retry.hidden=false;status.hidden=false;});
    listen(video,'ended',dismiss);
    listen(retry,'click',play);
    listen(card.querySelector('[data-film-close]'),'click',dismiss);
    listen(card,'cancel',event=>{event.preventDefault();dismiss();});
    play();
  }else{
    for(const type of ['pointerdown','keydown'])listen(window,type,dismiss);
    timeout=setTimeout(dismiss,1350);
  }
}

function revealSection(node){
  if(!node || reduced.matches || !node.animate || document.documentElement.classList.contains('entering-atlas'))return;
  node.animate([{opacity:.4,transformOrigin:'50% 18vh',transform:'translateY(5px) scale(1.027)'},{opacity:1,transformOrigin:'50% 18vh',transform:'none'}],
    {duration:275,easing:'cubic-bezier(.18,.76,.25,1)'});
}
