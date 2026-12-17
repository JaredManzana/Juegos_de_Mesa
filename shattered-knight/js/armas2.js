// Shattered Knight · mecánicas de las armas nuevas (17-12-2026): remates, robo de vida, combos, láser, rayos, minas, bumerán, arpón, granadas, pozo de gravedad...
const NO_MUERTOS = new Set(["skeleton", "undead", "ghoul", "wraith", "mummy", "skullshaman", "necromancer", "skeletonking", "bossnecro", "deathknight", "dreadknight", "warlock"]);

// un golpe cuerpo a cuerpo: barre a los enemigos del arco y aplica lo que tenga el arma
function golpeMelee(p, st, a, d, crit, fuerte) {
  let pego = false;
  J.rompeMult = st.rompe || 1; J.ejecutaMin = st.ejecuta || 0;
  for (const e of J.en) {
    if (e.muerto || e.nace > 0) continue;
    const dd = dist(p, e); if (dd > st.alc + e.r) continue;
    let da = Math.atan2(e.y - p.y, e.x - p.x) - a; da = Math.abs(Math.atan2(Math.sin(da), Math.cos(da)));
    if (!(da < st.arco / 2 || dd < e.r + 6)) continue;
    let dm = d;
    if (st.bendito && NO_MUERTOS.has(e.tipo)) { dm *= st.bendito; ev("chispa", e.x, e.y, palIdx("#ffffff")); }
    if (st.punta && dd > st.alc * .72) { dm *= st.punta; ev("chispa", e.x, e.y, palIdx("#ffe070")); }
    if (st.ejecuta && e.jefe && e.hp / e.hpMax < .2) dm *= 1.5;
    const antes = e.hp;
    danarEnemigo(e, dm, p, crit, st.efecto || (p.mods.quema && Math.random() < p.mods.quema ? "quemar" : null));
    if (st.robo && !p.caido) { const c = Math.min(6, Math.max(1, Math.round(Math.min(antes, dm) * st.robo))); if (p.hp < p.hpMax) { p.hp = Math.min(p.hpMax, p.hp + c); ev("num", p.x, p.y - 12, c, 3); } }
    if (!e.jefe) {
      if (st.jala) { const q = ang(e, p); e.kx = Math.cos(q) * 210; e.ky = Math.sin(q) * 210; }
      else { const f = st.embiste ? 210 : 90; e.kx = Math.cos(a) * f; e.ky = Math.sin(a) * f; }
      if (st.embiste) e.stun = Math.max(e.stun || 0, .7);
    } else if (st.embiste) e.stun = Math.max(e.stun || 0, .25);
    if (fuerte) { e.stun = Math.max(e.stun || 0, e.jefe ? .3 : 1); if (!e.jefe) { e.kx = Math.cos(a) * 240; e.ky = Math.sin(a) * 240; } }
    if (!pego) { pego = true; sfx(st.sfx, e.x, e.y); }
    p.en = Math.min(p.enMax, p.en + 1.5);
    if (crit || st.dano >= 36) J.hs = Math.max(J.hs || 0, crit ? .07 : .05);
  }
  J.rompeMult = 1; J.ejecutaMin = 0;
}

// armas a distancia que no son una bala normal: láser (haz), báculo de tormenta (rayos del cielo) y minas
function armaEspecial(p, st, a, obj, critP) {
  const crit = Math.random() < critP; p.critSig = false;
  const d = statsActual(p).danoFinal * (crit ? 2 : 1);
  if (st.laser) {
    const x0 = p.x + Math.cos(a) * 6, y0 = p.y + Math.sin(a) * 6 - 2, max = st.alc * (1 + p.mods.alcance); let L = 0;
    while (L < max && !bloqueado(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L)) L += 3;
    const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L;
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && distSeg(e.x, e.y, x0, y0, a, L) < e.r + 3) { danarEnemigo(e, d, p, crit, null); ev("chispa", e.x, e.y, palIdx("#ff5070")); }
    for (const o of J.prop) if (o.k === "barril" && !o.muerto && distSeg(o.x, o.y, x0, y0, a, L) < 7) romperBarril(o, p);
    ev("haz", x0, y0, Math.round(x1), Math.round(y1)); sfx(st.sfx, p.x, p.y); p.vx -= Math.cos(a) * 30; p.vy -= Math.sin(a) * 30; return;
  }
  if (st.tormenta) {
    const c = obj ? { x: obj.x, y: obj.y } : { x: p.x + Math.cos(a) * 90, y: p.y + Math.sin(a) * 90 };
    const bajas = J.en.filter(e => !e.muerto && e.nace <= 0 && dist(c, e) < 70);
    for (let i = 0; i < st.tormenta.n; i++) {
      const o = bajas.length && i > 0 ? bajas[(i - 1) % bajas.length] : null, x = (o ? o.x : c.x) + (o ? 0 : (i ? (Math.random() - .5) * 50 : 0)), y = (o ? o.y : c.y) + (o ? 0 : (i ? (Math.random() - .5) * 40 : 0));
      J.zon.push({ id: J.idc++, kind: 0, x, y, r: st.tormenta.r, t: -i * .12, warn: .5, dano: d, de: 1, dueno: p.id, col: "#fff070", rayo: 1 });
    }
    sfx("chargeup", p.x, p.y); return;
  }
  if (st.mina) {
    J.zon.push({ id: J.idc++, kind: 2, x: p.x, y: p.y + 4, r: st.mina.r, t: 0, warn: .8, dur: st.mina.dur, dano: d * 1.6, de: 1, dueno: p.id, col: "#ff9a30" });
    sfx(st.sfx, p.x, p.y); ev("puff", p.x, p.y + 4, 0);
  }
}

// lo que pasa cuando una bala llega al final (choca o se acaba): explosión, charco de fuego, aturdimiento, pozo de gravedad
function finBala(b) {
  const p = J.jug.find(q => q.id === b.dueno), f = b.fin;
  if (b.expl) explosion(b.x, b.y, b.expl, b.dano * .8, p, true);
  if (!f || !b.de) return;
  if (f.charco) { ev("boom", b.x, b.y, 12); sfx("burning", b.x, b.y); J.zon.push({ id: J.idc++, kind: 1, x: b.x, y: b.y, r: f.charco.r, t: 0, warn: .05, dur: f.charco.dur, dano: f.charco.dano * (b.mdm || 1), de: 1, dueno: b.dueno, col: "#ff6a20", efecto: f.charco.efecto }); }
  if (f.aturde) {
    ev("onda", b.x, b.y, f.aturde.r, palIdx("#ffe070")); ev("boom", b.x, b.y, f.aturde.r * .5); sfx("snd_explosion", b.x, b.y, .6);
    for (const e of J.en) if (!e.muerto && e.nace <= 0 && Math.hypot(e.x - b.x, e.y - b.y) < f.aturde.r + e.r) { danarEnemigo(e, b.dano, p, false); e.stun = Math.max(e.stun || 0, e.jefe ? .6 : f.aturde.t); e.lento = 2.5; }
    for (const q of J.bal) if (!q.de && Math.hypot(q.x - b.x, q.y - b.y) < f.aturde.r + 10) q.muerta = true;
  }
  if (f.pozo) { sfx("ghost", b.x, b.y); J.zon.push({ id: J.idc++, kind: 4, x: b.x, y: b.y, r: f.pozo.r, t: 0, warn: f.pozo.dur, dur: 0, dano: f.pozo.dano * (b.mdm || 1), de: 1, dueno: b.dueno, col: "#9060d0" }); }
}
function volverBala(b) {
  b.volvio = 1; b.vida = 3; b.golp = []; b.perf = Math.max(b.perf, 2); ev("chispa", b.x, b.y, palIdx(b.col)); sfx("hit_parry", b.x, b.y, .3);
}
// varita de cadena: el rayo salta a los enemigos más cercanos
function cadenaRayo(b, e0, p) {
  const hit = new Set([e0.id]); let cur = e0, saltos = b.salta, dmg = b.dano * .75;
  for (let i = 0; i < saltos; i++) {
    let m = null, md = 78; for (const e of J.en) { if (e.muerto || e.nace > 0 || hit.has(e.id)) continue; const dd = Math.hypot(e.x - cur.x, e.y - cur.y); if (dd < md) { md = dd; m = e; } }
    if (!m) break; hit.add(m.id); ev("rayo", Math.round(cur.x), Math.round(cur.y), Math.round(m.x), Math.round(m.y)); danarEnemigo(m, dmg, p, false); m.stun = Math.max(m.stun || 0, m.jefe ? 0 : .35); sfx("snd_lightning", m.x, m.y, .5); cur = m; dmg *= .88;
  }
  b.salta = 0; b.golp.push(...hit);
}
// arpón: el enemigo vuela hacia ti (a los jefes no los mueve, pero los frena)
function arrastrar(e, p) {
  if (!p) return;
  if (e.jefe) { e.lento = Math.max(e.lento || 0, 1.8); return; }
  const q = ang(e, p); e.kx = Math.cos(q) * 420; e.ky = Math.sin(q) * 420; e.stun = Math.max(e.stun || 0, .6); ev("cadena", Math.round(p.x), Math.round(p.y), Math.round(e.x), Math.round(e.y));
}
