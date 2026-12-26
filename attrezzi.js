// Attrezzi comuni alle scene: trame disegnate, sagome, materiali.
import * as T from './lib/three.module.min.js';
export const F = "Tight,'Helvetica Neue',Arial,sans-serif";
export const lerp = (a, b, k) => a + (b - a) * k, lim = (x, a, b) => Math.max(a, Math.min(b, x)), dolce = (t) => t * t * (3 - 2 * t);

/* ---------- Attrezzi ---------- */
export function tela(w, h, disegna) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); disegna?.(x, w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.x = x; return t;
}
export const std = (o) => new T.MeshStandardMaterial({ roughness: 0.75, ...o }), fis = (o) => new T.MeshPhysicalMaterial(o);
export const mesh = (geo, mat, o = {}) => { const m = new T.Mesh(geo, mat); m.castShadow = o.ombra ?? true; m.receiveShadow = o.riceve ?? true; m.position.set(...(o.p || [0, 0, 0])); m.rotation.set(...(o.r || [0, 0, 0])); return m; };
export function tondo(w, h, r) {
  const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s;
}
// Le coordinate della trama seguono la sagoma intera, così un'immagine la copre tutta.
export function stendi(geo) { geo.computeBoundingBox(); const { min, max } = geo.boundingBox, p = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y)); return geo; }
export const spesso = (s, d, b = 0.02, seg = 4) => stendi(new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: 24 }));
export const scritta = (x, t, px, py, dim, col = '#17110d', al = 'left', peso = 800, sp = -0.045) => { x.font = `${peso} ${dim}px ${F}`; x.letterSpacing = dim * sp + 'px'; x.fillStyle = col; x.textAlign = al; x.fillText(t, px, py); };
export const entroW = (x, t, dim, w, peso = 800) => { do { x.font = `${peso} ${dim}px ${F}`; x.letterSpacing = -dim * 0.045 + 'px'; dim -= 2; } while (x.measureText(t).width > w && dim > 10); return dim + 2; };
