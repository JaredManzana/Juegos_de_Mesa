/* Sonido: solo grabaciones de la biblioteca, mezcladas en capas (golpe grave + material + voz de la criatura + eco de sala).
   Dos volúmenes separados (música y efectos). Los archivos se bajan y decodifican al tocar «Empezar», así nada suena tarde. */
const Sonido = (() => {
  let R = '../assets/', cx = null, bus, eco, mFx = .8, mMu = .5, silFx = false, silMu = false, voces = 0;
  const buf = {}, lee = k => { try { return JSON.parse(localStorage.getItem('cpd.' + k)); } catch (e) { return null; } }, guarda = () => { try { localStorage.setItem('cpd.vol', JSON.stringify({ mFx, mMu, silFx, silMu })); } catch (e) {} };
  const v0 = lee('vol'); if (v0) ({ mFx, mMu, silFx, silMu } = v0);
  const EXT = { dog_growl: 'ogg' };
  // capa: [grabación, volumen, velocidad, retraso en s, filtro grave en Hz, duración máxima en s]
  const F = {
    roedor: { ataca: [['amb_rat_1', .5, 1.5, 0, 0, .35]], duele: [['amb_rat_1', .6, 1.8, 0, 0, .3]], muere: [['amb_rat_1', .7, .9, 0, 0, .7]] },
    pinza: { ataca: [['amb_skitter_1', .6, 1.2, 0, 0, .4]], duele: [['hit_parry', .3, 1.5]], muere: [['amb_skitter_1', .7, .7, 0, 0, .7], ['shatter', .25, .7]] },
    gnoll: { ataca: [['dog_growl', .6, 1.05, 0, 0, .6]], duele: [['dog_growl', .6, 1.5, 0, 0, .35]], muere: [['dog_growl', .8, .7]] },
    baba: { ataca: [['amb_gurgle_1', .7, 1.3, 0, 0, .5]], duele: [['amb_splash_1', .5, 1.4, 0, 0, .4]], muere: [['amb_gurgle_1', .8, .8, 0, 0, 1], ['amb_splash_1', .5, .8, .1, 0, .7]] },
    oveja: { ataca: [['sheep', .5, 1]], duele: [['sheep', .45, 1.3]], muere: [['sheep', .5, .8]] },
    hueso: { ataca: [['bones', .35, 1.5, 0, 0, .3]], duele: [['bones', .5, 1.35, 0, 0, .4]], muere: [['bones', .95, .95]] },
    insecto: { ataca: [['bee', .5, 1.1, 0, 0, .45]], duele: [['bee', .5, 1.6, 0, 0, .3]], muere: [['bee', .6, .65, 0, 0, .9]] },
    arana: { ataca: [['amb_skitter_1', .7, .85, 0, 0, .5]], duele: [['amb_skitter_1', .6, 1.5, 0, 0, .3]], muere: [['amb_skitter_1', .8, .55, 0, 0, 1]] },
    ave: { ataca: [['amb_bat_1', .7, 1.1, 0, 0, .5]], duele: [['amb_bat_1', .7, 1.5, 0, 0, .35]], muere: [['amb_bat_1', .8, .75, 0, 0, .9]] },
    maquina: { ataca: [['amb_anvil', .3, .7, 0, 1800, .5]], duele: [['amb_anvil', .45, 1.1, 0, 0, .4]], muere: [['blast', .5, .8], ['amb_anvil', .5, .5, .1, 0, .9]] },
    piedra: { ataca: [['stone_set', .8, .8]], duele: [['rocks_light', .6, 1.1, 0, 0, .5]], muere: [['rocks', .8, .85], ['debris', .5, .8, .1]] },
    cristal: { ataca: [['amb_ice_1', .4, 1.4, 0, 0, .5]], duele: [['shatter', .35, 1.5]], muere: [['shatter', .8, .85]] },
    espectro: { ataca: [['ghost', .6, 1, 0, 0, .7]], duele: [['ghost', .5, 1.4, 0, 0, .5]], muere: [['ghost_scream', .5, 1.15, 0, 0, 1.3]] },
    demonio: { ataca: [['monster_roar', .45, 1.35, 0, 0, .6]], duele: [['monster_roar', .45, 1.7, 0, 0, .4]], muere: [['monster_roar', .65, .85, 0, 0, 1.6]] },
    mimic: { ataca: [['door_open', .4, 1.3, 0, 0, .35], ['hit_crush', .6, .8, .05]], duele: [['door_open', .35, 1.6, 0, 0, .3]], muere: [['door_open', .5, .8, 0, 0, .6], ['hit_crush', .5, .7]] },
    pez: { ataca: [['amb_splash_1', .6, 1.25, 0, 0, .4], ['hit_stab', .4, 1.2, .05]], duele: [['amb_splash_1', .5, 1.4, 0, 0, .3]], muere: [['amb_splash_1', .8, .75]] },
    persona: { ataca: [], duele: [['hit', .4, .8]], muere: [['death', .5, 1.15, 0, 0, 1.4]] }
  };
  const FAM = [[/mimic|cofre/, 'mimic'], [/^rata/, 'roedor'], [/cangrejo|escorpion/, 'pinza'], [/gnoll|geomante/, 'gnoll'], [/goo|slime|larva|podrido/, 'baba'], [/esqueleto|sirviente|^enano$/, 'hueso'], [/abeja|moscas/, 'insecto'], [/arana|rueda|serpiente/, 'arana'], [/murcielago|halcon/, 'ave'], [/dm\d|electrico/, 'maquina'], [/golem|estatua|^roca|senuelo/, 'piedra'], [/cristal|hielo|centinela/, 'cristal'], [/espectro|nigromante/, 'espectro'], [/ojo|destripador|sucubo|demoniaco/, 'demonio'], [/pirana/, 'pez']];
  const familia = id => (FAM.find(([r]) => r.test(id || '')) || [0, 'persona'])[1];
  const ARMA = { hueso: 'hit_slash', gnoll: 'hit_slash', piedra: 'hit_crush', maquina: 'hit_crush', persona: 'hit_slash', roedor: 'hit_stab', pinza: 'hit_stab', arana: 'hit_stab', mimic: 'hit_crush' };
  const S = {   // sonidos de la partida
    'carta-tomar': [['click', .55, 1]], 'carta-pasar': [['click', .22, 1.15]], 'carta-soltar': [['click', .45, .85]],
    'carta-robar': [['click', .4, .95], ['miss', .15, 1.5, 0, 0, .2]], 'carta-mostrar': [['amb_gust_1', .3, 1.6, 0, 0, .6], ['badge', .35, 1.1, .12]], 'carta-basura': [['puff', .35, .8]], leer: [['mastery', .55, 1]], /* «ñam ñam»: SOLO al leer un pergamino */ habilidad: [['evoke', .4, 1.2, 0, 0, .6], ['click', .3, 1]], esquiva: [['miss', .7, 1.15]], tic: [['click', .3, 1.6]], oro: [['gold', .4, 1.1]], 'mi-turno': [['badge', .6, 1], ['levelup', .4, 1.15, .1], ['gold', .3, 1.1, .02]], 'sticker-sorpresa': [['mimic', .5, 1.1]], 'sticker-desarmo': [['bones', .6, 1]], 'sticker-veo': [['chargeup', .35, .8, 0, 0, .9]], 'sticker-mio': [['gold', .45, 1.2], ['miss', .4, 1.3, .12]], 'sticker-ya': [['lullaby', .3, 1.3, 0, 0, 1.1]], 'sticker-bomba': [['burning', .4, 1.4, 0, 0, .5], ['blast', .35, 1.2, .45]], 'sticker-hambre': [['eat', .5, 1]], 'sticker-ankh': [['levelup', .4, .9]], 'sticker-hola': [['sheep', .5, 1.1]], 'sticker-bien': [['levelup', .4, 1.2], ['gold', .3, 1.1]], 'sticker-uy': [['water', .5, .8, 0, 0, .6]], 'sticker-rata': [['amb_rat_1', .7, 1.5, 0, 0, .9]], 'sticker-enojo': [['dog_growl', .6, 1.3, 0, 0, .7]], 'sticker-susto': [['ghost', .5, 1.5, 0, 0, .7]], 'sticker-baile': [['amb_skitter_1', .5, 1.2, 0, 0, .7], ['bee', .15, 1.8, 0, 0, .3]], 
    explosion: [['blast', .8, .9], ['debris', .4, .8, .08]], fuego: [['burning', .6, 1.1, 0, 0, 1]], hielo: [['shatter', .5, 1.2], ['amb_ice_1', .4, 1.2, 0, 0, .6]], trampa: [['trap', .8, 1]], mecha: [['burning', .3, 1.7, 0, 0, .5], ['click', .4, .8]], planta: [['plant', .6, 1]], teleporte: [['teleport', .6, 1]], 'humo-ninja': [['puff', .6, 1], ['miss', .35, 1.3]], estado: [['debuff', .4, 1]], cadena: [['chains', .7, 1.1]], oveja: [['sheep', .6, 1]], cuna: [['lullaby', .6, 1]], revive: [['evoke', .6, 1], ['charms', .4, 1]],
    choque: [['hit_strong', .9, .55, 0, 400], ['amb_thunder_near_1', .7, 1, 0, 0, 2.6], ['hit_parry', .6, .7]], viento: [['amb_gust_1', .6, 1.1, 0, 0, 1], ['miss', .5, .6]], caida: [['hit_strong', .9, .5, 0, 420], ['rocks', .6, .8, 0, 0, 1.2]], letra: [['stone_set', .8, .75], ['hit_strong', .4, .6, 0, 400]], desafio: [['challenge', .7, .9]], remate: [['hit_crush', .9, .6], ['blast', .6, .6], ['amb_thunder_near_1', .5, .8, .1, 0, 2.6]], gloria: [['boss', .8, 1], ['levelup', .5, 1, .5]], ruina: [['tomb', .8, .9], ['death', .7, .75, .15]], cuenta: [['gold', .3, 1.3]],
    invocar: [['hit_strong', .55, .7, 0, 500], ['stone_set', .8, .8], ['puff', .6, .8], ['debris', .3, 1, .06, 0, .7]], impulso: [['miss', .45, .8]], armadura: [['hit_parry', .75, .95], ['amb_anvil', .22, 1.3, 0, 0, .4]], cura: [['drink', .5, 1], ['charms', .35, 1.1, .15]],
    nota0: [['amb_anvil', .3, 1.2, 0, 0, .5]], nota1: [['amb_anvil', .3, 1.8, 0, 0, .5]], nota2: [['amb_anvil', .3, 1.35, 0, 0, .5]], nota3: [['amb_anvil', .3, 1.6, 0, 0, .5]], sedal: [['click', .2, 2]], burbuja: [['amb_gurgle_1', .35, 1.7, 0, 0, .3]], trago: [['drink', .6, 1.1]], puerta: [['door_open', .5, 1, 0, 0, .7]],   // minijuegos del refugio
    agua: [['amb_splash_1', .55, .9, 0, 0, .9], ['water', .4, .9, 0, 0, 1]],
    trueno: [['amb_thunder_near_1', .5, .8, 0, 0, 2.8]], llueve: [['water', .28, .62, 0, 0, 1.7], ['amb_splash_1', .14, 1.3, .5, 0, .8]], foto: [['click', .8, 1.5], ['hit_parry', .18, 1.9], ['click', .5, 1.1, .09]],
    tala: [['hit_slash', .45, .75], ['hit_crush', .5, 1.15, 0, 1400]], 'arbol-cae': [['door_open', .55, .55, 0, 0, .8], ['hit_strong', .8, .5, .42, 450], ['grass', .6, .7, .4]], pica: [['stone_set', .55, 1.25], ['hit_parry', .18, 1.5]], 'roca-rompe': [['rocks_light', .8, 1, 0, 0, .8], ['debris', .3, 1.1]], siega: [['miss', .35, 1.3], ['grass', .6, 1.1]], telarana: [['miss', .25, 1.7], ['puff', .3, 1.4]], cava: [['debris', .4, 1.3, 0, 0, .4], ['grass', .35, .8]], regar: [['water', .55, 1.25, 0, 0, .8]], coloca: [['stone_set', .45, 1.05], ['click', .35, .85]], quita: [['door_open', .3, 1.5, 0, 0, .25], ['puff', .3, 1]],   // refugio nuevo
    pagina: [['click', .8, .85]], logro: [['badge', .8, 1], ['levelup', .4, 1.1, .12]], error: [['hit_parry', .25, .6]], boton: [['click', .8, 1]], turno: [['challenge', .35, 1.1], ['chains', .25, .8]], gas: [['gas', .7, 1]], contra: [['hit_parry', .35, 1.3], ['chargeup', .2, 1.8, 0, 0, .3]], 'poca-vida': [['health_critical', .8, 1]], victoria: [['boss', .8, 1]], derrota: [['death', .8, .9]],
    'disparo-bola': [['zap', .6, 1]], 'disparo-electrico': [['lightning', .8, 1], ['blast', .2, 1.6]], 'disparo-muerte': [['ray', .7, .8], ['chargeup', .3, 1.3, 0, 0, .4]], 'disparo-luz': [['ray', .6, 1.25]], 'disparo-vida': [['ghost', .5, .9, 0, 0, .8], ['ray', .3, .9]], impacto: [['hit_magic', .7, 1], ['hit_strong', .35, .8, 0, 600]], paso: [['step', .4, 1]], 'paso-pesado': [['step', .5, .65], ['stone_set', .2, .7]], aleteo: [['miss', .3, 1.5, 0, 1800, .2]]
  };
  for (const f in F) { for (const k in F[f]) if (F[f][k].length) S[f + '-' + k] = F[f][k]; }

  // Las grabaciones vienen a volúmenes muy distintos: se igualan por su tramo más fuerte (50 ms) y se salta el silencio inicial
  function igualar(b) {
    const w = b.sampleRate * .05 | 0; let pico = 0, fuerte = 0; for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); let e = 0; for (let i = 0; i < d.length; i++) { const v = d[i] * d[i]; e += v; if (i >= w) e -= d[i - w] * d[i - w]; if (v > pico) pico = v; if (e > fuerte) fuerte = e; } }
    pico = Math.sqrt(pico) || 1; const k = Math.min(.24 / (Math.sqrt(fuerte / w) || 1), 1.6 / pico, 40); let ini = b.length;
    for (let ch = 0; ch < b.numberOfChannels; ch++) { const d = b.getChannelData(ch); let i = 0; while (i < d.length && Math.abs(d[i]) < pico * .04) i++; ini = Math.min(ini, i); for (i = 0; i < d.length; i++) { const v = d[i] * k; d[i] = Math.abs(v) < .7 ? v : Math.sign(v) * (.7 + .28 * Math.tanh((Math.abs(v) - .7) / .28)); } }
    b.ini = Math.max(0, ini / b.sampleRate - .004); return b;
  }
  function montar(cx, sale, n, vol, t, fin) {
    const al = /^nota\d/.test(n) ? 1 : .95 + Math.random() * .1;   // las notas del baile no desafinan
    for (const [m, v, vel = 1, ret = 0, grave = 0, dur = 0] of S[n]) {
      if (!buf[m]) continue; const s = cx.createBufferSource(), g = cx.createGain(); s.buffer = buf[m]; s.playbackRate.value = vel * al; g.gain.value = v * vol; let p = s;
      if (grave) { const f = cx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = grave; p.connect(f); p = f; } p.connect(g); g.connect(sale);
      if (dur) { g.gain.setValueAtTime(v * vol, t + ret + dur * .6); g.gain.linearRampToValueAtTime(.0001, t + ret + dur); }
      if (fin) { voces++; s.onended = fin; } s.start(t + ret, buf[m].ini); if (dur) s.stop(t + ret + dur + .02);
    }
  }
  let calla = false, veces = 0; function suena(n, vol = 1) { veces++; if (cx && cx.state === 'running' && !calla && !silFx && S[n] && voces <= 22) montar(cx, bus, n, vol, cx.currentTime, () => voces--); }
  // Para comprobar sin oído: calcula la mezcla entera y devuelve pico, fuerza (50 ms más fuertes) y retraso hasta que se oye
  async function medir(n) {
    const o = new OfflineAudioContext(1, 44100 * 1.5, 44100); montar(o, o.destination, n, 1, 0); const d = (await o.startRendering()).getChannelData(0); let pico = 0, e = 0, f = 0; for (let i = 0; i < d.length; i++) { pico = Math.max(pico, Math.abs(d[i])); e += d[i] ** 2; if (i >= 2205) e -= d[i - 2205] ** 2; f = Math.max(f, e); }
    return { n, pico: +pico.toFixed(2), db: Math.round(20 * Math.log10(Math.sqrt(f / 2205) || 1e-6)), ms: Math.round(d.findIndex(x => Math.abs(x) > pico * .1) / 44.1) };
  }
  // Eventos de la sala: eligen la mezcla según la criatura
  function evento(n, fig, extra) {
    const id = fig && !fig.heroe ? fig.id : '', f = familia(id);
    if (n === 'paso') return suena(fig.vuela ? 'aleteo' : f === 'piedra' || f === 'maquina' ? 'paso-pesado' : 'paso', .8);
    if (n === 'golpe') { const base = ARMA[f] || 'hit'; suena(f + '-ataca', .8); S['g-' + base] = S['g-' + base] || [[base, .8, .95], ['hit_strong', .45, .75, 0, 500]]; return suena('g-' + base, Math.min(1.2, .75 + (extra || 1) * .08)); }
    if (n === 'dolor') return suena(f + '-duele', .7); if (n === 'muerte') return suena(f + '-muere');
    if (n === 'disparo') return suena('disparo-' + extra); suena(n);
  }
  /* música: dos reproductores fijos que se turnan y se funden (siempre los mismos dos: el celular solo deja sonar a los que ya tocaste).
     - La que entra no empieza a subir hasta que suena de verdad, y la que sale no baja hasta entonces: nunca hay hueco aunque tarde en bajar.
     - Cada canción da paso donde de verdad se apaga (no en su último segundo, que suele ser silencio). Las que se repiten se funden consigo mismas.
     - Con dos biomas se alternan, suenan las 6 antes de repetir, y de las que quedan suele tocar la que mejor pega con los acordes de la anterior.
     - Un vigilante mira cada segundo que avance: si una descarga falla o se cuelga, pone otra.
     El refugio va en un marco: su música la lleva la página de fuera (LaMusica), así el paso entre menú y refugio también se funde */
  const SALAS = ['sewers', 'prison', 'caves', 'city', 'halls', 'refugio'], CUANTOS = { refugio: 5 }, QUIETA = 4;
  // medido de cada archivo: fuerza (LUFS), segundo en que empieza a oírse, segundos antes del final en que da paso, notas del principio y del final (12, de La a Sol#, en hexadecimal)
  const MIDE = {
    caves_1: [-26.8, 0.9, 3, '000f14011041', '002f14111153'],
    caves_2: [-26.0, 0, 5, '110f37663189', '611f0a32a1d9'],
    caves_3: [-26.5, 0, 4.6, '240d155432cf', '268508b8f574'],
    caves_tense: [-21.3, 0, 5.4, '320d5f9493a7', '02ba27f3d1f4'],
    city_1: [-22.0, 0.7, 3, '000f3636d6e4', '250227f743e9'],
    city_2: [-18.8, 0, 3, '101a2637f4d2', '081714c8a18f'],
    city_3: [-17.8, 0, 3, '102f164783ba', '070c27f3a1d5'],
    city_tense: [-20.9, 0, 5.4, '10061315c2f2', '0e2b462594f1'],
    halls_1: [-22.7, 0.9, 3, '034c1b0614f5', '140f39cb969e'],
    halls_2: [-22.4, 0, 3, '011f14443251', '110f3c4697e3'],
    halls_3: [-21.7, 0.1, 4.1, '022f356643a2', '30063252514f'],
    halls_tense: [-21.6, 0, 5.3, '021f25347150', '023f7a675595'],
    prison_1: [-25.9, 1.2, 4.1, '01f3183342b5', '36290ba3f572'],
    prison_2: [-21.8, 0, 3.6, '043f055241db', '121c011301f1'],
    prison_3: [-20.2, 0, 5.2, '16050bd331af', '02b30f1383c3'],
    prison_boss: [-19.1, 0, 4.4, '120f17355283', '260f1df3c297'],
    prison_tense: [-19.1, 0, 5.3, '0117286533f6', '011e1fd43397'],
    refugio_1: [-18.1, 0, 5.2, '319122032f11', '619370321d1f'],
    refugio_2: [-21.0, 0.4, 15.9, '11001030900f', '00401062010f'],
    refugio_3: [-17.1, 0.1, 12.8, 'f3a5201e5123', 'f292100c1022'],
    refugio_4: [-14.4, 0, 3, '070f01427160', '142f18341290'],
    refugio_5: [-20.9, 0, 7.2, 'f024570a3110', '308f1a2c5333'],
    sewers_1: [-22.8, 0.8, 3, '3d170e82f162', '272d0c35a3f1'],
    sewers_2: [-20.6, 0.6, 3.2, '1f1a4aa2c063', '286d07f4b570'],
    sewers_3: [-22.6, 0.7, 3.8, '01121f925341', '23130ff3d380'],
    sewers_tense: [-22.1, 0, 3.2, '25071fb5e472', '22640fe24654'],
    theme_1: [-18.1, 0.2, 3, 'f046310b7211', '303f14152240']
  };
  let PAPA = null; try { if (parent !== window) PAPA = parent.LaMusica || null; } catch { /* marco de otra web */ }
  let dos = null, pista = null, cual = '', tema = '', antes = {}, bolsa = {}, salas = [], vuelta = 0, tocado = false, lista = '', fijo = '', seguidas = 0, mira = [-1, 0], reloj = 0, ult = 0, maestro = 0, cola = null;
  // todas a la misma fuerza; las tensas, un pelo por encima
  const nivel = t => Math.min(1, mMu * .85 * 10 ** ((-26.8 + (t.endsWith('_tense') ? 1.5 : 0) - (MIDE[t] || [-22])[0]) / 20));
  const debe = () => tocado && !!cual && !silMu && !document.hidden, otro = () => dos[pista === dos[0] ? 1 : 0];
  const pega = (a, b) => { if (!MIDE[a] || !MIDE[b]) return 0; let s = 0, x = 0, y = 0; for (let i = 0; i < 12; i++) { const p = parseInt(MIDE[a][4][i], 16), q = parseInt(MIDE[b][3][i], 16); s += p * q; x += p * p; y += q * q; } return s / Math.sqrt(x * y || 1); };
  const suelta = () => { if (lista && lista !== fijo && salas.length) (bolsa[lista.split('_')[0]] || []).push(lista); lista = ''; };   // la que estaba preparada y no llegó a sonar vuelve a la bolsa
  function musica(...l) {
    if (PAPA) return PAPA.musica(...l); l = [...new Set(l.map(x => x.replace('inundada', 'sewers')))]; const n = l.join('+'); if (n === cual) return;
    suelta(); cual = n; salas = l.filter(x => SALAS.includes(x)); vuelta = 0; if (tocado) pon(n.endsWith('_tense') ? 2 : 3);
  }
  // dejar fijo un tema de la sala (o '' para que se turnen)
  function fija(t) { if (PAPA) return PAPA.fija(t); if (fijo === (t || '')) return; suelta(); fijo = t || ''; if (tocado && salas.length && tema !== fijo) pon(3); }
  function elige() {
    if (!salas.length) return cual; const sala = salas[vuelta++ % salas.length]; if (fijo.startsWith(sala + '_')) return fijo;
    if (!bolsa[sala] || !bolsa[sala].length) bolsa[sala] = Array.from({ length: CUANTOS[sala] || 3 }, (_, i) => sala + '_' + (i + 1));
    const b = bolsa[sala], l = b.filter(x => x !== antes[sala]).sort((x, y) => pega(tema, y) - pega(tema, x)), t = l[Math.random() < .65 ? 0 : Math.random() * l.length | 0] || b[0]; b.splice(b.indexOf(t), 1); return t;
  }
  function carga(a, t) { if (a.tema === t && !a.error) return; a.tema = t; a.src = R + 'musica/' + t + '.ogg'; a.load(); }
  function pon(seg) {
    if (!dos) dos = [0, 1].map(() => { const a = new Audio(); a.preload = 'auto'; a.g = 0; a.tema = ''; a.onended = () => { if (a === pista && !cola) pon(1.5); }; a.ontimeupdate = () => { if (a === pista && !cola && a.g === 1 && a.currentTime > 8 && a.duration - a.currentTime < (MIDE[a.tema] || [0, 0, 3])[2]) pon(1.8); }; return a; });
    tema = lista || elige(); lista = ''; antes[tema.split('_')[0]] = tema;
    if (pista && pista.g > 0 && otro().g > 0) { cola = [tema, seg]; if (pista.g < otro().g) pista = otro(); pista.sube = .5; otro().baja = .4; return late(); }   // cambio a mitad de un fundido: se queda la que más suena, se va la otra y entonces entra la nueva
    cola = null; arranca(tema, seg);
  }
  function arranca(t, seg) {
    const a = !pista ? dos[0] : pista.g > 0 ? otro() : pista; pista = a; carga(a, t); a.g = 0; a.sube = seg; a.volume = 0; otro().baja = seg * 1.4; mira = [-1, 0];
    try { a.currentTime = (MIDE[t] || [0, 0])[1]; } catch { /* aún sin datos */ } vive();
  }
  const pinta = () => { for (const a of dos || []) a.volume = Math.max(0, Math.min(1, Math.sin(a.g * Math.PI / 2) * maestro * nivel(a.tema))); };
  function late() { if (!reloj && dos) { ult = performance.now(); reloj = setInterval(paso, 40); } }
  function paso() {
    const n = performance.now(), d = Math.max(0, Math.min(.25, (n - ult) / 1000)), si = debe(), o = otro(); ult = n;
    maestro = document.hidden ? 0 : si ? Math.min(1, maestro + d / .8) : Math.max(0, maestro - d / .5);
    if (!maestro && !si) { o.g = 0; for (const a of dos) a.pause(); if (cola) { const c = cola; cola = null; arranca(...c); } pinta(); clearInterval(reloj); reloj = 0; return; }
    const oye = pista.g > 0 || pista.readyState > 2 && !pista.paused; if (oye) pista.g = Math.min(1, pista.g + d / pista.sube);
    if (o.g > 0 && (oye || cola || o.ended)) o.g = Math.max(0, o.g - d / o.baja); pinta();
    if (!o.g) { if (!o.paused) o.pause(); if (cola) { const c = cola; cola = null; return arranca(...c); } if (pista.g === 1 && maestro === 1) { clearInterval(reloj); reloj = 0; if (!lista) { lista = elige(); carga(o, lista); } } }
  }
  function vive() { if (pista && debe() && pista.paused && !pista.ended) pista.play().catch(() => {}); late(); }
  setInterval(() => {
    if (!pista || !debe() || cola) { mira = [-1, 0]; return; } const x = pista.currentTime; if (x !== mira[0] && !pista.paused) { mira = [x, 0]; seguidas = 0; return; }
    vive(); const o = otro(); if (++mira[1] < (pista.error ? 1 : o.g > 0 && !o.ended ? 12 : QUIETA)) return;   // con la anterior aún sonando no hay prisa: se deja bajar
    if (seguidas++ > 5 && seguidas % 8) return; lista = ''; pista.tema = ''; if (!o.g) o.tema = ''; pon(2);   // sin internet no insiste a cada rato
  }, 1000);
  // El navegador solo deja sonar después de un toque de verdad, y en celular eso es LEVANTAR el dedo, no apoyarlo. Además puede dormir el sonido al cambiar de aplicación: cada toque lo despierta si hace falta
  function despierta() { if (cx && cx.state !== 'running') cx.resume().catch(() => {}); if (PAPA) return PAPA.despierta(); tocado = true; if (!pista) { if (cual) pon(2.5); } else if (pista.paused) vive(); }
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, despierta, true);
  const aplica = () => { if (bus) bus.gain.value = silFx ? 0 : mFx; if (pista) { pinta(); vive(); } guarda(); };
  let cargados = false; async function abrir(avance) {
    if (cx) return; cx = new (window.AudioContext || webkitAudioContext)(); cx.resume().catch(() => {});   // sin esperar: en celular no contesta hasta que se levanta el dedo
    const c = cx.createDynamicsCompressor(); c.threshold.value = -14; c.connect(cx.destination); bus = cx.createGain(); bus.gain.value = silFx ? 0 : mFx; bus.connect(c);
    // eco corto de sala de piedra
    eco = cx.createConvolver(); const L = cx.sampleRate * 1.1 | 0, ir = cx.createBuffer(2, L, cx.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / L) ** 4; } eco.buffer = ir;
    const h = cx.createGain(), lp = cx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; h.gain.value = .16; bus.connect(lp); lp.connect(eco); eco.connect(h); h.connect(c);
    const l = [...new Set([...Object.values(S).flat().map(x => x[0]), 'hit', 'hit_slash', 'hit_stab', 'hit_crush'])]; let n = 0; const malos = [];
    await Promise.all(l.map(async m => { try { buf[m] = igualar(await cx.decodeAudioData(await (await fetch(R + 'sonidos/' + m + '.' + (EXT[m] || 'mp3'))).arrayBuffer())); } catch (e) { malos.push(m); } if (avance) avance(++n / l.length); }));
    if (malos.length) console.error('Sonidos que no cargan:', malos.join(', ')); cargados = true; return malos;
  }
  document.addEventListener('visibilitychange', () => { if (pista) document.hidden ? paso() : vive(); if (cx && !document.hidden && cx.state !== 'running') cx.resume().catch(() => {}); });
  const api = { get veces() { return veces; }, get calla() { return calla; }, set calla(v) { calla = v; }, abrir, medir, suena, evento, musica, fija, despierta, ruta: r => R = r, lista: () => Object.keys(S), familia, get contexto() { return cx; }, get pista() { return PAPA ? PAPA.pista : pista; }, get tema() { return PAPA ? PAPA.tema : tema; }, get pareja() { return dos; }, get cargados() { return cargados; },
    get efectos() { return mFx; }, set efectos(v) { mFx = v; aplica(); }, get volMusica() { return mMu; }, set volMusica(v) { mMu = v; aplica(); }, get silEfectos() { return silFx; }, set silEfectos(v) { silFx = v; aplica(); }, get silMusica() { return silMu; }, set silMusica(v) { silMu = v; aplica(); } };
  window.LaMusica = api; return api;
})();
