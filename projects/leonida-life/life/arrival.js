function rooftopPicture(className,small=false) {
  const root='https://mcneillium.github.io/leonida-life-media/life/assets/hd/jason-and-lucia-rooftop-';
  const variants=shape=>root+shape+'-screen.webp '+(shape==='portrait'?607:1080)+'w'+(small?'':', '+root+shape+'-detail.webp '+(shape==='portrait'?1440:2560)+'w');
  return '<picture class="'+className+'"><source media="(max-aspect-ratio: 4/5)" srcset="'+variants('portrait')+'" sizes="100vw">'+
    '<img src="'+root+'landscape-screen.webp" srcset="'+variants('landscape')+'" sizes="100vw" fetchpriority="high" alt="Jason and Lucia overlooking Vice City at sunset"></picture>';
}

const loadingCast = [
  ['lucia','Lucia','Caminos',true], ['jason','Jason','Duval',true],
  ['boobie','Boobie','Ike',false], ['cal','Cal','Hampton',false],
];
let endStudioIntro;
function showLeonidaArrival(replay=false) {
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  if(!replay){
    if(motion.matches)return;
    try {
      if(sessionStorage.getItem('leonida.cast.seen'))return;
      sessionStorage.setItem('leonida.cast.seen','1');
    }catch { /* The opening can also run without device storage. */ }
  }
  document.querySelector('.cast-arrival [data-enter]')?.click();
  const dialog=document.createElement('dialog');
  dialog.className='cast-arrival';
  dialog.setAttribute('aria-label','Leonida Life character opening');
  dialog.innerHTML='<div class="cast-frames" aria-hidden="true"></div><div class="cast-shade"></div>'+
    '<header><img alt="ELPABLO Studios" src="Studio-Kit/assets/studio/studio-lockup.svg"><button type="button" data-sound aria-pressed="false">Music off</button></header>'+
    '<section><img class="cast-wordmark" src="life/assets/leonida-life.svg" alt="Leonida Life"><h2></h2>'+
    '<button type="button" data-next aria-label="Next character portrait"><span></span> &nbsp; →</button></section>'+
    '<footer><button type="button" data-enter autofocus>Enter companion &nbsp; →</button><a href="#profiles">Profiles</a></footer>';
  const frames=dialog.querySelector('.cast-frames'),title=dialog.querySelector('h2'),count=dialog.querySelector('[data-next] span');
  const sound=dialog.querySelector('[data-sound]'),audio=new Audio();
  const events=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:events.signal});
  let index=0,advance,exitTimer,interacted=false;
  function paint(){
    const [key,first,last,wide]=loadingCast[index];
    const frame=document.createElement('picture');
    if(wide){
      const source=document.createElement('source');source.media='(min-aspect-ratio: 1/1)';
      source.srcset='life/assets/arrival-cast/'+key+'-wide.webp';frame.append(source);
    }
    const img=new Image();img.alt='';img.src='life/assets/arrival-cast/'+key+'.webp';frame.append(img);
    frames.append(frame);
    while(frames.children.length>2)frames.firstElementChild.remove();
    title.innerHTML=first+'<br><strong>'+last+'</strong>';
    count.textContent=String(index+1).padStart(2,'0')+' / '+String(loadingCast.length).padStart(2,'0');
  }
  function next(){index=(index+1)%loadingCast.length;paint();}
  function hold(){interacted=true;clearTimeout(exitTimer);}
  function dismiss(){
    if(!dialog.isConnected)return;
    events.abort();clearInterval(advance);clearTimeout(exitTimer);
    audio.pause();audio.removeAttribute('src');audio.load();
    dialog.close();dialog.remove();
    if(endStudioIntro===dismiss)endStudioIntro=undefined;
  }
  function musicOff(){audio.pause();sound.textContent='Music off';sound.setAttribute('aria-pressed','false');}
  on(sound,'click',async()=>{
    hold();
    if(!audio.paused){musicOff();return;}
    if(!audio.getAttribute('src'))audio.src='life/assets/arrival-cast/opening.m4a';
    audio.volume=typeof state!=='undefined' ? Math.min(.75,Math.max(.12,state.audio.cues)) : .55;
    try{await audio.play();sound.textContent='Music on';sound.setAttribute('aria-pressed','true');}
    catch{musicOff();if(dialog.isConnected)sound.textContent='Retry music';}
  });
  on(audio,'ended',musicOff);
  on(dialog.querySelector('[data-enter]'),'click',dismiss);
  on(dialog.querySelector('a'),'click',dismiss);
  on(dialog.querySelector('[data-next]'),'click',()=>{hold();clearInterval(advance);next();});
  on(dialog,'cancel',e=>{e.preventDefault();dismiss();});
  on(document,'visibilitychange',()=>{if(document.hidden)musicOff();});
  on(window,'hashchange',dismiss);on(window,'pagehide',dismiss);
  on(motion,'change',()=>clearInterval(advance));
  endStudioIntro=dismiss;
  document.body.append(dialog);paint();dialog.showModal();
  if(!motion.matches)advance=setInterval(next,3400);
  if(!replay)exitTimer=setTimeout(()=>{if(!interacted)dismiss();},7000);
}

function revealSection(node){
  if(!node || reduced.matches || !node.animate || document.documentElement.classList.contains('entering-atlas'))return;
  node.animate([{opacity:.4,transformOrigin:'50% 18vh',transform:'translateY(5px) scale(1.027)'},{opacity:1,transformOrigin:'50% 18vh',transform:'none'}],
    {duration:275,easing:'cubic-bezier(.18,.76,.25,1)'});
}
