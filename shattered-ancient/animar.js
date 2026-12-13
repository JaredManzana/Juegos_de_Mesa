// Shattered Ancient: como se mueven las cosas al dibujarlas (no cambia nada del juego). Licencia GPLv3, ver LEEME.md
"use strict";

const POSES = new WeakMap();
const corta = v => Math.max(0, Math.min(1, v));
const sale = v => 1 - (1 - v) ** 3;                       // arranca rapido y frena suave
// lo que se recuerda de cada quien entre un cuadro y el siguiente
function estado(u) {
  let e = POSES.get(u);
  if (!e || e.J !== J) {
    POSES.set(u, e = { J, t: J.t, nace: u.tipo === "creep" && u.nacido > 2 ? u.nacido : -9, hpv: u.hp, baja: -9, x: u.x, y: u.y, muerto: u.muerto > 0, vx: 0, vy: 0, golpe: 0, choque: -9 });
  }
  if (J.t - e.t > .5) Object.assign(e, { t: J.t, x: u.x, y: u.y, hpv: u.hp, hpa: u.hp, muerto: u.muerto > 0, tragado: u.tragado });   // llevaba rato sin verse
  const dt = Math.max(0, Math.min(.1, J.t - e.t));
  if (dt > 0) {
    // la vida que se acaba de perder se queda un momento en blanco y despues se va
    if (u.hp >= e.hpv) e.hpv = u.hp;
    else { if (u.hp < e.hpa) e.baja = J.t; if (J.t - e.baja > .35) e.hpv = Math.max(u.hp, e.hpv - u.max * dt * .9); }
    e.hpa = u.hp;
    if (u.golpe > e.golpe + .02) e.choque = J.t;
    e.golpe = u.golpe;
    if (!u.tragado && !e.tragado) {
      // salto de sitio (portal, parpadeo): se deja un haz donde estaba y donde llega
      if (u.tipo === "heroe" && !e.muerto && !(u.muerto > 0) && Math.hypot(u.x - e.x, u.y - e.y) > 60) { if (visible(u)) { haz(e.x, e.y, "#80d0ff"); haz(u.x, u.y, "#c0f0ff"); } }
      if (u.tipo === "heroe" && e.muerto && !(u.muerto > 0)) { if (visible(u)) { haz(u.x, u.y, "#ffe890"); anillo(u.x, u.y - 2, 26, "#ffe890", .6); } }
    }
    e.x = u.x; e.y = u.y; e.t = J.t; e.muerto = u.muerto > 0; e.tragado = u.tragado;
  }
  return e;
}
function haz(x, y, color) {
  anim(.4, f => {
    const a = Math.max(1, Math.round(5 * (1 - sale(f))));
    g.globalAlpha = (1 - f) * .45; caja(x - a, y - 28, a * 2, 28, color);
    g.globalAlpha = 1 - f;
    for (let i = 0; i < 4; i++) caja(x - 6 + i * 4, y - 6 - ((f * 1.4 + i * .23) % 1) * 26, 1, 3, "#ffffff");
    anilloPx(x, y - 1, 5 + 12 * sale(f), 2 + 5 * sale(f), color, 1);
    g.globalAlpha = 1;
  });
}
// como se coloca el dibujo: corrimiento, estirado y giro
function pose(u) {
  const e = estado(u), p = { dx: 0, dy: 0, sx: 1, sy: 1, giro: 0 }, fase = (u.id % 17) * .7, dir = u.dir || 1;
  if (u.quieto < .09) {                                    // al caminar: rebota, se estira al subir y se inclina
    const b = Math.abs(Math.sin(u.pasos / 8.4 * Math.PI));
    p.dy = -b * 1.8; p.sy = 1 + (b - .5) * .09; p.sx = 1 - (b - .5) * .07; p.giro = dir * .06;
  } else {                                                 // quieto: respira
    const s = Math.sin(J.t * 2.6 + fase);
    p.sy = 1 + s * .035; p.sx = 1 - s * .022;
  }
  if (u.tAtq > 0) {                                        // golpe: toma impulso, se lanza y vuelve
    const f = corta((.36 - u.tAtq) / .36);
    let ax = dir, ay = 0;
    const o = u.pend && u.pend.o || u.o;
    if (o) { const d = Math.hypot(o.x - u.x, o.y - u.y) || 1; ax = (o.x - u.x) / d; ay = (o.y - u.y) / d; }
    let empuje, ancho;
    if (f < .3) { const k = sale(f / .3); empuje = -2.5 * k; ancho = -.1 * k; }
    else if (f < .55) { const k = sale((f - .3) / .25); empuje = -2.5 + 8.5 * k; ancho = -.1 + .26 * k; }
    else { const k = 1 - sale((f - .55) / .45); empuje = 6 * k; ancho = .16 * k; }
    p.dx += ax * empuje; p.dy += ay * empuje * .6; p.sx *= 1 + ancho; p.sy *= 1 - ancho * .8; p.giro += dir * empuje * .022;
  }
  if (u.golpe > 0) {                                       // lo golpean: se aplasta y retrocede
    const h = corta(u.golpe / .14);
    p.dx -= dir * 3 * h; p.sx *= 1 + .18 * h; p.sy *= 1 - .15 * h; p.giro -= dir * .1 * h;
  }
  if (u.stun > 0) p.giro += Math.sin(J.t * 11 + fase) * .11;
  const edad = J.t - e.nace;
  if (edad < .55) {                                        // llega cayendo y se asienta
    if (edad < .32) { const k = edad / .32; p.dy -= (1 - k * k) * 22; p.sy *= 1.18; p.sx *= .86; }
    else { const k = 1 - (edad - .32) / .23; p.sy *= 1 - .28 * k; p.sx *= 1 + .3 * k; }
  }
  return p;
}
// chispazo en el sitio del golpe
function choque(u, alto) {
  const e = estado(u), f = (J.t - e.choque) / .16;
  if (f < 0 || f >= 1) return;
  const x = u.x, y = u.y - alto;
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + (u.id % 6), r = 4 + 9 * sale(f);
    g.globalAlpha = 1 - f;
    for (let k = 0; k < 3; k++) caja(Math.round(x + Math.cos(a) * (r - k * 1.6)), Math.round(y + Math.sin(a) * (r - k * 1.6) * .8), 1, 1, k ? "#ffd060" : "#ffffff");
  }
  g.globalAlpha = 1;
}
// barra de vida con el rastro de lo que se acaba de perder
function barraVida(u, x, y, ancho, alto, color) {
  const e = estado(u);
  if (e.hpv > u.hp) caja(x, y, ancho * corta(e.hpv / u.max), alto, "#fff2d0");
  caja(x, y, ancho * corta(u.hp / u.max), alto, color);
}
// humo y fuego de los edificios danados
function danoEdificio(u, alto) {
  const falta = u.hp / u.max;
  if (falta > .6) return;
  const n = falta < .25 ? 7 : 4;
  for (let i = 0; i < n; i++) {
    const f = (J.t * .55 + i / n + u.id * .13) % 1, x = u.x - 8 + (i * 7 + u.id) % 17 + Math.sin(f * 6 + i) * 2;
    g.globalAlpha = .55 * (1 - f); discoPx(x, u.y - alto * .6 - f * 26, 1.5 + f * 3, 1.5 + f * 3, "#4a4a50"); g.globalAlpha = 1;
  }
  if (falta < .3) for (let i = 0; i < 4; i++) {
    const x = u.x - 9 + i * 6, h = 4 + Math.sin(J.t * 17 + i * 2.3) * 2.5, y = u.y - alto * .45 - (i % 2) * 7;
    caja(x - 1, y - h, 3, h, "#ff8c1e"); caja(x, y - h * .5, 1, h * .5, "#ffe678");
  }
}
// numeros que saltan: entran grandes y se asientan
function saltoTexto(s) {
  if (s.t0 === undefined) s.t0 = s.t;
  const edad = s.t0 - s.t;
  return edad < .08 ? .8 + 9 * edad * (/CRIT/.test(s.s) ? .9 : .55) : .8 + Math.max(0, .2 - edad) / .12 * (/CRIT/.test(s.s) ? .65 : .4);
}
