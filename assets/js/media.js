/* Shared by both pages: media that runs only while visible, picture reveals, letters that react to the
   pointer, text typed by the square, and the card that opens into its project page. */
(function () {
  const { CONFIG, $, $$, clamp, lerp, still, pointer: P, kit: K, mo, img } = DC;

  /* media that only runs while visible */
  DC.runMedia = function () {
    const io = new IntersectionObserver((es) => es.forEach((e) => { e.target._in = e.isIntersecting; if (e.target.tagName === 'VIDEO' && !still) { if (e.isIntersecting) e.target.play().catch(() => {}); else e.target.pause(); } }), { rootMargin: '15% 0px' });
    $$('video:not([data-player-video])').forEach((v) => io.observe(v));
    const sc = $$('canvas[data-scene], [data-scene] > canvas').map((c) => ({ c, x: c.getContext('2d'), n: c.dataset.scene || c.parentNode.dataset.scene })); sc.forEach((s) => io.observe(s.c));
    const draw = (s, t) => SCENES[s.n](s.x, s.c.width, s.c.height, t + (+s.c.dataset.off || 0)); sc.forEach((s) => draw(s, 4)); let odd = 0;
    if (!still) gsap.ticker.add((t) => { if ((odd ^= 1)) return; for (const s of sc) if (s.c._in) draw(s, t); });
  };
  // Pictures assemble from squares (WebGL) or open like a shutter (fallback)
  DC.revealMedia = function () {
    if (still) return; if (K) { $$('[data-reveal]').forEach((el) => K.image(el)); return; }
    $$('[data-reveal]').forEach((el) => { const p = DC.gl.plane(el), h = { trigger: el, start: 'top 88%', once: true };
      if (p) { p.par = -0.07; gsap.to(p, { reveal: 1, duration: 1.9, ease: 'power2.inOut', scrollTrigger: h }); const z = Math.max(0.2, +el.dataset.zoom || 0); gsap.fromTo(p, { zoom: z + 0.4 }, { zoom: z, duration: 2.2, ease: 'out', scrollTrigger: h }); }
      else gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.3, ease: 'snap', clearProps: 'clipPath', scrollTrigger: { ...h, trigger: el.parentNode } }), gsap.fromTo(el.children, { scale: 1.5 }, { scale: 1, duration: 1.7, ease: 'out', clearProps: 'transform', scrollTrigger: { ...h, trigger: el.parentNode } }); });
  };
  DC.letterField = function (all, on) {
    if (K) return; // letters keep their shape in the other versions
    let rest = []; const measure = () => { const keep = all.map((c) => c.style.cssText); all.forEach((c) => { c.style.setProperty('--wd', 125); c.style.setProperty('--wg', 760); }); rest = all.map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, q: 0 }; }); all.forEach((c, i) => { c.style.cssText = keep[i]; }); };
    measure(); addEventListener('resize', () => gsap.delayedCall(0.2, measure));
    gsap.ticker.add(() => { if (!on() || scrollY > innerHeight) return; const R = CONFIG.typeReach * (innerWidth / 1440);
      for (let i = 0; i < all.length; i++) { const r = rest[i], d = P.on ? Math.hypot(P.x - r.x, (P.y + scrollY - r.y) * 1.25) : 1e4, to = CONFIG.typeSqueeze * Math.pow(clamp(1 - d / R, 0, 1), 1.3); const n = lerp(r.q, to, to > r.q ? 0.2 : 0.07); if (Math.abs(n - r.q) < 0.0008 && Math.abs(to - n) < 0.002) continue; r.q = n; all[i].style.setProperty('--wd', (125 - 63 * n).toFixed(1)); all[i].style.setProperty('--wg', (760 - 560 * n).toFixed(0)); } });
  };

  /* Text that is typed by the square while you scroll. Registers the anchors <name> and <name>End
     and returns { range } = the scroll positions between which it types. */
  DC.fillText = function (el, name, o) {
    o = Object.assign({ from: 0.7, to: 0.34 }, o); const ch = DC.split(el); let pos = [], last = 0, row = -1; const st = { p: 0 }, words = mo === 'cut' ? $$('.wd', el).map((w) => $$('.ch', w).length) : null, cum = []; if (words) words.reduce((a, n) => { cum.push(a + n); return a + n; }, 0);
    // cut: whole words, one hard cut each. The others go letter by letter
    const count = (p) => { const n = Math.round(p * ch.length); if (!words) return n; let i = 0; while (i < cum.length && cum[i] <= n) i++; return i ? cum[i - 1] : 0; };
    const measure = () => { const fs = parseFloat(getComputedStyle(el).fontSize); pos = ch.map((c) => { const r = c.getBoundingClientRect(); return { l: r.left, r: r.right, y: r.top + scrollY + r.height * 0.55, s: fs * 0.69 }; }); };
    measure(); const paint = () => { const n = count(st.p); if (n === last) return; const [a, b, v] = n > last ? [last, n, 1] : [n, last, 0.2]; for (let i = a; i < b; i++) ch[i].style.opacity = v; last = n; };
    const at = (p) => { const f = words ? count(clamp(p, 0, 1)) - 0.001 : mo === 'scan' ? Math.floor(clamp(p, 0, 1) * ch.length) : clamp(p, 0, 1) * ch.length, i = clamp(Math.floor(f), 0, ch.length - 1), q = pos[i], k = clamp(f - i, 0, 1), s = q.s; return { x: lerp(q.l, q.r, k) + s * 0.62, y: q.y, s, r: 0, round: 0 }; };
    // o.caret: a yellow square walks in front of the last letter, only while the text is being written
    let sq = null; if (o.caret) { sq = document.createElement('i'); sq.className = 'fill__sq'; el.after(sq); }
    const caret = (p) => { const on = p > 0 && p < 1 && !(DC.T && DC.T.caret === false); sq.style.opacity = on ? 1 : 0; if (!on) return; const n = clamp(count(p) - 1, 0, ch.length - 1), q = pos[n], b = sq.offsetParent.getBoundingClientRect(); sq.style.transform = `translate(${(q.r - b.left + q.s * 0.3).toFixed(1)}px,${(q.y - b.top - scrollY - sq.offsetHeight / 2).toFixed(1)}px)`; };
    const out = {}, range = () => { const r = el.getBoundingClientRect(), t = r.top + scrollY; out.start = t - innerHeight * o.from; out.end = t + r.height - innerHeight * o.to; return out; };
    range(); ScrollTrigger.create({ start: () => range().start, end: () => range().end, scrub: true, onRefresh: measure, onUpdate(s) { st.p = s.progress; paint(); if (sq) caret(st.p); const i = Math.min(ch.length - 1, Math.floor(st.p * ch.length)), y = Math.round(pos[i].y); if (!K && row !== -1 && y !== row && st.p > 0 && st.p < 1) DC.sq.jump(14); row = y; } });
    if (DC.sq.reg) { DC.sq.reg(name, () => at(st.p)); DC.sq.reg(name + 'End', () => at(1)); }
    return out;
  };

  /* cut: the picture closes over the page in five bars. scan: it covers the page in steps while its pixels get
     bigger; the last, coarse frame is what the next page starts from */
  function expandCut(m, src, r, href) {
    const w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height, W = innerWidth, H = innerHeight, k = Math.max(W / w, H / h), c = document.createElement('canvas'), x = c.getContext('2d'); if (DC.lenis) DC.lenis.stop();
    const paint = (cw, cb) => { c.width = cw; c.height = Math.max(1, Math.round(cw * H / W)); const f = c.width / W, g = c.height / H; try { x.drawImage(src, (c.width - w * k * f) / 2, (c.height - h * k * g) / 2, w * k * f, h * k * g); } catch (e) {} void cb; };
    const go = () => { try { sessionStorage.setItem('dc:from', 'card'); if (mo === 'scan') sessionStorage.setItem('dc:shot', c.toDataURL('image/png')); } catch (e) {} location.href = href; };
    c.className = 'shotc'; if (img === 'cut') { c.style.imageRendering = 'auto'; paint(Math.round(W)); document.body.append(c); K.bars(c, { duration: 0.75, done: go }); return; }
    const L = Math.round(W / 24), from = [r.left, r.top, W - r.right, H - r.bottom], N = 7; let last = -1; document.body.append(c);
    K.tick(0.62, (p) => { const i = Math.min(N, Math.floor(p * (N + 1))); if (i === last) return; last = i; const e = 1 - i / N, q = from.map((v) => Math.round((v * e) / L) * L); paint([160, 120, 96, 72, 48, 36, 24, 24][i]); c.style.clipPath = i === N ? '' : `inset(${q[1]}px ${q[2]}px ${q[3]}px ${q[0]}px)`; }, go);
  }

  /* A pressed card grows to the whole screen, then the project page takes over from there */
  DC.expand = function (a, href) {
    const m = $('[data-gl]', a), src = m.firstElementChild, r = m.getBoundingClientRect(), id = a.dataset.card; try { sessionStorage.setItem('dc:t', src.currentTime || 0); } catch (e) {}
    if (still) { DC.leave(href); return; }
    // the last frame travels along, so the next page can show it before anything has loaded
    try { const c = document.createElement('canvas'), w = src.videoWidth || src.naturalWidth || src.width, h = src.videoHeight || src.naturalHeight || src.height, k = Math.max(innerWidth / w, innerHeight / h), f = Math.min(1, 1100 / innerWidth); c.width = innerWidth * f; c.height = innerHeight * f; c.getContext('2d').drawImage(src, (c.width - w * k * f) / 2, (c.height - h * k * f) / 2, w * k * f, h * k * f); sessionStorage.setItem('dc:shot', c.toDataURL('image/jpeg', 0.82)); } catch (e) {}
    if (K && img !== 'grid') { expandCut(m, src, r, href); return; }
    let n; if (src.tagName === 'IMG') { n = src.cloneNode(); } else { n = document.createElement('canvas'); const w = src.videoWidth || src.width, h = src.videoHeight || src.height; n.width = w; n.height = h; try { n.getContext('2d').drawImage(src, 0, 0, w, h); } catch (e) {} }
    n.style.cssText = `position:fixed;z-index:78;left:0;top:0;width:${innerWidth}px;height:${innerHeight}px;object-fit:cover;`; document.body.append(n); if (DC.lenis) DC.lenis.stop(); const p = DC.gl.plane(m), z0 = p ? 1 + p.zoom + p.hover * 0.06 : 1; if (p) p.alpha = 0; else m.style.opacity = 0;
    if (DC.gl.shock) DC.gl.shock(r.left + r.width / 2, r.top + r.height / 2, 1);
    const box2 = { l: r.left, t: r.top, r: innerWidth - r.right, b: innerHeight - r.bottom, z: Math.max(r.width / innerWidth, r.height / innerHeight) * 1.02 * z0, x: r.left + r.width / 2 - innerWidth / 2, y: r.top + r.height / 2 - innerHeight / 2 }, to = { l: 0, t: 0, r: 0, b: 0, z: 1, x: 0, y: 0 };
    const put = () => { const q = box2; // the picture scales while its frame opens to the whole screen
      n.style.transform = `translate(${q.x}px,${q.y}px) scale(${q.z})`; const iw = innerWidth, ih = innerHeight, L = iw / 2 + q.x - (iw / 2) * q.z, T = ih / 2 + q.y - (ih / 2) * q.z; n.style.clipPath = `inset(${Math.max(0, (q.t - T) / q.z)}px ${Math.max(0, (L + iw * q.z - (iw - q.r)) / q.z)}px ${Math.max(0, (T + ih * q.z - (ih - q.b)) / q.z)}px ${Math.max(0, (q.l - L) / q.z)}px)`; };
    put(); gsap.to('main, .foot, .head, .rails, #sq, #gl', { opacity: 0, duration: 0.5 }); gsap.to(box2, { ...to, duration: 1.15, ease: K ? 'front' : 'snap', onUpdate: put, onComplete() { try { sessionStorage.setItem('dc:from', 'card'); } catch (e) {} void id; location.href = href; } });
  };
})();
