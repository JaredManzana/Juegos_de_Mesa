/* Minijuegos con una mascota: el motor y cuatro de ellos (bayas, barriles, baile y baño). Pesca, paseo y cocina están en refugio-juegos-nuevos.js.
   Dibujan en un lienzo de píxeles grandes con los mismos sprites del refugio. Ninguno tiene límite de tiempo:
   los de habilidad acaban a los 3 fallos (J.vidas) y guardan récord; los tranquilos (J.calma) siguen hasta que el jugador se va.
   Juegos.corre(cual, criatura, HO, hoja, caja, avisa, fin, extra): avisa({pts, vidas, dicho}) en cada cuadro; fin(nota de 0 a 1, puntos). */
const Juegos = (() => {
  const az = (a, b) => a + Math.random() * (b - a), uno_ = l => l[Math.random() * l.length | 0], TAU = Math.PI * 2, tope = (a, v, b) => Math.max(a, Math.min(b, v));
  const COL = ['#e0503e', '#4a9ae0', '#e8b030', '#58b04a'], FLE = [[-1, 0], [0, -1], [0, 1], [1, 0]];
  // lo que cada especie hace distinto en cada juego (la frase sale antes de empezar)
  const DON = {
    'rata-albina': { bayas: 'Corre más que nadie.', paseo: 'Puede saltar otra vez en el aire.', pesca: 'Huele los peces raros: brillan bajo el agua.' },
    cangrejo: { bayas: 'Su caparazón aguanta un golpe más.', paseo: 'Su caparazón aguanta un golpe más.', pesca: 'Sujeta el sedal con la tenaza: se rompe menos.' },
    murcielago: { bayas: 'Sus alas frenan las bayas.', paseo: 'Mantén el toque y planea.', pesca: 'Oye al pez: tienes más tiempo para tirar.' },
    slime: { bayas: 'Las bayas se le pegan desde más lejos.', paseo: 'Las semillas se le pegan desde más lejos.', pesca: 'A los peces les da curiosidad: pican antes.' },
    'gnoll-explorador': { bayas: 'Encuentra más bayas doradas.', paseo: 'Encuentra más semillas doradas.', pesca: 'Encuentra más cofres.' }
  };
  const LISTA = {
    bayas: { n: 'Lluvia de bayas', que: 'Llévala con el dedo. Bayas sí, setas moradas no.', vidas: 3,
      ini(e) { e.x = e.W / 2; e.c = []; e.prox = .6; e.mal = 0; e.come = 0; e.racha = 0; e.lluvia = 0; e.sigL = 18; e.con = null; e.sigC = 9; e.suelo = []; },
      paso(e, dt) {
        const d = e.don, v = (d === 'rata-albina' ? 270 : 200) * dt, ini = e.x; e.come -= dt;
        if (e.mal > 0) e.mal -= dt; else { const q = e.tec[0] ? e.x + e.tec[0] * 60 : e.P.hay ? e.P.x : e.x, k = q - e.x; e.anda = Math.abs(k) > 2; if (e.anda && d !== 'cangrejo') e.dir = Math.sign(k); e.x = tope(16, e.x + tope(-v, k, v), e.W - 16); }
        // cada rato, un aguacero dorado
        if (e.lluvia > 0) { e.lluvia -= dt; if (e.lluvia <= 0) e.dicho = ''; } else if ((e.sigL -= dt) <= 0) { e.sigL = 24; e.lluvia = 4.5; e.dicho = '¡Lluvia dorada!'; e.son('sticker-bien', .8); e.emo('nota', 2); }
        if ((e.prox -= dt) <= 0) { const n = e.lluvia > 0; e.prox = n ? .24 : Math.max(.36, .95 - e.t * .009); const r = Math.random(), oro = n || r > (d === 'gnoll-explorador' ? .84 : .93); e.c.push({ k: !n && r < Math.min(.42, .16 + e.t * .003) ? 'seta' : oro ? 'oro' : 'baya', x: az(18, e.W - 18), y: -12, v: e.H / Math.max(1.25, az(2.3, 2.9) - e.t * .008), f: az(0, TAU) }); }
        const al = d === 'slime' ? 27 : 19;
        for (const o of [...e.c]) {
          const bueno = o.k !== 'seta'; o.y += o.v * dt * (d === 'murcielago' && bueno ? .78 : 1); o.x += Math.sin(e.t * 2 + o.f) * 9 * dt; if (d === 'slime' && bueno && o.y > e.S - 60 && Math.abs(o.x - e.x) < 34) o.x += Math.sign(e.x - o.x) * 60 * dt;
          if (Math.abs(o.x - e.x) < (bueno ? al : 14) && o.y > e.S - 30 && o.y < e.S && !(o.k === 'seta' && e.mal > 0)) {
            e.c.splice(e.c.indexOf(o), 1);
            if (!bueno) { e.mal = .9; e.racha = 0; e.son('baba-duele', .6); e.chispa(o.x, o.y, ['#b070ff', '#5a2a8a'], 14); e.golpe(); }
            else { e.racha++; e.pts += o.k === 'oro' ? 3 : 1; e.come = .25; e.son(o.k === 'oro' ? 'oro' : 'tic', .6); e.chispa(o.x, o.y, o.k === 'oro' ? ['#ffe44a', '#fff'] : ['#ff6a6a', '#fff'], 8); if (e.racha % 12 === 0) { e.emo('cora', 1.4); e.bota(); e.voz(); e.pts += 3; e.sube('+3', e.x, e.S - 44); } }
          } else if (o.y > e.S + 6) { e.c.splice(e.c.indexOf(o), 1); if (bueno) e.suelo.push({ x: o.x, k: o.k, t: 9 }); }
        }
        // lo que cae al suelo se lo lleva un conejo
        e.suelo = e.suelo.filter(o => (o.t -= dt) > 0).slice(-5);
        if (!e.con && (e.sigC -= dt) <= 0 && e.suelo.length) e.con = { x: Math.random() < .5 ? -14 : e.W + 14, lleno: 0 };
        if (e.con) { const c = e.con, m = !c.lleno && e.suelo.reduce((a, o) => !a || Math.abs(o.x - c.x) < Math.abs(a.x - c.x) ? o : a, null), q = m ? m.x : c.x < e.W / 2 ? -40 : e.W + 40; c.dir = Math.sign(q - c.x) || 1; if (c.come > 0) c.come -= dt; else c.x += c.dir * 62 * dt; if (m && Math.abs(m.x - c.x) < 4) { e.suelo.splice(e.suelo.indexOf(m), 1); c.lleno = 1; c.come = .7; } if (c.x < -20 || c.x > e.W + 20) { e.con = null; e.sigC = az(7, 14); } }
      },
      pinta(e, g) {
        for (const o of e.suelo) { g.globalAlpha = Math.min(1, o.t); e.dib(e.HO.baya, 0, 0, 9, 11, o.x, e.S + 11); g.globalAlpha = 1; }
        if (e.con) { const c = e.con, i = c.come > 0 ? 0 : 2 + (e.t * 9 | 0) % 5; e.pza('conejo' + i, c.x, e.S + 14, 2, -c.dir); }
        e.sombra(e.x, e.S); e.bicho(e.x, e.S, { an: e.come > 0 ? 'atacar' : e.anda && !(e.mal > 0) ? 'caminar' : 'reposo', dir: e.dir, rot: e.mal > 0 ? Math.sin(e.t * 40) * .15 : 0 });
        for (const o of e.c) { if (o.k === 'oro') { g.fillStyle = '#ffe44a55'; g.beginPath(); g.arc(Math.round(o.x), Math.round(o.y - 11), 14 + Math.sin(e.t * 9) * 2, 0, TAU); g.fill(); } if (o.k === 'seta') e.pza('setaM', o.x, o.y); else e.dib(o.k === 'oro' ? e.HO.oro : e.HO.baya, 0, 0, 9, 11, o.x, o.y); }
      }, nota: e => e.pts / 40 },

    barriles: { n: '¿Dónde está?', que: 'Se esconde en un barril. No la pierdas de vista.', vidas: 3,
      ini(e) { e.ro = 0; e.nb = 0; this.ronda(e); },
      ronda(e) {
        const n = e.ro < 4 ? 3 : e.ro < 9 ? 4 : 5; if (n !== e.nb) { e.nb = n; e.sep = Math.min(84, (e.W - 26) / n); e.q = Array.from({ length: n }, (_, i) => ({ i, x: 0, y: 0 })); }
        e.q.forEach((q, i) => { q.i = i; q.y = 0; q.otro = null; }); e.den = uno_(e.q); e.f = 'mete'; e.k = 0; e.va = null; e.faltan = Math.min(14, 3 + e.ro); e.vel = Math.max(.2, .5 - e.ro * .03); e.dicho = '';
        const l = ['rana', 'conejo', 'buho', 'caracol']; e.q.forEach(q => { if (q !== e.den) q.otro = Math.random() < .6 ? uno_(l) : null; });   // los otros barriles también tienen inquilinos
      }, X: (e, i) => e.W / 2 + (i - (e.nb - 1) / 2) * e.sep,
      paso(e, dt) {
        e.k += dt; const X = i => this.X(e, i); e.q.forEach(q => { if (!e.va || (q !== e.va[0] && q !== e.va[1])) { q.x = X(q.i); q.y = 0; } });
        if (e.f === 'mete') { if (e.k > 1.5) { e.f = 'gira'; e.k = 0; e.son('piedra-ataca', .4); } }
        else if (e.f === 'gira') {
          if (!e.va) { if (!e.faltan) { e.f = 'elige'; e.k = 0; e.dicho = '¿Dónde está?'; return; } e.faltan--; const a = uno_(e.q), b = uno_(e.q.filter(q => q !== a)); e.va = [a, b]; e.k = 0; e.son('paso', .5); }
          const p = Math.min(1, e.k / e.vel), s = p * p * (3 - 2 * p), [a, b] = e.va; a.x = X(a.i) + (X(b.i) - X(a.i)) * s; b.x = X(b.i) + (X(a.i) - X(b.i)) * s; a.y = -Math.sin(p * Math.PI) * 13; b.y = Math.sin(p * Math.PI) * 13; if (p === 1) { [a.i, b.i] = [b.i, a.i]; e.va = null; }
        } else if (e.f === 'elige') {
          let s = null; if (e.P.toque) s = e.q.find(q => Math.abs(q.x - e.P.x) < e.sep / 2 && Math.abs(e.P.y - e.S + 14) < 44); const n = e.tec[2]; if (n >= 1 && n <= e.nb) s = e.q.find(q => q.i === n - 1);
          if (s) { e.eleg = s; e.ok = s === e.den; e.f = 've'; e.k = 0; if (e.ok) { e.pts++; e.son('logro', .6); e.voz(); e.emo('cora', 1.5); e.chispa(s.x, e.S - 20, ['#ffe44a', '#fff', '#ff9ab0'], 22); e.dicho = uno_(['¡Lo encontraste!', '¡Ahí estaba!', '¡Te vio venir!']); } else { e.son('carta-soltar', .6); e.dicho = s.otro ? { rana: 'Una rana. No le gustó la visita.', conejo: 'Un conejo. Ya vivía ahí.', buho: 'Un búho. Estaba dormido.', caracol: 'Un caracol. Llegó primero.' }[s.otro] : 'Vacío…'; e.emo('nota', 1.4); } }
        } else if (e.k > 1.7) { if (!e.ok) { e.golpe(1); if (e.vidas <= 0) return; } else e.ro++; this.ronda(e); }
      },
      pinta(e, g) {
        const f = e.f, d = e.den; for (const q of [...e.q].sort((a, b) => a.y - b.y)) {
          const sal = f === 've' && (q === e.eleg || q === d) ? Math.min(1, e.k * 4) : 0; e.sombra(q.x, e.S + 4 + q.y, 13);
          if (q === d && sal) e.bicho(q.x, e.S - 24 * sal - Math.abs(Math.sin(e.k * 7)) * 7, {});
          if (q !== d && sal && q.otro) e.pza(q.otro + '0', q.x, e.S - 12 * sal, 2);
          e.pza('barril', q.x + (sal && q !== d ? Math.sin(e.k * 30) * 2 * (e.k < .4) : f === 'elige' && q === d && e.k % 3 < .25 && e.ro < 2 ? Math.sin(e.k * 50) : 0), e.S + 4 + q.y);   // al principio se le escapa un temblor
        }
        if (f === 'mete') { const p = Math.min(1, e.k / 1.1), alto = e.S - 30 - Math.sin(Math.min(1, p * 1.2) * Math.PI) * 30 + Math.max(0, p - .7) * 90; if (p < 1) e.recorta(e.S - 22, () => e.bicho(d.x, alto, {})); }
      }, nota: e => e.pts / 8 },

    baile: { n: 'Sigue el baile', que: 'Mira sus pasos y repítelos con las flechas.', vidas: 3,
      ini(e) { e.sec = []; e.ro = 0; e.pad = -1; e.salto = 0; e.dx = e.dy = 0; e.pub = []; this.ronda(e); },
      ronda(e, otra) { if (!otra) while (e.sec.length < 2 + e.ro) e.sec.push(Math.random() * 4 | 0); e.f = 'mira'; e.k = -.6; e.i = 0; e.dicho = ''; },
      hace(e, d) { e.pad = d; e.apaga = .3; [e.dx, e.dy] = FLE[d]; e.salto = 1; e.son('nota' + d, .8); e.notas = (e.notas || 0) + 1; e.sube('♪', e.W / 2 + e.dx * 26, e.S - 50, COL[d]); },
      cajas(e) { const l = Math.min(44, e.W / 4.6), y = Math.min(e.H - l - 6, e.S + 14); return FLE.map((_, i) => [e.W / 2 + (i - 2) * (l + 4) + 2, y, l]); },
      paso(e, dt) {
        e.k += dt; e.salto = Math.max(0, e.salto - dt * 3); e.pub.forEach(p => { p.x += (p.q - p.x) * Math.min(1, dt * 2.5); }); if (e.pad >= 0 && (e.apaga -= dt) <= 0) e.pad = -1;
        if (e.f === 'mira') { const cada = Math.max(.3, .62 - e.ro * .035); if (e.k >= cada || (e.i === 0 && e.k >= 0)) { if (e.i < e.sec.length) { this.hace(e, e.sec[e.i++]); e.k = e.i === 1 ? .001 : 0; } else { e.f = 'toca'; e.i = 0; e.dicho = '¡Tu turno!'; } } }
        else if (e.f === 'toca') {
          let d = -1; if (e.P.toque) d = this.cajas(e).findIndex(([x, y, l]) => e.P.x >= x - 2 && e.P.x <= x + l + 2 && e.P.y >= y - 4 && e.P.y <= y + l + 4); if (e.tec[1]) d = FLE.findIndex(f => f.join() === e.tec[1]); if (d < 0) return; this.hace(e, d);
          if (d !== e.sec[e.i]) { e.f = 'mal'; e.k = 0; e.emo('int', 1.2); e.son('sticker-uy', .6); e.dicho = 'Casi. Míralo otra vez.'; return; }
          if (++e.i === e.sec.length) { e.pts++; e.ro++; e.f = 'bien'; e.k = 0; e.voz(); e.son('sticker-bien', .7); e.emo('cora', 1.2); e.chispa(e.W / 2, e.S - 30, ['#ffe44a', '#ff9ab0', '#6fd0ff'], 24);
            // cada baile bien hecho trae a alguien a mirar
            const l = ['conejo', 'rana', 'buho', 'caracol', 'conejo', 'rana'], n = e.pub.length; if (n < l.length) { const lado = n % 2 ? 1 : -1; e.pub.push({ k: l[n], x: lado < 0 ? -20 : e.W + 20, q: e.W / 2 + lado * (52 + (n >> 1) * 26), y: (n >> 1) % 2 * -9, lado }); e.dicho = ['¡Vino un conejo a mirar!', '¡Una rana se une!', '¡Hasta el búho baila!', '¡El caracol llegó!', '¡Hay fiesta!', '¡Todos bailan!'][n]; } else e.dicho = '¡Otra, otra!'; }
        } else if (e.k > 1.1) { if (e.f === 'mal') { e.golpe(1); if (e.vidas > 0) this.ronda(e, 1); } else this.ronda(e); }
      },
      pinta(e, g) {
        const s = Math.sin(e.salto * Math.PI), f = e.f === 'bien', X = e.W / 2, luz = e.pad >= 0 ? COL[e.pad] : '#ffe9a0';
        g.globalAlpha = e.pad >= 0 ? .3 : .14; g.fillStyle = luz; g.beginPath(); g.moveTo(X - 10, 0); g.lineTo(X + 10, 0); g.lineTo(X + 58, e.S + 4); g.lineTo(X - 58, e.S + 4); g.fill(); g.globalAlpha = 1;
        for (let x = e.W / 2 % 80 - 80; x < e.W + 40; x += 80) { e.dib(e.HO.pz, ...ATLAS.farolillos, x + 20, 40); e.dib(e.HO.pz, ...ATLAS.banderines, x + 62, 38); }
        for (const p of e.pub) { const b = Math.max(s, f ? Math.abs(Math.sin(e.k * 9)) : 0); e.sombra(p.x, e.S + p.y, 9); e.pza(p.k + '0', p.x, e.S + p.y - b * 8, 2, p.lado); }
        e.sombra(X + e.dx * s * 20, e.S, 18); e.bicho(X + e.dx * s * 20, e.S - s * (e.dy < 0 ? 26 : e.dy > 0 ? 2 : 10) - (f ? Math.abs(Math.sin(e.k * 9)) * 10 : 0), { esc: 3, dir: e.dx || 1, ap: e.dy > 0 ? 1 - s * .3 : 1, rot: f ? 0 : e.dx * s * .2 });
        this.cajas(e).forEach(([x, y, l], i) => { const on = e.pad === i; x = Math.round(x); y = Math.round(y); l = Math.round(l); g.fillStyle = '#1a0f09'; g.fillRect(x - 2, y - 2, l + 4, l + 4); g.fillStyle = COL[i]; g.globalAlpha = on ? 1 : e.f === 'toca' ? .8 : .4; g.fillRect(x, y, l, l); g.globalAlpha = 1; if (on) { g.fillStyle = '#ffffff66'; g.fillRect(x, y, l, l); } e.flecha(x + l / 2, y + l / 2, i, Math.round(l / 5)); });
        if (e.f !== 'mal') { const n = e.sec.length, w = Math.min(9, (e.W - 20) / n); for (let i = 0; i < n; i++) { g.fillStyle = i < e.i ? '#ffe44a' : '#0009'; g.fillRect(Math.round(X - n * w / 2 + i * w), Math.round(e.S + 6), Math.ceil(w) - 2, 4); } }   // cuántos pasos lleva
      }, nota: e => e.pts / 7 },

    bano: { n: 'Hora del baño', que: 'Quítale el barro, enjabónala y enjuágala.', calma: true, agua: true, natural: true,
      ini(e) {
        const f = e.f, h = e.h, k = f.a.reposo.c[0], por = Math.floor(h.w / f.w), sx = k % por * f.w, sy = Math.floor(k / por) * f.h, op = []; e.esc = Math.max(3, Math.floor(Math.min(e.H * .5, e.W * .55) / f.h)); for (let y = 1; y < f.h - 1; y++) for (let x = 1; x < f.w - 1; x++) if (h.px[((sy + y) * h.w + sx + x) * 4 + 3] > 200) op.push([x - f.w / 2 + .5, y - f.h + .5]);
        const reparte = (n, r) => { const l = []; for (let i = 0; i < 300 && l.length < n; i++) { const [x, y] = uno_(op); if (l.every(m => Math.hypot(m.x - x, m.y - y) > (i < 150 ? r : r / 2))) l.push({ x, y, v: 1 }); } return l; }; e.m = reparte(10, 3); e.jab = reparte(16, 2.2).map(m => ({ ...m, v: 0, r: az(.8, 1.5) })); e.Y = Math.round(e.S + 14); e.fase = 0; e.fin_ = 0; e.rie = 0; e.dicho = 'Frota el barro';
      },
      paso(e, dt) {
        e.rie = Math.max(0, e.rie - dt); if (e.fin_) { e.fin_ += dt; if (e.fin_ < 1.3 && Math.random() < dt * 60) e.chispa(e.W / 2 + az(-36, 36), e.Y - az(10, 70), ['#bfeaff', '#fff'], 3); if (e.fin_ > 1.4 && !e.br) { e.br = 1; e.emo('cora', 2); e.voz(); e.son('logro', .7); e.dicho = '¡Quedó brillante!'; } if (e.br && Math.random() < dt * 8) e.brillo(e.W / 2 + az(-30, 30), e.Y - az(8, e.f.h * e.esc)); if (e.fin_ > 3.4) e.acaba(); return; }
        if (e.fase === 2) { const w = e.P.baja; if (w) { if (Math.random() < dt * 90) e.gota(e.P.x + az(-10, 10), e.P.y - 6); if (e.t > e.ruido) { e.ruido = e.t + .45; e.son('sticker-uy', .35); } for (const m of e.jab) if (m.v > 0 && Math.abs(e.W / 2 + m.x * e.esc - e.P.x) < 16 && e.Y + m.y * e.esc > e.P.y - 12) m.v -= dt * 2.2; if (e.jab.every(m => m.v <= 0)) { e.fin_ = .01; e.dicho = '¡Se sacude!'; e.son('baba-duele', .8); } } return; }
        if (!e.P.baja || !e.P.mov) return; const l = e.fase ? e.jab : e.m;
        for (const m of l) { if (e.fase ? m.v >= 1 : m.v <= 0) continue; const d = Math.hypot(e.W / 2 + m.x * e.esc - e.P.x, e.Y + m.y * e.esc - e.P.y); if (d > e.esc * 2.6 + 3) continue; m.v += e.P.mov * (e.fase ? .013 : -.0085); if (Math.random() < .4) e.burbuja(e.P.x + az(-8, 8), e.P.y + az(-6, 6)); if (!e.fase && m.v <= 0) { e.son('tic', .7); e.rie = .5; e.chispa(e.P.x, e.P.y, ['#fff', '#9fe8ff'], 9); if (Math.random() < .3) e.voz(); } }
        if (e.t > e.ruido) { e.ruido = e.t + .3; e.son(e.fase ? 'burbuja' : 'carta-pasar', .4); }
        if (!e.fase && e.m.every(m => m.v <= 0)) { e.fase = 1; e.dicho = '¡Ahora la espuma!'; e.emo('nota', 1.5); e.son('sticker-bien', .5); } else if (e.fase === 1 && e.jab.every(m => m.v >= 1)) { e.fase = 2; e.P.baja = false; e.dicho = 'Mantén el dedo encima para echarle agua'; e.emo('cora', 1.5); e.voz(); e.son('sticker-bien', .5); }
      },
      pinta(e, g) {
        const s = e.fin_ ? Math.sin(e.fin_ * 45) * .13 * Math.max(0, 1 - e.fin_ / 1.3) : e.rie ? Math.sin(e.t * 30) * .04 : 0, X = e.W / 2; e.bicho(X, e.Y, { esc: e.esc, rot: s, fijo: !e.br });
        for (const m of e.m) if (m.v > 0) { const x = Math.round(X + m.x * e.esc), y = Math.round(e.Y + m.y * e.esc), r = e.esc; g.globalAlpha = .35 + .65 * m.v; g.fillStyle = '#3d2614'; g.fillRect(x - r, y - r * 1.5 | 0, r * 2, r * 3 | 0); g.fillRect(x - r * 1.5 | 0, y - r, r * 3 | 0, r * 2); g.fillStyle = '#6b4526'; g.fillRect(x - r * .6 | 0, y - r, r | 0, r * .7 | 0); g.globalAlpha = 1; }
        for (const m of e.jab) if (m.v > .1) { const r = Math.round(e.esc * m.r * Math.min(1, m.v) * 1.3), x = Math.round(X + m.x * e.esc), y = Math.round(e.Y + m.y * e.esc + Math.sin(e.t * 3 + m.x) * 1); g.fillStyle = '#a8d8f0'; g.fillRect(x - r, y - r + 2, r * 2, r * 2); g.fillStyle = '#eafaff'; g.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); g.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); g.fillStyle = '#fff'; g.fillRect(x - r + 2, y - r + 1, 2, 2); }
        g.globalAlpha = .55; g.drawImage(e.fo, X - 80, e.Y - 5, 160, 60, X - 80, e.Y - 5, 160, 60); g.globalAlpha = 1; g.fillStyle = '#d8f4ff88'; for (let i = 0; i < 3; i++) { const w = 60 + i * 26 + Math.sin(e.t * 2 + i) * 6; g.fillRect(Math.round(X - w / 2), e.Y - 5 + i * 9, Math.round(w), 1); }
        if (e.fase === 2 && !e.fin_) { const x = e.P.hay ? e.P.x : X, y = e.P.hay ? e.P.y : e.Y - e.f.h * e.esc - 8; e.dib(e.HO.agua, 0, 0, 7, 9, x, y, 3); }
      }, nota: () => 1 }
  };

  function corre(k, b, HO, h, caja, avisa, fin, X = {}) {
    const J = LISTA[k], c = document.createElement('canvas'), g = c.getContext('2d'), f = ANIMACIONES[b.id], P = { x: 0, y: 0, hay: false, baja: false, toque: false, mov: 0 }, ps = [], tx = [], pul = new Set(), r = caja.getBoundingClientRect(), s = Math.max(2, Math.round(Math.min(r.width / 175, r.height / 160))), W = Math.ceil(r.width / s), H = Math.ceil(r.height / s);
    let vivo = true, a0 = performance.now(), nueva = '', num = 0, cierre = 0, em = null, bot = 0, ult = [0, 0, 32];
    c.width = W; c.height = H; c.style.cssText = `width:${W * s}px;height:${H * s}px`; caja.append(c); g.imageSmoothingEnabled = false; const S = Math.round(H * (J.S || (k === 'baile' ? .6 : .74))), don = b.id;
    const dib = (i, x, y, w, a, px, py, esc = 2, dir = 1) => { if (dir < 0) { g.save(); g.translate(Math.round(px), 0); g.scale(-1, 1); g.drawImage(i.img, x, y, w, a, -Math.round(w * esc / 2), Math.round(py - a * esc), w * esc, a * esc); g.restore(); } else g.drawImage(i.img, x, y, w, a, Math.round(px - w * esc / 2), Math.round(py - a * esc), w * esc, a * esc); }, tec = [0, '', 0];
    const e = { W, H, S, s, t: 0, pts: 0, dir: 1, P, tec, pul, b, f, h, HO, X, don, dicho: '', ruido: 0, dib, vidas: J.vidas ? J.vidas + (don === 'cangrejo' && DON.cangrejo[k] ? 1 : 0) : null, pausa: false,
      pza: (n, x, y, z, d) => dib(HO.pz, ...ATLAS[n], x, y, z, d), jgo: (n, x, y, z, d) => dib(HO.juegos, ...ATLASJ[n], x, y, z, d), item: (n, x, y, z = 2) => dib(HO.items, n % 16 * 16, (n >> 4) * 16, n >= 352 && n < 384 ? 12 : n >= 384 && n < 400 ? 10 : 16, 14, x, y, z),
      son: (n, v) => Sonido.suena(n, v), voz: () => Sonido.suena(Sonido.familia(b.id) + '-duele', .5), acaba: () => { cierre = cierre || .01; }, emo: (n, t = 1.2) => { em = { n, t, t0: t }; }, bota: () => { bot = 1; },
      // un fallo: pierde un corazón y, si no quedan, se acaba
      golpe(callado) { e.vidas--; e.sac = .3; if (!callado) e.emo('ex', .9); avisa({ pts: e.pts, vidas: e.vidas, dicho: e.dicho }); if (e.vidas <= 0) { e.dicho = ''; e.emo('zz', 2); e.acaba(); } },
      // la mascota (o quien se pida con «de»: { f, h }). Cada especie se mueve a su manera
      bicho(x, y, { an = 'reposo', dir = 1, esc = 2, rot = 0, ap = 1, fijo, de, img, alfa = 1 } = {}) {
        const F = de ? de.f : f, h_ = de ? de.h : h, a = F.a[an] || F.a.reposo, i = a.c[fijo ? 0 : Math.floor(e.t * a.fps) % a.c.length], por = Math.floor(h_.w / F.w), vu = F === ANIMACIONES.murcielago && !fijo; let oy = 0;
        if (!de) { oy = Math.sin(bot * Math.PI) * 14; if (!fijo && an === 'reposo') { if (don === 'slime') ap *= 1 + Math.sin(e.t * 4) * .06; if (don === 'cangrejo') x += Math.round(Math.sin(e.t * 1.6) * 2); } ult = [x, y - oy, F.h * esc * ap + (vu ? 10 : 0)]; }
        g.save(); g.globalAlpha = alfa; g.translate(Math.round(x), Math.round(y - oy - (vu ? 8 + Math.sin(e.t * 5) * 2 : 0))); if (rot) g.rotate(rot); g.scale(dir * (2 - ap), ap); g.drawImage(img || h_.img, i % por * F.w, Math.floor(i / por) * F.h + (de && de.fila ? de.fila * F.h : 0), F.w, F.h, -F.w * esc / 2, -F.h * esc, F.w * esc, F.h * esc); g.restore();
      },
      sombra(x, y, r = 12) { g.fillStyle = '#0004'; g.fillRect(Math.round(x - r), Math.round(y - 1), r * 2, 3); g.fillRect(Math.round(x - r + 3), Math.round(y - 2), r * 2 - 6, 5); },
      sube(x_, x, y, c_ = '#ffe44a') { tx.push({ x_, x, y, c: c_, t: 1 }); },
      chispa(x, y, cs, n) { for (let i = 0; i < n; i++) ps.push({ x, y, u: az(-60, 60), v: az(-90, -10), g: 220, c: uno_(cs), t: az(.3, .7), l: 2 }); }, burbuja(x, y) { ps.push({ x, y, u: az(-8, 8), v: az(-30, -14), g: 0, c: '#dff6ff', t: az(.5, 1.1), l: uno_([3, 4, 6]), b: 1 }); }, gota(x, y) { ps.push({ x, y, u: az(-6, 6), v: 60, g: 300, c: uno_(['#6fc8ff', '#c8f0ff', '#3a8fd8']), t: .6, l: 2 }); }, brillo(x, y) { ps.push({ x, y, u: 0, v: -6, g: 0, c: '#fff', t: .5, l: 1, z: 1 }); }, humo(x, y, c_ = '#9a948c', l = 4) { ps.push({ x, y, u: az(-9, 9), v: az(-34, -14), g: 0, c: c_, t: az(.5, 1.2), l, h: 1 }); },
      recorta(y, q) { g.save(); g.beginPath(); g.rect(0, 0, W, y); g.clip(); q(); g.restore(); }, flecha(x, y, d, n) { const [u, v] = FLE[d]; g.fillStyle = '#fff'; for (let i = 0; i < n; i++) { const a = (n - 1 - i) * 2 + 2, p = (i - (n - 1) / 2) * 2; u ? g.fillRect(Math.round(x + p * u - 1), Math.round(y - a / 2), 2, a) : g.fillRect(Math.round(x - a / 2), Math.round(y + p * v - 1), a, 2); } },
      texto(t, x, y, c_ = '#fff6e0', px = 16, al = 'center') { g.font = px + 'px PixCarta'; g.textAlign = al; g.fillStyle = '#1a0f09'; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1]]) g.fillText(t, Math.round(x) + u, Math.round(y) + v); g.fillStyle = c_; g.fillText(t, Math.round(x), Math.round(y)); },
      caja(x, y, w, a, c1 = '#fff3d6', c2 = '#2a1710') { x = Math.round(x); y = Math.round(y); w = Math.round(w); a = Math.round(a); g.fillStyle = c2; g.fillRect(x - 1, y, w + 2, a); g.fillRect(x, y - 1, w, a + 2); g.fillStyle = c1; g.fillRect(x, y, w, a); } };
    // el fondo de siempre: césped, arboleda y muro del jardín. Se pinta una vez
    const fo = document.createElement('canvas'); fo.width = W + 64 - W % 32; fo.height = H; e.fo = fo; e.g = g;
    e.arboleda = (q, L, y0, y1) => { q.imageSmoothingEnabled = false; q.fillStyle = '#16302a'; q.fillRect(0, 0, L, H); const n = (x, y) => { const v = Math.sin(x * 12.9 + y * 78.2) * 43758.5; return v - Math.floor(v); }; for (let x = 0; x < L; x += 32) for (let y = y0 - 32; y > -32; y -= 32) q.drawImage(HO.jardin.img, Math.floor(n(x, y) * 4) * 16, 64, 16, 16, x, y, 32, 32); q.fillStyle = '#0a1a16a8'; q.fillRect(0, 0, L, y0); for (let x = 0; x < L; x += 32) for (let y = y0; y < y1; y += 32) q.drawImage(HO.pasto.img, n(x, y) > .8 ? 16 : 0, 0, 16, 16, x, y, 32, 32); const p = ['pino', 'hierba', 'arbol', 'flor', 'pino2', 'hierba2', 'pino3', 'flor2']; for (let i = 0, x = 10; x < L - 14; x += 24 + n(x, 1) * 22, i++) { const t = ATLAS[p[Math.floor(n(x, 5) * 8)]]; q.drawImage(HO.pz.img, ...t, Math.round(x - t[2]), Math.round(y0 + 8 - t[3] * 2), t[2] * 2, t[3] * 2); } };
    { const q = fo.getContext('2d'), L = fo.width; if (J.fondo) J.fondo(e, q, L); else { e.arboleda(q, L, S - 34, H); if (J.agua) { q.fillStyle = '#1a4a5a'; q.fillRect(0, S - 6, L, H); for (let x = 0; x < L; x += 32) for (let y = S - 6; y < H; y += 32) q.drawImage(HO.jugua.img, 0, 0, 16, 16, x, y, 32, 32); q.fillStyle = '#d8f4ff66'; q.fillRect(0, S - 6, L, 2); } } }
    const punto = v => { const q = c.getBoundingClientRect(); return [(v.clientX - q.left) / s, (v.clientY - q.top) / s]; };
    c.onpointerdown = v => { [P.x, P.y] = punto(v); P.hay = P.baja = P.toque = true; P.y0 = P.y; try { c.setPointerCapture(v.pointerId); } catch { /* nada */ } }; c.onpointermove = v => { for (const w of v.getCoalescedEvents && v.getCoalescedEvents().length ? v.getCoalescedEvents() : [v]) { const [x, y] = punto(w); P.mov += Math.hypot(x - P.x, y - P.y); P.x = x; P.y = y; } P.hay = true; }; c.onpointerup = c.onpointercancel = () => { P.baja = false; };
    const T = { ArrowLeft: '-1,0', a: '-1,0', ArrowUp: '0,-1', w: '0,-1', ' ': '0,-1', ArrowDown: '0,1', s: '0,1', ArrowRight: '1,0', d: '1,0' }, kd = v => { const q = T[v.key]; if (q) { v.preventDefault(); if (!v.repeat) nueva = q; pul.add(q); } if (/^[1-6]$/.test(v.key)) num = +v.key; }, ku = v => { pul.delete(T[v.key]); }; addEventListener('keydown', kd); addEventListener('keyup', ku);
    const para = () => { vivo = false; removeEventListener('keydown', kd); removeEventListener('keyup', ku); }; J.ini(e);
    function cuadro(a) {
      if (!vivo) return; if (!c.isConnected) return para(); const dt = e.pausa ? 0 : Math.min(.05, (a - a0) / 1000); a0 = a; if (e.pausa) { P.toque = false; return requestAnimationFrame(cuadro); }
      tec[0] = (pul.has('1,0') ? 1 : 0) - (pul.has('-1,0') ? 1 : 0); tec[1] = nueva; tec[2] = num; nueva = ''; num = 0; bot = Math.max(0, bot - dt * 2.6); if (em && (em.t -= dt) <= 0) em = null; e.sac = Math.max(0, (e.sac || 0) - dt);
      e.t += dt; if (!cierre) J.paso(e, dt); else { cierre += dt; if (cierre > (J.vidas ? 1.5 : .3)) { para(); return fin(tope(0, J.nota(e), 1), e.pts, e); } } P.toque = false; P.mov = 0;
      g.save(); if (e.sac) g.translate(Math.round(Math.sin(e.t * 70) * 3), 0); if (!J.suyo) g.drawImage(fo, 0, 0); J.pinta(e, g);
      if (em) { const [x, y, al] = ult, k = Math.min(1, (em.t0 - em.t) * 7), py = Math.round(y - al - 5 - Math.sin(k * Math.PI) * 4); em.n === 'cora' ? dib(HO.corazon, 0, 0, 9, 8, x, py) : e.jgo(em.n, x, py); }
      for (let i = ps.length; i--;) { const p = ps[i]; if ((p.t -= dt) <= 0) { ps.splice(i, 1); continue; } p.v += p.g * dt; p.x += p.u * dt; p.y += p.v * dt; const x = Math.round(p.x), y = Math.round(p.y); g.fillStyle = p.c; if (p.b) { g.globalAlpha = .75; g.fillRect(x + 1, y, p.l, p.l + 2); g.fillRect(x, y + 1, p.l + 2, p.l); g.fillStyle = '#fff'; g.fillRect(x + 1, y + 1, 1, 1); g.globalAlpha = 1; } else if (p.z) { const l = p.t > .25 ? 3 : 1; g.fillRect(x - l, y, l * 2 + 1, 1); g.fillRect(x, y - l, 1, l * 2 + 1); } else { if (p.h) g.globalAlpha = Math.min(.7, p.t); g.fillRect(x, y, p.l, p.l); g.globalAlpha = 1; } }
      for (let i = tx.length; i--;) { const p = tx[i]; if ((p.t -= dt) <= 0) { tx.splice(i, 1); continue; } g.globalAlpha = Math.min(1, p.t * 2); e.texto(p.x_, p.x, p.y - (1 - p.t) * 18, p.c); g.globalAlpha = 1; }
      g.restore(); avisa({ pts: e.pts, vidas: e.vidas, dicho: e.dicho }); requestAnimationFrame(cuadro);
    }
    requestAnimationFrame(a => { a0 = a; cuadro(a); }); return { para, e, sal: () => e.pts > 0 ? (e.acaba(), true) : false };
  }
  return { LISTA, DON, corre, ut: { az, uno: uno_, TAU, tope } };
})();
