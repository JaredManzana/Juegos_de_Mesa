/* La mano: abanico de cartas reales. Se levantan al pasar, se ordenan arrastrando (la de la derecha queda delante)
   y se juegan arrastrándolas al tablero, o tocando la carta y luego la casilla. Todo con muelles, en el reloj único. */
const enStreamer = () => typeof Streamer !== 'undefined' && Streamer.activo();   // la biblioteca y las muestras usan la mano sin este modo
class Mano {
  constructor(caja, op) {
    Object.assign(this, { caja, op, cartas: [], encima: -1, elegida: null, arrastra: null, bloqueada: false, abierta: 0 });
    this.ancho = op.ancho || 96; this.alto = this.ancho * 80 / 48; this.nat = 192;   // se dibuja grande y se encoge: así no sale borrosa al levantarla
    Reloj.cuadro((dt, t, real) => this.paso(real, t));
    addEventListener('pointermove', e => this.mueve(e)); addEventListener('pointerup', e => this.suelta(e)); addEventListener('pointercancel', e => { if (this.arrastra && this.arrastra.id === e.pointerId) this.suelta(null); });
  }
  async meter(carta, desde) {
    if (enStreamer()) desde = null;   // sin volar desde el mazo: se vería la carta fuera del recuadro
    const el = await Carta3D.crear(carta, this.nat, this.op.borde ? this.op.borde(carta) : ''), r = this.caja.getBoundingClientRect(), o = { carta, el, x: desde ? desde.x : r.width / 2, y: desde ? desde.y : r.height, rot: desde && desde.s == null ? -20 : 0, s: desde ? desde.s || .35 : 1, giro: desde ? desde.giro == null ? 180 : desde.giro : 0, vx: 0, vy: 0 };
    el.classList.add('en-mano'); el.tabIndex = 0; el.setAttribute('role', 'button'); el.setAttribute('aria-label', carta.nombre);
    el.onpointerenter = e => { if (e.pointerType === 'mouse' && !this.arrastra && !enStreamer()) { const i = this.cartas.indexOf(o); if (i !== this.encima) { this.encima = i; Sonido.suena('carta-pasar'); } } };
    const sale = el.onpointerleave; el.onpointerleave = e => { sale(e); if (!this.arrastra && this.cartas[this.encima] === o) this.encima = -1; };
    el.onpointerdown = e => { if (this.bloqueada || e.button) return; e.preventDefault(); if (this.arrastra && !e.isPrimary) return;   // un segundo dedo no roba la carta que ya se lleva
      if (enStreamer()) return this.elegir(o); this.arrastra = { o, px: e.clientX, py: e.clientY, mx: e.clientX, my: e.clientY, movio: false, id: e.pointerId }; clearTimeout(this.largo); this.largo = setTimeout(() => { const a = this.arrastra; if (a && !a.movio && !(this.op.sinVer && this.op.sinVer())) { this.arrastra = null; this.op.ver(o.carta); } }, 430); };
    el.oncontextmenu = e => { e.preventDefault(); if (this.arrastra && this.arrastra.o !== o) return; clearTimeout(this.largo); this.arrastra = null; if (!enStreamer()) this.op.ver(o.carta); };   // clic derecho o dejar el dedo: carta completa
    // teclado: flechas para elegir, mayúscula + flechas para ordenar, Enter para tomarla
    el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], i = this.cartas.indexOf(o); if (d) { const j = Math.max(0, Math.min(this.cartas.length - 1, i + d)); if (e.shiftKey) this.pasar(i, j); this.cartas[j].el.focus(); this.encima = j; e.preventDefault(); } if (e.key === 'Enter') this.elegir(o); if (e.key === ' ') { e.preventDefault(); if (!enStreamer()) this.op.ver(o.carta); } };
    this.caja.append(el); this.cartas.push(o); this.op.cambio && this.op.cambio(); return o;
  }
  pasar(i, j) { if (i === j) return; const [o] = this.cartas.splice(i, 1); this.cartas.splice(j, 0, o); Sonido.suena('carta-pasar', 1.3); }
  sacar(o) { const i = this.cartas.indexOf(o); if (i >= 0) this.cartas.splice(i, 1); this.encima = -1; if (this.elegida === o) this.elegida = null; this.op.cambio && this.op.cambio(); }
  elegir(o) { this.elegida = this.elegida === o ? null : o; Sonido.suena(this.elegida ? 'carta-tomar' : 'carta-soltar'); this.op.elegir(this.elegida && this.elegida.carta); }
  // sitio de la carta i dentro del abanico
  sitio(i) {
    if (enStreamer()) return Streamer.sitio(this, i);
    // la carta se ve entera: si no caben todas, primero se encogen (hasta .74) y solo después se enciman
    const n = this.cartas.length, W = this.caja.clientWidth, H = this.caja.clientHeight, util = Math.min(W - 8, this.op.max || 640), s = Math.max(.74, Math.min(1, util / (n * (this.ancho + 4)))), a = this.ancho * s, paso = n > 1 ? Math.min(a + 4, (util - a) / (n - 1)) : 0, k = i - (n - 1) / 2, g = Math.min(1.2, 6 / Math.max(n, 1));
    return { x: W / 2 + k * paso, y: H - this.op.asoma + this.alto * .4 * (1 - s) + Math.abs(k * g) * .7, rot: k * g, s, paso };
  }
  mueve(e) {
    const a = this.arrastra; if (!a || e.pointerId !== a.id) return; a.mx = e.clientX; a.my = e.clientY;
    if (!a.movio && Math.hypot(a.mx - a.px, a.my - a.py) > 7) { a.movio = true; clearTimeout(this.largo); this.elegida = null; this.encima = -1; Sonido.suena('carta-tomar'); this.op.elegir(a.o.carta); }
    if (!a.movio) return; const r = this.caja.getBoundingClientRect(); a.tira = this.op.enBasura({ x: a.mx, y: a.my }); a.fuera = !a.tira && a.my < r.bottom - this.op.asoma - 34;
    if (!a.fuera && !a.tira) { const { paso } = this.sitio(0), n = this.cartas.length, i = this.cartas.indexOf(a.o), j = Math.max(0, Math.min(n - 1, Math.round((a.mx - r.left - r.width / 2) / (paso || 1) + (n - 1) / 2))); this.pasar(i, j); }
    this.op.apunta(a.fuera ? { x: a.mx, y: a.my } : null);
  }
  suelta(e) {
    const a = this.arrastra; if (!a || (e && e.pointerId !== a.id)) return; this.arrastra = null; clearTimeout(this.largo);
    // un toque la toma; dos seguidos en la misma carta la enseñan en grande y la sueltan
    if (!a.movio) { if (!e) return; const doble = this.toque && this.toque.o === a.o && e.timeStamp - this.toque.t < 380; this.toque = doble ? null : { o: a.o, t: e.timeStamp }; if (!doble) return this.elegir(a.o); if (this.elegida) this.elegir(this.elegida); return this.op.ver(a.o.carta); }
    this.toque = null;
    this.op.apunta(null); if (e && a.tira) return this.op.tirar(a.o); if (e && a.fuera && this.op.soltar(a.o, { x: a.mx, y: a.my })) return; Sonido.suena('carta-soltar'); this.op.elegir(null);
  }
  paso(dt) {
    const W = this.caja.clientWidth; if (!W) return; const r = this.arrastra && this.arrastra.movio ? this.caja.getBoundingClientRect() : null;
    this.cartas.forEach((o, i) => {
      const q = this.sitio(i), tom = this.arrastra && this.arrastra.o === o && r, alza = !tom && !enStreamer() && (this.elegida === o || (this.encima === i && !r)), abre = this.encima >= 0 && !r && this.encima !== i;
      let { x, y, rot, s } = q;
      if (abre && this.elegida !== this.cartas[this.encima]) x += Math.sign(i - this.encima) * Math.max(0, this.ancho * .26 - Math.abs(i - this.encima) * 10);
      if (alza) { s = this.elegida === o ? Math.max(1.06, s * 1.1) : 1.4; y = this.caja.clientHeight - this.alto * (s + 1) / 2 - 6 ; rot = 0; x = Math.max(this.ancho * s / 2 + 4, Math.min(W - this.ancho * s / 2 - 4, x)); }
      if (tom) { x = this.arrastra.mx - r.left; y = this.arrastra.my - r.top - this.alto * .5; s = this.arrastra.tira ? .4 : this.arrastra.fuera ? .72 : 1.12; rot = Math.max(-22, Math.min(22, o.vx * .018)); }
      const k = 1 - Math.exp(-dt * (tom ? 26 : 13)), ax = o.x, a = this.arrastra;
      // en la mano va pegada al dedo. Lo que la separaba de él al tomarla (dx, dy) se cierra aparte, para que no dé un salto
      if (tom) { if (a.dx == null) { a.dx = o.x - x; a.dy = o.y - y; } a.dx *= 1 - k; a.dy *= 1 - k; o.x = x + a.dx; o.y = y + a.dy; } else { o.x += (x - o.x) * k; o.y += (y - o.y) * k; }
       o.s += (s - o.s) * k; o.rot += (rot - o.rot) * k * .8; o.giro += (0 - o.giro) * k * .7; o.vx = o.vx * .8 + (o.x - ax) / Math.max(dt, .008) * .2;
      const tr = `translate(${(o.x - this.nat / 2).toFixed(1)}px,${(o.y + (this.alto - this.nat * 80 / 48) * .6).toFixed(1)}px) rotate(${o.rot.toFixed(2)}deg) scale(${(o.s * this.ancho / this.nat).toFixed(3)})`; if (tr !== o.tr) o.el.style.transform = o.tr = tr;
      const z = tom ? 60 : alza ? 50 : i + 1; if (z !== o.z) o.el.style.zIndex = o.z = z; const g = o.giro.toFixed(0); if (g !== o.g) { o.el.style.setProperty('--vuelta', (o.g = g) + 'deg'); const de = +g === 0; if (de !== o.de) o.el.classList.toggle('frente', o.de = de); }   // de frente no se ven ni el dorso ni los cantos: partida.css los quita
      const l = this.elegida === o || !!tom; if (l !== o.l) o.el.classList.toggle('tomada', o.l = l);
    });
  }
}
