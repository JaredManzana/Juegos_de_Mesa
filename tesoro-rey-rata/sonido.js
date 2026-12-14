/* Sonidos (grabaciones de Pixel Dungeon mezcladas) y música de fondo. */
"use strict";
const Sonido = (() => {
  const NOMBRES = "gold step door_open unlock chains hit hit_strong levelup badge item mimic bones puff wood_break shatter bell click trumpet_note harp_note teleport grass secret mastery water amb_rat_1 amb_rat_2 amb_drip_1 amb_drip_2 amb_bat_1 amb_chime rocks miss".split(" ");
  const PISTAS = [
    ["auto", "La del piso"], ["theme_1", "Tema del calabozo"], ["theme_2", "Tema tranquilo"], ["sewers_1", "Cañerías"],
    ["sewers_2", "Cañerías, otra"], ["prison_1", "Prisión"], ["caves_1", "Cuevas"], ["city_1", "Ciudad"],
    ["halls_1", "Salones"], ["theme_finale", "Gran final"], ["no", "Sin música"],
  ];
  const op = Object.assign({ pista: "auto", volMus: 0.4, efectos: true }, leer("rr_sonido"));
  const buf = {}, ultimo = {};
  let ctx = null, salida = null, musica = null, sonando = "", delPiso = "theme_1";

  function leer(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
  function guardar() { try { localStorage.setItem("rr_sonido", JSON.stringify(op)); } catch (e) {} }

  function despertar() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor();
      comp.connect(ctx.destination);
      salida = comp;
      for (const n of NOMBRES) fetch(`snd/${n}.mp3`).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a, (b) => (buf[n] = b))).catch(() => {});
    }
    if (ctx.state === "suspended") ctx.resume();
    tocar();
  }

  function son(n, o = {}) {
    if (!op.efectos || !ctx || !buf[n]) return; // si aún no cargó, no suena tarde
    const t = ctx.currentTime;
    if (t - (ultimo[n] || 0) < (o.cada || 0.04)) return;
    ultimo[n] = t;
    const f = ctx.createBufferSource(), g = ctx.createGain();
    f.buffer = buf[n];
    f.playbackRate.value = o.tono || 1;
    g.gain.value = o.vol == null ? 0.5 : o.vol;
    f.connect(g); g.connect(salida);
    f.start(t + (o.en || 0));
  }

  function tocar() {
    const quiere = op.pista === "auto" ? delPiso : op.pista;
    if (!musica) { musica = new Audio(); musica.loop = true; }
    musica.volume = op.volMus;
    if (quiere === "no") { musica.pause(); sonando = ""; return; }
    if (sonando !== quiere) { sonando = quiere; musica.src = `mus/${quiere}.ogg`; }
    if (ctx && musica.paused && !document.hidden) musica.play().catch(() => {});
  }

  document.addEventListener("visibilitychange", () => {
    if (!musica) return;
    if (document.hidden) musica.pause(); else tocar();
  });

  return {
    PISTAS, op, despertar, son,
    piso(p) { delPiso = p; tocar(); },
    poner(k, v) { op[k] = v; guardar(); tocar(); },
  };
})();
