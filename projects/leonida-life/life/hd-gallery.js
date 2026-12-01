let hdIndex = 0;
let hdZoom = false;
const hdFile = (item, size) => ASSETS + 'hd/' + item.id + '-' + size + '.webp';

function hdTiles(items) {
  return items
    .map(
      (item) =>
        '<button class="hd-tile" data-action="hd-open" data-id="' +
        hdPhotos.indexOf(item) +
        '">' +
        picture(hdFile(item, 'thumb'), '', '', true) +
        '<span><small>' +
        esc(item.region) +
        '</small><strong>' +
        esc(item.title) +
        '</strong></span></button>',
    )
    .join('');
}
function renderHdGallery() {
  const films = 'https://media-rockstargames-com.akamaized.net/VI/downloads/videos/';
  main.innerHTML =
    '<div class="page-shell hd-page">' +
    pageHeading(
      'FIELD PHOTOGRAPHY',
      'Leonida in HD',
      'Six regions in six frames. Open a photograph to inspect the details or view the original here.',
    ) +
    '<div class="hd-grid">' +
    hdTiles(hdPhotos.slice(0, 6)) +
    '</div>' +
    '<section><h2>Rooftop wallpapers</h2><p>Rockstar composed separate frames for wide screens and phones.</p><div class="hd-grid hd-pair">' +
    hdTiles(hdPhotos.slice(6, 8)) +
    '</div></section>' +
    '<section class="hd-orbit"><div><h2>Florida from space</h2><p>A real-world reference from NASA’s astronaut photography collection. Follow the light along the coast from Miami towards the Keys.</p></div>' +
    hdTiles(hdPhotos.slice(8)) +
    '</section>' +
    '<section><h2>Rockstar films in 4K</h2><p>Play the original films here. Video streams from Rockstar when you press play. The extended film is 14.1 GB.</p><div class="hd-links">' +
    sourceLink(films + 'GTAVI_Launch_Trailer/GTAVI_Launch_Trailer.mp4', 'Launch Trailer · 1 min 29 sec') +
    sourceLink(
      films + 'GTAVI_An_Extended_Look/GTAVI_An_Extended_Look.mp4',
      'An Extended Look · 26 min 48 sec',
    ) +
    sourceLink('https://www.rockstargames.com/VI/media/videos', 'Rockstar video library') +
    '</div></section>' +
    namedView('gallery', 'All gallery collections') +
    '</div>';
}
function hdViewer() {
  return (
    '<div id="hd-stage" tabindex="0" aria-label="Photo detail"></div><div class="hd-caption" aria-live="polite"></div><div class="hd-controls">' +
    action('hd-prev', 'Previous') +
    action('hd-zoom', 'Inspect detail') +
    action('hd-next', 'Next') +
    '</div>'
  );
}
function updateHdViewer() {
  const item = hdPhotos[hdIndex];
  const stage = utilityDialog.querySelector('#hd-stage');
  const zoom = utilityDialog.querySelector('[data-action="hd-zoom"]');
  stage.classList.toggle('zoomed', hdZoom);
  const image = new Image();
  image.alt = item.caption;
  if (!hdZoom) {
    image.sizes = '(max-width: 750px) 92vw, (max-width: 1160px) 94vw, 1120px';
    image.srcset = ['screen', 'detail']
      .map((key) => hdFile(item, key) + ' ' + item.sizes[key][0] + 'w')
      .join(', ');
  } else {
    image.style.width = item.sizes.detail[0] + 'px';
  }
  image.onerror = () => {
    if (!image.isConnected) return;
    const preview = new Image();
    preview.alt = item.caption;
    preview.onerror = () => {
      if (preview.isConnected)
        utilityDialog.querySelector('.hd-image-status').textContent = 'Image unavailable. Reconnect to try again.';
    };
    stage.replaceChildren(preview);
    preview.src = hdFile(item, 'thumb');
    stage.classList.remove('zoomed');
    zoom.textContent = 'Retry HD image';
    zoom.setAttribute('aria-pressed', 'false');
    hdZoom = false;
    utilityDialog.querySelector('.hd-image-status').textContent =
      'HD image unavailable. Showing the small preview.';
  };
  stage.replaceChildren(image);
  image.src = hdFile(item, hdZoom ? 'detail' : 'screen');
  stage.scrollTop = stage.scrollLeft = 0;
  zoom.textContent = hdZoom ? 'Fit image' : 'Inspect detail';
  zoom.setAttribute('aria-pressed', String(hdZoom));
  utilityDialog.querySelector('.hd-caption').innerHTML =
    kicker(item.region) +
    '<h3>' +
    esc(item.title) +
    '</h3><p>' +
    esc(item.caption) +
    '</p><p class="fine">' +
    esc(item.author) +
    '</p><p class="hd-image-status" role="status"></p><div class="hd-links">' +
    sourceLink(item.original, 'Original JPEG · ' + item.dimensions.join(' × ')) +
    sourceLink(item.source, 'Publisher page') +
    '</div>';
}
function moveHd(step) {
  hdIndex = (hdIndex + step + hdPhotos.length) % hdPhotos.length;
  hdZoom = false;
  updateHdViewer();
}
const hdActions = {
  'hd-open': (_, id) => {
    hdIndex = Number(id);
    hdZoom = false;
    openUtility('hd');
  },
  'hd-prev': () => moveHd(-1),
  'hd-next': () => moveHd(1),
  'hd-zoom': () => {
    hdZoom = !hdZoom;
    updateHdViewer();
  },
};
