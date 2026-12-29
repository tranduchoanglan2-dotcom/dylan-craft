/* Runs in <head>, before the first paint: sizes the rem, picks the motion version, decides which intro to play.
   Motion versions: mix (the chosen one: grid + the best of cut and scan) | grid | cut | scan | elastic (the first one).
   Change DEFAULT to choose what visitors get. */
(function () {
  var d = document.documentElement, q = new URLSearchParams(location.search);
  var last = 0;
  function size() {
    var w = d.clientWidth || innerWidth; if (w === last) return; last = w;
    // 1rem = 10px of the 1440 Figma frame on desktop, 10px of a 390 phone on mobile
    d.style.fontSize = (innerWidth >= 900 ? w / 144 : Math.min(w, 620) / 39) + 'px';
    dispatchEvent(new Event('dc:size'));
  }
  window.__size = size; // core.js calls it again: by then the scrollbar is there and takes its width
  size(); addEventListener('resize', size); addEventListener('DOMContentLoaded', size);
  // grid lines are one real screen pixel, so they get thinner on sharp screens
  function hair() { d.style.setProperty('--hair', Math.max(0.5, 1 / (devicePixelRatio || 1)) + 'px'); }
  hair(); addEventListener('resize', hair);
  var DEFAULT = 'mix', MODES = ['mix', 'grid', 'cut', 'scan', 'elastic'], mo = q.get('motion');
  try { if (MODES.indexOf(mo) >= 0) localStorage.setItem('dc:version', mo); else mo = localStorage.getItem('dc:version'); } catch (e) {}
  if (MODES.indexOf(mo) < 0) mo = DEFAULT;
  d.setAttribute('data-motion', mo);
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches || q.has('still');
  d.classList.add(still ? 'still' : 'js');
  if (!still) {
    var from = null, seen = null, shot = null;
    try { from = sessionStorage.getItem('dc:from'); seen = sessionStorage.getItem('dc:seen'); sessionStorage.removeItem('dc:from'); shot = sessionStorage.getItem('dc:shot'); sessionStorage.removeItem('dc:shot'); } catch (e) {}
    if (from === 'card' && shot) { var st = document.createElement('style'); st.textContent = '.from-card body::before{background:#111 url(' + shot + ') center/' + (mo === 'scan' ? '100% 100%;image-rendering:pixelated' : 'cover') + '}'; d.appendChild(st); window.__shot = shot; }
    if (q.has('intro')) seen = null;
    d.classList.add(from === 'card' ? 'from-card' : from ? 'from-wipe' : seen ? 'is-back' : 'is-first');
    // never leave the page hidden if a script fails
    window.__failsafe = setTimeout(function () { d.classList.remove('js', 'is-first', 'from-wipe', 'from-card'); d.classList.add('still'); }, 9000);
  }
})();
