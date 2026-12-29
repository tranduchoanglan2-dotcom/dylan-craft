/* Code-drawn stand-ins for projects that have no pictures yet. Each scene is a pure function of time,
   so the page, the project pages and the showreel renderer all share it. Drawn on a 1142 x 756 board. */
(function () {
  const Y = '#ffbc06', TAU = Math.PI * 2, F = (w, s) => `${w} ${s}px ArchivoX, "Arial Black", sans-serif`, M = (w, s) => `${w} ${s}px Montserrat, Arial, sans-serif`;
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, io = (t) => { t = cl(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }, out = (t) => 1 - Math.pow(1 - cl(t), 4);
  const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  function board(c, W, H, bg) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, W, H); const k = Math.max(W / 1142, H / 756); c.setTransform(k, 0, 0, k, (W - 1142 * k) / 2, (H - 756 * k) / 2); }
  const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
  const txt = (c, s, x, y, f, col, al) => { c.font = f; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(s, x, y); };
  function arrow(c, x, y, s, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y); c.moveTo(x + s * 0.62, y - s * 0.36); c.lineTo(x + s, y); c.lineTo(x + s * 0.62, y + s * 0.36); c.stroke(); }

  const ROUTES = [['HANOI', 'SAPA'], ['HUE', 'DA NANG'], ['DA LAT', 'SAIGON']];
  function anvui(c, W, H, t) {
    board(c, W, H, '#888888');
    for (let l = 0; l < 2; l++) { const sp = l ? 46 : 20, w = l ? 118 : 88, off = (t * sp) % w; for (let i = -1; i < 15; i++) { const id = i + Math.floor((t * sp) / w), h = (l ? 90 : 190) + hash(id * 3 + l * 77) * (l ? 170 : 260); rect(c, i * w - off, 640 - h, w - (l ? 26 : 12), h, l ? '#767676' : '#7f7f7f'); if (l) for (let r = 0; r < h / 34 - 1; r++) for (let q = 0; q < 3; q++) if (hash(id * 9 + r * 5 + q) > 0.45) rect(c, i * w - off + 14 + q * 24, 640 - h + 16 + r * 34, 10, 14, '#8f8f8f'); } }
    rect(c, -300, 640, 1800, 300, '#5f5f5f'); rect(c, -300, 640, 1800, 5, '#fff'); for (let i = -2; i < 12; i++) rect(c, i * 150 - ((t * 420) % 150), 706, 84, 7, '#ffffffb0');
    // the site
    const bx = 150, by = 74 + Math.sin(t * 1.3) * 5; rect(c, bx + 16, by + 18, 842, 452, '#00000022'); rect(c, bx, by, 842, 452, '#f5f5f3'); rect(c, bx, by, 842, 38, '#111'); for (let i = 0; i < 3; i++) rect(c, bx + 18 + i * 18, by + 14, 10, 10, i ? '#ffffff55' : Y);
    txt(c, 'anvui', bx + 34, by + 82, F(800, 22), '#111'); ['Routes', 'Fleet', 'Help'].forEach((s, i) => txt(c, s, bx + 610 + i * 74, by + 80, M(500, 14), '#111'));
    const R = 2.8, n = Math.floor(t / R), f = t / R - n, a = ROUTES[n % 3], b = ROUTES[(n + 1) % 3], k = io((f - 0.78) / 0.22);
    [[0, 158], [1, 236]].forEach(([i, dy]) => { c.save(); c.beginPath(); c.rect(bx + 30, by + dy - 62, 560, 76); c.clip(); txt(c, a[i], bx + 32 + (i ? 74 : 0), by + dy - k * 84, F(800, 70), '#111'); txt(c, b[i], bx + 32 + (i ? 74 : 0), by + dy + (1 - k) * 84, F(800, 70), '#111'); c.restore(); });
    arrow(c, bx + 36, by + 212, 52, '#111', 9);
    ['From', 'To', 'Fri, 9:00'].forEach((s, i) => { rect(c, bx + 32 + i * 142, by + 286, 132, 54, '#e5e4df'); txt(c, s, bx + 46 + i * 142, by + 319, M(500, 15), '#555'); }); rect(c, bx + 458, by + 286, 132, 54, '#111'); txt(c, 'Book', bx + 524, by + 320, F(760, 17), '#fff', 'center');
    // seats fill up one by one
    for (let r = 0; r < 7; r++) for (let q = 0; q < 4; q++) { const id = r * 4 + q, on = (t * 3.2) % 34 > hash(id) * 28, x = bx + 648 + q * 40 + (q > 1 ? 22 : 0), y = by + 122 + r * 40, g = on ? out(((t * 3.2) % 34) - hash(id) * 28) : 0; rect(c, x, y, 30, 30, '#dcdad3'); if (g) rect(c, x + 15 - 15 * g, y + 15 - 15 * g, 30 * g, 30 * g, hash(id + 5) > 0.7 ? Y : '#111'); }
    // the bus
    const X = 262 + Math.sin(t * 0.7) * 46, Yb = 508 + Math.abs(Math.sin(t * 9)) * 2.2; for (let i = 0; i < 6; i++) { const q = (t * 2.2 + hash(i)) % 1; rect(c, X - 40 - q * 260, Yb + 26 + i * 21, 120 * (1 - q), 4, '#ffffff66'); }
    rect(c, X, Yb, 640, 138, '#111'); rect(c, X + 640, Yb + 34, 22, 104, '#111'); rect(c, X, Yb + 96, 662, 12, Y); for (let i = 0; i < 7; i++) rect(c, X + 22 + i * 82, Yb + 22, 70, 50, i === 6 ? '#fff' : '#cfcfcf'); rect(c, X + 604, Yb + 22, 58, 62, '#fff'); rect(c, X + 648, Yb + 112, 14, 16, '#fff'); txt(c, 'ANVUI', X + 34, Yb + 129, F(800, 16), '#fff');
    [118, 520].forEach((w) => { c.fillStyle = '#111'; c.beginPath(); c.arc(X + w, Yb + 140, 34, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(X + w, Yb + 140, 17, 0, TAU); c.fill(); c.save(); c.translate(X + w, Yb + 140); c.rotate(t * 9); rect(c, -13, -4, 26, 8, '#111'); rect(c, -4, -13, 8, 26, '#111'); c.restore(); });
  }

  function macs(c, W, H, t) {
    board(c, W, H, '#880c0c');
    const temp = 20.5 + Math.sin(t * 0.55) * 2.5, heat = (temp - 18) / 5;
    // warm air
    c.lineWidth = 5; for (let i = 0; i < 17; i++) { const x = 70 + i * 64; c.strokeStyle = `rgba(255,188,6,${0.1 + 0.26 * heat * (0.5 + 0.5 * Math.sin(t * 1.4 + i))})`; c.beginPath(); for (let y = 0; y <= 330; y += 10) { const a = (1 - y / 330) * 24; c.lineTo(x + Math.sin(y * 0.024 + t * 2.6 + i * 0.7) * a, 440 - 330 + y + 4); } c.stroke(); }
    // radiator
    for (let i = 0; i < 15; i++) { const g = 0.5 + 0.5 * Math.sin(t * 2.2 - i * 0.45), h = 246 + g * 12 * heat, x = 60 + i * 69; rect(c, x, 700 - h, 50, h, '#5c0606'); const k = heat * (0.35 + 0.65 * g); c.fillStyle = `rgba(255,${Math.round(70 + 118 * k)},${Math.round(20 * (1 - k) + 6)},${0.25 + 0.75 * k})`; c.fillRect(x + 8, 700 - h + 10 + (1 - k) * h * 0.4, 34, h - 20 - (1 - k) * h * 0.4); } rect(c, 40, 676, 1062, 14, '#4b0404'); rect(c, 40, 492, 1062, 10, '#4b0404');
    // thermostat
    const cx = 571, cy = 286; rect(c, cx - 212 + 14, cy - 212 + 16, 424, 424, '#00000030'); rect(c, cx - 212, cy - 212, 424, 424, '#f6f1ec');
    const N = 44; for (let i = 0; i < N; i++) { const p = i / N, side = Math.floor(p * 4), q = p * 4 - side, e = 180, pts = [[-e + q * 2 * e, -e], [e, -e + q * 2 * e], [e - q * 2 * e, e], [-e, e - q * 2 * e]][side], on = p < 0.12 + heat * 0.8; rect(c, cx + pts[0] - 6, cy + pts[1] - 6, 12, 12, on ? (p > 0.6 ? '#880c0c' : '#c22a12') : '#d9d0c8'); }
    txt(c, temp.toFixed(1).split('.')[0], cx - 14, cy + 48, F(800, 148), '#111', 'center'); txt(c, '.' + temp.toFixed(1).split('.')[1], cx + 92, cy + 48, F(800, 52), '#880c0c', 'left'); rect(c, cx + 104, cy - 58, 20, 20, '#880c0c'); txt(c, 'Living room', cx, cy - 104, M(500, 19), '#555', 'center'); rect(c, cx - 70, cy + 92, 140, 40, '#111'); txt(c, 'Heating on', cx, cy + 118, M(600, 17), '#fff', 'center');
    txt(c, 'MAC’S', 44, 86, F(800, 40), '#fff'); txt(c, 'HEATING', 1098, 86, F(800, 40), '#fff', 'right');
  }

  const QUERY = 'what your customers ask';
  function seo(c, W, H, t) {
    board(c, W, H, '#989898'); const T = 7, f = t % T; for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) rect(c, 30 + i * 100, 30 + j * 100, 5, 5, '#a8a8a8');
    rect(c, 121, 94, 900, 96, '#111'); const n = Math.floor(cl(f / 1.5) * QUERY.length); c.font = M(500, 34); txt(c, QUERY.slice(0, n), 158, 154, M(500, 34), '#fff'); if ((t * 2.4) % 1 < 0.6) rect(c, 164 + c.measureText(QUERY.slice(0, n)).width, 120, 16, 42, Y);
    const order = [4, 3, 2, 1, 0]; const climb = io((f - 1.9) / 2.2) * 4; // our row climbs from fifth to first
    for (let i = 0; i < 4; i++) { const slot = i + cl(climb - (3 - i)), a = out((f - 1.2 - i * 0.12) * 2); rect(c, 121 + (1 - a) * 60, 226 + slot * 92, 900 * a, 74, '#ffffff'); if (a > 0.9) { rect(c, 147, 226 + slot * 92 + 20, 260 + hash(i) * 180, 14, '#cfcfcf'); rect(c, 147, 226 + slot * 92 + 44, 520 + hash(i + 3) * 160, 10, '#e4e4e4'); } }
    const a = out((f - 1.6) * 2), y = 226 + (4 - climb) * 92; rect(c, 121, y, 900 * a, 74, Y); if (a > 0.9) { txt(c, 'your website', 147, y + 47, F(800, 30), '#111'); txt(c, '#' + Math.max(1, Math.round(5 - climb)), 994, y + 48, F(800, 34), '#111', 'right'); } void order;
  }
  window.SCENES = { anvui, macs, seo, util: { cl, mix, io, out, hash, rect, txt, arrow, F, M, Y } };
})();
