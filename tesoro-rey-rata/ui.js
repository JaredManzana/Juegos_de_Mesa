/* Pantallas, controles, avisos y el bucle del juego. */
"use strict";
(() => {
  const $ = (s) => document.querySelector(s);
  const capa = $("#capa"), hoja = $("#hoja");
  const leer = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const escribir = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  let j = null, pausa = true, ultimo = 0, apuntando = false, escena = null, luzModo = leer("rr_luz") || "auto";
  const cola = []; // premios y cambios de piso que esperan su turno

  const noche = () => (luzModo === "auto" ? new Date().getHours() < 6 || new Date().getHours() >= 18 : luzModo === "noche");

  /* ---------- dibujitos sueltos para los menús ---------- */
  function sprite(n, sx, sy, sw, sh, esc) {
    const c = document.createElement("canvas");
    c.width = sw * esc; c.height = sh * esc; c.className = "spr";
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = false;
    g.drawImage(Dibujo.IMG[n], sx, sy, sw, sh, 0, 0, sw * esc, sh * esc);
    return c;
  }
  const gorro = () => (new Date().getMonth() === 11 ? 3 : 0);
  const caraRey = (esc) => sprite("rey", 0, gorro() * 17, 16, 17, esc);
  const carayHeroe = (q, esc) => sprite("heroe_" + q, 0, 15, 12, 15, esc);
  const icono = (col, fila, esc) => sprite("cosas", col * 16, fila * 16, 16, 16, esc);

  /* ---------- paneles ---------- */
  function abrir(clase, html) {
    pausa = true;
    hoja.className = clase;
    hoja.innerHTML = html;
    capa.hidden = false;
    hoja.scrollTop = 0;
    return hoja;
  }
  function cerrar() { capa.hidden = true; pausa = false; siguiente(); }
  function boton(sel, f) {
    const b = typeof sel === "string" ? hoja.querySelector(sel) : sel;
    if (b) b.addEventListener("click", () => { Sonido.despertar(); Sonido.son("click"); f(); });
  }

  function portada() {
    const g = leer("rr_partida");
    abrir("portada", `
      <div class="retrato" id="pRey"></div>
      <h1>El Tesoro del Rey Rata</h1>
      <p class="globo">«¡Se me regaron las monedas por todo el calabozo! Tráemelas, que yo no puedo dejar el trono… me da flojera.»</p>
      <div class="fila">
        ${g && !g.fin ? `<button class="grande" id="seguir">Seguir en el piso ${g.camara + 1}</button>` : ""}
        <button class="grande ${g && !g.fin ? "suave" : ""}" id="nueva">Partida nueva</button>
        <button class="suave" id="como">Cómo se juega</button>
      </div>
      <p class="pie">Un jugador · sin apuro y sin perder · 30 a 50 minutos · se guarda solo<br><a href="../">← Juegos Amigos</a></p>`);
    $("#pRey").append(caraRey(7));
    boton("#seguir", () => empezar(g));
    boton("#nueva", () => elegirHeroe(!!g && !g.fin));
    boton("#como", () => libro(portada));
  }

  function elegirHeroe(pisa) {
    abrir("heroes", `<h2>¿Quién recoge las monedas?</h2>
      <div class="cartas">${Object.entries(HEROES).map(([id, h]) => `
        <button class="carta" data-h="${id}"><span class="dib" data-d="${id}"></span><b>${h.nombre}</b><em>${h.hab}</em><small>${h.desc}</small></button>`).join("")}</div>
      ${pisa ? "<p class='pie'>Ojo: empezar de nuevo borra la partida guardada.</p>" : ""}
      <button class="suave" id="volver">Volver</button>`);
    hoja.querySelectorAll("[data-d]").forEach((e) => e.append(carayHeroe(e.dataset.d, 5)));
    hoja.querySelectorAll("[data-h]").forEach((b) => boton(b, () => empezar({ heroe: b.dataset.h })));
    boton("#volver", portada);
  }

  function empezar(estado) {
    j = new Juego(estado);
    j.ev.length = 0;
    cola.length = 0;
    Dibujo.olvidar();
    escribir("rr_partida", j.guardar());
    $("#hud").hidden = false;
    ponerHabilidad();
    presentarPiso();
  }

  function presentarPiso() {
    const c = j.cam, n = j.e.camara;
    Sonido.piso(n === CAMARAS.length - 1 ? "theme_finale" : c.id + "_" + (n % 2 && c.id === "sewers" ? 2 : 1));
    abrir("piso", `
      <p class="numero">Piso ${n + 1} de ${CAMARAS.length}</p>
      <h2>${c.nombre}</h2>
      <div class="dialogo"><span id="cara"></span><p>«${c.intro}»</p></div>
      <p class="nuevo">${c.nuevo}</p>
      <p class="meta">Meta: <b>${c.meta}</b> monedas para el Rey${j.e.depositado ? ` · ya van ${j.e.depositado}` : ""}</p>
      <button class="grande" id="ya">¡A recoger!</button>`);
    hoja.style.setProperty("--fondo", `url("img/f_${c.id}.jpg")`);
    $("#cara").append(caraRey(5));
    boton("#ya", cerrar);
    Sonido.son("trumpet_note", { vol: 0.35 });
  }

  function premio(ops) {
    abrir("premio", `<h2>El Rey te premia</h2><p>Llevas <b>${j.e.total}</b> monedas entregadas. Escoge una carta:</p>
      <div class="cartas">${ops.map((id) => {
        const c = CARTAS[id], n = j.nivel(id);
        return `<button class="carta" data-c="${id}"><span class="dib" data-d="${id}"></span><b>${c.nombre}</b><small>${c.texto}</small><em>${n ? "Nivel " + (n + 1) : "Nueva"} · máx. ${c.max}</em></button>`;
      }).join("")}</div>`);
    hoja.querySelectorAll("[data-d]").forEach((e) => e.append(icono(...CARTAS[e.dataset.d].icono, 4)));
    hoja.querySelectorAll("[data-c]").forEach((b) => boton(b, () => {
      j.elegirCarta(b.dataset.c);
      escribir("rr_partida", j.guardar());
      Sonido.son("item", { vol: 0.7 });
      cerrar();
    }));
    Sonido.son("levelup", { vol: 0.6 });
  }

  function final() {
    const e = j.e, min = Math.round(e.tiempo / 60);
    escribir("rr_partida", null);
    if (window.Cuenta) Cuenta.guardar("tesoro-rey-rata", { resultado: "record", puntaje: e.total, extra: { minutos: min, heroe: e.heroe } });
    Sonido.piso("theme_finale");
    abrir("final", `<div class="retrato" id="pRey"></div><h1>¡El trono está lleno!</h1>
      <p class="globo">«Te nombro Barón de las Moneditas. No trae sueldo, pero suena bonito.»</p>
      <div class="cifras">
        <span><b>${e.total}</b>monedas entregadas</span><span><b>${min}</b>minutos</span>
        <span><b>${e.mejorRacha}</b>mejor racha</span><span><b>${e.rotos}</b>cosas rotas</span>
        <span><b>${e.robadas}</b>te robaron</span><span><b>${e.gemas}</b>gemas</span></div>
      <div class="fila"><button class="grande" id="otra">Jugar de nuevo</button></div><p class="pie"><a href="../">← Juegos Amigos</a></p>`);
    $("#pRey").append(caraRey(8));
    boton("#otra", portada);
    for (let i = 0; i < 5; i++) Sonido.son("badge", { en: i * 0.35, tono: 1 + i * 0.12, cada: 0 });
  }

  function libro(volver) {
    abrir("libro", `<h2>Cómo se juega</h2>
      <div class="paginas">
      <section><h3>Lo principal</h3><p>Recoge monedas y llévalas al <b>Rey Rata</b>. Al acercarte, tu bolsa vuela sola a su montón. Cuando llenas la meta del piso, bajas al siguiente. Son ${CAMARAS.length} pisos. No se puede perder.</p></section>
      <section><h3>Controles</h3><p><b>Celular:</b> toca el suelo para ir, y toca un barril, cofre o bicho para darle.<br><b>PC:</b> clic, o flechas y WASD. <b>Espacio</b>: habilidad. <b>R</b>: ir con el Rey. <b>Esc</b>: pausa.</p></section>
      <section><h3>Para juntar más</h3><p>Recoge seguido: cada 8 montones de una racha, una moneda extra. Rompe barriles, abre cofres, pisa la hierba alta. Tres gemas hacen llover oro. Cumple los antojos del Rey.</p></section>
      <section><h3>Cuidado con…</h3><p>Carteristas: te roban y huyen; atrápalos y devuelven con propina. Cangrejos, esqueletos y gólems: un pellizco y sueltas monedas. Murciélagos: recogen lo del suelo; dales un coscorrón. Cofres que tiemblan: muerden.</p></section>
      <section><h3>Si algo falla</h3><p><b>No suena:</b> toca la pantalla una vez; en iPhone quita el modo silencio.<br><b>Va lento:</b> cierra otras pestañas.<br><b>Se ve raro tras una actualización:</b> recarga (PC: Ctrl+Shift+R).<br><b>No encuentro monedas:</b> sigue la flecha amarilla o mira el mapa chico.<br><b>Me quedé trabado:</b> Pausa → «Volver a empezar este piso».<br><b>No se guardó:</b> en incógnito no se guarda.</p></section>
      <section><h3>Créditos</h3><p>Dibujos, sonidos y música de Shattered Pixel Dungeon (Evan Debenham) y Pixel Dungeon (Watabou). Licencia GPLv3.</p></section>
      </div><button class="grande" id="volver">Entendido</button>`);
    boton("#volver", volver);
  }

  function menu() {
    abrir("menu", `<h2>Pausa</h2>
      <p class="resumen">Piso ${j.e.camara + 1} de ${CAMARAS.length} · ${j.e.total} monedas entregadas · ${Math.floor(j.e.tiempo / 60)} min</p>
      <label>Música <select id="pista">${Sonido.PISTAS.map(([v, n]) => `<option value="${v}" ${Sonido.op.pista === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <label>Volumen <input id="vol" type="range" min="0" max="1" step="0.05" value="${Sonido.op.volMus}"></label>
      <label>Sonidos <select id="fx"><option value="1">Encendidos</option><option value="0" ${Sonido.op.efectos ? "" : "selected"}>Apagados</option></select></label>
      <label>Luz <select id="luz">${[["auto", "Según la hora"], ["dia", "Día"], ["noche", "Noche"]].map(([v, n]) => `<option value="${v}" ${luzModo === v ? "selected" : ""}>${n}</option>`).join("")}</select></label>
      <div id="misCartas"></div>
      <div class="fila"><button class="grande" id="seguir">Seguir</button><button class="suave" id="como">Cómo se juega</button>
      <button class="suave" id="full">Pantalla completa</button><button class="suave" id="re">Volver a empezar este piso</button><button class="suave" id="salir">Salir al inicio</button></div>`);
    $("#pista").onchange = (e) => Sonido.poner("pista", e.target.value);
    $("#vol").oninput = (e) => Sonido.poner("volMus", +e.target.value);
    $("#fx").onchange = (e) => Sonido.poner("efectos", e.target.value === "1");
    $("#luz").onchange = (e) => { luzModo = e.target.value; escribir("rr_luz", luzModo); };
    for (const [id, n] of Object.entries(j.e.cartas)) {
      const d = document.createElement("span");
      d.className = "mini-carta"; d.title = CARTAS[id].texto;
      d.append(icono(...CARTAS[id].icono, 2), `${CARTAS[id].nombre} ${n}`);
      $("#misCartas").append(d);
    }
    boton("#seguir", cerrar);
    boton("#como", () => libro(menu));
    boton("#full", () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {})).catch(() => {});
    });
    boton("#re", () => empezar(Object.assign(j.guardar(), { depositado: 0, semilla: (Math.random() * 1e9) | 0 })));
    boton("#salir", () => { escribir("rr_partida", j.guardar()); $("#hud").hidden = true; portada(); });
  }

  /* ---------- avisos: qué pasó, quién, cuánto y por qué ---------- */
  function aviso(titulo, detalle, dib, seg = 3.6, clase = "") {
    const a = $("#aviso");
    a.className = clase;
    a.innerHTML = `<span class="dib"></span><div><b>${titulo}</b><small>${detalle}</small></div>`;
    if (dib) a.firstChild.append(dib);
    a.hidden = false;
    escena = seg;
    a.style.animation = "none"; a.offsetWidth; a.style.animation = "";
  }
  $("#aviso").addEventListener("click", () => { $("#aviso").hidden = true; });
  const bichoDib = (t) => {
    const d = { rat: [16, 15], crab: [16, 16], thief: [12, 13], goldthief: [12, 13], skeleton: [12, 15], bat: [15, 15], monk: [15, 14], golem: [17, 19], mimico: [16, 16] }[t];
    return sprite(t === "mimico" ? "b_mimic" : "b_" + t, t === "mimico" ? 48 : 0, 0, d[0], d[1], 3);
  };
  const NOMBRE = { rat: "Una rata", crab: "Un cangrejo", thief: "Un carterista", goldthief: "El ladrón dorado", skeleton: "Un esqueleto", bat: "Un murciélago", monk: "Un monje", golem: "Un gólem", mimico: "Un cofre mímico" };
  const REY = ["¡Qué rica monedita!", "Diez más. Las conté dos veces.", "Sigue así, sirviente… digo, amigo.", "¡Brilla! ¡Todo brilla!", "Mi trono ya casi no se ve.", "Esa estaba mordida. La acepto.", "¡Más! ¡Con cariño, pero más!", "Eres rápido para ser tan alto."];
  let fraseEn = 0;
  function decir(t, seg = 3) { const d = $("#rey-dice"); d.textContent = t; d.hidden = false; fraseEn = seg; }

  function sucesos() {
    const h = j.h, m = j.m;
    for (const ev of j.ev.splice(0)) {
      const x = ev.x + 0.5, y = ev.y + 0.5;
      switch (ev.t) {
        case "paso": Dibujo.polvo(x, ev.y + 0.95, 2); Sonido.son("step", { vol: 0.16, tono: 0.9 + Math.random() * 0.25, cada: 0.16 }); break;
        case "moneda":
          Dibujo.chispas(x, y, 4, "#ffd23f");
          Dibujo.texto(x, ev.y, "+" + ev.n, ev.extra ? "#9dff8a" : "#ffe27a", ev.extra ? 1.25 : 1);
          if (ev.racha > 2 && ev.racha % 4 === 0) Dibujo.texto(h.x + 0.5, h.y - 0.7, "Racha " + ev.racha, "#ffb0f0");
          Sonido.son("gold", { vol: 0.34, tono: Math.min(1.6, 0.92 + ev.racha * 0.035) });
          break;
        case "gema": Dibujo.chispas(x, y, 14, "#9fe8ff"); Sonido.son("secret", { vol: 0.5 });
          aviso("¡Una gema! " + (ev.n % 3 || 3) + " de 3", "Con tres, llueve oro.", icono(ev.gema, 26, 3), 2.4); break;
        case "joyas": aviso("¡Tres gemas!", "El Rey se emociona: 30 monedas caen aquí mismo.", icono(6, 26, 3)); Sonido.son("mastery", { vol: 0.5 }); break;
        case "llave": Sonido.son("item", { vol: 0.7 }); aviso("Encontraste la llave", "Abre la puerta con candado: adentro hay cofres.", icono(7, 3, 3)); break;
        case "abrir": Sonido.son("unlock", { vol: 0.8 }); Sonido.son("door_open", { en: 0.25 }); Dibujo.polvo(x, y, 14); Dibujo.sacudir(2); break;
        case "cerrada": Sonido.son("chains", { vol: 0.5 }); aviso("Puerta con candado", "La llave está tirada en alguna sala: sigue la flecha celeste.", icono(7, 3, 3), 2.6); break;
        case "llena":
          if (!ev.avisado && h.bolsa >= j.capacidad) { Sonido.son("bell", { vol: 0.3, cada: 3 }); Dibujo.texto(h.x + 0.5, h.y - 0.4, "¡Bolsa llena!", "#ff9d2e", 1.2); }
          break;
        case "depositar":
          Dibujo.vuelo(h.x + 0.5, h.y, m.rey.x + 0.5, m.rey.y + 0.6);
          Sonido.son("gold", { vol: 0.22, tono: 1.1 + (ev.n % 10) * 0.05, cada: 0.05 });
          break;
        case "diez":
          Sonido.son("harp_note", { vol: 0.4, tono: 1 + (ev.n % 50) / 120 });
          Dibujo.chispas(m.rey.x + 0.5, m.rey.y, 16, "#fff3b0");
          Dibujo.texto(m.rey.x + 0.5, m.rey.y - 0.6, ev.n + "", "#fff", 1.5);
          if (ev.n % 30 === 0) { decir(REY[(ev.n / 30 + j.e.camara) % REY.length | 0]); Sonido.son("amb_rat_1", { vol: 0.5 }); }
          break;
        case "entrego": Dibujo.texto(m.rey.x + 0.5, m.rey.y - 1.2, "+" + ev.n + " al Rey", "#9dff8a", 1.2); escribir("rr_partida", j.guardar()); break;
        case "pasto": Dibujo.chispas(x, y, 8, "#7fd36a"); Sonido.son("grass", { vol: 0.3, cada: 0.1 }); break;
        case "romper":
          Dibujo.polvo(x, y, 12, ev.tipo === "cristal" ? "#ffd23f" : "#b98a55"); Dibujo.chispas(x, y, 14, "#ffd23f"); Dibujo.golpeAire(x, y);
          Dibujo.texto(x, ev.y - 0.3, "¡" + ev.n + " monedas!", "#ffe27a", 1.25);
          Dibujo.sacudir(ev.tipo === "barril" ? 2.5 : 4);
          Sonido.son(ev.tipo === "barril" ? "wood_break" : ev.tipo === "cristal" ? "shatter" : "unlock", { vol: 0.6 });
          Sonido.son("gold", { en: 0.12, tono: 0.8 });
          if (ev.tipo === "mimico") aviso("¡Venciste al mímico!", `Escupió ${ev.n} monedas. Recógelas.`, bichoDib("mimico"), 2.6);
          break;
        case "picar": Dibujo.chispas(x, y, 10, "#ffb45a"); Dibujo.golpeAire(x, y); Dibujo.sacudir(2); Sonido.son("rocks", { vol: 0.5 }); break;
        case "mimico": Sonido.son("mimic", { vol: 0.7 }); Dibujo.sacudir(3); break;
        case "choque":
          Sonido.son("hit_strong", { vol: 0.5 }); Dibujo.golpeAire(x, y); Dibujo.sacudir(5);
          if (ev.n) { Dibujo.texto(x, ev.y - 0.3, "-" + ev.n, "#ff6257", 1.3);
            aviso(`${NOMBRE[ev.quien]} te golpeó`, `Se te cayeron ${ev.n} monedas. Están a tus pies: recógelas.`, bichoDib(ev.quien), 3, "malo"); }
          break;
        case "robo":
          Sonido.son("miss", { vol: 0.6 }); Sonido.son("chains", { vol: 0.35, tono: 1.4 }); Dibujo.sacudir(3);
          Dibujo.texto(x, ev.y - 0.4, "-" + ev.n, "#ff6257", 1.3);
          aviso(`${NOMBRE[ev.quien]} te robó ${ev.n}`, "¡Tócalo para atraparlo! Devuelve todo, con 3 de propina.", bichoDib(ev.quien), 3.4, "malo");
          break;
        case "golpe": Sonido.son("hit", { vol: 0.45, tono: 0.9 + Math.random() * 0.3 }); Dibujo.golpeAire(x, y); Dibujo.polvo(x, y, 5); Dibujo.sacudir(2.5);
          if (ev.tipo === "rat") Sonido.son("amb_rat_2", { vol: 0.3 });
          if (ev.tipo === "skeleton") Sonido.son("bones", { vol: 0.35 });
          break;
        case "despierta": Dibujo.texto(x, ev.y - 0.5, "¿Eh?", "#cfe3ff"); Sonido.son("rocks", { vol: 0.35, tono: 0.7 }); break;
        case "recuperar": Sonido.son("item", { vol: 0.6 }); aviso("¡Lo atrapaste!", `Soltó ${ev.n} monedas, con propina incluida.`, icono(2, 1, 3), 2.6, "bueno"); break;
        case "murcielago": Sonido.son("amb_bat_1", { vol: 0.35, cada: 2 }); break;
        case "choquecito": break;
        case "iman": Dibujo.golpeAire(x, y); Dibujo.golpeAire(x, y - 0.3); Sonido.son("teleport", { vol: 0.35, tono: 1.3 }); Dibujo.texto(x, ev.y - 0.5, ev.n ? "+" + ev.n : "Nada cerca", "#d9b3ff", 1.2); break;
        case "turbo": Dibujo.polvo(x, y, 14, "#fff"); Sonido.son("puff", { vol: 0.5, tono: 1.2 }); break;
        case "humo": Dibujo.polvo(x, y, 16, "#9a93ad"); Sonido.son("puff", { vol: 0.45 }); break;
        case "embestida": Dibujo.polvo(x, y, 14); Dibujo.golpeAire(x, y); Dibujo.sacudir(3); Sonido.son("hit_strong", { vol: 0.35, tono: 0.8 }); break;
        case "oleada": aviso("Cayeron más monedas", "Quedaban pocas: el calabozo nunca se queda sin oro.", icono(2, 1, 3), 2.4); break;
        case "lluvia": Sonido.son("amb_chime", { vol: 0.6 }); aviso("¡Lluvia de monedas!", "Una sala se está llenando. Mira el mapa chico.", icono(2, 1, 3), 3, "bueno"); break;
        case "fuga": Sonido.son("trumpet_note", { vol: 0.3, tono: 1.4 }); aviso("¡Pasa el ladrón dorado!", "Va cargado y se escapa en 30 segundos. ¡Sigue la flecha roja!", bichoDib("goldthief"), 4, "malo"); break;
        case "escapo": Dibujo.polvo(x, y, 12, "#ffd23f"); aviso("Se escapó el ladrón dorado", "Ya volverá a pasar.", bichoDib("goldthief"), 2.4); break;
        case "mision": decir("Antojo real: " + ev.texto.toLowerCase() + ".", 4.5); Sonido.son("amb_rat_1", { vol: 0.45 }); break;
        case "cumplida": Sonido.son("badge", { vol: 0.6 }); aviso("¡Antojo cumplido!", `El Rey te lanza ${ev.n} monedas a los pies.`, caraRey(3), 3, "bueno"); break;
        case "premio": cola.push(() => premio(ev.ops)); break;
        case "camara":
          Sonido.son("levelup", { vol: 0.7 });
          if (ev.n < CAMARAS.length - 1) cola.push(() => { Dibujo.olvidar(); escribir("rr_partida", j.guardar()); presentarPiso(); });
          break;
        case "final": cola.push(final); break;
      }
    }
    if (!pausa) siguiente();
  }
  function siguiente() { if (cola.length && capa.hidden) cola.shift()(); }

  /* ---------- lo que se muestra encima ---------- */
  let ayudaAntes = "";
  function hud(dt) {
    const h = j.h, c = j.cam, e = j.e, faltan = c.meta - e.depositado;
    $("#bolsa").textContent = `${h.bolsa}/${j.capacidad}`;
    $("#caja-bolsa").classList.toggle("lleno", h.bolsa >= j.capacidad);
    $("#piso").textContent = `Piso ${e.camara + 1}/${CAMARAS.length} · ${c.nombre}`;
    $("#meta").textContent = `${e.depositado} / ${c.meta}`;
    $("#barra").style.width = (e.depositado / c.meta) * 100 + "%";
    const q = j.mision;
    $("#antojo").hidden = !q;
    if (q) $("#antojo").textContent = `👑 ${q.texto}: ${q.va}/${q.n}`;
    let a;
    if (h.entregando) a = "Entregando… el Rey cuenta cada una.";
    else if (j.bichos.some((b) => b.botin && b.tipo !== "bat")) a = "¡Te robaron! Toca al ladrón (flecha roja).";
    else if (h.bolsa >= j.capacidad) a = "Bolsa llena: llévala al Rey (botón 👑).";
    else if (h.bolsa && h.bolsa >= faltan) a = "¡Ya tienes lo que falta! Ve con el Rey.";
    else if (h.llave) a = "Tienes la llave: abre la puerta con candado.";
    else if (apuntando) a = "Toca a dónde quieres aparecer.";
    else a = h.bolsa ? "Sigue juntando, o entrega lo que llevas." : "Toca el suelo para ir por las monedas.";
    if (a !== ayudaAntes) $("#ayuda").textContent = ayudaAntes = a;
    const hb = $("#hab"), cd = h.cd / (HEROES[e.heroe].cd * Math.pow(0.8, j.nivel("reloj")));
    hb.style.setProperty("--cd", Math.round(cd * 100) + "%");
    hb.classList.toggle("lista", h.cd <= 0);
    hb.classList.toggle("apuntando", apuntando);
    if (escena != null && (escena -= dt) <= 0) { $("#aviso").hidden = true; escena = null; }
    if ((fraseEn -= dt) <= 0) $("#rey-dice").hidden = true;
  }

  function ponerHabilidad() {
    const b = $("#hab"), H = HEROES[j.e.heroe];
    b.querySelector(".dib").replaceChildren(carayHeroe(j.e.heroe, 3));
    b.querySelector("small").textContent = H.hab;
  }

  /* ---------- controles ---------- */
  function habilidad() {
    if (pausa || !j || j.h.cd > 0) return;
    if (j.e.heroe === "rogue" && !apuntando) { apuntando = true; return; }
    if (apuntando) { apuntando = false; return; }
    j.habilidad();
  }
  $("#lienzo").addEventListener("pointerdown", (ev) => {
    Sonido.despertar();
    if (pausa || !j) return;
    if (escena != null) { $("#aviso").hidden = true; escena = null; }
    const [x, y] = Dibujo.casilla(ev.clientX, ev.clientY);
    if (apuntando) { apuntando = false; if (!j.habilidad(x, y)) Dibujo.texto(x + 0.5, y, "Muy lejos o tapado", "#ff9d8a"); return; }
    // si el toque cae junto a un bicho o cosa, se entiende que era eso
    const blanco = j.bichos.find((b) => Math.abs(b.x - x) + Math.abs(b.y - y) === 1 && b.botin);
    if (blanco && j.irA(blanco.x, blanco.y)) return;
    if (!j.irA(x, y)) j.irA(x, y + 1); // tocar la parte alta de un barril o una puerta
  });
  $("#mini").addEventListener("pointerdown", (ev) => {
    if (pausa || !j) return;
    const r = ev.target.getBoundingClientRect();
    j.irA(Math.floor(((ev.clientX - r.left) / r.width) * j.m.W), Math.floor(((ev.clientY - r.top) / r.height) * j.m.H));
  });
  $("#hab").addEventListener("click", () => { Sonido.despertar(); habilidad(); });
  $("#rey").addEventListener("click", () => { Sonido.despertar(); if (!pausa) j.irAlRey(); });
  $("#menu").addEventListener("click", () => { Sonido.despertar(); if (!pausa) menu(); });
  $("#musica").addEventListener("click", () => {
    Sonido.despertar();
    const no = Sonido.op.pista !== "no";
    Sonido.poner("pista", no ? "no" : "auto");
    $("#musica").classList.toggle("off", no);
  });
  $("#musica").classList.toggle("off", Sonido.op.pista === "no");

  const TECLAS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
  const apretadas = new Set();
  addEventListener("keydown", (ev) => {
    const t = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    if (t === "Escape" && j) { if (capa.hidden) menu(); else if (hoja.className === "menu") cerrar(); return; }
    if (pausa || !j) return;
    if (TECLAS[t]) { apretadas.add(t); ev.preventDefault(); }
    else if (t === " ") { ev.preventDefault(); habilidad(); }
    else if (t === "r") j.irAlRey();
  });
  addEventListener("keyup", (ev) => apretadas.delete(ev.key.length === 1 ? ev.key.toLowerCase() : ev.key));
  addEventListener("blur", () => apretadas.clear());

  function teclado() {
    if (!apretadas.size) return;
    let dx = 0, dy = 0;
    for (const t of apretadas) { dx += TECLAS[t][0]; dy += TECLAS[t][1]; }
    if (dx || dy) j.pulsar(Math.sign(dx), Math.sign(dy));
  }

  /* ---------- bucle ---------- */
  function paso(ahora) {
    requestAnimationFrame(paso);
    const dt = Math.min(0.05, (ahora - ultimo) / 1000 || 0.016);
    ultimo = ahora;
    if (!j) return;
    try {
      if (!pausa) { teclado(); j.avanzar(dt); sucesos(); hud(dt); }
      Dibujo.cuadro(j, pausa ? 0 : dt, noche());
    } catch (e) { console.error(e); } // un fallo de dibujo nunca detiene el juego
  }

  addEventListener("pagehide", () => { if (j && !j.e.fin) escribir("rr_partida", j.guardar()); });
  abrir("cargando", "<h2>Abriendo el calabozo…</h2>");
  Dibujo.cargar().then(portada).catch((e) => abrir("cargando", `<h2>No se pudo cargar</h2><p>Falta un dibujo (${e.message}). Revisa tu internet y recarga la página.</p>`));
  requestAnimationFrame(paso);
  window.__rr = { get j() { return j; }, cerrar }; // para las pruebas
})();
