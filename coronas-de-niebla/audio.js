// Coronas de Niebla: musica, ambiente y efectos de Pixel Dungeon (GPLv3)
"use strict";

const SONIDOS = { golpe: "hit", tajo: "hit_slash", flecha: "hit_arrow", magia: "hit_magic", rayo: "lightning", zap: "zap", estallido: "blast", nivel: "levelup", oro: "gold",
  ave1: "amb_bird_1", ave2: "amb_bird_2", paloma: "amb_coo", grillo1: "amb_cricket_1", grillo2: "amb_cricket_2", viento1: "amb_wind_1", viento2: "amb_wind_2", lobo: "howl",
  beber: "drink", objeto: "item", talar: "chop", obra: "hammer", campana: "bell", muerte: "death", click: "click", listo: "badge", salto: "teleport", derrumbe: "rocks", alarma: "alert", curar: "charms" };

const AU = { ctx: null, sfx: {}, ultimo: {}, musica: true, sonido: true, pelea: 0, noche: false, prox: 0, dia: "dia1", eraNoche: null };
try { const s = JSON.parse(localStorage.getItem("coronas_audio") || "{}"); if (s.musica === false) AU.musica = false; if (s.sonido === false) AU.sonido = false; } catch (e) { /* sin guardado */ }
const guardarAudio = () => { try { localStorage.setItem("coronas_audio", JSON.stringify({ musica: AU.musica, sonido: AU.sonido })); } catch (e) { /* sin guardado */ } };

function iniciarAudio() {
  if (AU.ctx) { if (AU.ctx.state === "suspended") AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AU.ctx = new C();
  AU.gs = AU.ctx.createGain(); AU.gs.gain.value = .6; AU.gs.connect(AU.ctx.destination);
  for (const k in SONIDOS) fetch(RECURSOS.son[SONIDOS[k]]).then(r => r.arrayBuffer()).then(b => AU.ctx.decodeAudioData(b)).then(a => AU.sfx[k] = a).catch(() => { });
  setInterval(musicaTic, 120);
}
function sonar(n, vol = 1, cada = .08) {
  if (!AU.ctx || !AU.sonido || !AU.sfx[n]) return;
  const t = AU.ctx.currentTime;
  if (t - (AU.ultimo[n] || -9) < cada) return;
  AU.ultimo[n] = t;
  const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain();
  s.buffer = AU.sfx[n]; s.playbackRate.value = .94 + Math.random() * .12; g.gain.value = vol;
  s.connect(g); g.connect(AU.gs); s.start();
}
// musica de Pixel Dungeon con fundido entre pistas, y ambiente segun la hora y el mapa
const PISTAS = {}, VOL_MUSICA = .45;
function pista(n) {
  if (!PISTAS[n]) { const a = new Audio("musica/" + n + ".mp3"); a.loop = n !== "victoria" && n !== "dia1" && n !== "dia2"; a.volume = 0; a.onended = () => { AU.dia = AU.dia === "dia1" ? "dia2" : "dia1"; }; PISTAS[n] = a; }
  return PISTAS[n];
}
function pistaQueToca() {
  if (!G || !$("#menu").hidden) return "menu";
  if (G.fin) return G.jug[V.yo].equipo === G.fin.ganador ? "victoria" : "noche";
  if (AU.pelea > 0) return "pelea";
  return AU.noche ? "noche" : AU.dia;
}
function musicaTic() {
  const c = AU.ctx; if (!c) return;
  const quiere = AU.musica && !document.hidden ? pistaQueToca() : null;
  if (quiere) { const a = pista(quiere); if (a.paused && !a.ended) a.play().catch(() => { }); else if (a.ended && quiere !== "victoria") { a.currentTime = 0; a.play().catch(() => { }); } }
  for (const n in PISTAS) {
    const a = PISTAS[n], meta = n === quiere ? VOL_MUSICA : 0;
    const v = a.volume + limita(meta - a.volume, -.03, .03);
    a.volume = limita(v, 0, 1);
    if (!meta && v <= .001 && !a.paused) { a.pause(); if (n === "pelea" || n === "victoria") a.currentTime = 0; }
  }
  if (AU.pelea > 0) AU.pelea -= .12;
  ambienteSonoro();
}
function ambienteSonoro() {
  if (!G || !$("#menu").hidden || G.fin) { AU.eraNoche = null; return; }
  if (AU.eraNoche !== null && AU.eraNoche !== AU.noche) sonar(AU.noche ? "lobo" : "campana", .7, 2);
  AU.eraNoche = AU.noche;
  const ahora = AU.ctx.currentTime;
  if (ahora < AU.prox) return;
  const nieve = G.mapa.tema === "nieve", lista = nieve ? ["viento1", "viento2"] : AU.noche ? ["grillo1", "grillo2"] : ["ave1", "ave2", "paloma"];
  sonar(lista[Math.random() * lista.length | 0], nieve ? .35 : .5, 1);
  AU.prox = ahora + (nieve ? 3 : 2.5) + Math.random() * 5;
}
