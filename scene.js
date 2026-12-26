// Le scene del banco. Ognuna restituisce { g, tick, giu, muovi, su, entra, clic }: g è il gruppo 3D, gli altri rispondono al dito e ai pulsanti.
import * as T from './lib/three.module.min.js';
import { std, fis, mesh, tondo, stendi, spesso, scritta, entroW, tela, lerp, lim, dolce } from './attrezzi.js';
import { calendario, rivista } from './carta.js';
import { telefono } from './telefono.js';
import { tessera } from './tessera.js';
import { biglietti } from './biglietti.js';
import { guardaroba } from './guardaroba.js';
export { tela, lerp, lim, dolce };

/* ---------- Scontrino e lente ---------- */
function scontrino() {
  const g = new T.Group(), W = 2.15, H = 4.1, righe = [['LUCE RADENTE', 1240], ['OMBRA MORBIDA', 890], ['UN OGGETTO', 1500], ['FONDO PIENO', 620], ['PAROLA EVIDENZIATA', 450], ['CAMERA LENTA', 1175], ['RIMBALZO', 325], ['SILENZIO', 0]], eur = (n) => (n / 100).toFixed(2).replace('.', ',');
  const map = tela(760, 1450, (x, w, h) => {
    x.fillStyle = '#fbfaf7'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, 0); x.lineTo(w, h - 26); const n = 26; for (let i = 0; i <= n; i++) x.lineTo(w - (i + 0.5) * w / n, i % 1 === 0 ? h : 0), x.lineTo(w - (i + 1) * w / n, h - 26); x.closePath(); x.fill();
    const mono = (t, px, py, d, al = 'left', pe = 600) => { x.font = `${pe} ${d}px ui-monospace,'DejaVu Sans Mono',Menlo,monospace`; x.letterSpacing = '0px'; x.fillStyle = '#1b1714'; x.textAlign = al; x.fillText(t, px, py); };
    scritta(x, 'BANCO PROVA', w / 2, 118, 84, '#1b1714', 'center'); mono(new Date().toLocaleDateString('it-IT') + '   scontrino finto', w / 2, 172, 28, 'center');
    const tr = (y) => { x.setLineDash([12, 9]); x.strokeStyle = '#1b1714'; x.lineWidth = 3; x.beginPath(); x.moveTo(50, y); x.lineTo(w - 50, y); x.stroke(); x.setLineDash([]); }; tr(214);
    righe.forEach(([a, b], i) => { mono(a, 54, 288 + i * 78, 36); mono(eur(b), w - 54, 288 + i * 78, 36, 'right'); }); tr(884);
    mono('TOTALE', 54, 966, 56, 'left', 800); mono(eur(righe.reduce((s, r) => s + r[1], 0)), w - 54, 966, 56, 'right', 800); tr(1010); mono('GRAZIE E ALLA PROSSIMA', w / 2, 1076, 32, 'center');
    let q = 90, s = 7; while (q < w - 90) { s = (s * 73 + 41) % 97; const l = 3 + s % 9; x.fillRect(q, 1120, l, 190); q += l + 4 + s % 7; } mono('8 0112358 132134', w / 2, 1358, 32, 'center');
  });
  const geo = new T.PlaneGeometry(W, H, 8, 60), a = geo.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i), x = a.getX(i); a.setZ(i, 0.07 + Math.sin(y * 1.7 + 0.6) * 0.045 + Math.pow(Math.abs(y) / 2.05, 6) * 0.22 + x * x * 0.02); } geo.computeVertexNormals();
  const foglio = mesh(geo, std({ map, alphaTest: 0.5, side: T.DoubleSide, roughness: 0.92 }), { p: [0, 0.15, 0] }); g.add(foglio); g.rotation.z = 0.06;
  const L = new T.Group(), metallo = std({ color: '#e9e9ee', metalness: 1, roughness: 0.16 }), nero = std({ color: '#1a1a1c', roughness: 0.38 }), R = 0.72;
  // Dentro la lente c'è lo stesso scontrino, campionato più vicino al centro: ingrandisce per davvero.
  const uni = { map: { value: map }, c: { value: new T.Vector2() }, z: { value: 1.6 }, fondo: { value: new T.Color('#c9470f') }, dim: { value: new T.Vector2(W, H) }, gr: { value: 0.06 } };
  const vetro = new T.Mesh(new T.CircleGeometry(R, 64), new T.ShaderMaterial({ uniforms: uni, vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform vec2 c,dim;uniform float z,gr;uniform vec3 fondo;varying vec2 v;void main(){float r=length(v)/${R.toFixed(2)};vec2 q=v/z*(1.+.55*r*r*r);float s=sin(-gr),k=cos(-gr);vec2 uv=(c+vec2(q.x*k-q.y*s,q.x*s+q.y*k))/dim+.5;vec4 t=texture2D(map,uv);float d=step(.5,t.a)*step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);vec3 o=mix(fondo,t.rgb*.93,d);o+=smoothstep(.45,.0,length(v-vec2(-.26,.32))/.5)*.16;o*=1.-smoothstep(.82,1.,r)*.45;gl_FragColor=vec4(o,1.);
#include <colorspace_fragment>
}` })); vetro.position.z = 0.02;
  L.add(vetro, mesh(new T.TorusGeometry(R + 0.03, 0.055, 20, 90), metallo)); const an = -0.85, mx = (d) => [Math.cos(an) * d, Math.sin(an) * d, 0];
  L.add(mesh(new T.CylinderGeometry(0.055, 0.055, 0.3, 20), metallo, { p: mx(R + 0.2), r: [0, 0, an + Math.PI / 2] }), mesh(new T.CapsuleGeometry(0.105, 1.25, 8, 20), nero, { p: mx(R + 1.02), r: [0, 0, an + Math.PI / 2] }));
  L.position.set(-0.25, 0.75, 0.95); g.add(L); const m = new T.Vector2(-0.25, 0.75), v = new T.Vector3(); let libero = 0, preso = false;
  return { g, uni, giu: () => { preso = true; }, muovi: (q, d) => { m.x = lim(m.x + d.x, -1.3, 1.3); m.y = lim(m.y + d.y, -2, 2.1); libero = 0; }, su: () => { preso = false; },
    tick(dt, t) { libero += dt; if (!preso && libero > 3) { m.x = Math.sin(t * 0.5) * 0.55; m.y = 0.1 + Math.cos(t * 0.38) * 1.35; } const k = Math.min(1, dt * (libero > 3 ? 1.6 : 14)), ox = L.position.x; L.position.x = lerp(L.position.x, m.x, k); L.position.y = lerp(L.position.y, m.y, k); L.rotation.y = lerp(L.rotation.y, lim((L.position.x - ox) * 6, -0.25, 0.25), 0.15); uni.c.value.set(L.position.x - foglio.position.x, L.position.y - foglio.position.y); uni.gr.value = 0; } };
}

/* ---------- Contatore ---------- */
function contatore(st, amb) {
  const g = new T.Group(), n = 5, R = 0.72, L = 0.6;
  const map = tela(220, 2200, (x, w, h) => { x.fillStyle = '#17110d'; x.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { scritta(x, String(i), w / 2, i * 220 + 185, 212, '#fff', 'center', 800, -0.02); x.fillStyle = '#2c241e'; x.fillRect(0, i * 220 - 2, w, 4); } });
  const S = 90, pos = [], uv = [], idx = []; for (let i = 0; i <= S; i++) { const a = i / S * Math.PI * 2; for (const s of [-1, 1]) { pos.push(s * L / 2, R * Math.sin(a), R * Math.cos(a)); uv.push(s < 0 ? 0 : 1, i / S); } if (i < S) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = std({ map, roughness: 0.36, side: T.DoubleSide }), rulli = []; for (let i = 0; i < n; i++) { const m = mesh(geo, mat, { p: [(n - 1) / 2 * (L + 0.035) - i * (L + 0.035), 0, 0] }); rulli.push(m); g.add(m); }
  g.add(mesh(new T.BoxGeometry(n * (L + 0.035), 1.2, 0.1), std({ color: '#0d0a08' }), { p: [0, 0, 0.35], ombra: false })); const lung = n * (L + 0.035) + 0.12, cassa = tondo(lung + 0.34, 1.9, 0.34), buco = new T.Path(), a = lung / 2, b = 0.54, r = 0.1; buco.moveTo(-a + r, -b); buco.lineTo(a - r, -b); buco.absarc(a - r, -b + r, r, -Math.PI / 2, 0); buco.lineTo(a, b - r); buco.absarc(a - r, b - r, r, 0, Math.PI / 2); buco.lineTo(-a + r, b); buco.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); buco.lineTo(-a, -b + r); buco.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); cassa.holes.push(buco);
  g.add(mesh(spesso(cassa, 0.95, 0.07, 8), fis({ color: '#f4efe6', roughness: 0.3, clearcoat: 0.6 }), { p: [0, 0, -0.42] })); const tasto = mesh(new T.CapsuleGeometry(0.24, 0.9, 10, 32), fis({ color: '#e8451c', roughness: 0.25, clearcoat: 1 }), { p: [0, -1.55, 0.25], r: [0, 0, Math.PI / 2] }); g.add(tasto);
  g.rotation.set(-0.2, 0.2, 0.02); g.position.y = 0.25; g.scale.setScalar(0.84); const perno = new T.Group(); perno.add(g); g.position.z = 0.5; let v = 0, meta = 2026, giu = false, tieni = 0, passo = 0;
  const area = new T.Mesh(new T.BoxGeometry(1.75, 0.8, 0.7)); area.visible = false; area.position.copy(tasto.position); g.add(area); let colpo = 0;
  // Conta solo il tasto arancione: altrove il contatore prende un colpetto e basta.
  return { g: perno, entra: () => { v = 0; meta = 18469; }, valore: () => Math.round(meta), giu: () => { giu = amb.colpito(area); tieni = 0; passo = 40; if (!giu) colpo = 1; }, muovi: () => {}, su: (q, tocco) => { const era = giu; giu = false; if (tocco && era) meta = (meta + 1000 + Math.floor(Math.random() * 7000)) % 100000; },
    tick(dt, t) { colpo = lerp(colpo, 0, dt * 5); g.rotation.z = 0.02 + Math.sin(colpo * 9) * colpo * 0.03; if (giu && (tieni += dt) > 0.3) { passo = Math.min(9000, passo * (1 + dt * 1.6)); meta += passo * dt; if (meta > 99999) meta = 0; } tasto.position.z = lerp(tasto.position.z, giu ? 0.1 : 0.25, dt * 18); v = lerp(v, meta, Math.min(1, dt * 2.6)); if (Math.abs(v - meta) < 0.4) v = lerp(v, meta, 0.2);
      for (let i = 0; i < n; i++) { const x = v / 10 ** i, f = x - Math.floor(x), q = 1 - 10 ** -i, d = Math.floor(x) + (i ? Math.max(0, (f - q) / (1 - q)) : f); rulli[i].rotation.x = Math.PI * 2 * (1 - (d % 10 + 0.5) / 10); } } };
}

/* ---------- Barra di vetro ---------- */
function vetro(st, amb) {
  const g = new T.Group(), w = 1500, h = 300, W = 3.3, map = tela(w, h), x = map.x; let mostra = '', lampo = 0, ult = '', auto = 0;
  const pill = mesh(spesso(tondo(W, 0.78, 0.39), 0.16, 0.13, 10), fis({ color: '#ffffff', transmission: 1, thickness: 1.1, ior: 1.45, roughness: 0.04, clearcoat: 1, specularIntensity: 1, envMapIntensity: 1.3, attenuationColor: '#ffb48a', attenuationDistance: 3 }), { p: [0, 0, 0.84], riceve: false }); g.add(pill);
  const t = new T.Mesh(new T.PlaneGeometry(W - 0.2, (W - 0.2) * h / w), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); t.position.z = 1.14; t.renderOrder = 2; g.add(t);
  const biglie = [['#e8451c', -1.1, 1.35, 0.34], ['#1238d6', 0.95, 1.5, 0.42], ['#ffd21f', 0.15, -1.25, 0.28], ['#ff4f8b', -1.05, -1.4, 0.4], ['#0b7a4b', 1.2, -1.2, 0.24]].map(([c, a, b, r]) => { const m = mesh(new T.SphereGeometry(r, 40, 30), fis({ color: c, roughness: 0.22, clearcoat: 1 }), { p: [a, b, r - 0.25] }); m.v = new T.Vector2(); m.r = r; g.add(m); return m; });
  const dis = (s, cur) => { const k = s + cur; if (k === ult) return; ult = k; x.clearRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineCap = 'round'; x.beginPath(); x.arc(150, 138, 45, 0, 7); x.moveTo(183, 172); x.lineTo(222, 211); x.stroke(); const d = entroW(x, s || 'a', 128, w - 420, 600); scritta(x, s, 285, h / 2 + d * 0.34, d, '#fff', 'left', 600, -0.03); if (cur) { const l = x.measureText(s).width; x.fillRect(296 + l, h / 2 - 62, 8, 124); } map.needsUpdate = true; };
  g.scale.setScalar(0.9); g.position.z = 0.42; g.rotation.set(-0.12, 0.12, 0.05); let mx = 0.12, my = -0.12, mano = null; const p0 = new T.Vector2(9, 9), dito = new T.Vector2(), presa = new T.Vector2(), loc = (q) => ({ x: q.x / 0.9, y: q.y / 0.9 });
  return { g, entra: () => { mostra = ''; auto = 0; }, giu: (q) => { const l = loc(q); mano = null; let m = 0.24; for (const b of biglie) { const e = Math.hypot(b.position.x - l.x, b.position.y - l.y) - b.r; if (e < m) { m = e; mano = b; } } if (mano) { presa.set(mano.position.x - l.x, mano.position.y - l.y); dito.copy(mano.position); navigator.vibrate?.(6); } },
    muovi: (q, d) => { const l = loc(q); if (mano) { dito.set(l.x + presa.x, l.y + presa.y); return; } mx = lim(mx + d.x * 0.25, -0.5, 0.5); my = lim(my - d.y * 0.2, -0.45, 0.35); p0.set(l.x, l.y); }, su: (q, tocco, vel) => { p0.set(9, 9); if (mano) { mano.v.set(vel.x / 0.9, vel.y / 0.9); if (mano.v.length() > 24) mano.v.setLength(24); mano = null; return; } if (tocco) biglie.forEach((b) => b.v.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9)); },
    tick(dt, tt) { const s = st.testo || 'cosa creiamo oggi?'; if (mostra !== s) { if (!s.startsWith(mostra)) mostra = st.testo ? s : mostra.slice(0, -1); else if ((auto += dt) > 0.055) { auto = 0; mostra = s.slice(0, mostra.length + 1); } } lampo += dt; dis(mostra, lampo % 1 < 0.55 ? '|' : ''); g.rotation.y = lerp(g.rotation.y, mx + Math.sin(tt * 0.6) * 0.05, dt * 5); g.rotation.x = lerp(g.rotation.x, my, dt * 5);
      
      // Bordi veri dello schermo, nello spazio delle biglie. In basso si fermano sopra la casella di testo.
      const vi = amb.vista(), px = vi.h / innerHeight, X = vi.w / 2 * 0.965 / 0.9, su = (vi.h / 2 * 0.965 - amb.ALZA - 66 * px) / 0.9, giu = (-vi.h / 2 * 0.965 - amb.ALZA + 214 * px) / 0.9, h = dt / 3;
      for (let q = 0; q < 3; q++) {
        for (const b of biglie) {
          if (b === mano) { const x = lim(dito.x, -X + b.r, X - b.r), y = lim(dito.y, giu + b.r, su - b.r); b.v.set((x - b.position.x) * 24, (y - b.position.y) * 24); if (b.v.length() > 26) b.v.setLength(26); }
          else { const dx = b.position.x - p0.x, dy = b.position.y - p0.y, d = Math.hypot(dx, dy); if (d < b.r + 0.35) b.v.add(new T.Vector2(dx, dy).multiplyScalar(26 * h / (d + 0.1))); b.v.multiplyScalar(Math.exp(-0.75 * h)); }
          b.position.x += b.v.x * h; b.position.y += b.v.y * h;
          for (const [k, a, c] of [['x', -X, X], ['y', giu, su]]) { if (b.position[k] < a + b.r) { b.position[k] = a + b.r; if (b.v[k] < 0) { b.colpo = Math.abs(b.v[k]); b.v[k] *= -0.82; } } else if (b.position[k] > c - b.r) { b.position[k] = c - b.r; if (b.v[k] > 0) { b.colpo = Math.abs(b.v[k]); b.v[k] *= -0.82; } } }
        }
        // Urto vero: si scambiano la spinta in base al peso. Quella che tieni in mano pesa molto di più.
        for (let a = 0; a < biglie.length; a++) for (let c = a + 1; c < biglie.length; c++) { const A = biglie[a], B = biglie[c], ex = B.position.x - A.position.x, ey = B.position.y - A.position.y, e = Math.hypot(ex, ey) || 1e-4, s2 = A.r + B.r; if (e >= s2) continue; const nx = ex / e, ny = ey / e, ia = A === mano ? 0 : 1 / A.r ** 3, ib = B === mano ? 0 : 1 / B.r ** 3, I = ia + ib, u = s2 - e, rv = (B.v.x - A.v.x) * nx + (B.v.y - A.v.y) * ny; A.position.x -= nx * u * ia / I; A.position.y -= ny * u * ia / I; B.position.x += nx * u * ib / I; B.position.y += ny * u * ib / I; if (rv < 0) { const f = -1.88 * rv / I; A.v.x -= nx * f * ia; A.v.y -= ny * f * ia; B.v.x += nx * f * ib; B.v.y += ny * f * ib; } }
      }
      for (const b of biglie) { b.scale.setScalar(lerp(b.scale.x, b === mano ? 1.05 : 1, Math.min(1, dt * 12))); }
    } };
}

const V1 = 'Un video di design visto su YouTube, rifatto da zero con contenuti inventati.', V2 = 'Un post visto su Instagram, ripreso solo come idea e con grafica diversa.';
export const SCENE = [
  { nome: 'Calendario', c: '#ef5a1c', s: 'su *strappi*, giù torni indietro', fa: calendario, t: 'Il foglio è fatto di 165 punti legati tra loro: le distanze non cambiano mai, quindi si incurva come carta vera e si solleva proprio da dove lo prendi. Verso l’alto si scuce e vola via, verso il basso quello di ieri si srotola lungo una curva che non può impigliarsi.', a: 'chiudere una giornata, archiviare un compito, passare al giorno dopo.', da: V1 },
  { nome: 'Scontrino', c: '#ef5a1c', s: 'sposta la *lente*', fa: scontrino, t: 'La lente non ingrandisce un’immagine già pronta: legge lo stesso scontrino in un punto più stretto e lo deforma verso il bordo, come il vetro vero.', a: 'mostrare un dettaglio di spese, dati fitti, una mappa.', da: V1 },
  { nome: 'Rivista', c: '#d9421a', s: 'sfoglia, *piano*', fa: rivista, t: 'Il bordo della pagina resta sotto il dito. Quando la lasci, una molla smorzata la accompagna sempre alla stessa velocità, e puoi sfogliarne un’altra mentre la prima sta ancora scendendo: ogni pagina è un foglio a sé e non attraversa le altre.', a: 'presentazioni, portfolio, ricette, guide a passi.', da: V1 },
  { nome: 'Telefono', c: '#7d2a10', s: 'premi e *gira* il telefono', fa: telefono, t: 'Il telefono sta davvero dentro il liquido: la superficie lo taglia dove lo incontra e la parte sommersa si vede piegata e colorata dall’acqua. Trascinandolo lo giri fin quasi di taglio; premuto affonda da quel lato, sposta acqua e fa partire le onde. Il liquido gli gira intorno.', a: 'presentare un’app dentro l’app, notifiche, prime istruzioni.', da: V1 },
  { nome: 'Carta', c: '#1b1511', s: 'girala *in ogni verso*', fa: tessera, t: 'Gira senza un asse fisso: di lato, in verticale, in diagonale e, dal bordo, su sé stessa. Ha un retro. Migliaia di graffi sottili decidono quanto è lucido ogni punto e le scritte sono in rilievo. Riporta la frase che scrivi nella scena Vetro.', a: 'tessere, abbonamenti, traguardi raggiunti.', da: V1 },
  { nome: 'Contatore', c: '#1f49e0', s: 'premi il *tasto* arancione', fa: contatore, t: 'Cinque rulli veri: ogni rullo gira solo quando quello alla sua destra completa il giro, come un vecchio contachilometri. Parte veloce e rallenta alla fine.', a: 'totali, risparmi, passi, punteggi.', da: V1 + ' Lì il numero era piatto: qui è diventato un oggetto.' },
  { nome: 'Vetro', c: '#ef5a1c', s: 'scrivi e *lancia* le biglie', fa: vetro, scrivi: true, t: 'Il vetro piega davvero quello che ha dietro: quando una biglia ci passa sotto la vedi deformarsi. Le biglie si prendono e si lanciano: partono con la velocità del dito, rimbalzano sui bordi e si urtano in base al peso.', a: 'ricerca, un pulsante importante, un menu sopra una foto.', da: V1 },
  { nome: 'Biglietti', b: 'scegli quanti, paga per finta', c: '#f3f1ec', s: '', fa: biglietti, t: 'Uno spot che comandi tu: scegli l’evento, il numero di biglietti, paghi per finta, lo stadio si riempie e finisce tutto esaurito. L’anello sul biglietto è ridisegnato di continuo. Ogni passaggio comincia prima che quello prima sia finito.', a: 'acquisti, prenotazioni, qualsiasi conferma.', da: V2 },
  { nome: 'Guardaroba', b: 'scegli, componi, metti in borsa', c: '#f3d3c4', s: '', fa: guardaroba, t: 'Ogni impermeabile è un modello 3D intero, con cappuccio, tasche e retro, di stoffa: l’orlo, le maniche e le pieghe arrivano sempre un attimo dopo la spalla. Da appeso lo giri un poco e i vicini si scostano. Quello che tocchi viene avanti e lo giri tutto. Ne puoi mettere fino a sei, ognuno con taglia e colore suoi: il colore nuovo scende lungo la stoffa.', a: 'negozi, collezioni, scegliere tra poche cose.', da: V2 }
];
