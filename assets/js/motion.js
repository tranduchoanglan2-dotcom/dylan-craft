/* Dylan Craft - the motion versions. No springs, no overshoot, nothing bends or changes width.
   mix   D. The chosen one: text, timing and hover guides of A, pictures, questions and pointer labels of B.
            The two guide lines follow the pointer and frame what you point at; no travelling square; the page's own
            grid frames the Get in touch button. Its first screen opens in one of the ways in intro.js.
   grid  A. Everything slides from behind the grid lines. One heavy ease, short staggers.
   cut   B. Five bars open and close on everything, middle first, like a film edit.
   scan  C. Nothing travels. Things resolve in place: big pixels to sharp, blocks to letters.
   Every page calls the same names on DC.kit; the version decides how they look.
   Timing lives in TUNE and in the G panel. */
(function () {
  const { $, $$, clamp, lerp, still, fine, desk, pointer: P, mo, mix, base } = DC, root = document.documentElement;

  /* ================================================================ switcher (all versions) */
  const NAMES = { grid: ['A', 'Grid'], cut: ['B', 'Cut'], scan: ['C', 'Scan'], mix: ['D', 'Mix'] };
  if (!still) {
    const sw = document.createElement('div'); sw.className = 'sw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Motion version');
    for (const k in NAMES) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${NAMES[k][0]}</b><span>${NAMES[k][1]}</span>`; b.setAttribute('aria-pressed', k === mo); b.setAttribute('aria-label', `Motion ${NAMES[k][0]}, ${NAMES[k][1]}`); b.addEventListener('click', () => DC.setMotion(k, k === mo)); sw.append(b); }
    document.body.append(sw);
    addEventListener('keydown', (e) => { const k = { 1: 'grid', 2: 'cut', 3: 'scan', 4: 'mix' }[e.key]; if (k && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName)) DC.setMotion(k, k === mo); });
  }
  if (still || mo === 'elastic') return;

  /* ================================================================ timing */
  const TUNE = {
    grid: { speed: 1, smooth: 0.09, gap: 0.075 },  // speed: 2 = twice as fast. smooth: scroll, lower = heavier. gap: seconds between rows
    cut: { speed: 1, smooth: 0.14, gap: 0.07 },    // gap: seconds between two bars
    scan: { speed: 1, smooth: 0.16, gap: 0.05 },
    // intro: how the first screen opens (intro.js), introSpeed: 2 = twice as fast.
    // cross: two lines through the pointer, as in A. guides / frames: they frame a title / a picture, a button or a link,
    // with its data. square: white square on the pointer. names: how far a section name slides along its line, in rem.
    // frame: seconds the grid takes to become the button. caret: yellow square that writes the About text.
    // cells, coords: lit squares behind the pointer and its position in the first screen (from C, off)
    mix: { speed: 1, smooth: 0.1, gap: 0.07, intro: 'frame', introSpeed: 1, cross: true, guides: true, frames: true, square: true, names: 16, frame: 0.8, caret: true, cells: 0, coords: false }
  };
  const T = (DC.T = Object.assign({}, TUNE[mo])), KEY = 'dc:motion:' + mo;
  try { Object.assign(T, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  gsap.globalTimeline.timeScale(T.speed);
  CustomEase.create('front', '.76,0,.2,1'); CustomEase.create('expo', '.16,1,.3,1');
  const cubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); DC.cubic = cubic;

  /* ================================================================ helpers */
  const list = (t) => (typeof t === 'string' ? $$(t) : t instanceof Element ? [t] : [...t]).filter(Boolean);
  // Plays now, or waits until the trigger is on screen
  const when = (o, tl) => { if (o && o.trigger) { tl.pause(0); ScrollTrigger.create({ trigger: o.trigger, start: o.start || 'top 88%', once: true, onEnter: () => tl.play() }); } else if (o && o.delay) tl.delay(o.delay); return tl; };
  // Which row every letter or word sits on, and its place in that row
  const rowsOf = (all, box) => { let r = -1, top = null, i = 0; return all.map((x) => { const y = box(x).getBoundingClientRect().top; if (top === null || Math.abs(y - top) > 6) { r++; top = y; i = 0; } return { r, i: i++ }; }); };
  const word = (c) => c.parentNode;
  const split = (els) => list(els).map((e) => DC.split(e));
  const GL = '[]/\\+-=#<>0123456789', rnd = () => GL[(Math.random() * GL.length) | 0];
  const tick = (d, f, end) => { const st = { p: 0 }; return gsap.to(st, { p: 1, duration: d, ease: 'none', onUpdate: () => f(st.p), onComplete: end }); };

  // Moves an element behind its own edge: no extra wrapper needed
  function slide(t, o) {
    o = o || {}; const [prop, v, clip] = { up: ['yPercent', 101, 'inset(0% 0% 101% 0%)'], down: ['yPercent', -101, 'inset(101% 0% 0% 0%)'], left: ['xPercent', 101, 'inset(0% 101% 0% 0%)'], right: ['xPercent', -101, 'inset(0% 0% 0% 101%)'] }[o.dir || 'up'];
    return gsap.fromTo(t, { [prop]: v, clipPath: clip }, { [prop]: 0, clipPath: 'inset(0% 0% 0% 0%)', duration: o.duration || 0.95, ease: o.ease || 'front', stagger: o.stagger == null ? T.gap : o.stagger, clearProps: 'transform,clipPath' });
  }

  // One clip-path that opens in columns, the middle one first. out: closes upwards instead
  const NB = 5;
  function bars(el, o) {
    o = o || {}; const n = o.n || NB, d = o.duration || 0.6, mid = (n - 1) / 2, total = d + mid * T.gap, st = { t: 0 }; const s = el.style;
    const put = () => { const pts = []; for (let i = 0; i < n; i++) { const p = cubic(clamp((st.t * total - Math.abs(i - mid) * T.gap) / d, 0, 1)), y = o.out ? (1 - p) * 104 - 2 : 102 - p * 104, a = i ? (i / n) * 100 : -4, b = i < n - 1 ? ((i + 1) / n) * 100 : 104; pts.push(`${a.toFixed(2)}% ${y.toFixed(2)}%`, `${b.toFixed(2)}% ${y.toFixed(2)}%`); } const z = o.out ? '-2%' : '102%'; s.clipPath = `polygon(-4% ${z},${pts.join(',')},104% ${z})`; };
    put(); return gsap.to(st, { t: 1, duration: total, ease: 'none', onUpdate: put, onComplete() { if (!o.out) s.clipPath = ''; if (o.done) o.done(); } });
  }

  // Letters are printed by a run of solid blocks
  function type(ch, o) {
    o = o || {}; const n = ch.length, lead = o.lead || 3, st = { i: 0 }, set = (c, s) => { if (c._b === s) return; c._b = s; c.classList.toggle('b0', s === 0); c.classList.toggle('b1', s === 1); };
    ch.forEach((c) => set(c, 0)); return gsap.to(st, { i: n + lead + 1, duration: o.duration || clamp(n * 0.032, 0.35, 0.9), ease: 'none', onUpdate() { const k = Math.floor(st.i); for (let i = 0; i < n; i++) set(ch[i], i < k - lead ? 2 : i < k ? 1 : 0); }, onComplete() { ch.forEach((c) => set(c, 2)); } });
  }
  // Letters or words change through other characters in place; every box keeps its width, so lines never move
  function flick(els, o) {
    o = o || {}; const d = o.duration || 0.45, n = els.length; if (els[0]._ft) els[0]._ft.kill(); els.forEach((e) => { if (e._t == null) e._t = e.textContent; if (!e._lock) { e._lock = true; const b = e.className === 'wi' ? e.parentNode : e; e._box = b; b.style.width = b.getBoundingClientRect().width.toFixed(2) + 'px'; b.style.whiteSpace = 'nowrap'; } }); let f = -1;
    const end = () => els.forEach((e) => { e.textContent = e._t; if (e._lock) { e._lock = false; e._box.style.width = e._box.style.whiteSpace = ''; } if (o.show) e.style.opacity = ''; });
    if (o.show) els.forEach((e) => { e.style.opacity = 0; });
    return (els[0]._ft = tick(d, (p) => { const k = Math.floor(p * d * 24); if (k === f) return; f = k; els.forEach((e, i) => { const a = (i / n) * 0.62, done = p >= a + 0.36, on = p >= a; if (o.show) e.style.opacity = on ? 1 : 0; const t = done || !on ? e._t : e._t.replace(/[^\s]/g, rnd); if (e.textContent !== t) e.textContent = t; }); }, end));
  }
  const blink = (t, o) => { o = o || {}; return gsap.from(t, { opacity: 0, duration: 0.24, ease: 'steps(3)', stagger: o.stagger == null ? T.gap : o.stagger, clearProps: 'opacity' }); };

  // For phones: the picture as big pixels, on a canvas over the real one
  function pixels(el, d) {
    const m = el.firstElementChild, c = document.createElement('canvas'), x = c.getContext('2d'), W = el.clientWidth, H = el.clientHeight; c.className = 'px'; el.append(c); let s = -1;
    const w = m.videoWidth || m.naturalWidth || m.width || W, h = m.videoHeight || m.naturalHeight || m.height || H, k = Math.max(W / w, H / h);
    return tick(d, (p) => { const q = Math.min(4, Math.floor(p * 5)); if (q === s) return; s = q; const n = [48, 32, 20, 12, 6][q]; c.width = Math.max(2, Math.round(W / n)); c.height = Math.max(2, Math.round(H / n)); const f = c.width / W; x.imageSmoothingQuality = 'high'; try { x.drawImage(m, (c.width - w * k * f) / 2, (c.height - h * k * f) / 2, w * k * f, h * k * f); } catch (e) {} }, () => c.remove());
  }

  /* ================================================================ A. grid */
  const grid = {
    title(els, o) {
      const tl = gsap.timeline(); let base = 0;
      list(els).forEach((e) => { const ch = DC.split(e), at = rowsOf(ch, word), b = base; e.classList.add('mask'); tl.fromTo(ch, { yPercent: 122 }, { yPercent: 0, duration: 1, ease: 'front', stagger: (i) => (b + at[i].r) * T.gap + at[i].i * 0.012, clearProps: 'transform', onComplete: () => e.classList.remove('mask') }, 0); base += at.length ? at[at.length - 1].r + 1 : 1; });
      return when(o, tl);
    },
    para(el) { const w = DC.words(el); gsap.set(w, { yPercent: 135 }); return () => { const at = rowsOf(w, word); return gsap.to(w, { yPercent: 0, duration: 1.05, ease: 'expo', stagger: (i) => at[i].r * T.gap }); }; },
    items(t, o) { return when(o, gsap.timeline().add(slide(list(t), o))); },
    line(l) { const n = $$('.node', l), tl = gsap.timeline({ paused: true }).fromTo(l, { clipPath: 'inset(-70px 100% -70px 0%)' }, { clipPath: 'inset(-70px 0% -70px 0%)', duration: 1.25, ease: 'front', clearProps: 'clipPath' }); if (n.length) tl.fromTo(n, { scale: 0 }, { scale: 1, duration: 0.5, ease: 'expo', stagger: 0.5 }, 0.3); return tl; },
    // The brackets start together and open; the words are already there, behind them
    brackets(a, s, b, o) { const ch = $$('.ch', s); s.style.overflow = 'clip'; const tl = gsap.timeline().fromTo(s, { width: 0, paddingLeft: 0, paddingRight: 0 }, { width: 'auto', paddingLeft: '', paddingRight: '', duration: 1.1, ease: 'front', clearProps: 'width,padding,overflow' }, 0); if (ch.length) tl.fromTo(ch, { yPercent: 110 }, { yPercent: 0, duration: 0.9, ease: 'expo', stagger: 0.012, clearProps: 'transform' }, 0.35); return when(o, tl); },
    image(el, o) {
      o = o || { trigger: el, start: 'top 88%' }; const p = DC.gl.plane(el), tl = gsap.timeline();
      if (p) { p.par = -0.05; const z = Math.max(0.12, +el.dataset.zoom || 0); tl.fromTo(p, { reveal: 0 }, { reveal: 1, duration: 1.2, ease: 'front' }, 0).fromTo(p, { zoom: z + 0.28 }, { zoom: z, duration: 1.7, ease: 'expo' }, 0.1); }
      else { if (o.trigger === el) o = { ...o, trigger: el.parentNode }; tl.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.15, ease: 'front', clearProps: 'clipPath' }, 0).fromTo([...el.children], { scale: 1.35 }, { scale: 1, duration: 1.6, ease: 'expo', clearProps: 'transform' }, 0.1); }
      return when(o, tl);
    },
    swap: (p, to, dir, done) => { p.dir = dir; return gsap.fromTo(p, { mix: 0 }, { mix: 1, duration: 0.95, ease: 'front', onComplete: done }); },
    // Letters roll up behind the line and their copies follow
    hover(el) { const ch = DC.split(el); if (el._roll) return; el._roll = true; const h = ch[0].getBoundingClientRect().height; el.style.setProperty('--lh', h + 'px'); el.classList.add('rolls'); gsap.fromTo(ch, { y: 0 }, { y: -h, duration: 0.62, ease: 'front', stagger: 0.012, onComplete() { gsap.set(ch, { clearProps: 'transform' }); el.classList.remove('rolls'); el._roll = false; } }); },
    band: (b, y) => gsap.to(b, { y, duration: 0.7, ease: 'front' }),
    height: (el, h, done) => gsap.to(el, { height: h, duration: 0.7, ease: 'front', onComplete: done }),
    body(p) { return slide(p, { duration: 0.8, stagger: 0 }).delay(0.12); },
    count(dd) { const txt = dd.textContent; return this._odo(dd, txt); },
    _odo(dd, txt) { const cols = [...txt].map((c, i) => { const s = document.createElement('span'); s.className = 'odo'; s.setAttribute('aria-hidden', 'true'); const inn = document.createElement('span'); if (/\d/.test(c)) { const n = 10 + +c; inn.innerHTML = Array.from({ length: n + 1 }, (_, k) => `<b>${k % 10}</b>`).join(''); s._to = (-100 * n) / (n + 1); } else { inn.innerHTML = `<b>&nbsp;</b><b>${c}</b>`; s._to = -50; } void i; s.append(inn); return s; }), sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = txt; dd.replaceChildren(...cols, sr); return when({ trigger: dd, start: 'top 92%' }, gsap.timeline().to(cols.map((c) => c.firstChild), { yPercent: (i) => cols[i]._to, duration: 1.5, ease: 'front', stagger: T.gap }, 0)); },
    leave(w, go) {
      const p = document.createElement('i'); p.className = 'sheet'; w.style.cssText = 'visibility:visible;display:block'; w.replaceChildren(p);
      gsap.to('main, .foot', { y: -innerHeight * 0.14, duration: 0.9, ease: 'front' }); gsap.fromTo(p, { yPercent: 101 }, { yPercent: 0, duration: 0.9, ease: 'front', onComplete: go });
    },
    arrive(w) { const p = document.createElement('i'); p.className = 'sheet'; w.style.cssText = 'visibility:visible;display:block'; w.replaceChildren(p); return gsap.fromTo(p, { yPercent: 0 }, { yPercent: -101, duration: 1, ease: 'front', delay: 0.05, onComplete() { w.style.cssText = ''; w.replaceChildren(); } }); }
  };

  /* ================================================================ B. cut */
  const cut = {
    title(els, o) { const tl = gsap.timeline(); list(els).forEach((e, i) => { DC.split(e); tl.add(bars(e), i * T.gap * 2); }); return when(o, tl); },
    para(el) { const w = DC.words(el); gsap.set(w, { clipPath: 'inset(-20% 102% -20% 0%)' }); return () => { const at = rowsOf(w, word), b = el.getBoundingClientRect(), x = w.map((e) => (e.getBoundingClientRect().left - b.left) / Math.max(1, b.width)); return gsap.to(w, { clipPath: 'inset(-20% -2% -20% 0%)', duration: 0.34, ease: 'power2.inOut', stagger: (i) => at[i].r * T.gap + x[i] * 0.24, clearProps: 'clipPath' }); }; },
    items(t, o) { return when(o, gsap.timeline().fromTo(list(t), { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'power3.inOut', stagger: o && o.stagger != null ? o.stagger : T.gap, clearProps: 'clipPath' })); },
    line(l) { const n = $$('.node', l), tl = gsap.timeline({ paused: true }).fromTo(l, { clipPath: 'inset(-70px 50% -70px 50%)' }, { clipPath: 'inset(-70px 0% -70px 0%)', duration: 0.65, ease: 'power3.inOut', clearProps: 'clipPath' }); if (n.length) tl.fromTo(n, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.5); return tl; },
    brackets(a, s, b, o) { return when(o, gsap.timeline().add(bars(s.parentNode))); },
    image(el, o) {
      o = o || { trigger: el, start: 'top 82%' }; const p = DC.gl.plane(el), tl = gsap.timeline();
      if (p) { p.par = 0; p.zoom = +el.dataset.zoom || 0; tl.fromTo(p, { reveal: 0 }, { reveal: 1, duration: 0.6 + 4 * T.gap, ease: 'none' }, 0); } else { if (o.trigger === el) o = { ...o, trigger: el.parentNode }; tl.add(bars(el), 0); }
      return when(o, tl);
    },
    swap: (p, to, dir, done) => gsap.fromTo(p, { mix: 0 }, { mix: 1, duration: 0.6 + 4 * T.gap, ease: 'none', onComplete: done }),
    hover() {}, // the yellow bar behind a hovered title is CSS (motion.css)
    band(b, y) { return gsap.timeline().fromTo(b, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.2, ease: 'power3.in' }).set(b, { y }).fromTo(b, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.36, ease: 'power3.out', immediateRender: false }); },
    height: (el, h, done) => gsap.to(el, { height: h, duration: 0.42, ease: 'power3.inOut', onComplete: done }),
    body: (p) => gsap.fromTo(p, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'power3.inOut', delay: 0.12, clearProps: 'clipPath' }),
    count(dd) { const txt = dd.textContent, n = parseInt(txt, 10), tail = txt.replace(/^\d+/, ''), a = document.createElement('span'), sr = document.createElement('span'); a.setAttribute('aria-hidden', 'true'); sr.className = 'sr'; sr.textContent = txt; dd.replaceChildren(a, sr); const at = [0, 0.14, 0.37, 0.71, 1], put = (k) => { a.textContent = String(Math.round(n * at[k])).padStart(String(n).length, '0') + tail; }; put(0); const tl = gsap.timeline(); at.forEach((_, k) => tl.call(put, [k], k * 0.15)); return when({ trigger: dd, start: 'top 90%' }, tl); },
    _wall(w) { w.style.cssText = `visibility:visible;grid-template-columns:repeat(${NB},1fr)`; w.replaceChildren(...Array.from({ length: NB }, () => { const i = document.createElement('i'); i.className = 'bar'; return i; })); return [...w.children]; },
    leave(w, go) { gsap.fromTo(this._wall(w), { scaleY: 0, transformOrigin: '50% 100%' }, { scaleY: 1.002, duration: 0.6, ease: 'power3.inOut', stagger: { each: T.gap, from: 'center' }, onComplete: go }); },
    arrive(w) { return gsap.fromTo(this._wall(w), { scaleY: 1.002, transformOrigin: '50% 0%' }, { scaleY: 0, duration: 0.6, ease: 'power3.inOut', delay: 0.05, stagger: { each: T.gap, from: 'center' }, onComplete() { w.style.cssText = ''; w.replaceChildren(); } }); }
  };

  /* ================================================================ C. scan */
  const scan = {
    title(els, o) { const tl = gsap.timeline(); list(els).forEach((e, i) => tl.add(type(DC.split(e)), i * 0.12)); return when(o, tl); },
    para(el) { const w = DC.words(el); w.forEach((e) => { e.style.opacity = 0; }); return () => flick(w, { show: true, duration: clamp(w.length * 0.03, 0.45, 1) }); },
    items(t, o) { return when(o, gsap.timeline().add(blink(list(t), o))); },
    line(l) { const n = $$('.node', l), tl = gsap.timeline({ paused: true }).fromTo(l, { clipPath: 'inset(-70px 100% -70px 0%)' }, { clipPath: 'inset(-70px 0% -70px 0%)', duration: 0.7, ease: 'steps(16)', clearProps: 'clipPath' }); if (n.length) tl.fromTo(n, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01, stagger: 0.62 }, 0.06); return tl; },
    brackets(a, s, b, o) { const ch = DC.split(s); return when(o, gsap.timeline().fromTo([a, b], { opacity: 0 }, { opacity: 1, duration: 0.18, ease: 'steps(2)' }, 0).add(type(ch), 0.12)); },
    image(el, o) {
      o = o || { trigger: el, start: 'top 82%' }; const p = DC.gl.plane(el), tl = gsap.timeline();
      if (p) { p.par = 0; p.zoom = +el.dataset.zoom || 0; tl.fromTo(p, { reveal: 0 }, { reveal: 1, duration: 1, ease: 'none' }, 0); return when(o, tl); }
      gsap.set(el, { opacity: 0 }); tl.call(() => { gsap.set(el, { opacity: 1 }); pixels(el, 0.8); }).to({}, { duration: 0.8 }); return when(o.trigger ? { ...o, trigger: o.trigger === el ? el.parentNode : o.trigger } : o, tl);
    },
    swap: (p, to, dir, done) => gsap.fromTo(p, { mix: 0 }, { mix: 1, duration: 0.7, ease: 'none', onComplete: done }),
    hover(el) { flick(DC.split(el), { duration: 0.42 }); },
    band(b, y) { return gsap.timeline().set(b, { opacity: 0 }).set(b, { y, opacity: 1 }, 0.06).set(b, { opacity: 0.35 }, 0.12).set(b, { opacity: 1 }, 0.18); },
    height: (el, h, done) => gsap.to(el, { height: h, duration: 0.24, ease: 'steps(5)', onComplete: done }),
    body(p) { const w = DC.words(p); return flick(w, { show: true, duration: 0.55 }); },
    count(dd) { const txt = dd.textContent, a = document.createElement('span'), sr = document.createElement('span'); a.setAttribute('aria-hidden', 'true'); sr.className = 'sr'; sr.textContent = txt; dd.replaceChildren(a, sr); const cs = [...txt].map((c) => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; a.append(s); return s; }); cs.forEach((c) => { c._t = c.textContent; }); ScrollTrigger.create({ trigger: dd, start: 'top 90%', once: true, onEnter: () => flick(cs, { show: true, duration: 0.9 }) }); cs.forEach((c) => { c.style.opacity = 0; }); },
    _cells(w) { const c = desk() ? 24 : 9, s = innerWidth / c, r = Math.ceil(innerHeight / s); w.style.cssText = `visibility:visible;grid-template-columns:repeat(${c},1fr);grid-template-rows:repeat(${r},${s}px)`; w.replaceChildren(...Array.from({ length: c * r }, () => { const i = document.createElement('i'); i.className = 'cell'; return i; })); return [...w.children].map((e, i) => ({ e, at: Math.floor(i / c) / r * 0.72 + Math.random() * 0.28 })); },
    // every cell is on or off, never in between; the edge of the scan is yellow
    leave(w, go) { const g = this._cells(w); g.forEach((q) => { q.e.style.opacity = 0; }); tick(0.55, (p) => g.forEach((q) => { const d = p * 1.12 - q.at; q.e.style.opacity = d > 0 ? 1 : 0; q.e.style.background = d > 0 && d < 0.1 ? 'var(--y)' : ''; }), go); },
    arrive(w) { const g = this._cells(w); return tick(0.6, (p) => g.forEach((q) => { const d = p * 1.12 - q.at; q.e.style.opacity = d > 0.1 ? 0 : 1; q.e.style.background = d > 0 && d < 0.1 ? 'var(--y)' : ''; }), () => { w.style.cssText = ''; w.replaceChildren(); }); }
  };

  /* ================================================================ D. mix */
  const mixed = { ...grid, image: cut.image, cut,
    push: grid.image, // the services picture: the next one pushes the last one out, as in A
    swap: (p, to, dir, done) => { p.dir = dir; return gsap.fromTo(p, { mix: 0 }, { mix: 1, duration: 0.85, ease: 'front', onComplete: done }); },
    band: (b, y) => gsap.to(b, { y, duration: 0.6, ease: 'expo' }),
    height: (el, h, done) => gsap.to(el, { height: h, duration: 0.6, ease: 'expo', onComplete: done }),
    body: (p) => gsap.fromTo(p, { clipPath: 'inset(0% 0% 101% 0%)', yPercent: 40 }, { clipPath: 'inset(0% 0% 0% 0%)', yPercent: 0, duration: 0.6, ease: 'expo', delay: 0.08, clearProps: 'transform,clipPath' }) };

  const K = (DC.kit = { grid, cut, scan, mix: mixed }[mo]); K.bars = bars; K.type = type; K.flick = flick; K.slide = slide; K.split = split; K.when = when; K.tick = tick;

  /* ================================================================ things every page has */
  K.reveals = function () {
    $$('[data-lines]').forEach((el) => { el._show = K.para(el); if (!el.closest('.hero')) ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: el._show }); });
    $$('[data-rise]').forEach((el) => K.title(el, { trigger: el, start: 'top 88%' }));
    $$('[data-decode]').forEach((el) => { if (mo === 'scan') { const t = el.textContent; ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => { el.textContent = t.replace(/\S/g, '-'); DC.decode(el, t, { duration: 0.7 }); } }); } else K.items(el, { trigger: el.parentNode, start: 'top 70%' }); });
    $$('[data-brackets]').forEach((el) => { const s = $('span', el), i = $$(':scope > i', el); DC.split(s); K.brackets(i[0], s, i[1], { trigger: el, start: 'top 86%' }); });
    $$('[data-line]').forEach((l) => { const tl = K.line(l); l._show = () => tl.play(); l._now = () => tl.progress(1); if (l.closest('.head')) { K.headLine = l._show; return; } if (l.dataset.line !== 'hero') ScrollTrigger.create({ trigger: l, start: 'top 96%', once: true, onEnter: l._show }); });
    if (mix && desk()) names();
    if (mo === 'grid' && desk()) $$('[data-rlabel]').forEach((el) => gsap.fromTo(el, { y: -60 }, { y: 60, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }));
  };

  // Header, rails and small texts at the start of any page
  // o.lines false: the grid is already there (an intro has just drawn it)
  K.chrome = function (at, o) {
    const tl = gsap.timeline(), items = '.head__in > *', rails = $('[data-rails]'), lines = !o || o.lines !== false; at = at || 0;
    if (base === 'grid') tl.add(slide($$(items), { dir: 'up', duration: 0.85 }), at + 0.15);
    else if (mo === 'cut') tl.fromTo(items, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.5, ease: 'power3.inOut', stagger: T.gap, clearProps: 'clipPath' }, at + 0.2);
    else tl.add(blink($$(items)), at + 0.1);
    if (K.headLine && lines) tl.call(K.headLine, null, at);
    if (lines && $('.head__rail')) tl.fromTo('.head__rail', { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.4, ease: base === 'grid' ? 'power2.in' : 'power3.inOut', clearProps: 'clipPath' }, at);
    if (rails && lines) { const e = { grid: ['inset(0% 0% 100% 0%)', 1.3, 'front'], cut: ['inset(50% 0% 50% 0%)', 0.7, 'power3.inOut'], scan: ['inset(0% 0% 100% 0%)', 0.8, 'steps(18)'] }[base]; tl.fromTo(rails, { clipPath: e[0] }, { clipPath: 'inset(0% 0% 0% 0%)', duration: e[1], ease: e[2], clearProps: 'clipPath' }, at); }
    return tl;
  };

  if (mo === 'scan') document.addEventListener('pointerover', (e) => { const a = e.target.closest('[data-roll], .foot__c a, .btn:not([data-copy])'); if (!a || a === K._over || !fine) return; K._over = a; const t = $('.btn__t', a) || a; if (t.childElementCount || t._dec) return; DC.decode(t, null, { duration: 0.4 }).eventCallback('onComplete', () => { t.textContent = t._txt; t._dec = null; }); });
  if (mo === 'scan') document.addEventListener('pointerout', (e) => { if (K._over && !K._over.contains(e.relatedTarget)) K._over = null; });

  /* ================================================================ loaders */
  K.loader = function (target) {
    const el = $('[data-loader]'), num = $('[data-loader-num]'), sq = $('.loader__sq'), line = $('.loader__line'), W = root.clientWidth, H = innerHeight, tl = gsap.timeline(), off = () => root.classList.remove('is-first'), S = sq.offsetWidth, n3 = (v) => String(v).padStart(3, '0');
    if (base === 'grid') { // the line is the progress bar; it then moves down and becomes the hero line
      const L = DC.railL, R = DC.railR, p = { v: 0 }, hl = $('[data-line="hero"]').getBoundingClientRect().top; num.textContent = '000'; line.style.cssText = `left:0;right:auto;width:100%;transform-origin:0 0`; const inn = document.createElement('span'); inn.style.cssText = 'display:inline-block'; inn.textContent = '000'; num.replaceChildren(inn); num.style.overflow = 'clip';
      gsap.set(sq, { xPercent: -50, yPercent: -50, x: L + S / 2, y: H / 2 - S / 2 }); const put = () => { inn.textContent = n3(Math.round(p.v * 100)); gsap.set(line, { scaleX: lerp(L / W, 1, p.v) }); gsap.set(sq, { x: lerp(L + S / 2, R - S / 2, p.v) }); };
      put(); tl.from(line, { clipPath: 'inset(-2px 100% -2px 0%)', duration: 0.5, ease: 'front' }).from(sq, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.45, ease: 'front' }, 0.25).from(inn, { yPercent: 110, duration: 0.7, ease: 'front' }, 0.1).to(p, { v: 1, duration: 1.05, ease: 'power2.inOut', onUpdate: put }, 0.5)
        .to(inn, { yPercent: -110, duration: 0.6, ease: 'front' }, 1.45).add(() => { const r = target(); gsap.timeline().to(line, { y: hl - H / 2, duration: 0.8, ease: 'front' }, 0).to(sq, { y: hl - S / 2, duration: 0.8, ease: 'front' }, 0).to(sq, { x: r.x, y: r.y, width: r.s, height: r.s, duration: 0.55, ease: 'front' }, 0.62); }, 1.55).to({}, { duration: mix ? 0.85 : 1.2 }, 1.55).add(off);
    } else if (mo === 'cut') { // a plain yellow leader, five hard cuts, then the bars open
      el.classList.add('loader--cut'); num.textContent = '000'; const v = [7, 24, 51, 78, 100]; v.forEach((x, i) => tl.call(() => { num.textContent = n3(x); el.style.setProperty('--at', i); }, null, 0.12 + i * 0.22)); tl.add(() => { off(); K.arrive($('#wipe')); }, 1.3);
    } else { // three lines of a real log, then one scan line takes the screen away
      el.classList.add('loader--scan'); num.textContent = '000'; const log = document.createElement('p'); log.className = 'loader__log'; el.append(log); const rows = [`[ type ]  Archivo, Montserrat, Outfit`, `[ grid ]  ${W} x ${H}, 2 rails`, `[ reel ]  16 seconds`, `[ ready ]`], all = rows.join('\n'), st = { p: 0 };
      tl.to(st, { p: 1, duration: 1.15, ease: 'none', onUpdate() { const k = Math.floor(st.p * all.length); log.innerHTML = all.slice(0, k).replace(/\[ ready \]/, '<b>[ ready ]</b>') + '<i></i>'; num.textContent = n3(Math.floor(st.p * 20) * 5); } }, 0.1).fromTo(el, { clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.55, ease: 'steps(14)', onUpdate() { line.style.top = this.progress() * 100 + '%'; } }, 1.45).add(off, 2);
    }
    return tl;
  };

  /* ================================================================ cursors */
  K.cursor = function () {
    const c = $('#cur'); if (!fine || !c) return; root.classList.add('cur-' + mo); if (mix) { mixCursor(c); return; } addEventListener('pointermove', () => root.classList.add('has-cur'), { once: true });
    let hug = null, lab = '', kind = null; const mk = (cls, n) => Array.from({ length: n || 1 }, () => { const e = document.createElement('i'); e.className = cls; c.append(e); return e; }); c.replaceChildren();
    document.addEventListener('pointerover', (e) => { const row = mo === 'grid' && e.target.closest('.hero__row'), h = e.target.closest('[data-hug]'), d = e.target.closest('[data-cursor]'); kind = row ? 'type' : h ? 'hug' : d ? 'view' : null; hug = row || h || (d ? $('[data-gl]', d) || (d.matches('[data-gl]') ? d : d) : null); const t = d && !h ? d.dataset.cursor : ''; if (t !== lab) { lab = t; K._label && K._label(t); } });
    if (mo === 'grid') { // guide lines that snap to whatever you point at, with its size
      const v = mk('g g--v', 2), h = mk('g g--h', 2), nd = mk('g__n', 4), dot = mk('g__d')[0], tag = mk('g__t')[0], b = { l: innerWidth / 2, r: innerWidth / 2, t: innerHeight / 2, b: innerHeight / 2 }; let k = 0, txt = '';
      gsap.ticker.add(() => { c.style.opacity = P.on ? 1 : 0; if (!P.on) return; let r = null; if (hug && hug.isConnected) { r = hug.getBoundingClientRect(); if (kind === 'type') { const fs = parseFloat(getComputedStyle(hug).fontSize), base = r.top + fs * 0.809; const lt = $$('.ch', hug), a = lt[0].getBoundingClientRect(), z = lt[lt.length - 1].getBoundingClientRect(); r = { left: a.left, right: z.right, top: base - fs * 0.686, bottom: base, fs }; } }
        const to = r ? { l: r.left, r: r.right, t: r.top, b: r.bottom } : { l: P.x, r: P.x, t: P.y, b: P.y }, e = r ? 0.26 : k > 0.02 ? 0.34 : 1; for (const q in b) b[q] = lerp(b[q], to[q], e); k = lerp(k, r ? 1 : 0, 0.24);
        v[0].style.transform = `translateX(${b.l.toFixed(1)}px)`; v[1].style.transform = `translateX(${b.r.toFixed(1)}px)`; h[0].style.transform = `translateY(${b.t.toFixed(1)}px)`; h[1].style.transform = `translateY(${b.b.toFixed(1)}px)`; const o = (0.16 + k * 0.34).toFixed(3); v.forEach((q) => { q.style.opacity = o; }); h.forEach((q) => { q.style.opacity = o; });
        nd.forEach((q, i) => { q.style.transform = `translate(${(i % 2 ? b.r : b.l).toFixed(1)}px,${(i > 1 ? b.b : b.t).toFixed(1)}px)`; q.style.opacity = k > 0.5 ? 1 : 0; }); dot.style.transform = `translate(${P.x}px,${P.y}px)`;
        const t = r ? (kind === 'type' ? `Archivo Expanded, ${Math.round(r.fs)} px` : `${lab ? lab + '   ' : ''}${Math.round(r.right - r.left)} x ${Math.round(r.bottom - r.top)}`) : ''; if (t && t !== txt) { txt = t; tag.textContent = t; } tag.style.opacity = r && k > 0.6 ? 1 : 0; tag.style.transform = `translate(${b.l.toFixed(1)}px,${Math.min(b.b, innerHeight - 24).toFixed(1)}px)`; });
    } else if (mo === 'cut') { // an exact square; labels are a yellow plate that opens beside it
      const s = mk('s')[0], t = mk('s__t')[0]; K._label = (x) => { gsap.killTweensOf(t); if (x) { t.textContent = x; gsap.fromTo(t, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.28, ease: 'power3.out' }); } else gsap.to(t, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.18, ease: 'power3.in' }); };
      gsap.ticker.add(() => { c.style.opacity = P.on ? 1 : 0; s.style.transform = `translate(${P.x}px,${P.y}px) scale(${kind === 'hug' ? 0.5 : 1})`; t.style.transform = `translate(${P.x + 14}px,${P.y - 13}px)`; });
    } else { // a caret with its position; corners jump around what you can press
      const s = mk('s')[0], t = mk('s__t')[0], q = mk('q', 4); let cur = ''; K._label = () => { cur = ''; };
      gsap.ticker.add(() => { c.style.opacity = P.on ? 1 : 0; s.style.transform = `translate(${P.x}px,${P.y}px)`; t.style.transform = `translate(${P.x + 16}px,${P.y - 6}px)`; const n = lab ? '> ' + lab : kind === 'hug' ? '' : `${String(Math.round(P.x)).padStart(4, '0')} ${String(Math.round(P.y)).padStart(4, '0')}`; if (n !== cur) { cur = n; t.textContent = n; t.style.opacity = n ? '' : 0; t.classList.toggle('is-l', !!lab); } const r = hug && hug.isConnected && kind !== null ? hug.getBoundingClientRect() : null; q.forEach((e, i) => { e.style.opacity = r ? 1 : 0; if (r) e.style.transform = `translate(${i % 2 ? r.right + 1 : r.left - 9}px,${i > 1 ? r.bottom + 1 : r.top - 9}px)`; }); });
    }
  };
  // mix: section names ride on the lines. On a rail the name lags behind the page, so it slides down its line while
  // you read, never past the ends of its section; its brackets open when it comes in and close when it leaves.
  // The name on the horizontal line comes from the side and stops in the middle.
  function names() {
    $$('[data-rlabel]').forEach((el) => {
      const sec = el.closest('section'), txt = el.textContent.replace(/^\s*\[|\]\s*$/g, ''), mk = (tag, x) => { const e = document.createElement(tag); e.textContent = x; return e; }, a = mk('i', '['), t = mk('span', txt), z = mk('i', ']'); el.replaceChildren(a, t, z);
      const st = { o: 0 }; let want = 0, m = null;
      const open = () => { const d = (t.offsetWidth / 2) * (1 - st.o); a.style.transform = `translateX(${d}px)`; z.style.transform = `translateX(${-d}px)`; t.style.clipPath = `inset(0 ${d}px)`; el.style.clipPath = `inset(0 ${d}px)`; };
      const put = (self) => { if (!m) return; const y = m.top + m.at - self.scroll(), v = clamp((0.5 - y / innerHeight) * 2 * T.names * DC.rem(), m.lo, m.hi), s = (y + v) / innerHeight, on = s < 0.9 && s > 0.1 ? 1 : 0; el.style.translate = `0 ${v.toFixed(1)}px`; if (on !== want) { want = on; gsap.killTweensOf(st); gsap.to(st, { o: on, duration: on ? 0.8 : 0.4, ease: 'front', onUpdate: open }); } };
      const size = (self) => { const half = el.offsetWidth / 2 + 2.4 * DC.rem(), at = el.offsetTop; m = { top: self.start + innerHeight, at, lo: Math.min(0, half - at), hi: Math.max(0, sec.offsetHeight - half - at) }; put(self); };
      open(); ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onRefresh: size, onUpdate: put });
    });
    $$('.hline + .brk').forEach((el) => { const put = (self) => { el.style.translate = `${(-(1 - gsap.parseEase('power2.out')(self.progress)) * T.names * 1.5 * DC.rem()).toFixed(1)}px 0`; }; ScrollTrigger.create({ trigger: el, start: 'top bottom', end: 'top 50%', onRefresh: put, onUpdate: put }); });
  }
  // mix: the guide lines of grid, with the normal pointer still there. They cross at the pointer and open around a title,
  // a picture, a button or a link, with its typeface or its size. A plate beside the pointer says what a click does.
  function mixCursor(c) {
    addEventListener('pointermove', () => root.classList.add('has-cur'), { once: true }); c.replaceChildren();
    const mk = (cls, to) => { const e = document.createElement('i'); e.className = cls; (to || c).append(e); return e; }, G = mk('gs'), gv = [mk('g g--v', G), mk('g g--v', G)], gh = [mk('g g--h', G), mk('g g--h', G)], gn = [0, 1, 2, 3].map(() => mk('g__n', G)), gt = mk('g__t', G), s = mk('s'), t = mk('s__t'), n = mk('s__n'), zone = $('.hero, .p-hero, .l-hero');
    let lab = '', w = 0, press = false, cta = false, pos = '', low = false, el = null, on = false, k = 0, b = null, txt = '';
    const tip = (e) => { const d = e.closest('[data-cursor], [data-tip], a'); if (!d) return ''; if (d.dataset.tip != null) return d.dataset.tip; if (d.dataset.cursor) return d.dataset.cursor; const h = d.getAttribute('href') || ''; return h.startsWith('mailto:') ? 'Email' : h.startsWith('#') ? 'Go' : 'Open'; };
    const show = (x, dark) => { if (x === lab) return; lab = x; gsap.killTweensOf(t); if (x) { t.textContent = x; t.classList.toggle('is-dark', dark); w = t.offsetWidth; gsap.fromTo(t, { clipPath: 'inset(0% 100% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.28, ease: 'power3.out' }); } else gsap.to(t, { clipPath: 'inset(0% 0% 0% 100%)', duration: 0.18, ease: 'power3.in' }); };
    const HUG = '[data-hug]:not(.head__cta)', PIC = '.card__frame, .reel__media, .services__img, .portrait, .p-next__box';
    const guide = (e) => { const row = T.guides && e.closest('.hero__row, .prow'); if (row) return row; const hug = T.frames && e.closest(HUG); if (hug) return hug; const h = T.frames && e.closest('.card a, .reel__media, .services__work, .portrait, .p-next a'); return h ? (h.matches(PIC) ? h : $(PIC, h)) : null; };
    // a title is measured from its letters: left of the first to right of the last, capital height
    const rect = (e) => { const r = e.getBoundingClientRect(); if (e.matches('.hero__row, .prow')) { const ch = $$('.ch', e), fs = parseFloat(getComputedStyle(ch[0]).fontSize), a = ch[0].getBoundingClientRect(), z = ch[ch.length - 1].getBoundingClientRect(), y = r.top + r.height / 2 + fs * 0.345; return { l: a.left, r: z.right, t: y - fs * 0.686, b: y, txt: `Archivo Expanded, ${Math.round(fs)} px` }; } return { l: r.left, r: r.right, t: r.top, b: r.bottom, txt: `${e.matches(HUG) && tip(e) ? tip(e) + '   ' : ''}${Math.round(r.width)} x ${Math.round(r.height)}` }; };
    K.measure = rect;
    document.addEventListener('pointerover', (e) => { const btn = e.target.closest('.btn, .news button'); press = !!e.target.closest('a, button, input'); const d = e.target.closest('[data-cursor], [data-tip], a'); if (d) low = d.offsetHeight < 64; const g = guide(e.target); on = !!g; if (g) el = g; cta = !!e.target.closest('.head__cta'); show(g && g.matches(HUG) ? '' : tip(e.target), !!btn); }); // buttons and links say it in the tag under the frame, so nothing covers their text
    const put = (q, x, y) => { q.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }, line = (q, x, y) => { const r = devicePixelRatio || 1; q.style.transform = `translate(${Math.floor(x * r) / r}px,${Math.floor(y * r) / r}px)`; }; // lines stay on whole screen pixels
    let vis = 0; // the lines rest while an opening plays, and over Get in touch, which borrows the lines of the page
    gsap.ticker.add(() => { c.style.opacity = P.on ? 1 : 0; if (!P.on) return; const W = root.clientWidth, x = P.x + 20 + w > W - 8 ? P.x - 16 - w : P.x + 20, D = gsap.ticker.deltaRatio(60), f = (v) => 1 - Math.pow(1 - v, D); // the plate turns to the other side at the edge
      s.style.display = T.square && !DC.introOn ? '' : 'none'; if (T.square) s.style.transform = `translate(${P.x}px,${P.y}px)`; put(t, x, clamp(P.y + (low ? 24 : -14), 4, innerHeight - 32)); // under the pointer on small links, so their text stays readable
      const yes = on && el.isConnected && !DC.introOn; k = lerp(k, yes ? 1 : 0, f(yes ? 0.24 : 0.2)); vis = lerp(vis, T.cross && !DC.introOn && !cta ? 1 : 0, f(0.16)); if (k < 0.004) k = 0;
      const o = Math.max(k * 0.5, vis * (0.16 + k * 0.34)); if (o < 0.004) { b = null; G.style.opacity = 0; }
      else { const q = yes || (k && !T.cross) ? rect(el) : { l: P.x, r: P.x, t: P.y, b: P.y }; if (!b) b = { l: P.x, r: P.x, t: P.y, b: P.y }; const e = yes || !T.cross ? f(0.26) : k > 0.02 ? f(0.34) : 1; ['l', 'r', 't', 'b'].forEach((i) => { b[i] = lerp(b[i], q[i], e); });
        G.style.opacity = 1; line(gv[0], b.l, 0); line(gv[1], b.r, 0); line(gh[0], 0, b.t); line(gh[1], 0, b.b); [...gv, ...gh].forEach((e) => { e.style.opacity = o; }); gn.forEach((e, i) => { put(e, i % 2 ? b.r : b.l, i > 1 ? b.b : b.t); e.style.opacity = clamp(k * 3 - 1, 0, 1); }); if (yes && q.txt !== txt) { txt = q.txt; gt.textContent = txt; } gt.style.opacity = clamp(k * 3 - 1.6, 0, 1) * (yes ? 1 : k); put(gt, b.l, Math.min(b.b, innerHeight - 24)); }
      const at = T.coords && !lab && !press && zone && P.y < zone.getBoundingClientRect().bottom, q = at ? `${String(Math.round(P.x)).padStart(4, '0')} ${String(Math.round(P.y)).padStart(4, '0')}` : ''; if (q !== pos) { pos = q; if (q) n.textContent = q; n.style.opacity = q ? 1 : 0; } if (q) put(n, P.x > W - 100 ? P.x - 80 : P.x + 16, P.y - 6); });
  }
  K.cursor();

  /* ================================================================ mix: the page grid becomes the frame of the button
     The two rails walk to its left and right edge, the header line splits into its top and bottom edge. */
  if (mix && fine && desk()) (function () {
    const btn = $('.head__cta'), head = $('[data-head]'), top = $('.head__line'); if (!btn || !top) return;
    const own = $('[data-rails]'), rails = own || document.createElement('div'); if (!own) { rails.className = 'rails'; rails.innerHTML = '<svg><path class="rail rail--l"/><path class="rail rail--r"/></svg>'; rails.style.opacity = 0; document.body.append(rails); }
    const paint = DC.rails || ((l, r) => { $('.rail--l').setAttribute('d', `M${Math.round(l) + 0.5} 0V${innerHeight + 200}`); $('.rail--r').setAttribute('d', `M${Math.round(r) + 0.5} 0V${innerHeight + 200}`); DC.headRails(l, r); });
    while ($$('.node', top).length < 2) { const n = document.createElement('i'); n.className = 'node'; if (!own) n.style.opacity = 0; top.append(n); }
    const low = top.cloneNode(true); low.classList.add('head__line--b'); low.removeAttribute('data-line'); low.style.visibility = 'hidden'; top.after(low);
    const nt = $$('.node', top), nl = $$('.node', low), st = { k: 0 }; let want = false;
    const put = () => { const k = st.k, r = btn.getBoundingClientRect(), y = head.getBoundingClientRect().bottom, bx = top.getBoundingClientRect().left, L = own ? DC.railL : bx, R = own ? DC.railR : bx + top.offsetWidth;
      paint(lerp(L, r.left, k), lerp(R, r.right, k)); if (!own) { rails.style.opacity = Math.min(1, k * 3); DC.headRails(lerp(L, r.left, k), lerp(R, r.right, k), Math.min(1, k * 3)); [...nt, ...nl].forEach((n) => { n.style.opacity = Math.min(1, k * 3); }); }
      top.style.transform = k ? `translateY(${(r.top - y) * k}px)` : ''; low.style.transform = `translateY(${(r.bottom - y) * k}px)`; low.style.visibility = k > 0.001 ? 'visible' : 'hidden';
      [nt, nl].forEach((p) => p.forEach((n, i) => { n.style.transform = k ? `translateX(${lerp(i ? R : L, i ? r.right : r.left, k) - bx - n.offsetLeft - n.offsetWidth / 2}px)` : ''; })); };
    const go = (v) => { if (v === want) return; want = v; root.classList.toggle('is-framed', v); gsap.killTweensOf(st); gsap.to(st, { k: v ? 1 : 0, duration: T.frame, ease: 'expo', onUpdate: put, onComplete: put }); };
    btn.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') go(true); }); btn.addEventListener('pointerleave', () => go(false)); btn.addEventListener('focus', () => { if (btn.matches(':focus-visible')) go(true); }); btn.addEventListener('blur', () => go(false));
    new MutationObserver(() => { if (head.classList.contains('is-away')) go(false); }).observe(head, { attributes: true, attributeFilter: ['class'] }); addEventListener('resize', () => { if (st.k) put(); });
  })();

  /* ================================================================ G panel */
  K.panel = function (g) {
    const save = () => { const d = {}; for (const k in T) if (T[k] !== TUNE[mo][k]) d[k] = T[k]; localStorage.setItem(KEY, JSON.stringify(d)); };
    const f = g.addFolder(`${NAMES[mo][0]} - ${NAMES[mo][1]}`); f.add(T, 'speed', 0.4, 2, 0.05).name('Speed').onChange((v) => { gsap.globalTimeline.timeScale(v); save(); }); f.add(T, 'gap', 0, 0.2, 0.005).name('Gap between steps').onChange(save); f.add(T, 'smooth', 0.03, 0.3, 0.005).name('Scroll smoothness').onChange(save);
    if (mix) {
      if (DC.intro) { const replay = () => { save(); try { sessionStorage.setItem('dc:panel', '1'); } catch (e) {} DC.setMotion(mo, true); }, h = g.addFolder('First screen'); h.add(T, 'intro', DC.intro.names).name('Opening').onChange(replay); h.add(T, 'introSpeed', 0.5, 2, 0.05).name('Speed').onChange(save); h.add({ replay }, 'replay').name('Play again'); }
      const p = g.addFolder('Pointer'); p.add(T, 'cross').name('Lines follow pointer').onChange(save); p.add(T, 'guides').name('Frame titles').onChange(save); p.add(T, 'frames').name('Frame pictures, links').onChange(save); p.add(T, 'square').name('White square').onChange(save); p.add(T, 'cells', 0, 2.5, 0.05).name('Hero: lit cells').onChange(save); p.add(T, 'coords').name('Hero: position').onChange(save);
      f.add(T, 'frame', 0.2, 1.6, 0.05).name('Grid to button').onChange(save); f.add(T, 'caret').name('About: writing square').onChange(save); f.add(T, 'names', 0, 28, 1).name('Section names slide').onChange(() => { save(); ScrollTrigger.refresh(); }); }
    f.add({ copy: () => navigator.clipboard.writeText(JSON.stringify(T, null, 2)) }, 'copy').name('Copy JSON'); f.add({ reset: () => { localStorage.removeItem(KEY); location.reload(); } }, 'reset').name('Reset');
  };
})();
