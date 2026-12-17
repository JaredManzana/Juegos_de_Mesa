// Shattered Knight: música y sonidos (grabaciones de la Biblioteca Pixel Dungeon, mezcladas en capas con cambio de tono)
"use strict";

const Audio_ = (() => {
  let ctx = null, maestra = null, gSfx = null, lp = null, env = null, latido = null, ultOro = 0, rachaOro = 0;
  const buffers = {}, cargando = {};
  const cfg = Object.assign({ musica: true, sfx: true, vm: .5, vs: .8 }, JSON.parse(localStorage.getItem("sk-audio") || "{}"));
  const guardar = () => localStorage.setItem("sk-audio", JSON.stringify(cfg));
  let cam = { x: 0, y: 0 }, ultimo = {}, voces = 0;
  let pista = null, pistaNombre = "", elemOut = null, volMus = 0;
  const lista = ["amb_fly","amb_gale_1","amb_gurgle_2","amb_gust_1","amb_ice_1","amb_ice_2","amb_lap_1","amb_lap_2","amb_moan_2","amb_skitter_2","amb_splash_2","amb_whisper_2","snd_ray","tree_fall","trumpet_note", "grass", "dig", "mine", "rocks_light", "debris", "wall_break_2", "eat", "degrade", "beacon", "puppy_bark", "amb_drip_metal_1", "snd_ghost", "dog_growl", "hit", "hit_slash", "hit_stab", "hit_crush", "hit_magic", "hit_arrow", "hit_strong", "hit_parry", "atk_crossbow", "atk_spiritbow", "miss", "gold", "item", "click", "levelup", "death", "evoke", "lightning", "blast", "burning", "shatter", "door_open", "door_bar", "descend", "boss", "monster_roar", "howl", "chargeup", "ray", "debuff", "drink", "secret", "health_warn", "dewdrop", "ghost", "bones", "mimic", "rocks", "puff", "alert", "bell", "challenge", "badge", "mastery", "cursed", "hammer", "charms", "zap", "trap", "chains", "bee", "gas", "unlock", "scan", "read", "meld", "plant", "debris", "falling", "step", "snd_step", "trample", "stone_set", "sturdy", "snd_bite", "snd_explosion", "snd_lightning", "snd_crystal", "snd_shatter", "teleport", "water", "wood_break", "wall_break_1", "chop", "reap", "saw", "rope", "body_armor", "ghost_scream", "snd_hit", "amb_drip_1", "amb_drip_2", "amb_drip_3", "amb_rat_1", "amb_rat_2", "amb_gurgle_1", "amb_splash_1", "amb_trickle_1", "amb_creak_1", "amb_creak_2", "amb_pebbles_1", "amb_rumble", "amb_wind_1", "amb_wind_2", "amb_moan_1", "amb_whisper_1", "amb_lava_1", "amb_crackle", "amb_bat_1", "amb_skitter_1", "amb_chime", "amb_anvil", "amb_thunder_far_1"];
  const base = n => n.replace(/\.(ogg|mp3)$/, ""), arch = n => (typeof SFX_ARCHIVOS !== "undefined" && SFX_ARCHIVOS[base(n)]) || base(n) + ".mp3", ruta = n => "audio/s/" + arch(n);
  let cargaB64 = null;
  const desdeB64 = n => { const d = window.SONIDOS_B64 && SONIDOS_B64[arch(n)]; if (!d) return Promise.reject(); const bin = atob(d), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return Promise.resolve(u.buffer); };
  const enArchivo = location.protocol === "file:" || /[?&]b64/.test(location.search);
  function iniciar() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); maestra = ctx.createGain(); maestra.connect(ctx.destination); gSfx = ctx.createGain(); gSfx.gain.value = cfg.sfx ? cfg.vs : 0; gSfx.connect(maestra);
    const comp = ctx.createDynamicsCompressor(); lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 18000; gSfx.disconnect(); gSfx.connect(lp); lp.connect(comp); comp.connect(maestra);
    // eco de mazmorra: un poco de reverberación sintetizada (ruido que se apaga)
    try { const len = ctx.sampleRate * 1.3, imp = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      const rv = ctx.createConvolver(); rv.buffer = imp; env = ctx.createGain(); env.gain.value = .22; gSfx.connect(rv); rv.connect(env); env.connect(maestra); } catch (e) {}
    for (const n of lista) cargar(n); setTimeout(() => { for (const v of Object.values(CAPAS)) for (const c of v) cargar(c[0]); for (const v of Object.values(AMB)) for (const n of v) cargar(n); }, 400); for (const n of ["dash.ogg", "smash.ogg"]) cargar(n);
    if (pistaNombre) { const p = pistaNombre; pistaNombre = ""; musica(p); }
  }
  function cargar(n) {
    if (buffers[n] || cargando[n] || !ctx) return;
    if (enArchivo && !window.SONIDOS_B64) { if (!cargaB64) cargaB64 = new Promise(ok => { const sc = document.createElement("script"); sc.src = "js/sonidos.js?v=" + (window.VERSION_SK || 1); sc.onload = sc.onerror = ok; document.head.appendChild(sc); }); cargando[n] = cargaB64.then(() => desdeB64(n)).then(b => new Promise((ok, mal) => ctx.decodeAudioData(b, ok, mal))).then(b => { buffers[n] = b; }).catch(() => {}); return; }
    cargando[n] = (enArchivo ? desdeB64(n) : fetch(ruta(n)).then(r => r.ok ? r.arrayBuffer() : Promise.reject())).then(b => new Promise((ok, mal) => ctx.decodeAudioData(b, ok, mal))).then(b => { buffers[n] = b; }).catch(() => {});
  }
  function sonar(n, o) {
    if (!ctx || !cfg.sfx) return; o = o || {};
    const b = buffers[n]; if (!b) return;
    const now = ctx.currentTime; if (now - (ultimo[n] || 0) < (o.min || .045) || voces > 26) return; ultimo[n] = now;
    let vol = o.vol === undefined ? 1 : o.vol;
    if (o.x !== undefined && o.global !== true) { const d = Math.hypot(o.x - cam.x, o.y - cam.y); vol *= clamp(1.15 - d / 330, 0, 1); if (vol < .03) return; }
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * (o.var === undefined ? .14 : o.var));
    const g = ctx.createGain(); g.gain.value = vol; s.connect(g);
    if (o.x !== undefined && ctx.createStereoPanner) { const pn = ctx.createStereoPanner(); pn.pan.value = clamp((o.x - cam.x) / 200, -.8, .8); g.connect(pn); pn.connect(gSfx); } else g.connect(gSfx);
    voces++; s.onended = () => { voces--; }; s.start();
  }
  // tonos sintetizados (campanitas, golpes graves, latido) para reforzar lo grabado
  function tono(f0, f1, dur, tipo, vol, retraso) {
    if (!ctx || !cfg.sfx) return; const t = ctx.currentTime + (retraso || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(gSfx); o.start(t); o.stop(t + dur + .05);
  }
  // ruido filtrado que barre de una frecuencia a otra (soplidos, chispazos, explosiones, siseos)
  let bufRuido = null;
  function ruido(dur, f0, f1, q, vol, retraso, tipo) {
    if (!ctx || !cfg.sfx) return;
    if (!bufRuido) { bufRuido = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate); const d = bufRuido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = ctx.currentTime + (retraso || 0), s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = bufRuido; f.type = tipo || "bandpass"; f.Q.value = q || 1; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.02, dur * .2)); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(gSfx); s.start(t, Math.random() * .5); s.stop(t + dur + .05);
  }
  const SINT = {
    hurt: v => { const r = Math.random(), f = 120 + r * 90; tono(170, 42, .2, "sine", .9 * v); tono(90, 40, .25, "triangle", .5 * v); ruido(.12, 1800, 300, 1.2, .3 * v);
      tono(f * 1.4, f * .7, .16 + r * .06, "sawtooth", .07 * v, .02); ruido(.14, 500 + r * 300, 350, 2.5, .22 * v, .02); },       // un quejido corto, distinto cada vez
    grunt: v => { const r = Math.random(), f = 150 + r * 120; tono(f, f * .6, .12, "sawtooth", .05 * v); ruido(.1, 700 + r * 400, 400, 3, .14 * v); },
    squelch: v => { tono(300, 90, .14, "sine", .25 * v); ruido(.16, 1200, 300, 4, .25 * v); tono(180, 60, .1, "triangle", .15 * v, .05); },
    clack: v => { tono(1800 + Math.random() * 600, 900, .04, "square", .05 * v); ruido(.05, 4000, 2000, 3, .15 * v); },
    thud_stone: v => { tono(80, 40, .15, "sine", .4 * v); ruido(.1, 600, 150, 1.5, .25 * v); },
    item: v => { tono(988, 988, .3, "triangle", .16 * v); tono(1318, 1318, .3, "triangle", .14 * v, .07); },
    mastery: v => { [523, 659, 784, 1047].forEach((f, i) => tono(f, f, .35, "triangle", .15 * v, i * .08)); },
    levelup: v => { [392, 523, 659, 784, 1047].forEach((f, i) => tono(f, f, .3, "square", .05 * v, i * .06)); tono(196, 392, .5, "sawtooth", .05 * v); },
    latido: v => { tono(80, 38, .16, "sine", .8 * v); tono(70, 36, .18, "sine", .6 * v, .17); },
    swap: v => { tono(620, 930, .08, "square", .05 * v); ruido(.06, 3000, 6000, 2, .1 * v); },
    // golpes: un "thump" grave + un chasquido agudo para que se sientan con peso
    hit: v => { tono(210, 70, .1, "sine", .5 * v); ruido(.05, 2600, 900, 1.5, .25 * v); },
    hit_slash: v => { ruido(.1, 5000, 1500, 2, .22 * v); tono(260, 110, .08, "triangle", .25 * v); },
    hit_stab: v => { ruido(.06, 6000, 2500, 3, .2 * v); tono(340, 140, .06, "triangle", .25 * v); },
    hit_crush: v => { tono(120, 42, .22, "sine", .8 * v); ruido(.15, 900, 200, 1, .35 * v); },
    hit_strong: v => { tono(95, 34, .3, "sine", .95 * v); ruido(.18, 1400, 180, 1, .4 * v); tono(420, 200, .08, "square", .08 * v); },
    hit_magic: v => { tono(880, 1760, .14, "triangle", .1 * v); tono(1320, 660, .2, "sine", .08 * v, .03); },
    miss: v => { ruido(.12, 800, 3200, 1.2, .12 * v); },
    boom: v => { tono(110, 30, .5, "sine", 1 * v); ruido(.5, 2500, 120, .8, .6 * v); tono(55, 28, .7, "triangle", .6 * v); },
    blast: v => { tono(90, 28, .5, "sine", .9 * v); ruido(.45, 3000, 100, .8, .5 * v); },
    death: v => { tono(300, 60, .3, "sawtooth", .12 * v); ruido(.25, 1200, 150, 1, .25 * v); },
    snd_shatter: v => { [2093, 2637, 3136, 2349, 3520].forEach((f, i) => tono(f, f * .98, .25, "triangle", .07 * v, i * .035)); ruido(.2, 7000, 2500, 3, .18 * v); },
    snd_lightning: v => { ruido(.35, 6000, 400, 2.5, .4 * v); tono(1400, 90, .3, "sawtooth", .12 * v); tono(60, 40, .4, "sine", .5 * v, .05); },
    gas: v => { ruido(.9, 2500, 800, .7, .22 * v, 0, "highpass"); },
    challenge: v => { tono(180, 480, .35, "sawtooth", .08 * v); tono(360, 960, .3, "triangle", .08 * v, .05); ruido(.3, 400, 4000, 1, .12 * v); },
    trap: v => { ruido(.12, 2000, 6000, 2, .2 * v); tono(260, 130, .1, "square", .08 * v); },
    zap: v => { ruido(.12, 5000, 800, 2, .2 * v); tono(900, 200, .1, "sawtooth", .07 * v); },
    gold: v => { tono(1568, 1568, .12, "triangle", .1 * v); tono(2093, 2093, .16, "triangle", .08 * v, .05); },
    step: v => { ruido(.05, 700, 300, 1, .1 * v); },
    pasto: v => { ruido(.1, 4000, 2000, 1, .12 * v); },
  };
  // nombre de evento -> capas de grabaciones (así suena a material real: golpe grave + aire + eco)
  const CAPAS = {
    boom: [["snd_explosion", 1, 1], ["blast", .8, .7], ["rocks", .6, .6]], blast: [["snd_explosion", 1, .9], ["blast", .85, .6], ["rocks", .7, .45]],
    monster_roar: [["monster_roar", .8, 1], ["howl", .6, .5]], boss: [["boss", .9, 1], ["monster_roar", .55, .6]],
    zap: [["zap", 1, .6]], hit_strong: [["hit_strong", 1, .8], ["hit_crush", .8, .4]], death: [["death", 1, .7]],
    // armas: soplido del aire + impacto del material
    // impacto (solo suena cuando el arma GOLPEA algo) y tajo en el aire (sw_*, suena al blandir)
    hit_slash: [["hit_slash", 1, .9]], hit_stab: [["hit_stab", 1, .9]], chop: [["chop", 1, .9]],
    hit_crush: [["hit_crush", 1, .9], ["rocks_light", 1.3, .25]], hammer: [["hammer", 1, 1], ["rocks", .8, .35]], reap: [["reap", 1, .9]],
    sw_slash: [["miss", 1.25, .5], ["miss", 1.9, .2]], sw_stab: [["miss", 1.8, .45]], sw_chop: [["miss", .95, .55]],
    sw_crush: [["miss", .75, .6], ["miss", 1.1, .2]], sw_hammer: [["miss", .6, .65], ["miss", .9, .25]], sw_reap: [["miss", 1, .55], ["miss", 1.5, .25]],
    hit: [["hit", 1, .8], ["snd_hit", 1.1, .35]], hit_magic: [["hit_magic", 1, .8], ["evoke", 1.4, .2]],
    atk_crossbow: [["atk_crossbow", 1, .9], ["miss", 1.4, .25]], hit_arrow: [["hit_arrow", 1, .8], ["miss", 1.7, .25]],
    door_bar: [["door_bar", .9, 1], ["chains", 1.1, .5], ["stone_set", .7, .5]], door_open: [["door_open", 1, .9], ["chains", .8, .4], ["snd_door_open", 1, .5]],
    lightning: [["snd_lightning", 1, .8], ["lightning", 1.2, .5]], mastery: [["mastery", 1, .9], ["charms", 1, .3]],
    hurt: [["hit_strong", 1.25, .55], ["snd_hit", .8, .5], ["body_armor", 1, .3]], debris: [["wood_break", 1, .9], ["rocks", 1.3, .4]], pasto: [["trample", 1.4, .5], ["plant", 1.2, .3]],
    anvil: [["hammer", 1.3, .8], ["bell", 1.8, .3], ["stone_set", 1, .5]], swap: [["click", 1.5, .6], ["rope", 1.8, .25]], trap: [["trap", 1, .9], ["stone_set", .8, .5]],
  };
  CAPAS.hit_bone = [["bones", 1.3, .7], ["hit", 1.7, .3]]; CAPAS.die_bone = [["bones", .85, 1], ["rocks_light", 1.4, .4]];
  CAPAS.hit_metal = [["hit_parry", 1.1, .7], ["amb_drip_metal_1", 2.2, .25]]; CAPAS.die_metal = [["hit_parry", .7, .8], ["shatter", 1.3, .4], ["amb_drip_metal_1", 1.2, .4]];
  CAPAS.hit_slime = [["amb_gurgle_1", 1.5, .55], ["puff", .9, .5]]; CAPAS.die_slime = [["amb_gurgle_1", .8, .8], ["puff", .7, .6], ["amb_splash_1", 1.2, .4]];
  CAPAS.hit_flesh = [["hit", .9, .45], ["snd_bite", 1.3, .3]]; CAPAS.die_flesh = [["hit_strong", .75, .7], ["snd_bite", .8, .4], ["body_armor", 1.25, .3], ["amb_splash_1", 1.6, .2]];   // «death» y «snd_death» son SOLO del héroe
  CAPAS.hit_stone = [["rocks_light", 1, .6], ["stone_set", 1.5, .35]]; CAPAS.die_stone = [["rocks", .8, .9], ["wall_break_2", 1, .6], ["debris", 1, .4]];
  CAPAS.hit_ghost = [["snd_ghost", 1.4, .3], ["hit_magic", 1.2, .5]]; CAPAS.die_ghost = [["ghost_scream", 1.2, .5], ["snd_ghost", .9, .5]];
  CAPAS.hit_bug = [["amb_skitter_1", 1.5, .5], ["bee", 2, .15]]; CAPAS.die_bug = [["amb_skitter_1", .9, .6], ["puff", 1.4, .35], ["hit_crush", 1.5, .3]];
  CAPAS.hit_fire = [["burning", 1.3, .4], ["hit_magic", .9, .4]]; CAPAS.die_fire = [["burning", .8, .6], ["blast", 1.4, .35]];
  // voces de cada bicho al recibir daño o al atacar
  CAPAS.voz_rat = [["amb_rat_1", 1.1, .7]]; CAPAS.voz_dog = [["dog_growl", 1.2, .6]]; CAPAS.voz_bat = [["amb_bat_1", 1.2, .6]]; CAPAS.voz_big = [["monster_roar", 1.5, .35], ["howl", 1.6, .2]];
  // voces de los jefes por familia (17-12-2026): roar = rugido al aparecer / cambiar de fase, hit = al recibir daño, die = al morir, atk = al preparar un ataque.
  // Cada familia mezcla grabaciones de mis sonidos a otra velocidad (más grave = más grande). Nada de pitidos.
  const FAMILIAS = {
    slime:   { roar: [["amb_gurgle_1", .55, .9], ["monster_roar", .5, .55], ["amb_splash_1", .7, .4]], hit: [["amb_gurgle_2", 1.1, .6], ["puff", .8, .5]], die: [["amb_gurgle_1", .4, 1], ["amb_splash_1", .6, .7], ["puff", .5, .6]], atk: [["amb_gurgle_2", .7, .7], ["amb_splash_2", .8, .5]] },
    bestia:  { roar: [["monster_roar", .7, 1], ["dog_growl", .55, .6]], hit: [["hit_strong", .9, .5], ["dog_growl", 1.1, .4]], die: [["monster_roar", .55, 1], ["body_armor", .6, .5], ["hit_strong", .6, .6]], atk: [["dog_growl", .7, .7], ["howl", .9, .3]] },
    bicho:   { roar: [["amb_skitter_1", .6, .8], ["monster_roar", .9, .5], ["bee", .8, .3]], hit: [["amb_skitter_2", 1.2, .6], ["hit_crush", 1.4, .4]], die: [["amb_skitter_1", .5, .8], ["shatter", .7, .5], ["hit_crush", .8, .5]], atk: [["amb_skitter_2", .9, .7], ["amb_fly", 1, .3]] },
    maquina: { roar: [["amb_anvil", .6, .8], ["amb_rumble", .8, .7], ["alert", .7, .4]], hit: [["hit_parry", .8, .7], ["amb_drip_metal_1", 1.6, .4]], die: [["snd_explosion", .8, .9], ["amb_anvil", .5, .7], ["shatter", .8, .5]], atk: [["chargeup", .8, .6], ["amb_anvil", .9, .5]] },
    fuego:   { roar: [["monster_roar", .8, .9], ["burning", .7, .8]], hit: [["burning", 1.2, .5], ["hit_magic", .9, .4]], die: [["burning", .6, .8], ["blast", .8, .7], ["monster_roar", .6, .6]], atk: [["burning", .9, .7], ["amb_lava_1", 1, .5]] },
    hielo:   { roar: [["amb_ice_1", .6, .9], ["amb_gale_1", .8, .7], ["monster_roar", 1.2, .35]], hit: [["snd_crystal", 1.2, .6], ["amb_ice_2", 1.4, .5]], die: [["snd_shatter", .7, .9], ["amb_ice_1", .5, .8], ["shatter", .8, .5]], atk: [["amb_gust_1", .9, .6], ["snd_crystal", .8, .5]] },
    sombra:  { roar: [["ghost_scream", .7, .7], ["amb_whisper_1", .8, .8], ["monster_roar", .5, .5]], hit: [["snd_ghost", 1.2, .6], ["hit_magic", 1, .4]], die: [["ghost_scream", .55, .9], ["snd_ghost", .7, .7], ["cursed", .9, .5]], atk: [["amb_whisper_2", .8, .8], ["ghost", .8, .5]] },
    hueso:   { roar: [["bones", .6, .8], ["monster_roar", .9, .5], ["amb_moan_1", .7, .6]], hit: [["bones", 1.3, .7], ["hit", 1.7, .3]], die: [["bones", .6, 1], ["rocks_light", 1.1, .6], ["amb_moan_2", .6, .5]], atk: [["bones", .9, .7], ["amb_moan_1", .9, .5]] },
    metal:   { roar: [["challenge", .7, .7], ["monster_roar", 1, .5], ["trumpet_note", .8, .4]], hit: [["hit_parry", 1.1, .8], ["body_armor", .9, .4]], die: [["hit_parry", .7, .8], ["shatter", 1, .5], ["body_armor", .6, .7]], atk: [["chains", 1, .5], ["hit_parry", .8, .5]] },
    cristal: { roar: [["snd_crystal", .6, .9], ["amb_chime", .7, .7], ["monster_roar", 1.1, .3]], hit: [["snd_crystal", 1.3, .8]], die: [["snd_shatter", .8, 1], ["snd_crystal", .6, .8]], atk: [["amb_chime", .9, .7], ["snd_crystal", .9, .6]] },
    piedra:  { roar: [["amb_rumble", .6, .9], ["monster_roar", .5, .7], ["rocks", .6, .6]], hit: [["rocks_light", 1, .7], ["stone_set", 1.3, .5]], die: [["wall_break_2", .8, 1], ["rocks", .6, .9], ["debris", .8, .6]], atk: [["rocks", .9, .7], ["amb_rumble", .9, .5]] },
    agua:    { roar: [["amb_lap_1", .7, .7], ["amb_splash_1", .6, .9], ["monster_roar", 1.1, .35]], hit: [["amb_splash_2", 1.2, .7], ["water", 1.3, .4]], die: [["amb_splash_1", .5, .9], ["water", .7, .8], ["amb_lap_2", .6, .6]], atk: [["water", .9, .8], ["amb_splash_2", .9, .5]] },
    carne:   { roar: [["monster_roar", .6, 1], ["amb_moan_2", .55, .8], ["amb_gurgle_2", .6, .5]], hit: [["snd_bite", .9, .6], ["amb_gurgle_1", 1, .4], ["hit", .8, .4]], die: [["monster_roar", .45, 1], ["amb_splash_1", .7, .7], ["amb_moan_1", .5, .6]], atk: [["amb_moan_1", .7, .7], ["snd_bite", .8, .5]] },
    planta:  { roar: [["amb_creak_2", .6, .8], ["monster_roar", .8, .5], ["grass", .6, .6]], hit: [["grass", 1.3, .7], ["plant", 1.1, .4]], die: [["tree_fall", .8, .9], ["grass", .7, .8], ["plant", .7, .5]], atk: [["plant", .8, .7], ["amb_gurgle_2", .9, .4]] },
  };
  for (const [f, v] of Object.entries(FAMILIAS)) for (const [k, capas] of Object.entries(v)) CAPAS["jv_" + f + "_" + k] = capas;
  // pasos según la superficie
  CAPAS.step_stone = [["step", 1, .6], ["snd_step", 1.15, .25]]; CAPAS.step_wood = [["step", .7, .5], ["wood_break", 2.4, .22], ["stone_set", 1.8, .18]];
  CAPAS.step_carpet = [["step", .55, .38], ["puff", 2.2, .12]]; CAPAS.step_metal = [["step", 1.4, .45], ["amb_drip_metal_1", 1.6, .35]];
  CAPAS.step_grass = [["grass", 1, .7], ["trample", 1.5, .3]]; CAPAS.step_dirt = [["step", .85, .5], ["rocks_light", 1.6, .3]];
  CAPAS.step_water = [["water", 1, .7], ["amb_splash_1", 1.5, .25]];
  CAPAS.dig = [["dig", 1, .8], ["rocks_light", 1.2, .5]];
  function sfx(n, x, y, vol) {
    const o = { x, y, vol: vol || .8 };
    if (n === "dash.ogg") { sonar("dash.ogg", Object.assign(o, { vol: .6 })); return; }
    if (n === "gold") { const now = ctx ? ctx.currentTime : 0; rachaOro = now - ultOro < .7 ? Math.min(12, rachaOro + 1) : 0; ultOro = now; o.rate = Math.pow(1.0595, rachaOro); }
    if (SINT[n] && ctx) { const nw = ctx.currentTime; if (nw - (ultimo["s_" + n] || 0) > .05 && voces < 22) { ultimo["s_" + n] = nw; if (!(o.x !== undefined && Math.hypot(o.x - cam.x, o.y - cam.y) > 330)) SINT[n](o.vol / .8 * (o.x !== undefined ? clamp(1.1 - Math.hypot(o.x - cam.x, o.y - cam.y) / 330, .2, 1) : 1)); } }
    const c = CAPAS[n]; if (c) { const vr = 1 + (Math.random() - .5) * (n.indexOf("step_") === 0 ? .16 : .1); for (const [nn, r, v] of c) sonar(nn, Object.assign({}, o, { rate: r * vr, vol: (o.vol) * v })); return; }
    sonar(n, o);
  }
  // sonidos sueltos del ambiente que aparecen al azar según el bioma (goteo, crujidos, viento...)
  const AMB = {
    alcantarillas: ["amb_drip_1", "amb_drip_2", "amb_drip_3", "amb_rat_1", "amb_gurgle_1", "amb_gurgle_2", "amb_splash_1", "amb_splash_2", "amb_trickle_1", "amb_trickle_2", "amb_lap_1", "amb_lap_2", "amb_drip_leaf_1", "amb_frog_1", "amb_fly", "amb_skitter_1"],
    prision: ["amb_creak_1", "amb_creak_2", "amb_moan_1", "amb_moan_2", "amb_whisper_1", "amb_whisper_2", "amb_rat_2", "amb_drip_2", "amb_drip_metal_1", "amb_drip_metal_2", "amb_skitter_2", "amb_gust_1"],
    cuevas: ["amb_pebbles_1", "amb_pebbles_2", "amb_rumble", "amb_bat_1", "amb_bat_2", "amb_drip_3", "amb_wind_1", "amb_gust_2", "amb_skitter_1", "amb_ice_1", "amb_lava_1", "amb_drip_metal_2"],
    ciudad: ["amb_anvil", "amb_chime", "amb_creak_1", "amb_whisper_1", "amb_wind_2", "amb_drip_2", "amb_gust_1", "amb_drip_metal_1", "amb_cricket_1", "amb_thunder_far_2", "amb_rain_light_1"],
    salones: ["amb_lava_1", "amb_lava_2", "amb_moan_1", "amb_moan_2", "amb_crackle", "amb_whisper_1", "amb_whisper_2", "amb_rumble", "amb_thunder_far_1", "amb_thunder_far_2", "amb_gale_1", "amb_hail"],
  };
  let ambId = "", ambT = null;
  function ambiente(id) {
    ambId = id; clearTimeout(ambT); if (env && ctx) env.gain.setTargetAtTime({ alcantarillas: .3, prision: .22, cuevas: .36, ciudad: .18, salones: .32 }[id] || .22, ctx.currentTime, .5); if (!id) return;
    const paso = () => { if (ambId !== id) return; const l = AMB[id]; if (l && ctx && cfg.sfx) { const n = l[(Math.random() * l.length) | 0]; sonar(n, { vol: .35 + Math.random() * .3, global: true, var: .3, min: 1 }); }
      ambT = setTimeout(paso, 1500 + Math.random() * 3800); };
    ambT = setTimeout(paso, 1500);
  }
  function vida(f) {
    if (!ctx || !lp) return; const bajo = f < .3 && f > 0;
    lp.frequency.setTargetAtTime(bajo ? 900 + f * 12000 : 18000, ctx.currentTime, .25);
    if (bajo && !latido) latido = setInterval(() => { if (cfg.sfx) SINT.latido(.9); }, 1000 + f * 1500);
    else if (!bajo && latido) { clearInterval(latido); latido = null; }
  }
  function aplicarVol() { if (gSfx) gSfx.gain.value = cfg.sfx ? cfg.vs : 0; if (pista) pista.volume = cfg.musica ? cfg.vm * volMus : 0; }
  function musica(nombre) {
    if (nombre === pistaNombre) return; pistaNombre = nombre;
    if (!ctx) return;      // se empieza al primer toque
    const nueva = new window.Audio("audio/m/" + nombre + ".ogg"); nueva.loop = true; nueva.volume = 0; nueva.play().catch(() => {});
    const vieja = pista; pista = nueva; volMus = 0;
    const paso = () => {
      volMus = Math.min(1, volMus + .03); if (pista === nueva) nueva.volume = cfg.musica ? cfg.vm * volMus : 0;
      if (vieja) vieja.volume = Math.max(0, vieja.volume - .03 * Math.max(.1, cfg.vm));
      if (volMus < 1 || (vieja && vieja.volume > .01)) setTimeout(paso, 60); else if (vieja) { vieja.pause(); }
    };
    paso();
  }
  return {
    iniciar, sfx, musica, ambiente, vida, cfg, guardar, aplicarVol, setCam: (x, y) => { cam = { x, y }; }, actual: () => pistaNombre,
    parar() { if (latido) { clearInterval(latido); latido = null; } if (lp && ctx) lp.frequency.value = 18000; if (pista) { pista.pause(); pista = null; } pistaNombre = ""; ambiente(""); },
  };
})();
