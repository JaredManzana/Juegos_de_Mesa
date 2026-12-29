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
    explosion: [['blast', .8, .9], ['debris', .4, .8, .08]], fuego: [['burning', .6, 1.1, 0, 0, 1]], hielo: [['shatter', .5, 1.2], ['amb_ice_1', .4, 1.2, 0, 0, .6]], trampa: [['trap', .8, 1]], mecha: [['burning', .3, 1.7, 0, 0, .5], ['click', .4, .8]], planta: [['plant', .6, 1]], teleporte: [['teleport', .6, 1]], estado: [['debuff', .4, 1]], cadena: [['chains', .7, 1.1]], oveja: [['sheep', .6, 1]], cuna: [['lullaby', .6, 1]], revive: [['evoke', .6, 1], ['charms', .4, 1]],
    choque: [['hit_strong', .9, .55, 0, 400], ['amb_thunder_near_1', .7, 1, 0, 0, 2.6], ['hit_parry', .6, .7]], viento: [['amb_gust_1', .6, 1.1, 0, 0, 1], ['miss', .5, .6]], caida: [['hit_strong', .9, .5, 0, 420], ['rocks', .6, .8, 0, 0, 1.2]], letra: [['stone_set', .8, .75], ['hit_strong', .4, .6, 0, 400]], desafio: [['challenge', .7, .9]], remate: [['hit_crush', .9, .6], ['blast', .6, .6], ['amb_thunder_near_1', .5, .8, .1, 0, 2.6]], gloria: [['boss', .8, 1], ['levelup', .5, 1, .5]], ruina: [['tomb', .8, .9], ['death', .7, .75, .15]], cuenta: [['gold', .3, 1.3]],
    invocar: [['hit_strong', .55, .7, 0, 500], ['stone_set', .8, .8], ['puff', .6, .8], ['debris', .3, 1, .06, 0, .7]], impulso: [['miss', .45, .8]], armadura: [['hit_parry', .75, .95], ['amb_anvil', .22, 1.3, 0, 0, .4]], cura: [['drink', .5, 1], ['charms', .35, 1.1, .15]],
    nota0: [['amb_anvil', .3, 1.2, 0, 0, .5]], nota1: [['amb_anvil', .3, 1.8, 0, 0, .5]], nota2: [['amb_anvil', .3, 1.35, 0, 0, .5]], nota3: [['amb_anvil', .3, 1.6, 0, 0, .5]], sedal: [['click', .2, 2]], burbuja: [['amb_gurgle_1', .35, 1.7, 0, 0, .3]], trago: [['drink', .6, 1.1]], puerta: [['door_open', .5, 1, 0, 0, .7]],   // minijuegos del refugio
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
  let calla = false; function suena(n, vol = 1) { if (cx && cx.state === 'running' && !calla && !silFx && S[n] && voces <= 22) montar(cx, bus, n, vol, cx.currentTime, () => voces--); }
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
  /* música: dos pistas que se funden. Cada sala tiene tres temas: suena uno al azar y, al acabar, sigue otro distinto.
     Si los dos jugadores eligieron salas distintas, se turnan: una canción de una, la siguiente de la otra */
  let pista = null, cual = '', tema = '', antes = {}, salas = [], vuelta = 0, tocado = false; const SALAS = ['sewers', 'prison', 'caves', 'city', 'halls'];
  // volumen medio medido de cada pista (dB): todas se llevan a la misma fuerza
  const DB = { city_1: -23.7, city_2: -20.3, city_3: -19.5, sewers_1: -25.2, sewers_2: -23.2, sewers_3: -24.7, caves_1: -24.8, caves_2: -27, caves_3: -27.4, prison_1: -26.8, prison_2: -23.4, prison_3: -22, halls_1: -23.4, halls_2: -23, halls_3: -23.3, theme_1: -20.6, halls_tense: -23.5, caves_tense: -22.3, sewers_tense: -23.7, city_tense: -22.3, prison_tense: -19.2 }, nivel = () => Math.min(1, mMu * .85 * 10 ** ((-26.8 - (DB[tema] || -24)) / 20));
  function musica(...l) { const n = l.join('+'); if (n === cual) return; cual = n; salas = l.filter(x => SALAS.includes(x)); vuelta = 0; if (tocado) pon(); }
  // dormida: el refugio abierto encima pone su propia música
  let sueno = false; const duerme = si => { sueno = si; if (pista) si ? pista.pause() : !silMu && !document.hidden && pista.play().catch(() => {}); };
  function pon() {
    const sala = salas.length && salas[vuelta++ % salas.length], l = [1, 2, 3].map(i => sala + '_' + i).filter(x => x !== antes[sala]), vieja = pista; tema = sala ? l[Math.floor(Math.random() * l.length)] : cual; if (sala) antes[sala] = tema;
    const a = pista = new Audio(R + 'musica/' + tema + '.ogg'); let veces = 0; a.loop = !sala; a.volume = 0; a.onended = () => { if (a !== pista) return; if (a.duration < 45 && !veces++) a.play().catch(() => {}); else pon(); };   // los temas cortos suenan dos veces
    if (!silMu && !document.hidden && !sueno) a.play().catch(() => {});
    let k = 0; const t = setInterval(() => { k = Math.min(1, k + .05); if (a === pista) a.volume = k * nivel(); if (vieja) vieja.volume = Math.max(0, vieja.volume - .04); if (k >= 1) { clearInterval(t); if (vieja) vieja.pause(); } }, 60);
  }
  // El navegador solo deja sonar después de un toque de verdad, y en celular eso es LEVANTAR el dedo, no apoyarlo. Además puede dormir el sonido al cambiar de aplicación: cada toque lo despierta si hace falta
  function despierta() { tocado = true; if (cx && cx.state !== 'running') cx.resume().catch(() => {}); if (!pista) { if (cual) pon(); } else if (pista.paused && !pista.ended && !silMu && !document.hidden && !sueno) pista.play().catch(() => {}); }
  for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, despierta, true);
  const aplica = () => { if (bus) bus.gain.value = silFx ? 0 : mFx; if (pista) { pista.volume = nivel(); silMu || sueno ? pista.pause() : pista.play().catch(() => {}); } guarda(); };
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
  document.addEventListener('visibilitychange', () => { if (pista && !silMu) document.hidden || sueno ? pista.pause() : pista.play().catch(() => {}); if (cx && !document.hidden && cx.state !== 'running') cx.resume().catch(() => {}); });
  return { get calla() { return calla; }, set calla(v) { calla = v; }, abrir, medir, suena, evento, musica, duerme, ruta: r => R = r, lista: () => Object.keys(S), familia, get contexto() { return cx; }, get pista() { return pista; }, get tema() { return tema; }, get cargados() { return cargados; },
    get efectos() { return mFx; }, set efectos(v) { mFx = v; aplica(); }, get volMusica() { return mMu; }, set volMusica(v) { mMu = v; aplica(); }, get silEfectos() { return silFx; }, set silEfectos(v) { silFx = v; aplica(); }, get silMusica() { return silMu; }, set silMusica(v) { silMu = v; aplica(); } };
})();
