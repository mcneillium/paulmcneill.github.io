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
