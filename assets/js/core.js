/* Dylan Craft - shared motion: scroll, pointer, kinetic letters, elastic grid lines, bracket cursor,
   page wipe, loader. Press G for the tuning panel; paste "Copy JSON" into CONFIG to keep values.
   Everything elastic in here only runs in the 'elastic' motion version. The others live in motion.js. */
(function () {
  if (window.__size) window.__size();
  gsap.registerPlugin(ScrollTrigger, CustomEase);
  CustomEase.create('out', '.17,.17,0,1');
  CustomEase.create('snap', '.6,0,0,1');

  const CONFIG = {
    smooth: 0.095,        // Lenis: lower = heavier scroll
    bend: 1,              // how much images bow with scroll speed
    trail: 1,             // squares that light up behind the pointer
    blocks: 1,            // block distortion of images under the pointer
    strings: 1,           // elasticity of the grid lines
    typeReach: 230,       // px around the pointer where hero letters squeeze
    typeSqueeze: 1,       // 0 = letters ignore the pointer
    square: true,         // the yellow square that travels down the page
    cursor: true
  };
  const DEFAULTS = JSON.parse(JSON.stringify(CONFIG));
  try { Object.assign(CONFIG, JSON.parse(localStorage.getItem('dc:config') || '{}')); } catch (e) {}

  const root = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const still = root.classList.contains('still');
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const desk = () => innerWidth >= 900;

  // mix is built from the others: base = whose timing and text it uses, img = whose pictures
  const mo = root.dataset.motion || 'mix', elastic = mo === 'elastic', mix = mo === 'mix', base = mix ? 'grid' : mo, img = mix ? 'cut' : mo;
  const DC = window.DC = { CONFIG, mo, mix, base, img, elastic, kit: null, $, $$, clamp, lerp, still, fine, desk, vel: 0, rem: () => parseFloat(getComputedStyle(root).fontSize) };

  /* ------------------------------------------------------------ scroll */
  let lenis = null;
  if (!still) {
    lenis = DC.lenis = new Lenis({ lerp: CONFIG.smooth, wheelMultiplier: 1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => { lenis.options.lerp = DC.T ? DC.T.smooth : CONFIG.smooth; lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
  }
  history.scrollRestoration = 'manual';
  DC.scrollY = () => (lenis ? lenis.animatedScroll : scrollY);
  let lastY = scrollY;
  gsap.ticker.add(() => {
    const y = scrollY, dv = clamp(y - lastY, -160, 160); lastY = y;
    DC.vel += (dv - DC.vel) * 0.16;
    if (Math.abs(DC.vel) < 0.02) DC.vel = 0;
  });
  DC.scrollTo = (target, o) => { if (lenis) lenis.scrollTo(target, Object.assign({ duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) }, o)); else { const el = typeof target === 'string' ? $(target) : target; if (typeof target === 'number') scrollTo(0, target); else if (el) el.scrollIntoView(); } };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    e.preventDefault(); const h = a.getAttribute('href'); if (h.length > 1 && $(h)) DC.scrollTo(h);
  });

  // Layout, line breaks and pins are built for one side of the breakpoint
  matchMedia('(min-width: 900px)').addEventListener('change', () => location.reload());

  /* ------------------------------------------------------------ pointer */
  const P = DC.pointer = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, on: false, down: 0 };
  if (fine) {
    addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || (e.clientX === 0 && e.clientY === 0)) return;
      if (!P.on) { P.px = e.clientX; P.py = e.clientY; P.on = true; }
      P.x = e.clientX; P.y = e.clientY;
    }, { passive: true });
    document.addEventListener('pointerleave', () => { P.on = false; P.x = P.y = P.px = P.py = -9999; });
  }
  gsap.ticker.add(() => { if (!P.on) { P.vx = P.vy = 0; return; } P.vx = P.x - P.px; P.vy = P.y - P.py; P.px = P.x; P.py = P.y; }, false, true);

  /* ------------------------------------------------------------ letters */
  // Splits into words and letters. The text stays readable for screen readers.
  DC.split = function (el) {
    if (el._ch) return el._ch;
    const text = el.textContent, vis = document.createElement('span');
    vis.setAttribute('aria-hidden', 'true');
    const parts = [];
    el.innerHTML.split(/<br\s*\/?>/).forEach((row, r) => {
      if (r) vis.append(document.createElement('br'));
      const tmp = document.createElement('i'); tmp.innerHTML = row;
      tmp.textContent.split(/(\s+)/).forEach((w) => {
        if (!w) return;
        if (/^\s+$/.test(w)) { vis.append(' '); return; }
        const ws = document.createElement('span'); ws.className = 'wd';
        for (const c of w) { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; ws.append(s); parts.push(s); }
        vis.append(ws);
      });
    });
    const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text;
    el.replaceChildren(vis); if (!el.closest('[aria-hidden="true"], [aria-label]')) el.append(sr);
    return (el._ch = parts);
  };
  // Masks every word; the page still breaks the lines itself, so resizing stays correct
  DC.words = function (el) {
    if (el._w) return el._w; const out = [];
    (function walk(n) { [...n.childNodes].forEach((c) => { if (c.nodeType === 1) return walk(c); if (c.nodeType !== 3) return; const f = document.createDocumentFragment();
      c.textContent.split(/(\s+|(?<=\w-)(?=\w))/).forEach((t) => { if (!t) return; if (/^\s+$/.test(t)) { f.append(' '); return; } const m = document.createElement('span'), i = document.createElement('span'); m.className = 'wm'; i.className = 'wi'; i.textContent = t; m.append(i); f.append(m); out.push(i); }); c.replaceWith(f); }); })(el);
    return (el._w = out);
  };
  const thin = { '--wd': 62, '--wg': 200 }, full = { '--wd': 125, '--wg': 760 };
  DC.thin = thin; DC.full = full;
  // Letters shoot from hairline condensed to full width, one after the other
  DC.stretchIn = (el, o) => { const ch = DC.split(el); o = o || {};
    return gsap.fromTo(ch, { ...thin, yPercent: 70, opacity: 0 }, { ...full, yPercent: 0, opacity: 1, duration: o.duration || 1.3, ease: 'out', stagger: o.stagger || 0.028, delay: o.delay || 0, ...(o.trigger ? { scrollTrigger: { trigger: o.trigger, start: o.start || 'top 86%', once: true } } : {}) }); };
  // A squeeze that runs through a word on hover
  DC.wave = (el) => { const ch = DC.split(el); gsap.killTweensOf(ch, '--wd,--wg');
    gsap.timeline().to(ch, { '--wd': 62, '--wg': 300, duration: 0.16, ease: 'power2.out', stagger: 0.018 }).to(ch, { ...full, duration: 0.75, ease: 'elastic.out(1,.55)', stagger: 0.018 }, 0.13); };

  /* ------------------------------------------------------------ decoding text */
  const GLYPHS = '[]/\\+-=#<>01';
  DC.decode = function (el, to, o) {
    o = o || {}; const from = el.textContent, end = to == null ? (el._txt || (el._txt = from)) : to, st = { p: 0 };
    if (el._dec) el._dec.kill();
    if (still) { el.textContent = end; return; }
    el._dec = gsap.to(st, { p: 1, duration: o.duration || 0.7, delay: o.delay || 0, ease: 'none', onUpdate() {
      const n = Math.round(lerp(from.length, end.length, st.p)), k = Math.floor(st.p * end.length); let s = '';
      for (let i = 0; i < n; i++) s += i < k ? (end[i] || '') : (end[i] === ' ' || end[i] === '\u00a0' ? end[i] : GLYPHS[(Math.random() * GLYPHS.length) | 0]);
      el.textContent = s;
    }, onComplete() { el.textContent = end; } });
    return el._dec;
  };
  if (elastic || mo === 'scan') $$('[data-scramble-group]').forEach((g) => g.addEventListener('pointerenter', () => $$('[data-scramble]', g).forEach((s, i) => DC.decode(s, null, { delay: i * 0.08 }))));

  /* ------------------------------------------------------------ elastic grid lines */
  const strings = [], NS = 'http://www.w3.org/2000/svg';
  function pluckable(path, axis, at) { const s = { path, axis, at, d: 0, v: 0, c: 0, held: false, idle: false }; strings.push(s); return s; }
  DC.pluck = (s, d, c) => { s.d = d; s.v = 0; s.c = c; s.idle = false; };
  DC.strings = strings;
  if (!still && elastic) {
    $$('[data-line]').forEach((l) => { const svg = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); svg.append(p); l.prepend(svg); l.classList.add('is-svg'); const s = pluckable(p, 'h', () => l.getBoundingClientRect().top); s.el = l; });
    const rl = $('.rail--l'), rr = $('.rail--r');
    if (rl) {
      const px = (v) => { const t = document.createElement('i'); t.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:var(' + v + ')'; document.body.append(t); const w = t.getBoundingClientRect().width; t.remove(); return w; };
      const measure = () => { DC.railL = px('--rl'); DC.railR = px('--rr'); };
      measure(); addEventListener('resize', measure);
      pluckable(rl, 'v', () => DC.railL).rail = true; pluckable(rr, 'v', () => DC.railR).rail = true;
    }
  }
  // The header blurs what is behind it, so it carries its own short piece of the two rails
  const snap = (v) => { const r = devicePixelRatio || 1; return Math.floor(v * r) / r; };
  if (!still && !elastic && $('[data-head]')) { const hr = [0, 1].map(() => { const i = document.createElement('i'); i.className = 'head__rail'; $('[data-head]').prepend(i); return i; }).reverse(); if (!$('.rail--l')) hr.forEach((i) => { i.style.opacity = 0; }); DC.headRails = (l, r, o) => { hr[0].style.transform = `translateX(${snap(l)}px)`; hr[1].style.transform = `translateX(${snap(r)}px)`; if (o != null) hr.forEach((i) => { i.style.opacity = o; }); }; }
  if (!still && !elastic && $('.rail--l')) { // straight rails, drawn once per size
    const px = (v) => { const t = document.createElement('i'); t.style.cssText = 'position:absolute;visibility:hidden;left:0;top:0;width:var(' + v + ')'; document.body.append(t); const w = t.getBoundingClientRect().width; t.remove(); return w; };
    const sharp = (v) => snap(v) + 0.5 / (devicePixelRatio || 1); // on a screen pixel, never between two
    DC.rails = (l, r) => { $('.rail--l').setAttribute('d', `M${sharp(l)} 0V${innerHeight + 200}`); $('.rail--r').setAttribute('d', `M${sharp(r)} 0V${innerHeight + 200}`); if (DC.headRails) DC.headRails(l, r); };
    const measure = () => { DC.railL = px('--rl'); DC.railR = px('--rr'); DC.rails(DC.railL, DC.railR); };
    measure(); addEventListener('resize', measure); addEventListener('dc:size', measure);
  }
  if (DC.railL == null) { DC.railL = 92; DC.railR = innerWidth - 90; }
  const REACH = 46, KEEP = 16;
  gsap.ticker.add((t, dms) => {
    const dt = Math.min(dms, 34) / 1000, W = root.clientWidth, H = innerHeight, k = CONFIG.strings;
    for (const s of strings) {
      const at = s.at(), h = s.axis === 'h';
      if (h && (at < -80 || at > H + 80)) { s.held = false; s.d = s.v = 0; continue; }
      const len = h ? s.el.clientWidth : H, a = h ? P.y : P.x, prev = a - (h ? P.vy : P.vx), along = h ? P.x - s.el.getBoundingClientRect().left : P.y;
      if (P.on && k > 0) {
        if (!s.held && (prev - at) * (a - at) < 0 && Math.abs(a - at) < 200) { s.held = true; s.side = Math.sign(a - at) || 1; }
        if (s.held) { const off = a - at; s.c = along; if (Math.abs(off) > REACH * k || Math.sign(off) !== s.side) { s.held = false; s.d = clamp(s.d, -REACH * k, REACH * k); s.v = 0; if (DC.onPluck) DC.onPluck(s, along / len); } else { s.d = off; s.idle = false; } }
      } else s.held = false;
      if (!s.held) {
        const push = h ? clamp(-DC.vel * 0.45 * k, -34, 34) : 0;          // lines sag with scroll speed
        const steps = 3, f = 1800, c = 7;
        for (let i = 0; i < steps; i++) { s.v += (-f * (s.d - push) - c * s.v) * (dt / steps); s.d += s.v * (dt / steps); }
        if (Math.abs(s.d) < 0.05 && Math.abs(s.v) < 1 && !push) { s.d = s.v = 0; if (s.idle && s.len === len && s.last === at) continue; s.idle = true; }
        if (push && Math.abs(s.v) < 200) s.c = lerp(s.c || len / 2, len / 2, 0.1);
      }
      s.len = len; s.last = at;
      const c = clamp(s.c || len / 2, 0, len), q = s.d * 2;
      s.path.setAttribute('d', h ? `M0 60Q${c.toFixed(1)} ${(60 + q).toFixed(2)} ${len} 60` : `M${at} 0Q${(at + q).toFixed(2)} ${c.toFixed(1)} ${at} ${len}`);
    }
  });

  /* ------------------------------------------------------------ cursor */
  if (fine && !still && elastic && CONFIG.cursor && $('#cur')) {
    const el = $('#cur'), dot = $('b', el), lab = $('em', el), cs = $$('i', el), cur = { x: innerWidth / 2, y: innerHeight / 2 }, box = { x: 0, y: 0, w: 0, h: 0, k: 0 };
    let hug = null, label = '';
    addEventListener('pointermove', () => root.classList.add('has-cur'), { once: true });
    document.addEventListener('pointerover', (e) => {
      const h = e.target.closest('[data-hug]'), c = e.target.closest('[data-cursor]');
      hug = h; const t = c && !h ? c.dataset.cursor : '';
      if (t !== label) { label = t; if (t) { lab.textContent = t; lab._txt = t; DC.decode(lab, t, { duration: 0.35 }); } gsap.to(lab, { opacity: t ? 1 : 0, duration: 0.25 }); }
    });
    gsap.ticker.add(() => {
      if (!P.on) { el.style.opacity = 0; return; } el.style.opacity = 1;
      cur.x = lerp(cur.x, P.x, 0.32); cur.y = lerp(cur.y, P.y, 0.32);
      let tx, ty, tw, th, tk;
      if (hug && hug.isConnected) { const r = hug.getBoundingClientRect(); tx = r.left - 7 + (P.x - r.left - r.width / 2) * 0.04; ty = r.top - 7 + (P.y - r.top - r.height / 2) * 0.06; tw = r.width + 14; th = r.height + 14; tk = 1; }
      else if (label) { tw = lab.offsetWidth + 44; th = 54; tx = cur.x - tw / 2; ty = cur.y - th / 2; tk = 1; }
      else { tw = th = 8; tx = cur.x - 4; ty = cur.y - 4; tk = 0; }
      const e = 0.2; box.x = lerp(box.x, tx, e + (tk ? 0 : 0.3)); box.y = lerp(box.y, ty, e + (tk ? 0 : 0.3)); box.w = lerp(box.w, tw, e); box.h = lerp(box.h, th, e); box.k = lerp(box.k, tk, 0.2);
      cs.forEach((c, i) => { const x = box.x + (i % 2 ? box.w - 8 : 0), y = box.y + (i > 1 ? box.h - 8 : 0); c.style.transform = `translate(${x}px,${y}px)`; c.style.opacity = box.k; });
      dot.style.transform = `translate(${cur.x}px,${cur.y}px) scale(${label ? 0 : hug ? 0.5 : 1})`;
      lab.style.left = box.x + box.w / 2 + 'px'; lab.style.top = box.y + box.h / 2 + 'px';
    });
  }

  if (fine && !still && elastic) $$('[data-magnet]').forEach((m) => {
    const x = gsap.quickTo(m, 'x', { duration: 0.8, ease: 'elastic.out(1,.4)' }), y = gsap.quickTo(m, 'y', { duration: 0.8, ease: 'elastic.out(1,.4)' });
    m.addEventListener('pointermove', (e) => { const r = m.getBoundingClientRect(); x((e.clientX - r.left - r.width / 2) * 0.3); y((e.clientY - r.top - r.height / 2) * 0.4); });
    m.addEventListener('pointerleave', () => { x(0); y(0); });
  });

  if (!still && (elastic || base === 'grid')) $$('[data-roll]').forEach((a) => { const t = a.textContent; a.setAttribute('aria-label', t); a.innerHTML = '<span class="roll" aria-hidden="true">' + [...t].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') + '</span>'; });

  /* ------------------------------------------------------------ header + clock */
  const head = $('[data-head]'); let hy = 0;
  if (head) gsap.ticker.add(() => {
    const y = scrollY; if (Math.abs(y - hy) < 6 && y > 8) return;
    head.classList.toggle('is-away', y > hy && y > 160); head.classList.toggle('is-solid', y > 60); hy = y;
  });
  $$('[data-clock]').forEach((c) => { const f = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Ho_Chi_Minh', hour: 'numeric', minute: '2-digit' });
    const tick = () => { c.textContent = f.format(new Date()).toLowerCase(); }; tick(); setInterval(tick, 10000); });

  /* ------------------------------------------------------------ generic reveals */
  DC.reveals = function () {
    if (still) return; if (DC.kit) return DC.kit.reveals();
    $$('[data-lines]').forEach((el) => {
      const w = DC.words(el); gsap.set(w, { yPercent: 135 });
      el._show = () => { let row = -1, top = null; const at = w.map((x) => { const y = x.parentNode.offsetTop; if (top === null || Math.abs(y - top) > 4) { row++; top = y; } return row; }); return gsap.to(w, { yPercent: 0, duration: 1.2, ease: 'out', delay: (i) => at[i] * 0.09 + (i % 9) * 0.012 }); };
      if (!el.closest('.hero')) ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: el._show });
    });
    $$('[data-rise]').forEach((el) => DC.stretchIn(el, { trigger: el }));
    $$('[data-decode]').forEach((el) => { const t = el.textContent; ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => { el.textContent = t.replace(/\S/g, '-'); DC.decode(el, t, { duration: 1.1 }); } }); });
    // Brackets start closed and are pushed open by the words between them
    $$('[data-brackets]').forEach((el) => {
      const s = $('span', el), ch = DC.split(s);
      gsap.timeline({ scrollTrigger: { trigger: el, start: 'top 88%', once: true } })
        .from($$(':scope > i', el), { opacity: 0, scaleY: 0, duration: 0.5, ease: 'out' })
        .fromTo(s, { width: 0, paddingLeft: '.3em', paddingRight: '.3em' }, { width: 'auto', paddingLeft: '', paddingRight: '', duration: 1.3, ease: 'snap', clearProps: 'width,padding' }, 0.15)
        .fromTo(ch, { ...thin, opacity: 0 }, { ...full, opacity: 1, duration: 1, ease: 'out', stagger: 0.025 }, 0.35);
    });
    $$('[data-line]').forEach((l) => {
      const n = $$('.node', l); if (l.closest('.head')) return;
      const tl = gsap.timeline({ paused: true }).fromTo(l, { clipPath: 'inset(-70px 50% -70px 50%)' }, { clipPath: 'inset(-70px 0% -70px 0%)', duration: 1.6, ease: 'snap', clearProps: 'clipPath' }); if (n.length) tl.fromTo(n, { scale: 0, rotation: -180 }, { scale: 1, rotation: 0, duration: 0.9, ease: 'back.out(3)', stagger: 0.08 }, 0.7);
      l._show = () => tl.play();
      if (l.dataset.line !== 'hero') ScrollTrigger.create({ trigger: l, start: 'top 96%', once: true, onEnter: l._show });
    });
    // The labels ride along their rail
    if (desk()) $$('[data-rlabel]').forEach((el) => gsap.fromTo(el, { y: -90 }, { y: 90, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
  };

  /* ------------------------------------------------------------ page wipe: a wall of squares */
  const wipe = $('#wipe');
  function cells() {
    const size = desk() ? innerWidth / 12 : innerWidth / 6, c = desk() ? 12 : 6, r = Math.ceil(innerHeight / size);
    wipe.style.gridTemplateColumns = `repeat(${c},1fr)`; wipe.style.gridTemplateRows = `repeat(${r},${size}px)`;
    wipe.replaceChildren(...Array.from({ length: c * r }, () => document.createElement('i'))); return { c, r, all: [...wipe.children] };
  }
  DC.leave = function (href, kind) {
    try { sessionStorage.setItem('dc:from', kind || 'wipe'); } catch (e) {}
    if (still) { location.href = href; return; }
    if (lenis) lenis.stop(); if (DC.kit) { DC.kit.leave(wipe, () => { location.href = href; }); return; }
    const g = cells(); wipe.style.visibility = 'visible';
    gsap.fromTo(g.all, { scale: 0, rotation: -90 }, { scale: 1.02, rotation: 0, duration: 0.55, ease: 'power3.inOut', stagger: { grid: [g.r, g.c], from: 'end', amount: 0.45 }, onComplete: () => { location.href = href; } });
  };
  DC.arrive = function () {
    if (DC.kit) { root.classList.remove('from-wipe'); return DC.kit.arrive(wipe); }
    const g = cells(); wipe.style.visibility = 'visible'; gsap.set(g.all, { scale: 1.02 }); root.classList.remove('from-wipe');
    return gsap.to(g.all, { scale: 0, rotation: 90, duration: 0.6, ease: 'power3.inOut', stagger: { grid: [g.r, g.c], from: 'start', amount: 0.5 }, onComplete: () => { wipe.style.visibility = 'hidden'; wipe.replaceChildren(); } });
  };
  addEventListener('pageshow', (e) => { if (!e.persisted) return; try { sessionStorage.setItem('dc:back', '1'); } catch (er) {} location.reload(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const u = new URL(a.href, location.href); if (!/^(https?|file):$/.test(u.protocol) || u.origin !== location.origin || a.target || a.getAttribute('href').startsWith('#')) return;
    if (u.pathname === location.pathname && u.search === location.search) { e.preventDefault(); DC.scrollTo(0); return; }
    e.preventDefault(); if (a.dataset.card && DC.expand) DC.expand(a, u.href); else DC.leave(u.href);
  });

  /* ------------------------------------------------------------ a square that rolls instead of sliding */
  // How far the centre of a square of side s has moved after rolling d of total along the floor.
  // x is counted from the start centre, y from the floor (negative = above it).
  DC.tumble = function (d, s, total) {
    const n = Math.max(1, Math.round(total / s)), step = total / n, i = Math.min(Math.floor(d / step + 1e-6), n), f = clamp(d / step - i, 0, 1), th = f * Math.PI / 2, sn = Math.sin(th), cs = Math.cos(th);
    return { x: (i + 0.5) * step + (step / 2) * (sn - cs), y: -(s / 2) * (sn + cs), r: f * 90 };
  };

  /* ------------------------------------------------------------ loader */
  DC.loader = function (target) {
    if (DC.kit) return DC.kit.loader(target);
    const el = $('[data-loader]'), num = $('[data-loader-num]'), sq = $('.loader__sq'), line = $('.loader__line');
    const S = sq.offsetWidth, W = root.clientWidth, H = innerHeight, floor = H / 2, p = { v: 0 };
    const ch = [...'000'].map((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; return s; }); num.replaceChildren(...ch); gsap.set(ch, { ...thin });
    gsap.set(sq, { xPercent: -50, yPercent: -50 });
    const place = () => { const span = W * 0.72, t = DC.tumble(p.v * span, S, span), v = Math.round(p.v * 100); gsap.set(sq, { x: W * 0.14 + t.x, y: floor + t.y, rotation: t.r });
      const txt = String(v).padStart(3, '0'); ch.forEach((c, i) => { c.textContent = txt[i]; c.style.setProperty('--wd', 62 + 63 * p.v); c.style.setProperty('--wg', 200 + 560 * p.v); }); };
    place();
    const tl = gsap.timeline();
    tl.fromTo(line, { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'snap' })
      .fromTo(sq, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'back.out(2.5)' }, 0.25)
      .fromTo(num, { yPercent: 130 }, { yPercent: 0, duration: 0.8, ease: 'out' }, 0.2)
      .to(p, { v: 1, duration: 1.6, ease: 'power2.inOut', onUpdate: place }, 0.45)
      .to(num, { yPercent: 130, duration: 0.6, ease: 'power3.in' }, 1.95)
      .to(line, { scaleX: 0, transformOrigin: '100% 0', duration: 0.6, ease: 'snap' }, 1.95)
      .add(() => { const r = target(); gsap.timeline({ onComplete: () => tl.play() })
        .to(sq, { x: r.x, duration: 0.75, ease: 'power2.inOut' }).to(sq, { y: H * 0.2, duration: 0.33, ease: 'power2.out' }, 0).to(sq, { y: r.y, duration: 0.42, ease: 'power2.in' }, 0.33).to(sq, { rotation: '-=360', width: r.s, height: r.s, duration: 0.75, ease: 'power1.inOut' }, 0); tl.pause(); }, 2.5)
      .add(() => { root.classList.remove('is-first'); }, 2.55);
    tl._ready = tl.duration();
    return tl;
  };

  /* ------------------------------------------------------------ motion version: the page reloads in place */
  DC.setMotion = function (v, top) { try { localStorage.setItem('dc:version', v); if (top || scrollY < innerHeight * 0.6) sessionStorage.removeItem('dc:seen'); else sessionStorage.setItem('dc:y', String(Math.round(scrollY))); } catch (e) {} const u = new URL(location.href); u.searchParams.delete('motion'); u.searchParams.delete('intro'); u.hash = ''; if (top && lenis) lenis.stop(); history.replaceState(null, '', u.href); location.reload(); };
  // After a switch the page comes back to the place where it was
  DC.backTo = function () { let y = 0; try { y = +sessionStorage.getItem('dc:y') || 0; sessionStorage.removeItem('dc:y'); } catch (e) {} if (y) { scrollTo(0, y); if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); } return y; };

  /* ------------------------------------------------------------ tuning panel (G) */
  let gui = null;
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey && !/input|textarea/i.test(e.target.tagName)) DC.openPanel(); }, true);
  DC.openPanel = function () {
    if (gui) { gui._hidden ? gui.show() : gui.hide(); return; }
    const s = document.createElement('script'); s.src = 'assets/vendor/lil-gui.umd.min.js'; s.onload = () => {
      gui = new lil.GUI({ title: 'Motion' }); gui.domElement.style.zIndex = 100; gui.domElement.setAttribute('data-lenis-prevent', '');
      const V = { v: mo }; gui.add(V, 'v', { 'D - Mix': 'mix', 'A - Grid': 'grid', 'B - Cut': 'cut', 'C - Scan': 'scan', 'Elastic (first version)': 'elastic' }).name('Motion version').onChange((v) => DC.setMotion(v));
      if (!elastic) { if (DC.kit) DC.kit.panel(gui); (DC.panels || []).forEach((f) => f(gui)); if (!DC.intro) gui.add({ replay: () => DC.setMotion(mo, true) }, 'replay').name('Replay intro'); return; }
      const save = () => { const d = {}; for (const k in CONFIG) if (CONFIG[k] !== DEFAULTS[k]) d[k] = CONFIG[k]; localStorage.setItem('dc:config', JSON.stringify(d)); };
      gui.add(CONFIG, 'smooth', 0.03, 0.3, 0.005).name('Scroll smoothness'); gui.add(CONFIG, 'bend', 0, 3, 0.05).name('Image bend'); gui.add(CONFIG, 'trail', 0, 2, 0.05).name('Square trail'); gui.add(CONFIG, 'blocks', 0, 3, 0.05).name('Image blocks');
      gui.add(CONFIG, 'strings', 0, 2, 0.05).name('Grid elasticity'); gui.add(CONFIG, 'typeReach', 60, 500, 5).name('Letter reach'); gui.add(CONFIG, 'typeSqueeze', 0, 1, 0.05).name('Letter squeeze'); gui.add(CONFIG, 'square').name('Travelling square (reload)'); gui.add(CONFIG, 'cursor').name('Custom cursor (reload)');
      (DC.panels || []).forEach((f) => f(gui));
      gui.onChange(save);
      gui.add({ copy: () => navigator.clipboard.writeText(JSON.stringify(CONFIG, null, 2)) }, 'copy').name('Copy JSON'); gui.add({ reset: () => { localStorage.removeItem('dc:config'); location.reload(); } }, 'reset').name('Reset');
      gui.add({ replay: () => { try { sessionStorage.removeItem('dc:seen'); } catch (er) {} location.href = location.pathname + '?intro'; } }, 'replay').name('Replay intro');
    }; document.head.append(s);
  };
})();
