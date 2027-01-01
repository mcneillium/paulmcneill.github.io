// Counts below each integer coverage threshold from 60 to 100 percent.
// Published one-day quantile_model rows, one per gauge, in the original run.
(() => {
  const counts = [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 3, 5, 5, 6, 12, 13, 18, 39, 75, 115, 185, 282, 384, 487, 569, 619, 642, 655, 659, 659, 659, 659], [11, 11, 11, 11, 13, 19, 19, 22, 27, 30, 32, 34, 38, 44, 47, 53, 57, 68, 77, 84, 93, 107, 119, 139, 156, 183, 209, 237, 267, 318, 370, 427, 476, 519, 557, 591, 623, 643, 652, 657, 659]];
  const slider = document.getElementById('coverage');
  function showCounts() {
    const value = Number(slider.value);
    document.getElementById('limit').textContent = value + '%';
    slider.setAttribute('aria-valuetext', value + ' percent coverage');
    ['familiar','held'].forEach((id,i) => {
      const n = counts[i][value - Number(slider.min)];
      document.getElementById(id).textContent = n;
      document.getElementById(id+'-bar').style.width = 100*n/659+'%';
    });
  }
  slider.addEventListener('input',showCounts);
  showCounts();
  const depth = document.getElementById('depth');
  function showHead() {
    const d = Number(depth.value);
    const a = 15-d;
    document.getElementById('reading').textContent = d.toFixed(1)+' m';
    document.getElementById('head').textContent = '15 − '+d.toFixed(1)+' = '+a.toFixed(1)+' m';
    document.getElementById('difference').textContent = a===6 ? 'Both heads are equal.' :
      'Head at '+(a>6?'A':'B')+' is '+Math.abs(a-6).toFixed(1)+' m higher.';
    document.getElementById('level-a').setAttribute('y1', 96+d*10);
  }
  depth.addEventListener('input',showHead);
  showHead();
  document.querySelectorAll('.tidal input').forEach(el=>el.disabled=false);
})();
