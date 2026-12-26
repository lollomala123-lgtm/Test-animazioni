// Carta vera: il calendario è una stoffa simulata punto per punto, la rivista una molla che segue il dito.
import * as T from './lib/three.module.min.js';
import { std, mesh, tondo, spesso, scritta, tela, lerp, lim } from './attrezzi.js';

/* ---------- Un foglio che si piega davvero ---------- */
// Griglia di punti legati tra loro. Le distanze restano uguali, quindi la carta si incurva ma non si allunga.
class Foglio {
  constructor(W, H, map, z) {
    const A = this.A = 10, B = this.B = 14, geo = new T.PlaneGeometry(W, H, A, B); this.p = geo.attributes.position; this.n = this.p.count; this.riposo = this.p.array.slice(); for (let i = 0; i < this.n; i++) this.riposo[i * 3 + 2] = z; this.p.array.set(this.riposo); this.v = this.p.array.slice(); this.z = z;
    this.m = mesh(geo, std({ map, side: T.DoubleSide, roughness: 0.9 })); this.m.frustumCulled = false; this.legami = []; const q = (a, b) => b * (A + 1) + a, lega = (i, j, k) => { const r = this.riposo; this.legami.push([i, j, Math.hypot(r[i * 3] - r[j * 3], r[i * 3 + 1] - r[j * 3 + 1]), k]); };
    for (let b = 0; b <= B; b++) for (let a = 0; a <= A; a++) { if (a < A) lega(q(a, b), q(a + 1, b), 1); if (b < B) lega(q(a, b), q(a, b + 1), 1); if (a < A && b < B) { lega(q(a, b), q(a + 1, b + 1), 0.7); lega(q(a + 1, b), q(a, b + 1), 0.7); } if (a < A - 1) lega(q(a, b), q(a + 2, b), 0.4); if (b < B - 1) lega(q(a, b), q(a, b + 2), 0.3); }
    this.cuciti = A + 1; this.lato = 1; this.resto = 0;
  }
  vicino(x, y) { let k = 0, m = 1e9; const a = this.p.array; for (let i = this.A + 1; i < this.n; i++) { const d = (a[i * 3] - x) ** 2 + (a[i * 3 + 1] - y) ** 2; if (d < m) { m = d; k = i; } } return k; }
  // Il dito prende un lembo, non un punto solo: la carta non fa la punta e non si accartoccia.
  lembo(i) { const r = this.riposo, l = []; for (let k = this.A + 1; k < this.n; k++) { const dx = r[k * 3] - r[i * 3], dy = r[k * 3 + 1] - r[i * 3 + 1], w = Math.exp(-(dx * dx + dy * dy) / 0.09); if (w > 0.05) l.push([k * 3, dx, dy, w]); } return l; }
  // Quanto è alto quello che c'è sotto: blocco, listello di legno, muro.
  suolo(x, y) { return Math.abs(x) < 1.26 && y > 1.22 && y < 1.6 ? 0.45 : Math.abs(x) < 1.18 && Math.abs(y) < 1.38 ? this.z : -0.12; }
  passo(dt, presa, aria = 0.985, casa = 0) {
    this.resto = Math.min(0.05, this.resto + dt); const a = this.p.array, v = this.v, r = this.riposo, A = this.A + 1, h = 1 / 90;
    while (this.resto >= h) {
      this.resto -= h; const fermo = (i) => i < A && (this.lato > 0 ? i : A - 1 - i) < this.cuciti;
      for (let i = 0; i < this.n; i++) { if (fermo(i)) continue; const k = i * 3; for (let c = 0; c < 3; c++) { const o = a[k + c], g = c === 1 ? -7 : c === 2 ? (this.cuciti ? -3.2 : 0) : 0; a[k + c] = o + (o - v[k + c]) * aria + g * h * h; v[k + c] = o; if (casa) { const s = (r[k + c] - a[k + c]) * casa; a[k + c] += s; v[k + c] += s * 0.8; } } }
      for (let g = 0; g < 9; g++) {
        for (const [i, j, l, s] of this.legami) { const x = i * 3, y = j * 3, dx = a[y] - a[x], dy = a[y + 1] - a[x + 1], dz = a[y + 2] - a[x + 2], d = Math.hypot(dx, dy, dz) || 1e-6, fi = fermo(i), fj = fermo(j), k = (d - l) / d * s * (fi || fj ? 1 : 0.5); if (!fi) { a[x] += dx * k; a[x + 1] += dy * k; a[x + 2] += dz * k; } if (!fj) { a[y] -= dx * k; a[y + 1] -= dy * k; a[y + 2] -= dz * k; } }
        for (let i = 0; i < A; i++) if (fermo(i)) for (let c = 0; c < 3; c++) a[i * 3 + c] = r[i * 3 + c];
        if (presa) for (const [k, dx, dy, w] of presa.l) { a[k] = lerp(a[k], presa.x + dx, w); a[k + 1] = lerp(a[k + 1], presa.y + dy, w); a[k + 2] = lerp(a[k + 2], presa.z, w); }
        for (let i = 0; i < this.n; i++) { if (fermo(i)) continue; const k = i * 3, z = this.suolo(a[k], a[k + 1]); if (a[k + 2] < z) { a[k + 2] = z; v[k + 2] = lerp(v[k + 2], z, 0.6); } }
      }
    }
    this.p.needsUpdate = true; this.m.geometry.computeVertexNormals();
  }
  // Ritorno: niente caso, la carta si srotola dall'alto lungo una curva che non può mai incrociare sé stessa.
  srotola(u, strato) {
    const a = this.p.array, r = this.riposo, A = this.A + 1, H = r[1] * 2, ds = H / this.B, S = (x) => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); };
    const giu = S(u / 0.07), su = Math.max(0, (u - 0.12) / 0.88), y0 = -0.13 * giu * (u < 0.12 ? 1 : Math.max(0, 1 - su * 4)) + su * 3.3, z0 = 0.15 * S(u / 0.1 - 0.5) + 0.35 * su;
    for (let c = 0; c < A; c++) { const uu = u + (c / (A - 1) - 0.5) * 0.3 * u * (1 - u); let y = r[1] + y0, z = this.z + z0 + strato; for (let b = 0; b <= this.B; b++) { const k = (b * A + c) * 3; a[k] = r[k] + u * 0.25; a[k + 1] = y; a[k + 2] = z; const f = 2.5 * S(uu * 1.5 - 0.5 * (1 - (b + 0.5) / this.B)); y -= Math.cos(f) * ds; z += Math.sin(f) * ds; } }
    this.p.needsUpdate = true; this.m.geometry.computeVertexNormals();
  }
  adagia(z) { this.z = z; for (let i = 0; i < this.n; i++) this.riposo[i * 3 + 2] = z; this.p.array.set(this.riposo); this.v.set(this.riposo); this.p.needsUpdate = true; this.m.geometry.computeVertexNormals(); }
  butta() { this.m.removeFromParent(); this.m.geometry.dispose(); this.m.material.map.dispose(); this.m.material.dispose(); }
}

export function calendario() {
  const g = new T.Group(), W = 2.3, H = 2.7, carta = '#f7f4ee', Z = 0.325;
  const trama = (off) => tela(690, 810, (x, w, h) => {
    const d = new Date(); d.setDate(d.getDate() + off); x.fillStyle = carta; x.fillRect(0, 0, w, h);
    scritta(x, d.toLocaleDateString('it-IT', { month: 'long' }), w / 2, 150, 104, '#e8451c', 'center'); scritta(x, String(d.getDate()), w / 2, 590, 500, '#17110d', 'center', 800, -0.07);
    scritta(x, d.toLocaleDateString('it-IT', { weekday: 'long' }), 46, 760, 56, '#17110d', 'left', 600); scritta(x, String(d.getFullYear()), w - 46, 760, 56, '#17110d', 'right', 600);
  });
  g.add(mesh(spesso(tondo(W, H, 0.02), 0.3, 0.01), [std({ color: carta }), std({ color: '#d9d3c7' })]));
  const oro = std({ color: '#c08a4c', roughness: 0.45, metalness: 0.35 }), vite = std({ color: '#5a4a3a', metalness: 0.8, roughness: 0.3 });
  g.add(mesh(spesso(tondo(W + 0.12, 0.3, 0.03), 0.42, 0.02), oro, { p: [0, H / 2 + 0.06, -0.03] })); for (const x of [-0.62, 0.62]) g.add(mesh(new T.CylinderGeometry(0.06, 0.06, 0.05, 24), vite, { p: [x, H / 2 + 0.06, 0.43], r: [Math.PI / 2, 0, 0] }));
  g.rotation.set(-0.08, 0.1, -0.07); const inv = new T.Quaternion();
  const nuovo = (o, z) => { const f = new Foglio(W, H, trama(o), z); g.add(f.m); return f; };
  let off = 0, su = nuovo(0, Z), sotto = nuovo(1, Z - 0.008), via = [], presa = null, a0 = null, torni = [], mio = null, strappo = null, calma = 9; g.position.z = 0.06;
  const loc = (q) => q.clone().applyQuaternion(inv.copy(g.quaternion).invert());
  const strappa = (vx, vy, lato) => { const f = su; f.lato = lato; strappo = null; via.push({ f, t: 0, vx, vy }); off++; su = sotto; su.adagia(Z); sotto = nuovo(off + 1, Z - 0.008); calma = 9; };
  // I giorni di prima possono tornare anche in fila: ognuno ha il suo strato, davanti al precedente.
  const richiama = () => { const f = nuovo(off - 1 - torni.length, Z), o = { f, k: 0, meta: 0, fine: false, base: 0 }; f.srotola(1, 0); torni.push(o); return o; };
  const afferra = (i) => ({ i, l: su.lembo(i), x: su.riposo[i * 3], y: su.riposo[i * 3 + 1], z: Z, s: 0, dy: 0 });
  return { g,
    giu(q) { a0 = loc(q); mio = null; },
    muovi(q, d, tot) {
      if (!a0) return; const l = loc(q);
      if (!presa && !mio) {
        if (Math.hypot(tot.x, tot.y) < 0.09) return; const giu = tot.y < 0 && -tot.y > Math.abs(tot.x) * 0.6, ult = torni[torni.length - 1];
        if (giu) mio = ult && ult.fine && ult.meta === 0 ? ult : torni.length < 4 ? richiama() : ult; else if (ult) mio = ult; else if (!strappo) presa = afferra(su.vicino(a0.x, Math.min(a0.y, 0.3))); else return;
        if (mio) { mio.fine = false; mio.base = mio.k; }
      }
      if (mio) mio.meta = lim(mio.base - tot.y / 2.1, 0, 1);
      if (presa) { const r = su.riposo, i = presa.i * 3, dx = l.x - a0.x, dy = l.y - a0.y, s = Math.hypot(dx, dy); presa.x = r[i] + dx; presa.y = r[i + 1] + Math.max(dy, -0.1); presa.z = Z + 0.06 + Math.min(1.25, s * 0.62); presa.s = s; presa.dy = dy; }
    },
    su(q, tocco, vel, tot) {
      a0 = null; if (mio) { mio.fine = true; mio.meta = vel.y < -1.2 ? 1 : vel.y > 1.2 ? 0 : mio.base > 0.5 ? (tot.y > 0.4 ? 0 : 1) : mio.meta > 0.18 ? 1 : 0; mio = null; }
      if (tocco) { const u = torni[torni.length - 1]; if (u) { u.fine = true; u.meta = 0; } else if (!strappo) strappo = { t: 0, p: afferra(su.vicino(0.8, -1.2)) }; }
      else if (presa) { const f = presa; presa = null; calma = 0; if (f.s > 0.95 || vel.y > 2.4) strappa(lim(vel.x, -4, 4), lim(vel.y, 3, 7), vel.x >= 0 ? 1 : -1); }
    },
    tick(dt) {
      if (strappo) { strappo.t += dt; const k = strappo.t / 0.42, p = strappo.p, r = su.riposo, i = p.i * 3; p.x = r[i] - k * k * 0.5; p.y = r[i + 1] + k * k * 2; p.z = Z + 0.05 + Math.sin(Math.min(1, k) * 1.57) * 1.15; su.passo(dt, p); if (k >= 1) strappa(-1.2, 4.2, -1); }
      // Lasciato a metà, il foglio torna sempre al suo posto: prima cade, poi si distende.
      else { calma += dt; su.passo(dt, presa, 0.965, presa ? 0 : Math.min(0.14, 0.012 + calma * 0.16)); }
      for (const t of [...torni]) {
        if (t.fine) { const v = Math.max(0.5, Math.abs(t.meta - t.k) * 6.5) * dt; t.k = t.meta > t.k ? Math.min(t.meta, t.k + v) : Math.max(t.meta, t.k - v); } else t.k = lerp(t.k, t.meta, Math.min(1, dt * 16));
        const n = torni.indexOf(t); if (n > 0) t.k = Math.min(t.k, torni[n - 1].k); t.f.srotola(1 - t.k, 0.006 + n * 0.02);
        if (t.fine && t.meta === 1 && t.k === 1 && n === 0) { sotto.butta(); sotto = su; sotto.adagia(Z - 0.008); su = t.f; su.adagia(Z); off--; torni.shift(); calma = 9; } else if (t.fine && t.meta === 0 && t.k === 0 && n === torni.length - 1) { t.f.butta(); torni.pop(); }
      }
      via = via.filter((o) => { const f = o.f; o.t += dt; if (f.cuciti > 0) { f.cuciti = Math.max(0, Math.ceil((f.A + 1) * (1 - o.t / 0.13))); if (!f.cuciti) for (let i = 0; i < f.n; i++) { const k = i * 3, b = 0.85 + 0.3 * Math.random(); f.v[k] -= o.vx * b / 90; f.v[k + 1] -= o.vy * b / 90; f.v[k + 2] -= 4.2 * b / 90; } }
        else for (let i = 0; i < f.n; i++) f.v[i * 3] -= Math.sin(o.t * 7 + f.p.array[i * 3 + 1] * 2) * 0.0011; f.passo(dt, null, 0.988); if (o.t > 2.1) { f.butta(); return false; } return true; });
    } };
}

/* ---------- Rivista ---------- */
export function rivista(st, amb) {
  const g = new T.Group(), W = 1.58, H = 2.15, N = 26, w = 520, h = 708;
  const P = [
    (x) => { x.fillStyle = '#f7f4ee'; x.fillRect(0, 0, w, h); scritta(x, 'Tutte', 40, 120, 110); scritta(x, 'le prove', 40, 216, 110); x.fillRect(44, 262, 60, 7); ['Un quaderno di esperimenti', 'per capire luce, peso', 'e movimento.'].forEach((t, i) => scritta(x, t, 40, 560 + i * 47, 38, '#17110d', 'left', 800, -0.03)); },
    (x) => { x.fillStyle = '#1238d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#ff5a1f'; x.beginPath(); x.arc(300, 300, 205, 0, 7); x.fill(); x.fillStyle = '#f7f4ee'; x.beginPath(); x.arc(215, 390, 120, 0, 7); x.fill(); scritta(x, 'peso', 34, 662, 150, '#fff'); },
    (x) => { x.fillStyle = '#ff4f8b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.save(); x.translate(w / 2, h / 2); x.rotate(i * 0.17); x.lineWidth = 9; x.strokeStyle = '#17110d'; x.strokeRect(-190 + i * 18, -190 + i * 18, 380 - i * 36, 380 - i * 36); x.restore(); } scritta(x, 'giro', w - 34, 128, 150, '#fff', 'right'); },
    (x) => { x.fillStyle = '#17110d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 13; i++) { x.fillStyle = `hsl(${18 + i * 4} 95% ${22 + i * 3.6}%)`; x.fillRect(0, h - i * 46 - 46, w, 40 - i * 2.2); } scritta(x, 'luce', 34, 140, 160, '#ffd9a8'); },
    (x) => { x.fillStyle = '#ffd21f'; x.fillRect(0, 0, w, h); for (let a = 0; a < 7; a++) for (let b = 0; b < 9; b++) { x.fillStyle = '#17110d'; x.beginPath(); x.arc(56 + a * 68, 60 + b * 62, 6 + 22 * Math.abs(Math.sin(a * 0.6 + b * 0.45)), 0, 7); x.fill(); } x.fillStyle = '#ffd21f'; x.fillRect(0, 588, w, 120); scritta(x, 'ritmo', 34, 676, 128); },
    (x) => { x.fillStyle = '#0b7a4b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#0b7a4b' : '#b9f28c'; x.beginPath(); x.ellipse(260, 330, 220 - i * 40, 70, i * 0.63, 0, 7); x.fill(); } scritta(x, 'forma', 34, 662, 134, '#fff'); },
    (x) => { x.fillStyle = '#f7f4ee'; x.fillRect(0, 0, w, h); scritta(x, 'A', w / 2, 540, 640, '#e8451c', 'center'); scritta(x, 'carattere', 40, 664, 60); },
    (x) => { x.fillStyle = '#7b2ff2'; x.fillRect(0, 0, w, h); x.lineWidth = 20; for (let i = 0; i < 12; i++) { x.strokeStyle = `hsl(${280 + i * 9} 95% ${50 + i * 3}%)`; x.beginPath(); for (let a = 0; a <= w; a += 10) x.lineTo(a, 130 + i * 38 + Math.sin(a / 62 + i * 0.4) * 34); x.stroke(); } scritta(x, 'onda', 34, 668, 140, '#fff'); }
  ].map((f) => { const n = tela(w, h, f), r = n.clone(); r.wrapS = T.RepeatWrapping; r.repeat.x = -1; r.offset.x = 1; r.needsUpdate = true; return [n, r]; });
  const pagina = () => new T.PlaneGeometry(W, H, N, 4);
  // a va da 0 (a destra) a 1 (a sinistra). "piega" è quanto il bordo resta indietro rispetto alla costa: dipende dalla velocità.
  // Altezza della pagina ferma: quella in volo non può mai scendere sotto, altrimenti quella dopo spunterebbe attraverso la carta.
  let base = null; const sotto = (x) => { const u = lim(Math.abs(x) / W, 0, 1) * 60, k = Math.min(59, Math.floor(u)); return lerp(base[k], base[k + 1], u - k); };
  const posa = (geo, a, alt = 0, piega = 0, y0 = 0, destra = 0, sinistra = 0) => {
    const p = geo.attributes.position, s = Math.sin(Math.PI * a), chiusa = Math.abs(1 - 2 * a), l = a < 0.5 ? 1 : -1, righe = 5;
    for (let q = 0; q < righe; q++) { let x = 0, z = 0; const yy = q / (righe - 1) - 0.5, pg = piega + s * yy * y0; for (let c = 0; c <= N; c++) { const k = q * (N + 1) + c; p.setX(k, x); p.setZ(k, base && alt ? Math.max(z + alt, sotto(x) + 0.004 + (x > 0 ? destra : sinistra) * Math.min(1, Math.abs(x) / 0.12)) : z + alt); const d = (c + 0.5) / N, th = Math.PI * a + s * (0.5 - d) * 1.5 - pg * d * d * 1.5 + l * Math.max(0, 0.42 - d * 1.5) * chiusa * 1.1 - l * Math.max(0, d - 0.35) * 0.32 * chiusa; x += Math.cos(th) * W / N; z += Math.sin(th) * W / N; if (z < 0) z = 0; } }
    p.needsUpdate = true; geo.computeVertexNormals();
  };
  const mat = (o) => std({ roughness: 0.42, ...o }), dx = mesh(pagina(), mat({ map: P[1][0] })), sx = mesh(pagina(), mat({ map: P[0][1], side: T.BackSide })); posa(dx.geometry, 0); posa(sx.geometry, 1);
  { const p = dx.geometry.attributes.position, t = []; for (let k = 0; k <= 60; k++) { const x = k / 60 * W; let c = 0; while (c < N - 1 && p.getX(c + 1) < x) c++; const a = p.getX(c), b = p.getX(c + 1); t.push(lerp(p.getZ(c), p.getZ(c + 1), lim((x - a) / (b - a), 0, 1))); } base = t; }
  // Le pagine si caricano tutte prima, così la prima volta non c'è un vuoto.
  P.flat().forEach((t) => amb.R.initTexture(t)); dx.castShadow = sx.castShadow = false;
  const bordo = std({ color: '#e6dfd2' }); for (const l of [-1, 1]) g.add(mesh(spesso(tondo(W - 0.02, H - 0.02, 0.01), 0.03, 0.005), bordo, { p: [l * W / 2, 0, -0.02] }));
  const dentro = new T.Group(); dentro.position.z = 0.03; dentro.add(dx, sx); g.add(dentro); g.rotation.set(-0.16, 0, 0.05); g.position.z = 0.1;
  // Ogni pagina in volo è un foglio a sé: puoi sfogliarne un'altra mentre la prima sta ancora scendendo.
  const scorta = Array.from({ length: 5 }, () => { const geo = pagina(), fr = mesh(geo, mat({ map: P[1][0] })), re = mesh(geo, mat({ map: P[2][1], side: T.BackSide })); fr.frustumCulled = re.frustumCulled = fr.visible = re.visible = false; dentro.add(fr, re); re.castShadow = false; fr.material.shadowSide = T.DoubleSide; return { geo, fr, re }; });
  const n = P.length, i = (k) => ((k % n) + n) % n; let s = 0, volo = [], preso = null, alto = 0, piega = 0;
  const ferme = () => { const a = volo.length ? volo[0].L : s, b = volo.length ? volo[volo.length - 1].L + 1 : s; sx.material.map = P[i(2 * a)][1]; dx.material.map = P[i(2 * b + 1)][0]; };
  const nuova = (d) => { if (!scorta.length) return d > 0 ? volo[volo.length - 1] : volo[0]; const f = { ...scorta.pop(), L: d > 0 ? (volo.length ? volo[volo.length - 1].L + 1 : s) : (volo.length ? volo[0].L : s) - 1, a: d > 0 ? 0 : 1, v: 0, meta: d > 0 ? 1 : 0 }; f.fr.material.map = P[i(2 * f.L + 1)][0]; f.re.material.map = P[i(2 * f.L + 2)][1]; f.fr.visible = f.re.visible = true; d > 0 ? volo.push(f) : volo.unshift(f); ferme(); return f; };
  const togli = (f, dopo) => { f.fr.visible = f.re.visible = false; scorta.push({ geo: f.geo, fr: f.fr, re: f.re }); volo.splice(volo.indexOf(f), 1); s = dopo; ferme(); };
  // Verso sinistra si va avanti, verso destra indietro. Se c'è una pagina che sta andando dall'altra parte, si riprende quella.
  const scegli = (d) => d > 0 ? volo.find((f) => f.meta === 0) || nuova(1) : [...volo].reverse().find((f) => f.meta === 1) || nuova(-1); ferme();
  return { g,
    dove: () => volo.reduce((x, f) => x + (f.meta ? 1 : 0), volo.length ? volo[0].L : s),
    giu: (q) => { preso = null; alto = lim(q.y / 1.1, -1, 1); },
    muovi: (q, d, tot) => { if (!preso) { if (Math.abs(tot.x) < 0.05) return; const f = scegli(tot.x < 0 ? 1 : -1); preso = { f, b: W * Math.cos(Math.PI * f.a), x: tot.x, t: f.a }; } preso.t = Math.acos(lim((preso.b + (tot.x - preso.x) * 1.35) / W, -1, 1)) / Math.PI; },
    // Basta un colpetto: conta la velocità vera del dito, oppure quanto lo hai spostato.
    su: (q, tocco, vel, tot) => { if (tocco) { const d = q.x > 0 ? 1 : -1; scegli(d).meta = d > 0 ? 1 : 0; return; } if (!preso) return; const f = preso.f; preso = null; f.meta = Math.abs(vel.x) > 0.5 ? (vel.x < 0 ? 1 : 0) : Math.abs(tot.x) > 0.16 ? (tot.x < 0 ? 1 : 0) : f.a > 0.5 ? 1 : 0; },
    tick(dt) {
      if (!volo.length) { piega = 0; return; } let vm = 0;
      for (const f of volo) { const k = preso?.f === f, K = k ? 300 : 42, C = k ? 34 : 12.4, M = k ? 7 : 2.3, t = k ? preso.t : f.meta; for (let q = 0; q < 2; q++) { f.v += ((t - f.a) * K - f.v * C) * dt / 2; f.v = lim(f.v, -M, M); f.a = lim(f.a + f.v * dt / 2, 0, 1); } if (Math.abs(f.v) > Math.abs(vm)) vm = f.v; }
      // Due pagine non si attraversano mai: chi sta sopra resta sopra, e quella che non tieni cede il passo.
      const spazio = (x) => 0.075 * Math.min(1, x / 0.3, 1); for (let k = 1; k < volo.length; k++) { const p = volo[k - 1], f = volo[k]; if (preso?.f === f) p.a = Math.max(p.a, Math.min(1, f.a + spazio(f.a))); else f.a = Math.min(f.a, p.a - spazio(p.a)); f.a = Math.max(0, f.a); }
      piega = lerp(piega, lim(vm * 0.4, -0.75, 0.75), Math.min(1, dt * 14)); volo.forEach((f, k) => posa(f.geo, lim(f.a, 0.001, 0.999), 0.004, piega, alto * 0.35, 0.016 * (volo.length - k), 0.016 * (k + 1)));
      const p = volo[0], u = volo[volo.length - 1]; if (preso?.f !== p && p.meta === 1 && p.a > 0.995) togli(p, p.L + 1); else if (preso?.f !== u && u.meta === 0 && u.a < 0.005) togli(u, u.L);
    } };
}
