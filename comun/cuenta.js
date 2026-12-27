/* Cuenta de la Comunidad de Pixel Dungeon dentro de los juegos.
   Lee la sesión que la comunidad guarda en este mismo dominio (localStorage "cpd-supa").
   Sin sesión, todo se queda quieto y el juego funciona como invitado.
   Uso desde un juego:
     Cuenta.guardar("siesta-de-cangrejos", { resultado: "record", puntaje: 42, modo: "medio" })
     Cuenta.guardar("pueblos", { resultado: "victoria" })       // o "derrota"
     Cuenta.sala("pueblos", "ABCD")                              // al abrir una sala (o "" al salir)
     Cuenta.nombre()                                             // nombre de la cuenta o ""
*/
(function () {
  "use strict";
  var SUPA = { url: "https://bwfsupabdcliwpacyrnb.supabase.co", key: "sb_publishable_2fLZ-cZns4CjCzPR8eOaXA_HHUSR4-D" };
  var KEY = "cpd-supa";
  var COMUNIDAD = "https://jaredmanzana.github.io/Comunidad_Pixel_Dungeon/";
  var AQUI = location.pathname.replace(/[^/]*$/, "");
  var BASE = AQUI.replace(/\/[^/]+\/$/, "/"); // carpeta de la colección
  var JUEGOS = {
    "pueblos": "Pueblos y Caminos", "batalla-naval": "Batalla Naval", "shattered-ancient": "Shattered Ancient",
    "coronas-de-niebla": "Coronas de Niebla", "siesta-de-cangrejos": "Siesta de Cangrejos",
    "tesoro-rey-rata": "El Tesoro del Rey Rata", "duenos-de-la-mazmorra": "Dueños de la Mazmorra",
    "shattered-knight": "Shattered Knight", "relics-pixel-dungeon": "Relics Pixel Dungeon"
  };
  var yo = null, sala = { juego: "", codigo: "" }, renovando = null;
  var carpeta = (location.pathname.match(/\/([^/]+)\/(?:index\.html)?$/) || [])[1] || "";
  var juegoActual = JUEGOS[carpeta] ? carpeta : "";

  function leer() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function sesion() { return leer(); }
  function escribir(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s ? { access: s.access_token, refresh: s.refresh_token, until: Date.now() + s.expires_in * 1000, user: s.user.id } : null)); } catch (e) {}
  }
  function api(path, o) {
    o = o || {};
    var s = leer(), auth = path.indexOf("/auth/") === 0;
    var go = function () {
      var h = { apikey: SUPA.key };
      var s2 = leer();
      if (!auth && s2) h.Authorization = "Bearer " + s2.access;
      var body = o.body;
      if (body) { h["Content-Type"] = "application/json"; body = JSON.stringify(body); }
      if (o.headers) for (var k in o.headers) h[k] = o.headers[k];
      return fetch(SUPA.url + path, { method: o.method || (body ? "POST" : "GET"), headers: h, body: body }).then(function (r) {
        return r.text().then(function (t) {
          var j = null; try { j = t ? JSON.parse(t) : null; } catch (e) {}
          if (!r.ok) { var e = new Error((j && (j.message || j.msg)) || "Error " + r.status); e.status = r.status; throw e; }
          return j;
        });
      });
    };
    if (!auth && s && s.until - Date.now() < 60000) return renovar().then(go, go);
    return go();
  }
  function renovar() {
    var s = leer();
    if (!s) return Promise.reject(new Error("sin sesión"));
    return renovando || (renovando = api("/auth/v1/token?grant_type=refresh_token", { body: { refresh_token: s.refresh } })
      .then(escribir, function (e) { if (e.status >= 400 && e.status < 500) escribir(null); throw e; })
      .then(function () { renovando = null; }, function (e) { renovando = null; throw e; }));
  }

  /* ---- quién soy ---- */
  var listo = new Promise(function (ok) {
    var s = leer();
    if (!s || !s.user) return ok(null);
    api("/rest/v1/perfiles?select=id,nombre,datos&id=eq." + encodeURIComponent(s.user)).then(function (r) {
      var p = r && r[0];
      if (p) yo = { id: p.id, nombre: String(p.nombre || "").slice(0, 20), av: Math.max(0, Math.min(5, Number(p.datos && p.datos.av) || 0)) };
      ok(yo);
    }, function () { ok(null); });
  });

  /* ---- guardar partidas ---- */
  function guardar(juego, d) {
    d = d || {};
    return listo.then(function (u) {
      if (!u || !JUEGOS[juego]) return false;
      var detalle = {};
      if (d.modo) detalle.modo = String(d.modo).slice(0, 30);
      if (d.extra && typeof d.extra === "object") for (var k in d.extra) if (/^\w{1,20}$/.test(k)) detalle[k] = String(d.extra[k]).slice(0, 60);
      var r = d.resultado === "derrota" ? "derrota" : d.resultado === "record" ? "record" : "victoria";
      return api("/rest/v1/partidas", { body: { usuario: u.id, juego: juego, resultado: r, puntaje: Math.max(0, Number(d.puntaje) || 0), detalle: detalle }, headers: { Prefer: "return=minimal" } })
        .then(function () { aviso(r === "record" ? "Récord guardado en tu cuenta" : r === "victoria" ? "Victoria guardada" : "Partida guardada"); return true; }, function () { return false; });
    });
  }

  /* ---- salas, latido, invitaciones ---- */
  function latido() { if (yo) api("/rest/v1/rpc/latido", { body: { p_juego: sala.juego || juegoActual, p_sala: sala.codigo } }).catch(function () {}); }
  function ponerSala(juego, codigo) {
    sala = { juego: juego || juegoActual, codigo: String(codigo || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40) };
    latido(); pintar();
  }
  function conectados() {
    var desde = new Date(Date.now() - 100000).toISOString();
    return Promise.all([
      api("/rest/v1/conectados?select=usuario,juego,sala&visto=gt." + encodeURIComponent(desde) + "&usuario=neq." + yo.id),
      api("/rest/v1/perfiles?select=id,nombre,datos")
    ]).then(function (r) {
      var nom = {}; (r[1] || []).forEach(function (p) { nom[p.id] = p; });
      return (r[0] || []).filter(function (c) { return nom[c.usuario]; }).map(function (c) {
        var p = nom[c.usuario]; return { id: c.usuario, nombre: p.nombre, av: Number(p.datos && p.datos.av) || 0, juego: c.juego, sala: c.sala };
      });
    });
  }
  function invitar(para) {
    if (!sala.codigo) return Promise.reject(new Error("sin sala"));
    return api("/rest/v1/invitaciones", { body: { para: para, juego: sala.juego || juegoActual, sala: sala.codigo }, headers: { Prefer: "return=minimal" } });
  }
  function enlaceSala(juego, codigo) { return BASE + juego + "/?sala=" + encodeURIComponent(codigo); }
  var vistas = {};
  function revisarInvitaciones() {
    if (!yo) return;
    var desde = new Date(Date.now() - 600000).toISOString();
    api("/rest/v1/invitaciones?select=id,de,juego,sala&para=eq." + yo.id + "&creado=gt." + encodeURIComponent(desde) + "&order=creado.desc&limit=3").then(function (l) {
      (l || []).forEach(function (iv) {
        if (vistas[iv.id] || !JUEGOS[iv.juego]) return;
        vistas[iv.id] = 1;
        api("/rest/v1/perfiles?select=nombre&id=eq." + iv.de).then(function (p) {
          avisoInvitacion(iv, (p && p[0] && p[0].nombre) || "Un amigo");
        });
      });
    }).catch(function () {});
  }
  function borrarInvitacion(id) { api("/rest/v1/invitaciones?id=eq." + id, { method: "DELETE" }).catch(function () {}); }

  /* ---- la burbuja ---- */
  var host, caja, abierto = false, tostada;
  var CSS = ".b{position:fixed;left:8px;bottom:8px;z-index:2147483000;font:600 13px/1.3 system-ui,sans-serif;color:#fbe9cb}" +
    ".o{width:38px;height:38px;border-radius:10px;border:3px solid #d9a45c;background:#33200f;box-shadow:0 0 0 2px #1c0f06,0 3px 8px #0008;padding:0;cursor:pointer;display:grid;place-items:center;opacity:.78}" +
    ".o:hover,.o:focus-visible{opacity:1;outline:none}.o img{width:24px;height:32px;image-rendering:pixelated;object-fit:contain}" +
    ".p{position:absolute;left:0;bottom:46px;width:min(270px,86vw);max-height:60vh;overflow:auto;background:#362317;border:3px solid #9a6a3a;border-radius:12px;box-shadow:0 0 0 2px #1c0f06,0 8px 20px #000a;padding:10px}" +
    ".p h4{margin:0 0 6px;font-size:14px;color:#ffcb5e}.p small{display:block;color:#cdac84;font-weight:500;margin:4px 0}" +
    ".p a,.p button.x{display:block;width:100%;box-sizing:border-box;text-align:center;text-decoration:none;color:#231004;background:#f28c28;border:2px solid #1c0f06;border-radius:8px;padding:7px 8px;margin:6px 0 0;font:700 13px system-ui,sans-serif;cursor:pointer}" +
    ".p a.al{background:#281910;color:#fbe9cb;border-color:#9a6a3a}.f{display:flex;align-items:center;gap:8px;margin:6px 0 0}.f img{width:24px;height:32px;image-rendering:pixelated}.f span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".f button{width:auto;margin:0;padding:5px 9px}.t{position:fixed;left:50%;top:10px;transform:translateX(-50%);z-index:2147483001;max-width:92vw;background:#362317;color:#fbe9cb;border:3px solid #ffc95c;border-radius:12px;box-shadow:0 0 0 2px #1c0f06,0 8px 20px #000a;padding:10px 12px;font:600 14px system-ui,sans-serif;display:flex;gap:10px;align-items:center}" +
    ".t button{background:#f28c28;color:#231004;border:2px solid #1c0f06;border-radius:8px;padding:6px 10px;font:700 13px system-ui,sans-serif;cursor:pointer}.t button.n{background:transparent;color:#fbe9cb;border-color:#9a6a3a}";
  function montar() {
    if (host || !document.body) return;
    host = document.createElement("div");
    var sh = host.attachShadow ? host.attachShadow({ mode: "open" }) : host;
    sh.innerHTML = "<style>" + CSS + "</style><div class='b'></div><div class='t' hidden></div>";
    caja = sh.querySelector(".b"); tostada = sh.querySelector(".t"); tostada.hidden = true;
    caja.addEventListener("click", function (e) {
      var b = e.target.closest("[data-i]");
      if (b) { invitar(b.dataset.i).then(function () { b.textContent = "Enviada ✓"; b.disabled = true; }, function () { b.textContent = "No se pudo"; }); return; }
      if (e.target.closest(".o")) { abierto = !abierto; pintar(); }
    });
    document.body.appendChild(host);
    pintar();
  }
  function av(n) { return BASE + "comun/avatares/av" + (Math.max(0, Math.min(5, n | 0))) + ".png"; }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pintar() {
    if (!caja) return;
    var h = "<button class='o' aria-label='Tu cuenta y la comunidad'>" + (yo ? "<img alt='' src='" + av(yo.av) + "'>" : "<span>👤</span>") + "</button>";
    if (abierto) {
      h += "<div class='p'><h4>" + (yo ? esc(yo.nombre) : "Invitado") + "</h4>" +
        (yo ? "<small>Tus récords y victorias se guardan en tu cuenta.</small>" : "<small>Juegas como invitado: nada se guarda. Inicia sesión en la comunidad para guardar récords.</small>") +
        "<a class='al' href='" + COMUNIDAD + "#juegos'>← Volver a la comunidad</a>" +
        (yo ? "" : "<a href='" + COMUNIDAD + "#perfil'>Crear cuenta o entrar</a>") +
        (yo && sala.codigo ? "<h4 style='margin-top:10px'>Invitar amigos</h4><div id='lista'><small>Buscando conectados…</small></div>" : (yo ? "<small>Cuando abras una sala podrás invitar amigos desde aquí.</small>" : "")) + "</div>";
    }
    caja.innerHTML = h;
    if (abierto && yo && sala.codigo) conectados().then(function (l) {
      var c = caja.querySelector("#lista"); if (!c) return;
      c.innerHTML = l.length ? l.map(function (u) { return "<div class='f'><img alt='' src='" + av(u.av) + "'><span>" + esc(u.nombre) + "</span><button class='x' data-i='" + u.id + "'>Invitar</button></div>"; }).join("") : "<small>Nadie más está conectado ahora.</small>";
    }, function () { var c = caja.querySelector("#lista"); if (c) c.innerHTML = "<small>No se pudo ver quién está conectado.</small>"; });
  }
  var cierre;
  function aviso(txt, acciones) {
    montar(); if (!tostada) return;
    clearTimeout(cierre);
    tostada.innerHTML = "<span>" + esc(txt) + "</span>";
    (acciones || []).forEach(function (a) { var b = document.createElement("button"); b.textContent = a.t; if (a.n) b.className = "n"; b.onclick = function () { tostada.hidden = true; a.f(); }; tostada.appendChild(b); });
    tostada.hidden = false;
    cierre = setTimeout(function () { tostada.hidden = true; }, acciones ? 30000 : 3500);
  }
  function avisoInvitacion(iv, quien) {
    aviso(quien + " te invita a " + JUEGOS[iv.juego], [
      { t: "Unirme", f: function () { borrarInvitacion(iv.id); location.href = enlaceSala(iv.juego, iv.sala); } },
      { t: "No", n: 1, f: function () { borrarInvitacion(iv.id); } }
    ]);
  }

  listo.then(function (u) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", montar); else montar();
    if (!u) return;
    latido(); revisarInvitaciones();
    setInterval(latido, 45000);
    setInterval(revisarInvitaciones, 8000);
  });

  window.Cuenta = {
    listo: listo, guardar: guardar, sala: ponerSala, enlaceSala: enlaceSala, nombre: function () { return yo ? yo.nombre : ""; },
    usuario: function () { return yo; }, sesion: sesion, JUEGOS: JUEGOS
  };
})();
