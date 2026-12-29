/* Project page: cover that arrives from the pressed card, typed statement, rows followed by the square,
   pictures that slide together, and the next project growing out of the page. */
(function () {
  const { $, $$, clamp, lerp, still, desk, kit: K, mo, mix, base, img } = DC, root = document.documentElement;
  const title = $('[data-p="title"]'), cover = $('.p-cover__m'), plane = () => DC.gl.plane(cover);
  if (!still && !root.classList.contains('from-card') && plane()) plane().reveal = 0; // no first look at the cover before its own entrance

  /* title: fixed rows, so letters can squeeze without the lines moving; the square is its full stop */
  function rows(el) { const ch = DC.split(el), w = $$('.wd', el), vis = w[0].parentNode, out = [], tops = w.map((x) => x.offsetTop); let top = null; w.forEach((x, i) => { const t = tops[i]; if (top === null || Math.abs(t - top) > 8) { top = t; const r = document.createElement('span'); r.className = 'prow'; out.push(r); } else out[out.length - 1].append(' '); out[out.length - 1].append(x); }); vis.replaceChildren(...out); const dot = document.createElement('i'); dot.className = 'period'; dot.dataset.sq = 'hero'; out[out.length - 1].append(dot); return ch; }

  /* rows: the one you are reading is marked by the square */
  const lists = {}; let nextP = 0;
  function list(ol) {
    const li = $$('.row', ol), name = ol.dataset.rows, st = lists[name] = { on: 0, li };
    li.forEach((l) => { const i = document.createElement('i'); i.className = 'row__line'; l.append(i); });
    if (still) return st; const mark = (i) => { if (i === st.on) return; st.on = i; DC.sq.jump(26); li.forEach((l, k) => l.classList.toggle('is-on', k === i)); }; li[0].classList.add('is-on');
    ScrollTrigger.create({ trigger: ol, start: 'top bottom', end: 'bottom top', onUpdate() { const y = innerHeight * 0.52; let i = 0; li.forEach((l, k) => { if (l.getBoundingClientRect().top < y) i = k; }); mark(i); } });
    if (K) li.forEach((l) => { const t = $('.row__t', l), o = { trigger: l, start: 'top 90%' }; K.when(o, gsap.timeline().fromTo($('.row__line', l), { scaleX: 0 }, { scaleX: 1, duration: { grid: 1.2, cut: 0.6, scan: 0.6 }[base], ease: { grid: 'front', cut: 'power3.inOut', scan: 'steps(14)' }[base] })); const show = K.para(t); ScrollTrigger.create({ ...o, once: true, onEnter: show }); });
    else li.forEach((l) => { const t = $('.row__t', l); gsap.fromTo($('.row__line', l), { scaleX: 0 }, { scaleX: 1, duration: 1.5, ease: 'snap', scrollTrigger: { trigger: l, start: 'top 90%', once: true } }); gsap.fromTo(DC.words(t), { yPercent: 135 }, { yPercent: 0, duration: 1.1, ease: 'out', stagger: 0.05, scrollTrigger: { trigger: l, start: 'top 90%', once: true } }); });
    DC.sq.reg && DC.sq.reg(name, () => { const h = $('h3', li[st.on]).getBoundingClientRect(), s = desk() ? DC.rem() * 1.2 : 12; return { x: h.left + s / 2, y: h.top + scrollY + DC.rem() * 1.1, s, r: 0, round: 0 }; }); return st;
  }

  function shots() {
    if (!desk() || (K && img !== 'grid')) return; // cut and scan open every picture where it stands
    if (K) { $$('.shot--half .shot__m').forEach((m, i) => gsap.fromTo(m, { y: i % 2 ? 70 : 0 }, { y: 0, ease: 'none', scrollTrigger: { trigger: m.parentNode, start: 'top 95%', end: 'top 30%', scrub: true } })); return; }
    $$('.shots').forEach((g) => { const h = $$('.shot--half .shot__m', g), f = $('.shot--full .shot__m, .shot--wide .shot__m', g);
      if (h.length) gsap.fromTo(h, { x: (i) => (i ? 1 : -1) * innerWidth * 0.16, y: (i) => (i ? 90 : 0) }, { x: 0, y: 0, ease: 'none', scrollTrigger: { trigger: g, start: 'top 95%', end: 'top 30%', scrub: true } });
      if (f) gsap.fromTo(f, { scale: 0.62 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: f.parentNode, start: 'top bottom', end: 'top 32%', scrub: true } }); });
  }

  function nextUp() {
    const box = $('.p-next__m'), wrap = $('[data-next-box]'), t = $('[data-next-t]'), a = $('[data-next]'), p = DC.gl.plane(box), st = { p: 0 };
    if (mix) { // no square to grow from: the picture is already in place and opens in bars, like every other one
      box.style.cssText = 'width:100%;height:100%'; if (p) p.alpha = 0.5; else box.firstElementChild.style.opacity = 0.5; K.image(box, { trigger: a, start: 'top 70%' }); if (p) p.zoom = 0.05; }
    else {
    // grid: first as wide as the column, then as high. scan: in ten steps. cut: a bar that opens
    const shape = (e, a, W, H) => (mo === 'grid' ? [lerp(a, W, DC.cubic(clamp(e / 0.6, 0, 1))), lerp(a, H, DC.cubic(clamp((e - 0.4) / 0.6, 0, 1)))] : mo === 'cut' ? [lerp(a, W, DC.cubic(clamp((e - 0.4) / 0.6, 0, 1))), lerp(a, H, DC.cubic(clamp(e / 0.6, 0, 1)))] : [lerp(a, W, Math.round(e * 10) / 10), lerp(a, H, Math.round(e * 10) / 10)]);
    const put = () => { const e = st.p, W = wrap.offsetWidth, H = wrap.offsetHeight, a0 = DC.rem() * 2.4, [s, h] = K ? shape(e, a0, W, H) : [lerp(a0, W, e), lerp(a0, H, e)]; box.style.width = s + 'px'; box.style.height = h + 'px'; box.style.transform = `translate(${(W - s) / 2}px,${(H - h) / 2}px) rotate(${K ? 0 : (1 - e) * -90}deg)`; if (p) { p.zoom = 0.6 * (1 - e) + 0.05; p.cell = lerp(6, 46, e); p.alpha = lerp(1, 0.5, e); } else box.firstElementChild.style.opacity = lerp(1, 0.5, e); nextP = e; }; put();
    gsap.to(st, { p: 1, ease: K ? 'none' : 'power1.in', onUpdate: put, scrollTrigger: { trigger: a, start: 'top 75%', end: 'center center', scrub: true, onRefresh: put } }); }
    const ch = DC.split(t), wide = ch[ch.length - 1].getBoundingClientRect().right - ch[0].getBoundingClientRect().left, fs = parseFloat(getComputedStyle(t).fontSize) / DC.rem(), room = wrap.offsetWidth * (desk() ? 0.94 : 1); if (wide > room) t.style.fontSize = (fs * room / wide).toFixed(2) + 'rem';
    if (K) { K.title(t, { trigger: a, start: mix ? 'top 50%' : 'top 32%' }); if (DC.fine) a.addEventListener('pointerenter', () => K.hover(t)); return; }
    gsap.fromTo(ch, { ...DC.thin }, { ...DC.full, ease: 'none', stagger: 0.05, scrollTrigger: { trigger: a, start: 'top 60%', end: 'center center', scrub: true } }); if (DC.fine) a.addEventListener('pointerenter', () => DC.wave(t));
  }

  /* the square's way down this page */
  DC.sqPath = function ({ add, at, move, stay, anchors, lineY, vh, small }) {
    const h = anchors.hero(), cr = $('.p-cover').getBoundingClientRect().top + scrollY, left = (desk() ? 8.4 : 3.2) * DC.rem(), F = DC.stateRange, over = lineY('over'), top = (e) => e.getBoundingClientRect().top + scrollY;
    const a1 = at(h.x, cr - h.s / 2, h.s), a2 = at(left + h.s / 2, cr - h.s / 2, h.s); let s = vh * 0.03;
    add(-1, s, stay('hero')); add(s, s += vh * 0.1, move.drop(stay('hero'), a1)); add(s, s += vh * 0.42, move.roll(a1, a2)); add(s, F.start, move.hop(a2, stay('state'), 90)); add(F.start, F.end, stay('state'));
    const e = anchors.stateEnd(), I = $('[data-rows="insight"]'), A = $('[data-rows="achieve"]'), q = anchors.insight(), b1 = at(e.x, over - small / 2, small), b2 = at(q.x + small, over - small / 2, small);
    s = F.end + vh * 0.03; add(F.end, s, stay('state')); add(s, s += vh * 0.1, move.drop(stay('state'), b1)); add(s, s += vh * 0.16, move.roll(b1, b2)); add(s, s += vh * 0.1, move.drop(b2, stay('insight')));
    const c = Math.max(s + 20, top(I) + I.offsetHeight - vh * 0.5); add(s, c, stay('insight')); const ch = top($('[data-challenge]')) - vh * 0.55; add(c, ch, move.hop(stay('insight'), stay('challenge'), -40));
    const ac = top(A) - vh * 0.6; add(ch, ac - vh * 0.7, stay('challenge')); add(ac - vh * 0.7, ac, move.hop(stay('challenge'), stay('achieve'), 0)); const an = top(A) + A.offsetHeight - vh * 0.5; add(ac, an, stay('achieve'));
    const nx = $('[data-next]'), n0 = top(nx) - vh * 0.75; add(an, n0 - vh * 0.15, move.hop(stay('achieve'), stay('next'), 0)); add(n0 - vh * 0.15, n0 + vh * 0.35, stay('next'));
    const max = ScrollTrigger.maxScroll(window), ft = lineY('foot'), b = anchors.foot(), nb = anchors.nextEnd(), f0 = at(nb.x, ft - small / 2, small), f1 = at(b.x, ft - small / 2, small), g00 = 0; let g0 = Math.max(n0 + vh * 0.4, max - vh * 0.55), sp; add(n0 + vh * 0.35, g0 - 2, stay('next')); add(g0 - 2, g0 + 2, (t) => { const q = anchors.nextEnd(); return { ...q, s: q.s * t }; }); g0 += 2; add(g0, g0 += (max - 6 - g0) * 0.3, move.drop(stay('nextEnd'), f0)); sp = max - 6 - g0; add(g0, g0 + sp * 0.7, move.roll(f0, f1)); add(g0 + sp * 0.7, g0 + sp, move.drop(f1, stay('foot'))); add(g0 + sp, 1e9, stay('foot'));
  };

  // The pressed picture fills the screen: grid slides it to its place, cut and scan take it away in front of the page
  function introK(ch, kind) {
    root.classList.add('is-ready'); const tl = gsap.timeline(), p = plane(), H = innerHeight, card = kind === 'card', at = card ? 0.35 : 0.15;
    if (card && img === 'grid') { const r = cover.getBoundingClientRect(); gsap.set(cover, { y: -r.top, height: H }); if (p) { p.reveal = 1; p.zoom = 0; p.par = 0; gsap.to(p, { zoom: 0.12, par: -0.05, duration: 1.1, ease: 'front', delay: 0.08 }); } root.classList.remove('from-card'); tl.to(cover, { y: 0, height: '100%', duration: 1.1, ease: 'front', clearProps: 'height' }, 0.08); }
    else if (card) { const c = document.createElement('canvas'), x = c.getContext('2d'), im = new Image(); c.className = 'shotc'; if (p) p.reveal = 1; const paint = () => { c.width = im.naturalWidth || 24; c.height = im.naturalHeight || 14; x.drawImage(im, 0, 0); document.body.append(c); root.classList.remove('from-card');
      if (img === 'cut') { c.style.imageRendering = 'auto'; K.bars(c, { out: true, duration: 0.7, done: () => c.remove() }); return; }
      const w = c.width, h = c.height, cells = Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w), at: (Math.floor(i / w) / h) * 0.7 + Math.random() * 0.3 })).sort((a, b) => a.at - b.at); let k = 0; K.tick(0.7, (q) => { while (k < cells.length && cells[k].at <= q) { x.clearRect(cells[k].x, cells[k].y, 1, 1); k++; } }, () => c.remove()); };
      im.onload = paint; im.onerror = () => root.classList.remove('from-card'); im.src = window.__shot || ''; if (!window.__shot) root.classList.remove('from-card'); }
    else { root.classList.remove('is-first', 'is-back'); if (root.classList.contains('from-wipe')) DC.arrive(); if (p) { p.reveal = 0; tl.add(K.image(cover, {}), 0.25); } }
    const dot = $('.p-title .period'); dot.style.display = 'inline-block'; gsap.set(dot, { opacity: 0 }); tl.add(K.title(title), at).set(dot, { clearProps: 'opacity' }, at + { grid: 0.8, cut: 0.6, scan: 0.75 }[base]).add(K.chrome(0), card ? 0.2 : 0).add(K.items('.p-meta > div, .p-hero .chip, .p-more', { duration: 0.8 }), at + 0.3);
    tl.call(() => { gsap.timeline({ repeat: -1, repeatDelay: 1.6 }).to('.p-more img', mo === 'scan' ? { opacity: 0, duration: 0.5, ease: 'steps(1)', yoyo: true, repeat: 3 } : { y: 10, opacity: 0, duration: 0.45, ease: 'power3.in' }).set('.p-more img', { y: mo === 'scan' ? 0 : -10 }).to('.p-more img', { y: 0, opacity: 1, duration: 0.45, ease: 'power3.out' }); }, null, 1.4); return tl;
  }
  function intro(ch, kind) {
    root.classList.add('is-ready'); const tl = gsap.timeline(), H = innerHeight, p = plane();
    if (kind === 'card') { const r = cover.getBoundingClientRect(); gsap.set(cover, { y: -r.top, height: H }); if (p) { p.reveal = 1; p.zoom = 0; p.par = 0; gsap.to(p, { zoom: 0.2, par: -0.07, duration: 1.25, ease: 'snap', delay: 0.08 }); } root.classList.remove('from-card'); tl.to(cover, { y: 0, height: '100%', duration: 1.25, ease: 'snap', clearProps: 'height' }, 0.08); if (p) tl.fromTo(p, { tilt: 0 }, { keyframes: { tilt: [0, -90, 0] }, duration: 1.25, ease: 'none' }, 0.08); }
    else { root.classList.remove('is-first', 'is-back'); if (root.classList.contains('from-wipe')) DC.arrive(); if (p) { p.reveal = 0; p.zoom = 0.2; tl.to(p, { reveal: 1, duration: 1.5, ease: 'power2.inOut' }, 0.35); } }
    tl.fromTo(ch, { ...DC.thin, opacity: 0, yPercent: 60 }, { ...DC.full, opacity: 1, yPercent: 0, duration: 1.4, ease: 'out', stagger: 0.018 }, kind === 'card' ? 0.75 : 0.35).from('.p-title .period', { scale: 0, rotation: -180, duration: 0.8, ease: 'back.out(3)' }, '-=.9')
      .from('.head__in > *', { y: -60, opacity: 0, duration: 1.1, ease: 'out', stagger: 0.07, clearProps: 'transform,opacity' }, 0.6).from('.p-meta > div, .p-hero .chip, .p-more', { y: 30, opacity: 0, duration: 1, ease: 'out', stagger: 0.09, clearProps: 'transform,opacity' }, 0.9);
    gsap.to('.p-more img', { y: 7, duration: 0.7, ease: 'sine.inOut', yoyo: true, repeat: -1 }); return tl;
  }

  async function start() {
    try { await Promise.race([Promise.all([document.fonts.load('760 40px Archivo'), document.fonts.load('760 40px ArchivoX'), document.fonts.load('400 14px Montserrat'), document.fonts.load('600 18px Montserrat')]), new Promise((r) => setTimeout(r, 3000))]); } catch (e) {}
    const m = cover.firstElementChild, kind = root.classList.contains('from-card') ? 'card' : ''; try { if (m.tagName === 'VIDEO' && kind) m.currentTime = +sessionStorage.getItem('dc:t') || 0; sessionStorage.setItem('dc:seen', '1'); } catch (e) {}
    DC.runMedia(); $$('[data-rows]').forEach(list); if (still) { clearTimeout(window.__failsafe); return; }
    if (kind) await Promise.race([new Promise((r) => { if (m.tagName === 'IMG') { if (m.complete) r(); else m.onload = r; } else if (m.tagName === 'VIDEO') { if (m.readyState >= 2) r(); else m.addEventListener('loadeddata', r, { once: true }); } else r(); }), new Promise((r) => setTimeout(r, 1500))]);
    const ch = rows(title); if (!K) gsap.set(ch, { opacity: 0 }); DC.stateRange = DC.fillText($('[data-state]'), 'state', { from: 0.78, to: 0.42 });
    if (DC.sq.reg) { DC.sq.reg('hero', () => DC.sq.box($('.p-title .period'))); DC.sq.reg('challenge', () => { const c = DC.split($('[data-challenge]')), r = c[c.length - 1].getBoundingClientRect(), s = r.height * 0.2; return { x: r.right + s, y: r.top + scrollY + r.height * 0.82 - s / 2, s, r: 0, round: 0 }; }); DC.sq.reg('next', () => { const r = $('[data-next-box]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, s: DC.rem() * 2.4 * clamp(1 - nextP * 6, 0.001, 1), r: 0, round: 0 }; }); DC.sq.reg('nextEnd', () => { const r = $('[data-next-box]').getBoundingClientRect(), s = desk() ? DC.rem() * 2.4 : 16; return { x: r.left + r.width / 2, y: r.bottom + scrollY + s / 2, s, r: 0, round: 0 }; }); }
    shots(); nextUp(); DC.revealMedia(); DC.reveals(); if (plane()) plane().par = K ? { grid: -0.05, cut: 0, scan: 0 }[img] : -0.07;
    ScrollTrigger.refresh(); let calm = false; DC.letterField(ch, () => calm); clearTimeout(window.__failsafe); DC.backTo(); (K ? introK : intro)(ch, kind).eventCallback('onComplete', () => { calm = true; ScrollTrigger.refresh(); }); gsap.delayedCall(kind ? 1.6 : 1.2, () => DC.sq.start && DC.sq.start());
  }
  start();
})();
