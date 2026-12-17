// Shattered Knight · ataques nuevos de jefe, zonas que duran (charcos, minas, láseres, pozos) y escudos (17-12-2026).
// Los ataques viejos siguen en sim.js (ejecutarAtaque). Aquí: meteoros, grieta, charcos, minas, laser, ondas, atrae, gancho, escudo, canaliza, torbellino, rayos.
// Una "zona" (J.zon) puede ser: kind 0 aviso + golpe, 1 charco que dura, 2 mina, 3 láser, 4 pozo de gravedad (del jugador), 5 vacío del jefe (jala y estalla).

const EFECTO_JUGADOR = { veneno: "lento", hielo: "lento", fuego: "quemar", sombra: "lento", sangre: null };

function zonaJefe(b, o) {
  const d = b.def;
  J.zon.push(Object.assign({ id: J.idc++, kind: 0, t: 0, warn: .9, de: 0, dano: d.dano * b.mdano, col: d.color, bid: b.id }, o));
}

// ------------------------------------------------------------ ataques nuevos (los llama ejecutarAtaque cuando no es uno de los viejos)
function ataqueNuevo(b, at, tg, sala, fase) {
  const d = b.def, k = 1 + .18 * fase, base = d.dano * b.mdano, jug = vivos();
  const cdf = x => x / (1 + .25 * fase);
  switch (at.t) {
    case "meteoros": {
      const n = Math.round(at.n * k);
      for (let i = 0; i < n; i++) {
        const p = jug[i % Math.max(1, jug.length)] || tg; if (!p) break;
        const x = p.x + (i % 3 === 0 ? (Math.random() - .5) * 18 : (Math.random() - .5) * 160), y = p.y + (i % 3 === 0 ? (Math.random() - .5) * 18 : (Math.random() - .5) * 120);
        if (bloqueado(x, y)) continue;
        zonaJefe(b, { x, y, r: at.rad, t: -i * .11, warn: 1.05, dano: base * 1.2, col: at.color, meteoro: 1, deja: at.fuego ? { efecto: "fuego", r: at.rad * .9, dur: 4.5, dano: base * .25 } : null });
      }
      sfx("chargeup", b.x, b.y); ev("shake", 0, 0, 2); b.cd = cdf(2.4); break; }
    case "grieta": {
      if (!tg) break;
      const a = ang(b, tg), n = at.n + fase;
      for (let i = 1; i <= n; i++) { const x = b.x + Math.cos(a) * (12 + i * at.rad * 1.5), y = b.y + Math.sin(a) * (12 + i * at.rad * 1.5); if (bloqueado(x, y)) break; zonaJefe(b, { x, y, r: at.rad, t: -i * .06, warn: .6, dano: base * 1.15, col: at.color }); }
      sfx("chargeup", b.x, b.y); ev("shake", 0, 0, 3); b.cd = cdf(1.9); break; }
    case "rayos": {
      const n = Math.round(at.n * k);
      for (let i = 0; i < n; i++) {
        const p = jug[i % Math.max(1, jug.length)] || tg; if (!p) break;
        const x = p.x + (i % 2 ? (Math.random() - .5) * 130 : (Math.random() - .5) * 14), y = p.y + (i % 2 ? (Math.random() - .5) * 100 : (Math.random() - .5) * 14);
        if (!bloqueado(x, y)) zonaJefe(b, { x, y, r: at.rad, t: -i * .09, warn: .6, dano: base * 1.2, col: at.color, rayo: 1 });
      }
      sfx("snd_lightning", b.x, b.y); b.cd = cdf(2); break; }
    case "charcos": {
      const n = at.n + fase;
      for (let i = 0; i < n; i++) {
        let x, y;
        if (i % 2 === 0 && jug.length) { const p = jug[(i >> 1) % jug.length]; x = p.x + (Math.random() - .5) * 36; y = p.y + (Math.random() - .5) * 36; }
        else { const a = Math.random() * TAU, r = 30 + Math.random() * 80; x = b.x + Math.cos(a) * r; y = b.y + Math.sin(a) * r; }
        if (!bloqueado(x, y)) zonaJefe(b, { kind: 1, x, y, r: at.rad, t: -i * .12, warn: .9, dur: at.dur, dano: base * .3, col: at.color, efecto: at.efecto });
      }
      sfx("chargeup", b.x, b.y); b.cd = cdf(2.2); break; }
    case "minas": {
      const n = at.n + fase;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, r = 45 + Math.random() * 95, c = jug.length && i % 2 === 0 ? jug[i % jug.length] : b;
        const x = c.x + Math.cos(a) * (c === b ? r : 30 + Math.random() * 40), y = c.y + Math.sin(a) * (c === b ? r : 30 + Math.random() * 40);
        if (!bloqueado(x, y)) zonaJefe(b, { kind: 2, x, y, r: at.rad, t: -i * .1, warn: 1.2, dur: at.dur, dano: base * 1.4, col: at.color });
      }
      sfx("trap", b.x, b.y); b.cd = cdf(2); break; }
    case "laser": {
      if (!tg) break;
      const a0 = ang(b, tg), n = at.n + (fase > 1 ? 1 : 0);
      for (let i = 0; i < n; i++) zonaJefe(b, { kind: 3, x: b.x, y: b.y, r: 4, ang: a0 + i / n * TAU, spin: at.spin * (1 + .15 * fase), len: 300, warn: at.warn, dur: at.dur, dano: base * .55, col: at.color });
      sfx("chargeup", b.x, b.y); b.cd = at.warn + at.dur + cdf(1.2); b.cast = null; b.fijo = at.warn + at.dur; break; }
    case "atrae": {
      zonaJefe(b, { kind: 5, x: b.x, y: b.y, r: at.rad, warn: at.dur, dano: base * 1.3, col: at.color, bid: b.id, est: at.estilo || (d.ataques.find(a => a.estilo) || {}).estilo || "orbe" });
      sfx("chargeup", b.x, b.y); b.cd = at.dur + cdf(1.6); b.fijo = at.dur; break; }
    case "gancho": {
      if (!tg) break;
      const dd = dist(b, tg), a = ang(tg, b), sp = 420, t = clamp((dd - 16) / sp, .08, .45);
      ev("cadena", b.x, b.y, Math.round(tg.x), Math.round(tg.y)); sfx("chains", b.x, b.y);
      tg.dash = { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t, soloMover: true }; danarJugador(tg, base * .9, b.x, b.y, "lento");
      ev("shake", 0, 0, 3); b.cd = cdf(1.6); break; }
    case "escudo": {
      b.escudoMax = b.escudo = b.hpMax * at.pct; b.escudoT = at.dur; ev("onda", b.x, b.y, 34, palIdx(at.color)); sfx("challenge", b.x, b.y); ev("msg", b.x, b.y - 24, "¡Escudo!"); b.cd = cdf(1.1); break; }
    case "canaliza": {
      b.cana = { t: at.dur, tot: at.dur, pct: at.pct, rec: 0, col: at.color, e: 0 }; sfx("evoke", b.x, b.y); b.cd = 0; break; }
    case "ondas": {
      b.ond = { n: at.n + (fase > 1 ? 1 : 0), e: 0, v: at.v, estilo: at.estilo, color: at.color, huecos: at.huecos || 2, a0: tg ? ang(b, tg) : 0 }; break; }
    case "torbellino": {
      b.torb = { t: at.dur * (1 + .12 * fase), e: 0, a: Math.random() * TAU, brazos: at.brazos + (fase > 1 ? 1 : 0), v: at.v, estilo: at.estilo, color: at.color }; sfx("hit_strong", b.x, b.y); break; }
  }
}

// ------------------------------------------------------------ cosas que corren aunque el jefe esté haciendo otra cosa (escudo, enfriamientos)
function jefeTick(b, dt) {
  if (b.escudoT > 0) { b.escudoT -= dt; if (b.escudoT <= 0 && b.escudo > 0) { b.escudo = 0; ev("onda", b.x, b.y, 22, palIdx(b.def.color)); } }
  if (b.fijo > 0) b.fijo -= dt;
}

// ------------------------------------------------------------ estados largos: ondas, torbellino, canalizar. Devuelve true si el jefe está ocupado.
function estadosJefe2(b, dt, tg, furia) {
  const d = b.def;
  if (b.ond) {
    const s = b.ond; s.e -= dt;
    if (s.e <= 0) {
      s.e = .62; s.n--; const nb = 30, off = s.a0 + (Math.random() - .5) * 1.4;
      for (let i = 0; i < nb; i++) {
        const a = i / nb * TAU; let gap = false;
        for (let h = 0; h < s.huecos; h++) { let da = a - (off + h * TAU / s.huecos); da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da))); if (da < .3) gap = true; }
        if (!gap) disparoEnemigo(b, a, s.v * (1 + .05 * b.fase), s.estilo, s.color, .75);
      }
      sfx("hit_magic", b.x, b.y); ev("onda", b.x, b.y, 26, palIdx(s.color)); ev("shake", 0, 0, 1);
      if (s.n <= 0) { b.ond = null; b.cd = 1.5 / furia; }
    }
    return true;
  }
  if (b.torb) {
    const s = b.torb; s.t -= dt; s.e -= dt; s.a += 5.5 * dt;
    if (s.e <= 0) { s.e = .09; for (let k = 0; k < s.brazos; k++) disparoEnemigo(b, s.a + k / s.brazos * TAU, s.v, s.estilo, s.color, .7); }
    if (tg) { const a = ang(b, tg), sp = Math.max(34, b.vel * 1.5); mover(b, Math.cos(a) * sp * dt, Math.sin(a) * sp * dt, b.r * .7); if (tg.x < b.x - 2) b.dirx = -1; else if (tg.x > b.x + 2) b.dirx = 1; }
    if (b.cdC > 0) { /* el contacto ya enfría solo */ } else for (const p of J.jug) if (!p.caido && dist(b, p) < b.r * .9 + 6) { danarJugador(p, d.dano * b.mdano * .7, b.x, b.y); b.cdC = .8; break; }
    if (s.t <= 0) { b.torb = null; b.cd = 1.4 / furia; }
    return true;
  }
  if (b.cana) {
    const s = b.cana; s.t -= dt; s.e -= dt;
    b.hp = Math.min(b.hpMax, b.hp + b.hpMax * s.pct / s.tot * dt);
    if (s.e <= 0) { s.e = .5; ev("onda", b.x, b.y, 16 + (s.tot - s.t) * 8, palIdx(s.col)); sfx("gold", b.x, b.y, .3); }
    b.aviso = s.t; b.avisoMax = s.tot;
    if (s.t <= 0) { b.cana = null; b.cd = 1.2 / furia; }
    return true;
  }
  if (b.fijo > 0) return false;
  return false;
}
function interrumpirCanal(b) {
  if (!b.cana) return; b.cana = null; b.cd = 1.2; b.stun = .6; ev("msg", b.x, b.y - 24, "¡Interrumpido!"); ev("onda", b.x, b.y, 30, 0); ev("shake", 0, 0, 4); sfx("hit_strong", b.x, b.y);
}

// ------------------------------------------------------------ zonas de aviso y las que duran
function distSeg(px, py, x, y, a, len) {
  const dx = Math.cos(a), dy = Math.sin(a), t = clamp((px - x) * dx + (py - y) * dy, 0, len), qx = x + dx * t, qy = y + dy * t;
  return Math.hypot(px - qx, py - qy);
}
function zonaExplota(z, mult) {
  z.fin = true; z.dur = Math.max(0, z.t - z.warn); ev("boom", z.x, z.y, z.r); sfx("blast", z.x, z.y); ev("shake", 0, 0, 3);
  if (z.de) { const p = J.jug.find(q => q.id === z.dueno); for (const e of J.en) if (!e.muerto && e.nace <= 0 && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) danarEnemigo(e, z.dano * (mult || 1), p, false, "quemar"); }
  else for (const p of J.jug) if (!p.caido && Math.hypot(p.x - z.x, p.y - z.y) < z.r + 3) danarJugador(p, z.dano * (mult || 1), z.x, z.y);
}
function actualizarZonas(dt) {
  for (const z of J.zon) {
    z.t += dt;
    const kind = z.kind || 0;
    if (kind === 0) {
      if (z.t >= z.warn && !z.hecha) {
        z.hecha = true; ev("boom", z.x, z.y, z.r); sfx(z.rayo ? "snd_lightning" : z.meteoro ? "blast" : "debris", z.x, z.y); ev("shake", 0, 0, 2);
        if (z.rayo) ev("rayoCielo", z.x, z.y, z.r);
        if (z.de) { const p = J.jug.find(q => q.id === z.dueno); for (const e of J.en) if (!e.muerto && e.nace <= 0 && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) danarEnemigo(e, z.dano, p, false, z.rayo ? null : "quemar"); }
        else for (const p of J.jug) if (!p.caido && Math.hypot(p.x - z.x, p.y - z.y) < z.r + 3) danarJugador(p, z.dano, z.x, z.y);
        if (z.deja) J.zon.push({ id: J.idc++, kind: 1, x: z.x, y: z.y, r: z.deja.r, t: 0, warn: .05, dur: z.deja.dur, dano: z.deja.dano, col: z.col, efecto: z.deja.efecto, de: z.de, dueno: z.dueno, bid: z.bid });
      }
    } else if (kind === 1) {                           // charco: daña cada medio segundo a quien lo pisa
      if (z.t >= z.warn && !z.hecha) { z.hecha = true; sfx("puff", z.x, z.y, .5); }
      if (z.hecha && z.t < z.warn + z.dur) {
        z.tick = (z.tick || 0) - dt;
        if (z.tick <= 0) {
          z.tick = .5;
          if (z.de) { const p = J.jug.find(q => q.id === z.dueno); for (const e of J.en) if (!e.muerto && e.nace <= 0 && Math.hypot(e.x - z.x, e.y - z.y) < z.r + e.r) danarEnemigo(e, z.dano, p, false, z.efecto === "fuego" ? "quemar" : null); }
          else for (const p of J.jug) if (!p.caido && Math.hypot(p.x - z.x, p.y - z.y) < z.r) danarJugador(p, z.dano, z.x, z.y, EFECTO_JUGADOR[z.efecto] || undefined);
        }
      }
    } else if (kind === 2) {                           // mina: se arma y estalla cuando alguien se acerca (o al acabarse el tiempo)
      if (z.t >= z.warn && !z.fin) {
        let pisada = false;
        if (z.de) { for (const e of J.en) if (!e.muerto && e.nace <= 0 && Math.hypot(e.x - z.x, e.y - z.y) < z.r * .7 + e.r) pisada = true; }
        else for (const p of J.jug) if (!p.caido && Math.hypot(p.x - z.x, p.y - z.y) < z.r * .8) pisada = true;
        if (pisada || z.t >= z.warn + z.dur) zonaExplota(z, 1);
      }
    } else if (kind === 3) {                           // láser: gira y quema todo lo que toca
      if (z.t >= z.warn && z.t < z.warn + z.dur) {
        const a = z.ang + z.spin * (z.t - z.warn); z.tick = (z.tick || 0) - dt; if (!z.hecha) { z.hecha = true; sfx("ray", z.x, z.y); }
        if (z.tick <= 0) { z.tick = .12; for (const p of J.jug) if (!p.caido && distSeg(p.x, p.y, z.x, z.y, a, z.len) < 5) danarJugador(p, z.dano, z.x, z.y); }
      }
    } else if (kind === 4) {                           // pozo de gravedad del jugador: atrae y estalla
      if (z.t >= 0 && z.t < z.warn) for (const e of J.en) { if (e.muerto || e.nace > 0) continue; const dd = Math.hypot(z.x - e.x, z.y - e.y); if (dd < z.r && dd > 2) { const f = (e.jefe ? 22 : 95) * dt; mover(e, (z.x - e.x) / dd * f, (z.y - e.y) / dd * f, e.r * .7); } }
      if (z.t >= z.warn && !z.fin) zonaExplota(z, 1);
    } else if (kind === 5) {                           // vacío del jefe: jala a los jugadores y estalla en anillo
      if (z.t >= 0 && z.t < z.warn) for (const p of J.jug) { if (p.caido) continue; const dd = Math.hypot(z.x - p.x, z.y - p.y); if (dd < z.r && dd > 4) { const f = 64 * dt; mover(p, (z.x - p.x) / dd * f, (z.y - p.y) / dd * f, 4); } }
      if (z.t >= z.warn && !z.fin) {
        z.fin = true; z.dur = 0; ev("boom", z.x, z.y, z.r * .55); ev("onda", z.x, z.y, z.r * .8, palIdx(z.col)); sfx("blast", z.x, z.y); ev("shake", 0, 0, 5);
        for (const p of J.jug) if (!p.caido && Math.hypot(p.x - z.x, p.y - z.y) < z.r * .45) danarJugador(p, z.dano, z.x, z.y);
        const b = J.en.find(e => e.id === z.bid && !e.muerto);
        if (b) { const n = 18; for (let i = 0; i < n; i++) disparoEnemigo(b, i / n * TAU, 95, z.est, z.col, .7); }
      }
    }
  }
  J.zon = J.zon.filter(z => {
    const kind = z.kind || 0;
    if (kind === 0) return !z.hecha || z.t < z.warn + .35;
    if (kind === 2 || kind === 4 || kind === 5) return !z.fin || z.t < z.warn + (z.dur || 0) + .35;
    return z.t < z.warn + (z.dur || 0) + .35;
  });
}

// ------------------------------------------------------------ escudo de jefe: lo llama danarEnemigo con el daño ya calculado; devuelve el daño que pasa
function absorberEscudo(e, d) {
  const m = J.rompeMult || 1, dd = d * m, a = Math.min(e.escudo, dd);
  e.escudo -= a; e.flash = .08; ev("golpe", e.x, e.y, 0, 0); sfx("hit_parry", e.x, e.y, .7);
  if (e.escudo <= 0) { e.escudo = 0; e.escudoT = 0; e.stun = .5; ev("onda", e.x, e.y, 36, 0); ev("shake", 0, 0, 5); sfx("shatter", e.x, e.y); ev("msg", e.x, e.y - 24, "¡Escudo roto!"); }
  return (dd - a) / m;
}
