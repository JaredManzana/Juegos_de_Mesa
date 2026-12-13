// Shattered Ancient: sonidos de habilidades, objetos, monstruos, avisos y ambiente.
// Cada uno se mezcla a partir de grabaciones de Shattered Pixel Dungeon (GPLv3) y capas de aire, golpe grave y eco.
"use strict";

const SR = 32000;
const MUESTRAS = ("alert amb_bird_1 amb_bird_2 amb_coo amb_cricket_1 amb_cricket_2 amb_frog_1 amb_frog_2 amb_gurgle_1 amb_gurgle_2 amb_ice_1 amb_ice_2 " +
  "amb_lava_1 amb_moan_1 amb_moan_2 amb_rumble amb_skitter_1 amb_splash_1 amb_splash_2 amb_thunder_far_1 amb_thunder_near_1 amb_thunder_near_2 amb_trickle_1 amb_whisper_1 amb_whisper_2 amb_wind_1 amb_wind_2 " +
  "atk_crossbow atk_spiritbow badge beacon bee bell blast bones boss burning chains challenge chargeup charms chop click cursed death debris debuff degrade dewdrop drink eat evoke falling gas ghost gold hammer harp_note health_warn " +
  "hit hit_arrow hit_crush hit_magic hit_parry hit_slash hit_stab hit_strong howl item levelup lightning lullaby mastery meld mimic mine miss plant puff ray reap rocks rocks_light rope saw scan shatter sheep step stone_set teleport tomb trample trap tree_fall trumpet_note unlock wall_break_1 water wood_break zap").split(" ");
const CRUDOS = {};                 // grabaciones ya decodificadas
const semi = n => Math.pow(2, n / 12);

// ------------------------------------------------------------ la mesa de mezcla: capas que se pintan fuera de linea
function mesa(o, seco, eco) {
  let s = 12345;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const ruido = o.createBuffer(1, SR * 2, SR);
  { const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = azar() * 2 - 1; }
  const filtro = (tipo, f, q = .7) => { const n = o.createBiquadFilter(); n.type = tipo; n.frequency.value = f; n.Q.value = q; return n; };
  const salida = (nodo, rev) => { nodo.connect(seco); if (rev) { const g = o.createGain(); g.gain.value = rev; nodo.connect(g); g.connect(eco); } };
  // volumen que entra en "a", se sostiene y se apaga hasta t+d
  const envuelve = (t, d, v, a = .005, cola = .6) => {
    const g = o.createGain();
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    g.gain.setValueAtTime(v, t + Math.max(a, d * (1 - cola))); g.gain.exponentialRampToValueAtTime(.001, t + Math.max(a + .01, d));
    return g;
  };
  const sube = (p, t, d, de, a) => { p.setValueAtTime(Math.max(1, de), t); p.exponentialRampToValueAtTime(Math.max(1, a), t + d); };
  const api = {
    azar,
    // una grabacion: nombre, cuando, velocidad (menor = mas grave y grande), volumen
    m(nombre, t = 0, vel = 1, vol = 1, x = {}) {
      let buf = CRUDOS[nombre];
      if (!buf) return api;
      if (x.alreves) { const c = o.createBuffer(1, buf.length, buf.sampleRate), d = c.getChannelData(0); d.set(buf.getChannelData(0)); d.reverse(); buf = c; }
      const n = o.createBufferSource(), largo = Math.min(x.d || 9, buf.duration / vel);
      n.buffer = buf; n.playbackRate.value = vel;
      let fin = n;
      if (x.lp) { const f = filtro("lowpass", x.lp); fin.connect(f); fin = f; }
      if (x.hp) { const f = filtro("highpass", x.hp); fin.connect(f); fin = f; }
      const g = envuelve(t, largo, vol, x.a, x.cola === undefined ? .35 : x.cola);
      fin.connect(g); salida(g, x.rev === undefined ? .25 : x.rev);
      n.start(t); n.stop(t + largo + .05);
      return api;
    },
    // golpe grave de cuerpo: lo que se siente en el pecho
    boom(t = 0, vol = 1, f = 90, d = .5) {
      const n = o.createOscillator(), g = envuelve(t, d, vol, .004, .9);
      sube(n.frequency, t, d, f * 1.8, f * .35);
      n.connect(g); salida(g, .15); n.start(t); n.stop(t + d + .02);
      return api.aire(t, Math.min(.12, d), vol * .7, 900, 120, { tipo: "lowpass", a: .002 });
    },
    // aire: ruido que barre de una altura a otra (tajos, vuelos, viento, fuego)
    aire(t, d, vol, de, a, x = {}) {
      const n = o.createBufferSource(), f = filtro(x.tipo || "bandpass", de, x.q || .9), g = envuelve(t, d, vol, x.a === undefined ? d * .35 : x.a, x.cola === undefined ? .6 : x.cola);
      n.buffer = ruido; n.loop = true;
      sube(f.frequency, t, d, de, a);
      n.connect(f); f.connect(g);
      if (x.tiembla) {
        const t2 = o.createGain(), l = o.createOscillator(), k = o.createGain();
        t2.gain.value = .6; l.frequency.value = x.tiembla; k.gain.value = .4; l.connect(k); k.connect(t2.gain); g.connect(t2);
        salida(t2, x.rev === undefined ? .25 : x.rev); l.start(t); l.stop(t + d);
      } else salida(g, x.rev === undefined ? .25 : x.rev);
      n.start(t, azar()); n.stop(t + d + .02);
      return api;
    },
    // zumbido de magia: voces un poco desafinadas y suaves, nunca pitidos
    aura(t, d, vol, f, f1 = f, x = {}) {
      for (const k of [1, 1.007, 1.5]) {
        const n = o.createOscillator(), filt = filtro("lowpass", x.lp || 2400), g = envuelve(t, d, vol / 3, x.a === undefined ? d * .3 : x.a, .6);
        n.type = x.onda || "triangle"; sube(n.frequency, t, d, f * k, f1 * k);
        if (x.vib) { const l = o.createOscillator(), c = o.createGain(); l.frequency.value = x.vib * (1 + (k - 1) * .2); c.gain.value = f * .02; l.connect(c); c.connect(n.frequency); l.start(t); l.stop(t + d); }
        n.connect(filt); filt.connect(g); salida(g, x.rev === undefined ? .5 : x.rev); n.start(t); n.stop(t + d + .02);
      }
      return api;
    },
    // campana o metal con armonicos de verdad
    campana(t, f, d, vol) {
      [[1, 1], [2.76, .6], [5.4, .35], [8.9, .15]].forEach(([k, v]) => {
        const n = o.createOscillator(), g = envuelve(t, d / Math.sqrt(k), vol * v * .5, .002, .97);
        n.frequency.value = Math.min(12000, f * k); n.connect(g); salida(g, .5); n.start(t); n.stop(t + d + .02);
      });
      return api;
    },
    // garganta de monstruo: grave, rota, con la boca abriendose y cerrandose
    bestia(t, d, vol, f = 60, x = {}) {
      const g = envuelve(t, d, vol, x.a || .12, .45), rasga = o.createWaveShaper(), junta = o.createGain(), curva = new Float32Array(512);
      for (let i = 0; i < 512; i++) curva[i] = Math.tanh((i / 256 - 1) * 6);
      rasga.curve = curva;
      const aspero = o.createGain(); aspero.gain.value = .55;
      const temblor = o.createBufferSource(), lento = filtro("lowpass", x.ronca || 32), cuanto = o.createGain();
      temblor.buffer = ruido; temblor.loop = true; temblor.connect(lento); lento.connect(cuanto); cuanto.gain.value = 6; cuanto.connect(aspero.gain); temblor.start(t); temblor.stop(t + d);
      for (const k of [1, 1.03, .5, 1.51]) {
        const n = o.createOscillator(); n.type = "sawtooth";
        n.frequency.setValueAtTime(f * k * .8, t); n.frequency.linearRampToValueAtTime(f * k * 1.35, t + d * .25); n.frequency.exponentialRampToValueAtTime(f * k * .6, t + d);
        const c = o.createGain(); c.gain.value = k < 1 ? .5 : .25; const rn = o.createGain(); rn.gain.value = f * k * .12; cuanto.connect(rn); rn.connect(n.frequency);
        n.connect(c); c.connect(junta); n.start(t); n.stop(t + d + .02);
      }
      junta.connect(rasga); rasga.connect(aspero);
      const boca = x.boca || [280, 620, 200];
      for (const [mult, q, v] of [[1, 2.5, 1], [2.4, 4, .45]]) {
        const fl = filtro("bandpass", boca[0] * mult, q), gv = o.createGain(); gv.gain.value = v;
        fl.frequency.setValueAtTime(boca[0] * mult, t); fl.frequency.linearRampToValueAtTime(boca[1] * mult, t + d * .3); fl.frequency.exponentialRampToValueAtTime(boca[2] * mult, t + d);
        aspero.connect(fl); fl.connect(gv); gv.connect(g);
      }
      const bajo = filtro("lowpass", 160), gb = o.createGain(); gb.gain.value = .5; aspero.connect(bajo); bajo.connect(gb); gb.connect(g);
      salida(g, .35);
      return api.aire(t, d, vol * .35, boca[1] * 2, boca[2], { tiembla: 24 });
    },
    // ---- ayudas
    varias(n, paso, fn) { for (let i = 0; i < n; i++) fn(i * paso, i); return api; },
    tajo(t, vol = 1, vel = 1) { return api.aire(t, .16, vol * .8, 700, 5200, { q: 1.4 }).m("hit_slash", t + .08, vel, vol); },
    acero(t, vol = 1, vel = 1) { return api.m("hit_parry", t, vel, vol).campana(t, 1800 * vel, .5, vol * .25); },
    trueno(t, vol = 1) { return api.m("lightning", t, .85, vol).m("amb_thunder_near_1", t + .03, 1, vol * .9, { d: 2 }).boom(t, vol, 65, .8); },
    hielo(t, vol = 1, vel = 1) { return api.m("shatter", t, vel, vol).m("amb_ice_1", t, vel * 1.1, vol * .7, { d: 1.2 }).aire(t, .5, vol * .3, 7000, 3000, { tipo: "highpass", rev: .5 }); },
    fuego(t, d, vol = 1) { return api.m("burning", t, .8, vol, { d }).aire(t, d, vol * .7, 1400, 250, { tipo: "lowpass", tiembla: 13 }); },
    piedra(t, vol = 1, vel = 1) { return api.m("rocks", t, vel * .8, vol).m("wall_break_1", t, vel * .7, vol * .6).boom(t, vol, 70, .6); },
    coro(t, d, vol, f, notas = [0, 7, 12, 16]) { for (const n of notas) api.aura(t, d, vol, f * semi(n), f * semi(n), { vib: 4.5, onda: "sawtooth", lp: 1100, rev: .9 }); return api; },
    cuerno(t, n, d, vol) { return api.m("trumpet_note", t, semi(n), vol, { d, rev: .45 }).m("trumpet_note", t + .012, semi(n - 12), vol * .7, { d, rev: .45 }); },
  };
  return api;
}

// ------------------------------------------------------------ las recetas: [duracion, mezcla]. Heroes inspirados en los de Dota.
const R = {
  // ---- Guerrero
  "warrior.0": [.7, b => b.aire(0, .3, .8, 300, 2000).m("trample", .05, .8, .9).m("hit_strong", .27, .85, 1).boom(.27, .8, 90, .35)],
  "warrior.1": [1.4, b => b.m("hit_parry", 0, .6, 1).campana(.01, 392, 1.2, .5).aura(.05, 1, .35, 196, 196).boom(0, .5, 100, .3)],
  "warrior.2": [1.1, b => b.varias(4, .2, t => b.aire(t, .24, .9, 500, 3200, { q: 1.6 }).m("hit_slash", t + .12, .8, .6))],
  "warrior.3": [1.8, b => b.bestia(0, .9, .8, 130, { boca: [420, 750, 350], ronca: 50 }).boom(0, .9, 60, .9).fuego(.2, 1.2, .35)],
  // ---- Mago
  "mage.0": [1, b => b.aire(0, .5, .6, 600, 3500).aura(0, .45, .4, 300, 900, { vib: 14 }).m("zap", 0, .8, .7).m("hit_magic", .42, .8, 1).boom(.42, .5, 110, .3)],
  "mage.1": [1.6, b => b.hielo(0, .9, .8).aire(0, .9, .5, 5000, 900).boom(.05, .5, 90, .4)],
  "mage.2": [.8, b => b.m("teleport", 0, 1.5, .8, { d: .5 }).aire(0, .18, .8, 4000, 300).aire(.2, .25, .9, 300, 4500).m("puff", .25, 1, .6)],
  "mage.3": [2.4, b => b.aire(0, 1, .9, 200, 1800, { a: .8, cola: .15, q: .6 }).m("falling", .1, .7, .8).boom(1, 1, 55, 1.2).m("blast", 1, .65, 1).m("debris", 1.1, .8, .8).fuego(1.05, 1.2, .7)],
  // ---- Picaro
  "rogue.0": [.9, b => b.m("meld", 0, 1, .8).aire(.1, .25, .5, 3000, 200).tajo(.3, 1, 1.15).m("hit_stab", .4, .9, 1)],
  "rogue.1": [1.2, b => b.m("puff", 0, .7, 1).m("gas", 0, .9, .7).aire(0, 1.1, .6, 1500, 250, { tipo: "lowpass", a: .05 })],
  "rogue.2": [1, b => b.m("miss", 0, 1.2, .8).m("hit_stab", .15, 1.1, .9).m("gas", .2, 1.6, .5, { d: .6 }).m("amb_gurgle_1", .18, 1.3, .7, { d: .5 })],
  "rogue.3": [1.3, b => b.aire(0, .25, .7, 300, 5000, { a: .2 }).m("reap", .2, 1, 1).m("hit_strong", .24, .8, 1).boom(.24, 1, 70, .5).campana(.25, 220, .9, .3)],
  // ---- Cazadora
  "huntress.0": [.9, b => b.m("atk_spiritbow", 0, .75, 1).aire(.05, .45, .7, 1200, 3600, { q: 3 }).m("hit_arrow", .5, .8, 1)],
  "huntress.1": [1.3, b => b.m("plant", 0, .7, 1).m("tree_fall", 0, 1.3, .6, { d: .7 }).m("rope", .25, .8, .9).m("trap", .35, .9, .8)],
  "huntress.2": [1.4, b => b.aire(0, 1.3, .8, 400, 2600, { q: 2 }).aire(.15, 1, .5, 2500, 700, { q: 3 }).m("amb_wind_1", 0, 1.3, .7, { d: 1.3 })],
  "huntress.3": [2.4, b => b.m("atk_spiritbow", 0, .7, 1).aire(.1, .6, .6, 700, 3000, { a: .5 }).varias(16, .1, t => b.m("hit_arrow", .6 + t + b.azar() * .08, .8 + b.azar() * .5, .7).aire(.45 + t, .16, .35, 4000, 1200, { q: 4 }))],
  // ---- Duelista
  "duelist.0": [.7, b => b.aire(0, .18, .9, 500, 4500).m("hit_stab", .14, 1, 1).acero(.15, .5, 1.2)],
  "duelist.1": [1, b => b.acero(0, 1, .9).acero(.09, .7, 1.1).aura(.05, .6, .25, 330, 330)],
  "duelist.2": [1.2, b => b.varias(6, .1, (t, i) => b.tajo(t, .7, 1 + i * .06)).aura(.55, .5, .3, 220, 440)],
  "duelist.3": [2, b => b.varias(8, .11, (t, i) => b.tajo(t, .8, .95 + (i % 3) * .15).acero(t + .09, .35, 1 + (i % 2) * .2)).m("reap", .95, .8, 1).boom(.95, 1, 70, .6)],
  // ---- Clerigo
  "cleric.0": [1.2, b => b.m("harp_note", 0, 1, .6).m("harp_note", .1, semi(4), .5).m("harp_note", .2, semi(7), .5).aura(0, 1, .35, 523, 523, { vib: 5 }).m("charms", .05, 1.1, .5)],
  "cleric.1": [1.8, b => b.coro(0, 1.5, .3, 262).campana(.05, 784, 1.3, .3).m("evoke", 0, .9, .6)],
  "cleric.2": [1.6, b => b.campana(0, 130, 1.5, .8).m("cursed", 0, .8, .8).boom(0, .6, 60, .7).aura(.1, 1.2, .4, 92, 87, { onda: "sawtooth", lp: 600 })],
  "cleric.3": [3, b => b.coro(0, 2.7, .3, 196, [0, 7, 12, 16, 19, 24]).campana(.3, 523, 2, .35).campana(.8, 659, 1.8, .3).campana(1.3, 784, 1.6, .3).boom(.3, .5, 80, .8).m("levelup", .2, .7, .4)],
  // ---- Carnicero (Pudge): cadena, gancho y carne
  "carnicero.0": [1.4, b => b.m("chains", 0, 1.1, 1).varias(5, .09, t => b.m("chains", t + .05, 1.3 + t * .5, .7)).aire(0, .55, .7, 400, 1800).m("hit_stab", .6, .6, 1).m("hit_crush", .6, .8, 1).boom(.6, .7, 80, .35)],
  "carnicero.1": [1.6, b => b.m("amb_gurgle_2", 0, .6, 1, { d: 1.5 }).m("gas", 0, .6, .8).aire(0, 1.5, .4, 500, 250, { tipo: "lowpass", tiembla: 7 }).m("amb_gurgle_1", .5, .5, .8)],
  "carnicero.3": [2, b => b.bestia(0, .8, .6, 75, { boca: [250, 500, 180] }).varias(5, .24, t => b.m("chop", .25 + t, .7, 1).m("hit_stab", .28 + t, .55, .9).m("amb_splash_1", .28 + t, .7, .6, { d: .25 }).boom(.25 + t, .6, 80, .2))],
  // ---- Espadachin (Juggernaut)
  "espadachin.0": [1.8, b => b.varias(9, .17, t => b.aire(t, .2, .8, 600, 3600, { q: 2 }).m("hit_slash", t + .1, 1.1, .45)).aire(0, 1.7, .4, 900, 1100, { tiembla: 11 })],
  "espadachin.1": [1.6, b => b.m("stone_set", 0, .8, 1).boom(0, .5, 90, .4).aura(.1, 1.3, .35, 262, 262, { vib: 6 }).m("charms", .15, .8, .7).m("charms", .6, 1, .5)],
  "espadachin.3": [2.4, b => b.acero(0, .9, .7).varias(13, .11, t => b.tajo(.2 + t, .75, .9 + b.azar() * .5).acero(.27 + t, .25, .9 + b.azar() * .4)).m("reap", 1.65, .7, 1).boom(1.65, 1, 65, .7)],
  // ---- Sombra (Phantom Assassin)
  "sombra.0": [.8, b => b.m("miss", 0, 1.4, .9).aire(0, .3, .5, 2500, 5000, { q: 4 }).m("hit_stab", .25, 1.2, .8).m("amb_whisper_1", 0, 1.4, .5, { d: .5 })],
  "sombra.1": [1, b => b.aire(0, .3, .8, 4500, 400).m("meld", 0, 1.3, .7).tajo(.3, .8, 1.1).m("amb_whisper_2", .1, 1.2, .6, { d: .6 })],
  // ---- Rey caido (Wraith King)
  "rey.0": [1.4, b => b.aura(0, .6, .5, 140, 420, { vib: 9, onda: "sawtooth", lp: 1200 }).m("ghost", 0, .7, .8).aire(.05, .55, .5, 400, 2200).m("hit_magic", .65, .6, 1).boom(.65, .8, 75, .5).campana(.66, 160, .8, .3)],
  "rey.3": [3.2, b => b.m("tomb", 0, .7, 1).campana(0, 110, 2, .6).boom(0, .8, 50, .9).aire(.6, 1.6, .7, 150, 2400, { a: 1.4, cola: .1 }).m("bones", .9, .8, .8).bestia(2.1, 1, .7, 70).boom(2.1, 1, 60, 1)],
  // ---- Verdugo (Axe)
  "verdugo.0": [1.4, b => b.bestia(0, .9, .85, 140, { boca: [450, 800, 320], ronca: 45 }).boom(0, .9, 70, .6).acero(0, .6, .6)],
  "verdugo.1": [1.3, b => b.m("health_warn", 0, .7, .7).boom(0, .7, 70, .25).boom(.3, .7, 70, .25).m("debuff", .1, .8, .7).bestia(.35, .7, .35, 90)],
  "verdugo.3": [1.7, b => b.aire(0, .45, .9, 200, 2600, { a: .4, cola: .05 }).m("chop", .45, .6, 1).m("hit_strong", .45, .6, 1).m("hit_crush", .46, .7, 1).boom(.45, 1, 55, .9).campana(.47, 180, 1, .35)],
  // ---- Hechicera (Crystal Maiden)
  "hechicera.0": [1.5, b => b.aire(0, .2, .5, 800, 6000).hielo(.18, 1, 1).boom(.18, .8, 100, .5)],
  "hechicera.1": [1.4, b => b.hielo(0, .8, 1.3).m("amb_ice_2", .1, .8, .9).campana(.3, 1400, 1, .2)],
  "hechicera.3": [4, b => b.m("amb_wind_2", 0, 1, .9, { d: 3.8, a: .5 }).aire(0, 3.8, .6, 900, 1600, { a: .6, tiembla: 3 }).varias(9, .4, t => b.hielo(.2 + t, .45, .7 + b.azar() * .6))],
  // ---- Rompetierra (Earthshaker)
  "rompetierra.0": [1.6, b => b.piedra(0, 1, .9).varias(4, .14, t => b.piedra(.2 + t, .6 - t * .6, 1 + t)).m("amb_rumble", 0, 1, .9, { d: 1.5 })],
  "rompetierra.1": [1.3, b => b.boom(0, 1, 55, .9).m("hammer", 0, .55, 1).piedra(.02, .7, .7)],
  "rompetierra.3": [2.8, b => b.m("amb_rumble", 0, .7, 1, { d: 2.6 }).boom(0, 1, 45, 1.2).varias(6, .22, (t, i) => b.piedra(.3 + t, 1 - i * .1, .7 + b.azar() * .4)).m("tree_fall", .2, .6, .6)],
  // ---- Tirador (Sniper)
  "tirador.0": [1.3, b => b.m("atk_crossbow", 0, .7, .9).varias(8, .09, t => b.m("blast", .3 + t + b.azar() * .03, 1.8 + b.azar() * .6, .45, { d: .2 }).m("debris", .32 + t, 1.6, .25, { d: .2 }))],
  "tirador.3": [2.4, b => b.m("unlock", 0, 1.2, .8).m("click", .25, .7, .8).aire(.8, .08, 1, 5000, 800, { tipo: "lowpass", a: .002, rev: .6 }).m("blast", .8, 1.3, 1).boom(.8, 1, 80, .5).aire(.85, 1.4, .4, 900, 200, { tipo: "lowpass", a: .01, rev: .9 })],
  // ---- Liche
  "liche.0": [1.4, b => b.m("ghost", 0, .9, .5).hielo(.05, 1, .85).boom(.05, .7, 80, .5)],
  "liche.1": [1.4, b => b.hielo(0, .6, 1.1).m("hit_parry", .05, .7, .7).aura(.1, 1, .3, 660, 660, { vib: 3 })],
  "liche.2": [1.8, b => b.m("amb_whisper_1", 0, .7, 1, { d: 1.6 }).aura(0, 1.6, .4, 180, 240, { vib: 7 }).m("lullaby", 0, .7, .5)],
  "liche.3": [3, b => b.varias(6, .36, (t, i) => b.aire(t, .25, .5, 600, 3000).hielo(t + .2, .8, .8 + i * .08).m("chains", t + .2, 1.5, .4).boom(t + .2, .6, 90 + i * 8, .25))],
  // ---- Pugna
  "pugna.0": [1.6, b => b.aura(0, .65, .5, 90, 500, { vib: 13, onda: "sawtooth" }).m("chargeup", 0, .8, .7).boom(.65, 1, 65, .7).m("blast", .65, .9, .8).aire(.65, .8, .6, 3000, 200)],
  "pugna.1": [1.3, b => b.m("degrade", 0, .8, 1).aura(0, 1.1, .4, 500, 160, { vib: 11 }).m("amb_whisper_2", 0, 1, .7, { d: 1 })],
  "pugna.2": [1.6, b => b.m("stone_set", 0, .6, 1).boom(0, .6, 80, .4).aura(.1, 1.4, .45, 110, 110, { vib: 8, onda: "sawtooth", lp: 900 }).m("evoke", .1, .6, .7)],
  "pugna.3": [2.4, b => b.aire(0, 2.2, .7, 2500, 500, { tiembla: 9, q: 2 }).aura(0, 2.2, .35, 300, 180, { vib: 9 }).varias(5, .4, t => b.m("drink", t, .7, .5, { alreves: true }))],
  // ---- Arcanista (Invoker)
  "arcanista.0": [.8, b => b.campana(0, 880, .7, .35).m("amb_ice_1", 0, 1.6, .5, { d: .3 })],
  "arcanista.1": [.8, b => b.campana(0, 660, .7, .35).aire(0, .4, .5, 800, 3000, { q: 3 })],
  "arcanista.2": [.8, b => b.campana(0, 494, .7, .35).m("burning", 0, 1.3, .6, { d: .4 })],
  "arcanista.3": [1.4, b => b.m("chargeup", 0, 1.2, .7).campana(.2, 523, 1, .35).campana(.28, 784, 1, .3).aura(0, 1, .35, 220, 440, { vib: 8 }).boom(.3, .5, 90, .4)],
  // ---- hechizos invocados
  "h.000": [1.1, b => b.hielo(0, .8, 1.1).m("hit_crush", 0, 1, .7)],
  "h.001": [1.4, b => b.m("meld", 0, .9, .8).aire(0, 1.2, .5, 3500, 300, { q: 2 }).m("amb_ice_2", .1, 1, .5)],
  "h.002": [1.6, b => b.varias(5, .13, t => b.hielo(t, .65, .75).m("stone_set", t, .9, .6))],
  "h.011": [2, b => b.m("amb_wind_2", 0, 1.3, 1, { d: 1.9 }).aire(0, 1.9, .9, 300, 1800, { q: 1.5, tiembla: 8 }).m("debris", .3, .8, .5)],
  "h.022": [1.6, b => b.fuego(0, .8, .6).m("hammer", .2, .8, 1).m("hammer", .55, .75, 1)],
  "h.012": [1.3, b => b.boom(0, 1, 60, .8).aire(0, .9, .9, 2500, 120, { tipo: "lowpass", a: .01, tiembla: 16 })],
  "h.111": [1.8, b => b.m("chargeup", 0, .7, .9).aura(0, .7, .4, 100, 900).boom(.7, 1, 80, .6).m("zap", .7, .6, 1).m("shatter", .72, .7, .7)],
  "h.112": [1.4, b => b.aire(0, .7, .7, 500, 5000).m("zap", 0, 1.3, .6).m("charms", .15, 1.3, .6).m("lightning", .3, 1.5, .4)],
  "h.122": [2.6, b => b.aire(0, .7, .8, 200, 1600, { a: .6 }).boom(.6, 1, 60, .8).fuego(.6, 1.8, .9).m("rocks", .6, .7, .9).m("amb_rumble", .6, 1.2, .8, { d: 1.7 })],
  "h.222": [2.4, b => b.aura(0, .9, .45, 220, 880, { onda: "sawtooth", lp: 1800 }).coro(0, .9, .2, 330).m("ray", .8, .6, 1).boom(.8, 1, 60, 1).m("blast", .8, .8, .8).fuego(.85, 1.2, .5)],
  // ---- Piromante (Lina)
  "piromante.0": [1.4, b => b.aire(0, .9, 1, 250, 2200, { q: .7 }).fuego(.05, 1.2, .9).m("blast", 0, 1.3, .4)],
  "piromante.1": [2, b => b.aura(0, .65, .35, 300, 900).aire(0, .65, .5, 300, 3000, { a: .55, cola: .1 }).boom(.65, 1, 70, .8).m("blast", .65, .75, .9).fuego(.65, 1.2, .9)],
  "piromante.3": [2.2, b => b.aire(0, .35, .7, 400, 6000, { a: .3, cola: .05 }).m("ray", .35, .7, 1).trueno(.36, .8).fuego(.45, 1.5, .7)],
  // ---- Hechicero (Lion)
  "hechicero.0": [1.4, b => b.varias(6, .09, (t, i) => b.m("rocks_light", t, 1 + i * .05, .8).m("hit_stab", t + .03, .6, .7).boom(t, .5, 100, .15))],
  "hechicero.1": [1.4, b => b.m("puff", 0, 1.2, .8).m("sheep", .15, 1, 1).m("charms", 0, .7, .6).m("sheep", .7, 1.15, .7)],
  "hechicero.2": [1.8, b => b.aire(0, 1.7, .4, 700, 2800, { q: 5, tiembla: 9 }).aura(0, 1.7, .4, 400, 700, { vib: 9 }).m("drink", .2, 1.3, .5, { alreves: true }).m("drink", .9, 1.5, .5, { alreves: true })],
  "hechicero.3": [2.4, b => b.aura(0, .55, .45, 70, 900, { onda: "sawtooth" }).m("chargeup", 0, .6, .8).trueno(.55, 1).m("cursed", .6, 1, .6).bestia(.65, .8, .35, 55)],
  // ---- Tronador (Zeus)
  "tronador.0": [1.1, b => b.m("lightning", 0, 1.25, 1).m("zap", 0, .7, .8).varias(3, .13, t => b.m("lightning", .1 + t, 1.8, .4, { d: .2 }))],
  "tronador.1": [2.2, b => b.aire(0, .18, .6, 1000, 7000, { a: .15, cola: .05 }).trueno(.18, 1)],
  "tronador.3": [3.8, b => b.m("amb_thunder_far_1", 0, .9, 1, { a: .3, d: 1.2 }).trueno(.7, 1).trueno(1.15, .7).trueno(1.7, .5).aire(.7, 2.6, .35, 300, 80, { tipo: "lowpass", a: .02, rev: .9 })],
  // ---- Reina oscura (Queen of Pain)
  "reina.0": [1, b => b.m("miss", 0, 1.1, .9).m("cursed", .1, 1.4, .6).m("hit_stab", .28, 1, .8)],
  "reina.1": [.9, b => b.aire(0, .14, .8, 5000, 500).m("meld", 0, 1.6, .7).aire(.16, .2, .8, 500, 4000).m("amb_whisper_1", .1, 1.8, .6, { d: .4 })],
  "reina.2": [1.5, b => b.aura(0, 1.1, .5, 900, 1500, { vib: 24, onda: "sawtooth", lp: 4200, a: .03 }).aire(0, 1.1, .7, 2500, 4200, { q: 6, tiembla: 31, a: .03 }).m("howl", 0, 1.9, .6, { d: .9 })],
  "reina.3": [2.4, b => b.aura(0, 1.5, .5, 1300, 350, { vib: 18, onda: "sawtooth", lp: 3000, a: .05 }).varias(5, .2, t => b.aire(t, .35, .8, 3500, 600, { q: 4 })).boom(0, .9, 70, .8).m("howl", .1, 1.4, .5, { d: 1.2 })],
  // ---- Jinete lunar (Mirana)
  "lunar.0": [2.2, b => b.m("harp_note", 0, semi(12), .5).varias(7, .2, (t, i) => b.aire(t, .3, .45, 5000, 900, { q: 5 }).m("hit_magic", .28 + t, 1 + (i % 3) * .2, .8).campana(.28 + t, 990 + (i % 4) * 180, .6, .2))],
  "lunar.1": [1.4, b => b.m("atk_spiritbow", 0, .6, 1).aire(.05, .8, .6, 2000, 3400, { q: 4 }).aura(.05, .9, .35, 700, 700, { vib: 6 }).campana(.6, 1320, .7, .25)],
  "lunar.2": [1, b => b.bestia(0, .35, .45, 190, { boca: [600, 900, 500] }).aire(.05, .45, .8, 300, 2500).m("trample", .45, .9, .9).boom(.45, .5, 90, .3)],
  "lunar.3": [2.4, b => b.coro(0, 2, .28, 330, [0, 5, 12, 17]).m("meld", 0, .7, .7).m("amb_whisper_2", .3, .9, .6, { d: 1.6 }).campana(.2, 1047, 1.8, .2)],
  // ---- Ventolera (Windranger)
  "ventolera.0": [1.4, b => b.aire(0, .55, .8, 400, 2400, { q: 2 }).m("rope", .4, .9, 1).m("rope", .55, 1.15, .8).m("chains", .45, 1.6, .3)],
  "ventolera.1": [2, b => b.m("rope", 0, .5, .8).aire(0, .85, .5, 200, 2500, { a: .75, cola: .05 }).m("atk_spiritbow", .85, .6, 1).aire(.87, .9, .9, 3000, 500, { q: 2 }).boom(.85, .7, 90, .4)],
  "ventolera.2": [1.8, b => b.m("amb_wind_1", 0, 1.1, 1, { d: 1.7, a: .2 }).aire(0, 1.7, .7, 600, 1500, { q: 2.5 }).aire(.3, 1.2, .4, 2200, 900, { q: 5 })],
  "ventolera.3": [2.2, b => b.varias(13, .13, t => b.m("atk_spiritbow", t, 1.1 + b.azar() * .3, .8, { d: .2 }).aire(t + .02, .14, .4, 3500, 1500, { q: 4 }))],
  // ---- Antimago
  "antimago.1": [.8, b => b.aire(0, .12, .9, 6000, 800).m("zap", 0, 1.6, .7).aire(.15, .2, .9, 800, 6000).m("teleport", .1, 2, .4, { d: .3 })],
  "antimago.2": [1.3, b => b.campana(0, 1100, 1.1, .4).m("hit_parry", 0, .8, .9).aura(.05, .9, .35, 880, 900, { vib: 16 })],
  "antimago.3": [2, b => b.m("drink", 0, .5, .9, { alreves: true }).aura(0, .6, .45, 900, 80, { onda: "sawtooth" }).boom(.6, 1, 55, 1).m("blast", .6, .7, 1).m("shatter", .62, .6, .7)],
  // ---- Cronomante (Faceless Void)
  "cronomante.0": [1, b => b.m("teleport", 0, 1.2, .8, { alreves: true, d: .45 }).aire(0, .4, .6, 4000, 500).m("puff", .4, 1.2, .5)],
  "cronomante.1": [1.8, b => b.boom(0, .8, 60, 1).aura(0, 1.6, .45, 330, 80, { vib: 5 }).varias(6, .2, (t, i) => b.m("click", t * (1 + i * .12), .6 - i * .05, .6))],
  "cronomante.3": [3.4, b => b.m("teleport", 0, .6, .7, { alreves: true, d: .9 }).boom(.8, 1, 45, 1.6).campana(.8, 98, 2.4, .7).coro(.8, 2.2, .18, 110, [0, 6, 12]).varias(5, .5, t => b.m("click", .9 + t, .45, .5))],
  // ---- Caballero (Sven)
  "caballero.0": [1.4, b => b.aire(0, .45, .7, 300, 2000).m("chargeup", 0, 1.4, .5, { d: .4 }).m("hit_crush", .45, .65, 1).m("hammer", .45, .7, 1).boom(.45, 1, 65, .7)],
  "caballero.2": [2, b => b.cuerno(0, -7, .3, 1).cuerno(.24, -2, 1, 1).bestia(0, .6, .35, 150, { boca: [500, 800, 400], ronca: 50 }).boom(0, .8, 80, .4).boom(.24, 1, 70, .6)],
  "caballero.3": [2.6, b => b.m("evoke", 0, .6, .8).boom(0, 1, 55, .9).bestia(.05, 1, .7, 110, { boca: [350, 700, 280] }).coro(.2, 2, .22, 147, [0, 7, 12]).cuerno(.5, -5, .25, .6).cuerno(.75, 0, 1.2, .7)],
  // ---- Cazamareas (Tidehunter)
  "marea.0": [1.3, b => b.m("amb_splash_1", 0, .9, 1).aire(0, 1, .8, 300, 2400, { tipo: "lowpass", a: .15 }).m("water", .1, .7, .8)],
  "marea.2": [1.5, b => b.m("chains", 0, .7, .8).aire(0, .4, .6, 300, 1500).m("hit_crush", .4, .6, 1).boom(.4, 1, 60, .6).m("amb_splash_2", .4, .6, 1)],
  "marea.3": [3.4, b => b.aire(0, 1.3, .9, 100, 1600, { tipo: "lowpass", a: 1.2, cola: .1 }).m("amb_rumble", 0, .8, 1, { d: 2 }).bestia(.2, 1.1, .4, 55).boom(1.25, 1, 45, 1.4).m("amb_splash_1", 1.25, .5, 1).m("amb_splash_2", 1.35, .7, .9).aire(1.25, 2, .9, 3000, 250, { tipo: "lowpass", a: .02 })],
  // ---- Rey rata (Ursa)
  "osa.0": [1.4, b => b.boom(0, 1, 60, .7).m("trample", 0, .6, 1).piedra(.02, .7, .8).bestia(0, .6, .5, 120)],
  "osa.1": [1.3, b => b.bestia(0, .9, .65, 160, { boca: [500, 850, 420], ronca: 60 }).m("mimic", 0, .7, .7).boom(0, .5, 90, .3)],
  "osa.3": [2.4, b => b.bestia(0, 1.7, 1, 85, { boca: [300, 720, 220] }).boom(0, 1, 55, 1).m("amb_skitter_1", .3, 1.2, .5, { d: 1.2 })],
  // ---- Erizo (Bristleback)
  "erizo.0": [1.1, b => b.m("amb_gurgle_1", 0, 1.5, .8, { d: .3 }).aire(.1, .25, .7, 800, 2200).m("amb_splash_1", .35, 1.4, .8, { d: .3 }).m("hit_crush", .35, 1.1, .6)],
  "erizo.1": [1, b => b.varias(9, .028, t => b.aire(t, .14, .4, 2500, 6500, { q: 5 }).m("hit_arrow", t + .1, 1.3 + b.azar() * .5, .5))],
  "erizo.3": [2, b => b.bestia(0, .5, .45, 180, { boca: [500, 900, 400] }).varias(8, .17, t => b.m("trample", .2 + t, .8, .9).boom(.2 + t, .6, 90, .15)).aire(.2, 1.5, .4, 900, 1400, { tiembla: 6 })],
  // ---- Curandero vudu (Witch Doctor)
  "vudu.0": [1.4, b => b.m("wood_break", 0, 1, .7).varias(4, .24, (t, i) => b.m("wood_break", .2 + t, 1.3 - i * .08, .7 - i * .08).boom(.2 + t, .7 - i * .1, 100, .25))],
  "vudu.1": [1.6, b => b.m("evoke", 0, 1.2, .7).varias(4, .22, (t, i) => b.m("harp_note", t, semi([0, 3, 7, 10][i]), .45).m("dewdrop", t + .1, 1, .6)).aura(0, 1.4, .3, 294, 294, { vib: 6 })],
  "vudu.2": [1.8, b => b.boom(0, .9, 75, .3).boom(.18, .9, 95, .3).boom(.45, 1, 60, .5).m("amb_whisper_1", .1, .6, 1, { d: 1.5 }).m("cursed", .4, .7, .8)],
  "vudu.3": [2.8, b => b.m("stone_set", 0, .6, 1).varias(10, .24, (t, i) => b.boom(t, i % 3 ? .6 : 1, i % 2 ? 100 : 70, .25).m("bones", t, 1.2, .3, { d: .2 })).aura(.1, 2.5, .35, 87, 82, { onda: "sawtooth", lp: 700 }).m("amb_moan_1", .3, .8, .7)],
  // ---- Encantador (Shadow Shaman)
  "serpientes.0": [1.1, b => b.m("lightning", 0, 1.5, .8).m("zap", 0, 1.1, .8).m("charms", .15, 1.5, .4)],
  "serpientes.1": [1.8, b => b.m("lullaby", 0, 1.2, 1).m("charms", .2, .9, .7).aura(0, 1.5, .3, 440, 520, { vib: 5 })],
  "serpientes.2": [1.4, b => b.m("chains", 0, .9, 1).m("rope", .1, .7, .9).m("chains", .35, 1.2, .7).m("trap", .5, .8, .7)],
  "serpientes.3": [2.6, b => b.varias(7, .24, t => b.aire(t, .3, .55, 5000, 8000, { tipo: "highpass", tiembla: 34, a: .06 }).m("plant", t, 1.2, .6)).m("amb_skitter_1", .2, .7, .7, { d: 1.8 })],
  // ---- Segador (Necrophos)
  "segador.0": [1.4, b => b.m("gas", 0, .8, .8).aura(0, .7, .4, 150, 500, { vib: 8 }).boom(.5, .7, 70, .4).aire(.5, .7, .6, 1800, 200).m("amb_moan_2", .3, 1.1, .5, { d: .8 })],
  "segador.1": [1.8, b => b.m("ghost", 0, .6, .9).aire(0, 1.7, .5, 800, 2600, { q: 3, tiembla: 5 }).aura(0, 1.7, .35, 520, 300, { vib: 6 })],
  "segador.3": [3, b => b.campana(0, 98, 2.6, .7).aire(.2, .7, .8, 200, 3200, { a: .65, cola: .05 }).m("reap", .9, .55, 1).m("hit_strong", .92, .55, 1).boom(.9, 1, 45, 1.3).m("tomb", 1.3, .8, .7)],
  // ---- Vibora (Venomancer / Viper)
  "vibora.1": [1.4, b => b.m("amb_splash_1", 0, 1.1, .8, { d: .4 }).m("gas", .1, 1, .9).m("amb_gurgle_2", .1, 1.1, .8, { d: 1.2 }).aire(.1, 1.2, .4, 4000, 2500, { tipo: "highpass", tiembla: 12 })],
  "vibora.3": [1.9, b => b.aire(0, .6, .7, 4000, 8000, { tipo: "highpass", tiembla: 30, a: .4 }).m("hit_stab", .6, .7, 1).boom(.6, .9, 70, .6).m("gas", .62, .7, .9).m("amb_gurgle_1", .7, .7, .8)],
  // ---- Acechador (Bloodseeker)
  "sangriento.0": [1.5, b => b.boom(0, .8, 65, .25).boom(.2, .7, 55, .25).bestia(.25, .9, .55, 130, { boca: [350, 700, 300], ronca: 55 })],
  "sangriento.1": [1.7, b => b.m("cursed", 0, .7, .8).aire(0, .9, .5, 150, 900, { a: .8, cola: .1, tiembla: 8 }).boom(.9, 1, 60, .6).m("amb_splash_2", .9, .8, .8)],
  "sangriento.3": [2.2, b => b.tajo(0, 1, .8).m("hit_stab", .1, .6, 1).m("amb_splash_1", .12, .8, .8).boom(.12, 1, 60, .5).varias(3, .45, t => b.boom(.55 + t, .8, 60, .22).boom(.7 + t, .6, 52, .22))],
  // ---- Vacio (Enigma)
  "vacio.0": [1.3, b => b.aura(0, 1, .5, 420, 110, { vib: 13 }).m("debuff", 0, .7, .9).m("amb_whisper_2", 0, .8, .7, { d: 1 })],
  "vacio.1": [1.6, b => b.m("drink", 0, .45, .8, { alreves: true }).varias(5, .18, t => b.bestia(t, .25, .25, 150 + b.azar() * 90, { a: .03, boca: [500, 900, 400] })).m("amb_skitter_1", .2, 1.3, .5, { d: 1 })],
  "vacio.2": [2.8, b => b.campana(0, 73, 2.4, .6).boom(0, .8, 40, 1.5).aire(0, 2.6, .5, 500, 120, { tipo: "lowpass", a: .5 }).m("amb_moan_1", .4, .6, .8, { d: 2 })],
  "vacio.3": [4, b => b.m("teleport", 0, .5, .8, { alreves: true, d: 1.2 }).boom(1, 1, 38, 2.2).m("amb_rumble", 0, .6, 1, { d: 3.6 }).aire(.5, 3, .8, 2400, 150, { q: 1.5, tiembla: 6, a: .8 }).aura(.6, 3, .5, 55, 90, { onda: "sawtooth", lp: 500 })],
  // ---- Comandante (Legion Commander): cuernos y tambores de guerra
  "comandante.0": [2.6, b => b.cuerno(0, -5, .14, .8).cuerno(.14, -5, .14, .8).cuerno(.28, 2, .7, 1).boom(.28, .9, 70, .6).varias(14, .09, t => b.m("hit_arrow", .8 + t + b.azar() * .05, .7 + b.azar() * .4, .7).aire(.7 + t, .12, .3, 4000, 1200, { q: 4 }))],
  "comandante.1": [2.2, b => b.cuerno(0, -5, .18, .9).cuerno(.18, -1, .18, .9).cuerno(.36, 2, 1.2, 1).boom(0, .8, 80, .35).boom(.36, 1, 70, .7).m("charms", .6, .8, .4)],
  "comandante.3": [3.6, b => b.cuerno(0, -5, .16, .9).cuerno(.18, -5, .1, .8).cuerno(.3, -5, .1, .8).cuerno(.42, 2, .5, 1).cuerno(.95, 0, .18, .9).cuerno(1.13, 2, .18, .9).cuerno(1.3, 7, 1.8, 1).cuerno(1.3, 0, 1.8, .7).varias(9, .24, (t, i) => b.boom(t, i === 5 ? 1 : .7, 70, .35)).acero(1.3, .9, .7).coro(1.3, 1.8, .15, 147, [0, 7])],
  // ---- Automata (Clockwerk)
  "automata.0": [1.5, b => b.m("unlock", 0, .9, .7).varias(6, .17, t => b.m("zap", .1 + t, 1.2 + b.azar() * .4, .7, { d: .2 }).m("mine", .1 + t, 1.1, .6))],
  "automata.1": [1.6, b => b.varias(10, .11, (t, i) => b.m("saw", t, .7 + (i % 2) * .15, .5, { d: .15 }).m("stone_set", t, 1.4, .7)).m("chains", 0, .8, .5)],
  "automata.2": [2, b => b.m("atk_crossbow", 0, .6, 1).aire(.05, .9, .7, 900, 3500, { q: 4 }).m("blast", .95, 1.1, .9).boom(.95, .9, 90, .5).m("ray", .96, .8, .7)],
  "automata.3": [1.5, b => b.m("atk_crossbow", 0, .8, 1).m("chains", .05, 1.4, 1).m("chains", .25, 1.7, .8).aire(.05, .6, .6, 600, 2600).m("hit_parry", .65, .6, 1).boom(.65, .8, 100, .3)],
  // ---- objetos (por lo que hacen)
  "o.dominar": [1.6, b => b.m("lullaby", 0, .8, .9).m("evoke", .1, .8, .7).boom(.4, .5, 80, .4)],
  "o.salto": [.8, b => b.aire(0, .12, .9, 5000, 600).aire(.14, .22, .9, 600, 5000).m("zap", .1, 1.7, .5).m("puff", .14, 1.2, .6)],
  "o.empuje": [.8, b => b.aire(0, .55, 1, 300, 3000, { q: 1.4 }).m("puff", 0, .9, .7)],
  "o.curar": [1.5, b => b.m("harp_note", 0, 1, .5).m("harp_note", .12, semi(7), .45).m("harp_note", .24, semi(12), .45).aura(0, 1.3, .35, 392, 392, { vib: 5 }).m("dewdrop", .3, 1, .6)],
  "o.sello": [1.2, b => b.acero(0, 1, .75).campana(.02, 587, 1, .3)],
  "o.bkb": [1.8, b => b.boom(0, 1, 60, .7).m("evoke", 0, .55, .9).bestia(.05, .7, .35, 100).campana(.05, 196, 1.4, .4)],
  "o.fase": [1.1, b => b.aire(0, 1, .7, 500, 3000, { q: 3 }).m("meld", 0, 1.5, .6)],
  "o.espinas": [1.2, b => b.varias(6, .04, (t, i) => b.m("hit_parry", t, 1 + i * .12, .6)).m("saw", 0, 1.1, .7, { d: .7 })],
  "o.satanico": [1.6, b => b.m("cursed", 0, .8, .9).boom(.1, .8, 60, .25).boom(.3, .7, 55, .25).bestia(.2, .8, .3, 90)],
  "o.emboscada": [1.2, b => b.m("puff", 0, .6, 1).m("gas", 0, 1.2, .7).aire(0, 1, .5, 1200, 200, { tipo: "lowpass" })],
  "o.mana": [1.4, b => b.m("dewdrop", 0, .8, .8).m("charms", 0, .8, .6).aura(0, 1.2, .35, 349, 523, { vib: 6 })],
  "o.pipa": [1.6, b => b.coro(0, 1.3, .25, 220, [0, 7, 14]).campana(.1, 880, 1.2, .2)],
  "o.velo": [1.3, b => b.aire(0, 1.2, .6, 300, 2500, { q: 2, a: .5 }).m("amb_whisper_1", 0, 1.1, .6, { d: 1 })],
  "o.refrescar": [1.5, b => b.m("teleport", 0, 1.4, .6, { alreves: true, d: .5 }).m("levelup", .45, 1.3, .6).campana(.45, 1047, .9, .3)],
  "o.midas": [1.2, b => b.m("gold", 0, .8, 1).m("gold", .1, 1.1, .9).campana(.05, 1568, .9, .3).m("charms", .15, 1.4, .4)],
  "o.cargas": [.9, b => b.m("charms", 0, 1.1, .8).campana(.05, 1175, .7, .25)],
  "o.escarcha": [1.5, b => b.hielo(0, 1, .9).boom(0, .7, 70, .5)],
  "o.oveja": [1.3, b => b.m("puff", 0, 1.1, .9).m("sheep", .15, 1, 1).m("sheep", .7, 1.1, .6)],
  "o.tornado": [1.9, b => b.m("amb_wind_2", 0, 1.4, 1, { d: 1.8 }).aire(0, 1.8, .8, 300, 1800, { q: 1.5, tiembla: 8 })],
  "o.dagon": [1.2, b => b.aura(0, .2, .5, 200, 1600).m("ray", .18, .9, 1).m("zap", .18, .6, .8).boom(.2, .9, 90, .4)],
  "o.atos": [1.2, b => b.m("plant", 0, .6, 1).m("rope", .1, .6, 1).m("trap", .2, .7, .7)],
  "o.abismo": [1.4, b => b.aire(0, .35, .8, 300, 2500, { a: .3, cola: .05 }).m("hit_crush", .35, .6, 1).boom(.35, 1, 50, .9).m("amb_whisper_2", .4, .7, .6, { d: .8 })],
  "o.frenar": [1.4, b => b.m("debuff", 0, .8, 1).aura(0, 1.1, .4, 600, 180, { vib: 7 })],
  "o.comer": [.8, b => b.m("eat", 0, 1, 1)],
  "o.beber": [.9, b => b.m("drink", 0, 1, 1)],
  "o.granada": [1.4, b => b.m("miss", 0, .8, .8).m("blast", .3, 1.1, .9).boom(.3, .9, 80, .4).m("gas", .35, 1.2, .5)],
  "o.humo": [1.1, b => b.m("puff", 0, .7, 1).m("gas", 0, 1, .6)],
  "o.polvo": [1.2, b => b.aire(0, .9, .5, 7000, 4000, { tipo: "highpass" }).m("charms", 0, 1.6, .5).m("scan", 0, 1.2, .5)],
  "o.consumir": [1.8, b => b.m("levelup", 0, .8, .9).m("evoke", .2, .9, .6).coro(.2, 1.3, .18, 262)],
  "o.tambor": [1.6, b => b.boom(0, 1, 75, .3).boom(.2, .6, 95, .2).boom(.32, .6, 95, .2).boom(.5, 1, 65, .5).boom(.8, .8, 80, .3).boom(1, 1, 60, .5)],
  "o.barrera": [1.2, b => b.campana(0, 784, 1, .35).m("evoke", 0, 1.1, .6).aura(0, .9, .3, 392, 392)],
  "o.guardia": [1.6, b => b.cuerno(0, -10, 1, .8).boom(0, .9, 70, .5).acero(.05, .8, .7)],
  "o.furia": [1.3, b => b.bestia(0, .9, .6, 150, { boca: [420, 760, 340] }).boom(0, .7, 70, .5)],
  "o.anular": [1.2, b => b.m("degrade", 0, 1.1, .9).aura(0, .6, .4, 900, 100).m("hit_parry", .5, .6, .9)],
  "o.vasija": [1.5, b => b.m("ghost", 0, .8, .8).aire(0, 1.3, .5, 2500, 400, { q: 4 }).m("amb_moan_2", .2, 1, .6, { d: 1 })],
  "o.arpon": [1.2, b => b.m("atk_crossbow", 0, .6, 1).m("chains", .1, 1.2, 1).m("hit_stab", .5, .8, .9)],
  "o.viento": [1.7, b => b.m("amb_wind_1", 0, 1.2, 1, { d: 1.6, a: .1 }).aire(0, 1.6, .7, 500, 1800, { q: 2 })],
  "o.reflejos": [1.3, b => b.campana(0, 988, .9, .25).campana(.11, 1319, .9, .2).m("meld", 0, 1.2, .6)],
  "o.centinela": [.9, b => b.m("stone_set", 0, 1.1, 1).campana(.1, 1047, .6, .2)],
  "o.portal": [2, b => b.m("teleport", 0, .9, 1).aura(0, 1.8, .35, 150, 600, { vib: 10 }).aire(0, 1.8, .5, 300, 3000, { a: 1.4, cola: .1 })],
  "o.botella": [1, b => b.m("drink", 0, .9, 1).m("dewdrop", .4, 1, .6)],
  "o.fantasma": [1.3, b => b.m("ghost", 0, 1, .9).aire(0, 1.1, .5, 600, 3000, { q: 3 })],
  "o.alma": [1.4, b => b.boom(0, .8, 60, .25).m("drink", .1, .6, .8, { alreves: true }).aura(.2, 1, .35, 260, 520, { vib: 9 })],
  "o.locura": [1.4, b => b.bestia(0, .9, .5, 170, { boca: [500, 900, 420], ronca: 70 }).m("cursed", 0, 1.3, .6)],
  "o.urna": [1.5, b => b.campana(0, 294, 1.2, .35).m("ghost", .1, .7, .7).aura(.1, 1.1, .3, 220, 330, { vib: 5 })],
  "o.grebas": [1.4, b => b.acero(0, .6, .8).m("harp_note", .1, semi(5), .5).m("harp_note", .22, semi(12), .5).m("dewdrop", .3, 1, .6)],
  "o.velo_d": [1.4, b => b.m("cursed", 0, 1, .7).aire(0, 1.2, .5, 300, 2000, { q: 2, a: .5 })],
  "o.meteoro": [2.6, b => b.aire(0, 1, .9, 200, 1500, { a: .85, cola: .1 }).boom(1, 1, 55, 1).m("blast", 1, .7, 1).fuego(1.05, 1.4, .7)],
  "o.sangre": [1.4, b => b.tajo(0, .9, .9).m("hit_stab", .1, .7, 1).boom(.2, .7, 60, .25).boom(.4, .6, 55, .25)],
  "o.red": [1.1, b => b.m("miss", 0, .7, .9).m("rope", .3, .8, 1).m("trap", .35, 1.1, .7)],
  "o.orquidea": [1.2, b => b.m("debuff", 0, 1.3, .9).m("amb_whisper_1", 0, 1.3, .7, { d: .8 })],
  "o.eterea": [1.6, b => b.m("meld", 0, .6, .8).aura(0, 1.4, .35, 660, 660, { vib: 4 }).m("ghost", .1, 1.2, .4)],
  "o.cresta": [1.3, b => b.acero(0, 1, .6).m("degrade", .05, 1, .7).boom(0, .7, 80, .3)],
  "o.loto": [1.5, b => b.campana(0, 784, 1.2, .25).campana(.1, 1047, 1.1, .2).m("dewdrop", .1, .8, .7).aura(0, 1.1, .3, 392, 392)],
  "o.shiva": [1.9, b => b.aire(0, 1.6, .7, 300, 3500, { q: 2, a: .7 }).hielo(.2, .9, .7).boom(0, .7, 65, .6)],
  "o.alabarda": [1.1, b => b.aire(0, .25, .7, 400, 2000).m("hit_crush", .22, .7, 1).m("hit_parry", .24, .5, .9)],
  "o.huracan": [2.2, b => b.m("amb_wind_2", 0, 1.1, 1, { d: 2.1 }).aire(0, 2.1, .9, 250, 2200, { q: 1.3, tiembla: 9 }).m("amb_thunder_far_1", .2, 1.2, .6, { d: 1.6 })],
  // ---- monstruos
  "b.telarana": [1, b => b.m("miss", 0, .9, .8).m("rope", .2, 1.4, .8).m("amb_skitter_1", 0, 1.4, .6, { d: .5 })],
  "b.pinza": [.6, b => b.m("chop", 0, 1.1, 1).m("trap", .08, 1.3, .6)],
  "b.porrazo": [1, b => b.boom(0, 1, 70, .5).m("hit_crush", 0, .6, 1).m("rocks_light", .02, .8, .7)],
  "b.aguijon": [.6, b => b.m("hit_stab", 0, 1.5, .8).m("gas", .05, 2, .4, { d: .3 })],
  "b.roca": [.9, b => b.aire(0, .22, .6, 400, 1800).m("rocks_light", .2, .7, 1).boom(.2, .7, 90, .3)],
  "b.terremoto": [1.8, b => b.boom(0, 1, 45, 1).piedra(0, .9, .7).m("amb_rumble", 0, 1, .9, { d: 1.6 })],
  "b.skeleton": [1.2, b => b.m("bones", 0, .9, 1).m("bones", .2, 1.2, .8).m("amb_moan_2", .1, .8, .5, { d: .8 })],
  "b.otro": [.8, b => b.bestia(0, .6, .5, 120)],
  // ---- Goo: rugido de bicho enorme y baboso
  "goo": [3, b => b.bestia(0, 2.3, 1, 46, { boca: [170, 480, 110], ronca: 22, a: .2 }).bestia(.35, 1.8, .6, 71, { boca: [240, 700, 160], ronca: 40 }).boom(0, 1, 40, 1.8).m("amb_gurgle_2", .1, .45, 1, { d: 2.4 }).m("amb_splash_2", .05, .5, .8).m("amb_rumble", 0, .8, .9, { d: 2.6 }).m("mimic", .3, .4, .7)],
  // ---- avisos del juego
  "nivel": [1.4, b => b.m("levelup", 0, 1, 1).m("harp_note", 0, semi(7), .35)],
  "oro": [.5, b => b.m("gold", 0, 1, 1)],
  "compra": [.8, b => b.m("item", 0, 1, .8).m("gold", .05, .9, 1)],
  "muerte": [2, b => b.m("death", 0, .9, 1).boom(0, .7, 55, .9).campana(.1, 147, 1.6, .35)],
  "baja": [1.4, b => b.m("badge", 0, 1, .8).boom(0, .8, 70, .5).cuerno(.08, -3, .7, .5)],
  "ataque": [1.3, b => b.cuerno(0, 2, .16, 1).cuerno(.22, 2, .16, 1).cuerno(.44, -3, .6, .9).campana(0, 660, .5, .5).campana(.22, 660, .5, .5).boom(0, .8, 80, .4)],
  "torre": [2.6, b => b.boom(0, 1, 50, 1.2).piedra(0, 1, .7).m("wall_break_1", .15, .55, 1).m("debris", .4, .7, .9).m("tree_fall", .3, .5, .6).cuerno(.7, -10, 1.4, .6)],
  "anochecer": [3.6, b => b.campana(0, 110, 2.6, .7).campana(1.1, 98, 2.4, .6).coro(.3, 2.8, .14, 98, [0, 3, 7]).m("howl", 1.8, .9, .6)],
  "amanecer": [3, b => b.coro(0, 2.6, .16, 196, [0, 4, 7, 12]).campana(.5, 784, 2, .25).campana(.9, 1047, 1.8, .2).m("amb_bird_1", .8, 1, .6)],
  "fortificar": [2, b => b.m("hammer", 0, .7, 1).campana(.02, 196, 1.7, .6).m("stone_set", .1, .6, 1).coro(.1, 1.4, .14, 147, [0, 7, 12])],
  "victoria": [3.6, b => b.cuerno(0, -5, .18, .9).cuerno(.2, -5, .1, .8).cuerno(.32, -5, .1, .8).cuerno(.45, 0, .55, 1).cuerno(1.05, -1, .18, .8).cuerno(1.25, 2, .18, .9).cuerno(1.45, 7, 1.8, 1).cuerno(1.45, 3, 1.8, .7).boom(.45, .9, 70, .6).boom(1.45, 1, 60, 1).coro(1.45, 1.8, .15, 196)],
  "derrota": [3.6, b => b.cuerno(0, -5, .6, .9).cuerno(.65, -8, .6, .9).cuerno(1.3, -10, .6, .9).cuerno(1.95, -17, 1.5, 1).boom(0, .8, 55, 1).boom(1.95, 1, 40, 1.4).coro(1.95, 1.5, .15, 87, [0, 3, 7])],
  "tragar": [1.4, b => b.m("drink", 0, .45, 1).m("amb_splash_2", 0, .7, .9).boom(.2, .8, 60, .5).m("amb_gurgle_2", .35, .5, 1, { d: .9 })],
  "escupir": [1.2, b => b.m("puff", 0, .5, 1).m("amb_splash_1", 0, .8, 1).bestia(0, .5, .45, 70, { a: .03 }).boom(0, .6, 90, .3)],
  // ---- ambiente
  "aullido": [2.6, b => b.m("howl", 0, .85, 1, { rev: 1 })],
  "buho": [1.8, b => b.m("amb_coo", 0, .65, 1, { rev: .8 })],
  "grillos": [2.6, b => b.m("amb_cricket_1", 0, 1, 1, { d: 1.6, rev: .15 }).m("amb_cricket_2", .7, 1, .8, { d: 1.6, rev: .15 })],
  "pajaro": [1.8, b => b.m("amb_bird_1", 0, 1, 1, { rev: .4 })],
  "pajaro2": [1.8, b => b.m("amb_bird_2", 0, 1, 1, { rev: .4 })],
  "rana": [1.4, b => b.m("amb_frog_1", 0, 1, 1, { rev: .2 }).m("amb_frog_2", .5, .9, .8, { rev: .2 })],
  "chapoteo": [1.6, b => b.m("amb_trickle_1", 0, 1, 1, { rev: .15 })],
  "trueno_lejos": [3, b => b.m("amb_thunder_far_1", 0, .8, 1, { rev: .6 })],
  "susurro": [2.4, b => b.m("amb_whisper_1", 0, .8, 1, { rev: .8 }).m("amb_moan_1", .4, .7, .5, { rev: .8 })],
};

// ------------------------------------------------------------ cargar, mezclar y reproducir
const PINTADOS = {}, ESPERAN = {}, VOCES = [], COLA = [];
let busSfx = null, compresor = null, carga = null, pintando = 0, impulso = null;
function cargarSonidos() {
  if (carga || !ac) return carga;
  return carga = Promise.all(MUESTRAS.map(n => fetch("audio/" + n + ".mp3").then(r => r.arrayBuffer()).then(a => ac.decodeAudioData(a)).then(buf => { CRUDOS[n] = buf; }).catch(() => {})));
}
function mezclar(nombre) {
  const [dur, receta] = R[nombre], cola = Math.min(1.2, .4 + dur * .3);
  const O = window.OfflineAudioContext || window.webkitOfflineAudioContext, o = new O(1, Math.ceil((dur + cola) * SR), SR);
  if (!impulso) {                 // la sala: un eco corto que se va apagando
    impulso = new Float32Array(SR * 1.1 | 0);
    let y = 0;
    for (let i = 0; i < impulso.length; i++) { y += (Math.random() * 2 - 1 - y) * .45; impulso[i] = y * Math.pow(1 - i / impulso.length, 3); }
  }
  const seco = o.createGain(), eco = o.createConvolver(), vuelta = o.createGain(), ib = o.createBuffer(1, impulso.length, SR);
  ib.getChannelData(0).set(impulso); eco.buffer = ib; vuelta.gain.value = .55;
  seco.connect(o.destination); eco.connect(vuelta); vuelta.connect(o.destination);
  receta(mesa(o, seco, eco));
  return o.startRendering().then(buf => {
    const b = buf.getChannelData(0);
    let pico = 0;
    for (let i = 0; i < b.length; i++) pico = Math.max(pico, Math.abs(b[i]));
    const k = pico ? .9 / pico : 1, fin = Math.min(b.length, SR / 20 | 0);
    for (let i = 0; i < b.length; i++) b[i] *= k;
    for (let i = 0; i < fin; i++) b[b.length - 1 - i] *= i / fin;
    return buf;
  });
}
function siguienteMezcla() {
  while (pintando < 3 && COLA.length) {
    const nombre = COLA.shift();
    pintando++;
    cargarSonidos().then(() => mezclar(nombre)).then(buf => {
      PINTADOS[nombre] = buf;
      for (const f of ESPERAN[nombre]) f(buf);
    }).catch(e => console.warn("sonido " + nombre + ": " + e.message)).then(() => { delete ESPERAN[nombre]; pintando--; siguienteMezcla(); });
  }
}
// pide un sonido; "luego" se llama cuando este listo. Lo que se pide para ya pasa delante en la cola
function pedirSonido(nombre, luego) {
  if (!ac || !R[nombre]) return;
  if (PINTADOS[nombre]) return luego && luego(PINTADOS[nombre]);
  const nuevo = !ESPERAN[nombre];
  (ESPERAN[nombre] = ESPERAN[nombre] || []).push(...luego ? [luego] : []);
  if (nuevo) COLA[luego ? "unshift" : "push"](nombre);
  else if (luego && COLA.includes(nombre)) { COLA.splice(COLA.indexOf(nombre), 1); COLA.unshift(nombre); }
  siguienteMezcla();
}
function salidaSfx() {
  if (!busSfx) {
    compresor = ac.createDynamicsCompressor(); compresor.threshold.value = -8; compresor.ratio.value = 4; compresor.attack.value = .004; compresor.release.value = .15; compresor.connect(ac.destination);
    busSfx = ac.createGain(); busSfx.gain.value = .85; busSfx.connect(compresor);
  }
  return busSfx;
}
// toca un buffer: vol, pan (-1 a 1), velocidad y lo importante que es (las definitivas no se cortan)
function tocarBuffer(buf, vol, pan = 0, tono = 1, peso = 1) {
  const s = ac.createBufferSource(), v = ac.createGain(), t = ac.currentTime;
  s.buffer = buf; s.playbackRate.value = tono; v.gain.value = vol * ajustes.volS;
  s.connect(v);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); v.connect(p); p.connect(salidaSfx()); }
  else v.connect(salidaSfx());
  if (VOCES.length >= 28) {      // demasiados a la vez: se desvanece el menos importante y mas viejo, sin cortes secos
    let i = 0;
    VOCES.forEach((x, j) => { if (x.peso < VOCES[i].peso) i = j; });
    const [x] = VOCES.splice(i, 1);
    x.v.gain.setTargetAtTime(0, t, .03); try { x.s.stop(t + .15); } catch (_) {}
  }
  const voz = { s, v, peso };
  VOCES.push(voz); s.onended = () => { const i = VOCES.indexOf(voz); if (i >= 0) VOCES.splice(i, 1); };
  s.start();
}
const sonoHace = {};
function sinte(nombre, vol = .6, pan = 0, tono = 1, peso = 1) {
  if (!ac || ac.state !== "running" || !ajustes.volS || !R[nombre]) return;
  const t = performance.now();
  if (t - (sonoHace[nombre] || 0) < 80) return;
  sonoHace[nombre] = t;
  // si no esta listo a tiempo, no suena: mejor callado que despues del golpe
  pedirSonido(nombre, buf => { if (performance.now() - t < 140) tocarBuffer(buf, vol, pan, tono, peso); });
}
// al empezar la partida se dejan listos los sonidos de los heroes que juegan
let listosDe = "";
function prepararSonidos() {
  if (!ac || pantalla !== "juego" || !J.heroes || !J.heroes.length) return;
  const clave = J.heroes.map(h => h.cls).join();
  if (clave === listosDe) return;
  listosDe = clave;
  for (const h of J.heroes) for (let i = 0; i < 4; i++) pedirSonido(h.cls + "." + i);
  for (const n in R) if (n.indexOf(".") < 0 || n[0] === "o" || n[0] === "b") pedirSonido(n);
  if (J.heroes.some(h => h.cls === "arcanista")) for (const n in R) if (n[0] === "h" && n[1] === ".") pedirSonido(n);
}
// donde pasa: mas flojo cuanto mas lejos, y de que lado
function dondeSuena(x, y, grande) {
  if (x === undefined || !yo) return [1, 0];
  const cx = fx.libre ? fx.libre.x : yo.x, cy = fx.libre ? fx.libre.y : yo.y, d = Math.hypot(x - cx, (y === undefined ? cy : y) - cy);
  const v = d < 140 ? 1 : d < 430 ? 1 - (d - 140) / 290 * .85 : 0;
  return [grande ? Math.max(.3, v) : v, (x - cx) / 320];
}
function sonarEn(nombre, x, y, vol = .6, grande = false, peso = 1) {
  const [v, pan] = dondeSuena(x, y, grande);
  if (v > .04) sinte(nombre, vol * v, pan, .97 + Math.random() * .06, peso);
}
// ------------------------------------------------------------ lo que pide el juego
function sonidoDeHabilidad(e) {
  const hechizo = e.cls === "arcanista" && e.i === 3 && e.k !== undefined && R["h." + e.k];
  const nombre = hechizo ? "h." + e.k : e.cls + "." + e.i;
  sonarEn(nombre, e.x, e.y, e.i === 3 ? .9 : .65, e.i === 3 && !hechizo, e.i === 3 ? 3 : 2);
}
function sonidoDeObjeto(e) {
  const o = OBJETOS[e.it];
  const nombre = o && o.act ? "o." + (o.act.t === "guarda" ? "centinela" : o.act.t) : e.it === "portal" ? "o.portal" : "o.beber";
  sonarEn(R[nombre] ? nombre : "o.cargas", e.x, e.y, .5);
}
function sonidoDeBicho(e) {
  const a = HAB_NEUTRAL[e.k] && HAB_NEUTRAL[e.k][e.i], nombre = "b." + (a && a.id || e.k);
  sonarEn(R[nombre] ? nombre : "b.otro", e.x, e.y, .4);
}
// avisos del juego que usan una mezcla propia
const CAMBIADOS = { levelup: "nivel", gold: "oro", death: "muerte", badge: "baja" };
// sonidos genericos que ya no hacen falta cuando suena el propio de la habilidad
const GENERICOS = ["charms", "zap", "puff", "evoke", "blast", "meld", "shatter", "lightning", "chargeup", "falling", "mastery", "teleport", "beacon", "drink"];

// ------------------------------------------------------------ ambiente: viento, rio y animales grabados, distinto de dia y de noche
let aire = null, proxBicho = 2;
function lecho(nombre) {
  const s = ac.createBufferSource(), v = ac.createGain();
  s.buffer = CRUDOS[nombre]; s.loop = true; v.gain.value = 0;
  s.connect(v); v.connect(salidaSfx()); s.start();
  return { v };
}
const cercaDelRio = (x, y) => Math.max(0, 1 - Math.min(...AGUA[0].map(p => Math.hypot(p[0] - x, p[1] - y))) / 170);
function ambiente(dt) {
  if (!ac || ac.state !== "running") return;
  cargarSonidos(); prepararSonidos();
  const dentro = pantalla === "juego" && yo && !J.fin && !document.hidden && ajustes.volS > 0;
  if (!aire) { if (!dentro || !CRUDOS.amb_wind_1 || !CRUDOS.amb_wind_2 || !CRUDOS.amb_trickle_1) return; aire = { dia: lecho("amb_wind_1"), noche: lecho("amb_wind_2"), rio: lecho("amb_trickle_1") }; }
  const t = ac.currentTime, noche = dentro && esNoche();
  const cx = dentro ? (fx.libre ? fx.libre.x : yo.x) : 0, cy = dentro ? (fx.libre ? fx.libre.y : yo.y) : 0;
  const rio = dentro ? cercaDelRio(cx, cy) : 0;
  aire.dia.v.gain.setTargetAtTime(dentro && !noche ? .1 * ajustes.volS : 0, t, 1.5);
  aire.noche.v.gain.setTargetAtTime(noche ? .16 * ajustes.volS : 0, t, 1.5);
  aire.rio.v.gain.setTargetAtTime(rio * .22 * ajustes.volS, t, .5);
  if (!dentro || (proxBicho -= dt) > 0) return;
  proxBicho = 2 + Math.random() * (noche ? 3 : 4.5);
  const azar = Math.random(), lado = Math.random() * 1.6 - .8, tono = .93 + Math.random() * .14;
  if (rio > .3 && azar < .35) sinte(noche ? "rana" : "chapoteo", .25 * rio, lado, tono);
  else if (noche) sinte(azar < .6 ? "grillos" : azar < .75 ? "buho" : azar < .88 ? "aullido" : azar < .94 ? "susurro" : "trueno_lejos", .22, lado, tono);
  else sinte(azar < .5 ? "pajaro" : "pajaro2", .2, lado, tono);
}
