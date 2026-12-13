// Shattered Ancient: musica de batalla propia, hecha al vuelo; entra cuando hay pelea y crece con ella
"use strict";

let ac = null, salida = null, ruidoBuf = null, siguiente = 0, paso16 = 0, fuerza = 0, calma = 0, vistoBajas = -1, vistoTorres = -1;
function prenderAudio() {
  const A = window.AudioContext || window.webkitAudioContext;
  if (!A) return;
  if (!ac) {
    ac = new A(); salida = ac.createGain(); salida.gain.value = 0; salida.connect(ac.destination);
    ruidoBuf = ac.createBuffer(1, ac.sampleRate * .4, ac.sampleRate);
    const d = ruidoBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state === "suspended") ac.resume();
}
addEventListener("pointerdown", prenderAudio); addEventListener("keydown", prenderAudio);
function nota_(tipo, f, t, dur, vol, hasta) {
  const o = ac.createOscillator(), v = ac.createGain();
  o.type = tipo; o.frequency.setValueAtTime(f, t);
  if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
  v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(v); v.connect(salida); o.start(t); o.stop(t + dur + .02);
}
function golpeRuido(t, dur, vol, corte, tipo = "highpass") {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
  s.buffer = ruidoBuf; f.type = tipo; f.frequency.value = corte;
  v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(v); v.connect(salida); s.start(t); s.stop(t + dur);
}
const hz = n => 110 * Math.pow(2, n / 12);   // 0 = La grave
const RAICES = [0, 0, -4, -2, 0, 0, 3, -5];
function tocarPaso(t, i, nivel) {
  const c = i % 16, r = RAICES[(i / 16 | 0) % RAICES.length];
  if (c === 0 || c === 6 || c === 8 || (nivel > 1 && c === 14)) nota_("sine", 120, t, .22, .9, 42);       // tambor grande
  if (c === 4 || c === 12) { golpeRuido(t, .16, .35, 1500, "bandpass"); nota_("triangle", 190, t, .1, .25, 120); }
  if (c % 2 === 0 || nivel > 1) golpeRuido(t, .03, c % 4 === 0 ? .12 : .07, 7000);
  if (c % 2 === 0) nota_("sawtooth", hz(r - 12 + (c % 8 === 6 ? 7 : 0)), t, .13, .16);                    // bajo
  if (nivel > 1) { const m = [12, 19, 15, 19, 24, 19, 15, 19][c % 8]; nota_("square", hz(r + m), t, .09, .05); }
  if (c === 0) for (const m of [0, 3, 7]) nota_("sawtooth", hz(r + m), t, nivel > 1 ? .9 : 1.4, .045);    // metales
}
function fanfarria(notas, dur, tipo = "square") {
  if (!ac || !ajustes.volM) return;
  const v = ac.createGain(); v.gain.value = ajustes.volM * .5; v.connect(ac.destination);
  notas.forEach((n, i) => {
    const o = ac.createOscillator(), e = ac.createGain(), t = ac.currentTime + i * dur;
    o.type = tipo; o.frequency.value = hz(n);
    e.gain.setValueAtTime(.18, t); e.gain.exponentialRampToValueAtTime(.0001, t + dur * (i === notas.length - 1 ? 3 : 1.1));
    o.connect(e); e.connect(v); o.start(t); o.stop(t + dur * 3.1);
  });
}
// al volver a la vida: campana, un soplo que sube y un acorde brillante
function sonidoRevivir() {
  sonar("bell", .9); sonar("teleport", .5);
  if (!ac || !ajustes.volS) return;
  const v = ac.createGain(); v.gain.value = Math.min(1, ajustes.volS) * .55; v.connect(ac.destination);
  const nota = (tipo, n, cuando, dur, vol, hasta) => {
    const o = ac.createOscillator(), e = ac.createGain(), t = ac.currentTime + cuando;
    o.type = tipo; o.frequency.setValueAtTime(hz(n), t);
    if (hasta !== undefined) o.frequency.exponentialRampToValueAtTime(hz(hasta), t + dur);
    e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(vol, t + .02); e.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(e); e.connect(v); o.start(t); o.stop(t + dur + .05);
  };
  nota("sine", 3, 0, .4, .25, 27);                                               // el soplo que sube
  [15, 19, 22, 27, 31].forEach((n, i) => nota("triangle", n, .08 + i * .075, .35, .3));   // do mi sol do mi
  for (const n of [27, 31, 34]) { nota("triangle", n, .48, 1.1, .2); nota("sine", n + 12, .48, .9, .07); }   // el acorde final
}
// cuanta pelea hay alrededor: 0 nada, 1 batalla, 2 batalla grande
function tension() {
  if (pantalla !== "juego" || !yo || !J.est || J.intro > 0 || J.fin || !vivo(yo)) return 0;
  const rivales = J.heroes.filter(h => h.team !== yo.team && vivo(h) && veEquipo(yo.team, h) && dist(yo, h) < 130).length;
  const est = J.est[yo.team], otro = J.est[1 - yo.team];
  const torre = J.u.some(t => estructura(t) && t.hp > 0 && t.golpe > 0 && dist(t, yo) < 190);
  const goo = J.u.some(u => u.jefe && u.hp > 0 && u.hp < u.max && dist(yo, u) < 130);
  if (rivales >= 2 || (rivales && yo.hp < yo.max * .4) || (rivales && torre) || goo || (est.base.golpe > 0)) return 2;
  return rivales || torre ? 1 : 0;
}
let nivelBatalla = 0;
function musicaBatalla(dt) {
  if (!ac) return;
  const t = tension();
  if (t >= nivelBatalla && t > 0) { nivelBatalla = t; calma = 5; }
  else if ((calma -= dt) <= 0) nivelBatalla = t;
  const meta = nivelBatalla && !document.hidden ? 1 : 0;
  fuerza += Math.sign(meta - fuerza) * Math.min(Math.abs(meta - fuerza), dt * (meta ? 1.6 : .45));
  salida.gain.value = fuerza * ajustes.volM * .42;
  if (fuerza <= 0 || !ajustes.volM) { siguiente = 0; paso16 = 0; return; }
  if (!siguiente || siguiente < ac.currentTime) siguiente = ac.currentTime + .05;
  const dur = 60 / (nivelBatalla > 1 ? 148 : 128) / 4;
  while (siguiente < ac.currentTime + .2) { tocarPaso(siguiente, paso16++, nivelBatalla); siguiente += dur; }
}
// golpes de musica en los momentos grandes
function musicaMomentos() {
  if (pantalla !== "juego" || !yo || !J.est) { vistoBajas = vistoTorres = -1; return; }
  const mias = J.heroes.reduce((a, h) => a + (h.team === yo.team ? h.kills : 0), 0);
  const caidas = J.u.filter(u => u.tipo === "torre" && u.hp <= 0).length;
  if (vistoBajas >= 0 && mias > vistoBajas) fanfarria([12, 19, 24], .11);
  if (vistoTorres >= 0 && caidas > vistoTorres) fanfarria([0, 7, 12, 16], .14, "sawtooth");
  vistoBajas = mias; vistoTorres = caidas;
}
// el grito de Goo: un rugido grave que baja, con temblor y burbujeo
function rugido() {
  sonar("boss", 1); sonar("challenge", .8);
  prenderAudio();
  if (!ac || !ajustes.volS) return;
  const t = ac.currentTime, v = ac.createGain(), filtro = ac.createBiquadFilter(), tiembla = ac.createOscillator(), cuanto = ac.createGain();
  filtro.type = "lowpass"; filtro.frequency.setValueAtTime(900, t); filtro.frequency.exponentialRampToValueAtTime(160, t + 1.7);
  v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(.7 * ajustes.volS, t + .18); v.gain.setValueAtTime(.7 * ajustes.volS, t + .9); v.gain.exponentialRampToValueAtTime(.0001, t + 1.8);
  tiembla.frequency.value = 23; cuanto.gain.value = 16; tiembla.connect(cuanto); tiembla.start(t); tiembla.stop(t + 1.85);
  for (const f of [88, 61, 44]) {
    const o = ac.createOscillator(); o.type = "sawtooth";
    o.frequency.setValueAtTime(f * 1.5, t); o.frequency.exponentialRampToValueAtTime(f * .6, t + 1.7);
    cuanto.connect(o.frequency); o.connect(filtro); o.start(t); o.stop(t + 1.85);
  }
  const s = ac.createBufferSource(), r = ac.createBiquadFilter(), rv = ac.createGain();
  s.buffer = ruidoBuf; s.loop = true; r.type = "bandpass"; r.frequency.value = 320; rv.gain.value = .9;
  s.connect(r); r.connect(rv); rv.connect(v); s.start(t); s.stop(t + 1.8);
  filtro.connect(v); v.connect(ac.destination);
}
