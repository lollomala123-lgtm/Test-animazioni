// Carta di metallo che si gira in ogni direzione, con slancio.
import * as T from './lib/three.module.min.js';
import { std, fis, mesh, tondo, stendi, spesso, scritta, entroW, tela, lim } from './attrezzi.js';

export function tessera(st) {
  const g = new T.Group(), C = new T.Group(), W = 3.15, H = 1.98, w = 1260, h = 792; g.add(C); C.position.z = 1.72; g.scale.setScalar(0.88);
  const graffi = tela(w, h, (x) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = 95 + Math.random() * 90; x.fillStyle = `rgba(${v},${v},${v},.35)`; x.fillRect(Math.random() * w - 100, Math.random() * h, 60 + Math.random() * 420, 1); } }); graffi.colorSpace = T.NoColorSpace;
  const RAME = '#d9a06c', coppia = () => { const a = tela(w, h), b = tela(w, h); b.colorSpace = T.NoColorSpace; return [a, b]; }, [c1, r1] = coppia(), [c2, r2] = coppia(); let ult = null;
  const incidi = () => {
    const t = st.testo || 'quanto pesa un’idea?'; if (t === ult) return; ult = t;
    for (const [m, fondo, ram] of [[c1, '#3a332c', RAME], [r1, '#000', '#fff']]) { const x = m.x; x.fillStyle = fondo; x.fillRect(0, 0, w, h); scritta(x, t, w / 2, h / 2 + 40, entroW(x, t, 88, w - 170, 600), ram, 'center', 600, -0.03); scritta(x, 'BANCO PROVA', 74, h - 74, 33, ram, 'left', 600, 0.08); scritta(x, new Date().toLocaleDateString('it-IT'), w - 74, h - 74, 33, ram, 'right', 600, 0.04); m.needsUpdate = true; }
    for (const [m, fondo, ram, nero] of [[c2, '#3a332c', RAME, '#0d0a08'], [r2, '#000', '#fff', '#000']]) { const x = m.x; x.fillStyle = fondo; x.fillRect(0, 0, w, h); x.fillStyle = nero; x.fillRect(0, 92, w, 150); x.fillStyle = m === c2 ? '#e9dfd0' : '#222'; x.fillRect(74, 318, 700, 92); scritta(x, 'prova 01', 108, 380, 46, m === c2 ? '#17110d' : '#000', 'left', 600); ['Non apre porte, non paga conti.', 'Serve solo a guardare come', 'il metallo prende la luce.'].forEach((s, i) => scritta(x, s, 74, 520 + i * 52, 38, ram, 'left', 600, -0.01)); x.strokeStyle = ram; x.lineWidth = 5; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w - 200, h - 210, 14 + i * 14, 0, 7); x.stroke(); } m.needsUpdate = true; }
  };
  incidi(); const lucida = (map, bumpMap) => fis({ map, bumpMap, bumpScale: 3, metalness: 0.9, roughness: 0.62, roughnessMap: graffi, clearcoat: 0.25, envMapIntensity: 2.4 }), rame = std({ color: '#c98a58', metalness: 1, roughness: 0.25 }), faccia = stendi(new T.ShapeGeometry(tondo(W - 0.005, H - 0.005, 0.135), 20));
  C.add(mesh(spesso(tondo(W, H, 0.14), 0.035, 0.012), [std({ color: '#2a2520', metalness: 0.85, roughness: 0.4 }), rame], { p: [0, 0, -0.018] }), mesh(faccia, lucida(c1, r1), { p: [0, 0, 0.031], ombra: false }), mesh(faccia, lucida(c2, r2), { p: [0, 0, -0.032], r: [0, Math.PI, 0], ombra: false }));
  const chip = tela(200, 156, (x) => { x.fillStyle = '#e0b27c'; x.fillRect(0, 0, 200, 156); x.strokeStyle = '#6d4a2a'; x.lineWidth = 5; for (const a of [[0, 52, 66, 52], [0, 104, 66, 104], [134, 52, 200, 52], [134, 104, 200, 104], [66, 0, 66, 156], [134, 0, 134, 156]]) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(a[2], a[3]); x.stroke(); } x.strokeRect(76, 34, 48, 88); });
  C.add(mesh(spesso(tondo(0.44, 0.34, 0.06), 0.006, 0.004), std({ map: chip, metalness: 0.9, roughness: 0.3 }), { p: [-1.08, 0.48, 0.03], ombra: false }));
  // L'orientamento è un quaternione: nessun asse privilegiato, quindi gira di lato, in su, in diagonale, sempre allo stesso modo.
  const o = new T.Quaternion().setFromEuler(new T.Euler(0.15, -0.4, 0)), dq = new T.Quaternion(), casa = new T.Quaternion(), e = new T.Euler(), asse = new T.Vector3(), v = new T.Vector3(), z = new T.Vector3(); let preso = false, fermo = 9, spinta = new T.Vector3();
  const ruota = (vx, vy, vz) => { asse.set(vx, vy, vz); const l = asse.length(); if (l > 1e-6) o.premultiply(dq.setFromAxisAngle(asse.divideScalar(l), l)); };
  return { g, entra: incidi, giu: () => { preso = true; v.set(0, 0, 0); fermo = 0; },
    muovi: (q, d) => {
      // Vicino al bordo il dito gira la carta anche su sé stessa, come una moneta sul tavolo.
      const l = Math.hypot(q.x, q.y), giro = l > 0.95 ? (q.x * d.y - q.y * d.x) / l * lim((l - 0.95) / 0.8, 0, 1) * 0.9 : 0; ruota(-d.y * 1.35, d.x * 1.35, giro); spinta.set(-d.y * 1.35, d.x * 1.35, giro).multiplyScalar(60); v.lerp(spinta, 0.4); fermo = 0;
    },
    su: (q, tocco, vel) => { preso = false; fermo = 0; if (!tocco) v.set(-vel.y * 1.35, vel.x * 1.35, v.z); if (tocco) v.set(-q.y * 5, q.x * 5 + (Math.abs(q.x) < 0.3 ? 6 : 0), 0); if (v.length() > 14) v.setLength(14); },
    tick(dt, t) {
      incidi(); if (preso) v.multiplyScalar(Math.exp(-dt * 9)); else { fermo += dt; ruota(v.x * dt, v.y * dt, v.z * dt); v.multiplyScalar(Math.exp(-dt * 1.5));
        // Dopo qualche secondo torna piano verso la faccia più vicina, così si può sempre leggere.
        if (fermo > 3.5) { z.set(0, 0, 1).applyQuaternion(o); casa.setFromEuler(e.set(Math.cos(t * 0.55) * 0.16, (z.z < 0 ? Math.PI : 0) + Math.sin(t * 0.7) * 0.4, 0)); o.slerp(casa, Math.min(1, dt * 1.5 * lim((fermo - 3.5) / 1.5, 0, 1))); } }
      C.quaternion.copy(o);
    } };
}
