// Siesta de Cangrejos: música tranquila, olas y efectos (assets GPLv3)
"use strict";
const AU = { ctx: null, sfx: {}, musica: true, sonido: true, noche: false, prox: 0, pistas: {} };
try { const s = JSON.parse(localStorage.getItem("siesta_audio") || "{}"); AU.musica = s.musica !== false; AU.sonido = s.sonido !== false; } catch (e) { /* sin guardado */ }
function guardarAudio() { try { localStorage.setItem("siesta_audio", JSON.stringify({ musica: AU.musica, sonido: AU.sonido })); } catch (e) { /* sin guardado */ } }

function iniciarAudio() {
  if (AU.ctx) { if (AU.ctx.state !== "running") AU.ctx.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
  AU.ctx = new C();
  AU.salida = AU.ctx.createGain(); AU.salida.gain.value = .7; AU.salida.connect(AU.ctx.destination);
  for (const k in SONIDOS) {
    const b = atob(SONIDOS[k].split(",")[1]), u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    AU.ctx.decodeAudioData(u.buffer, a => AU.sfx[k] = a, () => { });
  }
  setInterval(tic, 150);
}
function sonar(n, vol = 1, tono = 1, en = 0) {
  if (!AU.ctx || !AU.sonido || !AU.sfx[n]) return;
  const s = AU.ctx.createBufferSource(), g = AU.ctx.createGain();
  s.buffer = AU.sfx[n]; s.playbackRate.value = tono * (.96 + Math.random() * .08); g.gain.value = vol;
  s.connect(g); g.connect(AU.salida); s.start(AU.ctx.currentTime + en);
}
function tic() {
  const quiere = AU.musica && !document.hidden ? (!document.getElementById("menu").hidden ? "menu" : AU.noche ? "noche" : "dia") : null;
  if (quiere && !AU.pistas[quiere]) { const a = new Audio("musica/" + quiere + ".mp3"); a.loop = true; a.volume = 0; AU.pistas[quiere] = a; }
  for (const n in AU.pistas) {
    const a = AU.pistas[n], meta = n === quiere ? .28 : 0;
    if (meta && a.paused) a.play().catch(() => { });
    a.volume = Math.max(0, Math.min(1, a.volume + Math.max(-.02, Math.min(.02, meta - a.volume))));
    if (!meta && a.volume < .005 && !a.paused) a.pause();
  }
  // olas cada pocos segundos; aves de día y grillos de noche
  const t = AU.ctx.currentTime;
  if (document.hidden || t < AU.prox) return;
  sonar("amb_lap_" + (1 + Math.random() * 3 | 0), .5, .85);
  if (Math.random() < .35) sonar(AU.noche ? "amb_cricket_" + (1 + Math.random() * 2 | 0) : "amb_bird_" + (1 + Math.random() * 2 | 0), .3, 1, .6);
  AU.prox = t + 2 + Math.random() * 3;
}
document.addEventListener("visibilitychange", () => { if (document.hidden) for (const n in AU.pistas) AU.pistas[n].pause(); });
