// Palco: camera, luce di finestra, ombre, passaggi tra le scene, sottotitoli e gesti.
import * as T from './lib/three.module.min.js';
import { SCENE, tela, lerp, lim, dolce } from './scene.js';

const $ = (i) => document.getElementById(i), calmo = matchMedia('(prefers-reduced-motion:reduce)');
const leggi = (k, v) => { try { return JSON.parse(localStorage.getItem(k)) ?? v; } catch { return v; } }, salva = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const st = { testo: leggi('banco-testo', '') }, COLORI = [null, '#ef5a1c', '#1f49e0', '#0b7a4b', '#ff8fae', '#ffc21f', '#1b1511'];
let R;
try { R = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch { $('attesa').textContent = 'Questo browser non riesce a mostrare il 3D. Prova ad aprire la pagina con Chrome o Safari aggiornati.'; }
if (R) avvia();

async function avvia() {
  await Promise.race([Promise.all([document.fonts.load('600 20px Tight'), document.fonts.load('800 20px Tight')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  let dpr = Math.min(devicePixelRatio, 2); R.setPixelRatio(dpr); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap;
  const S = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, 1.5, 60);
  // Riflessi per metallo e vetro: una stanza finta con qualche pannello luminoso.
  { const a = new T.Scene(), p = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); a.add(m); }; a.background = new T.Color('#5a4a42'); p('#fff', 9, -5, 5, 4, 3, 5); p('#ffe2c4', 5, 6, 1, 3, 1.2, 7); p('#fff', 3, 0, -6, 4, 9, 1.2); p('#fff', 4, 1, 7, 1, 6, 1); const g = new T.PMREMGenerator(R); S.environment = g.fromScene(a, 0.03).texture; S.environmentIntensity = 0.42; g.dispose(); }
  const muro = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0 })); muro.position.z = -0.26; muro.receiveShadow = true; S.add(muro);
  // La luce passa da una "finestra": strisce sfumate proiettate su muro e oggetti.
  const strisce = tela(512, 512, (x, w) => { x.fillStyle = '#5e4c44'; x.fillRect(0, 0, w, w); x.filter = 'blur(6px)'; x.translate(w / 2, w / 2); x.rotate(-0.42); x.fillStyle = '#fff'; for (let i = -6; i < 7; i++) x.fillRect(-500, i * 88 - 27, 1000, 54); });
  const sole = new T.SpotLight('#fff1e2', 6.1, 0, 0.36, 0.25, 0); sole.position.set(-5.2, 7.6, 14); sole.castShadow = true; sole.map = strisce; sole.shadow.mapSize.set(2048, 2048); sole.shadow.camera.near = 6; sole.shadow.camera.far = 26; sole.shadow.radius = 5; sole.shadow.bias = -0.0006; sole.shadow.normalBias = 0.02; S.add(sole, sole.target); const cielo = new T.HemisphereLight('#ffffff', '#ffd9c2', 1.6); S.add(cielo);

  const ALZA = 0.42, raggio = new T.Raycaster();
  // Quello che una scena può chiedere al palco: pulsanti, titolo grande, velo di colore, cosa c'è sotto il dito.
  const mio = (i) => ({ R, ALZA, corto() { const v = this.vista(); return lim((v.w * 1.98 - v.h) / 2, 0, 1); }, el: () => $('pannello'), vista: () => { const h = 2 * Math.tan(cam.fov * Math.PI / 360) * (cam.userData.d + 0.26); return { w: h * cam.aspect, h }; }, colpito: (o) => { o.updateWorldMatrix(true, false); return raggio.intersectObject(o, true).length > 0; },
    pannello: (h) => { if (i === ora) { $('pannello').innerHTML = h || ''; document.body.classList.toggle('conP', !!h); } }, titolo: (h) => { if (i === ora) $('titolo').innerHTML = h || ''; },
    velo: (c) => { if (i !== ora) return; const v = $('velo'); v.className = ''; if (c) { v.style.setProperty('--v', c); void v.offsetWidth; v.className = 'su'; } else v.className = 'via'; } });
  const pronte = {}, scena = (i) => pronte[i] ||= (() => { const o = SCENE[i].fa(st, mio(i)), p = new T.Group(); p.add(o.g); p.visible = false; S.add(p); return { ...o, p }; })();
  let ora = lim(leggi('banco-scena', 0), 0, SCENE.length - 1), via = null, entra = 0, verso = 1, sfondo = 0, vasca = null, palcoY = 0, tinta = new T.Color(SCENE[ora].c), parole = [];
  const metaTinta = () => new T.Color(COLORI[sfondo] || pronte[ora]?.colore?.() || SCENE[ora].c);

  function sottotitolo(s) {
    parole.forEach(clearTimeout); parole = []; const q = $('sotto'); q.innerHTML = '';
    (s.match(/\*[^*]+\*\S*|\S+/g) || []).forEach((w, i) => { const e = document.createElement('span'), f = w.match(/^\*(.+)\*(.*)$/); if (f) { const m = document.createElement('em'); m.textContent = f[1]; e.append(m, f[2]); } else e.textContent = w; if (i) q.append(' '); q.append(e); parole.push(setTimeout(() => e.classList.add('su'), calmo.matches ? 0 : 380 + i * 130)); });
    const scuro = metaTinta().getHSL({}).l < 0.05; document.body.style.setProperty('--ev', scuro ? '#ef5a1c' : '#17110d');
  }
  function vai(i, d) {
    i = (i + SCENE.length) % SCENE.length; if (i === ora && entra) return; if (via) via.s.p.visible = false;
    via = entra ? { s: scena(ora), t: 0 } : null; verso = d; ora = i; sfondo = 0; entra = 0.0001; $('pannello').innerHTML = $('titolo').innerHTML = ''; $('velo').className = ''; document.body.classList.remove('conP'); const s = scena(i); s.p.visible = true; s.entra?.(); mostra(); salva('banco-scena', i);
  }
  function mostra() { const s = SCENE[ora]; $('info').firstElementChild.textContent = s.nome; sottotitolo(s.s); $('scrivi').classList.toggle('su', !!s.scrivi); $('colore').firstElementChild.style.background = '#' + metaTinta().getHexString(); [...$('lista').children].forEach((b, k) => b.setAttribute('aria-current', k === ora)); }

  function misura() { const w = innerWidth, h = innerHeight, a = w / h; R.setSize(w, h, false); cam.aspect = a; const tan = Math.tan(cam.fov * Math.PI / 360); cam.userData.d = Math.max(3.75 / (2 * tan * a), 6.7 / (2 * tan)); cam.updateProjectionMatrix(); }
  addEventListener('resize', misura); misura();

  /* Il dito, riportato sul piano degli oggetti */
  const piano = new T.Plane(new T.Vector3(0, 0, 1), -0.4), v2 = new T.Vector2(), pt = (e) => { v2.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); raggio.setFromCamera(v2, cam); const q = new T.Vector3(); raggio.ray.intersectPlane(piano, q); q.y -= ALZA; return q; };
  // Un solo dito comanda. La velocità si misura nel tempo, non per evento: così un colpetto vale uguale su ogni telefono.
  let dito = null; const C = $('c');
  const sposta = (e) => { const d = dito; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 7) d.m = true; if (!d.m) return; const q = pt(e), dt = Math.max(e.timeStamp - d.t, 1) / 1000, dq = q.clone().sub(d.q); if (dq.lengthSq() < 1e-8) return; d.v.lerp(dq.clone().divideScalar(dt), 1 - Math.exp(-dt * 45)); d.t = e.timeStamp; scena(ora).muovi?.(q, dq, q.clone().sub(d.a)); d.q = q; };
  C.addEventListener('pointerdown', (e) => { if (dito) return; $('testo').blur(); try { C.setPointerCapture(e.pointerId); } catch {} const q = pt(e); dito = { id: e.pointerId, a: q, q, x: e.clientX, y: e.clientY, m: false, v: new T.Vector3(), t: e.timeStamp }; scena(ora).giu?.(q); });
  C.addEventListener('pointermove', (e) => { if (dito && e.pointerId === dito.id) sposta(e); });
  const lascia = (e) => { if (!dito || e.pointerId !== dito.id) return; if (e.type === 'pointerup') sposta(e); const d = dito; dito = null; if (e.timeStamp - d.t > 90) d.v.set(0, 0, 0); scena(ora).su?.(d.q, !d.m && e.type === 'pointerup', d.v, d.q.clone().sub(d.a)); if (!d.m) navigator.vibrate?.(8); };
  for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) C.addEventListener(k, lascia);
  // Alcune app che ospitano la pagina si prendono lo scorrimento: qui resta alla scena.
  for (const k of ['touchstart', 'touchmove']) C.addEventListener(k, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });

  $('pannello').onclick = (e) => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) scena(ora).clic?.(b.dataset.a); };
  $('prima').onclick = () => vai(ora - 1, -1); $('dopo').onclick = () => vai(ora + 1, 1);
  $('colore').onclick = () => { sfondo = (sfondo + 1) % COLORI.length; mostra(); };
  $('lista').innerHTML = SCENE.map((s, i) => `<button data-i="${i}"><i style="background:${s.c}"></i><span><b>${s.nome}</b>${(s.s || s.b).replace(/\*/g, '')}</span></button>`).join('');
  $('lista').onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { $('dElenco').close(); const i = +b.dataset.i; if (i !== ora) vai(i, i > ora ? 1 : -1); } };
  $('tutte').onclick = () => $('dElenco').showModal(); $('info').onclick = () => { const s = SCENE[ora]; $('t2').textContent = s.nome; $('i1').textContent = s.t; $('i2').textContent = s.a[0].toUpperCase() + s.a.slice(1); $('i3').textContent = s.da; $('dInfo').showModal(); };
  document.querySelectorAll('dialog').forEach((d) => { d.onclick = (e) => { if (e.target === d || e.target.closest('.chiudi')) d.close(); }; });
  $('testo').value = st.testo; $('testo').oninput = (e) => { st.testo = e.target.value; salva('banco-testo', st.testo); }; $('testo').onkeydown = (e) => { if (e.key === 'Enter') e.target.blur(); };
  document.addEventListener('keydown', (e) => { if (e.target.matches('input') || document.querySelector('dialog[open]')) return; if (e.key === 'ArrowRight') vai(ora + 1, 1); if (e.key === 'ArrowLeft') vai(ora - 1, -1); });

  let prima = performance.now(), tempo = 0, lenti = 0, fermo = false;
  function passo(dt) {
    tempo += dt; const s = scena(ora), t = calmo.matches ? 0 : tempo;
    // Chi entra arriva dal basso ruotando e si assesta; chi esce viene verso la camera e sparisce.
    entra = Math.min(1, entra + dt / (calmo.matches ? 0.01 : 0.85)); const e = 1 - Math.pow(1 - entra, 4), r = Math.sin(entra * Math.PI * 2.2) * Math.exp(-entra * 5) * 0.12;
    s.p.position.set(verso * (1 - e) * 2.4, ALZA + palcoY - (1 - e) * 5.5, (1 - e) * 4); s.p.rotation.set((1 - e) * -0.9, verso * (1 - e) * 1.2, verso * ((1 - e) * 0.8 + r)); s.p.scale.setScalar(1);
    if (via) { via.t += dt / 0.42; const k = via.t * via.t; via.s.p.position.set(-verso * k * 2.6, ALZA + k * 3.4, k * 6.5); via.s.p.rotation.set(k * 0.7, -verso * k * 0.9, -verso * k * 0.5); if (via.t >= 1) { via.s.p.visible = false; via = null; } }
    s.p.updateWorldMatrix(true, false); s.tick(dt, t); if (via) via.s.tick(dt, t);
    palcoY = lerp(palcoY, s.palco?.() || 0, Math.min(1, dt * 5)); S.position.y = 0; const vas = s.sfondo?.(sfondo ? metaTinta() : null); if (vas && vas !== vasca) { vasca && S.remove(vasca); vasca = vas; S.add(vasca); } if (vasca) { vasca.visible = !!vas; }
    document.body.classList.toggle('chiaro', sfondo ? metaTinta().getHSL({}).l > 0.6 : !!s.chiaro?.());
    tinta.lerp(metaTinta(), Math.min(1, dt * 5)); muro.material.color.copy(tinta); S.background = muro.material.color; const l = tinta.getHSL({}).l; { const k = l > 0.55 ? [3.5, 1.5] : vas ? [3.6, 1.5] : l < 0.02 ? [11, 1.6] : [6.1, 1.6], m = Math.min(1, dt * 5); sole.intensity = lerp(sole.intensity, k[0], m); cielo.intensity = lerp(cielo.intensity, k[1], m); } s.uni?.fondo.value.copy(tinta).multiplyScalar(0.72);
    sole.position.x = -5.2 + Math.sin(t * 0.17) * 0.9; sole.position.y = 7.6 + Math.cos(t * 0.13) * 0.5;
    const d = cam.userData.d; cam.position.set(Math.sin(t * 0.35) * 0.16, Math.cos(t * 0.28) * 0.12 - 0.1, d); cam.lookAt(0, 0, 0);
    if (SCENE[ora].nome === 'Contatore') conta(s.valore().toLocaleString('it-IT'), ''); else if (ultimo) { ultimo = ''; $('info').lastElementChild.textContent = 'Come è fatto'; }
  }
  let ultimo = ''; const conta = (n, t) => { const k = n + t; if (k !== ultimo) { ultimo = k; $('info').lastElementChild.textContent = k; } };
  function giro(t) {
    const vero = (t - prima) / 1000; prima = t; if (!fermo) { passo(Math.min(0.034, Math.max(0.001, vero))); R.render(S, cam); }
    // Se il telefono fatica, abbassa la definizione prima della fluidità.
    if (tempo > 2 && vero > 0.03 && vero < 0.3) { if (++lenti > 40 && dpr > 1.1) { dpr = Math.max(1, dpr - 0.4); R.setPixelRatio(dpr); misura(); if (dpr < 1.3) sole.shadow.mapSize.set(1024, 1024), sole.shadow.map?.dispose(), (sole.shadow.map = null); lenti = 0; } } else lenti = Math.max(0, lenti - 0.5);
    requestAnimationFrame(giro);
  }
  window.banco = { vai, passo: (n, dt = 1 / 60) => { fermo = true; for (let i = 0; i < n; i++) passo(dt); R.render(S, cam); }, scena, SCENE, libera: () => { fermo = false; } };
  vai(ora, 1); passo(0.001); R.render(S, cam); $('attesa').classList.add('via'); requestAnimationFrame(giro);
  // Le altre scene si preparano una alla volta mentre guardi la prima.
  let k = 0; const prepara = () => { if (k >= SCENE.length) return; const i = k++, nuova = !pronte[i]; const s = scena(i); if (nuova && i !== ora) { s.p.visible = true; R.compile(S, cam); s.p.visible = false; } setTimeout(prepara, 220); }; setTimeout(prepara, 1500);
}
