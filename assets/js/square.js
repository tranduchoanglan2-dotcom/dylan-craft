/* The yellow square: the full stop of "Engineer." drops onto the grid, rolls along the lines, rides the
   rails, writes the about text, marks the open service and question, and ends as the footer's send button.
   Its place is a pure function of the scroll position, so it also runs backwards.
   elastic: it tumbles and hops. grid: it slides along the lines, one axis at a time. cut: it stretches into a
   bar and closes at the other end. scan: it steps by its own size, like a cursor. */
(function () {
  const { CONFIG, $, clamp, lerp, still, desk, elastic, mo, cubic } = DC;
  const el = $('#sq'); DC.sq = { jump() {}, refresh() {} };
  if (!el || still || DC.mix || !CONFIG.square || !$('[data-sq]')) return;
  const root = document.documentElement, anchors = {}; let segs = [], captured = null;
  const blend = { k: 0 };

  const box = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 + scrollY, s: r.width || 8, r: 0, round: 0 }; };
  const stay = (name) => () => anchors[name]();
  const lineY = (n) => { const l = $(`[data-line="${n}"]`); return l ? l.getBoundingClientRect().top + scrollY : 0; };
  const inOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  const move = {
    drop: (a, b) => (t) => { const A = a(), B = b(); return { x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t * t), s: lerp(A.s, B.s, t), r: 0, round: lerp(A.round || 0, B.round || 0, t) }; },
    roll: (a, b) => (t) => { const A = a(), B = b(), tot = Math.abs(B.x - A.x), dir = Math.sign(B.x - A.x) || 1, k = DC.tumble(t * tot, A.s, tot || 1); return { x: A.x + dir * k.x, y: A.y + A.s / 2 + k.y, s: A.s, r: dir * k.r, round: 0 }; },
    ride: (a, b) => (t) => { const A = a(), B = b(), tot = Math.abs(B.y - A.y), side = A.side || 1, k = DC.tumble(t * tot, A.s, tot || 1); return { x: A.x - side * A.s / 2 - side * k.y, y: A.y + k.x, s: A.s, r: side * k.r, round: 0 }; },
    hop: (a, b, h) => (t) => { const A = a(), B = b(), e = inOut(t); return { x: lerp(A.x, B.x, e), y: lerp(A.y, B.y, e) - Math.sin(Math.PI * t) * (h || 0), s: lerp(A.s, B.s, e), r: 180 * e, round: lerp(A.round || 0, B.round || 0, e) }; }
  };

  if (!elastic) {
    const size = (A, B, t) => ({ s: lerp(A.s, B.s, t), r: 0, round: t < 0.5 ? A.round || 0 : B.round || 0 });
    // one axis after the other, each leg gets the time its length needs
    const legs = (A, B, t, first) => { const dx = Math.abs(B.x - A.x), dy = Math.abs(B.y - A.y); if (dx < 3 || dy < 3) return [t, t]; const u = clamp((first === 'y' ? dy : dx) / (dx + dy), 0.3, 0.7), a = clamp(t / u, 0, 1), b = clamp((t - u) / (1 - u), 0, 1); return first === 'y' ? [b, a] : [a, b]; };
    const go = {
      grid: (first, even) => (A, B, t) => { const [u, v] = legs(A, B, t, first), e = even ? (q) => q : cubic; return { x: lerp(A.x, B.x, e(u)), y: lerp(A.y, B.y, e(v)), ...size(A, B, cubic(t)) }; },
      cut: (first, even) => (A, B, t) => { const [u, v] = legs(A, B, t, first), far = Math.max(Math.abs(B.x - A.x), Math.abs(B.y - A.y)) > innerHeight * 1.5; if (even && far) return { x: lerp(A.x, B.x, u), y: lerp(A.y, B.y, v), ...size(A, B, t) };
        const h = (q) => cubic(clamp(q * 1.5, 0, 1)), l = (q) => cubic(clamp(q * 1.5 - 0.5, 0, 1)), z = size(A, B, t), x0 = lerp(A.x, B.x, l(u)), x1 = lerp(A.x, B.x, h(u)), y0 = lerp(A.y, B.y, l(v)), y1 = lerp(A.y, B.y, h(v)); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.abs(x1 - x0) + z.s, h: Math.abs(y1 - y0) + z.s, ...z }; },
      scan: (first) => (A, B, t) => { const [u, v] = legs(A, B, t, first), z = size(A, B, t < 0.5 ? 0 : 1), st = Math.max(14, Math.max(A.s, B.s)), q = (a, b, k) => { const n = Math.max(1, Math.round(Math.abs(b - a) / st)); return lerp(a, b, Math.floor(k * n + 1e-4) / n); }; return { x: q(A.x, B.x, u), y: q(A.y, B.y, v), ...z }; }
    }[mo], by = (f) => (a, b) => (t) => f(a(), b(), t);
    move.way = go(); move.drop = by(go('x')); move.roll = by(go('x', true)); move.ride = by(go('y', true)); move.hop = by(go('x'));
  }

  function build() {
    const vh = innerHeight, S = () => anchors.hero().s, max = ScrollTrigger.maxScroll(window), L = DC.railL, R = DC.railR, small = desk() ? 24 * (innerWidth / 1440) : 16;
    segs = []; const add = (from, to, f) => segs.push({ from, to: Math.max(from + 1, to), f });
    const at = (x, y, s, side) => () => ({ x, y, s, r: 0, round: 0, side });
    if (DC.sqPath) { DC.sqPath({ add, at, move, stay, anchors, lineY, vh, L, R, max, small }); segs.sort((a, b) => a.from - b.from); return; }
    const s0 = S(), hero = lineY('hero'), about = lineY('about'), ax = anchors.hero().x, reel = lineY('reel');
    const wallL = L + small / 2 + 1, f0 = at(ax, hero - s0 / 2, s0), f1 = at(wallL, hero - s0 / 2, s0, 1);
    // hero: fall on the line, roll to the left rail, ride down next to the showreel
    let s = vh * 0.02; add(-1, s, stay('hero')); add(s, s + vh * 0.09, move.drop(stay('hero'), f0)); s += vh * 0.09; add(s, s + vh * 0.34, move.roll(f0, f1)); s += vh * 0.34;
    const F = DC.fillRange || { start: about - vh, end: about - vh * 0.5 }, cS = $('[data-fill]').getBoundingClientRect().top + scrollY;
    const w1 = at(wallL, cS + small, small, 1); add(s, F.start - vh * 0.03, move.ride(at(wallL, hero - small / 2, small, 1), w1)); add(F.start - vh * 0.03, F.start, move.hop(w1, stay('caret'), 0));
    add(F.start, F.end, stay('caret'));
    // about: fall from the last word to the next line
    const c = anchors.caretEnd(), g0 = at(c.x, about - small / 2, small), g1 = at(wallL, about - small / 2, small, 1); s = F.end + vh * 0.04; add(F.end, s, stay('caret'));
    add(s, s + vh * 0.26, move.drop(stay('caret'), g0)); s += vh * 0.26; add(s, s + vh * 0.26, move.roll(g0, g1)); s += vh * 0.26;
    // works: ride the rail all the way down
    const sv = DC.svcRange || { start: lineY('services') - vh * 0.3, end: lineY('services') + 200 }, sTop = $('[data-services]').getBoundingClientRect().top + (DC.svcRange && scrollY > sv.start ? sv.start : scrollY);
    const w2 = at(wallL, sTop - small, small, 1); add(s, sv.start - vh * 0.22, move.ride(g1, w2)); add(sv.start - vh * 0.22, sv.start - vh * 0.08, move.hop(w2, stay('svc'), 60)); add(sv.start - vh * 0.08, sv.end, stay('svc'));
    // questions: along the line, then into the open question's box
    const faq = lineY('faq'), q = anchors.faq(), h0 = () => ({ x: anchors.svc().x, y: faq - small / 2, s: small, r: 0 }), h1 = at(q.x, faq - small / 2, small);
    s = sv.end; add(s, s + vh * 0.12, move.drop(stay('svc'), h0)); s += vh * 0.12; add(s, s + vh * 0.26, move.roll(h0, h1)); s += vh * 0.26; add(s, s + vh * 0.12, move.drop(h1, stay('faq'))); s += vh * 0.12;
    const cta = lineY('cta'), m = anchors.cta(), foot = lineY('foot'), b = anchors.foot(), sF = Math.max(s + 10, cta - vh * 0.72); add(s, sF, stay('faq'));
    // contact: the dot of the email button
    const i0 = at(q.x, cta - small / 2, small), i1 = at(R - small / 2 - 1, cta - small / 2, small, -1), w3 = at(R - small / 2 - 1, m.y, small, -1);
    s = sF; add(s, s + vh * 0.12, move.drop(stay('faq'), i0)); s += vh * 0.12; add(s, s + vh * 0.07, move.roll(i0, i1)); s += vh * 0.07; add(s, s + vh * 0.25, move.ride(i1, w3)); s += vh * 0.25; add(s, s + vh * 0.14, move.hop(w3, stay('cta'), 40)); s += vh * 0.14;
    // footer: ends as the send button
    const sE = Math.max(s + 4, max - vh * 0.34), j0 = at(m.x, foot - small / 2, small), j1 = at(b.x, foot - small / 2, small); add(s, sE, stay('cta'));
    const span = Math.max(40, max - 6 - sE); add(sE, sE + span * 0.3, move.drop(stay('cta'), j0)); add(sE + span * 0.3, sE + span * 0.75, move.roll(j0, j1)); add(sE + span * 0.75, sE + span, move.drop(j1, stay('foot'))); add(sE + span, 1e9, stay('foot'));
    segs.sort((a2, b2) => a2.from - b2.from); void reel;
  }

  let cur = null, lastY = -1, rest = 0, shut = 0; // cut: the bar closes to a square as soon as the page stands still
  function tick() {
    if (!segs.length) return; const s = scrollY; let g = segs[0]; for (const q of segs) if (s >= q.from) g = q;
    const p = g.f(clamp((s - g.from) / (g.to - g.from), 0, 1)); if (!p) return;
    let { x, y, s: z, r, round, w, h } = p, o = 1;
    if (blend.k > 0 && captured && !elastic) { const A = { ...captured, y: captured.y + (scrollY - captured.sy) }, t = 1 - blend.k; if (mo === 'scan') { if (t < 0.3) { x = A.x; y = A.y; z = A.s; } else if (t < 0.55) o = 0; } else ({ x, y, s: z, w, h } = move.way(A, { x, y, s: z, r: 0, round }, t)); }
    else if (blend.k > 0 && captured) { const k = blend.k; x = lerp(x, captured.x, k); y = lerp(y, captured.y + (scrollY - captured.sy), k) - Math.sin(Math.PI * k) * captured.h; z = lerp(z, captured.s, k); r += 180 * k; }
    if (mo === 'cut') { const now = performance.now(); if (Math.abs(s - lastY) > 0.5) { lastY = s; rest = now; } shut += ((now - rest > 90 ? 1 : 0) - shut) * 0.22; if (w && blend.k <= 0) { w = lerp(w, z, shut); h = lerp(h, z, shut); } }
    if (w && Math.abs(w - h) > 1) round = 0; // a bar has square ends, also on its way to the round dot
    cur = { x, y, s: z };
    el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${r.toFixed(2)}deg) scale(${((w || z) / 100).toFixed(4)},${((h || z) / 100).toFixed(4)})`; if (o !== el._o) { el._o = o; el.style.opacity = o ? '' : 0; } el.style.borderRadius = round ? round * 50 + '%' : '0';
    if (mo === 'scan') { const q = x.toFixed(0) + y.toFixed(0) + z.toFixed(0) + s.toFixed(0); if (q !== el._q) { el._q = q; el._at = performance.now(); el.classList.remove('is-idle'); } else if (performance.now() - el._at > 350 && g !== segs[segs.length - 1]) el.classList.add('is-idle'); }
    if (DC.onSquare) DC.onSquare(cur, g);
  }
  const reg = (name, f) => { anchors[name] = f; };
  ['hero', 'foot'].forEach((n) => reg(n, () => box($(`[data-sq="${n}"]`)))); if ($('[data-sq="cta"]')) reg('cta', () => ({ ...box($('[data-sq="cta"]')), round: 1 }));
  DC.sq = {
    reg, box, cur: () => cur,
    // call before an anchor changes place: the square leaps from where it is to the new spot
    jump(h) { if (!cur) return; captured = { ...cur, sy: scrollY, h: h || 0 }; gsap.killTweensOf(blend); blend.k = 1; gsap.to(blend, elastic ? { k: 0, duration: 0.75, ease: 'power3.inOut' } : { k: 0, duration: { grid: 0.65, cut: 0.45, scan: 0.3 }[mo], ease: 'none' }); },
    refresh: build,
    start() { build(); root.classList.add('has-sq'); gsap.ticker.add(tick); ScrollTrigger.addEventListener('refresh', build); }
  };
})();
