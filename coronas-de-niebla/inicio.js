// Coronas de Niebla: menu principal y bucle del juego
"use strict";

const CFG = { raza: "bastion", mapa: "valle", rivales: [{ raza: "azar", nivel: 0 }], equipos: false };
try { Object.assign(CFG, JSON.parse(localStorage.getItem("coronas_cfg") || "{}")); } catch (e) { /* sin guardado */ }
const lienzoJuego = $("#juego"), gJ = lienzoJuego.getContext("2d"), gM = $("#mini").getContext("2d");
let antes = 0, acumulado = 0, corriendo = false;
U.vel = 1;

function medir() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cx = V.x + V.w / V.z / 2, cy = V.y + V.h / V.z / 2, habia = V.listo;
  V.dpr = dpr; V.w = lienzoJuego.width = Math.round(innerWidth * dpr); V.h = lienzoJuego.height = Math.round(innerHeight * dpr);
  // cuanto mundo se ve de alto: menos en celular, para que todo se vea grande
  const alto = Math.min(innerHeight, innerWidth) < 520 ? 200 : 245;
  const base = Math.min(V.h / alto, V.w / (alto * 1.15)); // con el celular vertical manda el ancho
  V.zMin = base * .6; V.zMax = base * 2.2;
  V.z = V.z && V.listo ? limita(V.z, V.zMin, V.zMax) : base;
  V.listo = true;
  if (G && habia) { V.x = cx - V.w / V.z / 2; V.y = cy - V.h / V.z / 2; }
}
addEventListener("resize", medir);
addEventListener("orientationchange", () => setTimeout(medir, 250));

// el rey enano de los assets saluda en la portada
function pintarRey() {
  const g = $("#rey").getContext("2d"); let i = 0;
  setInterval(() => { if ($("#menu").hidden) return; g.clearRect(0, 0, 16, 16); g.drawImage(IMG.rey, (i++ % 2) * 16, 0, 16, 16, 0, 0, 16, 16); }, 420);
  g.drawImage(IMG.rey, 0, 0, 16, 16, 0, 0, 16, 16);
}
const FONDO_RAZA = { bastion: "overworld", manada: "battle", cripta: "catacombs", bosque: "field" };
function pintarMenu() {
  $("#menu").style.setProperty("--fondo", `url(fondos/${FONDO_RAZA[CFG.raza]}.jpg)`);
  const rz = $("#razas"); rz.innerHTML = "";
  for (const k of ORDEN_RAZAS) {
    const r = RAZAS[k];
    const b = el("button", "raza" + (CFG.raza === k ? " sel" : ""));
    b.style.setProperty("--c", r.color);
    b.innerHTML = `<div class="tropa">${["distancia", "melee", "obrero"].map(rol => `<img src="${icoSpr(r.u[rol][1])}">`).join("")}</div><h3>${r.n}</h3><small>${r.lema}</small>`;
    b.onclick = () => { CFG.raza = k; iniciarAudio(); sonar("click"); pintarMenu(); };
    rz.appendChild(b);
  }
  const r = RAZAS[CFG.raza];
  $("#razaInfo").innerHTML = `<p>${r.d}</p><div class="heroes-menu">${r.heroes.map(h => `<span><img src="${icoSpr(HEROES[h].spr)}">${HEROES[h].n}<small>${HEROES[h].rol}</small></span>`).join("")}</div>`;
  pintarMapas();
  pintarRivales();
}
// dibujito del mapa visto desde arriba
const MINIATURAS = {};
function miniatura(clave) {
  if (MINIATURAS[clave]) return MINIATURAS[clave];
  const m = crearMapa(clave, 7), N = m.N, l = lienzo(N, N), g = l.getContext("2d"), tema = TEMAS[m.tema];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const t = m.t[y * N + x]; g.fillStyle = t === T_ARBOL ? tema.bosque : t === T_AGUA ? tema.agua : t === T_CAMINO ? tema.camino : t === T_ROCA ? "#777" : tema.pasto; g.fillRect(x, y, 1, 1); }
  const punto = (o, color, s) => { g.fillStyle = "#000"; g.fillRect(o.x - s / 2 - 1, o.y - s / 2 - 1, s + 2, s + 2); g.fillStyle = color; g.fillRect(o.x - s / 2, o.y - s / 2, s, s); };
  for (const o of m.minas) punto(o, "#ffd650", N / 34);
  for (const b of m.bases) punto(b, "#fff", N / 15);
  return MINIATURAS[clave] = l.toDataURL();
}
let categoria = 0;
function pintarMapas() {
  const mp = $("#mapas"); mp.innerHTML = "";
  categoria = categoria || MAPAS[CFG.mapa].jug;
  const pest = el("div", "cats");
  for (const [n, nombre] of CATEGORIAS) {
    const b = el("button", "chip cat" + (categoria === n ? " sel" : ""), `<b>${nombre}</b>`);
    b.onclick = () => { categoria = n; iniciarAudio(); sonar("click"); pintarMapas(); };
    pest.appendChild(b);
  }
  mp.appendChild(pest);
  for (const k in MAPAS) {
    const m = MAPAS[k]; if (m.jug !== categoria) continue;
    const b = el("button", "chip mapa" + (CFG.mapa === k ? " sel" : ""), `<img src="${miniatura(k)}" alt=""><span><b>${m.n}</b><small>${m.d}</small></span>`);
    b.onclick = () => { CFG.mapa = k; CFG.rivales.length = Math.min(CFG.rivales.length, m.jug - 1); iniciarAudio(); sonar("click"); pintarMenu(); };
    mp.appendChild(b);
  }
}
// se puede jugar por equipos si somos un numero par de cuatro o mas
const porEquipos = () => CFG.equipos && CFG.rivales.length >= 3 && CFG.rivales.length % 2 === 1;
function pintarRivales() {
  const max = MAPAS[CFG.mapa].jug, rv = $("#rivales"); rv.innerHTML = "";
  while (CFG.rivales.length > max - 1) CFG.rivales.pop();
  if (!CFG.rivales.length) CFG.rivales.push({ raza: "azar", nivel: 0 });
  const equipos = porEquipos(), mitad = (CFG.rivales.length + 1) / 2;
  if (CFG.rivales.length >= 3) {
    const fila = el("div", "fila-botones");
    const todos = el("button", "chip" + (equipos ? "" : " sel"), "<b>Todos contra todos</b>"), dos = el("button", "chip" + (equipos ? " sel" : ""), `<b>Dos equipos</b><small>${CFG.rivales.length % 2 ? mitad + " contra " + mitad : "tiene que ser un número par"}</small>`);
    todos.onclick = () => { CFG.equipos = false; pintarRivales(); };
    dos.onclick = () => { CFG.equipos = true; if (CFG.rivales.length % 2 === 0) CFG.rivales.length + 2 <= max ? CFG.rivales.push({ raza: "azar", nivel: 0 }) : CFG.rivales.pop(); pintarRivales(); };
    fila.append(todos, dos); rv.appendChild(fila);
  }
  CFG.rivales.forEach((c, i) => {
    const f = el("div", "rival");
    f.innerHTML = `<i style="background:${COLORES[i + 1]}"></i>${equipos ? `<em class="${i + 1 < mitad ? "amigo" : ""}">${i + 1 < mitad ? "Aliado" : "Rival"}</em>` : ""}<select data-k="raza"><option value="azar">Raza al azar</option>${ORDEN_RAZAS.map(k => `<option value="${k}">${RAZAS[k].n}</option>`).join("")}</select><select data-k="nivel"><option value="0">Fácil</option><option value="1">Normal</option><option value="2">Difícil</option></select>${CFG.rivales.length > 1 ? "<button class='quitar'>✖</button>" : ""}`;
    f.querySelectorAll("select").forEach(s => { s.value = c[s.dataset.k]; s.onchange = () => c[s.dataset.k] = s.dataset.k === "nivel" ? +s.value : s.value; });
    const q = f.querySelector(".quitar"); if (q) q.onclick = () => { CFG.rivales.splice(i, 1); pintarRivales(); };
    rv.appendChild(f);
  });
  if (CFG.rivales.length < max - 1) {
    const fila = el("div", "fila-botones");
    const uno = el("button", "chip mas-rival", "+ Agregar rival"), lleno = el("button", "chip mas-rival", `Llenar el mapa (${max})`);
    uno.onclick = () => { CFG.rivales.push({ raza: "azar", nivel: 0 }); pintarRivales(); };
    lleno.onclick = () => { while (CFG.rivales.length < max - 1) CFG.rivales.push({ raza: "azar", nivel: 0 }); pintarRivales(); };
    fila.append(uno); if (max > 2) fila.append(lleno); rv.appendChild(fila);
  }
}

function empezar(opc = {}) {
  try { localStorage.setItem("coronas_cfg", JSON.stringify(CFG)); } catch (e) { /* sin guardado */ }
  const azarRaza = () => ORDEN_RAZAS[Math.random() * 4 | 0];
  const jugadores = [{ raza: CFG.raza, nombre: "Tú" }].concat(CFG.rivales.map((c, i) => ({ raza: c.raza === "azar" ? azarRaza() : c.raza, bot: true, nivel: c.nivel })));
  const equipos = porEquipos();
  jugadores.forEach((j, i) => j.equipo = equipos ? (i < jugadores.length / 2 ? 0 : 1) : i);
  crearPartida({ mapa: CFG.mapa, jugadores, semilla: opc.semilla || (Math.random() * 1e9 | 0) });
  entrarEnPartida(0);
}
function entrarEnPartida(yo) {
  U.vistos = {};
  V.yo = yo; V.alertas = []; V.ultimaAlerta = null; V.listo = false; V.sel = [];
  U.modo = null; U.submenu = null; U.firma = ""; U.grupos = {}; U.pausa = false; U.fuera = false; firmaInfo = ""; firmaLado = ""; consejoActual = "";
  $("#menu").hidden = true; $("#fin").hidden = true; $("#hud").hidden = false; $("#ventana").hidden = true; $("#mensajes").innerHTML = ""; $("#sala").hidden = true; $("#bOtra").hidden = red.modo === "cliente";
  medir(); prepararDibujo(); pintarModo();
  const b = G.jug[yo].base; centrar(b.x, b.y);
  seleccionar([]);
  calcularNiebla();
  mensaje("Juegas con " + RAZAS[G.jug[yo].raza].n + ". ¡Suerte!", "bien");
  acumulado = 0; corriendo = true;
}
function salirAlMenu(seguirEnSala) { if (seguirEnSala !== true && red.modo !== "solo") salirSala(); corriendo = false; G = null; $("#hud").hidden = true; $("#fin").hidden = true; $("#ventana").hidden = true; $("#menu").hidden = false; U.pausa = false; pintarMenu(); }
function mostrarFin() {
  const gane = G.fin.ganador === G.jug[V.yo].equipo;
  if (window.Cuenta && !G.fin.guardado) { G.fin.guardado = 1; Cuenta.guardar("coronas-de-niebla", { resultado: gane ? "victoria" : "derrota", puntaje: G.fin.t | 0 }); }
  $("#bOtra").textContent = red.modo === "solo" ? "Otra partida" : "Volver a la sala";
  const min = G.fin.t / 60 | 0, seg = String(G.fin.t % 60 | 0).padStart(2, "0");
  $("#fin").hidden = false;
  $("#finTitulo").textContent = gane ? "¡Victoria!" : "Derrota";
  $("#finTitulo").className = gane ? "gana" : "pierde";
  $("#finDatos").innerHTML = `<p>La partida duró ${min}:${seg}</p><table><tr><th></th><th>Raza</th><th>Bajas</th><th>Perdidas</th><th>Oro</th><th>Madera</th></tr>` +
    G.jug.map(j => `<tr><td><i style="background:${j.color}"></i>${j.nombre}</td><td>${RAZAS[j.raza].n}</td><td>${j.stats.bajas}</td><td>${j.stats.perdidas}</td><td>${j.stats.oro | 0}</td><td>${j.stats.mad | 0}</td></tr>`).join("") + "</table>";
  sonar(gane ? "nivel" : "alarma");
}

// un paso de pantalla: se puede llamar tambien para probar el juego sin esperar
function avanzar(dt) {
  if (!G || !corriendo) return;
  if (red.modo === "cliente") espejoPaso(dt);
  else if (!U.pausa || red.modo === "host") {
    acumulado += dt * U.vel;
    let n = 0;
    while (acumulado >= .05 && n++ < 6) { paso(.05); acumulado -= .05; }
    if (n >= 6) acumulado = 0;
  }
  moverCamara(dt);
  procesarEventos();
  difundir(!!G.fin);
  dibujar(gJ, U.pausa ? 0 : dt);
  gJ.setTransform(V.z, 0, 0, V.z, -V.x * V.z, -V.y * V.z); dibujarAyudas(gJ);
  if (V.sel.some(id => !sigueElegido(ent(id)))) { V.sel = V.sel.filter(id => sigueElegido(ent(id))); U.firma = ""; }
  if ((U.hudT -= dt) <= 0) {
    U.hudT = .15;
    pintarArriba(); pintarInfo(); if (!U.tocando) pintarComandos(); pintarGuia();
    const m = $("#mini"), lado = Math.round(m.clientWidth * V.dpr); if (lado && m.width !== lado) m.width = m.height = lado;
    if (lado) dibujarMini(gM, m.width);
    $("#bSoltar").hidden = !V.sel.length;
  }
  // en linea: al que eliminan se le dice que puede quedarse mirando
  if (red.modo !== "solo" && !G.fin && !U.fuera && !G.jug[V.yo].vivo) { U.fuera = true; abrirVentana("Quedaste fuera", "<p>Puedes quedarte mirando. Para salir usa el menú, arriba a la izquierda.</p>", false); }
  if (G.fin && $("#fin").hidden) { corriendo = false; V.sel = []; calcularNiebla(); dibujar(gJ, 0); mostrarFin(); }
}
function bucle(t) {
  requestAnimationFrame(bucle);
  const dt = Math.min(.1, (t - antes) / 1000 || 0); antes = t;
  try { avanzar(dt); } catch (e) { console.error(e); } // un error de dibujo nunca detiene el juego
}

async function arrancar() {
  await cargarImagenes(Object.keys(RECURSOS.img).map(k => [k, RECURSOS.img[k]]));
  pintarRey();
  const fav = lienzo(16, 16); fav.getContext("2d").drawImage(IMG.iconos, 7 * 16, 0, 16, 16, 0, 0, 16, 16); $("#favicon").href = fav.toDataURL();
  document.addEventListener("pointerdown", () => iniciarAudio(), { once: true });
  $("#volver").hidden = !location.hostname.endsWith("github.io"); // solo dentro de Juegos Amigos
  conectarEntrada();
  medir();
  pintarMenu();
  $("#carga").hidden = true; $("#menu").hidden = false;
  $("#bJugar").onclick = () => { iniciarAudio(); empezar(); };
  $("#bAyuda").onclick = () => abrirVentana("Cómo se juega", AYUDA, false);
  $("#vCerrar").onclick = cerrarVentana;
  $("#bMenu").onclick = () => { iniciarAudio(); menuPausa(); };
  $("#bOtra").onclick = () => red.modo === "host" ? volverASala() : empezar();
  $("#bSalir").onclick = () => salirAlMenu();
  $("#bAmigos").onclick = () => { iniciarAudio(); abrirSala(); };
  $("#sCerrar").onclick = cerrarPantallaSala;
  if (new URLSearchParams(location.search).get("sala")) {
    abrirSala();
    const c = (new URLSearchParams(location.search).get("sala") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
    if (window.Cuenta) Cuenta.listo.then(u => { if (u && c.length === 4 && !red.sala && red.modo === "solo") unirse(c); });
  }
  $("#bEjercito").onclick = () => { iniciarAudio(); seleccionarEjercito(); };
  $("#bLibre").onclick = () => { iniciarAudio(); obreroLibre(); };
  $("#bCuadro").hidden = !esTactil;
  $("#bCuadro").onclick = () => { iniciarAudio(); ponerCuadro(!U.cuadro); if (U.cuadro) mensaje("Arrastra el dedo para encerrar tropas"); };
  $("#bSoltar").onclick = () => { seleccionar([]); pintarModo(); };
  $("#modoNo").onclick = () => { U.modo = null; pintarModo(); U.firma = ""; };
  $("#guiaIr").onclick = () => { iniciarAudio(); if (U.consejoIr) U.consejoIr(); U.firma = ""; };
  $("#guiaNo").onclick = () => { U.guia = false; $("#guia").hidden = true; mensaje("Consejos apagados. Puedes encenderlos en el menú (arriba a la izquierda)"); };
  for (const id of ["#comandos", "#info"]) { $(id).addEventListener("pointerdown", () => U.tocando = true); }
  addEventListener("pointerup", () => setTimeout(() => U.tocando = false, 60));
  addEventListener("pointercancel", () => U.tocando = false);
  document.addEventListener("visibilitychange", () => { if (document.hidden && G && corriendo && !U.pausa && red.modo === "solo") menuPausa(); });
  requestAnimationFrame(bucle);
}
arrancar();
