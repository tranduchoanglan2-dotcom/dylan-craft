/* How the first screen opens in the mix version. Choose in the G panel (First screen) or in TUNE.mix.intro (motion.js).
   frame  the page's own grid measures everything: window, each word, the film, then it becomes the grid
   reel   the film opens on the whole screen, then folds into its small place
   poster black type on yellow, as large as the screen; the yellow folds into the full stop
   zoom   the camera pulls back out of the full stop
   line   the first one: a progress line that becomes the hero line
   Any scroll, click or key hurries it. home.js calls play(name, page) and gives it the pieces of the page. */
(function () {
  if (!DC.mix || DC.still || !DC.T) return;
  const { $, $$, lerp, clamp, desk, kit: K } = DC, root = document.documentElement;
  const names = { Poster: 'poster', Frame: 'frame', Reel: 'reel', Zoom: 'zoom', 'Line (before)': 'line' };
  const make = (cls, to, tag) => { const e = document.createElement(tag || 'i'); e.className = cls; to.append(e); return e; };
  const layer = () => { const d = make('intro', document.body, 'div'); d.setAttribute('aria-hidden', 'true'); return d; };
  const view = () => ({ l: 0, t: 0, r: root.clientWidth, b: innerHeight }), mixBox = (a, b, k) => ({ l: lerp(a.l, b.l, k), t: lerp(a.t, b.t, k), r: lerp(a.r, b.r, k), b: lerp(a.b, b.b, k) });
  const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
  // a word: from its first to its last letter, capital height
  const word = (row) => { const ch = $$('.ch', row), fs = parseFloat(getComputedStyle(ch[0]).fontSize), r = row.getBoundingClientRect(), y = r.top + r.height / 2 + fs * 0.345; return { l: ch[0].getBoundingClientRect().left, r: ch[ch.length - 1].getBoundingClientRect().right, t: y - fs * 0.686, b: y, fs }; };
  // the four lines of the page: rails, header line, hero line
  const grid = () => ({ l: DC.railL, r: DC.railR, t: $('.head__line').getBoundingClientRect().top, b: $('[data-line="hero"]').getBoundingClientRect().top });
  const gridNow = () => { [$('.head__line'), $('[data-line="hero"]')].forEach((l) => l._now && l._now()); };

  const plays = {
    frame(page) {
      const tl = gsap.timeline(), d = layer(), v = [make('intro__v', d), make('intro__v', d)], h = [make('intro__h', d), make('intro__h', d)], n = [0, 1, 2, 3].map(() => make('intro__n', d)), tag = make('intro__t', d, 'b'), st = { ...view(), a: 0, tag: 0 };
      const put = () => { const W = root.clientWidth, H = innerHeight; v[0].style.transform = `translateX(${st.l}px)`; v[1].style.transform = `translateX(${Math.min(st.r, W - 1)}px)`; h[0].style.transform = `translateY(${st.t}px)`; h[1].style.transform = `translateY(${Math.min(st.b, H - 1)}px)`; [...v, ...h].forEach((e) => { e.style.opacity = st.a; });
        n.forEach((e, i) => { e.style.transform = `translate(${i % 2 ? st.r : st.l}px,${i > 1 ? st.b : st.t}px)`; }); tag.style.opacity = st.tag; tag.style.transform = `translate(${st.l}px,${Math.min(st.b, H - 24)}px)`; if (st.name) tag.textContent = st.name; else tag.textContent = `${Math.round(st.r - st.l)} x ${Math.round(st.b - st.t)}`; };
      // to: a function, measured when the move starts. name: what the tag says once the frame has arrived
      const go = (to, at, dur, name) => { const k = { v: 0 }; let from, end; tl.call(() => { st.name = ''; }, null, at).to(k, { v: 1, duration: dur, ease: 'front', onStart() { from = { ...st }; end = to(); }, onUpdate() { if (!from) return; Object.assign(st, mixBox(from, end, k.v)); if (name && k.v > 0.97) st.name = name(end); } }, at); };
      const [a, b, c] = page.rows, fs = (e) => `Archivo Expanded, ${Math.round(e.fs)} px`, rise = (r, at) => tl.add(K.title($('.k', r), { }).timeScale(1.15), at);
      tl.to(st, { a: 0.6, tag: 1, duration: 0.3, ease: 'none' }, 0);
      go(() => word(a), 0.15, 0.9, fs); rise(a, 0.5); go(() => word(b), 1.15, 0.55, fs); rise(b, 1.2); go(() => word(c), 1.75, 0.55, fs); rise(c, 1.8);
      tl.add(K.slide('.hero__title .period', { duration: 0.5, stagger: 0 }), 2.45);
      go(() => box(page.slot), 2.4, 0.75); tl.add(page.film(), 2.85);
      tl.add(page.rest({ lines: false }), 2.3);
      go(grid, 3.3, 0.85); tl.to(st, { a: () => parseFloat(getComputedStyle(root).getPropertyValue('--la')) || 0.2, duration: 0.85, ease: 'front' }, 3.3).to(st, { tag: 0, duration: 0.2, ease: 'none' }, 3.4).set('.rails, .head__rail', { opacity: 1 }, 4.16).call(() => { gridNow(); d.remove(); }, null, 4.16);
      gsap.set('.rails, .head__rail', { opacity: 0 }); tl.eventCallback('onUpdate', put); put(); return tl;
    },

    reel(page) {
      const tl = gsap.timeline(), st = { k: 0 }; let to; const put = () => { to = box(page.slot); page.place(mixBox(view(), to, st.k), st.k); }; put();
      tl.add(page.film(0.95), 0).to(st, { k: 1, duration: 1.25, ease: 'front', onUpdate: put, onComplete: page.release }, 1.35);
      tl.add(K.title(page.rows.map((r) => $('.k', r))), 1.75).add(K.slide('.hero__title .period', { duration: 0.6, stagger: 0 }), 2.45).add(page.rest(), 2.05); return tl; // the words wait until the film has left their place
    },

    poster(page) {
      const tl = gsap.timeline(), h1 = $('.hero__title'), dot = $('.period', h1), d = layer(), cl = h1.cloneNode(true), W = root.clientWidth, H = innerHeight; d.classList.add('intro--y');
      const r = h1.getBoundingClientRect(), rr = page.rows.map((e) => word(e)), end = box(dot), wide = Math.max(...rr.map((q) => q.r - q.l)), top = rr[0].t, tall = rr[2].b - top, pad = desk() ? 0.036 : 0.05, S = Math.min((W * (1 - pad * 2)) / wide, (H * 0.88) / tall);
      cl.removeAttribute('data-hero-title'); cl.style.cssText = `left:${r.left}px;top:${r.top}px;bottom:auto;margin:0;color:#111`; d.append(cl); const rows2 = $$('.hero__row', cl); $('.period', cl).style.visibility = 'hidden';
      // the poster is centred, its second word sits on the right; all of it slides home while the yellow folds
      const from = { s: S, x: (W - wide * S) / 2 - (rr[0].l - r.left) * S - r.left, y: (H - tall * S) / 2 - (top - r.top) * S - r.top }, shift = wide - (rr[1].r - rr[1].l), st = { k: 0, o: 0 }, all = [h1, cl]; all.forEach((e) => { e.style.transformOrigin = '0 0'; });
      const put = () => { const k = st.k, s = lerp(from.s, 1, k), tr = `translate(${lerp(from.x, 0, k)}px,${lerp(from.y, 0, k)}px) scale(${s})`; all.forEach((e) => { e.style.transform = tr; }); [page.rows[1], rows2[1]].forEach((e) => { e.style.transform = `translateX(${lerp(shift, 0, k)}px)`; }); const z = mixBox({ l: 0, t: H * (1 - st.o), r: W, b: H }, end, k); d.style.clipPath = `inset(${z.t}px ${W - z.r}px ${H - z.b}px ${z.l}px)`; };
      dot.style.opacity = 0; h1.style.opacity = 0; put(); // the real title only shows once the yellow starts to fold
      tl.to(st, { o: 1, duration: 0.6, ease: 'front', onUpdate: put }, 0); rows2.forEach((e, i) => tl.add(K.title($('.k', e)).timeScale(1.1), 0.3 + i * 0.1));
      tl.set(h1, { opacity: 1 }, 1.5).to(st, { k: 1, duration: 1.3, ease: 'front', onUpdate: put }, 1.55).call(() => { dot.style.opacity = ''; h1.style.opacity = h1.style.transform = h1.style.transformOrigin = page.rows[1].style.transform = ''; d.remove(); }, null, 2.87);
      tl.add(page.rest(), 2.15).add(page.film(), 2.35); return tl;
    },

    zoom(page) {
      const tl = gsap.timeline(), h1 = $('.hero__title'), dot = $('.period', h1), r = h1.getBoundingClientRect(), p = dot.getBoundingClientRect(), W = root.clientWidth, H = innerHeight, d = layer(); d.classList.add('intro--y');
      const S = (Math.max(W, H) * 1.06) / p.width, cx = p.left + p.width / 2, cy = p.top + p.height / 2, qx = (S * cx - W / 2) / (S - 1), qy = (S * cy - H / 2) / (S - 1), st = { k: 0, o: 0 }, L = Math.log(S); // q: the one point that stands still while everything shrinks towards it
      const put = () => { const s = Math.exp(L * (1 - st.k)); h1.style.transformOrigin = `${qx - r.left}px ${qy - r.top}px`; h1.style.transform = st.k < 1 ? `scale(${s})` : ''; }; h1.style.opacity = 0; put();
      tl.fromTo(d, { clipPath: 'inset(50% 50% 50% 50%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'front' }, 0).call(() => { h1.style.opacity = ''; d.remove(); }, null, 0.6).to(st, { k: 1, duration: 1.75, ease: 'zoom', onUpdate: put }, 0.6).call(() => { h1.style.transform = h1.style.transformOrigin = ''; }, null, 2.36);
      tl.add(page.rest(), 1.6).add(page.film(), 1.8); return tl;
    }
  };
  CustomEase.create('zoom', '.5,0,.08,1');

  DC.intro = { names, has: (n) => !!plays[n],
    play(name, page) {
      DC.introOn = true; root.classList.add('is-ready', 'intro-on'); const tl = plays[name](page); root.classList.remove('is-first', 'is-back'); tl.timeScale(DC.T.introSpeed);
      const ev = ['wheel', 'touchstart', 'pointerdown', 'keydown'], fast = (e) => { if (e.type === 'keydown' && /^(g|Tab|Shift|Control|Alt|Meta|[1-4])$/i.test(e.key)) return; if (e.target.closest && e.target.closest('.lil-gui, .sw')) return; tl.timeScale(4); off(); }, off = () => ev.forEach((n) => removeEventListener(n, fast, true)); ev.forEach((n) => addEventListener(n, fast, { capture: true, passive: true }));
      tl.eventCallback('onComplete', () => { off(); DC.introOn = false; root.classList.remove('intro-on'); page.done(); }); return (DC.intro.tl = tl);
    } };
})();
