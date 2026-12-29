/* The five projects. Fills project.html for ?p=<id> before the pictures are drawn.
   media: a file in assets/img or assets/video, or "scene:<name>[:zoom[:seconds offset]]" for a drawn mockup. */
(function () {
  const P = window.PROJECTS = {
    nina: { name: 'NINA', client: 'NINA HAIR SALON', title: 'Japanese hair salon web design and development', services: ['Web Design', 'Website Development', 'SEO Optimization'], cover: 'nina-loop.mp4', alt: 'NINA hair salon', shots: ['nina-film-21.webp', 'nina-first-cut.webp', 'nina-tools-in-focus.webp', 'nina-film-5.webp', 'nina-product-shelf.webp', 'nina-storefront.webp', 'nina-film-17.webp'] },
    macs: { name: 'Mac’s heating', client: 'MAC’S HEATING', title: 'Heating company website design and development', services: ['Website Design', 'Webflow Development'], cover: 'scene:macs', alt: 'Mac’s Heating mockup', shots: ['scene:macs:.9:3', 'scene:macs:1.9:6', 'scene:macs:.35:9', 'scene:macs:.05:12', 'scene:macs:.7:15', 'scene:macs:2.6:18', 'scene:macs:.2:21'] },
    anvui: { name: 'anvui transport', client: 'ANVUI TRANSPORT', title: 'Bus booking landing page design', services: ['Landing Page Design'], cover: 'scene:anvui', alt: 'Anvui Transport mockup', shots: ['scene:anvui:.45:3', 'scene:anvui:1.2:6', 'scene:anvui:.2:9', 'scene:anvui:.05:12', 'scene:anvui:.7:15', 'scene:anvui:1.7:18', 'scene:anvui:.3:21'] },
    mseller: { name: 'mSeller', client: 'MSELLER', title: 'Sales management app for small F&B shops', services: ['UI/UX'], cover: 'mseller.webp', alt: 'mSeller app', shots: ['mseller-hand.webp', 'mseller-table.webp', 'mseller-qr.webp', 'mseller-grass.webp', 'mseller.webp', 'mseller-table.webp', 'mseller-hand.webp'] },
    winni: { name: 'winni', client: 'WINNI', title: 'Flower, cake and gift shopping app', services: ['UI UX'], cover: 'winni.webp', alt: 'Winni app', shots: ['winni-screens.webp', 'winni-tulips.webp', 'winni-wireframes.webp', 'winni-checkout.webp', 'winni-couple.webp', 'winni-details.webp', 'winni.webp'] }
  };
  if (document.body.dataset.page !== 'project') return;
  const { $, $$ } = DC, order = Object.keys(P), id = P[new URLSearchParams(location.search).get('p')] ? new URLSearchParams(location.search).get('p') : 'nina', p = P[id], next = order[(order.indexOf(id) + 1) % order.length];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  function media(box, src, alt, eager) { // turns a source into a [data-gl] box
    if (src.startsWith('scene:')) { const [, n, z, off] = src.split(':'); box.dataset.gl = 'scene'; box.dataset.scene = n; if (z) box.dataset.zoom = z; box.innerHTML = `<canvas width="1278" height="846" role="img" aria-label="${esc(alt)}"${off ? ` data-off="${off}"` : ''}></canvas>`; }
    else if (src.endsWith('.mp4')) { box.dataset.gl = 'video'; box.innerHTML = `<video src="assets/video/${src}" poster="assets/img/nina.webp" muted loop playsinline preload="auto" aria-label="${esc(alt)}"></video>`; }
    else { box.dataset.gl = 'img'; box.innerHTML = `<img src="assets/img/${src}" alt="${esc(alt)}"${eager ? '' : ' decoding="async"'}>`; }
  }
  DC.project = { id, p, next };
  document.title = p.name + ' - Dylan Craft'; $('[data-p="client"]').textContent = p.client; $('[data-p="title"]').textContent = p.title;
  $('[data-p="services"]').innerHTML = p.services.map((s) => `<span>${esc(s)}</span>`).join('');
  const cv = document.createElement('div'); cv.className = 'p-cover__m'; $('[data-cover]').append(cv); media(cv, p.cover, p.alt, true);
  $$('[data-shot]').forEach((s) => { const m = document.createElement('div'); m.className = 'shot__m'; m.dataset.reveal = ''; s.append(m); media(m, p.shots[+s.dataset.shot], p.alt + ', picture ' + (+s.dataset.shot + 1)); });
  const n = P[next], a = $('[data-next]'); a.href = 'project.html?p=' + next; a.dataset.card = next; $('[data-next-t]').textContent = n.name; const nb = document.createElement('span'); nb.className = 'p-next__m'; $('[data-next-box]').append(nb); media(nb, n.cover, n.alt);
})();
