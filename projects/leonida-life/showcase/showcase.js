// The portfolio's showcase page: screenshot and model switchers. The app, its install button and offline copy live at
// https://leonidalife.app (9 December 2026).
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) location.replace('https://leonidalife.app/play.html');
const previews = [...document.querySelectorAll('.exhibit')];
const links = [...document.querySelectorAll('.switches a')];
function showPreview(hash) {
  const active = previews.find((panel) => '#' + panel.id === hash) || previews[0];
  if (!active) return;
  for (const panel of previews) panel.hidden = panel !== active;
  for (const link of links) {
    if (link.hash === '#' + active.id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}
for (const link of links) {
  link.addEventListener('click', (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null, '', link.hash);
    showPreview(link.hash);
  });
}
showPreview(location.hash);
window.addEventListener('hashchange', () => showPreview(location.hash));

// Keep all three stories available when scripting is disabled.
const modelPicker = document.querySelector('.model-picker');
if (modelPicker) {
  const choices = [...modelPicker.querySelectorAll('a')];
  function selectModel() {
    const selected = choices.find(link => link.hash === location.hash) || choices[0];
    for (const link of choices) {
      document.getElementById(link.hash.slice(1)).hidden = link !== selected;
      if (link === selected) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }
  for (const link of choices) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.replaceState(null, '', link.hash);
      selectModel();
    });
  }
  modelPicker.hidden = false;
  selectModel();
  window.addEventListener('hashchange', selectModel);
}
