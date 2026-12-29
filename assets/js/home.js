/* Homepage: hero letters, showreel that grows out of the hero, about text, cards, services, questions, contact. */
(function () {
  const { CONFIG, $, $$, clamp, lerp, still, desk, pointer: P, thin, full, kit: K, mo, mix, base, img } = DC, root = document.documentElement;
  const HOME = { services: 0.55, reelTilt: 70 }; // screens of scroll per service; how far the reel leans while growing
  if (!K) (DC.panels = DC.panels || []).push((g) => { const f = g.addFolder('Home'); f.add(HOME, 'reelTilt', 0, 200, 5).name('Showreel lean'); });


  /* ------------------------------------------------------------ hero letters */
  const rows = $$('.hero__row'), letters = rows.map((r) => DC.split($('.k', r))), all = letters.flat(); let calm = false;
  /* ------------------------------------------------------------ showreel: grows from the hero thumbnail */
  const box = $('[data-reel-box]'), frame = $('[data-reel-frame]'), slot = $('[data-reel-slot]'), vid = $('[data-reel-video]'), reelPlane = DC.gl.plane($('.reel__media'));
  function reel() {
    const st = { p: 0 }, canvas = $('#gl'); let A, F;
    const measure = () => { const a = slot.getBoundingClientRect(), f = frame.getBoundingClientRect(); A = { x: a.left - f.left, y: a.top - f.top, w: a.width, h: a.height }; F = { w: f.width, h: f.height }; };
    const put = page.put = () => { if (page.held) return; const p = st.p, e = p * p * (3 - 2 * p), w = lerp(A.w, F.w, e), h = lerp(A.h, F.h, e);
      box.style.transform = `translate3d(${lerp(A.x, 0, e)}px,${lerp(A.y, 0, Math.pow(p, 1.25))}px,0)`; box.style.width = w + 'px'; box.style.height = h + 'px';
      slot.classList.toggle('is-empty', p > 0.04); if (reelPlane) canvas.style.zIndex = p > 0.02 && p < 0.86 ? 4 : ''; // while it grows the video passes over the headline
      if (reelPlane) { if (!K) reelPlane.tilt = Math.sin(p * Math.PI) * -HOME.reelTilt; reelPlane.zoom = 0.25 * (1 - e); reelPlane.cell = lerp(18, 58, e); }
      if (sel) { sel.style.opacity = clamp(Math.min(p / 0.05, (1 - p) / 0.05), 0, 1); sel.lastChild.textContent = `${Math.round(w)} x ${Math.round(h)}`; }
      const m = clamp((p - 0.86) / 0.14, 0, 1); metas.forEach((x) => { x.style.opacity = m; }); };
    const metas = $$('.reel__meta', box); let sel = null; if (mo === 'grid') { sel = document.createElement('div'); sel.className = 'reel__sel'; sel.innerHTML = '<i class="node"></i>'.repeat(4) + '<b></b>'; box.append(sel); } measure(); put();
    const tr = gsap.to(st, { p: 1, ease: 'none', onUpdate: put, scrollTrigger: { trigger: frame, start: () => 0, end: () => Math.max(200, frame.getBoundingClientRect().top + scrollY - Math.max(0, (innerHeight - frame.offsetHeight) / 2)), scrub: true, onRefresh() { measure(); put(); } } });
    void tr;
    const f2 = (s) => '00:' + String(Math.floor(s)).padStart(2, '0'); vid.addEventListener('loadedmetadata', () => { $('[data-reel-dur]').textContent = f2(vid.duration); }); if (vid.duration) $('[data-reel-dur]').textContent = f2(vid.duration);
    gsap.ticker.add(() => { if (vid._in) $('[data-reel-time]').textContent = f2(vid.currentTime); });
  }
  const player = $('#player'), pv = $('[data-player-video]'), bar = $('[data-player-bar]');
  function openPlayer() { player.showModal(); if (DC.lenis) DC.lenis.stop(); vid.pause(); pv.currentTime = 0; pv.play().catch(() => {}); }
  $('[data-reel-open]').addEventListener('click', openPlayer);
  $('[data-player-close]').addEventListener('click', () => player.close()); player.addEventListener('close', () => { pv.pause(); if (DC.lenis) DC.lenis.start(); if (!still) vid.play().catch(() => {}); });
  bar.addEventListener('click', (e) => { if (pv.duration) pv.currentTime = (e.clientX / innerWidth) * pv.duration; }); gsap.ticker.add(() => { if (player.open && pv.duration) bar.firstElementChild.style.transform = `scaleX(${pv.currentTime / pv.duration})`; });

  /* ------------------------------------------------------------ about: the square types the text */
  function about() {
    DC.fillRange = DC.fillText($('[data-fill]'), 'caret', { caret: mix });
    if (K) { $$('[data-odo]').forEach((dd) => K.count(dd)); return; }
    // counters like an odometer
    $$('[data-odo]').forEach((dd) => { const txt = dd.textContent, sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = txt; const cols = [...txt].map((c, i) => { const s = document.createElement('span'); s.className = 'odo ch'; s.setAttribute('aria-hidden', 'true'); const inn = document.createElement('span'); if (/\d/.test(c)) { const n = 10 * (i + 1) + +c; inn.innerHTML = Array.from({ length: n + 1 }, (_, k) => `<b>${k % 10}</b>`).join(''); s._to = (-100 * n) / (n + 1); } else { inn.innerHTML = `<b>&nbsp;</b><b>${c}</b>`; s._to = -50; } s.append(inn); return s; }); dd.replaceChildren(...cols, sr);
      gsap.timeline({ scrollTrigger: { trigger: dd, start: 'top 92%', once: true } }).fromTo(cols, { ...thin }, { ...full, duration: 1.9, ease: 'out', stagger: 0.12 }).to(cols.map((c) => c.firstChild), { yPercent: (i) => cols[i]._to, duration: 2.1, ease: 'snap', stagger: 0.12 }, 0); });
  }

  /* ------------------------------------------------------------ cards */
  function cards() {
    if (K) { $$('.card').forEach((c) => { const h = $('h3', c), o = { trigger: $('.card__row', c), start: 'top 94%' }; K.title(h, o); if (DC.fine) $('a', c).addEventListener('pointerenter', () => K.hover(h)); K.items([$('.card__tags', c), $('.go', c)], { ...o, stagger: 0.12 });
      if (desk() && mo === 'grid') { const v = +c.dataset.speed * 0.7; gsap.fromTo(c, { y: () => -v * innerHeight }, { y: () => v * innerHeight, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }); } }); return; }
    $$('.card').forEach((c) => { const h = $('h3', c); DC.stretchIn(h, { trigger: $('.card__row', c), start: 'top 94%', stagger: 0.035 }); if (DC.fine) $('a', c).addEventListener('pointerenter', () => DC.wave(h));
      gsap.from($('.go', c), { scale: 0, rotation: 90, duration: 0.9, ease: 'back.out(2)', scrollTrigger: { trigger: $('.card__row', c), start: 'top 94%', once: true } }); gsap.from($('.card__tags', c), { opacity: 0, x: -24, duration: 1, ease: 'out', delay: 0.25, scrollTrigger: { trigger: $('.card__row', c), start: 'top 94%', once: true } });
      if (desk()) { const s = +c.dataset.speed; gsap.fromTo(c, { y: () => -s * innerHeight }, { y: () => s * innerHeight, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true, invalidateOnRefresh: true } }); } });
  }
  /* ------------------------------------------------------------ services */
  function services() {
    const sec = $('.services'), li = $$('.svc'), band = $('[data-band]'), im = $('.services__img'), pl = DC.gl.plane(im), media = [...im.children]; let on = -1, trig = null;
    li.forEach((l) => DC.split($('.svc__t', l)));
    function set(i, quick) {
      if (i === on) return; const d = i - on, was = on; on = i; if (was >= 0) DC.sq.jump(46); if (K && !still) { setK(i, quick, d, was); return; }
      li.forEach((l, k) => { const a = k === i; l.classList.toggle('is-on', a); $('button', l).setAttribute('aria-expanded', a); gsap.to($('.svc__d', l), { height: a ? 'auto' : 0, duration: quick || still ? 0 : 0.8, ease: 'out' }); if (a && !quick && !still) { gsap.fromTo($('.svc__d p', l), { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: 'out', delay: 0.12 }); DC.wave($('.svc__t', l)); } });
      const top = desk() ? i * 10.8 : 0, r = DC.rem(); if (desk()) gsap.to(band, { y: top * r, duration: quick ? 0 : 0.9, ease: 'elastic.out(1,.75)' }); else requestAnimationFrame(() => { const base = sec.getBoundingClientRect().top; gsap.to(band, { y: () => li[i].offsetTop - 4, duration: quick ? 0 : 0.7, ease: 'out' }); void base; });
      if (!quick && !still) gsap.fromTo(band, { skewY: Math.sign(d) * 2.4, scaleY: 1.12 }, { skewY: 0, scaleY: 1, duration: 1.1, ease: 'elastic.out(1,.5)', overwrite: 'auto' });
      media.forEach((m, k) => m.classList.toggle('is-on', k === i));
      if (pl) { gsap.killTweensOf(pl, 'mix,tilt'); if (was < 0 || quick) { pl.from = pl.to = i; pl.mix = 0; } else { if (pl.mix > 0.4) pl.from = pl.to; pl.to = i; pl.mix = 0; gsap.to(pl, { mix: 1, duration: 1.1, ease: 'power2.inOut', onComplete() { pl.from = i; pl.mix = 0; } }); gsap.fromTo(pl, { tilt: d * 60 }, { tilt: 0, duration: 1.4, ease: 'elastic.out(1,.45)' }); } }
      gsap.to('.services__work', { y: desk() && !still ? (i - 1) * 2.4 * r : 0, duration: 1.1, ease: 'out' });
    }
    // the other motion versions: same rows, same places, their own way of getting there
    function setK(i, quick, d, was) {
      const r = DC.rem(), t = $('.svc__t', li[i]), p = $('.svc__d p', li[i]);
      li.forEach((l, k) => { const a = k === i, b = $('.svc__d', l); l.classList.toggle('is-on', a); $('button', l).setAttribute('aria-expanded', a); gsap.killTweensOf(b); if (quick) b.style.height = a ? 'auto' : 0; else K.height(b, a ? 'auto' : 0); }); if (!quick) { K.hover(t); K.body(p); }
      const y = () => (desk() ? i * 10.8 * r : li[i].offsetTop - li.slice(0, i).reduce((s, l) => s + $('.svc__d', l).offsetHeight, 0)); if (quick) requestAnimationFrame(() => gsap.set(band, { y: y() })); else if (desk()) { if (band._tl) band._tl.kill(); band._tl = K.band(band, y()); } else setTimeout(() => { if (band._tl) band._tl.kill(); band._tl = K.band(band, y()); }, base === 'grid' ? 0 : 260);
      if (!mix || quick) media.forEach((m, k) => m.classList.toggle('is-on', k === i));
      if (mix) { if (was >= 0) push(i); } else if (pl) { gsap.killTweensOf(pl, 'mix'); if (was < 0 || quick) { pl.from = pl.to = i; pl.mix = 0; } else { if (pl.mix > 0.4) pl.from = pl.to; pl.to = i; pl.mix = 0; K.swap(pl, i, Math.sign(d), () => { pl.from = i; pl.mix = 0; }); } }
      if (mo === 'grid') gsap.to('.services__work', { y: desk() ? (i - 1) * 2.4 * r : 0, duration: 0.9, ease: 'front' });
      if (mix && desk()) gsap.to('.services__work', { y: i * 4.4 * r, duration: 0.7, ease: 'expo', overwrite: 'auto' }); // stays beside the row you point at
    }
    // mix: one push at a time. A newer choice waits for the running one, which then hurries, so nothing ever jumps
    let run = null, shown = 0;
    function push(i) {
      if (run) { run.next = i; run.tw.timeScale(2.4); return; } if (i === shown) return;
      const a = media[shown], b = media[i], dir = i > shown ? 1 : -1, me = (run = { next: null }), done = () => { if (pl) { pl.from = i; pl.mix = 0; } else gsap.set([a, b], { clearProps: 'transform,opacity,zIndex' }); a.classList.remove('is-on'); shown = i; run = null; if (me.next != null) push(me.next); };
      b.classList.add('is-on'); if (pl) { pl.from = shown; pl.to = i; me.tw = K.swap(pl, i, dir, done); }
      else me.tw = gsap.timeline({ onComplete: done }).set(b, { zIndex: 1 }).fromTo(b, { yPercent: 100 * dir }, { yPercent: 0, duration: 0.85, ease: 'front' }, 0).fromTo(a, { yPercent: 0 }, { yPercent: -35 * dir, duration: 0.85, ease: 'front' }, 0);
    }
    set(0, true); if (DC.sq.reg) DC.sq.reg('svc', () => { const t = li[Math.max(0, on)], c = $('.svc__t', t)._ch, r = c[c.length - 1].getBoundingClientRect(), fs = r.height, s = fs * 0.24; return { x: r.right + s * 0.85, y: r.top + scrollY + fs * 0.834 - s / 2, s, r: 0, round: 0 }; });
    li.forEach((l, i) => $('button', l).addEventListener('click', () => { if (trig && trig.isActive) DC.scrollTo(trig.start + ((i + 0.5) / li.length) * (trig.end - trig.start), { duration: 0.9 }); else set(i); }));
    // mix: pointing at a row (or reaching it with the keyboard) opens it, the page scrolls on as usual.
    // Rows above close as fast as this one opens, so the row never slips away from under the pointer.
    if (mix) { li.forEach((l, i) => { let t = 0; l.addEventListener('pointerenter', (e) => { if (e.pointerType === 'touch') return; t = setTimeout(() => set(i), 70); }); l.addEventListener('pointerleave', () => clearTimeout(t)); $('button', l).addEventListener('focus', (e) => { if (e.target.matches(':focus-visible')) set(i); }); });
      if (!still) { const o = { trigger: sec, start: 'top 62%' }; K.title(li.map((l) => $('.svc__t', l)), o); K.items(band, o); K.items('.svc.is-on .svc__d p', o); K.push(im, { trigger: im, start: 'top 82%' }); } return; }
    if (desk() && !still) { trig = ScrollTrigger.create({ trigger: sec, start: () => (innerHeight >= sec.offsetHeight ? 'center center' : 'bottom bottom'), end: () => '+=' + innerHeight * HOME.services * li.length, pin: true, anticipatePin: 1, refreshPriority: 1, onRefresh(s) { DC.svcRange = { start: s.start, end: s.end }; }, onUpdate(s) { set(Math.min(li.length - 1, Math.floor(s.progress * li.length))); } }); DC.svcRange = { start: trig.start, end: trig.end };
      if (K) { const o = { trigger: sec, start: 'top 62%' }; K.title(li.map((l) => $('.svc__t', l)), o); K.items(band, o); K.items('.svc.is-on .svc__d p', o); return; }
      gsap.from(li.map((l) => $('.svc__t', l)), { xPercent: (i) => (i % 2 ? 26 : -26), opacity: 0, duration: 1.3, ease: 'out', stagger: 0.07, clearProps: 'transform,opacity', scrollTrigger: { trigger: sec, start: 'top 62%', once: true } }); gsap.from(band, { scaleX: 0, transformOrigin: '0 50%', duration: 1.3, ease: 'snap', scrollTrigger: { trigger: sec, start: 'top 62%', once: true } }); }
  }

  /* ------------------------------------------------------------ questions */
  function faq() {
    const qs = $$('.qa'), F = mix && K ? K.cut : K; let lastOpen = $('.qa.is-open') || qs[0];
    if (DC.sq.reg) DC.sq.reg('faq', () => { const r = $('.qa__sq', lastOpen).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, s: $('.qa__sq', lastOpen).offsetWidth, r: 0, round: 0 }; });
    qs.forEach((q) => { const b = $('button', q), a = $('.qa__a', q), t = $('.k', q); a.style.height = q.classList.contains('is-open') ? 'auto' : '0px'; /* inline from the start: the class alone would jump to the full height on the first click */ if (q !== lastOpen) a.setAttribute('inert', ''); if (DC.fine && !still) { q.addEventListener('pointerenter', (e) => { const r = q.getBoundingClientRect(); q.style.setProperty('--from', e.clientX > r.left + r.width / 2 ? '100%' : '0%'); if (!K) DC.wave(t); else if (mo !== 'grid') F.hover(t); }); }
      b.addEventListener('click', () => { const open = !q.classList.contains('is-open'); DC.sq.jump(open ? 40 : 0);
        qs.forEach((o) => { const yes = o === q && open, was = o.classList.contains('is-open'); if (yes === was) return; o.classList.toggle('is-open', yes); $('button', o).setAttribute('aria-expanded', yes); const oa = $('.qa__a', o); oa.toggleAttribute('inert', !yes); if (K && !still) { gsap.killTweensOf(oa); F.height(oa, yes ? oa.scrollHeight : 0, () => { if (yes) oa.style.height = 'auto'; }); return; } gsap.fromTo(oa, { height: oa.offsetHeight === 0 || !was ? (was ? oa.scrollHeight : 0) : oa.offsetHeight }, { height: yes ? oa.scrollHeight : 0, duration: still ? 0 : 0.8, ease: 'out', onComplete() { if (yes) oa.style.height = 'auto'; } }); });
        if (open) { lastOpen = q; if (K && !still) { const p = $('p', a); F.body(p); } else if (!still) gsap.fromTo($('p', a), { y: 40, opacity: 0 }, { y: 0, opacity: 0.7, duration: 0.9, ease: 'out', delay: 0.1 }); } clearTimeout(faq.t); faq.t = setTimeout(() => ScrollTrigger.refresh(), 900); }); });
    if (K && !still) { F.items(qs, { trigger: '[data-faq]', start: 'top 80%', duration: 0.9, stagger: mo === 'grid' ? 0.09 : 0.08 }); F.title(qs.map((q) => $('.k', q)), { trigger: '[data-faq]', start: 'top 80%' }); }
    else if (!still) gsap.from(qs, { x: 120, opacity: 0, duration: 1.2, ease: 'out', stagger: 0.09, clearProps: 'transform,opacity', scrollTrigger: { trigger: '[data-faq]', start: 'top 80%', once: true } });
  }

  /* ------------------------------------------------------------ contact */
  function contact() {
    const t = $('[data-cta]'), r = $$('.cta__row', t), a = DC.split($('.k', r[0])), b = DC.split($('.k', r[1])), br = $$('.cta__b', t), m0 = $('.cta__mail');
    if (K && !still) { const o = { trigger: t, start: 'top 80%' };
      if (mo === 'cut') { K.title($('.k', r[0]), o); K.when(o, gsap.timeline().add(K.bars(r[1]), 0.18)); } else { K.title($('.k', r[0]), o); K.brackets(br[0], $('.k', r[1]), br[1], o); }
      K.items(m0, { trigger: m0, start: 'top 96%' }); if (base === 'grid' && DC.fine) t.addEventListener('pointerenter', () => K.hover($('.k', r[0]))); }
    else if (!still) gsap.timeline({ scrollTrigger: { trigger: t, start: 'top 96%', end: 'top 34%', scrub: 0.6 } })
      .fromTo(a, { ...thin, opacity: 0.12 }, { ...full, opacity: 1, stagger: { from: 'center', each: 0.04 }, duration: 1, ease: 'power2.inOut' }, 0)
      .fromTo(br, { x: (i) => (i ? 1 : -1) * innerWidth * 0.45 }, { x: 0, duration: 0.55, ease: 'power3.in' }, 0)
      .fromTo(b, { ...thin, opacity: 0.12 }, { ...full, opacity: 1, stagger: { from: 'center', each: 0.03 }, duration: 0.9, ease: 'power2.out' }, 0.5)
      .to(br, { keyframes: [{ rotation: (i) => (i ? 9 : -9), duration: 0.12 }, { rotation: 0, duration: 0.3 }] }, 0.55);
    if (!K && DC.fine && !still) t.addEventListener('pointerenter', () => { DC.wave($('.k', r[1])); });
    const m = $('[data-copy]'), mt = $('[data-copy-t]'); m.addEventListener('click', async () => { let ok = true; try { await navigator.clipboard.writeText(m.dataset.copy); } catch (e) { ok = false; } DC.decode(mt, ok ? 'Copied to your clipboard' : m.dataset.copy); clearTimeout(m._t); m._t = setTimeout(() => DC.decode(mt, m.dataset.copy), 1900); });
    const f = $('[data-news]'), hint = $('[data-news-hint]'), inp = $('input', f); f.addEventListener('submit', (e) => { e.preventDefault(); const ok = inp.checkValidity(); DC.decode(hint, ok ? 'Thank you! This is a demo, so nothing was sent.' : 'That email address looks incomplete.'); if (!still) { if (ok) { const q = $('button', f).getBoundingClientRect(); DC.gl.shock(q.left + 24, q.top + 24, 1); DC.sq.jump(120); inp.value = ''; } else if (K) K.items(hint, { duration: 0.5 }); else gsap.fromTo(f, { x: -10 }, { x: 0, duration: 0.7, ease: 'elastic.out(1.6,.25)' }); } });
  }

  /* ------------------------------------------------------------ start */
  // o.fromLoader: the loader's line already lies there. o.part: only the small texts and the header, an intro does the rest
  function heroK(o) {
    o = o || {}; const fromLoader = o.fromLoader, part = o.part, s = part ? 0.3 : 0; // s: the small texts come sooner when the title is already there
    root.classList.add('is-ready'); const tl = gsap.timeline(), n = $('[data-count]'), c = { v: 0 }, line = $('[data-line="hero"]');
    if (base === 'grid') { if (!part) tl.add(K.title(rows.map((r) => $('.k', r))), 0); tl.add(K.items('.hero__tags li'), 0.35 - s).call(() => { $('.hero__lead')._show(); }, null, 0.45 - s).from('.hero__mini p', { clipPath: 'inset(0% 0% 101% 0%)', yPercent: 101, duration: 0.8, ease: 'front', clearProps: 'transform,clipPath' }, 0.5 - s); if (o.lines === false) void 0; else if (fromLoader) { gsap.set(line, { clearProps: 'clipPath' }); gsap.set($$('.node', line), { scale: 1 }); } else tl.call(() => line._show(), null, 0); }
    else if (mo === 'cut') { tl.add(K.bars($('.hero__title'), { n: 6 }), 0.12).add(K.items('.hero__tags li'), 0.45).call(() => { $('.hero__lead')._show(); line._show(); }, null, 0.4).from('.hero__mini p', { clipPath: 'inset(0% 100% 0% 0%)', duration: 0.5, ease: 'power3.inOut', clearProps: 'clipPath' }, 0.55); }
    else { letters.forEach((l, i) => tl.add(K.type(l, { duration: 0.55 }), 0.1 + i * 0.22)); tl.call(() => { $$('.hero__tags li span').forEach((s, i) => { s._txt = s.textContent; DC.decode(s, s._txt, { duration: 0.6, delay: i * 0.1 }); }); $('.hero__lead')._show(); line._show(); }, null, 0.25).add(K.items('.hero__tags li'), 0.2).from('.hero__mini p', { opacity: 0, duration: 0.2, ease: 'steps(3)' }, 0.6); }
    tl.to(c, { v: +n.dataset.count, duration: { grid: 1.4, cut: 0.7, scan: 0.9 }[base], ease: { grid: 'power3.out', cut: 'steps(5)', scan: 'steps(20)' }[base], onUpdate() { n.textContent = Math.round(c.v); } }, 0.7 - s);
    if (part) return tl.add(K.chrome(0, { lines: o.lines }), 0);
    if (reelPlane) { reelPlane.reveal = 0; tl.to(reelPlane, { reveal: 1, duration: { grid: 1.1, cut: 0.88, scan: 1 }[img], ease: img === 'grid' ? 'front' : 'none' }, 0.55); } else tl.add(K.image($('.reel__media'), {}), 0.55);
    if (mix) tl.add(K.slide('.hero__title .period', { duration: 0.6, stagger: 0 }), 0.7); // no travelling square lands here, so the full stop comes in after its word
    tl.add(K.chrome(0), 0); return tl;
  }
  function heroIn(fast) {
    root.classList.add('is-ready'); const tl = gsap.timeline({ onComplete() { calm = true; } }), order = [...letters[2]].reverse().concat([...letters[1]].reverse(), [...letters[0]].reverse());
    tl.fromTo(order, { ...thin, opacity: 0 }, { ...full, duration: 1.5, ease: 'out', stagger: 0.032 }, 0).to(order, { opacity: 1, duration: 0.2, stagger: 0.032 }, 0)
      .from('.head__in > *', { y: -60, opacity: 0, duration: 1.1, ease: 'out', stagger: 0.08, clearProps: 'transform,opacity' }, 0.45)
      .add(() => { $$('.hero__tags li').forEach((l, i) => { const s = $('span', l); s._txt = s.textContent; DC.decode(s, s._txt, { duration: 0.9, delay: i * 0.12 }); gsap.from(l, { opacity: 0, x: -20, duration: 0.8, delay: i * 0.12, ease: 'out' }); }); $('.hero__lead')._show(); $('[data-line="hero"]')._show(); }, 0.55)
      .from('.hero__mini p', { opacity: 0, duration: 0.6 }, 0.8);
    const n = $('[data-count]'), c = { v: 0 }; tl.to(c, { v: +n.dataset.count, duration: 1.8, ease: 'power3.out', onUpdate() { n.textContent = Math.round(c.v); } }, 0.8);
    if (reelPlane) { reelPlane.reveal = 0; tl.to(reelPlane, { reveal: 1, duration: 1.3, ease: 'power2.inOut' }, 0.7); } else tl.fromTo('.reel__media', { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.1, ease: 'snap', clearProps: 'clipPath' }, 0.7);
    if (fast) tl.timeScale(1.15); return tl;
  }
  // What an intro (intro.js) may move: the words, the film and its place, and everything else in one go
  const page = { rows, slot, rest: (o) => heroK({ part: true, ...o }),
    film(d) { if (!reelPlane) return K.image($('.reel__media'), {}); reelPlane.reveal = 0; return gsap.to(reelPlane, { reveal: 1, duration: d || 0.88, ease: 'none' }); },
    // the film box anywhere on the screen; k = how far it already is on its way to its place
    place(r, k) { const f = frame.getBoundingClientRect(); page.held = true; box.style.transform = `translate3d(${r.l - f.left}px,${r.t - f.top}px,0)`; box.style.width = r.r - r.l + 'px'; box.style.height = r.b - r.t + 'px'; if (reelPlane) reelPlane.zoom = 0.25 * k; },
    release() { page.held = false; page.put(); }, done() {} };
  async function start() {
    try { await Promise.race([Promise.all([document.fonts.load('760 40px Archivo'), document.fonts.load('760 40px ArchivoX'), document.fonts.load('400 16px Montserrat'), document.fonts.load('400 16px Outfit')]), new Promise((r) => setTimeout(r, 3500))]); } catch (e) {}
    DC.runMedia(); services(); faq(); contact();
    if (still) { clearTimeout(window.__failsafe); $$('.hero__title .k').forEach((k) => DC.split(k)); return; }
    reel(); about(); cards(); DC.revealMedia(); DC.reveals(); DC.letterField(all, () => calm); ScrollTrigger.refresh(); DC.sq.start && DC.sq.start();
    if (reelPlane) reelPlane.reveal = 0; clearTimeout(window.__failsafe); const hash = location.hash && $(location.hash);
    if (!K) gsap.set(all, { ...thin }); const back = DC.backTo(), first = root.classList.contains('is-first'); try { sessionStorage.setItem('dc:seen', '1'); } catch (e) {}
    // The chosen opening plays on a visit and on a reload. Coming from another page of the site, or back, it stays short
    let brief = back || hash || root.classList.contains('from-wipe'); try { const nav = performance.getEntriesByType('navigation')[0]; if (sessionStorage.getItem('dc:back') || (nav && nav.type === 'back_forward')) brief = true; sessionStorage.removeItem('dc:back'); } catch (e) {}
    let panel = false; try { panel = !!sessionStorage.getItem('dc:panel'); sessionStorage.removeItem('dc:panel'); } catch (e) {}
    if (mix && DC.intro && DC.intro.has(DC.T.intro) && !brief) {
      if (DC.lenis) DC.lenis.stop(); if (DC.T.intro === 'reel' && vid.readyState < 2) await Promise.race([new Promise((r) => vid.addEventListener('loadeddata', r, { once: true })), new Promise((r) => setTimeout(r, 1500))]);
      page.done = () => { if (DC.lenis) DC.lenis.start(); if (panel) DC.openPanel(); }; DC.intro.play(DC.T.intro, page); return; }
    if (panel) setTimeout(DC.openPanel, 3800);
    if (first && !hash && !back) { if (DC.lenis) DC.lenis.stop(); const tl = DC.loader(() => { const r = $('.period').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width }; }); tl.eventCallback('onComplete', () => { K ? heroK({ fromLoader: base === 'grid' }) : heroIn(); if (DC.lenis) DC.lenis.start(); }); }
    else { root.classList.remove('is-first', 'is-back', 'from-card'); if (root.classList.contains('from-wipe')) DC.arrive(); K ? heroK() : heroIn(true); if (hash) setTimeout(() => DC.scrollTo(hash, { immediate: true }), 60); }
  }
  start();
  DC.home = { heroIn };
})();
