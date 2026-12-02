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
