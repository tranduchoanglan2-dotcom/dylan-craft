/* One full-screen WebGL2 canvas that redraws every [data-gl] image, video or canvas at the exact place
   of its HTML box, so they can open and change the way the motion version wants:
   grid = slide inside a still frame, cut = five bars, scan = big pixels that sharpen, elastic = bend and blocks.
   mix = the pictures of cut; the services picture is pushed up or down like in grid. The lit cells of scan
   behind the pointer in the first screen are off (G panel, Hero: lit cells).
   If WebGL is missing (or on phones) the HTML media simply stays visible. */
(function () {
  const { CONFIG, $, $$, clamp, lerp, still, desk, pointer: P, elastic, mix, mo, img } = DC, MODE = { elastic: 0, grid: 1, cut: 2, scan: 3 }[img], root = document.documentElement;
  DC.gl = { on: false, planes: [], plane: () => null, shock() {} };
  const canvas = $('#gl'); if (!canvas || still || !desk()) return;
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' }); if (!gl) return;

  const VS = `#version 300 es
  in vec2 a; uniform vec4 uRect; uniform vec2 uRes; uniform float uVel, uTilt; out vec2 vUv;
  void main(){ vUv=a; vec2 p=uRect.xy+a*uRect.zw; float nx=(p.x/uRes.x-.5)*2.;
    p.y+=uVel*(1.-nx*nx)*.9;                                   // the page bows like the grid lines
    p.x+=(a.x-.5)*abs(uVel)*sin(a.y*3.1416)*.35;
    p.y+=(a.x-.5)*uTilt;
    vec2 c=p/uRes*2.-1.; gl_Position=vec4(c.x,-c.y,0,1); }`;
  const FS = `#version 300 es
  precision highp float; in vec2 vUv; out vec4 o;
  uniform sampler2D uTex,uTexB,uFlow; uniform vec2 uImg,uImgB,uRes; uniform vec4 uRect;
  uniform float uReveal,uMix,uHover,uVel,uZoom,uAlpha,uBlocks,uCell,uTime,uPar,uDpr; uniform int uKind,uMode; uniform vec2 uMouse; uniform float uDir,uPix,uGap;
  const vec3 Y=vec3(1.,.737,.024);
  float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec2 cover(vec2 uv,vec2 box,vec2 img){ float b=box.x/box.y,i=img.x/img.y; vec2 s=b>i?vec2(1.,i/b):vec2(b/i,1.); return (uv-.5)*s+.5; }
  // squares that grow in every cell, from the bottom up
  float grow(vec2 cell,float t,float rows){ float d=(1.-(cell.y+.5)/rows)*.55+h(cell)*.45; return clamp((t*1.45-d)/.45,0.,1.); }
  float e3(float t){ return t<.5?4.*t*t*t:1.-pow(-2.*t+2.,3.)/2.; }
  // how far the bar at x has opened at time r: five bars, the middle one first
  float bar(float x,float r){ float d=abs(floor(clamp(x,0.,.9999)*5.)-2.), tot=.6+2.*uGap; return e3(clamp((r*tot-d*uGap)/.6,0.,1.)); }
  // one sample of the picture; c = size of its pixels on screen, 0 = sharp
  vec3 pick(sampler2D t,vec2 v,vec2 box,vec2 img,float c,float z,vec2 gx,vec2 gy){ if(c>1.5) v=(floor(v*box/c)+.5)*c/box; vec2 u=cover((v-.5)/z+.5+vec2(0.,uPar),box,img);
    if(c>1.5){ float k=max(box.x/img.x,box.y/img.y); return textureLod(t,u,log2(max(1.,c/(k*z)))).rgb; } return textureGrad(t,u,gx,gy).rgb; }
  // the portrait, printed in squares; part of it turns into the photo under the pointer
  vec3 print_(vec2 v,vec2 box){ vec2 px=v*box; float c=box.x/46.; vec2 id=floor(px/c), q=fract(px/c)-.5, u=((id+.5)*c)/box, iu=vec2((u.x-.5)*.847+.5,1.-(1.-u.y)*box.y/(box.x*1.18)); vec4 t=textureLod(uTex,iu,2.); float inside=step(0.,iu.y)*t.a, lum=dot(t.rgb/max(t.a,.001),vec3(.3,.59,.11)), ink=inside*(1.-smoothstep(.04,.78,lum));
    vec3 col=mix(mix(vec3(.067),Y,.5),vec3(.055),step(max(abs(q.x),abs(q.y))*2.,sqrt(ink)*1.08)); vec2 riu=vec2((v.x-.5)*.847+.5,1.-(1.-v.y)*box.y/(box.x*1.18)); vec4 r=texture(uTex,riu); vec3 real=mix(Y,r.rgb/max(r.a,.001),r.a*step(0.,riu.y));
    vec2 m=uMouse-uRect.xy; float g=0.; if(uMode==1) g=step(px.x,m.x*uHover); else if(uMode==2) g=step(1.-uHover,.5)*step(abs(floor(v.x*5.)-floor(m.x/box.x*5.)),.5); else { vec2 k=abs((id+.5)*c-m); g=step(max(k.x,k.y),box.x*.17)*step(.5,uHover); } return mix(col,real,g); }
  vec4 modern(){
    vec2 box=uRect.zw, px=vUv*box, va=vUv, vb=vUv; float a=1., fl=0., useB=0., c=uPix, z=1.+uZoom; vec2 base=cover((vUv-.5)/z+.5,box,uImg), gx=dFdx(base), gy=dFdy(base), baseB=cover((vUv-.5)/z+.5,box,uImgB), hx=dFdx(baseB), hy=dFdy(baseB);
    if(uMode==1){ a=step(1.-uReveal,vUv.y+1e-4); va.y-=(1.-uReveal)*.32; z*=1.+uHover*.045;
      if(uMix>0.){ useB=uDir>0.?step(1.-uMix,vUv.y):step(vUv.y,uMix); va.y+=uDir*uMix*.35; vb.y-=uDir*(1.-uMix); } }
    else if(uMode==2){ float r=bar(vUv.x,uReveal/.8), r2=bar(vUv.x,(uReveal-.2)/.8); a=step(1.-r,vUv.y+1e-4); fl=step(vUv.y+1e-4,1.-r2);
      if(uMix>0.){ float m=bar(vUv.x,uMix/.8), m2=bar(vUv.x,(uMix-.2)/.8); useB=step(1.-m2,vUv.y); fl=max(fl,step(1.-m,vUv.y)*(1.-useB)); }
      if(vUv.y>1.-bar(vUv.x,uHover)) z*=1.17; }
    else { float rows=max(4.,ceil(box.y/44.)), row=floor(vUv.y*rows)/rows, big=box.x>500.?52.:36., t=uMix>0.?uMix:uReveal;
      if(t<1.){ float f=floor(t*1.6*rows)/rows, d=f-row, s=d<.12?big:d<.26?big*.5:d<.42?big*.25:d<.56?big*.125:0.; if(uMix>0.) useB=step(1e-3,d); else a=step(1e-3,d); if(d>1e-3) c=max(c,s); fl=step(abs(vUv.y-f)*box.y,1.5)*step(f,.999)*max(a,1.-a); if(fl>.5) a=1.; }
      if(uHover>.5){ vec2 k=abs((floor(px/20.)+.5)*20.-(uMouse-uRect.xy)); float q=max(k.x,k.y); if(q<70.) c=max(c,20.); else if(q<110.) c=max(c,10.); } }
    vec3 col; if(uKind==1) col=print_(uMode==1?va:(c>1.5?(floor(px/c)+.5)*c/box:vUv),box); else if(useB>.5) col=pick(uTexB,vb,box,uImgB,c,z,hx,hy); else col=pick(uTex,va,box,uImg,c,z,gx,gy);
    return vec4(mix(col,Y,fl),1.)*a*uAlpha; }
  void main(){
    if(uMode>0){ o=modern(); return; }
    vec2 box=uRect.zw, px=vUv*box, scr=vec2(gl_FragCoord.x/uDpr, uRes.y-gl_FragCoord.y/uDpr);
    vec4 f=texture(uFlow,vec2(scr.x,scr.y)/uRes); vec2 fl=(f.xy-.5)*2.; float en=f.z;
    float cs=box.x/max(1.,floor(box.x/uCell+.5)); vec2 cell=floor(px/cs), in_=fract(px/cs); float rows=ceil(box.y/cs);
    if(uKind==1){                                              // portrait printed in squares
      float c=box.x/46.; vec2 id=floor(px/c), q=fract(px/c)-.5, u=((id+.5)*c)/box;
      vec2 iu=vec2((u.x-.5)*.847+.5, 1.-(1.-u.y)*box.y/(box.x*1.18)); vec4 t=texture(uTex,iu); float inside=step(0.,iu.y)*t.a;
      float lum=dot(t.rgb/max(t.a,.001),vec3(.3,.59,.11)); float ink=inside*(1.-smoothstep(.04,.78,lum));
      float near=exp(-pow(length(uMouse-(uRect.xy+px))/74.,2.))*uHover; near=max(near,clamp(en*1.6,0.,1.)*uHover*.0+near);
      float sz=sqrt(ink)*1.08*uReveal; float dot_=step(max(abs(q.x),abs(q.y))*2.,sz);
      vec3 bg=mix(vec3(.067),vec3(1.,.737,.024),.5); vec3 col=mix(bg,vec3(.055),dot_);
      vec2 ru=vUv; vec2 riu=vec2((ru.x-.5)*.847+.5,1.-(1.-ru.y)*box.y/(box.x*1.18)); vec4 r=texture(uTex,riu); float ra=r.a*step(0.,riu.y);
      vec3 real=mix(vec3(1.,.737,.024),r.rgb/max(r.a,.001),ra);
      float gate=step(h(id)*.85+.08,near); col=mix(col,real,gate);
      float g=grow(cell,uReveal,rows); float m=step(max(abs(in_.x-.5),abs(in_.y-.5))*2.,g); o=vec4(col,1.)*m*uAlpha; return; }
    vec2 uv=(vUv-.5)/(1.+uZoom+uHover*.06)+.5; uv.y+=uPar;
    vec2 push=fl*.085*uBlocks; push.x+=(h(cell+floor(uTime*12.))-.5)*en*.03*uBlocks;
    float ab=length(push)*.35+abs(uVel)*.00005;
    vec2 dir=length(fl)>.001?normalize(fl):vec2(0.,1.);
    vec2 ua=cover(uv-push,box,uImg);
    vec3 col=vec3(texture(uTex,ua+dir*ab).r,texture(uTex,ua).g,texture(uTex,ua-dir*ab).b);
    if(uMix>0.){ vec2 ub=cover(uv-push,box,uImgB); vec3 b=texture(uTexB,ub).rgb; float g=grow(cell,uMix,rows); float m=step(max(abs(in_.x-.5),abs(in_.y-.5))*2.,g);
      vec3 fresh=mix(vec3(1.,.737,.024),b,smoothstep(.35,.95,g)); col=mix(col,fresh,m); }
    float a=1.; if(uReveal<1.){ float g=grow(cell,uReveal,rows); a=step(max(abs(in_.x-.5),abs(in_.y-.5))*2.,g); col=mix(vec3(1.,.737,.024),col,smoothstep(.45,1.,g)); }
    o=vec4(col,1.)*a*uAlpha; }`;
  // the squares that light up in the pointer's wake
  const FS2 = `#version 300 es
  precision highp float; out vec4 o; uniform sampler2D uFlow; uniform vec2 uRes,uGrid; uniform float uDpr,uAmt; uniform int uMode;
  void main(){ vec2 s=vec2(gl_FragCoord.x/uDpr,uRes.y-gl_FragCoord.y/uDpr)/uRes; vec2 g=s*uGrid; vec2 id=(floor(g)+.5)/uGrid; vec4 f=texture(uFlow,id); float e=f.z*uAmt;
    if(uMode==3){ vec2 k=abs(fract(g)-.5)*2.; float l=floor(clamp(e*1.6,0.,1.)*4.)/4., b=step(max(k.x,k.y),.93)*l*.16; o=vec4(vec3(b),b); return; } // whole cells, four brightness steps
    vec2 q=abs(fract(g)-.5)*2.; float sz=clamp(e*1.1,0.,.92); float m=step(max(q.x,q.y),sz)*step(.03,e);
    vec3 c=mix(vec3(.23),vec3(1.,.737,.024),smoothstep(.35,.85,e)); float a=m*smoothstep(0.,.35,e)*.9; o=vec4(c*a,a); }`;
  function prog(fs, vs) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); const u = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  const plane = prog(FS, VS), wake = prog(FS2, `#version 300 es\nin vec2 a; void main(){ gl_Position=vec4(a*2.-1.,0,1); }`);
  if (!gl.getProgramParameter(plane.p, gl.LINK_STATUS)) return;

  // grid mesh, fine enough to bend
  const N = 24, v = [], idx = [];
  for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) v.push(x / N, y / N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * (N + 1) + x; idx.push(i, i + 1, i + N + 1, i + 1, i + N + 2, i + N + 1); }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);

  let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, flow, bytes;
  const flowTex = gl.createTexture();
  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; // the scrollbar is part of W, so the canvas must be too
    cols = Math.ceil(W / 24); rows = Math.ceil(H / 24); flow = new Float32Array(cols * rows * 3); bytes = new Uint8Array(cols * rows * 4);
  }
  resize(); addEventListener('resize', resize);
  function texture(mip) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }

  const live = (el) => el.tagName !== 'IMG';
  const size = (el) => (el.tagName === 'VIDEO' ? [el.videoWidth, el.videoHeight] : el.tagName === 'CANVAS' ? [el.width, el.height] : [el.naturalWidth, el.naturalHeight]);
  const ready = (el) => (el.tagName === 'VIDEO' ? el.readyState >= 2 && el.videoWidth > 0 : el.tagName === 'CANVAS' ? el.width > 0 && el.height > 0 : el.complete && el.naturalWidth > 0);

  class Plane {
    constructor(box) {
      this.box = box; this.kind = box.dataset.gl; this.media = $$(':scope > :is(img,video,canvas)', box); this.tex = this.media.map(() => null); this.n = 0;
      this.reveal = box.hasAttribute('data-reveal') ? 0 : 1; this.mix = 0; this.from = 0; this.to = 0; this.hover = 0; this.zoom = 0; this.alpha = 1; this.par = 0; this.cell = this.kind === 'swap' ? 26 : 38; this.blocks = 1; this.tilt = 0; this.dir = 1; this.pix = 0; this.ok = false; this.dead = false;
      this.mode = mix && this.kind === 'swap' ? 1 : MODE;
      box._plane = this;
      if (mix && this.kind !== 'halftone') return; // mix: the frame closes in on a hovered picture instead (CSS)
      const h = box.closest('a, button') || box; const E = { elastic: [0.8, 'out'], grid: [1.1, 'expo'], cut: [0.55, 'none'], scan: [0.01, 'none'] }[img], to = (v) => () => gsap.to(this, { hover: v, duration: E[0], ease: E[1], overwrite: 'auto' }); h.addEventListener('pointerenter', to(1)); h.addEventListener('pointerleave', to(0));
    }
    upload(i) {
      const m = this.media[i]; if (!m || !ready(m)) return false; const first = !this.tex[i];
      if (!first && !live(m)) return true;
      if (m.tagName === 'VIDEO' && !first && m.currentTime === m._t) return true;
      try {
        if (first) this.tex[i] = texture(true); const [w, h] = size(m), T = this.tex[i]; gl.bindTexture(gl.TEXTURE_2D, T);
        if (T._w !== w || T._h !== h) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); T._w = w; T._h = h; } // fixed storage: some first video frames come in a format that cannot be mipmapped
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, m); gl.generateMipmap(gl.TEXTURE_2D); m._t = m.currentTime;
      } catch (e) { this.dead = true; this.box.classList.remove('gl-on'); this.box.classList.add('gl-dead'); return false; } // file:// blocks pixels: keep the HTML media
      return true;
    }
    draw(t) {
      if (this.dead) return; const r = this.box.getBoundingClientRect(); if (r.bottom < -60 || r.top > H + 60 || r.width < 2 || this.alpha <= 0) return;
      const a = this.from, b = this.to; gl.activeTexture(gl.TEXTURE0); /* unit 2 belongs to the flow texture */ if (!this.upload(a)) return; const two = this.mix > 0 && a !== b && this.upload(b);
      if (!this.ok) { this.ok = true; this.box.classList.add('gl-on'); }
      if (this.reveal <= 0) return;
      const u = plane.u, A = size(this.media[a]), B = two ? size(this.media[b]) : A;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex[a]); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.tex[two ? b : a]);
      gl.uniform4f(u.uRect, r.left, r.top, r.width, r.height); gl.uniform2f(u.uImg, A[0], A[1]); gl.uniform2f(u.uImgB, B[0], B[1]);
      gl.uniform1f(u.uReveal, this.reveal); gl.uniform1f(u.uMix, two ? this.mix : 0); gl.uniform1f(u.uHover, this.hover); gl.uniform1f(u.uZoom, this.zoom); gl.uniform1f(u.uAlpha, this.alpha);
      gl.uniform1f(u.uPar, this.par * ((r.top + r.height / 2) / H - 0.5)); gl.uniform1f(u.uCell, this.cell); gl.uniform1f(u.uBlocks, this.blocks * CONFIG.blocks); gl.uniform1f(u.uTilt, elastic ? this.tilt : 0); gl.uniform1i(u.uKind, this.kind === 'halftone' ? 1 : 0); gl.uniform1i(u.uMode, this.mode); gl.uniform1f(u.uDir, this.dir); gl.uniform1f(u.uPix, this.pix);
      gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0);
    }
  }
  const planes = $$('[data-gl]').map((b) => new Plane(b));

  const rings = [], trail = elastic || mo === 'scan' || mix, zone = mix ? $('.hero, .p-hero, .l-hero') : null; let made = false, floor = 1e9, idle = 0; // zone: the only place that lights up
  function stepFlow() {
    if ((!trail || (mix && !DC.T.cells)) && made) return; made = true;
    const sp = Math.hypot(P.vx, P.vy); if (zone) floor = zone.getBoundingClientRect().bottom;
    const on = P.on && sp > 0.5 && P.y < floor; if (on) idle = 0; else if (++idle > 140 && mix) return;
    if (on) {
      const n = Math.min(12, Math.ceil(sp / 14)), rad = 3.1, sx = clamp(P.vx / 26, -1, 1), sy = clamp(P.vy / 26, -1, 1), pw = clamp(sp / 34, 0.12, 1);
      for (let i = 0; i < n; i++) { const cx = (P.x - (P.vx * i) / n) / 24, cy = (P.y - (P.vy * i) / n) / 24;
        for (let y = Math.max(0, (cy - rad) | 0); y < Math.min(rows, cy + rad); y++) for (let x = Math.max(0, (cx - rad) | 0); x < Math.min(cols, cx + rad); x++) {
          const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / rad; if (d >= 1) continue; const k = (1 - d) * (1 - d) * 0.42, j = (y * cols + x) * 3;
          flow[j] = lerp(flow[j], sx, k); flow[j + 1] = lerp(flow[j + 1], sy, k); flow[j + 2] = Math.min(1, flow[j + 2] + pw * k * 0.75); } }
    }
    for (let i = rings.length; i--;) { const g = rings[i]; g.r += 1.1; g.p *= 0.955; if (g.p < 0.04) { rings.splice(i, 1); continue; }
      for (let y = Math.max(0, (g.y - g.r - 2) | 0); y < Math.min(rows, g.y + g.r + 2); y++) for (let x = Math.max(0, (g.x - g.r - 2) | 0); x < Math.min(cols, g.x + g.r + 2); x++) { const dx = x + 0.5 - g.x, dy = y + 0.5 - g.y, d = Math.hypot(dx, dy), k = 1 - Math.abs(d - g.r) / 1.4; if (k <= 0) continue; const j = (y * cols + x) * 3; flow[j] += (dx / d) * k * g.p * 0.6; flow[j + 1] += (dy / d) * k * g.p * 0.6; flow[j + 2] = Math.max(flow[j + 2], k * g.p); } }
    for (let i = 0, j = 0, l = cols * rows; i < l; i++, j += 3) { flow[j] *= 0.93; flow[j + 1] *= 0.93; flow[j + 2] *= 0.945;
      bytes[i * 4] = clamp(flow[j] * 0.5 + 0.5, 0, 1) * 255; bytes[i * 4 + 1] = clamp(flow[j + 1] * 0.5 + 0.5, 0, 1) * 255; bytes[i * 4 + 2] = clamp(flow[j + 2], 0, 1) * 255; bytes[i * 4 + 3] = 255; }
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, flowTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cols, rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [k, val] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, val);
  }

  function frame(t) {
    if (document.hidden) return; stepFlow();
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    if (trail && CONFIG.trail > 0 && !(mix && (idle > 140 || floor <= 0 || !DC.T.cells))) { if (zone) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.max(0, H - floor) * dpr, W * dpr, H * dpr); } gl.useProgram(wake.p); gl.uniform1i(wake.u.uMode, mix ? 3 : MODE); gl.uniform1i(wake.u.uFlow, 2); gl.uniform2f(wake.u.uRes, W, H); gl.uniform2f(wake.u.uGrid, cols, rows); gl.uniform1f(wake.u.uDpr, dpr); gl.uniform1f(wake.u.uAmt, mix ? DC.T.cells : CONFIG.trail); gl.drawElements(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0); gl.disable(gl.SCISSOR_TEST); }
    gl.useProgram(plane.p); const u = plane.u; gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uTexB, 1); gl.uniform1i(u.uFlow, 2); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uTime, t); gl.uniform2f(u.uMouse, P.x, P.y); gl.uniform1f(u.uGap, DC.T ? DC.T.gap : 0.07); gl.uniform1f(u.uVel, elastic ? clamp(-DC.vel * 0.9 * CONFIG.bend, -70, 70) : 0);
    for (const p of planes) p.draw(t);
  }
  gsap.ticker.add(frame);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gsap.ticker.remove(frame); root.classList.remove('has-gl'); planes.forEach((p) => { p.dead = true; p.box.classList.remove('gl-on'); }); DC.gl.on = false; });
  root.classList.add('has-gl');
  DC.gl = { on: true, planes, plane: (el) => (el && el._plane && !el._plane.dead ? el._plane : null), shock(x, y, p) { if (elastic) rings.push({ x: x / 24, y: y / 24, r: 0.5, p: p || 1 }); } };
  addEventListener('pointerdown', (e) => DC.gl.shock(e.clientX, e.clientY, 0.95));
})();
