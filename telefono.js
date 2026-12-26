// Il telefono sta dentro il liquido: la superficie lo taglia dove lo incontra, e quello che è sotto si vede piegato dall'acqua.
import * as T from './lib/three.module.min.js';
import { std, fis, mesh, tondo, stendi, spesso, scritta, tela, lerp, lim, dolce } from './attrezzi.js';

// Sagoma del telefono vista nel suo spazio: la usano sia le onde sia il disegno dell'acqua, così combaciano sempre.
const SAG = 'float sr(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}\n', LIV = 0.3, MEZ = 'vec2(1.,2.075)';
// Distanza dal telefono intero, con il suo spessore: serve per vederlo anche di taglio.
const CORPO = 'float cor(vec3 p){vec2 d=vec2(sr(p.xy,vec2(1.,2.075),.32),abs(p.z-.108)-.143);return min(max(d.x,d.y),0.)+length(max(d,0.));}\n';
const sommerso = `float som(mat4 m,vec2 w){vec3 l=(m*vec4(w,${LIV},1.)).xyz;return clamp(l.z+.035,0.,.27)*smoothstep(.03,-.03,sr(l.xy,${MEZ},.3));}\n`;
/* ---------- Fluido sulla scheda grafica ---------- */
// Velocità e colore vivono in due immagini. A ogni passo si trascinano da sole e la pressione impedisce al liquido di comprimersi.
class Fluido {
  constructor(R, w, h) {
    this.R = R; const op = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }, rt = (a, b) => new T.WebGLRenderTarget(a, b, op), due = (a, b) => ({ l: rt(a, b), s: rt(a, b), gira() { [this.l, this.s] = [this.s, this.l]; } });
    const a = 84, b = Math.round(a * h / w), c = 300, d = Math.round(c * h / w); this.asp = w / h; this.v = due(a, b); this.p = due(a, b); this.c = due(c, d); this.div = rt(a, b); this.o = due(128, Math.round(128 * h / w)); this.inv = new T.Matrix4().makeTranslation(0, 0, -9); this.prima = this.inv.clone(); this.dim = new T.Vector2(w, h); this.resto = 0;
    this.sc = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const px = new T.Vector2(1 / a, 1 / b), M = (u, f) => new T.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries({ px, ...u }).map(([k, v]) => [k, { value: v }])), vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'precision highp float;varying vec2 u;uniform vec2 px;' + f, depthTest: false, depthWrite: false });
    this.m = {
      porta: M({ v: null, x: null, dt: 0, cala: 1 }, 'uniform sampler2D v,x;uniform float dt,cala;void main(){gl_FragColor=texture2D(x,u-dt*texture2D(v,u).xy)*cala;}'),
      goccia: M({ x: null, c: new T.Vector2(), k: new T.Vector3(), r: 0.1, asp: this.asp, copre: 0 }, 'uniform sampler2D x;uniform vec2 c;uniform vec3 k;uniform float r,asp,copre;void main(){vec2 d=u-c;d.x*=asp;float g=exp(-dot(d,d)/r);vec3 b=texture2D(x,u).xyz;gl_FragColor=vec4(mix(b+g*k,mix(b,k,g),copre),1.);}'),
      div: M({ v: null }, 'uniform sampler2D v;void main(){float l=texture2D(v,u-vec2(px.x,0.)).x,r=texture2D(v,u+vec2(px.x,0.)).x,b=texture2D(v,u-vec2(0.,px.y)).y,t=texture2D(v,u+vec2(0.,px.y)).y;vec2 c=texture2D(v,u).xy;if(u.x<px.x)l=-c.x;if(u.x>1.-px.x)r=-c.x;if(u.y<px.y)b=-c.y;if(u.y>1.-px.y)t=-c.y;gl_FragColor=vec4(.5*(r-l+t-b),0.,0.,1.);}'),
      pres: M({ p: null, d: null }, 'uniform sampler2D p,d;void main(){float l=texture2D(p,u-vec2(px.x,0.)).x,r=texture2D(p,u+vec2(px.x,0.)).x,b=texture2D(p,u-vec2(0.,px.y)).x,t=texture2D(p,u+vec2(0.,px.y)).x;gl_FragColor=vec4((l+r+b+t-texture2D(d,u).x)*.25,0.,0.,1.);}'),
      grad: M({ p: null, v: null }, 'uniform sampler2D p,v;void main(){float l=texture2D(p,u-vec2(px.x,0.)).x,r=texture2D(p,u+vec2(px.x,0.)).x,b=texture2D(p,u-vec2(0.,px.y)).x,t=texture2D(p,u+vec2(0.,px.y)).x;gl_FragColor=vec4(texture2D(v,u).xy-.5*vec2(r-l,t-b),0.,1.);}'),
      // Onde: ogni punto è legato ai vicini. Il telefono che entra o esce sposta il suo volume d'acqua.
      onde: M({ x: null, inv: this.inv, prima: this.prima, dim: this.dim, px: new T.Vector2(1 / 128, 1 / this.o.l.height) }, SAG + sommerso + 'uniform sampler2D x;uniform mat4 inv,prima;uniform vec2 dim;void main(){vec4 c=texture2D(x,u);float m=(texture2D(x,u+vec2(px.x,0.)).x+texture2D(x,u-vec2(px.x,0.)).x+texture2D(x,u+vec2(0.,px.y)).x+texture2D(x,u-vec2(0.,px.y)).x)*.25;float v=(c.y+(m-c.x)*1.1)*.982;vec2 w=(u-.5)*dim;float h=mix(c.x+v,m,.07)*.996+(som(prima,w)-som(inv,w))*.42;gl_FragColor=vec4(clamp(h,-.2,.2),v,0.,1.);}'),
      // Dove c'è il telefono immerso il liquido non passa: gli gira intorno.
      scoglio: M({ v: null, inv: this.inv, dim: this.dim }, SAG + sommerso + 'uniform sampler2D v;uniform mat4 inv;uniform vec2 dim;void main(){vec2 c=texture2D(v,u).xy;gl_FragColor=vec4(c*(1.-.93*smoothstep(.0,.05,som(inv,(u-.5)*dim))),0.,1.);}'),
      riempi: M({ x: null, k: 1, a: new T.Vector3(), b: new T.Vector3(), c: new T.Vector3(), d: new T.Vector3() }, 'uniform sampler2D x;uniform float k;uniform vec3 a,b,c,d;vec3 m(float t){return t<.33?mix(a,b,t*3.):t<.66?mix(b,c,t*3.-1.):mix(c,d,t*3.-2.);}void main(){float q=sin(u.y*5.+sin(u.x*4.)*1.4)+sin(u.x*3.5-u.y*4.+1.7);gl_FragColor=vec4(mix(texture2D(x,u).xyz,m(clamp(.46+q*.24,0.,1.)),k),1.);}')
    };
  }
  fai(m, a) { const p = this.R.getRenderTarget(), o = this.R.shadowMap.autoUpdate; this.R.shadowMap.autoUpdate = false; this.q.material = m; this.R.setRenderTarget(a.s || a); this.R.render(this.sc, this.cam); this.R.setRenderTarget(p); this.R.shadowMap.autoUpdate = o; a.gira?.(); }
  goccia(x, y, vx, vy, col, r = 0.004) { const g = this.m.goccia.uniforms; g.c.value.set(x, y); g.r.value = r; g.copre.value = 0; g.x.value = this.v.l.texture; g.k.value.set(vx, vy, 0); this.fai(this.m.goccia, this.v); if (col) { g.copre.value = 0.85; g.r.value = r * 0.7; g.x.value = this.c.l.texture; g.k.value.set(...col); this.fai(this.m.goccia, this.c); } }
  tinge(p, k) { const g = this.m.riempi.uniforms; g.x.value = this.c.l.texture; g.k.value = k; ['a', 'b', 'c', 'd'].forEach((n, i) => g[n].value.set(...p[i])); this.fai(this.m.riempi, this.c); }
  tocca(x, y, k, r = 0.0016) { const g = this.m.goccia.uniforms; g.c.value.set(x, y); g.r.value = r; g.copre.value = 0; g.x.value = this.o.l.texture; g.k.value.set(k, 0, 0); this.fai(this.m.goccia, this.o); }
  passo(dt) {
    this.resto = Math.min(this.resto + dt, 0.034); while (this.resto >= 1 / 90) { this.resto -= 1 / 90; this.m.onde.uniforms.x.value = this.o.l.texture; this.fai(this.m.onde, this.o); this.prima.copy(this.inv); }
    const m = this.m, u = m.porta.uniforms; u.dt.value = dt; u.v.value = u.x.value = this.v.l.texture; u.cala.value = Math.exp(-dt * 0.32); this.fai(m.porta, this.v); m.scoglio.uniforms.v.value = this.v.l.texture; this.fai(m.scoglio, this.v);
    m.div.uniforms.v.value = this.v.l.texture; this.fai(m.div, this.div); m.pres.uniforms.d.value = this.div.texture; for (let i = 0; i < 14; i++) { m.pres.uniforms.p.value = this.p.l.texture; this.fai(m.pres, this.p); }
    m.grad.uniforms.p.value = this.p.l.texture; m.grad.uniforms.v.value = this.v.l.texture; this.fai(m.grad, this.v); u.v.value = this.v.l.texture; u.x.value = this.c.l.texture; u.cala.value = 1; this.fai(m.porta, this.c);
  }
}

export function telefono(st, amb) {
  const g = new T.Group(), W = 1.95, H = 4.1, w = 560, h = 1186, col = ['#e8451c', '#1238d6', '#ffb800', '#0b7a4b', '#ff4f8b', '#7b2ff2', '#17110d', '#00a3c4'];
  const V = [['Un oggetto alla volta', 'così lo sguardo non si perde'], ['Fondo pieno', 'niente sfumature di troppo'], ['Luce di finestra', 'le strisce danno profondità'], ['Ombre vere', 'l’oggetto pesa'], ['Parola evidenziata', 'una sola per frase'], ['Entrata decisa', 'poi un piccolo rimbalzo'], ['Pausa', 'il tempo di leggere'], ['Uscita veloce', 'verso chi guarda']];
  const map = tela(w, h), x = map.x; let righe = [], att = 0, acceso = 0, sporco = true, rit = 0.5;
  const disegna = () => {
    x.fillStyle = '#f6f5f3'; x.fillRect(0, 0, w, h); scritta(x, '9:41', 52, 62, 27, '#17110d', 'left', 600, 0); x.fillRect(w - 96, 42, 44, 20); scritta(x, 'Appunti', 40, 186, 74); scritta(x, righe.length + (righe.length === 1 ? ' idea' : ' idee'), 42, 226, 26, '#6d655d', 'left', 600, 0);
    let y = 262; for (const r of righe) { const k = dolce(lim(r.t / 0.35, 0, 1)); x.globalAlpha = k; const yy = y + (1 - k) * 40; x.fillStyle = '#fff'; x.beginPath(); x.roundRect(26, yy, w - 52, 98, 24); x.fill(); x.fillStyle = col[r.i % 8]; x.beginPath(); x.roundRect(w - 122, yy + 14, 70, 70, 16); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(w - 87, yy + 49, 9 + r.i * 2, 0, 7); x.fill(); scritta(x, V[r.i][0], 50, yy + 45, 31, '#17110d', 'left', 800, -0.03); scritta(x, V[r.i][1], 50, yy + 77, 23, '#6d655d', 'left', 600, -0.01); x.globalAlpha = 1; y += 110 * k; }
    x.fillStyle = '#17110d'; x.beginPath(); x.roundRect(w / 2 - 82, 30, 164, 44, 22); x.fill(); x.fillRect(w / 2 - 100, h - 24, 200, 7); map.needsUpdate = true;
  };
  const corpo = new T.Group(), titanio = std({ color: '#b9b2a8', metalness: 0.95, roughness: 0.28 }), nero = fis({ color: '#0b0b0c', roughness: 0.12, clearcoat: 1 }); g.add(corpo); corpo.scale.setScalar(0.92);
  corpo.add(mesh(spesso(tondo(W, H, 0.3), 0.2, 0.035, 6), titanio), mesh(spesso(tondo(W - 0.03, H - 0.03, 0.29), 0.01, 0.004), nero, { p: [0, 0, 0.233], ombra: false }));
  const luce = new T.MeshBasicMaterial({ map, color: '#000' }), sch = new T.Mesh(stendi(new T.ShapeGeometry(tondo(W - 0.13, H - 0.13, 0.25), 24)), luce); sch.position.z = 0.252; corpo.add(sch);
  for (const [y, l] of [[0.9, 0.3], [0.45, 0.45], [-0.05, 0.45]]) corpo.add(mesh(new T.BoxGeometry(0.03, l, 0.07), titanio, { p: [-W / 2 - 0.04, y, 0.1] }));
  const BASE = [[0.05, 0.012, 0.02], [0.42, 0.035, 0.02], [0.9, 0.15, 0.02], [0.92, 0.32, 0.04], [0.6, 0.03, 0.12]], c0 = new T.Color(), hsl = {};
  // Se scegli un colore dal pulsante in alto, anche il liquido prende quel colore, in cinque toni.
  const toni = (c) => { if (!c) return BASE; c.getHSL(hsl); return [[0.02, 0.16], [0, 0.45], [0, 0.85], [-0.03, 1.25], [0.06, 0.8]].map(([h, l]) => c0.setHSL((hsl.h + h + 1) % 1, hsl.s, lim(hsl.l * l, 0.02, 0.72)).toArray()); };
  let F = null, fw = 0, fh = 0, vasca = null, uni = null, tinte = BASE, chi = '', vira = 0, gx = 0.17, gy = -0.12, px = 0, py = 0, tx = 0, ty = 0, giro = -0.12, incl = 0, g0 = 0, i0 = 0, ox = 0, oy = 0, vy = 0, fermo = 9, mosso = false, mx = 0.17, my = -0.12, sotto = 0, vs = 0, giu = false, n = 0, goccia = 0;
  const acqua = () => {
    const m = new T.MeshStandardMaterial({ color: '#d0d0d0', map: F.c.l.texture, roughness: 0.16, envMapIntensity: 0.9 }); uni = { alt: { value: F.o.l.texture }, inv: { value: F.inv }, scr: { value: map }, passoA: { value: new T.Vector2(1 / 128, 1 / F.o.l.height) }, cella: { value: fw / 128 }, luceS: { value: 0 } };
    m.onBeforeCompile = (h) => {
      Object.assign(h.uniforms, uni); h.vertexShader = 'uniform sampler2D alt;varying vec3 vW;\n' + h.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=texture2D(alt,uv).x;').replace('#include <project_vertex>', '#include <project_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;');
      h.fragmentShader = SAG + CORPO + 'uniform sampler2D alt,scr;uniform mat4 inv;uniform vec2 passoA;uniform float cella,luceS;varying vec3 vW;vec3 nW,emette;\n' + h.fragmentShader.replace('#include <map_fragment>', `
        vec2 gr=vec2(texture2D(alt,vMapUv+vec2(passoA.x,0.)).x-texture2D(alt,vMapUv-vec2(passoA.x,0.)).x,texture2D(alt,vMapUv+vec2(0.,passoA.y)).x-texture2D(alt,vMapUv-vec2(0.,passoA.y)).x)/(2.*cella);
        nW=normalize(vec3(-gr*1.25,1.)); vec3 tin=texture2D(map,vMapUv+nW.xy*.02).rgb;
        // Il raggio entra in acqua, si piega e, se incontra il telefono, ne mostra lo schermo: più è in fondo, più prende il colore del liquido.
        vec3 rr=refract(normalize(vW-cameraPosition),nW,.75),lo=(inv*vec4(vW,1.)).xyz,ld=normalize(mat3(inv)*rr),h=lo; float so=cor(lo),t=0.,vicino=9.,hit=0.;
        if(so<.0&&lo.z>.2)hit=1.; else if(length(lo.xy)<4.6){for(int i=0;i<26;i++){float d=cor(h);vicino=min(vicino,d);if(d<.004){hit=1.;break;}t+=max(d,.004);if(t>3.2||d>2.6)break;h=lo+ld*t;}}
        vec2 p=h.xy;float k=1.-exp(-t*.92*1.75),faccia=smoothstep(.236,.246,h.z),sd=sr(p,${MEZ},.32);
        vec3 vista=mix(vec3(.012),texture2D(scr,p/vec2(1.82,3.97)+.5).rgb*luceS,smoothstep(.01,-.01,sr(p,vec2(.91,1.985),.25))); vista=mix(vista,vec3(.3,.28,.26),smoothstep(-.05,-.03,sd));
        // Il fianco di metallo: riflesso al centro, bordi scuri, tasti a sinistra.
        float za=clamp((h.z+.035)/.27,0.,1.);vec3 met=mix(vec3(.1,.09,.085),vec3(.62,.58,.54),pow(sin(za*3.1416),2.)*(.55+.45*sin(p.y*1.3+1.)));vista=mix(met,vista,faccia);
        tin*=mix(.4,1.,smoothstep(0.,.42,vicino))*mix(.6,1.,smoothstep(-.02,.24,so));
        float filo=max(hit*(1.-smoothstep(.0,.03,t)),1.-smoothstep(.0,.028,abs(so)));
        emette=vista*mix(vec3(1.),tin*1.5+.1,min(1.,k*1.3))*(1.-k)*hit+filo*mix(tin,vec3(1.),.55)*.55; diffuseColor.rgb*=tin*mix(1.,k,hit);`)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(nW,0.)).xyz);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=emette;');
    }; return m;
  };
  const prepara = () => { const v = amb.vista(); if (F && Math.abs(v.w * 1.12 - fw) < 0.05 && Math.abs(v.h * 1.12 - fh) < 0.05) return; fw = v.w * 1.12; fh = v.h * 1.12; F = new Fluido(amb.R, fw, fh); F.tinge(tinte, 1); vasca?.geometry.dispose(); vasca = new T.Mesh(new T.PlaneGeometry(fw, fh, 90, 170), acqua()); vasca.position.z = LIV; vasca.receiveShadow = true; vasca.frustumCulled = false; };
  const uv = (q) => [q.x / fw + 0.5, (q.y + amb.ALZA) / fh + 0.5], MAX = 1.28, morbido = (x) => { const a = Math.abs(x); return a < 0.9 ? x : Math.sign(x) * (0.9 + (MAX - 0.9) * Math.tanh((a - 0.9) / (MAX - 0.9))); };
  return { g, sfondo: (c) => { prepara(); const k = c ? c.getHexString() : 'base'; if (k !== chi) { chi = k; tinte = toni(c); vira = chi === 'base' && !vira ? 0.01 : 0.9; } return vasca; }, entra: () => { righe = []; acceso = 0; rit = 0.7; att = 1; sporco = true; tx = ty = ox = oy = vy = incl = 0; giro = -0.12; fermo = 9; giu = false; },
    // Premi un punto del telefono e affonda da quella parte; premi l'acqua e parte un'onda.
    giu: (q) => { giu = amb.colpito(corpo); mosso = false; vy = 0; if (giu) { ox = -0.07 - (q.y - py) * 0.13; oy = (q.x - px) * 0.2; g0 = giro; i0 = incl; } if (F) { const [a, b] = uv(q); if (!giu) F.tocca(a, b, -0.13); for (let k = 0; k < 8; k++) { const t = k * Math.PI / 4; F.goccia(a + Math.cos(t) * 0.05, b + Math.sin(t) * 0.05 * F.asp, Math.cos(t) * 0.45, Math.sin(t) * 0.45 * F.asp, null, 0.002); } } },
    muovi: (q, d, tot) => { // Trascinato, il telefono gira sul suo asse fin quasi a mettersi di taglio: metà fuori, metà sotto.
      if (giu) { mosso = true; ox = oy = 0; giro = morbido(g0 + tot.x * 0.95); incl = lim(i0 - tot.y * 0.3, -0.5, 0.4); tx = lim(tot.x * 0.08, -0.15, 0.15); } if (F) { const [a, b] = uv(q); F.goccia(a, b, d.x * 9, d.y * 9 * F.asp, giu ? null : tinte[(n++ >> 3) % 5], 0.006); if (!giu) F.tocca(a, b, -Math.min(0.05, Math.hypot(d.x, d.y) * 0.22), 0.0012); } },
    su: (q, tocco, vel) => { if (giu && !tocco) vy = lim(vel.x * 0.95, -5, 5); giu = false; tx = ty = ox = oy = 0; fermo = 0; if (tocco) { if (righe.length >= V.length) righe = []; righe.push({ i: righe.length, t: 0 }); sporco = true; } },
    tick(dt, t) {
      acceso = Math.min(1, acceso + dt / 0.7); luce.color.setScalar(dolce(acceso)); if (att && (rit -= dt) < 0) { righe.push({ i: righe.length, t: 0 }); rit = 0.36; if (righe.length > 4) att = 0; } for (const r of righe) if (r.t < 0.35) { r.t += dt; sporco = true; } if (sporco) { disegna(); sporco = false; }
      // Galleggia: premuto va sotto, lasciato torna su, supera il livello e dondola finché si calma.
      fermo += dt; if (giu) fermo = 0; else { giro = morbido(giro + vy * dt); vy *= Math.exp(-dt * 3); } if (fermo > 7) { const r = Math.min(1, dt * 0.5 * lim((fermo - 7) / 2, 0, 1)); giro = lerp(giro, -0.12, r); incl = lerp(incl, 0, r); } mx = 0.17 * Math.cos(giro) + incl + ox; my = giro + oy;
      vs += ((giu ? mosso ? 0.12 : 1 : 0) - sotto) * 52 * dt - vs * 3.4 * dt; const p = sotto; sotto += vs * dt; const q = Math.min(1, dt * 6); px = lerp(px, tx, q); py = lerp(py, ty, q); corpo.position.set(px + Math.sin(t * 0.55) * 0.05, py + Math.sin(t * 0.8) * 0.05, 0.17 - sotto * 0.44 + Math.sin(t * 1.25) * 0.03);
      const qg = Math.min(1, dt * (mosso ? 11 : 6)), gp = gy; gx = lerp(gx, mx + Math.sin(t * 0.9) * 0.035, qg); gy = lerp(gy, my + Math.cos(t * 0.7) * 0.05, qg); const rv = (gy - gp) / Math.max(dt, 0.001); corpo.rotation.set(gx, gy, 0.03 + Math.sin(t * 0.6) * 0.03 - (tx - px) * 0.12);
      if (!F || !vasca.visible) return; corpo.updateWorldMatrix(true, false); F.inv.copy(corpo.matrixWorld).invert(); uni.luceS.value = dolce(acceso); if (vira > 0) { vira -= dt; F.tinge(tinte, Math.min(1, dt * 5)); }
      const f = Math.abs(sotto - p) / Math.max(dt, 0.001);
      if (f > 0.35) for (const [a, b] of [[-1, 0.6], [1, 0.4], [-1, -0.9], [1, -1.1], [0.1, 2], [-0.1, -2]]) { const [c, e] = uv({ x: px + a * 1.05, y: py + b }), s = Math.sign(sotto - p) * Math.min(f, 4) * 0.05; F.goccia(c, e, a * s, Math.sign(b) * s * F.asp * (Math.abs(b) > 1.9 ? 1.6 : 0.3), null, 0.004); }
      // Girando, i due fianchi spingono l'acqua: uno la schiaccia, l'altro la risucchia.
      if (Math.abs(rv) > 0.25) for (const a of [-1, 1]) for (const b of [-1.5, -0.75, 0, 0.75, 1.5]) { const [c, e] = uv({ x: px + a * Math.cos(gy) * 0.95, y: py + b }); F.goccia(c, e, -Math.sin(gy) * rv * 0.02 * a + a * Math.abs(rv) * 0.008, 0, null, 0.004); F.tocca(c, e, lim(a * rv * 0.0012, -0.006, 0.006), 0.0035); }
      // Due correnti lente e qualche increspatura tengono vivo il liquido anche da fermo.
      for (let k = 0; k < 2; k++) { const a = t * (0.42 + k * 0.17) + k * 3.1, c = 0.5 + Math.cos(a) * 0.4, e = 0.5 + Math.sin(a * 1.3) * 0.42; F.goccia(c, e, -Math.sin(a) * 0.045, Math.cos(a * 1.3) * 0.06 * F.asp, tinte[(Math.floor(t * 0.4) + k * 2) % 5], 0.0035); }
      if ((goccia -= dt) < 0) { goccia = 0.5 + Math.random() * 0.7; F.tocca(Math.random(), Math.random(), 0.035, 0.004); }
      F.passo(Math.min(dt, 0.02)); vasca.material.map = F.c.l.texture; uni.alt.value = F.o.l.texture;
    } };
}
