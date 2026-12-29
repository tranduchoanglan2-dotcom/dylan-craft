/* Which showreel plays: the hero video, its poster and the player always change together.
   Choose with the G panel (Showreel) or ?reel=scroll | build | split | original. The choice is remembered.
   Change DEFAULT to decide what visitors get. Independent of the motion version (?motion=).
   Loaded in <head>: the videos in index.html have no src, so only the chosen file is ever requested. */
(function () {
  var DEFAULT = 'split', KEY = 'dc:reel';
  var LIST = { original: ['Original', 'showreel'], scroll: ['Scroll', 'showreel-scroll'], build: ['Build', 'showreel-build'], split: ['Split', 'showreel-split'] };
  var has = function (v) { return Object.prototype.hasOwnProperty.call(LIST, v); }, id = new URLSearchParams(location.search).get('reel');
  try { if (has(id)) localStorage.setItem(KEY, id); else id = localStorage.getItem(KEY); } catch (e) {}
  if (!has(id)) id = DEFAULT;
  var film = function () { return 'assets/video/' + LIST[id][1] + '.mp4'; };

  var REEL = window.REEL = {
    LIST: LIST,
    get id() { return id; },
    // called right behind each <video> tag, before the page goes on
    fit: function (v) { if (v.hasAttribute('data-reel-video')) v.poster = 'assets/img/' + LIST[id][1] + '.webp'; v.src = film(); },
    set: function (next) {
      if (!has(next) || next === id) return; id = next;
      try { localStorage.setItem(KEY, id); } catch (e) {}
      var u = new URL(location.href); if (u.searchParams.has('reel')) { u.searchParams.delete('reel'); history.replaceState(null, '', u.href); }
      var v = document.querySelector('[data-reel-video]'), p = document.querySelector('[data-player-video]'), d = document.querySelector('#player'), box = v.parentNode, open = d && d.open;
      // the poster of the new reel shows until its first frame is there, then WebGL takes over again
      box.classList.remove('gl-on'); if (box._plane) box._plane.ok = false; v._t = null;
      REEL.fit(v); REEL.fit(p); if (open) p.play().catch(function () {}); else if (v._in && !document.documentElement.classList.contains('still')) v.play().catch(function () {});
    }
  };

  // its own line in the G panel, right under the motion version
  document.addEventListener('DOMContentLoaded', function () {
    if (!window.DC) return;
    (DC.panels = DC.panels || []).push(function (g) {
      var o = {}, V = { v: id }; Object.keys(LIST).forEach(function (k) { o[LIST[k][0]] = k; });
      var c = g.add(V, 'v', o).name('Showreel').onChange(REEL.set); if (g.children[0] !== c) g.children[0].domElement.after(c.domElement);
    });
  });
})();
