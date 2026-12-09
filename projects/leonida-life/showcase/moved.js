// The portfolio copy is a showcase only (9 December 2026). play.html sends visitors to leonidalife.app with the same deep
// link. A browser that has progress saved under this address is offered a download of each playthrough first, in the
// format the app's own "Export this playthrough" writes (life/profiles.js, downloadProfile), so "Import a copy" on
// leonidalife.app accepts it. Nothing is deleted from this browser.
const home = 'https://leonidalife.app/play.html';
// The address is fixed, so any deep link (#friends/<code>, #discover/trail/..., #catalog/...) can be passed on as it is.
const target = home + location.hash;

// Retire the old offline copy so this page, not a cached app, answers from now on. Only the app's own: the portfolio on
// the same origin has its own service worker (scope /) and caches (pmcneill-*), which stay.
const appScope = new URL('./', location.href).href;
const appCache = (key) => key.startsWith('ll-') || key.startsWith('leonida-');
try { navigator.serviceWorker?.getRegistrations().then(rows => rows.filter(row => row.scope === appScope).forEach(row => row.unregister())); } catch {}
try { caches?.keys().then(keys => keys.filter(appCache).forEach(key => caches.delete(key))); } catch {}

function playthroughs() {
  const names = new Map([['leonida-life-v2', 'My playthrough']]), found = [];
  let keys = [];
  try { keys = Object.keys(localStorage); } catch { return found; }
  for (const key of keys) {
    if (!key.startsWith('leonida-profiles-')) continue;
    try { for (const row of JSON.parse(localStorage.getItem(key)) || []) if (row && typeof row.key === 'string' && typeof row.name === 'string') names.set(row.key, row.name); } catch {}
  }
  for (const key of keys) {
    if (key !== 'leonida-life-v2' && !key.startsWith('leonida-save-')) continue;
    try {
      const save = JSON.parse(localStorage.getItem(key));
      if (save && typeof save === 'object' && !Array.isArray(save)) found.push({key, name: (names.get(key) || 'My playthrough').slice(0, 60), save});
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

const found = playthroughs();
if (!found.length) location.replace(target);
else {
  document.querySelector('#go').href = target;
  document.querySelector('#open').href = target;
  const list = document.querySelector('#list');
  for (const item of found) {
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'primary';
    button.textContent = 'Download "' + item.name + '"';
    button.addEventListener('click', () => { download(item); button.textContent = 'Downloaded "' + item.name + '"'; });
    list.append(button);
  }
  document.querySelector('#saves').hidden = false;
}
