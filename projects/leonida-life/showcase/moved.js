// The portfolio copy is a showcase only (9 December 2026). play.html sends visitors to leonidalife.app with the same deep
// link. A browser that has progress saved under this address is first offered: a download of each playthrough, in the
// format the app's own "Export this playthrough" writes (life/profiles.js, downloadProfile), so "Import a copy" on
// leonidalife.app accepts it; "Stop sharing" for a friend card started here, whose owner token never leaves this
// address (life/friends.js); and removal of everything the app saved here. Nothing is removed without that last choice.
(() => {
  const home = 'https://leonidalife.app/play.html';
  // The address is fixed, so any deep link (#friends/<code>, #discover/trail/..., #catalog/...) can be passed on as it is.
  const target = home + location.hash;
  const friendEndpoint = 'https://leonida-life-friends.paulmartinmcneill.workers.dev/card';
  const friendToken = /^[A-Za-z0-9_-]{43}$/;
  // Only the app's own keys: the portfolio on the same origin keeps its theme and other settings in keys of its own.
  const appKey = (key) => key.startsWith('leonida-') || key.startsWith('leonida.');
  const $ = (id) => document.getElementById(id);

  // Retire the old offline copy so this page, not a cached app, answers from now on. Only the app's own: the portfolio on
  // the same origin has its own service worker (scope /) and caches (pmcneill-*), which stay.
  const appScope = new URL('./', location.href).href;
  const appCache = (key) => key.startsWith('ll-') || key.startsWith('leonida-');
  try { navigator.serviceWorker?.getRegistrations().then(rows => rows.filter(row => row.scope === appScope).forEach(row => row.unregister())).catch(() => {}); } catch {}
  try { caches?.keys().then(keys => keys.filter(appCache).forEach(key => caches.delete(key))).catch(() => {}); } catch {}

  function storedKeys() {
    try { return Object.keys(localStorage); } catch { return []; }
  }

  function profileNames(keys) {
    const names = new Map([['leonida-life-v2', 'My playthrough']]);
    for (const key of keys) {
      if (!key.startsWith('leonida-profiles-')) continue;
      try { for (const row of JSON.parse(localStorage.getItem(key)) || []) if (row && typeof row.key === 'string' && typeof row.name === 'string') names.set(row.key, row.name); } catch {}
    }
    return names;
  }

  function playthroughs(keys, names) {
    const found = [];
    for (const key of keys) {
      if (key !== 'leonida-life-v2' && !key.startsWith('leonida-save-')) continue;
      try {
        const save = JSON.parse(localStorage.getItem(key));
        if (save && typeof save === 'object' && !Array.isArray(save)) found.push({key, name: (names.get(key) || 'My playthrough').slice(0, 60), save});
      } catch {}
    }
    return found;
  }

  // Friend cards still shared from this address: the friend book of each playthrough, where it holds an owner token.
  function sharedCards(keys, names) {
    const found = [];
    for (const key of keys) {
      if (!key.startsWith('leonida-friends-v1:')) continue;
      try {
        const owner = JSON.parse(localStorage.getItem(key))?.sharing?.owner;
        if (typeof owner === 'string' && friendToken.test(owner)) found.push({key, owner, name: (names.get(key.slice('leonida-friends-v1:'.length)) || 'My playthrough').slice(0, 60)});
      } catch {}
    }
    return found;
  }

  function download(item) {
    const body = {format: 'leonida-playthrough', version: 1, name: item.name, save: item.save};
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([JSON.stringify(body)], {type: 'application/json'}));
    link.download = 'Leonida Life-' + item.name.replace(/[^\w ()-]+/g, '').trim().slice(0, 40) + '.json';
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  }

  // The same request the app's own Stop sharing sends. Only after the service confirms is the token forgotten here.
  async function stopSharing(card) {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);
    let res;
    try {
      res = await fetch(friendEndpoint, {method: 'DELETE', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
        headers: {Authorization: 'Bearer ' + card.owner}, signal: stop.signal});
    } finally { clearTimeout(timer); }
    if (!res.ok) { const error = Error('refused'); error.status = res.status; throw error; }
    try {
      const book = JSON.parse(localStorage.getItem(card.key));
      if (book?.sharing?.owner === card.owner) { delete book.sharing; localStorage.setItem(card.key, JSON.stringify(book)); }
    } catch {}
  }

  const why = (error) => error?.status === 429 ? 'The service is busy. Try again in a minute.' : 'Check your connection and try again.';

  // Everything the app kept under this address: its keys, its one database (life/profiles.js) and the Intel model it
  // may have downloaded (life/dispatch-model.js). True only when no key of the app's is left afterwards.
  async function removeEverything() {
    for (const key of storedKeys()) if (appKey(key)) { try { localStorage.removeItem(key); } catch {} }
    try { for (const key of Object.keys(sessionStorage)) if (appKey(key)) sessionStorage.removeItem(key); } catch {}
    try { indexedDB.deleteDatabase('leonida-playthroughs'); } catch {}
    try { (await indexedDB.databases?.() || []).forEach(row => { if (row.name && appKey(row.name)) indexedDB.deleteDatabase(row.name); }); } catch {}
    try { await (await navigator.storage.getDirectory()).removeEntry('leonida-models', {recursive: true}); } catch {}
    let left = true;
    try { left = Object.keys(localStorage).some(appKey); } catch {}
    return !left;
  }

  const keys = storedKeys(), names = profileNames(keys);
  const saves = playthroughs(keys, names);
  let cards = sharedCards(keys, names);

  // Inside someone else's frame nothing here is offered: a page around this one could otherwise dress up its buttons.
  let framed = false;
  try { framed = window.top !== window.self; } catch { framed = true; }
  if (framed) { try { window.top.location = location.href; } catch {} return; }

  // Anything of the app's left here is worth the page, even with nothing to download: it can still be removed.
  if (!keys.some(appKey)) { location.replace(target); return; }
  // An older copy of the page from a cache has none of the newer parts: forward as it did rather than half-work.
  if (!$('card-list') || !$('remove-yes')) { if (!saves.length) location.replace(target); return; }

  $('go').href = target;
  $('open').href = target;

  if (saves.length) {
    for (const item of saves) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'primary';
      button.textContent = 'Download "' + item.name + '"';
      button.addEventListener('click', () => { download(item); button.textContent = 'Downloaded "' + item.name + '"'; });
      $('list').append(button);
    }
    $('saves').hidden = false;
  }

  function drawCards() {
    $('card-list').replaceChildren();
    for (const card of cards) {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'primary';
      button.textContent = 'Stop sharing the card from "' + card.name + '"';
      button.addEventListener('click', async () => {
        button.disabled = true; $('card-status').textContent = 'Stopping…';
        try {
          await stopSharing(card);
          cards = cards.filter(row => row !== card);
          button.textContent = 'Stopped sharing the card from "' + card.name + '"';
          $('card-status').textContent = 'Done. The old friend code no longer works.';
        } catch (error) {
          button.disabled = false;
          $('card-status').textContent = 'That did not go through. ' + why(error);
        }
      });
      $('card-list').append(button);
    }
  }
  drawCards();
  $('cards').hidden = !cards.length;

  $('remove').hidden = false;
  const closeConfirm = () => { $('remove-confirm').hidden = true; $('remove-ask').hidden = false; };
  // The confirmation opens where the first button was, so the second click of a double-click must not count as the
  // answer: Yes ignores it, and ignores anything in the first moments after the question appears.
  let asked = 0;
  $('remove-ask').addEventListener('click', () => {
    asked = Date.now();
    $('remove-warning').textContent = 'This cannot be undone. Anything you have not downloaded is lost.' +
      (cards.length ? ' Your shared friend card is stopped first.' : '');
    $('remove-status').textContent = '';
    $('remove-confirm').hidden = false; $('remove-ask').hidden = true; $('remove-no').focus();
  });
  $('remove-no').addEventListener('click', () => { closeConfirm(); $('remove-ask').focus(); });
  $('remove-yes').addEventListener('click', async (event) => {
    if (event.detail > 1 || Date.now() - asked < 700) return;
    $('remove-yes').disabled = true; $('remove-no').disabled = true;
    try {
      // A card that cannot be stopped keeps its token: removing it would leave the card up with no way to withdraw it.
      for (const card of [...cards]) { await stopSharing(card); cards = cards.filter(row => row !== card); }
    } catch (error) {
      $('remove-yes').disabled = false; $('remove-no').disabled = false; closeConfirm(); drawCards();
      $('remove-status').textContent = 'Nothing was removed: your shared friend card could not be stopped. ' + why(error);
      return;
    }
    const gone = await removeEverything();
    $('remove-yes').disabled = false; $('remove-no').disabled = false;
    if (!gone) {
      closeConfirm();
      $('remove-status').textContent = 'This browser would not let everything be removed. Clear the site data for this address in your browser settings to finish.';
      return;
    }
    for (const id of ['saves', 'cards']) $(id).hidden = true;
    $('remove-confirm').hidden = true;
    $('remove-status').textContent = 'Removed. Nothing from Leonida Life is saved under this address in this browser now.';
    const link = document.createElement('a');
    link.className = 'primary'; link.href = target; link.textContent = 'Open leonidalife.app';
    $('remove-status').after(link);
    link.focus();
  });
})();
