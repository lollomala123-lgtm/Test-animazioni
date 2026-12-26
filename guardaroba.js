// Negozio di impermeabili: sull'asta pendono di profilo e si urtano come capi veri. Tocchi quello che vuoi e viene avanti. Da lì ne aggiungi altri, ognuno con la sua taglia e il suo colore. Tocchi fuori e torna tutto al suo posto.
import * as T from './lib/three.module.min.js';
import { std, fis, mesh, tondo, spesso, scritta, tela, lerp, lim, dolce } from './attrezzi.js';

const CAPI = [
  { n: 'Riga', d: 'righe corallo', p: 66, bot: '#c23a26', f: (x, w, h, k) => { const n = k ? 9 : 11; x.fillStyle = '#fff1e6'; x.fillRect(0, 0, w, h); x.fillStyle = '#ee6a52'; for (let i = 0; i < n; i++) x.fillRect(0, i * h / n, w, h / n / 2); } },
  { n: 'Limone', d: 'tinta unita, lucido', p: 64, bot: '#8a5a00', f: (x, w, h) => { x.fillStyle = '#ffc91f'; x.fillRect(0, 0, w, h); } },
  { n: 'Onda', d: 'onde sul blu', p: 72, bot: '#ffd21f', f: (x, w, h, k) => { const n = k ? 7 : 8; x.fillStyle = '#1746d8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a9d4ff'; x.lineWidth = k ? 13 : 24; for (let i = 0; i < n; i++) { x.beginPath(); for (let a = 0; a <= w; a += 4) x.lineTo(a, h / n * (i + 0.5) + Math.sin(a / w * Math.PI * (k ? 6 : 18)) * h / n * 0.2); x.stroke(); } } },
  { n: 'Lune', d: 'lune gialle sul verde', p: 68, bot: '#ffd86b', f: (x, w, h, k) => { const na = k ? 5 : 13, nb = k ? 6 : 7, rx = k ? 24 : 19, ry = k ? 24 : 40; x.fillStyle = '#0c6b45'; x.fillRect(0, 0, w, h); for (let a = 0; a < na; a++) for (let b = 0; b < nb; b++) { const px = (a + 0.25 + (b % 2) * 0.5) * w / na, py = (b + 0.5) * h / nb; x.fillStyle = '#ffd86b'; x.beginPath(); x.ellipse(px, py, rx, ry, 0, 0, 7); x.fill(); x.fillStyle = '#0c6b45'; x.beginPath(); x.ellipse(px + rx * 0.5, py - ry * 0.3, rx * 0.82, ry * 0.82, 0, 0, 7); x.fill(); } } },
  { n: 'Ciliegia', d: 'tinta unita, lucido', p: 64, bot: '#ffe3c7', f: (x, w, h) => { x.fillStyle = '#c8122f'; x.fillRect(0, 0, w, h); } }
], TAGLIE = ['XS', 'S', 'M', 'L'];

/* ---------- Il capo, costruito a sezioni ---------- */
const liscia = (P, t) => { const n = P.length - 1, x = t * n, i = Math.min(n - 1, Math.floor(x)), u = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * u ** 3)); };
function superficie(A, B, f) { const p = [], u = [], i = []; for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) { p.push(...f(a / A, b / B)); u.push(a / A, 1 - b / B); if (a < A && b < B) { const q = b * (A + 1) + a; i.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g; }
// Per ogni altezza: mezza larghezza, mezzo spessore, quota. In basso compaiono le pieghe.
const BUSTO = [[0.19, 0.17, 0.68], [0.37, 0.2, 0.62], [0.47, 0.235, 0.46], [0.49, 0.27, 0.2], [0.53, 0.29, -0.1], [0.6, 0.32, -0.45], [0.69, 0.355, -0.8], [0.74, 0.37, -1.02]];
const busto = (u, v) => { const [a, b, y] = liscia(BUSTO, v), t = -Math.PI / 2 - u * Math.PI * 2, c = Math.cos(t), s = -Math.sin(t), e = 0.86, k = v * v, f = 1 + k * (0.055 * Math.sin(t * 7 + 0.6) + 0.03 * Math.sin(t * 12 + 2)) + 0.012 * Math.sin(t * 5 + v * 9); return [Math.sign(c) * Math.abs(c) ** e * a * f, y + k * 0.025 * Math.sin(t * 7), -Math.sign(s) * Math.abs(s) ** e * b * f]; };
const manica = (l) => { const P = [[0.3, 0.5, 0, 0.17], [0.5, 0.44, 0.01, 0.2], [0.68, 0.16, 0.04, 0.205], [0.79, -0.18, 0.08, 0.195], [0.86, -0.46, 0.12, 0.17], [0.875, -0.54, 0.13, 0.14], [0.89, -0.62, 0.135, 0.145]]; return superficie(28, 26, (u, v) => { const [x, y, z, r] = liscia(P, v), q = liscia(P, Math.min(1, v + 0.02)), o = liscia(P, Math.max(0, v - 0.02)), dx = q[0] - o[0], dy = q[1] - o[1], d = Math.hypot(dx, dy) || 1, t = u * Math.PI * 2 * l, R = r * (1 + 0.035 * Math.sin(v * 30 + Math.cos(t) * 2)); return [l * (x + dy / d * Math.cos(t) * -R), y + dx / d * Math.cos(t) * R, z + Math.sin(t) * R * 0.95]; }); };
// Cappuccio aperto davanti: una cupola a cui manca lo spicchio del viso.
const cappuccio = superficie(36, 20, (u, v) => { const ap = 0.92, t = -Math.PI / 2 + ap + u * (Math.PI * 2 - ap * 2), f = v * Math.PI * 0.86, r = 0.37, x = Math.sin(f) * Math.cos(t), z = -Math.sin(f) * Math.sin(t) * -1, y = Math.cos(f); return [x * r * 1.02, 0.86 + y * r * 0.8 + (z < 0 ? z * 0.05 : 0), z * -1 * r * 0.86 - 0.05]; });

// Il cappuccio pende un po' all'indietro: così il gancio esce dall'apertura e non buca la stoffa.
const cap = (m) => { const g = new T.Group(); g.position.set(0, 0.62, -0.02); g.rotation.x = -0.42; g.add(mesh(cappuccio, m, { p: [0, -0.62, 0] })); return g; };

/* ---------- Stoffa ---------- */
// La spalla sta sulla gruccia, il resto segue in ritardo: l'orlo si piega, il busto si avvita, le maniche dondolano per conto loro, le pieghe corrono verso il basso.
const STOFFA = `uniform vec2 dir;uniform float bf,tw,ar,ag,fl,tp;attribute float lato;
vec3 piega(vec3 p){
  float d=clamp((.55-p.y)/1.57,0.,1.),d2=d*d,su=clamp((p.y-.6)/.6,0.,1.),th=atan(p.z*1.8,p.x);vec3 q=p;
  float gr=sin(th*6.+p.y*1.7+sin(p.y*2.3+tp*.7)*.8)*.5+sin(th*11.-p.y*3.1+tp*.45)*.3;
  float cor=sin(p.y*4.6+tp*5.2+sin(th*2.)*1.3)*.6+sin(p.y*7.3+tp*6.7+th*3.)*.4;
  float r=1.+d2*(.05*gr*(1.-abs(lato)*.6)+fl)+(.012+ag*.085)*cor*d*(1.-.35*abs(lato));q.x*=r;q.z*=r;q.y+=d2*(gr*.022+fl*.5-abs(bf)*.09);
  float a=tw*(d*.35+d2*.65)-tw*su*.12;float c=cos(a),s=sin(a);q.xz=vec2(c*q.x+s*q.z,-s*q.x+c*q.z);
  vec3 w=vec3(dir.x,0.,dir.y);q+=w*bf*d2;q-=w*bf*su*.12;
  float e=clamp((.45-p.y)/1.05,0.,1.)*abs(lato);e=pow(e,1.35);vec3 o=w*ar*e;o.x=lato*max(o.x*lato+fl*1.6*e,-.05*e);q+=o;q.y+=(abs(ar)*.1+fl*.5)*e;return q;}\n`;
const morbida = (mat, uni, tipo) => { mat.onBeforeCompile = (h) => {
  Object.assign(h.uniforms, uni); h.vertexShader = STOFFA + 'varying float vY;\n' + (tipo === 'ombra' ? h.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=piega(position);vY=position.y;') : h.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 nb=normalize(normal),t1=normalize(abs(nb.y)<.9?cross(nb,vec3(0.,1.,0.)):cross(nb,vec3(1.,0.,0.))),t2=cross(nb,t1),q0=piega(position),objectNormal=normalize(cross(piega(position+t1*.012)-q0,piega(position+t2*.012)-q0));').replace('#include <begin_vertex>', 'vec3 transformed=q0;vY=position.y;'));
  // Il colore nuovo scende dall'alto come una tinta che si versa.
  if (tipo !== 'ombra') h.fragmentShader = 'varying float vY;uniform sampler2D map2;uniform float versa,velo;\n' + h.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n' + (tipo === 'stoffa' ? 'diffuseColor=mix(diffuseColor,texture2D(map2,vMapUv),smoothstep(-.05,.05,vY-mix(1.4,-1.35,versa)+.05*sin(vMapUv.x*25.)));' : '') + 'diffuseColor.rgb*=velo;');
}; mat.customProgramCacheKey = () => 'capo-' + tipo; return mat; };

function capo(c, i, mod) {
  const m = new T.Group(), map = mod ? mod.mat[0].map : tela(1024, 1024, (x, w, h) => { c.f(x, w, h); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(w / 2 - 26, 0, 3, h); x.fillRect(w / 2 + 24, 0, 3, h); x.fillRect(0, h - 26, w, 3); }), man = mod ? mod.mat[1].map : tela(512, 512, (x, w, h) => { c.f(x, w, h, true); x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(0, h - 78, w, 4); });
  const grinze = mod ? mod.mat[0].bumpMap : tela(256, 256, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 240; k++) { const v = Math.random() > 0.5 ? 255 : 0; x.strokeStyle = `rgba(${v},${v},${v},.10)`; x.lineWidth = 2 + Math.random() * 7; x.beginPath(); const a = Math.random() * 256, b = Math.random() * 256; x.moveTo(a, b); x.quadraticCurveTo(a + Math.random() * 70 - 35, b + 24, a + Math.random() * 40 - 20, b + 30 + Math.random() * 50); x.stroke(); } }); grinze.colorSpace = T.NoColorSpace; grinze.wrapS = grinze.wrapT = T.RepeatWrapping; grinze.repeat.set(2, 2);
  const lucido = c.d.includes('lucido'), tes = (t) => fis({ map: t, side: T.DoubleSide, roughness: lucido ? 0.5 : 0.68, clearcoat: lucido ? 0.55 : 0.18, clearcoatRoughness: lucido ? 0.3 : 0.45, bumpMap: grinze, bumpScale: 3.2, envMapIntensity: lucido ? 1.2 : 0.95 }), mat = [tes(map), tes(man)];
  if (!mod) m.add(mesh(superficie(84, 44, (u, v) => busto(u + 0.5, v)), mat[0]), Object.assign(mesh(manica(1), mat[1]), { lato: 1 }), Object.assign(mesh(manica(-1), mat[1]), { lato: -1 }), cap(mat[1]));
  const bott = fis({ color: c.bot, roughness: 0.25, clearcoat: 1 }), legno = std({ color: '#3a2016', roughness: 0.4 }), davanti = (x, v) => { const y = liscia(BUSTO, v); return [x, y[2], y[1] * Math.sqrt(Math.max(0, 1 - (x / y[0]) ** 2)) ** 0.86 + 0.008]; };
  if (!mod) for (const v of [0.24, 0.41, 0.58, 0.75]) m.add(mesh(new T.CylinderGeometry(0.034, 0.034, 0.03, 20), bott, { p: davanti(0, v), r: [Math.PI / 2, 0, 0] })); if (!mod) for (const l of [-1, 1]) { const [x, y, z] = davanti(l * 0.31, 0.68); m.add(mesh(spesso(tondo(0.25, 0.075, 0.03), 0.02, 0.012), mat[1], { p: [x, y, z - 0.015], r: [0.1, l * 0.42, 0] })); }
  // Tutti i pezzi di stoffa nello stesso spazio, così si deformano insieme: i bottoni restano cuciti e le tasche pure.
  const uni = { dir: { value: new T.Vector2(1, 0) }, bf: { value: 0 }, tw: { value: 0 }, ar: { value: 0 }, ag: { value: 0 }, fl: { value: 0 }, tp: { value: i * 1.7 }, map2: { value: null }, versa: { value: 0 }, velo: { value: 1 } }, uniM = { ...uni, map2: { value: null } }, buio = morbida(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), uni, 'ombra'); morbida(mat[0], uni, 'stoffa'); morbida(mat[1], uniM, 'stoffa'); morbida(bott, uni, 'bottone'); uni.map2.value = map; uniM.map2.value = man;
  m.updateMatrixWorld(true); const pezzi = []; m.traverse((q) => q.isMesh && pezzi.push(q)); m.clear(); if (mod) for (const [G, k] of mod.geo) { const w = mesh(G, [...mat, bott][k]); w.customDepthMaterial = buio; w.frustumCulled = false; m.add(w); } const geo = []; for (const q of pezzi) { const G = q.geometry.clone().applyMatrix4(q.matrixWorld); G.setAttribute('lato', new T.Float32BufferAttribute(new Float32Array(G.attributes.position.count).fill(q.lato || 0), 1)); const w = mesh(G, q.material); w.customDepthMaterial = buio; w.frustumCulled = false; m.add(w); geo.push([G, [...mat, bott].indexOf(q.material)]); }
  const gan = new T.CatmullRomCurve3([[0, 0.6, 0], [0, 1.2, 0], [0.09, 1.31, 0], [0.01, 1.43, 0], [-0.1, 1.35, 0]].map((v) => new T.Vector3(...v))); m.add(mesh(new T.TubeGeometry(gan, 30, 0.018, 8), std({ color: '#2a1811', metalness: 0.6, roughness: 0.35 })), mesh(new T.CapsuleGeometry(0.035, 0.7, 6, 14), legno, { p: [0, 0.57, 0], r: [0, 0, Math.PI / 2] }));
  m.position.y = -1.4; const p = new T.Group(), ry = new T.Group(); ry.add(m); p.add(ry); return { p, ry, c, i, mat, a: 0, v: 0, g: 1.2, vg: 0, x: 0, y: 0, z: 0, s: 0.7, m, uni, uniM, bott, geo: mod ? mod.geo : geo };
}

export function guardaroba(st, amb) {
  const g = new T.Group(), Y = 2.05, asta = new T.Group(), met = std({ color: '#3a2016', roughness: 0.4 }); for (const y of [0, 0.075]) asta.add(mesh(new T.CylinderGeometry(0.02, 0.02, 3.5, 14), met, { p: [0, Y + y, 0], r: [0, 0, Math.PI / 2] })); for (const x of [-1.75, 1.75]) asta.add(mesh(new T.BoxGeometry(0.07, 0.26, 0.09), met, { p: [x, Y + 0.03, 0] })); g.add(asta);
  const V = CAPI.map((c, i) => { const o = capo(c, i); g.add(o.p); return o; });
  const cart = new T.Group(), prezzo = tela(200, 330), foglietto = mesh(spesso(tondo(0.32, 0.53, 0.04), 0.02, 0.005), [std({ map: prezzo, roughness: 0.6 }), std({ color: '#2a120c' })], { p: [0, -0.62, 0] }); cart.add(foglietto, mesh(new T.CylinderGeometry(0.006, 0.006, 0.36, 6), met, { p: [0, -0.18, 0] })); g.add(cart);
  // FILA: scala, distanza e spessore di un capo appeso. La distanza è sempre un po' più dello spessore.
  const S0 = 0.72, GAP = 0.65, SPES = 0.86, LUN = 2.42, PROF = -1.36, Z0 = 0.82, MAX = 6, MIS = [0.86, 0.93, 1, 1.08], n = V.length, mezzo = (n - 1) / 2, S = (x) => { x = lim(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  // Copie: stesse forme, stoffa propria. Restano nascoste finché non aumenti il numero.
  const E = Array.from({ length: 7 }, (_, j) => { const o = capo(CAPI[1], 1, V[1]); o.i = 9 + j; o.p.visible = false; g.add(o.p); return o; }), TEX = V.map((o) => o.mat.map((m) => m.map)), LUC = CAPI.map((c) => c.d.includes('lucido')), BOT = CAPI.map((c) => new T.Color(c.bot));
  const tinta = CAPI.map((c) => { const x = tela(300, 300, (x, w, h) => c.f(x, w, h, true)), d = document.createElement('canvas'); d.width = d.height = 96; d.getContext('2d').drawImage(x.image, 30, 30, 200, 200, 0, 0, 96, 96); x.dispose(); return d.toDataURL(); });
  const vesti = (o, c) => { o.mat.forEach((m, j) => { m.map = TEX[c][j]; }); o.uni.map2.value = TEX[c][0]; o.uniM.map2.value = TEX[c][1]; o.uni.versa.value = 0; o.bott.color.copy(BOT[c]); o.c0 = o.col = c; };
  let set = [], sel = 0, aperto = false, lista = false, borsa = [], volo = null, pend = 0, vp = 0, tagO = 0, mostrato = -1, coda = -1, mano = null, toccato = null, su2 = 0;
  // w: 0 appeso, 1 davanti a te. Tutto il percorso dipende solo da w, quindi andata e ritorno sono lo stesso gesto e si può cambiare idea a metà.
  const riposa = (o) => Object.assign(o, { st: 'fila', cresce: 1, w: 0, vw: 0, alto: 0, vh: 0, r: 0, vr: 0, rt: 0, b: 0, vb: 0, tw: 0, vt: 0, ar: 0, va: 0, ag: 0, sx: (o.i - mezzo) * GAP, g: PROF, og: PROF, x: (o.i - mezzo) * GAP, gira: 0, vgira: 0, tg: 2, ms: 1, vm: 0, av: 0, gx: -0.12, gy: 1.78, gs: 0.98, vgx: 0, vgy: 0, vgs: 0, riga: 0, salto: 0, corsia: 0, a: 0, v: 0, vg: 0 });
  V.forEach((o, i) => { riposa(o); vesti(o, i); }); E.forEach((o) => { riposa(o); o.cresce = 0; o.st = 'fuori'; });
  // Dove stanno, da uno a sei: una riga fino a tre, poi due righe.
  const posti = (q) => { const co = amb.corto(), f = 1 - co * 0.55; if (q === 1) return [[-0.12, 1.78 - co, 0.98 - co * 0.3, 0]]; if (q === 2) return [-0.77, 0.77].map((x) => [x, 1 - co * 0.2, 0.62 * f, 0]); const s = (q === 4 ? 0.47 : 0.445) * f, su = q > 4 ? 0.98 - co * 0.2 : q > 3 ? 1.06 - co * 0.2 : 0.9 - co * 0.2, r1 = q === 4 ? 2 : 3, riga = (m, r) => Array.from({ length: m }, (_, j) => [(j - (m - 1) / 2) * (m === 2 && q === 4 ? 1.36 : 1.08), su - r * 1.3 * f, s, r]); return q === 3 ? riga(3, 0) : [...riga(r1, 0), ...riga(q - r1, 1)]; };
  const disponi = (o, j, subito) => { const [x, y, s, r] = posti(set.length)[j]; o.meta = { x, y, s }; if (subito) Object.assign(o, { gx: x, gy: y, gs: s, vgx: 0, vgy: 0, vgs: 0, riga: r }); else if (r !== o.riga) { o.riga = r; if (o.salto < 0.05) { o.salto = 1; o.corsia = set.some((p) => p !== o && p.salto > 0.05 && p.corsia === 0) ? 1 : 0; } else if (o.salto < 0.72) o.salto = 0.72; } }, disponiTutti = () => set.forEach((o, j) => disponi(o, j));
  const scriviPrezzo = () => { const c = set.length ? set[sel].col : mostrato; if (mostrato === c || c < 0) return; mostrato = c; const x = prezzo.x; x.fillStyle = '#2a120c'; x.fillRect(0, 0, 200, 330); x.fillStyle = '#ee4f80'; x.beginPath(); x.arc(100, 36, 13, 0, 7); x.fill(); x.save(); x.translate(128, 190); x.rotate(-Math.PI / 2); scritta(x, CAPI[c].p + ' €', 0, 0, 82, '#ffc91f', 'center'); x.restore(); prezzo.needsUpdate = true; };
  const quantiB = () => borsa.reduce((s, b) => s + b.n, 0), sacca = () => `<button class="sacca${quantiB() ? ' si' : ''}" data-a="sacca"${quantiB() ? '' : ' disabled'}>Borsa ${quantiB()}</button>`;
  const ui = () => {
    if (lista) return amb.pannello(`<div class="cassa elenco"><button class="chiudi2" data-a="sacca">Chiudi</button><b class="ev">La tua borsa</b>${borsa.map((b, i) => `<div class="r"><i style="background-image:url(${tinta[b.i]})"></i><span class="cosa">${CAPI[b.i].n}, ${TAGLIE[b.t]}<small>${CAPI[b.i].p * b.n} €</small></span><span class="passo"><button data-a="b-${i}" aria-label="Uno in meno">−</button><output>${b.n}</output><button data-a="b+${i}" aria-label="Uno in più">+</button></span></div>`).join('')}<div class="r"><span>Totale</span><span class="tot">${borsa.reduce((s, b) => s + b.n * CAPI[b.i].p, 0)} €</span></div></div>`);
    if (!aperto) return amb.pannello(`<div class="fila"><div><b>Impermeabili</b><span>tocca per aprire, trascina per girare</span></div>${sacca()}</div>`);
    const o = set[sel], c = CAPI[o.col], q = set.length; amb.pannello(`<div class="capo"><div class="fila"><div><b>${c.n}</b><span>${q > 1 ? `${sel + 1} di ${q}, ` : ''}${c.p} €</span></div>${sacca()}<button class="contorno" data-a="asta">Torna all'asta</button></div><div class="colori" role="group" aria-label="Colore">${CAPI.map((k, i) => `<button data-a="c${i}" aria-label="${k.n}" aria-pressed="${i === o.col}"><i style="background-image:url(${tinta[i]})"></i></button>`).join('')}</div><div class="taglie" role="group" aria-label="Taglia">${TAGLIE.map((t, i) => `<button data-a="t${i}" aria-pressed="${i === o.tg}">${t}</button>`).join('')}</div><div class="fila"><span class="passo chiaro2"><button data-a="meno" aria-label="Uno in meno"${q < 2 ? ' disabled' : ''}>−</button><output aria-label="Quantità">${q}</output><button data-a="piu" aria-label="Uno in più"${q >= MAX ? ' disabled' : ''}>+</button></span><button class="paga" data-a="borsa">In borsa, ${set.reduce((s, o) => s + CAPI[o.col].p, 0)} €</button></div></div>`);
  };
  const apri = (i) => { if (V.some((o) => o.w > 0.001 && o.i !== i)) { coda = i; return; } const o = V[i]; set = [o]; sel = 0; aperto = true; Object.assign(o, { st: 'mostra', gira: 0, vgira: 0, tg: 2, col: i }); disponi(o, 0, true); navigator.vibrate?.(8); ui(); };
  const chiudi = () => { if (!aperto || volo) return; aperto = false; const o = set[0]; set.slice(1).forEach((e) => { e.st = 'svanisce'; }); set = [o]; sel = 0; o.vgira = 0; o.gira -= Math.round((o.gira - PROF) / (Math.PI * 2)) * Math.PI * 2; o.col = o.i; ui(); };
  const aggiungi = () => { const e = E.find((o) => o.st === 'fuori'), m = set[sel]; if (!e || set.length >= MAX) return; riposa(e); vesti(e, m.col); Object.assign(e, { st: 'mostra', w: 1, cresce: -0.75, tg: m.tg, ms: MIS[m.tg], alto: 0.22, v: 1.1, g: 0, og: 0 }); set.push(e); disponiTutti(); disponi(e, set.length - 1, true); };
  const togli = () => { if (set.length < 2) return; const e = set.pop(); e.st = 'svanisce'; sel = Math.min(sel, set.length - 1); disponiTutti(); };
  const molla = (o, x, v, meta, w, z, dt) => { o[v] += ((meta - o[x]) * w * w - o[v] * 2 * z * w) * dt; o[x] += o[v] * dt; };
  // Spazio che serve tra due capi quando non sono paralleli.
  const serve = (g1, g2, s) => { const w = 0.98 * s, d = SPES * s / 2; let m = 9; for (const a of [g1, g2]) for (const [nx, nz] of [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]]) { const p = (g) => w * Math.abs(Math.cos(g) * nx - Math.sin(g) * nz) + d * Math.abs(Math.sin(g) * nx + Math.cos(g) * nz); m = Math.min(m, (p(g1) + p(g2)) / Math.max(1e-3, Math.abs(nx))); } return m; };
  const sotto = (q, L = V) => L.filter((o) => amb.colpito(o.p)).sort((a, b) => b.z - a.z || Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0];
  const orlo = (o) => o.x + LUN * o.s * o.a + o.s * o.b;
  // Se due capi vicini si toccano, prima cede la stoffa, poi si spostano.
  const urto = (a, b, D) => { const m = D - orlo(b) + orlo(a); if (m <= 0) return; a.b -= m * 0.3 / a.s; b.b += m * 0.3 / b.s; a.a -= m * 0.2 / (LUN * a.s); b.a += m * 0.2 / (LUN * b.s); if (a.v > b.v) { const x = a.v; a.v = lerp(a.v, b.v, 0.6); b.v = lerp(b.v, x, 0.6); } if (a.vb > b.vb) { const x = (a.vb + b.vb) / 2; a.vb = b.vb = x; } };
  const seleziona = (o) => { const j = set.indexOf(o); if (j < 0 || j === sel) return; sel = j; o.v += 0.5; navigator.vibrate?.(6); ui(); };
  return { g, V, E, apri, gruppo: () => set, colore: () => "#f3d3c4", chiaro: () => true, palco: () => aperto ? 0.32 : 0, entra: () => { aperto = lista = false; volo = mano = toccato = null; coda = -1; set = []; sel = 0; su2 = 0; V.forEach((o, i) => { riposa(o); vesti(o, i); o.v = 1.6; }); E.forEach((o) => { o.st = 'fuori'; o.cresce = 0; }); ui(); },
    clic(a) {
      if (a === 'sacca') { lista = !lista && quantiB() > 0; return ui(); } if (a[0] === 'b' && (a[1] === '+' || a[1] === '-')) { const b = borsa[+a.slice(2)]; b.n += a[1] === '+' ? 1 : -1; if (b.n < 1) borsa.splice(borsa.indexOf(b), 1); if (!borsa.length) lista = false; return ui(); }
      if (a === 'asta') return chiudi(); if (!aperto || volo) return; const o = set[sel];
      if (a[0] === 't') { if (o.tg !== +a[1]) { o.tg = +a[1]; o.v += 0.7; } } else if (a[0] === 'c') { if (o.col !== +a[1]) { o.col = +a[1]; o.v -= 0.6; } } else if (a === 'piu') aggiungi(); else if (a === 'meno') togli();
      else if (a === 'borsa' && set[0].w > 0.9) { volo = { t: 0 }; set.forEach((p, j) => { p.via = -j * 0.13; p.corsia = j; }); navigator.vibrate?.(14); return; }
      ui();
    },
    giu: (q) => { mano = toccato = null; if (aperto) { toccato = sotto(q, set) || null; for (const o of set) if (o === toccato) o.vgira = 0; } else { mano = sotto(q) || null; if (mano && mano.w > 0) mano = null; } },
    muovi: (q, d, tot) => {
      if (aperto) { const o = toccato || (set.length === 1 ? set[0] : null); if (!o || volo) return; toccato = o; seleziona(o); const f = 1.9 / Math.sqrt(o.gs); o.gira += d.x * f; o.v += d.x * 0.7; return; }
      // Il dito su un capo appeso lo gira un poco, con una resistenza che cresce; sul vuoto spazzola tutta la fila.
      if (mano) { mano.rt = 0.62 * Math.tanh(tot.x * 1.5 / 0.62); mano.v += d.x * 0.9; return; } if (V.some((o) => o.w > 0)) return; for (const o of V) if (Math.abs(o.x - q.x) < 0.5 && q.y < 1.6 && q.y > -0.9) o.v += d.x * 3.2;
    },
    su: (q, tocco, vel) => {
      if (mano) { mano.rt = 0; mano = null; } const T0 = toccato; toccato = null; if (!tocco) { if (aperto && T0) T0.vgira = lim(vel.x * 1.9 / Math.sqrt(T0.gs), -12, 12); return; }
      if (lista) { lista = false; ui(); return; }
      if (aperto) { if (volo) return; if (!T0) { if (set[0].w > 0.5) chiudi(); } else if (set.indexOf(T0) !== sel) seleziona(T0); else T0.vgira = Math.PI * 1.8; return; }
      const o = sotto(q); if (o) apri(o.i);
    },
    tick(dt, t) {
      if (coda >= 0 && !aperto && V.every((o) => o.st === 'fila')) { const c = coda; coda = -1; apri(c); }
      scriviPrezzo(); const q = Math.min(1, dt * 7), co = amb.corto(), piu = aperto && set.length > 1, tutti = [...V, ...E.filter((o) => o.st !== 'fuori')];
      for (const o of V) if (o.st === 'mostra') { const m = aperto && o === set[0] ? 1 : 0; molla(o, 'w', 'vw', m, 6.4, 1, dt); if (m === 0 && o.w < 0.0004) { o.st = 'fila'; o.w = o.vw = 0; } else if (m && o.w > 0.9995) { o.w = 1; o.vw = 0; } }
      su2 = lerp(su2, piu ? 1 : 0, Math.min(1, dt * 5)); const wm = Math.max(...V.map((o) => o.w)), k = S((wm - 0.36) / 0.64);
      const fS = lerp(S0, 0.33, k), fG = lerp(GAP, 0.305, k), fY = lerp(1.35 - co * 0.4, 2.2 - co + su2 * 2, k), fZ = lerp(Z0, 0.16, k), sc = lerp(1, 0.52, k); asta.position.set(0, fY - Y * sc, fZ); asta.scale.setScalar(sc);
      // Chi viene girato si fa largo: i vicini si voltano un po' con lui e si scostano quanto basta.
      for (const o of V) { let m = 0; for (const p of V) if (p.rt) m = p.rt * (p === o ? 1 : 0.5 ** Math.abs(p.i - o.i)); molla(o, 'r', 'vr', m, o === mano ? 13 : wm > 0 ? 15 : 8, o === mano || wm > 0 ? 1 : 0.5, dt); }
      const X = V.map((o) => (o.i - mezzo) * GAP), perno = mano ? mano.i : -1; for (let r = 0; r < 8; r++) for (let j = 1; j < n; j++) { const m = serve(PROF + V[j - 1].r, PROF + V[j].r, S0) + 0.012 - (X[j] - X[j - 1]); if (m > 0) { if (j - 1 === perno) X[j] += m; else if (j === perno) X[j - 1] -= m; else { X[j] += m / 2; X[j - 1] -= m / 2; } } }
      const rientro = V.some((o) => o.w > 0 && o.w < 0.6);
      for (const o of tutti) {
        const ox = o.x, g0 = o.og; let ex = 0;
        // Colore: quando la tinta è arrivata in fondo diventa quella vera; se nel frattempo ne hai scelta un'altra, riparte.
        const u = o.uni; if (o.c0 !== o.col || u.versa.value > 0) { if (!u.versa.value) { o.c1 = o.col; u.map2.value = TEX[o.c1][0]; o.uniM.map2.value = TEX[o.c1][1]; } u.versa.value = Math.min(1, u.versa.value + dt / 0.6); o.bott.color.copy(BOT[o.c0]).lerp(BOT[o.c1], S(u.versa.value * 1.6 - 0.5)); if (u.versa.value === 1) { const c = o.col; vesti(o, o.c1); o.col = c; } }
        const luc = LUC[o.col] ? 1 : 0; for (const m of o.mat) { m.roughness = lerp(m.roughness, luc ? 0.5 : 0.68, q); m.clearcoat = lerp(m.clearcoat, luc ? 0.55 : 0.18, q); m.envMapIntensity = lerp(m.envMapIntensity, luc ? 1.2 : 0.95, q); }
        molla(o, 'ms', 'vm', MIS[o.tg], 10, 0.55, dt); const scelto = piu && set[sel] === o; o.av = lerp(o.av, scelto ? 1 : 0, q); u.velo.value = lerp(u.velo.value, piu && !scelto && o.st === 'mostra' ? 0.8 : 1, q);
        if (o !== toccato) { o.gira += o.vgira * dt; o.vgira *= Math.exp(-dt * 1.8); }
        if (o.st === 'svanisce') { o.cresce = Math.max(0, o.cresce - dt * 6.5); if (!o.cresce) { o.st = 'fuori'; o.p.visible = false; continue; } } else if (o.i > 8) o.cresce = Math.min(1, o.cresce + dt * 2.6);
        if (o.st === 'fila') { o.sx = lerp(o.sx, X[o.i], Math.min(1, dt * 22)); o.x = o.sx * fG / GAP; o.y = fY; o.z = fZ; o.s = fS; o.g = PROF + o.r; ex = k > 0 ? 0 : o.x - ox; }
        else {
          // Curva morbida: prima scivola fuori parallelo ai vicini, poi si gira e si sistema.
          if (o.meta) { const fr = o.salto ? 0.4 + 8.6 * S((1 - o.salto) * 4.5 - 0.3) : 7.5; molla(o, 'gx', 'vgx', o.meta.x, fr, 1, dt); molla(o, 'gy', 'vgy', o.meta.y, fr, 1, dt); molla(o, 'gs', 'vgs', o.meta.s, 7.5, 1, dt); } molla(o, 'alto', 'vh', 0, 5.6, 0.85, dt); o.salto = Math.max(0, o.salto - dt * 1.1);
          const w = o.w, f = 1 - w, m = S((w - 0.4) / 0.6), r = PROF + o.r, z = f * f * f * Z0 + 3 * f * f * w * 2.6 + 3 * f * w * w * 2.95 + w * w * w * 1.75, gd = o.i < 9 ? o.sx * fG / GAP + (z - Z0) * Math.cos(r) / -Math.sin(r) : 0;
          o.z = z + m * (o.av * 0.3 + S((1 - o.salto) * 4.2) * S(o.salto * 3.6) * (1 + o.corsia * 0.95)); o.x = lerp(gd, o.gx, m); o.y = lerp(1.35 - co * 0.4, o.gy, m) + o.alto; o.s = lerp(S0, o.gs * o.ms * (1 + o.av * 0.06), m) * (1 - lim(o.alto / 4, 0, 0.6)) * S(o.cresce); o.g = lerp(PROF + o.r * f, o.gira + Math.sin(t * 0.7 + o.i) * 0.07, m); ex = m > 0 ? o.x - ox : 0;
        }
        // Pendolo: lo spostamento laterale lo fa oscillare, la gravità lo riporta giù. L'orlo e le maniche inseguono con molle più lente.
        const v0 = o.v, sp = lim(ex, -0.12, 0.12); if (rientro) o.v *= Math.exp(-dt * 5); o.v -= sp * 1.7; o.v += (-24 * Math.sin(o.a) - 1.3 * o.v) * dt; o.v = lim(o.v, -2.6, 2.6); const l = piu ? 0.15 : aperto ? 0.3 : 0.4; o.a = lim(o.a + o.v * dt, -Math.max(l, Math.abs(o.a) * 0.96), Math.max(l, Math.abs(o.a) * 0.96));
        const dv = o.v - v0, vg = lim((o.g - g0) / Math.max(dt, 1e-3), -14, 14), ag = vg - (o.vg || 0); o.vg = vg; o.og = o.g; const quiete = rientro && o.st !== 'mostra' ? 4 : 0;
        o.vb += -dv * 1.7 - sp * 2.2 + (-46 * o.b - (4.2 + quiete) * o.vb) * dt; o.b = lim(o.b + o.vb * dt, -0.5, 0.5); o.vt += -ag * 0.62 + (-52 * o.tw - 4.6 * o.vt) * dt; o.tw = lim(o.tw + o.vt * dt, -0.85, 0.85); o.va += -dv * 1.5 - sp * 2.4 + (-30 * o.ar - (3 + quiete) * o.va) * dt; const la = piu ? 0.16 : 0.34; o.ar = lim(o.ar + o.va * dt, -la, la);
        o.ag = lerp(o.ag, lim(Math.abs(o.v) * 0.16 + Math.abs(vg) * 0.055 + Math.abs(o.vt) * 0.05 + Math.abs(o.vb) * 0.08 + (u.versa.value ? 0.25 : 0), 0, k > 0 && o.st !== 'fila' ? 0.8 : 0.35), Math.min(1, dt * 5));
      }
      const vic = V.filter((o) => o.st === 'fila' || o.w < 0.4), righe = piu ? [0, 1].map((r) => set.filter((o) => o.riga === r && !o.salto && o.cresce > 0.4 && o.w > 0.97).sort((a, b) => a.gx - b.gx)) : [];
      for (let r = 0; r < 6; r++) { for (let j = 1; j < vic.length; j++) { const a = vic[j - 1], b = vic[j], zd = (b.z - a.z) * 0.214; urto(a, b, Math.min(serve(a.g, b.g, fS), b.x - a.x - zd - 0.004) + zd); } for (const R of righe) for (let j = 1; j < R.length; j++) { const a = R[j - 1], b = R[j]; urto(a, b, Math.min(serve(a.g, b.g, (a.s + b.s) / 2) + 0.02, b.x - a.x - 0.004)); } }
      for (const o of tutti) { if (o.st === 'fuori') continue; o.p.visible = o.s > 0.01; o.p.position.set(o.x, o.y, o.z); o.p.rotation.set(0, 0, o.a); o.p.scale.setScalar(Math.max(o.s, 0.001)); o.ry.rotation.y = o.g; const u = o.uni; u.dir.value.set(Math.cos(o.g), Math.sin(o.g)); u.bf.value = o.b + Math.sin(t * 0.9 + (o.i < 9 ? o.i * 0.45 : 1)) * 0.014; u.tw.value = o.tw; u.ar.value = o.ar; u.ag.value = o.ag; u.fl.value = lim(o.vg * o.vg * 0.0032, 0, piu ? 0.05 : 0.13) * (o.st === 'fila' ? 0.2 : 1); u.tp.value += dt * (0.5 + o.ag * 1.6); }
      // In borsa: partono uno dopo l'altro, ognuno sulla sua corsia.
      if (volo) {
        let fine = true; for (const o of set) { o.via += dt; const u = dolce(lim(o.via / 0.62, 0, 1)); if (u < 1) fine = false; if (u <= 0) continue; o.p.position.set(lerp(o.x, 0.55, u), lerp(o.y, -1.9, u) + Math.sin(u * Math.PI) * 0.4, o.z + Math.sin(Math.min(1, u * 1.6) * 1.57) * (0.75 + o.corsia * 0.5)); o.p.scale.setScalar(o.s * (1 - u * 0.93)); o.ry.rotation.y = o.g + u * 6; o.uni.ag.value = u; o.uni.tw.value = -u * 0.8; if (u === 1) o.p.visible = false; }
        if (fine) { for (const o of set) { const b = borsa.find((b) => b.i === o.col && b.t === o.tg); if (b) b.n++; else borsa.push({ i: o.col, t: o.tg, n: 1 }); if (o.i > 8) { o.st = 'fuori'; o.cresce = 0; } } volo = null; const o = set[0]; set = [o]; sel = 0; disponi(o, 0, true); o.alto = 3; o.vh = 0; o.v = 1.2; o.gira = 0; ui(); }
      }
      const f0 = set[sel]; tagO = lerp(tagO, aperto && !volo && set[0].w > 0.55 ? 1 : 0, q); vp += (-34 * Math.sin(pend) - 1.6 * vp - (f0 ? f0.v : 0) * 2.2) * dt; pend += vp * dt; cart.visible = tagO > 0.02; cart.position.set(1.27, 1.95 - co + (1 - tagO) * 3, 1.3); cart.rotation.set(0, Math.sin(t) * 0.25, lim(pend, -0.5, 0.5)); cart.scale.setScalar(0.85);
    } };
}
