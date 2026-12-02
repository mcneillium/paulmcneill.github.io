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
