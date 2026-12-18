// Shattered Knight: menús, controles y bucle principal
"use strict";

const cv = document.getElementById("c"), g = cv.getContext("2d", { alpha: false }), UIel = document.getElementById("ui");
const ID_JUEGO = "shattered-knight";
const ES_LOCAL = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);   // el nivel de pruebas (?demo) solo existe en el equipo de desarrollo, no en la página pública
const guardado = Object.assign({ gemas: 0, mej: {}, mejor: {}, partidas: 0, victorias: 0, nombre: "", heroe: "warrior", hab: {}, skin: 0, ropas: [0], ini: 0 }, JSON.parse(localStorage.getItem("sk-datos") || "{}"));
const guardarDatos = () => localStorage.setItem("sk-datos", JSON.stringify(guardado));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const mobil = LITE;   // celular o ?movil para probar los controles táctiles en el PC

let zoomD = (guardado.zoom | 0), pantalla = "carga", dpr = 1, W = 0, H = 0, Z = 4, hs = 3;
let semVista = 0, V = null, yo = null, cam = { x: 0, y: 0 }, mapaCv = null, bioma = BIOMAS[0], pisoVisto = 0, visitadas = new Set(), pausa = false, ultimoV = null;
let esAnfitrion = true, mensajeMenu = "", codigoEscrito = "";
const ctrl = { mx: 0, my: 0, aim: null, fuego: false, hab: 0, swap: 0, inter: 0, touch: { fuego: false, joy: null }, mouse: { x: 0, y: 0, activo: false }, teclas: {} };

// ------------------------------------------------------------ pantalla
function ajustar() {
  dpr = Math.min(2, window.devicePixelRatio || 1); if (LITE) dpr = Math.max(1, dpr * .5); W = cv.width = Math.round(innerWidth * dpr); H = cv.height = Math.round(innerHeight * dpr);
  Z = Math.max(1, Math.min(10, Math.round(H / 250) + zoomD)); hs = Math.max(2, Math.round(H / 360));
}
function cambiarZoom(d) { const n = Math.max(-2, Math.min(3, zoomD + d)); if (n === zoomD) return; zoomD = n; try { guardado.zoom = n; guardarDatos(); } catch (e) {} ajustar(); }
addEventListener("resize", ajustar); ajustar();

// ------------------------------------------------------------ pantallas HTML
function nombreJugador() { return limpio(guardado.nombre || (window.Cuenta && Cuenta.nombre && Cuenta.nombre()) || "Héroe"); }
function retrato(h, z, sk) { const spr = sk ? h.spr + "_k" + sk : h.spr, a = ATLAS[spr]; return `<span class="ret" style="width:${a[0] * z}px;height:${a[1] * z}px;background-image:url(img/s/${spr}.png);background-size:${256 * z}px auto"></span>`; }
function mostrar(nombre, html) { pantalla = nombre; UIel.className = "pantalla " + nombre; UIel.innerHTML = html; UIel.style.display = html ? "flex" : "none"; }
const ico = (hoja, c, r, z, ancho) => `<i class="ic" style="width:${16 * z}px;height:${16 * z}px;background-image:url(img/i/${hoja}.png);background-size:${((typeof IMG !== "undefined" && IMG.i && IMG.i[hoja] && IMG.i[hoja].width) || ancho || 256) * z}px auto;background-position:${-c * 16 * z}px ${-r * 16 * z}px"></i>`;
// sprite animado con CSS: frames [inicio, cantidad] de la hoja; z = zoom
const animado = (spr, z, ini, n, extra) => { const a = ATLAS[spr]; if (!a) return ""; const w = a[0] * z; return `<span class="ret anda" style="--w:${w}px;--i:${ini};--n:${n};width:${w}px;height:${a[1] * z}px;background-image:url(img/s/${spr}.png);background-size:${a[0] * a[2] * z}px auto;${extra || ""}"></span>`; };
function desfile() {
  // héroes corriendo por la parte de abajo perseguidos por bichos
  const hs = HEROES.map((h, i) => `<div class="corre" style="--d:${i * 2.2}s;--t:19s">${animado(h.spr, 4, 2, 6)}</div>`).join("");
  const bichos = [["rat", 1, 2], ["skeleton", 2, 6], ["gnoll", 3, 6], ["crab", 4, 2], ["brute", 5, 6]].map(([n, k, fr], i) => `<div class="corre bicho" style="--d:${.7 + i * 2.9}s;--t:19s">${animado(n, 4, (ATLAS[n] && ATLAS[n][2] >= 8) ? 2 : 0, (ATLAS[n] && ATLAS[n][2] >= 8) ? 6 : 2)}</div>`).join("");
  const brasas = Array.from({ length: 22 }, (_, i) => `<b class="brasa" style="left:${(i * 47) % 100}%;--d:${(i * 1.7) % 9}s;--t:${6 + (i * 3) % 6}s;--s:${2 + i % 3}px"></b>`).join("");
  return `<div class="escena">${brasas}<div class="suelo"></div>${bichos}${hs}</div>`;
}
function pintarMenu() {
  const nom = esc(nombreJugador()), h = HEROES.find(q => q.id === guardado.heroe) || HEROES[0];
  const mejor = Math.max(0, ...DIFICULTADES.map(d => guardado.mejor[d.id] || 0));
  mostrar("menu", `
    ${desfile()}
    <div class="mp">
      <div class="mp-barra"><span class="mp-pil">${ico("items", 1, 8, 1)} ${guardado.gemas}</span><span class="mp-pil nom">${ico("swords", 0, 0, 1)} ${nom}</span></div>
      <div class="mp-logo"><span class="espada">${ico("swords", 0, 0, 3)}</span><h1>SHATTERED<br>KNIGHT</h1><span class="espada der">${ico("swords", 0, 0, 3)}</span></div>
      <p class="mp-sub">Mazmorras cooperativas · hasta 4 jugadores</p>
      <div class="mp-cuerpo">
        <div class="mp-panel mp-menu">
          <button data-a="solo" class="mp-t jugar">${ico("swords", 0, 0, 3)}<span><b>Jugar</b><small>Un jugador</small></span></button>
          <button data-a="crear" class="mp-t azul">${ico("items", 7, 3, 2)}<span><b>Crear sala</b><small>Amigos, hasta 4</small></span></button>
          <div class="mp-t unir"><input id="codigo" maxlength="4" placeholder="CÓDIGO" value="${esc(codigoEscrito)}"><button data-a="unir">Unirse</button></div>
          <button data-a="taller" class="mp-t morado">${ico("items", 1, 8, 2)}<span><b>Taller</b><small>Mejoras · ◆ ${guardado.gemas}</small></span></button>
          <button data-a="ayuda" class="mp-t verde">${ico("items", 14, 3, 2)}<span><b>Cómo jugar</b><small>Controles</small></span></button>
          <button data-a="ajustes" class="mp-t gris">${ico("items", 5, 2, 2)}<span><b>Sonido</b><small>Volumen</small></span></button>
          <div class="mp-rec"><b>Récord</b>${DIFICULTADES.map(d => `<span style="color:${d.color}">${d.nom} <i>${guardado.mejor[d.id] || "–"}</i></span>`).join("")}</div>
        </div>
        <div class="mp-panel mp-heroe">
          <div class="mp-cab"><span>Tu héroe</span><button data-a="solo" class="mp-mini">Cambiar</button></div>
          <div class="mp-vitrina"><div class="mp-luz"></div>${animado(h.spr, 7, 0, 2)}<i class="mp-sombra"></i></div>
          <h2>${h.nom}</h2>
          <label class="mp-nombre">Nombre <input id="nombre" maxlength="12" value="${nom}"></label>
          <p class="mp-av">${esc(mensajeMenu || red.estado || "")}</p>
        </div>
      </div>
    </div>`);
}
function pintarLobby() {
  const sala = red.sala; if (!sala) return pintarMenu();
  const yoSlot = sala.slots.find(s => s.pid === red.pid) || sala.slots[0];
  const heroe = HEROES.find(h => h.id === yoSlot.heroe) || HEROES[0];
  const dif = DIFICULTADES[sala.dif];
  const listos = sala.slots.every(s => s.listo || s.host);
  const lleno = sala.slots.length;
  const skin = yoSlot.skin | 0, sprH = skin ? heroe.spr + "_k" + skin : heroe.spr, an = ATLAS[sprH] ? animado(sprH, 6, 0, 2) : retrato(heroe, 6, skin);
  const pill = (c, t, v) => `<span class="lb-pill" style="--c:${c}"><i>${t}</i>${v}</span>`;
  mostrar("lobby", `
    <div class="lb">
      <div class="lb-tit"><h1>Prepara tu partida</h1><p>${red.modo === "solo" ? "Un jugador" : "Sala de " + lleno + "/4"} · ${esc(dif.nom)}</p></div>
      <div class="mp-panel lb-col">
        <h2>Tu héroe</h2>
        <div class="lb-heroes">${HEROES.map(h => `<button data-a="heroe" data-v="${h.id}" title="${h.nom}" class="lb-b ${h.id === heroe.id ? "sel" : ""}">${retrato(h, 2)}</button>`).join("")}</div>
        <div class="mp-vitrina"><div class="mp-luz"></div>${an}<i class="mp-sombra"></i></div>
        <h3 class="lb-nom">${heroe.nom}</h3>
        <div class="lb-pills">${pill("#e84060", "❤", heroe.hp)}${pill("#a8b4d0", "▣", heroe.arm)}${pill("#40a0f0", "◆", heroe.en)}${pill("#60d890", "»", heroe.vel)}</div>
        <p class="lb-p"><b>Arma inicial:</b> ${ARMAS[heroe.arma].nom}</p><p class="lb-p"><b>Pasiva:</b> ${heroe.pas}</p>
      </div>
      <div class="mp-panel lb-col">
        <h2>Habilidad <small>25 ⚡</small></h2>
        <div class="lb-habs">${heroe.habs.map((hb, i) => `<button data-a="hab" data-v="${i}" class="lb-b ${(yoSlot.hab | 0) === i ? "sel" : ""}">${ico("skills", hb.ic[1], hb.ic[0], 3, 128)}<span><b>${hb.nom}</b><small>${hb.cd} s · ${hb.desc}</small></span></button>`).join("")}</div>
        <h2>Equipo inicial</h2>
        <div class="lb-inis">${INICIOS.map(q => `<button data-a="ini" data-v="${q.id}" title="${q.desc}" class="lb-b ${(yoSlot.ini | 0) === q.id ? "sel" : ""}">${ico(q.ic[0], q.ic[1], q.ic[2], 3)}<b>${q.nom}</b></button>`).join("")}</div>
        <p class="lb-p">${(INICIOS.find(q => q.id === (yoSlot.ini | 0)) || INICIOS[0]).desc}</p>
        <h2>Ropa</h2>
        <div class="lb-ropas">${COSMETICOS.map(c => { const tiene = (guardado.ropas || [0]).includes(c.id); return `<button data-a="ropa" data-v="${c.id}" title="${c.nom}${tiene ? "" : " · ◆ " + c.costo}" class="lb-b ${(yoSlot.skin | 0) === c.id ? "sel" : ""} ${tiene ? "" : "bloq"}">${retrato(heroe, 3, c.id)}${tiene ? "" : `<em>◆${c.costo}</em>`}</button>`; }).join("")}</div>
      </div>
      <div class="mp-panel lb-col">
        <h2>Dificultad</h2>
        <div class="lb-difs">${DIFICULTADES.map(d => `<button data-a="dif" data-v="${d.id}" style="--c:${d.color}" class="lb-b ${d.id === sala.dif ? "sel" : ""}" ${esAnfitrion ? "" : "disabled"}>${d.nom}${d.pisos === Infinity ? " ∞" : ""}</button>`).join("")}</div>
        <p class="lb-p" style="color:${dif.color}">${dif.desc}</p>
        <h2>Mutadores <small>más gemas al ganar</small></h2>
        <div class="lb-muts">${MUTADORES.map(m => `<button data-a="mut" data-v="${m.id}" class="lb-b ${(sala.mut || []).includes(m.id) ? "sel" : ""}" ${esAnfitrion ? "" : "disabled"}><b>${m.nom}</b><small>${m.desc}</small></button>`).join("")}</div>
        ${esAnfitrion ? `<label class="mp-nombre">Semilla <input id="semilla" maxlength="9" value="${esc(sala.semilla || "")}" placeholder="vacío = al azar"></label>` : (sala.semilla ? `<p class="lb-p">Semilla: ${esc(sala.semilla)}</p>` : "")}
        <h2>Equipo ${red.modo === "solo" ? "" : `<small>${lleno}/4</small>`}</h2>
        <ul class="lb-equipo">${sala.slots.map(s => { const h = HEROES.find(x => x.id === s.heroe); return `<li>${retrato(h, 2, s.skin | 0)}<span style="color:${AURAS[sala.slots.indexOf(s) % 4]}">${esc(s.nombre)}${s.host ? " ★" : ""}</span><em>${s.host ? "anfitrión" : s.listo ? "¡listo!" : "elige héroe"}</em></li>`; }).join("")}</ul>
        ${sala.code ? `<div class="lb-cod">Código: <b>${sala.code}</b><button data-a="copiar" class="lb-b">Copiar enlace</button></div>` : ""}
        <p class="mp-av">${esc(red.estado || mensajeMenu || "")}</p>
      </div>
      <div class="lb-pie">
        ${esAnfitrion ? `<button data-a="empezar" class="lb-go" ${listos ? "" : "disabled"}>${listos ? "¡Empezar!" : "Esperando a los demás…"}</button>` : `<button data-a="listo" class="lb-go">${yoSlot.listo ? "Quitar listo" : "¡Estoy listo!"}</button>`}
        <button data-a="salir" class="lb-b lb-salir">Salir</button>
      </div>
    </div>`);
}
function pintarTaller() {
  mostrar("taller", `
    <div class="caja">
      <h2>Taller de mejoras · ◆ ${guardado.gemas} gemas</h2>
      <p class="desc">Las gemas se consiguen jugando (jefes, élites y pisos). Las mejoras son permanentes y valen para todas tus partidas.</p>
      <div class="mejoras">${MEJORAS.map(m => { const lv = guardado.mej[m.id] || 0, costo = m.costo[lv]; return `<div class="mej"><b>${m.icono} ${m.nom}</b><span>${m.desc}</span><div class="pips">${Array.from({ length: m.max }, (_, i) => `<i class="${i < lv ? "on" : ""}"></i>`).join("")}</div>${lv >= m.max ? "<em>Máximo</em>" : `<button data-a="comprar" data-v="${m.id}" ${guardado.gemas >= costo ? "" : "disabled"}>Subir · ◆ ${costo}</button>`}</div>`; }).join("")}</div>
      <p class="pie">Partidas: ${guardado.partidas} · Victorias: ${guardado.victorias}</p>
      <div class="fila"><button data-a="menu" class="grande">Volver</button></div>
    </div>`);
}
function pintarAyuda() {
  mostrar("ayuda", `
    <div class="caja ancha ayuda">
      <h2>Cómo jugar</h2>
      <div class="col"><h3>Objetivo</h3>
        <p>Baja por la mazmorra limpiando salas. Al entrar en una sala se cierran las puertas: derrota a todos los enemigos para salir. Cada 3 pisos hay un <b>jefe</b>. Al llegar al portal del último piso, ganas.</p>
        <p>Hay 6 dificultades: de <b>Fácil</b> (6 pisos) a <b>Imposible</b> (sin final). Con más jugadores todo se vuelve más duro.</p>
        <h3>Recursos</h3><p><b style="color:#e84060">Vida</b>, <b style="color:#9cb0d8">armadura</b> (se recupera sola si no te hieren) y <b style="color:#50a8ff">energía</b> (la gastan las armas a distancia; los enemigos la sueltan).</p>
        <p>Salas especiales: cofres con armas, tienda (oro), altares de reliquias (mejoras para toda la partida) y fuentes de curación. Si un compañero cae, acércate a él para levantarlo.</p></div>
      <div class="col"><h3>Controles (teclado y ratón)</h3>
        <p><b>WASD / flechas</b> moverte · <b>Ratón</b> apuntar · <b>Clic izquierdo</b> atacar<br><b>Espacio</b> habilidad · <b>Q</b> cambiar de arma · <b>E</b> recoger / abrir / comprar / portal · <b>Esc</b> pausa</p>
        <h3>Controles (celular)</h3><p>Joystick a la izquierda · el botón grande con tu arma ataca (apunta solo al enemigo más cercano; arrástralo para apuntar tú) · el botón con el icono de tu habilidad la usa · el de arriba cambia de arma · ✋ interactuar. Al tocar la pantalla se pone en pantalla completa y horizontal.</p>
        <h3>Consejos</h3><p>Las balas enemigas tienen borde oscuro: esquívalas. Los enemigos parpadean en blanco justo antes de atacar. Las armas legendarias (naranja) y los sufijos (veloz, ardiente…) cambian mucho una partida: prueba todas.</p></div>
      <div class="fila"><button data-a="menu" class="grande">Volver</button></div>
    </div>`);
}
function pintarAjustes(origen) {
  const c = Audio_.cfg;
  mostrar("ajustes", `
    <div class="caja">
      <h2>Sonido</h2>
      <label class="campo"><input type="checkbox" id="chM" ${c.musica ? "checked" : ""}> Música</label>
      <label class="campo">Volumen de música <input type="range" id="vM" min="0" max="100" value="${Math.round(c.vm * 100)}"></label>
      <label class="campo"><input type="checkbox" id="chS" ${c.sfx ? "checked" : ""}> Efectos</label>
      <label class="campo">Volumen de efectos <input type="range" id="vS" min="0" max="100" value="${Math.round(c.vs * 100)}"></label>
      <div class="fila"><button data-a="${origen === "juego" ? "reanudar" : "menu"}" class="grande">Listo</button>${origen === "juego" ? `<button data-a="salirPartida">Abandonar partida</button>` : ""}</div>
    </div>`);
}
function pintarPausa() {
  mostrar("pausa", `<div class="caja"><h2>Pausa</h2><div class="botones"><button data-a="reanudar" class="grande">Seguir jugando</button><button data-a="ajustesJuego">Sonido</button><button data-a="salirPartida">Abandonar partida</button></div><p class="desc">${red.modo === "solo" ? "El juego está detenido." : "En línea el juego no se detiene."}</p></div>`);
}
// ranking de la comunidad: una sola fila por partida (la base limita a una cada 3 s).
// Solo en solitario cuenta el récord (tiempo de victoria en Fácil..Calvario; jefes vencidos en Avalancha; pisos en Imposible); en equipo se guarda victoria/derrota.
const SLUG_DIF = ["facil", "normal", "dificil", "pesadilla", "calvario", "imposible", "avalancha"];
function guardarEnCuenta(vic, ult, dif, mio) {
  const modo = SLUG_DIF[dif.id] || "normal", solo = ult.j.length === 1, kills = mio ? mio.k : 0, extra = { piso: ult.piso, kills, jugadores: ult.j.length, heroe: mio ? mio.h : 0, tiempo: Math.round(ult.t) };
  if (!solo) return Cuenta.guardar(ID_JUEGO, { resultado: vic ? "victoria" : "derrota", puntaje: ult.piso, modo, extra });
  if (dif.id === 5 || dif.id === 6) { const n = dif.id === 6 ? ult.piso - 1 : ult.piso;            // Avalancha: jefes vencidos · Imposible: pisos alcanzados
    return n > 0 ? Cuenta.guardar(ID_JUEGO, { resultado: "record", puntaje: n, modo, extra }) : Cuenta.guardar(ID_JUEGO, { resultado: "derrota", puntaje: 0, modo, extra }); }
  return vic ? Cuenta.guardar(ID_JUEGO, { resultado: "record", puntaje: Math.max(45, Math.round(ult.t)), modo, extra }) : Cuenta.guardar(ID_JUEGO, { resultado: "derrota", puntaje: ult.piso, modo, extra });
}
function pintarFin(vic) {
  const ult = ultimoV || V; if (!ult) return;
  const dif = DIFICULTADES[ult.dif];
  const mio = ult.j.find(p => p.pid === red.pid) || ult.j[0];
  const gemasBase = Math.floor((ult.piso * 1.6 + (ult.e.filter(e => e.f & 4).length ? 0 : 0) + (mio ? mio.k / 25 : 0) + (mio ? mio.g * 2 : 0)) * dif.gemas * (vic ? 1.5 : 1) * (1 + .2 * ((red.sala && red.sala.mut) || []).length));
  if (!fin.guardado) {
    fin.guardado = true; guardado.gemas += gemasBase; guardado.partidas++; if (vic) guardado.victorias++;
    guardado.mejor[dif.id] = Math.max(guardado.mejor[dif.id] || 0, ult.piso - (vic ? 0 : 1) + (vic ? 0 : 0)); guardarDatos();
    try { if (window.Cuenta && Cuenta.guardar && !(typeof J !== "undefined" && J && J.demo)) guardarEnCuenta(vic, ult, dif, mio); } catch (_) {}
  }
  mostrar("fin", `
    <div class="caja ancha">
      <h1 class="${vic ? "vic" : "der"}">${vic ? "¡VICTORIA!" : "Has caído"}</h1>
      <p class="sub">${dif.nom} · piso ${ult.piso}${dif.pisos === Infinity ? "" : "/" + dif.pisos} · ${Math.floor(ult.t / 60)}:${String(Math.floor(ult.t % 60)).padStart(2, "0")}</p>
      <table><tr><th>Héroe</th><th>Bajas</th><th>Daño</th><th>Gemas halladas</th></tr>${ult.j.map(p => `<tr><td>${retrato(HEROES[p.h], 2)} ${esc(p.n)}</td><td>${p.k}</td><td>${p.dm}</td><td>${p.g}</td></tr>`).join("")}</table>
      <p class="desc" style="font-size:1.3em;color:#60f090">+ ${gemasBase} gemas para el taller (total ◆ ${guardado.gemas})</p>
      <div class="fila"><button data-a="menu" class="grande">Volver al menú</button></div>
    </div>`);
}
const fin = { guardado: false, t: 0, vic: false, activo: false };

// ------------------------------------------------------------ acciones de los botones
UIel.addEventListener("click", async ev => {
  const b = ev.target.closest("button"); if (!b) return; Audio_.iniciar(); Audio_.sfx("click", 0, 0, .5);
  const a = b.dataset.a, v = b.dataset.v;
  const nm = document.getElementById("nombre"); if (nm) { guardado.nombre = limpio(nm.value) || "Héroe"; guardarDatos(); }
  if (a === "solo") { esAnfitrion = true; jugarSolo(nombreJugador(), guardado.heroe); red.mejoras = { h: guardado.mej }; red.sala.dif = 1; Audio_.musica("theme_1"); pintarLobby(); }
  else if (a === "demo" && ES_LOCAL) { esAnfitrion = true; jugarSolo(nombreJugador(), guardado.heroe); red.mejoras = { h: guardado.mej }; red.sala.dif = 1; const cfg = empezarPartidaHost(); cfg.demo = true; iniciarPartida(cfg); }
  else if (a === "crear") { esAnfitrion = true; mensajeMenu = ""; pintarLobbyEspera("Creando la sala…"); const ok = await crearSala(nombreJugador(), guardado.heroe, guardado.mej, () => { if (pantalla === "lobby" || pantalla === "espera") pintarLobby(); }); if (ok) { try { if (window.Cuenta && Cuenta.sala) Cuenta.sala(ID_JUEGO, red.sala.code); } catch (_) {} pintarLobby(); } else { mensajeMenu = red.estado; pintarMenu(); } }
  else if (a === "unir") { const code = (document.getElementById("codigo").value || "").trim().toUpperCase(); codigoEscrito = code; if (code.length < 4) { mensajeMenu = "Escribe el código de 4 letras"; pintarMenu(); return; } entrarASala(code); }
  else if (a === "taller") pintarTaller(); else if (a === "ayuda") pintarAyuda(); else if (a === "ajustes") pintarAjustes("menu");
  else if (a === "menu") { salirAlMenu(); }
  else if (a === "salir") { salirAlMenu(); }
  else if (a === "heroe") { guardado.heroe = v; guardarDatos(); const s = red.sala.slots.find(q => q.pid === red.pid); s.heroe = v; s.hab = (guardado.hab || {})[v] | 0; if (red.modo === "host") reenviarSala(); else if (red.modo === "cliente") red.conn.send({ k: "sel", heroe: v, hab: s.hab, skin: s.skin | 0, ini: s.ini | 0 }); pintarLobby(); }
  else if (a === "mut" && esAnfitrion) { sala_ = red.sala; sala_.mut = sala_.mut || []; const i = sala_.mut.indexOf(v); if (i >= 0) sala_.mut.splice(i, 1); else sala_.mut.push(v); reenviarSala(); pintarLobby(); }
  else if (a === "ini") { const s = red.sala.slots.find(q => q.pid === red.pid); s.ini = +v; guardado.ini = +v; guardarDatos(); if (red.modo === "host") reenviarSala(); else if (red.modo === "cliente") red.conn.send({ k: "sel", heroe: s.heroe, hab: s.hab | 0, skin: s.skin | 0, ini: s.ini }); pintarLobby(); }
  else if (a === "hab" || a === "ropa") {
    const s = red.sala.slots.find(q => q.pid === red.pid);
    if (a === "hab") { guardado.hab = guardado.hab || {}; guardado.hab[s.heroe] = +v; s.hab = +v; }
    else { const c = COSMETICOS[+v]; guardado.ropas = guardado.ropas || [0]; if (!guardado.ropas.includes(c.id)) { if (guardado.gemas < c.costo) { mensajeMenu = "Te faltan gemas para " + c.nom; pintarLobby(); return; } guardado.gemas -= c.costo; guardado.ropas.push(c.id); Audio_.sfx("mastery", 0, 0, .6); } guardado.skin = c.id; s.skin = c.id; }
    guardarDatos(); if (red.modo === "host") reenviarSala(); else if (red.modo === "cliente") red.conn.send({ k: "sel", heroe: s.heroe, hab: s.hab, skin: s.skin, ini: s.ini | 0 }); pintarLobby();
  }
  else if (a === "dif" && esAnfitrion) { red.sala.dif = +v; reenviarSala(); pintarLobby(); }
  else if (a === "listo") { const s = red.sala.slots.find(q => q.pid === red.pid); s.listo = !s.listo; red.conn.send({ k: "listo", v: s.listo }); pintarLobby(); }
  else if (a === "copiar") { const url = location.origin + location.pathname + "?sala=" + red.sala.code; try { await navigator.clipboard.writeText(url); mensajeMenu = "¡Enlace copiado!"; } catch (_) { mensajeMenu = url; } pintarLobby(); }
  else if (a === "empezar") { const cfg = empezarPartidaHost(); iniciarPartida(cfg); }
  else if (a === "comprar") { const m = MEJORAS.find(x => x.id === v), lv = guardado.mej[v] || 0; if (lv < m.max && guardado.gemas >= m.costo[lv]) { guardado.gemas -= m.costo[lv]; guardado.mej[v] = lv + 1; guardarDatos(); Audio_.sfx("mastery", 0, 0, .6); pintarTaller(); } }
  else if (a === "reanudar") { pausa = false; mostrar("juego", ""); }
  else if (a === "ajustesJuego") pintarAjustes("juego");
  else if (a === "salirPartida") salirAlMenu();
});
UIel.addEventListener("input", ev => {
  const id = ev.target.id, c = Audio_.cfg;
  if (id === "semilla") { red.sala.semilla = ev.target.value.replace(/\D/g, "").slice(0, 9); reenviarSala(); return; }
  if (id === "chM") c.musica = ev.target.checked; else if (id === "chS") c.sfx = ev.target.checked; else if (id === "vM") c.vm = ev.target.value / 100; else if (id === "vS") c.vs = ev.target.value / 100;
  Audio_.aplicarVol(); Audio_.guardar();
});
function pintarLobbyEspera(txt) { mostrar("espera", `<div class="caja"><h2>${txt}</h2><div class="fila"><button data-a="menu">Cancelar</button></div></div>`); }
async function entrarASala(code) {
  esAnfitrion = false; pintarLobbyEspera("Conectando a la sala " + code + "…");
  await unirseSala(code, nombreJugador(), guardado.heroe, guardado.mej, () => { if (red.estado && red.estado !== "Conectando...") { mensajeMenu = red.estado; if (!red.sala) { cerrarRed(); pintarMenu(); return; } } if (red.sala && (pantalla === "lobby" || pantalla === "espera")) pintarLobby(); }, cfg => iniciarPartida(cfg));
}
function salirAlMenu() {
  try { if (window.Cuenta && Cuenta.sala) Cuenta.sala(ID_JUEGO, ""); } catch (_) {}
  CINE.c = null; cerrarRed(); J = null; V = null; yo = null; ultimoV = null; fin.activo = false; fin.guardado = false; pausa = false; Audio_.musica("theme_1"); Audio_.ambiente(""); mensajeMenu = ""; pintarMenu();
}
window.alDesconectar = () => { mensajeMenu = "Se perdió la conexión con el anfitrión"; J = null; V = null; pantalla = "x"; Audio_.musica("theme_1"); pintarMenu(); };

// ------------------------------------------------------------ empezar partida
function iniciarPartida(cfg) {
  CINE.c = null; fin.activo = false; fin.guardado = false; pausa = false; pisoVisto = 0; V = null; yo = null; ultimoV = null; numeros.length = 0; fx.length = 0; vistos.clear();
  if (red.modo === "cliente") { red.snaps = []; J = { mapa: null, ev: [], jug: [], en: [], bal: [] }; }
  else { JEFE_ELEGIDO = id => id; nuevaPartida(cfg); if (cfg.demo) { J.demo = true; J.d = Object.assign({}, J.d, { pisos: 1 }); window.__sinNiebla = false; } }
  setMulti(cfg.jugadores.length > 1);
  mostrar("juego", "");
  window.__cfgPartida = cfg;
}
window.alCambiarPiso = (piso, bioId) => { const b = BIOMAS.find(x => x.id === bioId); Audio_.ambiente(bioId); if (b) Audio_.musica(b.musica[(piso * 7 + (piso >> 1)) % b.musica.length]); };
window.alCambiarMusica = modo => {
  const b = bioma, base = (pisoVisto * 7 + (pisoVisto >> 1)), pick = (l, k) => l[((k % l.length) + l.length) % l.length];
  Audio_.musica(modo === "jefe" ? pick(b.mjefes || [b.mjefe], pisoVisto * 3 + (J && J.mapa ? J.mapa.semilla : 0)) : modo === "combate" ? pick(b.mcombate || b.musica, base + (J ? J.t | 0 : 0) * 0 + pisoVisto) : pick(b.musica, base));
};
window.alTerminar = vic => { fin.activo = true; fin.t = 0; fin.vic = vic; Audio_.musica(vic ? "theme_finale" : "theme_1");
  const u = ultimoV || V, mi = u && (u.j.find(p => p.pid === red.pid) || u.j[0]); cineIniciar(vic ? "victoria" : "derrota", { dif: u && DIFICULTADES[u.dif] ? DIFICULTADES[u.dif].nom : "", piso: u ? u.piso : 0, kills: mi ? mi.k : 0 }); };

// ------------------------------------------------------------ controles
function pausar() { if (pantalla === "pausa") { pausa = false; mostrar("juego", ""); } else if (pantalla === "juego") { pausa = true; pintarPausa(); } }
function leerTeclado() {
  const k = ctrl.teclas; let mx = 0, my = 0;
  if (k.KeyA || k.ArrowLeft) mx -= 1; if (k.KeyD || k.ArrowRight) mx += 1; if (k.KeyW || k.ArrowUp) my -= 1; if (k.KeyS || k.ArrowDown) my += 1;
  if (mx || my) { const l = Math.hypot(mx, my); ctrl.mx = mx / l; ctrl.my = my / l; }
  else if (!ctrl.touch.joy) { ctrl.mx = 0; ctrl.my = 0; }
}
addEventListener("keydown", e => {
  if (e.target.tagName === "INPUT") return; Audio_.iniciar();
  if (e.code === "Escape" && pantalla === "pausa") { pausar(); return; }
  if (pantalla !== "juego") return;
  if (ctrl.teclas[e.code]) { e.preventDefault(); return; }
  ctrl.teclas[e.code] = true;
  if (J && J.demo && red.modo !== "cliente") {
    const nuevo = (piso, sem) => { if (sem) J.semilla = (Math.random() * 1e9) | 0; J.en = []; J.bal = []; nuevoPiso(piso); const q = J.jug[0]; if (q) { q.hp = q.hpMax; } };
    if (e.code === "KeyR") { nuevo(J.piso, true); return; }
    if (e.code === "KeyT") { nuevo((Math.floor((J.piso - 1) / 3) + 1) % 5 * 3 + 1, true); return; }
    if (e.code === "KeyB") { nuevo(Math.floor((J.piso - 1) / 3) * 3 + 3, true); return; }
    if (e.code === "KeyN") { window.__sinNiebla = !window.__sinNiebla; return; }
    if (e.code === "KeyG") { J.god = !J.god; return; }
  }
  if (e.code === "Minus" || e.code === "NumpadSubtract") { cambiarZoom(-1); return; }
  if (e.code === "Equal" || e.code === "NumpadAdd" || e.code === "BracketRight") { cambiarZoom(1); return; }
  if (e.code === "BracketLeft") { cambiarZoom(-1); return; }
  if ((e.code === "Digit1" || e.code === "Digit2")) { const q = +e.code[5] - 1; if (yo && yo.s !== q && yo.a[q]) ctrl.swap++; return; }
  if (e.code === "Space") { ctrl.hab++; e.preventDefault(); } else if (e.code === "KeyQ") ctrl.swap++; else if (e.code === "KeyE" || e.code === "KeyF") ctrl.inter++;
  else if (e.code === "Escape") pausar();
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
});
addEventListener("keyup", e => { delete ctrl.teclas[e.code]; });
addEventListener("blur", () => { ctrl.teclas = {}; ctrl.fuego = false; });
cv.addEventListener("wheel", e => { if (pantalla !== "juego") return; e.preventDefault(); cambiarZoom(e.deltaY < 0 ? 1 : -1); }, { passive: false });
cv.addEventListener("contextmenu", e => e.preventDefault());
cv.addEventListener("mousemove", e => { if (e.pointerType === "touch") return; ctrl.mouse = { x: e.clientX * dpr, y: e.clientY * dpr, activo: true }; });
cv.addEventListener("mousedown", e => { Audio_.iniciar(); if (pantalla !== "juego" || pausa) return;
  { const x = e.clientX * dpr, y = e.clientY * dpr;
    if (HUDR.pausa && Math.hypot(HUDR.pausa.x - x, HUDR.pausa.y - y) < HUDR.pausa.r * 1.2) { pausar(); return; }
    for (const b of HUDR.zoom) if (Math.hypot(b.x - x, b.y - y) < b.r * 1.2) { cambiarZoom(b.d); return; }
    for (let q = 0; q < HUDR.slots.length; q++) { const r = HUDR.slots[q]; if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) { if (yo && yo.s !== q && yo.a[q]) ctrl.swap++; return; } } } if (e.button === 0) ctrl.fuego = true; else if (e.button === 2) ctrl.hab++; });
addEventListener("mouseup", e => { if (e.button === 0) ctrl.fuego = false; });
// táctil
const toques = new Map();
function enBoton(b, x, y) { return Math.hypot(b.x - x, b.y - y) < b.r * 1.25; }
cv.addEventListener("pointerdown", e => {
  if (e.pointerType !== "touch") return; Audio_.iniciar(); if (pantalla !== "juego" || pausa) return; e.preventDefault();
  const x = e.clientX * dpr, y = e.clientY * dpr, L = layoutTactil(W, H, hs);
  if (HUDR.pausa && enBoton(HUDR.pausa, x, y)) { pausar(); return; }
  { let zb = false; for (const b of HUDR.zoom) if (enBoton(b, x, y)) { cambiarZoom(b.d); zb = true; } if (zb) return; }
  if (enBoton(L.fuego, x, y)) { toques.set(e.pointerId, "fuego"); ctrl.touch.fuego = true; ctrl.fuego = true; ctrl.touch.fx = x; ctrl.touch.fy = y; }
  else if (enBoton(L.hab, x, y)) { ctrl.hab++; toques.set(e.pointerId, "x"); }
  else if (enBoton(L.swap, x, y)) { ctrl.swap++; toques.set(e.pointerId, "x"); }
  else if (enBoton(L.inter, x, y)) { ctrl.inter++; toques.set(e.pointerId, "x"); }
  else if (x < W * .55 && !ctrl.touch.joy) { ctrl.touch.joy = { id: e.pointerId, x0: x, y0: y, dx: 0, dy: 0 }; toques.set(e.pointerId, "joy"); }
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", e => {
  if (e.pointerType !== "touch") return; const t = toques.get(e.pointerId), x = e.clientX * dpr, y = e.clientY * dpr, L = layoutTactil(W, H, hs);
  if (t === "joy" && ctrl.touch.joy) { const j = ctrl.touch.joy; let dx = x - j.x0, dy = y - j.y0; const l = Math.hypot(dx, dy), r = L.joy.r; if (l > r) { dx = dx / l * r; dy = dy / l * r; } j.dx = dx; j.dy = dy; const k = Math.min(1, l / r); ctrl.mx = l < r * .15 ? 0 : dx / r; ctrl.my = l < r * .15 ? 0 : dy / r; }
  else if (t === "fuego") { const dx = x - L.fuego.x, dy = y - L.fuego.y; if (Math.hypot(dx, dy) > L.fuego.r * 1.1) ctrl.touch.aimManual = Math.atan2(dy, dx); }
});
function soltarToque(e) {
  const t = toques.get(e.pointerId); toques.delete(e.pointerId);
  if (t === "joy") { ctrl.touch.joy = null; ctrl.mx = 0; ctrl.my = 0; } else if (t === "fuego") { ctrl.touch.fuego = false; ctrl.fuego = false; ctrl.touch.aimManual = undefined; }
}
cv.addEventListener("pointerup", soltarToque); cv.addEventListener("pointercancel", soltarToque);

// ------------------------------------------------------------ preparar el piso para dibujar
function prepararPisoVista(Vv) {
  bioma = Object.assign({}, BIOMAS.find(b => b.id === Vv.bio)); if (Vv.piso % 3 === 0 && bioma.alt) bioma.tiles = bioma.alt;   // el piso del jefe usa la variante del bioma
  if (red.modo === "cliente" || !J.mapa) {
    const m = generarPiso((Vv.sem * 7919 + Vv.piso * 104729) >>> 0, Vv.piso, Vv.jefe); J.mapa = m;
  }
  MAPA = J.mapa; mapaCv = prepararMapa(MAPA, IMG.t[bioma.tiles], bioma); pisoVisto = Vv.piso; semVista = Vv.sem; visitadas = new Set([0]); FOG.m = null;
  numeros.length = 0; vistos.clear();
}
function aplicarPuertas(Vv) {
  if (red.modo !== "cliente") return;
  Vv.rooms.forEach((st, i) => { const s = MAPA.salas[i]; for (const [x, y] of s.doors) MAPA.tiles[y * MAPA.W + x] = st === 1 ? 2 : 1; });
}

// ------------------------------------------------------------ predicción del jugador local (cliente)
const pred = { x: 0, y: 0, vx: 0, vy: 0, ok: false };
function predecir(dt) {
  if (!yo || (yo.f & 1)) { pred.ok = false; return; }
  if (!pred.ok) { pred.x = yo.x; pred.y = yo.y; pred.vx = pred.vy = 0; pred.ok = true; }
  const vel = yo.v, mx = ctrl.mx, my = ctrl.my, l = Math.hypot(mx, my), k = l > 1 ? 1 / l : 1;
  const ac_ = Math.min(1, dt * (l > .05 ? 16 : 22)); pred.vx += (mx * k * vel - pred.vx) * ac_; pred.vy += (my * k * vel - pred.vy) * ac_;
  mover(pred, pred.vx * dt, pred.vy * dt, 4);
  const dx = yo.x - pred.x, dy = yo.y - pred.y, d = Math.hypot(dx, dy);
  if (d > 40) { pred.x = yo.x; pred.y = yo.y; } else if (d > 8) { pred.x += dx * .12; pred.y += dy * .12; }
  yo = Object.assign({}, yo, { x: pred.x, y: pred.y });
}

// ------------------------------------------------------------ bucle
let sala_ = null, LUZ = null, ultimo = performance.now(), acc = 0, ultEntrada = 0, tiempoJuego = 0;
function cuadro(ahora) {
  requestAnimationFrame(cuadro);
  const dt = Math.min(.1, (ahora - ultimo) / 1000); ultimo = ahora;
  if (pantalla === "carga") return;
  if (pantalla === "juego" || pantalla === "pausa" || pantalla === "ajustes" && J || pantalla === "fin") jugar(dt, ahora);
  else dibujarFondoMenu(ahora);
}
function dibujarFondoMenu(ahora) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#0a0810"; g.fillRect(0, 0, W, H); }
function jugar(dt, ahora) {
  tiempoJuego += dt; window.__dt60 = dt * 60;
  let ev0 = null;
  leerTeclado();
  // apuntar y entrada del jugador local
  const inpt = { mx: ctrl.mx, my: ctrl.my };
  if (red.modo === "host" || red.modo === "solo") {
    if (!pausa || red.modo !== "solo") { acc += dt; let n = 0; while (acc >= 1 / 60 && n++ < 5) { acc -= 1 / 60; actualizarEntradaLocal(); actualizar(1 / 60); const evs = J.ev; J.ev = []; procesarEventos(evs); if (red.modo === "host") red.evPend.push(...evs); } if (n >= 5) acc = 0; }
    V = instantanea(); enviarFoto(ahora);
  } else {
    for (const s of red.snaps) if (!s.pr) { s.pr = true; procesarEventos(s.ev || []); }
    V = vistaCliente(ahora); if (!V) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, W, H); textoPx(g, "Conectando con la partida…", W / 2, H / 2, 8 * hs, "#fff", "center"); return; }
  }
  if (V.piso !== pisoVisto || V.sem !== semVista) prepararPisoVista(V);
  aplicarPuertas(V);
  yo = V.j.find(p => p.pid === red.pid) || V.j[0];
  if (red.modo === "cliente") { predecir(dt); if (yo) V.j = V.j.map(p => p.i === yo.i ? yo : p); if (ahora - ultEntrada > 33) { ultEntrada = ahora; enviarEntrada(armarEntrada()); } }
  ultimoV = V;
  // cámara
  const foco = (yo && !(yo.f & 1)) ? yo : (V.j.find(p => !(p.f & 1)) || yo);
  const la = 14, objX = foco.x - W / Z / 2 + Math.cos(foco.d || 0) * la, objY = foco.y - H / Z / 2 - 6 + Math.sin(foco.d || 0) * la;
  cam.x += (objX - cam.x) * Math.min(1, dt * 9); cam.y += (objY - cam.y) * Math.min(1, dt * 9);
  if (Math.abs(cam.x - objX) > 200) { cam.x = objX; cam.y = objY; }
  let sx = 0, sy = 0; if (UI.shake > .2) { sx = (Math.random() - .5) * UI.shake; sy = (Math.random() - .5) * UI.shake; UI.shake *= Math.pow(.02, dt); } else UI.shake = 0;
  const camR = { x: cam.x + sx, y: cam.y + sy };
  Audio_.setCam(camR.x + W / Z / 2, camR.y + H / Z / 2);
  // visitadas
  for (const p of V.j) { const s = salaEn(MAPA, Math.floor(p.x / T), Math.floor(p.y / T)); if (s) { visitadas.add(s.id); for (const o of MAPA.salas) if (o.id !== s.id && o.cel && (Math.abs(o.cel[0] - s.cel[0]) + Math.abs(o.cel[1] - s.cel[1])) === 1 && V.rooms[s.id] === 2) visitadas.add(o.id); } }
  // apuntado con el ratón
  // ---- dibujo
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false;
  g.save(); g.scale(Z, Z);
  if (yo) Audio_.vida(yo.f & 1 ? 1 : yo.hp / yo.hm);
  dibujarMundo(g, V, camR, W, H, Z, yo, mapaCv, bioma, null, V.t);
  // números flotantes
  for (let i = numeros.length - 1; i >= 0; i--) { const n = numeros[i]; n.t += dt; if (n.t > (n.tipo === 9 ? 1.2 : .8)) { numeros.splice(i, 1); continue; }
    const k = n.t / (n.tipo === 9 ? 1.2 : .8), x = n.x - camR.x, y = n.y - camR.y - k * 14; g.globalAlpha = k > .7 ? (1 - k) / .3 : 1;
    const col = n.tipo === 1 ? "#ffe040" : n.tipo === 2 ? "#ff5050" : n.tipo === 3 ? "#70ff90" : n.tipo === 4 ? "#70c8ff" : n.tipo === 9 ? "#ffffff" : "#fff"; const t = String(n.v); g.font = (n.tipo === 1 ? 9 : 7) + "px PixelFont"; g.textAlign = "center";
    g.fillStyle = "#000"; g.fillText(t, Math.round(x) + 1, Math.round(y) + 1); g.fillStyle = col; g.fillText(t, Math.round(x), Math.round(y)); g.globalAlpha = 1; }
  g.restore();
  // iluminación
  g.setTransform(1, 0, 0, 1, 0, 0);
  const fx0 = (foco.x - camR.x) * Z, fy0 = (foco.y - camR.y) * Z, rad = Math.max(W, H) * .62;
  if (!LUZ || LUZ.r !== Math.round(rad)) { const r = Math.round(rad), c = document.createElement("canvas"); c.width = c.height = r * 2; const x = c.getContext("2d"), gr = x.createRadialGradient(r, r, r * .25, r, r, r); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(4,2,8,.62)"); x.fillStyle = gr; x.fillRect(0, 0, r * 2, r * 2); LUZ = { r, c }; }
  { const r = LUZ.r, bx = Math.round(fx0 - r), by = Math.round(fy0 - r); g.fillStyle = "rgba(4,2,8,.62)"; g.fillRect(0, 0, W, Math.max(0, by)); g.fillRect(0, by + 2 * r, W, Math.max(0, H - by - 2 * r)); g.fillRect(0, by, Math.max(0, bx), 2 * r); g.fillRect(bx + 2 * r, by, Math.max(0, W - bx - 2 * r), 2 * r); g.drawImage(LUZ.c, bx, by); }
  brumaAmbiental(g, W, H, Z, camR, tiempoJuego, bioma); destellosAmbientales(g, Z, camR, dt, tiempoJuego, bioma);
  gradeAmbiental(g, W, H, Z, fx0, fy0, tiempoJuego, bioma);
  if (UI.flash > 0) { g.fillStyle = `rgba(255,255,255,${UI.flash * .6})`; g.fillRect(0, 0, W, H); UI.flash = Math.max(0, UI.flash - dt * 1.6); }
  if (yo && yo.hp / yo.hm < .3 && !(yo.f & 1)) { const a = .18 + .1 * Math.sin(tiempoJuego * 6); g.fillStyle = `rgba(200,0,20,${a})`; g.fillRect(0, 0, W, H); }
  if (V.tr) { g.fillStyle = "#000"; g.fillRect(0, 0, W, H); }
  // interfaz
  UI.cr = camR; UI.Zc = Z; UI.cx = camR.x + W / Z / 2; UI.cy = camR.y + H / Z / 2;
  dibujarHUD(g, V, yo, W, H, hs, ctrl, { mobil, mapa: MAPA, vis: visitadas, pantalla: (x, y) => [(x - camR.x) * Z, (y - camR.y) * Z] });
  dibujarCine(g, W, H, hs, dt);
  // fin de partida
  if (fin.activo && pantalla === "juego") { fin.t += dt; if (fin.t > (fin.vic ? 6.4 : 5.2)) pintarFin(fin.vic); }
}
function actualizarEntradaLocal() {
  const p = J.jug.find(q => q.pid === red.pid) || J.jug[0]; if (!p) return;
  Object.assign(p.input, armarEntrada());
}
function armarEntrada() {
  let aim = null;
  const yoL = yo || (V && V.j[0]);
  if (ctrl.touch.fuego || ctrl.touch.joy) { aim = ctrl.touch.aimManual !== undefined ? ctrl.touch.aimManual : null; }
  else if (ctrl.mouse.activo && yoL) { const wx = ctrl.mouse.x / Z + cam.x, wy = ctrl.mouse.y / Z + cam.y; aim = Math.atan2(wy - (yoL.y - 2), wx - yoL.x); }
  if (yoL && yoL.f & 1) return { mx: 0, my: 0, aim: null, fuego: false, hab: ctrl.hab, swap: ctrl.swap, inter: ctrl.inter };
  return { mx: ctrl.mx, my: ctrl.my, aim, fuego: ctrl.fuego, hab: ctrl.hab, swap: ctrl.swap, inter: ctrl.inter };
}

// ------------------------------------------------------------ arranque
async function arrancar() {
  await Promise.all([cargarImagenes(), document.fonts.load("16px PixelFont").catch(() => {})]);
  pantalla = "menu"; pintarMenu();
  if (ES_LOCAL && new URLSearchParams(location.search).has("demo")) { const d = document.createElement("button"); d.dataset.a = "demo"; UIel.appendChild(d); d.click(); d.remove(); return requestAnimationFrame(cuadro); } // ?demo = entrar directo al nivel de pruebas
  const u = new URLSearchParams(location.search).get("sala"); if (u) { codigoEscrito = u.toUpperCase().slice(0, 4); setTimeout(() => entrarASala(codigoEscrito), 100); }
  requestAnimationFrame(cuadro);
  document.addEventListener("pointerdown", () => { Audio_.iniciar(); if (pantalla === "menu") Audio_.musica("theme_1"); }, { once: true });
}
arrancar();

// celular: al primer toque pasa a pantalla completa y bloquea en horizontal (si el navegador lo permite)
if (mobil) {
  const completa = () => {
    const el = document.documentElement;
    try { if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: "hide" }).then(() => { try { screen.orientation.lock("landscape").catch(() => {}); } catch (_) {} }).catch(() => {}); else if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => {}); } catch (_) {}
  };
  addEventListener("pointerup", completa, { passive: true });
  document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement) { /* al salir, el siguiente toque vuelve a pedirla */ } });
}
