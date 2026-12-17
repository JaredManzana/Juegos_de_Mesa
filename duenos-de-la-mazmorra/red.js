/* Salas por código (como en Pueblos y Caminos): el anfitrión corre las reglas
   y todos los demás le mandan sus jugadas. */
(() => {
const R = window.Reglas, UI = window.UI;
const $ = s => document.querySelector(s);
const esc = UI.esc;
const PFX = 'duenos-mazmorra-v1-';
/* TURN gratis de ExpressTURN (igual que los otros juegos) */
const TURN = [{ urls: ['turn:free.expressturn.com:3478', 'turn:free.expressturn.com:3478?transport=tcp'], username: '000000002111826771', credential: 'K/M7/4CQlshGBnzTsL8N0XkLVp4=' }];
const PEER_OPTS = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }, ...TURN] } };
if (location.hash === '#relay') PEER_OPTS.config.iceTransportPolicy = 'relay';
const ESPERA = 30000, MAX = 8, NOMBRES_BOT = ['Rata Rey', 'Goo', 'Tengu', 'DM-300', 'Yog', 'Mímico', 'Gólem'];

const guarda = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)) } catch (e) {} };
const lee = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v) } catch (e) { return d } };
let myName = lee('dm-name', '') || '', myTok = lee('dm-tok', '');
if (!myTok) { myTok = Math.random().toString(36).slice(2) + Date.now().toString(36); guarda('dm-tok', myTok) }

let peer = null, hostConn = null, isHost = false, code = '', L = [], S = null, V = null, yo = 0, cfg = { ...R.OPC, ...(lee('dm-cfg', {})) };
let lobbyV = null, joinTimer = 0, wantRejoin = false, joinTries = 0, sigTry = 0, timers = [];
let desfase = 0, desdeLocal = 0, claveEspera = '', avisadoHasta = 0, chat = [], sinLeer = 0, botDesde = 0, ultimaSeq = 0, nudged = {};

/* ---------- pantallas ---------- */
function pantalla(p) {
  if (window.Cuenta) Cuenta.sala('duenos-de-la-mazmorra', p === 'home' ? '' : code);
  for (const id of ['home', 'lobby', 'game']) $('#' + id).hidden = id !== p;
  document.body.classList.toggle('ingame', p === 'game');
}
function homeErr(t) { pantalla('home'); $('#homeErr').textContent = t; renderResume() }
function cleanup() {
  try { hostConn && hostConn.close() } catch (e) {}
  for (const x of L) try { x.conn && x.conn.close() } catch (e) {}
  try { peer && peer.destroy() } catch (e) {}
  peer = null; hostConn = null; clearTimeout(joinTimer); timers.forEach(clearInterval); timers = [];
}
const envia = (c, m) => { if (c && c.open) try { c.send(m) } catch (e) {} };
const mkCode = () => Array.from({ length: 4 }, () => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[Math.random() * 31 | 0]).join('');
const netErr = e => e && ['network', 'server-error', 'socket-error'].includes(e.type) ? 'No hay conexión con el servidor. Revisa tu internet e intenta de nuevo.' : 'Algo falló con la conexión (' + (e && e.type || 'error') + '). Intenta de nuevo.';

/* ---------- sala de espera ---------- */
const libreColor = () => UI.COLORES.find(c => !L.some(x => x.color === c));
const libreFicha = () => UI.FICHAS.map(f => f[0]).find(f => !L.some(x => x.ficha === f));
const nuevoAsiento = o => ({ color: libreColor(), ficha: libreFicha(), on: true, ...o });
const pub = () => L.map(x => ({ name: x.name, color: x.color, ficha: x.ficha, on: x.on, host: !!x.host, bot: !!x.bot }));
const OPCIONES = [
  ['dinero', 'Dinero inicial', 'Lo que recibe cada quien', [[1000, '1000'], [1500, '1500'], [2000, '2000']]],
  ['minutos', 'Límite de tiempo', 'Al acabar gana el más rico', [[0, 'Sin límite'], [30, '30 min'], [60, '1 hora'], [90, '1 h 30']]],
  ['subasta', 'Subastas', 'Lo que no se compra, se subasta'],
  ['repartir', 'Repartir 2 propiedades', 'Partida más rápida'],
  ['doble', 'Doble en La Entrada', 'Caer justo ahí da 400'],
  ['bote', 'Bote en la fogata', 'Multas e impuestos van a quien caiga'],
  ['presoCobra', 'El preso cobra alquiler', 'Regla normal: sí'],
  ['cobrarAMano', 'Hay que pedir el alquiler', 'Si no lo cobras a tiempo, lo pierdes']
];
function renderLobby() {
  const v = lobbyV; if (!v) return;
  $('#codeOut').textContent = v.code || '····';
  $('#lobbyCount').textContent = `(${v.L.length} de ${MAX})`;
  $('#lobbyList').innerHTML = v.L.map((x, i) => `<div class="asiento" style="--c:${x.color}">${window.SPR.html(x.ficha, 'listo', { semilla: i })}<b>${esc(x.name)}${i === v.you ? ' (tú)' : ''}</b><small>${x.host ? 'anfitrión' : x.bot ? 'bot' : x.on ? '' : 'sin señal'}</small>${isHost && !x.host ? `<button data-fuera="${i}" aria-label="Sacar a ${esc(x.name)}">✕</button>` : ''}</div>`).join('');
  $('#btnBot').hidden = !isHost || v.L.length >= MAX;
  $('#fichas').innerHTML = UI.FICHAS.map(([f, n], i) => { const quien = v.L.findIndex(x => x.ficha === f); return `<button data-ficha="${f}" title="${n}" aria-label="${n}" class="${quien === v.you ? 'sel' : ''}" ${quien >= 0 && quien !== v.you ? 'disabled' : ''}>${window.SPR.html(f, 'quieto', { semilla: i })}</button>` }).join('');
  $('#opciones').innerHTML = OPCIONES.map(([k, t, s, ops]) => `<div class="opc"><div><b>${t}</b><small>${s}</small></div>${ops
    ? `<select data-opc="${k}" ${isHost ? '' : 'disabled'} aria-label="${t}">${ops.map(([val, txt]) => `<option value="${val}" ${v.cfg[k] === val ? 'selected' : ''}>${txt}</option>`).join('')}</select>`
    : `<button class="sw ${v.cfg[k] ? 'si' : ''}" data-sw="${k}" ${isHost ? '' : 'disabled'} aria-pressed="${!!v.cfg[k]}">${v.cfg[k] ? 'Sí' : 'No'}</button>`}</div>`).join('');
  $('#btnStart').hidden = !isHost;
  $('#btnStart').disabled = v.L.length < 2 || !v.code;
  $('#startHint').textContent = isHost ? (v.L.length < 2 ? 'Falta alguien: comparte el código o añade un bot.' : '') : 'El anfitrión empieza la partida.';
}
function lobbySync() {
  if (S) return;
  guardaHost();
  L.forEach((x, i) => { if (x.conn) envia(x.conn, { t: 'lobby', L: pub(), cfg, code, you: i }) });
  lobbyV = { L: pub(), cfg, code: peer && peer.open ? code : '', you: 0 };
  pantalla('lobby'); renderLobby();
}

/* ---------- anfitrión ---------- */
const guardaHost = () => guarda('dm-host', { code, cfg, ts: Date.now(), S, L: L.map(x => ({ name: x.name, tok: x.tok, color: x.color, ficha: x.ficha, host: x.host, bot: x.bot })) });
function sync() {
  if (!S) return;
  guardaHost();
  const v = { ...S, mazos: undefined, ahora: Date.now() };
  L.forEach((x, j) => { if (x.conn) envia(x.conn, { t: 'state', v, you: j }) });
  onState(structuredClone(v), L.findIndex(x => x.host));
}
function hostRoom(resume) {
  if (!window.Peer) return homeErr('No se pudo cargar la conexión. Revisa tu internet y recarga la página.');
  cleanup(); isHost = true; let tries = 0; V = null; UI.reinicia(); chat = [];
  if (resume) {
    code = resume.code; cfg = { ...cfg, ...resume.cfg };
    L = resume.L.map(x => ({ ...x, on: !!x.host || !!x.bot, conn: null })); S = resume.S;
    const h = L.findIndex(x => x.host); if (h >= 0 && myName) { L[h].name = myName; if (S) S.players[h].name = myName }
    if (S) { S.players.forEach((p, j) => p.on = !!L[j] && L[j].on); S.desde = Date.now(); if (S.subasta) S.subasta.fin = Date.now() + 15000 }
  } else { code = mkCode(); L = []; L.push(nuevoAsiento({ name: myName, tok: myTok, host: true })); S = null }
  lobbyV = { L: pub(), cfg, code: '', you: 0 }; pantalla('lobby'); $('#lobbyTop').textContent = resume ? 'Recuperando la sala…' : 'Creando sala…'; renderLobby();
  const open = () => {
    peer = new Peer(PFX + code, PEER_OPTS); const me = peer;
    setTimeout(() => { if (peer === me && !me.open && !me.destroyed) { $('#lobbyTop').textContent = 'El servidor tarda en responder, reintentando…'; try { me.destroy() } catch (e) {} open() } }, 12000);
    peer.on('open', () => { if (peer !== me) return; $('#lobbyTop').textContent = 'Código de la sala'; if (S) sync(); else lobbySync() });
    peer.on('connection', c => { c.on('data', m => hostMsg(c, m)); c.on('close', () => hostClose(c)); c.on('error', () => {}) });
    peer.on('disconnected', () => { if (peer === me && !me.destroyed) try { me.reconnect() } catch (e) {} });
    peer.on('error', e => {
      if (peer !== me) return;
      if (e.type === 'unavailable-id') {
        if (resume && tries++ < 10) { try { me.destroy() } catch (x) {} setTimeout(() => { if (peer === me) open() }, 3000); return }
        if (!resume) { code = mkCode(); try { me.destroy() } catch (x) {} return open() }
        cleanup(); return homeErr('No pude recuperar la sala ' + code + '. Crea una nueva.');
      }
      if (e.type === 'peer-unavailable') return;
      if (['network', 'server-error', 'socket-error'].includes(e.type)) { UI.toast('Se perdió la conexión con el servidor. Reintentando…'); setTimeout(() => { if (peer === me && me.disconnected && !me.destroyed) try { me.reconnect() } catch (x) {} }, 2500); return }
      UI.toast(netErr(e));
    });
  };
  open();
  timers.push(setInterval(motor, 500));
  if (S) { pantalla('game'); sync() }
}
/* el reloj del anfitrión: subastas, votos y bots */
function motor() {
  if (!S) return;
  const now = Date.now();
  if (R.reloj(S, now)) return sync();
  if (S.fase === 'fin') return;
  if (S.voto) {
    const votan = L.map((x, i) => i).filter(i => i !== S.voto.p && !L[i].bot && L[i].on && !S.players[i].quebrado);
    const m = (votan.length / 2 | 0) + 1;
    if (S.voto.si.length >= Math.min(m, votan.length || 1)) { R.anota(S, 'Votaron saltar la jugada de ' + S.players[S.voto.p].name + '.'); S.saltar = { p: S.voto.p, clave: S.turnNo, hasta: now + 20000 }; S.voto = null; return sync() }
    if (S.voto.no.length > votan.length - m) { S.voto = null; R.anota(S, 'No se salta.'); return sync() }
  }
  /* deja que se vean las animaciones antes de que juegue un bot */
  if (now < botDesde) return;
  if (document.visibilityState === 'visible' && UI.pausa()) return;
  const saltado = S.saltar && now < S.saltar.hasta ? S.saltar.p : -1;
  const lista = S.players.map((p, i) => i).filter(i => L[i].bot || i === saltado);
  for (const i of lista.sort(() => Math.random() - .5)) {
    if (S.subasta && now - (S.ultimaPuja || 0) < 1600) return;
    const esSalto = i === saltado && !L[i].bot;
    if (esSalto && !R.esperando(S).includes(i)) { S.saltar = null; continue }
    const a = R.bot(S, i, esSalto); if (!a) continue;
    if (L[i].bot && a.t === 'ofrecer') continue;
    try { R.jugada(S, i, a, now) } catch (e) { continue }
    /* un bot construye todo de una vez, para mostrarlo en una sola escena */
    for (let k = 0, b; a.t === 'edificar' && k < 12 && (b = R.bot(S, i)) && b.t === 'edificar'; k++) try { R.jugada(S, i, b, now) } catch (e) { break }
    if (a.t === 'pujar') S.ultimaPuja = now;
    if (esSalto && (a.t === 'terminar' || !R.esperando(S).includes(i))) S.saltar = null;
    botDesde = now + (a.t === 'tirar' ? 2600 : 1000);
    return sync();
  }
}
function hostMsg(c, m) {
  if (!m || typeof m !== 'object') return;
  if (m.t === 'hi') {
    const name = String(m.name || 'Invitado').trim().slice(0, 14) || 'Invitado', tok = String(m.tok || '').slice(0, 40);
    let idx = L.findIndex(x => x.tok === tok && !x.host && !x.bot);
    if (idx < 0) idx = L.findIndex(x => !x.host && !x.bot && x.name.toLowerCase() === name.toLowerCase() && (!x.on || !x.conn || !x.conn.open));
    if (idx < 0 && S) { envia(c, { t: 'started' }); setTimeout(() => c.close(), 500); return }
    if (idx >= 0) { const x = L[idx], old = x.conn; x.conn = c; x.tok = tok; x.on = true; if (old && old !== c) try { old.close() } catch (e) {} }
    else {
      if (L.length >= MAX) { envia(c, { t: 'full' }); setTimeout(() => c.close(), 500); return }
      let n = name, k = 2; while (L.some(x => x.name.toLowerCase() === n.toLowerCase())) n = name.slice(0, 11) + ' ' + (k++);
      L.push(nuevoAsiento({ name: n, tok, conn: c })); UI.toast(n + ' entró a la sala.');
    }
    if (S) { S.players[idx].on = true; R.anota(S, L[idx].name + ' volvió a entrar.'); sync() } else lobbySync();
    return;
  }
  const i = L.findIndex(x => x.conn === c); if (i < 0) return;
  if (m.t === 'act' && S && m.a && typeof m.a === 'object') { const err = aplica(i, m.a); if (err) envia(c, { t: 'err', m: err }); else sync(); return }
  if (m.t === 'ficha' && !S) return eligeFicha(i, m.f);
  if (m.t === 'chat') return rutaChat(i, m.x);
  if (m.t === 'nudge') return rutaApurar(i);
  if (m.t === 'salto') return rutaSalto(i);
  if (m.t === 'voto') return rutaVoto(i, !!m.si);
  if (m.t === 'bye') { if (!S) { L.splice(i, 1); lobbySync() } try { c.close() } catch (e) {} }
}
function aplica(i, a) {
  if (!S) return 'No hay partida.';
  try { R.jugada(S, i, a, Date.now()) } catch (e) { return e.message || 'Error' }
  if (a.t === 'pujar') S.ultimaPuja = Date.now();
  if (S.saltar && S.saltar.p === i) S.saltar = null;
  if (a.t === 'tirar') botDesde = Date.now() + 2600;
  return null;
}
function hostClose(c) {
  const i = L.findIndex(x => x.conn === c); if (i < 0) return;
  const quien = L[i].name; L[i].conn = null;
  if (S) { L[i].on = false; S.players[i].on = false; R.anota(S, quien + ' se desconectó. Puede volver con el mismo código.'); sync() } else { L.splice(i, 1); lobbySync() }
}
function eligeFicha(i, f) { if (UI.FICHAS.some(x => x[0] === f) && !L.some(x => x.ficha === f)) { L[i].ficha = f; lobbySync() } }
function empieza() {
  if (!isHost || L.length < 2) return;
  S = R.nueva(L, cfg, Date.now()); botDesde = Date.now() + 4500; UI.reinicia(); sync();
}

/* ---------- invitado ---------- */
function joinRoom(c, auto) {
  if (!window.Peer) return homeErr('No se pudo cargar la conexión. Revisa tu internet y recarga la página.');
  cleanup(); isHost = false; code = c; wantRejoin = true; guarda('dm-guest', { code, ts: Date.now() });
  if (!auto) { V = null; UI.reinicia(); chat = []; lobbyV = { L: [], cfg, code, you: -1 }; pantalla('lobby'); $('#lobbyTop').textContent = 'Entrando a la sala…'; renderLobby() }
  peer = new Peer(PEER_OPTS); const me = peer; let tries = 0;
  const fallo = () => { cleanup(); homeErr('No se pudo conectar. Revisa que el anfitrión tenga el juego abierto en pantalla, y si alguien usa datos móviles prueben con wifi.') };
  const attempt = () => {
    if (peer !== me || (hostConn && hostConn.open)) return;
    tries++; try { hostConn && hostConn.close() } catch (e) {}
    const cn = peer.connect(PFX + code, { reliable: true }); hostConn = cn;
    cn.on('open', () => { if (hostConn !== cn) return; joinTries = 0; sigTry = 0; $('#lost').hidden = true; envia(cn, { t: 'hi', name: myName, tok: myTok }) });
    cn.on('data', m => { if (hostConn === cn) guestMsg(m) });
    cn.on('close', () => { if (hostConn === cn) perdido() }); cn.on('error', () => {});
    clearTimeout(joinTimer); joinTimer = setTimeout(() => { if (peer !== me || (hostConn && hostConn.open)) return; if (tries < 3) attempt(); else if (auto) perdido(); else fallo() }, 9000);
  };
  peer.on('open', attempt);
  clearTimeout(joinTimer); joinTimer = setTimeout(() => { if (peer !== me || me.open) return; if (sigTry++ < 2) return joinRoom(c, auto); sigTry = 0; if (auto) return perdido(); fallo() }, 10000);
  peer.on('disconnected', () => { if (peer === me && !me.destroyed) try { me.reconnect() } catch (e) {} });
  peer.on('error', e => {
    if (peer !== me) return; clearTimeout(joinTimer);
    if (auto) return perdido();
    cleanup();
    if (e.type === 'peer-unavailable') return homeErr('No encontré la sala ' + code + '. Revisa el código, o que el anfitrión vuelva a abrir el juego.');
    homeErr(netErr(e));
  });
}
function perdido() {
  if (!wantRejoin) return;
  hostConn = null; joinTries++; $('#lost').hidden = false;
  if (joinTries > 8) { $('#lostText').textContent = 'No pude volver a entrar. Puede que el anfitrión haya cerrado el juego. Toca «Reintentar» cuando vuelva.'; return }
  $('#lostText').textContent = `Intentando volver a entrar… (${joinTries} de 8). Tu lugar se guarda.`;
  clearTimeout(joinTimer); joinTimer = setTimeout(() => { if (wantRejoin) joinRoom(code, true) }, 3000);
}
function guestMsg(m) {
  if (!m || typeof m !== 'object') return;
  switch (m.t) {
    case 'lobby': lobbyV = m; cfg = { ...cfg, ...m.cfg }; V = null; UI.reinicia(); $('#lobbyTop').textContent = 'Código de la sala'; pantalla('lobby'); renderLobby(); break;
    case 'state': if (m.v && m.v.players && m.v.players[m.you]) { myName = m.v.players[m.you].name; onState(m.v, m.you) } break;
    case 'chat': llegaChat(m); break;
    case 'nudge': llegaApuro(m); break;
    case 'err': UI.toast(m.m); break;
    case 'full': wantRejoin = false; cleanup(); homeErr('Esa sala ya está llena (máximo 8).'); break;
    case 'started': wantRejoin = false; cleanup(); homeErr('Esa partida ya empezó. Para volver usa exactamente el mismo nombre que tenías.'); break;
  }
}

/* ---------- común ---------- */
function onState(v, you) {
  V = v; yo = you; desfase = v.ahora - Date.now();
  /* los 30 segundos se cuentan con el reloj de cada celular */
  const clave = v.turnNo + ':' + v.desde;
  if (clave !== claveEspera) { claveEspera = clave; desdeLocal = Date.now() - Math.max(0, v.ahora - v.desde) }
  pantalla('game'); UI.recibe(v, you);
}
const faltan = () => Math.max(0, Math.ceil((ESPERA - (Date.now() - desdeLocal)) / 1000));
function doAct(a) {
  if (isHost) { const err = aplica(L.findIndex(x => x.host), a); if (err) UI.toast(err); else sync(); return err }
  if (!hostConn || !hostConn.open) { UI.toast('Sin conexión. Reconectando…'); return 'no' }
  envia(hostConn, { t: 'act', a }); return null;
}
const miIndice = () => L.findIndex(x => x.host);
function rutaApurar(i) {
  if (!S || S.fase === 'fin') return;
  const now = Date.now(); if (now - S.desde < ESPERA - 1500 || now - (nudged[i] || 0) < 10000) return;
  const a = R.esperando(S).filter(j => j !== i); if (!a.length) return; nudged[i] = now;
  const m = { t: 'nudge', de: S.players[i].name, a };
  L.forEach((x, j) => { if (x.host) llegaApuro(m); else if (x.conn) envia(x.conn, m) });
}
function llegaApuro(m) { if (Array.isArray(m.a) && m.a.includes(yo)) UI.apurado(m.de); else if (V) UI.toast(m.de + ' está apurando ⏰') }
function rutaSalto(i) {
  if (!S || S.voto || S.fase === 'fin' || S.players[i].quebrado) return;
  const now = Date.now(); if (now - S.desde < ESPERA - 1500) return;
  const p = R.esperando(S).find(j => j !== i && !L[j].bot); if (p == null || R.esperando(S).includes(i)) return;
  S.voto = { p, si: [i], no: [], fin: now + R.VOTO_MS };
  R.anota(S, S.players[i].name + ' pide saltar la jugada de ' + S.players[p].name + '.'); sync();
}
function rutaVoto(i, si) {
  if (!S || !S.voto || S.voto.p === i || S.voto.si.includes(i) || S.voto.no.includes(i)) return;
  (si ? S.voto.si : S.voto.no).push(i); sync();
}

/* ---------- chat ---------- */
function rutaChat(i, x) {
  x = String(x || '').trim().slice(0, 160); if (!x) return;
  const who = S ? S.players[i] : L[i];
  const m = { t: 'chat', de: who.name, c: who.color, x };
  L.forEach(y => { if (y.host) llegaChat(m); else if (y.conn) envia(y.conn, m) });
}
function llegaChat(m) {
  chat.push(m); if (chat.length > 80) chat.shift();
  if ($('#chat').hidden) { sinLeer++; UI.toast(m.de + ': ' + m.x) }
  pintaChat();
}
function pintaChat() {
  const l = $('#chatLog'); l.innerHTML = chat.map(m => `<p><b style="color:${esc(m.c)};text-shadow:0 1px 1px #000a">${esc(m.de)}:</b> ${esc(m.x)}</p>`).join('') || '<p class="small">Aquí negocian los tratos.</p>'; l.scrollTop = l.scrollHeight;
  $('#gChat').hidden = !sinLeer; $('#gChat').textContent = sinLeer > 9 ? '9+' : sinLeer;
}
function mandaChat(x) { if (isHost) rutaChat(miIndice(), x); else envia(hostConn, { t: 'chat', x }) }
const RAPIDAS = ['Te lo cambio', '¿Cuánto quieres?', 'Ni loco', 'Trato hecho', '¡Paga!', 'Jajaja', 'Espérenme un rato', 'Buena jugada'];

/* ---------- salir, volver ---------- */
function salir() {
  wantRejoin = false;
  if (isHost) { if (S && S.fase !== 'fin' && !confirm('Eres el anfitrión: si sales, la partida se detiene. Podrás retomarla desde el inicio.')) return; guardaHost() }
  else { envia(hostConn, { t: 'bye' }); guarda('dm-guest', null) }
  setTimeout(() => { cleanup(); L = []; S = null; V = null; UI.reinicia(); $('#chat').hidden = true; $('#lost').hidden = true; homeErr('') }, 120);
}
function renderResume() {
  const box = $('#resumeBox'), h = lee('dm-host', null), g = lee('dm-guest', null); let html = '';
  if (h && h.S && h.S.fase !== 'fin' && Date.now() - h.ts < 864e5) html = `<button class="go big" id="btnResume">Retomar la partida ${esc(h.code)}</button>`;
  if (g && Date.now() - g.ts < 216e5) html += `<button class="go big" id="btnRejoin">Volver a la sala ${esc(g.code)}</button>`;
  box.innerHTML = html; box.hidden = !html;
  $('#btnResume')?.addEventListener('click', () => { myName = $('#myName').value.trim() || myName; hostRoom(h) });
  $('#btnRejoin')?.addEventListener('click', () => { if (pideNombre()) joinRoom(g.code) });
}
function pideNombre() {
  myName = $('#myName').value.trim().slice(0, 14);
  if (!myName) { $('#homeErr').textContent = 'Primero pon tu nombre.'; $('#myName').focus(); return false }
  guarda('dm-name', myName); $('#homeErr').textContent = ''; return true;
}
$('#myName').value = myName;
if (window.Cuenta) Cuenta.listo.then(u => { if (u) { myName = u.nombre.slice(0, 14); $('#myName').value = myName; const c = (new URLSearchParams(location.search).get('sala') || '').toUpperCase().slice(0, 4); if (c.length === 4 && !peer) { guarda('dm-name', myName); joinTries = 0; sigTry = 0; joinRoom(c) } } });
$('#btnHost').onclick = () => { if (pideNombre()) hostRoom() };
$('#btnJoin').onclick = () => {
  if (!pideNombre()) return;
  const c = $('#joinCode').value.trim().toUpperCase(); if (c.length !== 4) { $('#homeErr').textContent = 'El código tiene 4 letras.'; return }
  joinTries = 0; sigTry = 0; joinRoom(c);
};
$('#joinCode').addEventListener('keydown', e => { if (e.key === 'Enter') $('#btnJoin').click() });
const pedida = new URLSearchParams(location.search).get('sala'); if (pedida) $('#joinCode').value = pedida.slice(0, 4).toUpperCase();
$('#btnLeave').onclick = salir;
$('#btnStart').onclick = empieza;
$('#btnBot').onclick = () => {
  if (!isHost || L.length >= MAX) return;
  const n = NOMBRES_BOT.find(x => !L.some(y => y.name === x)); L.push(nuevoAsiento({ name: n, bot: true, tok: 'bot' + Math.random() })); lobbySync();
};
$('#lobby').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.fuera != null && isHost) { const x = L.splice(+b.dataset.fuera, 1)[0]; try { x.conn && (envia(x.conn, { t: 'err', m: 'El anfitrión te sacó de la sala.' }), setTimeout(() => x.conn.close(), 300)) } catch (z) {} lobbySync() }
  if (b.dataset.ficha) { UI.son('clic', .4); if (isHost) eligeFicha(0, b.dataset.ficha); else envia(hostConn, { t: 'ficha', f: b.dataset.ficha }) }
  if (b.dataset.sw && isHost) { cfg[b.dataset.sw] = !cfg[b.dataset.sw]; guarda('dm-cfg', cfg); lobbySync() }
});
$('#opciones').addEventListener('change', e => { const k = e.target.dataset.opc; if (k && isHost) { cfg[k] = +e.target.value; guarda('dm-cfg', cfg); lobbySync() } });
$('#btnCopy').onclick = () => navigator.clipboard?.writeText(code).then(() => UI.toast('Código copiado'), () => UI.toast('El código es ' + code));
$('#btnShare').onclick = () => {
  const url = location.origin + location.pathname + '?sala=' + code;
  if (navigator.share) navigator.share({ title: 'Dueños de la Mazmorra', text: 'Entra a mi sala: ' + code, url }).catch(() => {});
  else navigator.clipboard?.writeText(url).then(() => UI.toast('Link copiado'), () => UI.toast(url));
};
for (const id of ['#btnBookHome', '#btnBookLobby']) $(id).onclick = () => window.Libro.abre();
$('#btnRetry').onclick = () => { joinTries = 0; wantRejoin = true; joinRoom(code, true) };
$('#btnLostHome').onclick = () => { wantRejoin = false; guarda('dm-guest', null); cleanup(); $('#lost').hidden = true; UI.reinicia(); homeErr('') };
const abreChat = () => { $('#chat').hidden = !$('#chat').hidden; sinLeer = 0; pintaChat() };
$('#btnChatLobby').onclick = abreChat;
$('#chatX').onclick = () => { $('#chat').hidden = true };
$('#rapidas').innerHTML = RAPIDAS.map(t => `<button type="button">${t}</button>`).join('');
$('#rapidas').onclick = e => { if (e.target.tagName === 'BUTTON') mandaChat(e.target.textContent) };
$('#chatForm').onsubmit = e => { e.preventDefault(); mandaChat($('#chatIn').value); $('#chatIn').value = '' };
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || !peer || peer.destroyed) return;
  if (peer.disconnected) try { peer.reconnect() } catch (e) {}
  if (!isHost && wantRejoin && (!hostConn || !hostConn.open)) { joinTries = 0; joinRoom(code, true) }
});
addEventListener('beforeunload', () => { if (isHost && S) guardaHost() });

window.App = {
  doAct, faltan, salir, abreChat,
  ahora: () => Date.now() + desfase,
  soyAnfitrion: () => isHost,
  otra: () => { if (isHost) { S = null; UI.reinicia(); lobbySync() } },
  apurar: () => { if (faltan() || Date.now() < avisadoHasta) return; avisadoHasta = Date.now() + 12000; if (isHost) rutaApurar(miIndice()); else envia(hostConn, { t: 'nudge' }); UI.render() },
  avisado: () => Date.now() < avisadoHasta,
  pedirSalto: () => { if (isHost) rutaSalto(miIndice()); else envia(hostConn, { t: 'salto' }) },
  votar: si => { if (isHost) rutaVoto(miIndice(), si); else envia(hostConn, { t: 'voto', si }) }
};
renderResume();
if (location.hash === '#test') window.__dm = {
  solo(n = 4, o = {}) { myName = myName || 'Prueba'; cleanup(); isHost = true; code = 'TEST'; cfg = { ...R.OPC, ...o }; L = []; L.push(nuevoAsiento({ name: myName, tok: myTok, host: true })); for (let i = 1; i < n; i++) L.push(nuevoAsiento({ name: NOMBRES_BOT[i - 1], bot: true, tok: 'b' + i })); S = R.nueva(L, cfg, Date.now()); botDesde = Date.now() + 4500; UI.reinicia(); timers.push(setInterval(motor, 500)); sync() },
  get S() { return S }, sync, L: () => L
};
})();
