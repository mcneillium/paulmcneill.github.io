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
