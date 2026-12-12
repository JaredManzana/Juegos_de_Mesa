// Coronas de Niebla: menus, botones y controles (raton, teclado y dedos)
"use strict";

const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const esTactil = matchMedia("(pointer: coarse)").matches;
const U = { modo: null, grupos: {}, submenu: null, firma: "", ultimoClic: 0, caja: null, teclas: {}, pausa: false, guia: true, hudT: 0, comandos: [], raton: null };

// ---------------------------------------------------------------- iconos
const cacheIco = new Map();
function icoObj(c) {
  const k = "o" + c; let v = cacheIco.get(k);
  if (!v) { const l = lienzo(16, 16); l.getContext("2d").drawImage(IMG.objetos, c[0] * 16, c[1] * 16, 16, 16, 0, 0, 16, 16); v = l.toDataURL(); cacheIco.set(k, v); }
  return v;
}
function icoSpr(spr) {
  const k = "s" + spr; let v = cacheIco.get(k);
  if (!v) { const s = SPRITES[spr], w = Math.max(s[1], s[2]) + 2, l = lienzo(w, w); l.getContext("2d").drawImage(IMG.unidades, (24 - s[1]) / 2, s[0] * 24 + 23 - s[2], s[1], s[2], (w - s[1]) / 2, (w - s[2]) / 2, s[1], s[2]); v = l.toDataURL(); cacheIco.set(k, v); }
  return v;
}
// recorta la celda a lo dibujado para que el icono se vea grande
function icoRecorte(a) {
  const d = a.getContext("2d").getImageData(0, 0, a.width, a.height).data;
  let x0 = a.width, x1 = 0, y0 = a.height, y1 = 0;
  for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (d[(y * a.width + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, lado = Math.max(w, h, 1), l = lienzo(lado, lado);
  l.getContext("2d").drawImage(a, x0, y0, w, h, (lado - w) / 2, lado - h, w, h);
  return l.toDataURL();
}
function icoEd(raza, tipo, tier, color) {
  const k = "e" + raza + tipo + tier + color; let v = cacheIco.get(k);
  if (!v) { v = icoRecorte(artEdificio(raza, tipo, tier || 1)); cacheIco.set(k, v); }
  return v;
}
const oroH = n => `<span class="c-oro"><i style="background-image:url(${icoObj([2, 1])})"></i>${n}</span>`;
const madH = n => `<span class="c-mad"><i style="background-image:url(${icoObj([1, 33])})"></i>${n}</span>`;
const ico = k => `<i class="ico i-${k}"></i>`;
const comH = n => `<span class="c-com">${ico("com")}${n}</span>`;
const costoH = (oro, mad, com) => (oro ? oroH(oro) : "") + (mad ? madH(mad) : "") + (com ? comH(com) : "") || (oro === 0 ? "<span class='c-com'>Gratis</span>" : "");

// ---------------------------------------------------------------- fichas de ayuda
function ficha(boton, info) {
  const t = $("#ficha");
  if (!info) { t.hidden = true; return; }
  t.innerHTML = `<div class="ft">${info.n}${info.tecla && !esTactil ? `<kbd>${info.tecla}</kbd>` : ""}</div>${info.costo ? `<div class="fc">${info.costo}</div>` : ""}<div class="fd">${info.d || ""}</div>${info.falta ? `<div class="ff">${info.falta}</div>` : ""}`;
  t.hidden = false;
  const r = boton.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
  t.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + "px";
  t.style.top = (r.top - h - 8 > 6 ? r.top - h - 8 : r.bottom + 8) + "px";
}
// boton con ayuda: pasar el raton o mantener el dedo
function conFicha(b, info, accion) {
  let larga = false, temp = 0;
  b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") ficha(b, info); });
  b.addEventListener("pointerleave", () => { ficha(b, null); clearTimeout(temp); });
  b.addEventListener("pointerdown", e => { larga = false; if (e.pointerType !== "mouse") temp = setTimeout(() => { larga = true; ficha(b, info); }, 380); });
  b.addEventListener("pointerup", () => clearTimeout(temp));
  b.addEventListener("pointercancel", () => clearTimeout(temp));
  b.addEventListener("click", e => { e.stopPropagation(); if (larga) { larga = false; setTimeout(() => ficha(b, null), 1800); return; } ficha(b, null); iniciarAudio(); sonar("click", .5); accion(); U.firma = ""; });
}

// ---------------------------------------------------------------- mensajes
function mensaje(txt, tipo, x, y) {
  const c = $("#mensajes"), m = el("div", "msg " + (tipo || ""), txt);
  if (x) { m.classList.add("ir"); m.onclick = () => centrar(x, y); }
  const ultimo = c.lastElementChild;
  if (ultimo && ultimo.textContent === txt) return;
  c.appendChild(m); while (c.children.length > 3) c.firstChild.remove();
  setTimeout(() => m.remove(), 4200);
}
// centra en lo que queda a la vista, encima de la barra de abajo
function centrar(x, y) { const barra = $("#abajo").offsetHeight * V.dpr; V.x = x - V.w / V.z / 2; V.y = y - (V.h - barra) / V.z * .55; }

function procesarEventos() {
  const eq = G.jug[V.yo].equipo;
  // el anfitrion guarda los sucesos para contarselos a los invitados
  if (red.modo === "host") { red.eventos.push(...G.ev); if (red.eventos.length > 400) red.eventos.splice(0, red.eventos.length - 400); }
  for (const ev of G.ev) {
    efectoDeEvento(ev);
    const vista = ev.x === undefined || (ev.x > V.x - 80 && ev.x < V.x + V.w / V.z + 80 && ev.y > V.y - 80 && ev.y < V.y + V.h / V.z + 80 && veo(ev.x, ev.y));
    switch (ev.e) {
      case "aviso":
        if (ev.p === V.yo || ev.p === -1) {
          mensaje(ev.txt, ev.tipo, ev.x, ev.y);
          if (ev.tipo === "alarma") { sonar("alarma", .8, 3); (V.alertas = V.alertas || []).push({ x: ev.x, y: ev.y, t0: V.t }); V.ultimaAlerta = { x: ev.x, y: ev.y }; if (V.alertas.length > 5) V.alertas.shift(); }
          else if (ev.tipo === "bien") sonar("listo", .5, .5);
        }
        break;
      case "impacto": if (vista) { sonar(ev.area ? "estallido" : ev.rng > 30 ? "flecha" : Math.random() < .5 ? "tajo" : "golpe", ev.area ? .4 : .28, .09); AU.pelea = 5; } break;
      case "disparo": if (vista && ev.tipo === "magico") sonar("zap", .2, .2); break;
      case "muere": if (vista) sonar("muerte", .2, .4); break;
      case "derrumbe": if (vista) sonar("derrumbe", .8, .3); break;
      case "talar": if (vista) sonar("talar", .18, .5); break;
      case "nivel": if (ev.p === V.yo) sonar("nivel", .7); break;
      case "listo": if (ev.p === V.yo) sonar("listo", .5, .4); break;
      case "hab": if (vista) sonar(/lluvia|zona|pisoton/.test(ev.t) ? "estallido" : /cadena|rayo/.test(ev.t) ? "rayo" : /luz|calma|curazona/.test(ev.t) ? "curar" : "magia", .55, .15); break;
      case "sfx": if (ev.p === V.yo || ev.p === -1) sonar({ orden: "click", aprender: "nivel", oro: "oro", beber: "beber", objeto: "objeto", obra: "obra", listo: "listo", campana: "campana", noche: "magia", dia: "campana" }[ev.n] || "click", .5, .2); break;
    }
  }
  G.ev.length = 0;
}

// ---------------------------------------------------------------- seleccion
// el que entra un momento a la mina sigue elegido; solo se suelta al que se esconde en una madriguera
const sigueElegido = e => e && !e.muerto && e.hp > 0 && !(e.oculto && e.ord && e.ord.t === "guarecido");
const selEnts = () => V.sel.map(ent).filter(sigueElegido);
const misSel = () => selEnts().filter(e => e.o === V.yo);
const misSelU = () => misSel().filter(e => e.k === "u");
function seleccionar(ids, sumar) {
  if (sumar) { for (const id of ids) if (!V.sel.includes(id)) V.sel.push(id); }
  else V.sel = ids.slice(0, 40);
  U.submenu = null; U.modo = null; U.firma = "";
}
function seleccionarEjercito() {
  const us = misUnidades(V.yo).filter(u => u.rol !== "obrero" && !u.oculto && !(G.jug[V.yo].raza === "cripta" && u.rol === "melee" && u.ord.t === "recoger"));
  if (!us.length) return mensaje("Todavía no tienes soldados: entrénalos en el cuartel");
  seleccionar(us.map(u => u.id));
}
function obreroLibre() {
  const os = misUnidades(V.yo).filter(u => u.rol === "obrero" && u.ord.t === "nada" && !u.oculto);
  const o = os[0] || misUnidades(V.yo).find(u => u.rol === "obrero" && !u.oculto);
  if (!o) return mensaje("No tienes obreros: entrénalos en tu sede");
  seleccionar([o.id]); centrar(o.x, o.y);
}
function elegirHeroe(id) {
  const h = ent(id); if (!h) return;
  if (V.sel.length === 1 && V.sel[0] === id) centrar(h.x, h.y); else seleccionar([id]);
}
// recuadro de lo que de verdad se ve dibujado de un edificio, mina o sitio
function cajaDe(e) {
  const art = e.k === "b" ? artEdificio(G.jug[e.o].raza, e.tipo, e.tier) : recorteCelda(e.k === "m" ? "mina" : e.tipo);
  if (!art.caja) {
    const d = art.getContext("2d").getImageData(0, 0, art.width, art.height).data;
    let x0 = art.width, x1 = 0, y0 = art.height, y1 = 0;
    for (let y = 0; y < art.height; y++) for (let x = 0; x < art.width; x++) if (d[(y * art.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
    art.caja = [x0, y0, x1, y1];
  }
  const t = e.tam * TILE, bx = e.tx * TILE, by = e.ty * TILE, mx = bx + t / 2 - EC_W / 2, my = by + t - EC_PIE, c = art.caja;
  return { x0: Math.min(bx, mx + c[0]), x1: Math.max(bx + t, mx + c[2]), y0: Math.min(by, my + c[1]), y1: by + t };
}
function entidadEn(x, y, dedo) {
  const porPx = V.dpr / V.z; // cuanto mundo es un pixel de pantalla
  const extra = dedo ? 10 * porPx : 2, margen = dedo ? 12 * porPx : 1;
  let unidad = null, md = 1e9, justa = false;
  for (const e of G.ents) {
    if (e.k !== "u" || e.muerto || e.oculto || !seVe(e)) continue;
    const d = Math.hypot(x - e.x, y - (e.y - (e.aire ? 22 : 6)));
    if (d < e.r + 5 + extra && d < md) { md = d; unidad = e; justa = d < e.r + 4; }
  }
  if (justa) return unidad;
  let dentroDe = null, cerca = null, frenteD = -1e9, frenteC = -1e9;
  for (const e of G.ents) {
    if (e.k === "u" || e.muerto || !seVe(e) || e.k === "m" && e.pozo) continue;
    const c = cajaDe(e);
    if (x >= c.x0 && x <= c.x1 && y >= c.y0 && y <= c.y1) { if (c.y1 > frenteD) { frenteD = c.y1; dentroDe = e; } }
    else if (x >= c.x0 - margen && x <= c.x1 + margen && y >= c.y0 - margen && y <= c.y1 + margen) { if (c.y1 > frenteC) { frenteC = c.y1; cerca = e; } }
  }
  // tocar de lleno un edificio gana a una tropa que solo esta cerca del dedo
  return dentroDe || unidad || cerca;
}
// con el dedo el objeto se acierta aunque se toque un poco al lado
const sueloEn = (x, y, dedo) => { const r = dedo ? Math.max(13, 20 * V.dpr / V.z) : 11; return G.suelo.filter(s => veo(s.x, s.y) && Math.hypot(x - s.x, y - s.y + 5) < r).sort((a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y))[0]; };
const arbolEn = (x, y) => { const tx = x / TILE | 0, ty = y / TILE | 0; return dentro(tx, ty) && G.t[ty * G.N + tx] === T_ARBOL && T.expl[ty * G.N + tx] ? ty * G.N + tx : -1; };
const marca = (x, y, color) => V.marcas.push({ x, y, t: 0, color });

// ---------------------------------------------------------------- ordenes desde el mapa
function ordenInteligente(x, y, cola, dedo) {
  const sel = misSel(); if (!sel.length) return false;
  const e = entidadEn(x, y, dedo), suelo = sueloEn(x, y, dedo), arbol = e ? -1 : arbolEn(x, y);
  const us = sel.filter(s => s.k === "u"), eds = sel.filter(s => s.k === "b");
  const yo = G.jug[V.yo];
  if (!us.length) {
    for (const b of eds) ponReunion(b, { x, y, id: e && e !== b ? e.id : 0, arbol: arbol >= 0 ? arbol : undefined });
    marca(x, y, "#ffffff"); mensaje("Punto de reunión puesto: las tropas nuevas irán ahí");
    return true;
  }
  if (e && enemigos(us[0], e) && e.id !== us[0].id) {
    for (const u of us) if (puedeAtacar(u, e)) ordenaU(u, { t: "atacar", id: e.id }, cola); else ordenaU(u, { t: "mover", x, y }, cola);
    marca(e.x, e.y, "#ff5040"); return true;
  }
  if (suelo) { const h = us.find(u => u.hero); if (h) { ordenaU(h, { t: "objeto", id: suelo.id }, cola); marca(suelo.x, suelo.y, "#ffe070"); return true; } }
  const otros = [];
  for (const u of us) {
    const trabaja = u.rol === "obrero" || yo.raza === "cripta" && u.rol === "melee";
    if (e && e.k === "m" && trabaja && mandarRecoger(u, e, -1, cola)) continue;
    if (e && e.k === "b" && e.o === V.yo) {
      if (u.rol === "obrero" && e.tipo === "pozo" && e.obra >= 1 && mandarRecoger(u, e, -1, cola)) continue;
      if (u.rol === "obrero" && (e.obra < 1 || e.hp < e.max - 2)) { ordenaU(u, { t: "obra", id: e.id }, cola); continue; }
      if (u.rol === "obrero" && yo.raza === "manada" && e.tipo === "granja") { ordenaU(u, { t: "guarecer", id: e.id }, cola); continue; }
      if (u.carga && (e.tipo === "sede" || e.tipo === "aserradero")) { ordenaU(u, { t: "recoger", res: u.carga.res, id: u.ord.id, arbol: u.ord.arbol }, cola); continue; }
    }
    if (arbol >= 0 && trabaja && mandarRecoger(u, null, arbol, cola)) continue;
    if (e && e.k === "u" && e.equipo === yo.equipo && e !== u) { ordenaU(u, { t: "seguir", id: e.id }, cola); continue; }
    otros.push(u.id);
  }
  if (otros.length) mover(otros, x, y, false, cola);
  marca(x, y, e && e.k === "m" || arbol >= 0 ? "#ffe070" : "#6dff7a");
  sonar("click", .4);
  return true;
}
function aplicarModo(x, y, cola, dedo, elegido) {
  const m = U.modo; if (!m) return false;
  const us = misSelU(), e = elegido || entidadEn(x, y, dedo);
  let fin = true;
  if (m.t === "mover") { mover(us.map(u => u.id), x, y, false, cola); marca(x, y, "#6dff7a"); }
  else if (m.t === "atacar") {
    if (e && e.k !== "m" && e.k !== "n" && !us.includes(e)) { for (const u of us) if (puedeAtacar(u, e)) ordenaU(u, { t: "atacar", id: e.id }, cola); marca(e.x, e.y, "#ff5040"); }
    else { mover(us.map(u => u.id), x, y, true, cola); marca(x, y, "#ff5040"); }
  }
  else if (m.t === "patrulla") { for (const u of us) ordenaU(u, { t: "patrulla", x, y, ox: u.x, oy: u.y }, cola); marca(x, y, "#70c0ff"); }
  else if (m.t === "reparar") { if (e && e.k === "b" && e.o === V.yo) for (const u of us.filter(u => u.rol === "obrero")) ordenaU(u, { t: "obra", id: e.id }, cola); else { mensaje("Toca un edificio tuyo dañado o sin terminar"); fin = false; } }
  else if (m.t === "reunion") { for (const b of misSel().filter(s => s.k === "b")) ponReunion(b, { x, y, id: e ? e.id : 0, arbol: arbolEn(x, y) >= 0 ? arbolEn(x, y) : undefined }); marca(x, y, "#fff"); }
  else if (m.t === "hab") {
    const h = ent(m.h);
    if (!h) { U.modo = null; return true; }
    const q = objetivoDe(HEROES[h.hero].habs[m.i]);
    if (q !== "lugar" && !e) { mensaje("Toca justo encima de la unidad"); return true; }
    const err = lanzar(h, m.i, q === "lugar" ? { x, y } : e);
    if (err) { mensaje(err); fin = err === "Falta maná"; } else marca(x, y, "#bfe4ff");
  }
  else if (m.t === "construir") {
    const tam = ROLES_E[m.tipo].tam, g = fantasma(x, y, m.tipo);
    const o = us.find(u => u.id === m.u && u.rol === "obrero") || us.find(u => u.rol === "obrero");
    if (!o) { U.modo = null; return true; }
    if (dedo) m.pos = g; // si no se puede, queda la sombra roja donde se toco
    fin = construir(o, m.tipo, g.tx, g.ty, cola);
    if (fin) marca((g.tx + tam / 2) * TILE, (g.ty + tam / 2) * TILE, "#6dff7a");
  }
  if (fin && !cola) { U.modo = null; U.submenu = null; }
  U.firma = ""; pintarModo();
  return true;
}
function fantasma(x, y, tipo) {
  const tam = ROLES_E[tipo].tam;
  if (tipo === "pozo") { const m = G.ents.filter(e => e.k === "m" && !e.pozo).sort((a, b) => dist(a, { x, y }) - dist(b, { x, y }))[0]; if (m && dist(m, { x, y }) < 70) return { tx: m.tx, ty: m.ty }; }
  return { tx: Math.round(x / TILE - tam / 2), ty: Math.round(y / TILE - tam / 2) };
}
function ponerModo(m) { U.modo = m; pintarModo(); }
function pintarModo() {
  const b = $("#modo"), m = U.modo;
  b.hidden = !m;
  $("#info").classList.toggle("apunta", !!m && m.t === "hab");
  if (!m) return;
  const txt = { mover: "Mover", atacar: "Atacar", patrulla: "Patrullar", reparar: "Reparar", reunion: "Punto de reunión" }[m.t]
    || (m.t === "construir" ? nombreEd(m.tipo) : HEROES[ent(m.h).hero].habs[m.i].n);
  b.querySelector("span").textContent = txt + (m.t === "construir" ? ": toca el lugar" : m.t === "hab" ? ": toca a quién o su tarjeta" : ": toca el destino");
}
const nombreEd = t => { const n = RAZAS[G.jug[V.yo].raza].e[t]; return Array.isArray(n) ? n[0] : n; };

// ---------------------------------------------------------------- botones de accion
function comandos() {
  const s = misSel(), j = G.jug[V.yo], raza = j.raza, R = RAZAS[raza], out = [];
  const primero = selEnts()[0];
  if (primero && primero.k === "n") return comandosSitio(primero);
  if (!s.length) return out;
  const us = s.filter(e => e.k === "u");
  if (us.length) {
    const heroe = us.find(u => u.hero), obreros = us.filter(u => u.rol === "obrero");
    if (U.submenu === "construir" && obreros.length) {
      const lista = ["granja", "altar", "cuartel", "aserradero", "tienda", "torre", "santuario", "taller", "nido", "sede"].concat(raza === "cripta" || raza === "bosque" ? ["pozo"] : []);
      for (const t of lista) {
        const d = ROLES_E[t], n = Array.isArray(R.e[t]) ? R.e[t][0] : R.e[t], falta = requisito(V.yo, t);
        out.push({ ic: icoEd(raza, t, 1, j.color), et: n, n, costo: costoH(d.oro, d.mad), d: DESC_E[t] + (d.comida ? ` Da ${d.comida} de comida.` : ""), falta, no: !!falta, pobre: j.oro < d.oro || j.mad < d.mad, ancho: true, fn: () => falta ? mensaje(falta) : ponerModo({ t: "construir", tipo: t, u: obreros[0].id }) });
      }
      out.push({ ic: icoObj([0, 0]), simb: "volver", et: "Volver", n: "Volver", d: "", tecla: "Esc", fn: () => { U.submenu = null; U.modo = null; pintarModo(); } });
      return out;
    }
    if (heroe) {
      const d = HEROES[heroe.hero];
      d.habs.forEach((h, i) => {
        const n = heroe.hab[i], cd = heroe.cds[i] || 0, sube = puedeAprender(heroe, i);
        const det = h.d + (h.pasiva ? "" : `<br>Maná ${h.m} · espera ${h.cd} s`) + `<br>Nivel ${n}/${i === 3 ? 1 : 3}` + (i === 3 && heroe.lv < 6 ? " · se aprende en nivel 6" : "");
        out.push({ ic: icoObj(h.ic), et: h.n, n: h.n, d: det, tecla: "QWER"[i], cd: cd > 0 ? cd : 0, cdT: h.cd, niv: n, no: !n || !h.pasiva && heroe.mana < h.m, pasiva: h.pasiva, hab: i,
          sube: sube ? () => { aprender(heroe, i); U.firma = ""; } : null,
          fn: () => {
            if (!n) { if (sube) aprender(heroe, i); else mensaje(i === 3 ? "La definitiva se aprende en nivel 6" : "Sube de nivel para aprenderla"); return; }
            if (h.pasiva) return mensaje("Es pasiva: funciona sola");
            const q = objetivoDe(h);
            if (q === "nada") { const err = lanzar(heroe, i, null); if (err) mensaje(err); }
            else if (cd > 0) mensaje("Todavía se está recargando"); else if (heroe.mana < h.m) mensaje("Falta maná");
            else ponerModo({ t: "hab", h: heroe.id, i });
          } });
      });
      out.push({ ic: icoObj([13, 3]), et: heroe.auto ? "Auto: sí" : "Auto: no", n: "Habilidades automáticas", d: "Si está activado, tu héroe usa sus habilidades y aprende solo. Muy útil en celular.", tecla: "U", activo: heroe.auto, fn: () => ponAuto(heroe) });
    }
    out.push({ ic: icoObj([2, 18]), et: "Mover", n: "Mover", d: "Ir sin pelear (sirve para huir)", tecla: "M", fn: () => ponerModo({ t: "mover" }) });
    out.push({ ic: icoObj([0, 7]), et: "Atacar", n: "Atacar y avanzar", d: "Van al punto peleando con todo lo que encuentren", tecla: "A", fn: () => ponerModo({ t: "atacar" }) });
    out.push({ ic: icoObj([3, 8]), et: "Alto", n: "Detener", d: "Dejan lo que estaban haciendo", tecla: "S", fn: () => { for (const u of us) ordenaU(u, { t: "nada" }); } });
    if (!obreros.length || us.length > obreros.length) {
      out.push({ ic: icoObj([2, 13]), et: "Firmes", n: "Mantener posición", d: "No se mueven; disparan a lo que se acerque", tecla: "H", fn: () => { for (const u of us) ordenaU(u, { t: "hold" }); } });
      out.push({ ic: icoObj([5, 4]), et: "Patrulla", n: "Patrullar", d: "Van y vienen entre dos puntos", tecla: "P", fn: () => ponerModo({ t: "patrulla" }) });
    }
    if (obreros.length) {
      out.unshift({ ic: icoObj([1, 9]), et: "Construir", n: "Construir edificios", d: "Abre la lista de edificios", tecla: "B", destaca: true, fn: () => { U.submenu = "construir"; } });
      out.push({ ic: icoObj([10, 4]), et: "Reparar", n: "Reparar o seguir obra", d: "Arregla un edificio dañado (cuesta un poco de oro y madera)", tecla: "E", fn: () => ponerModo({ t: "reparar" }) });
    }
    if (us.length === 1 && us[0].rol === "magico") {
      const u = us[0];
      out.push({ ic: icoObj([13, 3]), et: u.auto ? "Magia: sí" : "Magia: no", n: R.hechizo.n + " automática", d: R.hechizo.d + ` (${R.hechizo.mana} de maná)`, activo: u.auto, tecla: "U", fn: () => ponAuto(u) });
    }
    if (raza === "bastion" && (obreros.length || us.some(u => u.rol === "milicia"))) {
      const hay = us.some(u => u.rol === "milicia");
      out.push({ ic: icoObj([3, 9]), et: hay ? "A trabajar" : "A las armas", n: hay ? "Volver al trabajo" : "¡A las armas!", d: "Todos tus aldeanos pelean como milicia por 45 segundos", tecla: "C", fn: () => alarmaMilicia(V.yo, !hay) });
    }
    return out;
  }
  // edificios
  const b = s[0];
  if (b.obra < 1) {
    out.push({ ic: icoObj([0, 0]), simb: "cerrar", et: "Cancelar", n: "Cancelar la obra", d: "Recuperas el 75% de lo que costó", tecla: "X", fn: () => { demoler(b); V.sel = []; } });
    return out;
  }
  if (b.tipo === "tienda") return comandosSitio(b);
  for (const rol of ENTRENA[b.tipo] || []) {
    const d = TIPOS[raza + "." + rol], falta = tierDe(V.yo) < TIER_UNIDAD[rol] ? "Necesitas la sede de nivel " + TIER_UNIDAD[rol] : "";
    out.push({ ic: icoSpr(d.spr), et: d.n, n: d.n, costo: costoH(d.oro, d.mad, d.comida), d: DESC_U[rol] + `<br>Vida ${d.hp} · daño ${d.dmg} · ${NOMBRE_ATAQUE[d.at]}` + (rol === "magico" ? `<br>Magia: ${R.hechizo.d}` : ""), tecla: "QWE"[out.length], falta, no: !!falta, pobre: j.oro < d.oro || j.mad < d.mad, ancho: true,
      fn: () => { let best = b; for (const o of s) if (o.tipo === b.tipo && o.cola.length < best.cola.length) best = o; encolar(best, "u", raza + "." + rol); } });
  }
  if (b.tipo === "altar") {
    const n = heroesDe(V.yo);
    for (const h of R.heroes) {
      const d = HEROES[h]; if (n.tengo.has(h)) continue;
      const tope = n.total >= Math.min(3, tierDe(V.yo));
      out.push({ ic: icoSpr(d.spr), et: d.n, n: d.n + " · " + d.titulo, costo: costoH(j.primerHeroe ? 425 : 0, j.primerHeroe ? 100 : 0, 5), d: d.rol + "<br><br>" + d.habs.map((x, i) => `<b>${i === 3 ? "Definitiva: " : ""}${x.n}</b>: ${x.d}`).join("<br>"), no: tope, falta: tope ? (n.total >= 3 ? "Máximo 3 héroes" : "Sube tu sede para otro héroe") : "", ancho: true, destaca: !n.total, fn: () => encolar(b, "h", h) });
    }
    for (const h of j.caidos) if (!b.cola.some(c => c.q === h.id)) out.push({ ic: icoSpr(HEROES[h.hero].spr), et: "Revivir " + HEROES[h.hero].n, n: "Revivir a " + HEROES[h.hero].n, costo: costoH(80 + 30 * h.lv, 0, 5), d: "Vuelve con su nivel " + h.lv + " y sus objetos", destaca: true, ancho: true, fn: () => encolar(b, "r", h.id) });
  }
  for (const k in MEJORAS) {
    const m = MEJORAS[k]; if (m.ed !== b.tipo) continue;
    const n = j.mej[k]; if (n >= m.costo.length) continue;
    const [o, md] = m.costo[n], falta = tierDe(V.yo) < n + 1 ? "Necesitas la sede de nivel " + (n + 1) : "", ya = G.ents.some(x => x.k === "b" && x.o === V.yo && x.cola.some(c => c.q === k));
    out.push({ ic: icoObj(m.ic), et: m.n + " " + (n + 1), n: m.n + " " + (n + 1), costo: costoH(o, md), d: m.d, falta, no: !!falta || ya, pobre: j.oro < o || j.mad < md, niv: n, fn: () => encolar(b, "mej", k) });
  }
  if (b.tipo === "sede") {
    if (b.tier < 3 && !b.cola.some(c => c.clase === "tier")) {
      const t = SUBIR_SEDE[b.tier + 1];
      out.push({ ic: icoEd(raza, "sede", b.tier + 1, j.color), et: "Subir sede", n: "Mejorar a " + R.e.sede[b.tier], costo: costoH(t.oro, t.mad), d: b.tier === 1 ? "Desbloquea hechiceros, asedio, un segundo héroe y mejoras de nivel 2" : "Desbloquea las tropas pesadas y voladoras, un tercer héroe y mejoras de nivel 3", tecla: "T", pobre: j.oro < t.oro || j.mad < t.mad, fn: () => encolar(b, "tier") });
    }
    if (raza === "bastion") {
      const hay = misUnidades(V.yo).some(u => u.rol === "milicia");
      out.push({ ic: icoObj([3, 9]), et: hay ? "A trabajar" : "A las armas", n: hay ? "Volver al trabajo" : "¡A las armas!", d: "Todos tus aldeanos pelean como milicia por 45 segundos", tecla: "C", fn: () => alarmaMilicia(V.yo, !hay) });
    }
  }
  if (b.dentro.length) out.push({ ic: icoSpr(R.obrero), et: "Salir", n: "Sacar a los obreros", d: "Salen de la madriguera y vuelven a estar disponibles", fn: () => salirMadriguera(b) });
  if (ENTRENA[b.tipo] || b.tipo === "altar") out.push({ ic: icoObj([5, 4]), et: "Reunión", n: "Punto de reunión", d: "Elige a dónde van las tropas nuevas. Si tocas la mina o un árbol, los obreros se ponen a trabajar", tecla: "Y", fn: () => ponerModo({ t: "reunion" }) });
  return out;
}
const DESC_E = {
  sede: "Tu base principal: recibe oro y madera y entrena obreros.", granja: "Sube el límite de tu ejército.", altar: "Aquí se llaman y reviven los héroes.", cuartel: "Entrena soldados cuerpo a cuerpo y tiradores.",
  aserradero: "Deja madera aquí y mejora armas y armaduras.", tienda: "Vende pociones y pergaminos a tus héroes.", torre: "Dispara sola a los enemigos y descubre invisibles.", santuario: "Entrena hechiceros y mejora su magia.",
  taller: "Fabrica armas de asedio, muy buenas contra edificios.", nido: "Entrena voladores, que pasan por encima de todo.", pozo: "Se pone sobre una mina de oro para que tus obreros saquen oro de ella.",
};
const DESC_U = {
  obrero: "Junta oro y madera, construye y repara.", melee: "Soldado de primera línea. No alcanza a los voladores.", distancia: "Dispara de lejos, también a voladores.", magico: "Ayuda a tu ejército con magia.",
  pesado: "Enorme y muy resistente.", asedio: "Derriba edificios desde lejos. Protégelo.", volador: "Vuela sobre bosques y agua.",
};
function comandosSitio(s) {
  const j = G.jug[V.yo], out = [];
  const objeto = k => {
    const o = OBJETOS[k], x = existencia(s, k, o.uso ? 3 : 1, o.uso ? 45 : 90);
    out.push({ ic: icoObj(o.ic), et: o.n, n: o.n, costo: costoH(o.oro), d: o.d + "<br>Quedan " + x.n + ". Necesitas un héroe cerca.", no: x.n < 1, pobre: j.oro < o.oro, niv: x.n, ancho: true, fn: () => comprar(V.yo, s, k) });
  };
  if (s.k === "b") { if (s.o === V.yo) TIENDA_BASE.forEach(objeto); return out; }
  if (s.tipo === "mercader") TIENDA_MERCADER.forEach(objeto);
  else if (s.tipo === "mercenarios") for (const t of MERCENARIOS) { const d = TIPOS[t], x = existencia(s, t, 2, 70); out.push({ ic: icoSpr(d.spr), et: d.n, n: d.n, costo: costoH(d.oro, d.mad, d.comida), d: `Vida ${d.hp} · daño ${d.dmg}<br>Quedan ${x.n}. Necesitas una tropa cerca.`, no: x.n < 1, pobre: j.oro < d.oro, niv: x.n, ancho: true, fn: () => contratarMerc(V.yo, s, t) }); }
  else if (s.tipo === "taberna") {
    const n = heroesDe(V.yo);
    for (const h of HEROES_TABERNA) { const d = HEROES[h]; if (n.tengo.has(h)) continue; out.push({ ic: icoSpr(d.spr), et: d.n, n: d.n + " · " + d.titulo, costo: costoH(j.primerHeroe ? 425 : 0, j.primerHeroe ? 135 : 0, 5), d: d.rol + "<br><br>" + d.habs.map(x => `<b>${x.n}</b>: ${x.d}`).join("<br>"), ancho: true, fn: () => contratarHeroe(V.yo, s, h) }); }
    for (const h of j.caidos) out.push({ ic: icoSpr(HEROES[h.hero].spr), et: "Revivir ya", n: "Revivir a " + HEROES[h.hero].n + " al instante", costo: costoH(250 + 60 * h.lv, 0, 5), d: "Más caro que el altar, pero sin esperar. Vuelve con media vida.", destaca: true, ancho: true, fn: () => contratarHeroe(V.yo, s, h.hero) });
  }
  return out;
}

// ---------------------------------------------------------------- HUD
function pintarComandos() {
  const lista = comandos();
  U.comandos = lista;
  const firma = V.sel.join() + "|" + lista.map(c => [c.et, c.no ? 1 : 0, c.pobre ? 1 : 0, c.cd ? Math.ceil(c.cd) : 0, c.sube ? 1 : 0, c.niv, c.activo ? 1 : 0, c.falta].join()).join(";");
  if (firma === U.firma) return;
  U.firma = firma;
  const cont = $("#comandos"); cont.innerHTML = ""; ficha(null, null);
  for (const c of lista) {
    const b = el("button", "cmd" + (c.no ? " no" : "") + (c.pobre ? " pobre" : "") + (c.destaca ? " destaca" : "") + (c.activo ? " activo" : "") + (c.pasiva ? " pasiva" : ""));
    b.innerHTML = (c.simb ? `<b class="simb">${ico(c.simb)}</b>` : `<img src="${c.ic}" alt="">`) + `<span>${c.et}</span>` +
      (c.tecla && !esTactil ? `<kbd>${c.tecla}</kbd>` : "") + (c.niv !== undefined && c.niv > 0 ? `<em>${c.niv}</em>` : "") +
      (c.cd ? `<s style="height:${Math.min(100, c.cd / c.cdT * 100)}%"></s><u>${Math.ceil(c.cd)}</u>` : "");
    conFicha(b, c, c.fn);
    if (c.sube) { const m = el("i", "mas", "+"); m.title = "Aprender"; m.addEventListener("click", ev => { ev.stopPropagation(); iniciarAudio(); c.sube(); }); b.appendChild(m); }
    cont.appendChild(b);
  }
  cont.classList.toggle("muchos", lista.length > 8);
}
let firmaInfo = "";
function pintarInfo() {
  const s = selEnts(), cont = $("#info"), j = G.jug[V.yo];
  if (!s.length) { if (firmaInfo !== "-") { cont.innerHTML = `<div class="vacio">${esTactil ? "Toca algo para elegirlo.<br>Arrastra para mover la cámara." : "Clic para elegir, clic derecho para ordenar.<br>Arrastra para elegir varios."}</div>`; firmaInfo = "-"; } return; }
  if (s.length > 1) {
    const lista = s.slice(0, 40), firma = "m" + lista.map(e => e.id).join();
    if (firma !== firmaInfo) {
      firmaInfo = firma; cont.innerHTML = ""; const g = el("div", "multi");
      for (const e of lista) {
        const b = el("button", "mini-u" + (e.hero ? " lider" : ""), `<img src="${e.k === "u" ? icoSpr(defDe(e).spr) : icoEd(j.raza, e.tipo, e.tier, j.color)}"><s></s>${e.maxm ? "<u></u>" : ""}`);
        b.dataset.id = e.id; b.onclick = () => tocarTarjeta(e.id); g.appendChild(b);
      }
      cont.appendChild(g);
    }
    cont.querySelectorAll(".mini-u").forEach(b => {
      const e = ent(+b.dataset.id); if (!e) return;
      const f = Math.max(0, e.hp / e.max), v = b.querySelector("s"), m = b.querySelector("u");
      v.style.width = f * 100 + "%"; v.style.background = f > .6 ? "#5ee06a" : f > .3 ? "#e8c040" : "#ff5040";
      if (m) m.style.width = e.mana / e.maxm * 100 + "%";
      b.classList.toggle("herido", f < .5);
    });
    return;
  }
  const e = s[0];
  let nombre, img, lineas = [], extra = "";
  const bando = e.o >= 0 ? (e.o === V.yo ? "Tuyo" : G.jug[e.o].equipo === j.equipo ? "Aliado" : "Enemigo (" + G.jug[e.o].nombre + ")") : e.k === "u" ? "Monstruo neutral" : "Neutral";
  if (e.k === "u") {
    const d = defDe(e);
    nombre = e.hero ? `${d.n} <small>${d.titulo} · nivel ${e.lv}</small>` : d.n + (d.lv ? ` <small>nivel ${d.lv}</small>` : "");
    img = icoSpr(d.spr);
    lineas.push(ico("filo") + Math.round(dano_de(e)), ico("escudo") + Math.round(armadura(e) * 10) / 10);
    if (e.vidaT) lineas.push(`⏳ ${e.vidaT | 0} s`);
    if (e.hero) extra = e.lv < NIVEL_MAX ? `<div class="xp"><s style="width:${(e.xp - XP_NIVEL[e.lv]) / (XP_NIVEL[e.lv + 1] - XP_NIVEL[e.lv]) * 100}%"></s></div>` : "";
  } else if (e.k === "b") {
    nombre = nombreEdificio(e); img = icoEd(G.jug[e.o].raza, e.tipo, e.tier, G.jug[e.o].color);
    lineas.push(ico("escudo") + armadura(e));
    if (e.obra < 1) lineas.push(`Construyendo ${e.obra * 100 | 0}%`);
    const m = e.tipo === "pozo" && ent(e.mina); if (m) lineas.push(oroH(m.oro | 0) + " en la mina");
  } else if (e.k === "m") { nombre = "Mina de oro"; img = icoObj([2, 1]); lineas.push(oroH(e.oro | 0) + " quedan"); }
  else {
    nombre = { mercader: "Mercader errante", mercenarios: "Campamento de mercenarios", taberna: "Taberna", fuente: "Fuente de vida" }[e.tipo]; img = icoRecorte(recorteCelda(e.tipo));
    lineas.push({ mercader: "Vende objetos a tus héroes", mercenarios: "Contrata tropas neutrales", taberna: "Héroes neutrales y revivir al instante", fuente: "Cura vida y maná a quien esté cerca" }[e.tipo]);
  }
  const vida = e.k === "u" || e.k === "b" ? `<div class="vida"><s style="width:${Math.max(0, e.hp / e.max * 100)}%"></s><b>${Math.ceil(e.hp)}/${Math.round(e.max)}</b></div>` : "";
  const mana = e.k === "u" && e.maxm ? `<div class="vida mana"><s style="width:${e.mana / e.maxm * 100}%"></s><b>${e.mana | 0}/${Math.round(e.maxm)}</b></div>` : "";
  const cola = e.k === "b" && e.o === V.yo && e.cola.length ? e.cola.map((c, i) => {
    const ic = c.clase === "u" ? icoSpr(TIPOS[c.q].spr) : c.clase === "h" ? icoSpr(HEROES[c.q].spr) : c.clase === "r" ? icoObj([0, 3]) : c.clase === "mej" ? icoObj(MEJORAS[c.q].ic) : icoEd(j.raza, "sede", e.tier + 1, j.color);
    return `<button class="q" data-i="${i}" title="Cancelar"><img src="${ic}">${i === 0 ? `<s style="width:${(1 - c.t / c.tt) * 100}%"></s>` : ""}</button>`;
  }).join("") : "";
  const inv = e.hero ? e.inv.map((o, i) => o ? `<button class="obj" data-o="${i}"><img src="${icoObj(OBJETOS[o.k].ic)}">${o.cargas > 1 ? `<em>${o.cargas}</em>` : ""}</button>` : `<span class="obj"></span>`).join("") : "";
  const firma = [e.id, nombre, lineas.join(), e.hp | 0, mana, extra, cola, inv].join("|");
  if (firma === firmaInfo) return;
  // no reconstruir mientras se esta tocando un boton
  if (U.tocando) return;
  firmaInfo = firma;
  cont.innerHTML = `<div class="u"><div class="u-ret"><img class="retrato" src="${img}">${vida}${mana}</div><div class="u-datos"><div class="nom">${nombre}</div><div class="bando">${bando}</div>${extra}<div class="nums">${lineas.join("<span></span>")}</div>${cola ? `<div class="cola">${cola}</div>` : ""}</div>${inv ? `<div class="inv">${inv}</div>` : ""}</div>`;
  const r = cont.querySelector(".retrato"); if (r && e.k === "u") r.onclick = () => tocarTarjeta(e.id);
  cont.querySelectorAll(".q").forEach(b => b.onclick = () => { cancelar(e, +b.dataset.i); firmaInfo = ""; U.firma = ""; });
  cont.querySelectorAll("button.obj").forEach(b => {
    const i = +b.dataset.o, it = e.inv[i], o = OBJETOS[it.k];
    if (e.o !== V.yo) return;
    conFicha(b, { n: o.n, d: o.d + (o.uso ? "<br><br>Tocar: usar. " : "<br><br>Tocar: vender o soltar.") }, () => {
      if (o.uso) { const err = usarObjeto(e, i); if (err) mensaje(err); } else menuObjeto(e, i);
      firmaInfo = "";
    });
    b.oncontextmenu = ev => { ev.preventDefault(); menuObjeto(e, i); };
  });
}
function menuObjeto(h, i) {
  const it = h.inv[i]; if (!it) return;
  const o = OBJETOS[it.k];
  abrirVentana(o.n, `<p>${o.d}</p><div class="fila"><button class="btn" id="vSoltar">Soltar al piso</button><button class="btn" id="vVender">Vender por ${(o.oro || 200) * .5}</button><button class="btn sec" id="vNada">Guardar</button></div>`, false);
  $("#vSoltar").onclick = () => { soltar(h, i); cerrarVentana(); };
  $("#vVender").onclick = () => { vender(h, i); cerrarVentana(); };
  $("#vNada").onclick = cerrarVentana;
}

let firmaLado = "";
function pintarArriba() {
  const j = G.jug[V.yo], c = comidaDe(V.yo), k = mantenimiento(c.usada);
  $("#oro").textContent = j.oro | 0; $("#mad").textContent = j.mad | 0;
  $("#com").textContent = c.usada + "/" + c.tope; $("#comida").classList.toggle("tope", c.usada >= c.tope - 1);
  const m = $("#mant"); m.textContent = k === 1 ? "Sin impuesto" : k === .7 ? "Oro al 70%" : "Oro al 40%"; m.className = k === 1 ? "bien" : k === .7 ? "medio" : "mal";
  const noche = esDeNoche(), f = (G.t_ % DIA) / DIA;
  $("#reloj").innerHTML = `${noche ? "🌙" : "☀️"}<i><s style="width:${f * 100}%"></s></i>`;
  AU.noche = noche;
  // columna izquierda: heroes y atajos
  const hs = misHeroes(V.yo).sort((a, b) => a.id - b.id);
  const libres = misUnidades(V.yo).filter(u => u.rol === "obrero" && u.ord.t === "nada" && !u.oculto).length;
  const firma = hs.map(h => [h.id, h.lv, h.hp / h.max * 20 | 0, h.mana / h.maxm * 20 | 0, h.pts ? 1 : 0, V.sel.includes(h.id) ? 1 : 0].join()).join(";") + "|" + libres + "|" + j.caidos.length;
  if (firma === firmaLado) return; firmaLado = firma;
  const lado = $("#heroes"); lado.innerHTML = "";
  hs.forEach((h, i) => {
    const b = el("button", "heroe" + (V.sel.includes(h.id) ? " sel" : ""), `<img src="${icoSpr(HEROES[h.hero].spr)}"><em>${h.lv}</em>${h.pts ? "<i>+</i>" : ""}<s class="v" style="width:${h.hp / h.max * 100}%"></s><s class="m" style="width:${h.mana / h.maxm * 100}%"></s>`);
    b.title = HEROES[h.hero].n + " (F" + (i + 1) + ")";
    b.onclick = () => elegirHeroe(h.id); lado.appendChild(b);
  });
  for (const h of j.caidos) { const b = el("button", "heroe caido", `<img src="${icoSpr(HEROES[h.hero].spr)}"><em>${ico("cerrar")}</em>`); b.onclick = () => { const a = misEdificios(V.yo, "altar", true)[0]; if (a) { seleccionar([a.id]); centrar(a.x, a.y); } else mensaje("Construye un Altar para revivirlo, o ve a la Taberna"); }; lado.appendChild(b); }
  $("#bLibre em").textContent = libres || ""; $("#bLibre").classList.toggle("avisa", libres > 0);
}

// ---------------------------------------------------------------- guia para el jugador nuevo
function consejo() {
  const j = G.jug[V.yo], p = V.yo, R = RAZAS[j.raza];
  const us = misUnidades(p), eds = misEdificios(p), tiene = t => eds.some(e => e.tipo === t), listo = t => eds.some(e => e.tipo === t && e.obra >= 1);
  const obreros = us.filter(u => u.rol === "obrero"), libres = obreros.filter(u => u.ord.t === "nada" && !u.oculto);
  const c = comidaDe(p), soldados = us.filter(u => u.rol !== "obrero" && !u.hero && !(j.raza === "cripta" && u.ord.t === "recoger")).length, heroes = misHeroes(p);
  const irEd = t => () => { const e = eds.find(e => e.tipo === t && e.obra >= 1) || eds.find(e => e.tipo === t); if (e) { seleccionar([e.id]); centrar(e.x, e.y); } };
  const irConstruir = () => { const o = libres[0] || obreros.find(o => o.ord.res === "mad") || obreros[0]; if (o) { seleccionar([o.id]); U.submenu = "construir"; centrar(o.x, o.y); } };
  const nom = t => Array.isArray(R.e[t]) ? R.e[t][0] : R.e[t];
  if (libres.length) return { t: `Tienes ${libres.length} obrero${libres.length > 1 ? "s" : ""} sin trabajo. Elígelo y toca la mina de oro o un árbol.`, ir: obreroLibre };
  if (!tiene("altar")) return { t: `Construye tu ${nom("altar")}: de ahí sale tu héroe (el primero es gratis).`, ir: irConstruir };
  if (!tiene("cuartel")) return { t: `Construye ${nom("cuartel")} para entrenar soldados.`, ir: irConstruir };
  if (c.tope < G.comidaMax && c.tope - c.usada <= 3 && !eds.some(e => e.tipo === "granja" && e.obra < 1)) return { t: `Se te acaba la comida: construye ${nom("granja")}.`, ir: irConstruir };
  if (listo("altar") && !heroes.length && !j.caidos.length && !eds.some(e => e.cola.some(q => q.clase === "h"))) return { t: "Llama a tu héroe en el altar.", ir: irEd("altar") };
  if (j.caidos.length && !eds.some(e => e.cola.some(q => q.clase === "r"))) return { t: "Tu héroe cayó: revívelo en el altar.", ir: irEd("altar") };
  const h = heroes.find(h => h.pts > 0 && !h.auto);
  if (h) return { t: `${HEROES[h.hero].n} puede aprender una habilidad: toca el + amarillo.`, ir: () => { seleccionar([h.id]); centrar(h.x, h.y); } };
  if (listo("cuartel") && soldados < 6) return { t: "Entrena soldados: unos 6 bastan para empezar.", ir: irEd("cuartel") };
  if (!tiene("aserradero") && G.t_ > 90) return { t: `Construye ${nom("aserradero")} para mejorar armas y armadura.`, ir: irConstruir };
  if (heroes.length && heroes[0].lv < 3 && soldados >= 4) return { t: "Ve con tu héroe y soldados contra un campamento de monstruos cercano (botón Ejército y luego Atacar). Ganas experiencia, oro y objetos.", ir: seleccionarEjercito };
  if (tierDe(p) < 2 && listo("cuartel") && !eds.some(e => e.cola.some(q => q.clase === "tier"))) return { t: "Sube tu sede de nivel para nuevas tropas y un segundo héroe.", ir: irEd("sede") };
  if (soldados >= 14) return { t: "Tu ejército está fuerte. Toca Ejército, luego Atacar y el minimapa del enemigo.", ir: seleccionarEjercito };
  if (eds.filter(e => e.tipo === "sede").length < 2 && G.t_ > 420) return { t: "Tu mina se va a acabar: limpia otra y construye ahí una segunda sede.", ir: irConstruir };
  return null;
}
let consejoActual = "";
function pintarGuia() {
  const g = $("#guia");
  let c = U.guia && !U.modo ? consejo() : null;
  // cada consejo se asoma unos segundos y se va; el mismo no vuelve hasta pasado un buen rato
  if (c) {
    const clave = c.t.replace(/[0-9]+/g, ""), ahora = performance.now();
    U.vistos = U.vistos || {};
    if (!U.vistos[clave] || ahora - U.vistos[clave] > 120000) U.vistos[clave] = ahora;
    if (ahora - U.vistos[clave] > 7000) c = null;
  }
  if (!c) { g.hidden = true; consejoActual = ""; return; }
  g.hidden = false;
  if (c.t !== consejoActual) { consejoActual = c.t; g.querySelector("span").textContent = c.t; }
  U.consejoIr = c.ir;
}

// ---------------------------------------------------------------- ventanas
function abrirVentana(titulo, html, pausa = true) {
  $("#vTitulo").textContent = titulo; $("#vCuerpo").innerHTML = html; $("#ventana").hidden = false;
  if (pausa) U.pausa = true;
}
function cerrarVentana() { $("#ventana").hidden = true; U.pausa = false; }

// ---------------------------------------------------------------- entrada: raton, dedos y teclado
const aMundo = (px, py) => ({ x: V.x + px * V.dpr / V.z, y: V.y + py * V.dpr / V.z });
function zoom(f, px, py) {
  const a = aMundo(px, py);
  V.z = limita(V.z * f, V.zMin, V.zMax);
  V.x = a.x - px * V.dpr / V.z; V.y = a.y - py * V.dpr / V.z;
}
function seleccionCaja(x0, y0, x1, y1, sumar) {
  const a = aMundo(Math.min(x0, x1), Math.min(y0, y1)), b = aMundo(Math.max(x0, x1), Math.max(y0, y1));
  const dentroC = G.ents.filter(e => e.o === V.yo && !e.oculto && e.k === "u" && e.x >= a.x - e.r && e.x <= b.x + e.r && e.y - (e.aire ? 16 : 0) >= a.y - 4 && e.y - (e.aire ? 16 : 0) <= b.y + 14);
  let lista = dentroC.filter(u => u.rol !== "obrero");
  if (!lista.length) lista = dentroC;
  if (!lista.length) { const ed = G.ents.filter(e => e.o === V.yo && e.k === "b" && e.x >= a.x && e.x <= b.x && e.y >= a.y && e.y <= b.y); if (ed.length) lista = [ed[0]]; }
  if (lista.length) seleccionar(lista.sort((p, q) => (q.hero ? 1 : 0) - (p.hero ? 1 : 0)).map(u => u.id), sumar);
}
function mismosEnPantalla(e) {
  const vw = V.w / V.z, vh = V.h / V.z;
  return G.ents.filter(v => v.o === e.o && v.k === e.k && v.tipo === e.tipo && !v.oculto && v.x > V.x && v.x < V.x + vw && v.y > V.y && v.y < V.y + vh).map(v => v.id);
}
function clic(px, py, ev) {
  const w = aMundo(px, py), dedo = ev.pointerType !== "mouse";
  if (U.modo) return void aplicarModo(w.x, w.y, ev.shiftKey, dedo);
  const e = entidadEn(w.x, w.y, dedo);
  const doble = performance.now() - U.ultimoClic < 320 && e && e.id === U.ultimoId;
  U.ultimoClic = performance.now(); U.ultimoId = e && e.id;
  if (dedo) {
    const sel = misSel(), us = sel.filter(s => s.k === "u");
    // un objeto en el piso gana a la tropa propia que este encima
    const obj = sueloEn(w.x, w.y, true);
    if (obj && !(e && enemigos(G.jug[V.yo], e))) {
      if (us.some(u => u.hero)) return void ordenInteligente(obj.x, obj.y - 5, false, true);
      const h = misHeroes(V.yo).filter(h => !h.oculto && dist(h, obj) < 260).sort((a, b) => dist(a, obj) - dist(b, obj))[0];
      if (h && !us.length) { seleccionar([h.id]); ordenInteligente(obj.x, obj.y - 5, false, true); return; }
    }
    if (e && e.o === V.yo) {
      if (doble) return seleccionar(mismosEnPantalla(e));
      const obreros = us.filter(u => u.rol === "obrero");
      if (e.k === "b" && obreros.length && (e.obra < 1 || e.hp < e.max - 2 || e.tipo === "pozo" || G.jug[V.yo].raza === "manada" && e.tipo === "granja" || obreros.some(o => o.carga))) return void ordenInteligente(w.x, w.y, false, true);
      return seleccionar([e.id]);
    }
    if (us.length) {
      if (e && e.k === "n") { ordenInteligente(w.x, w.y, false, true); U.verSitio = e.id; return seleccionar([e.id]); }
      return void ordenInteligente(w.x, w.y, false, true);
    }
    if (e) return seleccionar([e.id]);
    if (sel.length && !us.length) return void ordenInteligente(w.x, w.y, false, true);
    return seleccionar([]);
  }
  if (!e) { if (!ev.shiftKey) seleccionar([]); return; }
  if ((doble || ev.ctrlKey) && e.o === V.yo) return seleccionar(mismosEnPantalla(e), ev.shiftKey);
  if (ev.shiftKey && e.o === V.yo && V.sel.includes(e.id)) { V.sel = V.sel.filter(i => i !== e.id); U.firma = ""; return; }
  seleccionar([e.id], ev.shiftKey && e.o === V.yo);
}

function ponerCuadro(v) { U.cuadro = v; $("#bCuadro").classList.toggle("activo", v); }
// tocar una tarjeta de abajo: lanza la habilidad sobre esa tropa, o lleva la camara hasta ella
function tocarTarjeta(id) {
  const e = ent(id); if (!e) return;
  iniciarAudio(); sonar("click", .4);
  if (U.modo && U.modo.t === "hab") return void aplicarModo(e.x, e.y, false, false, e);
  const doble = performance.now() - (U.tarjetaT || 0) < 350 && U.tarjeta === id;
  U.tarjetaT = performance.now(); U.tarjeta = id;
  if (doble) seleccionar([id]);
  centrar(e.x, e.y); V.foco = { id, t: V.t };
}

function conectarEntrada() {
  const cv = $("#juego"), dedos = new Map();
  let ini = null, caja = null, largo = 0, pinza = null, arrastro = false;
  const cajaDiv = $("#caja");
  const pintaCaja = () => { if (!caja) { cajaDiv.hidden = true; return; } cajaDiv.hidden = false; Object.assign(cajaDiv.style, { left: Math.min(caja.x0, caja.x1) + "px", top: Math.min(caja.y0, caja.y1) + "px", width: Math.abs(caja.x1 - caja.x0) + "px", height: Math.abs(caja.y1 - caja.y0) + "px" }); };
  cv.addEventListener("contextmenu", e => e.preventDefault());
  cv.addEventListener("pointerdown", e => {
    e.preventDefault(); iniciarAudio(); if (!G) return; ficha(null, null);
    try { cv.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pinza = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; clearTimeout(largo); caja = null; pintaCaja(); ini = null; return; }
    if (e.pointerType === "mouse" && e.button === 2) { const w = aMundo(e.clientX, e.clientY); if (U.modo) { U.modo = null; pintarModo(); } else ordenInteligente(w.x, w.y, e.shiftKey, false); U.firma = ""; return; }
    ini = { x: e.clientX, y: e.clientY, cx: V.x, cy: V.y, medio: e.button === 1 }; arrastro = false;
    // con el boton "Cuadro" el primer arrastre encierra tropas en vez de mover la camara
    if (U.cuadro && e.pointerType !== "mouse" && !U.modo) { caja = { x0: ini.x, y0: ini.y, x1: ini.x, y1: ini.y }; return; }
    if (e.pointerType !== "mouse") largo = setTimeout(() => { if (ini && !arrastro && !U.modo) { caja = { x0: ini.x, y0: ini.y, x1: ini.x, y1: ini.y }; if (navigator.vibrate && navigator.userActivation && navigator.userActivation.hasBeenActive) navigator.vibrate(25); pintaCaja(); } }, 260);
  });
  cv.addEventListener("pointermove", e => {
    if (!G) return;
    if (e.pointerType === "mouse") U.raton = { x: e.clientX, y: e.clientY };
    if (U.modo && U.modo.t === "construir" && e.pointerType === "mouse") U.modo.pos = null;
    if (!dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinza && dedos.size >= 2) {
      const [a, b] = [...dedos.values()], d = Math.hypot(a.x - b.x, a.y - b.y), x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
      V.x -= (x - pinza.x) * V.dpr / V.z; V.y -= (y - pinza.y) * V.dpr / V.z;
      if (pinza.d > 10) zoom(d / pinza.d, x, y);
      pinza = { d, x, y }; return;
    }
    if (!ini) return;
    const dx = e.clientX - ini.x, dy = e.clientY - ini.y;
    if (Math.hypot(dx, dy) > (e.pointerType === "mouse" ? 5 : 10)) arrastro = true;
    if (!arrastro) return;
    if (caja) { caja.x1 = e.clientX; caja.y1 = e.clientY; pintaCaja(); }
    else if (e.pointerType === "mouse" && !ini.medio && !U.modo) { caja = { x0: ini.x, y0: ini.y, x1: e.clientX, y1: e.clientY }; pintaCaja(); }
    else { V.x = ini.cx - dx * V.dpr / V.z; V.y = ini.cy - dy * V.dpr / V.z; }
  });
  const suelta = e => {
    clearTimeout(largo); dedos.delete(e.pointerId);
    if (pinza) { if (!dedos.size) pinza = null; ini = null; return; }
    if (!ini || !G) return;
    if (caja) {
      if (arrastro) { seleccionCaja(caja.x0, caja.y0, caja.x1, caja.y1, e.shiftKey); ponerCuadro(false); }
      else if (U.cuadro && e.type === "pointerup") clic(e.clientX, e.clientY, e);
      caja = null; pintaCaja();
    }
    else if (!arrastro && !ini.medio && e.type === "pointerup") clic(e.clientX, e.clientY, e);
    ini = null; U.firma = "";
  };
  cv.addEventListener("pointerup", suelta);
  cv.addEventListener("pointercancel", suelta);
  cv.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") U.raton = null; });
  cv.addEventListener("wheel", e => { e.preventDefault(); if (G) zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX, e.clientY); }, { passive: false });

  // minimapa: tocar mueve la camara; con clic derecho o en modo de orden, manda ahi
  const mini = $("#mini");
  let enMini = false;
  const miniPunto = e => { const r = mini.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * G.N * TILE, y: (e.clientY - r.top) / r.height * G.N * TILE }; };
  mini.addEventListener("contextmenu", e => e.preventDefault());
  mini.addEventListener("pointerdown", e => {
    e.preventDefault(); if (!G) return; const p = miniPunto(e);
    if (e.button === 2) { if (misSelU().length) { mover(misSelU().map(u => u.id), p.x, p.y, false, e.shiftKey); marca(p.x, p.y, "#6dff7a"); } return; }
    if (U.modo && U.modo.t !== "construir") return void aplicarModo(p.x, p.y, e.shiftKey, false);
    enMini = true; mini.setPointerCapture(e.pointerId); centrar(p.x, p.y);
  });
  mini.addEventListener("pointermove", e => { if (enMini) { const p = miniPunto(e); centrar(p.x, p.y); } });
  mini.addEventListener("pointerup", () => enMini = false);

  const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  addEventListener("keyup", e => delete U.teclas[e.key]);
  addEventListener("blur", () => { U.teclas = {}; U.raton = null; });
  addEventListener("keydown", e => {
    if (!G || $("#hud").hidden) return;
    if (flechas[e.key]) { U.teclas[e.key] = flechas[e.key]; e.preventDefault(); return; }
    if (e.key === "Escape") { if (!$("#ventana").hidden) cerrarVentana(); else if (U.modo) { U.modo = null; pintarModo(); } else if (U.submenu) U.submenu = null; else if (V.sel.length) seleccionar([]); else menuPausa(); U.firma = ""; return; }
    if (U.pausa) return;
    if (/^[1-9]$/.test(e.key)) {
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); U.grupos[e.key] = misSel().map(u => u.id); mensaje("Grupo " + e.key + " guardado"); }
      else if (U.grupos[e.key]) { const g = U.grupos[e.key].filter(id => ent(id)); if (g.length) { if (V.sel.join() === g.join()) { const a = ent(g[0]); centrar(a.x, a.y); } else seleccionar(g); } }
      return;
    }
    if (/^F[1-3]$/.test(e.key)) { e.preventDefault(); const h = misHeroes(V.yo).sort((a, b) => a.id - b.id)[+e.key[1] - 1]; if (h) elegirHeroe(h.id); return; }
    if (e.key === " ") { e.preventDefault(); const a = V.ultimaAlerta || misEdificios(V.yo, "sede")[0]; if (a) centrar(a.x, a.y); return; }
    if (e.key === "Tab") { e.preventDefault(); if (V.sel.length > 1) { V.sel.push(V.sel.shift()); U.firma = ""; } return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toUpperCase();
    if (k === "I") return seleccionarEjercito();
    if (k === ".") return obreroLibre();
    const c = U.comandos.find(c => c.tecla === k);
    if (c) { c.fn(); U.firma = ""; }
  });
}

function moverCamara(dt) {
  let dx = 0, dy = 0;
  for (const k in U.teclas) { dx += U.teclas[k][0]; dy += U.teclas[k][1]; }
  if (U.raton && !esTactil && document.fullscreenElement) { if (U.raton.x < 8) dx -= 1; if (U.raton.x > innerWidth - 9) dx += 1; if (U.raton.y < 8) dy -= 1; if (U.raton.y > innerHeight - 9) dy += 1; }
  if (dx || dy) { const v = 520 * V.dpr / V.z * dt; V.x += dx * v; V.y += dy * v; }
}

function dibujarAyudas(g) {
  if (!G) return;
  // lo que ya se mando construir, y los elegidos que estan dentro de la mina
  for (const e of misSelU()) {
    if (e.oculto) { g.strokeStyle = "#fff"; g.lineWidth = 1.5; g.beginPath(); g.ellipse(e.x, e.y + 6, 13, 7, 0, 0, 6.29); g.stroke(); }
    for (const o of [e.ord].concat(e.cola || [])) if (o && o.t === "construir") {
      const tam = ROLES_E[o.tipo].tam;
      g.globalAlpha = .4; g.drawImage(artEdificio(G.jug[V.yo].raza, o.tipo, 1), (o.tx + tam / 2) * TILE - EC_W / 2, (o.ty + tam) * TILE - EC_PIE); g.globalAlpha = 1;
      g.strokeStyle = "#7f7"; g.lineWidth = 1; g.strokeRect(o.tx * TILE, o.ty * TILE, tam * TILE, tam * TILE);
    }
  }
  // fantasma del edificio y area de la habilidad
  const m = U.modo; if (!m) return;
  const p = U.raton ? aMundo(U.raton.x, U.raton.y) : null;
  if (m.t === "construir") {
    const gr = m.pos || (p && fantasma(p.x, p.y, m.tipo)); if (!gr) return;
    const tam = ROLES_E[m.tipo].tam, ok = sitioValido(V.yo, m.tipo, gr.tx, gr.ty), j = G.jug[V.yo];
    const art = artEdificio(j.raza, m.tipo, 1);
    g.globalAlpha = .6; g.drawImage(art, (gr.tx + tam / 2) * TILE - EC_W / 2, (gr.ty + tam) * TILE - EC_PIE); g.globalAlpha = 1;
    g.fillStyle = ok ? "rgba(90,255,120,.25)" : "rgba(255,60,40,.35)"; g.fillRect(gr.tx * TILE, gr.ty * TILE, tam * TILE, tam * TILE);
    g.strokeStyle = ok ? "#7f7" : "#f54"; g.lineWidth = 1; g.strokeRect(gr.tx * TILE, gr.ty * TILE, tam * TILE, tam * TILE);
  } else if (m.t === "hab") {
    const h = ent(m.h); if (!h) return;
    const s = HEROES[h.hero].habs[m.i];
    g.strokeStyle = "rgba(160,220,255,.8)"; g.lineWidth = 1; g.setLineDash([5, 4]);
    if (s.r < 9000) { g.beginPath(); g.arc(h.x, h.y, s.r, 0, 6.29); g.stroke(); }
    if (p && s.ar) { g.fillStyle = "rgba(160,220,255,.15)"; g.beginPath(); g.arc(p.x, p.y, s.ar, 0, 6.29); g.fill(); g.stroke(); }
    g.setLineDash([]);
  }
}
function menuPausa() {
  abrirVentana("Pausa", `<div class="col">
    <button class="btn" id="pSeguir">Seguir jugando</button>
    <button class="btn" id="pAyuda">Cómo se juega</button>
    <button class="btn sec" id="pMusica">Música: ${AU.musica ? "sí" : "no"}</button>
    <button class="btn sec" id="pSonido">Sonidos: ${AU.sonido ? "sí" : "no"}</button>
    <button class="btn sec" id="pGuia">Consejos: ${U.guia ? "sí" : "no"}</button>
    ${red.modo === "solo" ? `<button class="btn sec" id="pVel">Velocidad: ${U.vel === 1 ? "normal" : U.vel > 1 ? "rápida" : "lenta"}</button>` : ""}
    <button class="btn sec" id="pFull">Pantalla completa</button>
    <button class="btn peligro" id="pRendirse">Rendirse</button>
    ${red.modo === "solo" ? "" : `<button class="btn peligro" id="pSalir">Salir de la partida</button>`}</div>`);
  if ($("#pSalir")) $("#pSalir").onclick = () => { cerrarVentana(); salirSala(); salirAlMenu(); };
  $("#pSeguir").onclick = cerrarVentana;
  $("#pAyuda").onclick = () => abrirVentana("Cómo se juega", AYUDA);
  $("#pMusica").onclick = () => { AU.musica = !AU.musica; guardarAudio(); menuPausa(); };
  $("#pSonido").onclick = () => { AU.sonido = !AU.sonido; guardarAudio(); menuPausa(); };
  $("#pGuia").onclick = () => { U.guia = !U.guia; menuPausa(); };
  if ($("#pVel")) $("#pVel").onclick = () => { U.vel = U.vel === 1 ? 1.5 : U.vel === 1.5 ? .7 : 1; menuPausa(); };
  $("#pFull").onclick = pantallaCompleta;
  $("#pRendirse").onclick = () => { cerrarVentana(); rendirse(V.yo); };
}
function pantallaCompleta() {
  const d = document.documentElement;
  if (document.fullscreenElement) document.exitFullscreen();
  else if (d.requestFullscreen) d.requestFullscreen().then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock("landscape").catch(() => { }); }).catch(() => { });
  else mensaje("En iPhone: Compartir → Agregar a inicio para verlo a pantalla completa");
}

const AYUDA = `<div class="ayuda">
<h3>El objetivo</h3><p>Destruye todos los edificios enemigos antes de que destruyan los tuyos.</p>
<h3>Controles en celular</h3><ul><li><b>Toca</b> una unidad o edificio tuyo para elegirlo. Dos toques eligen todos los iguales.</li><li>Con tropas elegidas, <b>toca el suelo</b> para moverlas, <b>un enemigo</b> para atacarlo, <b>la mina o un árbol</b> para que un obrero trabaje.</li><li><b>Arrastra</b> para mover la cámara y pellizca para acercar.</li><li>Para elegir varias: toca el botón <b>Cuadro</b> y arrastra (o mantén el dedo y arrastra).</li><li><b>Toca una tarjeta de abajo</b> para ir hasta esa tropa; dos toques la dejan sola. Con una habilidad lista, tocar la tarjeta la usa sobre ella.</li><li><b>Mantén un botón</b> para leer qué hace.</li></ul>
<h3>Controles en computadora</h3><ul><li>Clic izquierdo elige, arrastrar elige varios, <b>clic derecho ordena</b>.</li><li>Flechas mueven la cámara, rueda acerca.</li><li>Ctrl + número guarda un grupo; el número lo recupera. F1–F3 héroes, I ejército, punto obrero libre, Espacio va a la última alerta.</li><li>Mayús + orden encadena órdenes.</li></ul>
<h3>Recursos</h3><ul><li><b>Oro</b>: de las minas (máximo 5 obreros por mina). <b>Madera</b>: de los árboles.</li><li><b>Comida</b>: límite de tu ejército; sube con granjas, hasta 100.</li><li><b>Impuesto</b>: con más de 50 de comida ganas solo el 70% del oro; con más de 80, el 40%.</li></ul>
<h3>Héroes y monstruos</h3><ul><li>Los héroes suben hasta nivel 10, tienen 4 habilidades (la definitiva en nivel 6) y 6 espacios para objetos.</li><li>Los campamentos de monstruos dan experiencia, oro y objetos. Desde el nivel 5 ya no dan experiencia: pelea contra el rival.</li><li>De noche los monstruos duermen y se ve menos.</li></ul>
<h3>Qué le gana a qué</h3><ul><li><b>Perforante</b> (tiradores, voladores) contra armadura ligera.</li><li><b>Normal</b> (soldados) contra armadura media.</li><li><b>Mágico</b> contra armadura pesada.</li><li><b>Asedio</b> contra edificios.</li></ul></div>`;
