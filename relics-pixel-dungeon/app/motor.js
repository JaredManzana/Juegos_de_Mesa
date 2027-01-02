/* Motor 3D del tablero (WebGL2 propio, sin librerías).
   - Un ÚNICO bucle requestAnimationFrame con tiempo real: Reloj.anim / Reloj.espera.
   - Figuras: cada cuadro del sprite se extruye píxel a píxel (grosor real), sin deformar el dibujo.
   - Partículas: la receta de disparo y humo aprobada por Jared (nota efectos-disparo-y-humo).
   Unidades: 1 casilla = 1; 1 píxel de sprite = 1/16. x derecha, y arriba, z hacia el jugador. */

/* ================= reloj único ================= */
const Reloj = (() => {
  let t = 0, antes = 0, vel = 1, congelado = 0;
  const vivos = new Set(), cadaCuadro = [], vistos = new Set(), fallo = e => { const k = String(e && e.message); if (!vistos.has(k)) { vistos.add(k); console.error(e); } };
  function paso(ms) {
    requestAnimationFrame(paso); const real = Math.min(.05, (ms - antes) / 1000 || 0); antes = ms; avanza(real);
  }
  // con la pestaña escondida no hay cuadros: el reloj sigue a saltos para que una partida en línea no se quede parada
  setInterval(() => { if (document.hidden) { const a = performance.now(); avanza(Math.min(1.2, (a - antes) / 1000)); antes = a; } }, 250);
  // ponerse al día (mirar una partida empezada o volver a la mía): el reloj corre sin esperar cuadros y sin dibujar
  let rapido = false; const canal = new MessageChannel(); canal.port1.onmessage = () => { if (!rapido) return; const fin = performance.now() + 12; while (rapido && vivos.size && performance.now() < fin) { const n = vivos.size; avanza(.05); if (vivos.size === n) break; } canal.port2.postMessage(0); };
  function avanza(real) {
    let dt = real * vel;
    if (congelado > 0) { congelado -= real * vel; dt *= .06; }   // pausa de impacto
    t += dt;
    vivos.forEach(a => {
      const k = a.dur ? Math.min(1, (t - a.ini) / a.dur) : 1;
      if (a.fn) try { a.fn(a.curva ? a.curva(k) : k, k); } catch (e) { fallo(e); vivos.delete(a); return a.res(); }   // una animación rota se da por acabada: antes paraba todas las demás para siempre
      if (k >= 1) { vivos.delete(a); a.res(); }
    });
    cadaCuadro.forEach(f => { try { f(dt, t, real); } catch (e) { fallo(e); } });
  }
  requestAnimationFrame(paso);
  const anim = (ms, fn, curva) => new Promise(res => vivos.add({ ini: t, dur: ms / 1000, fn, curva, res }));
  return {
    get rapido() { return rapido; }, set rapido(v) { if (v && !rapido) canal.port2.postMessage(0); rapido = v; },
    anim, espera: ms => anim(ms), cuadro: f => cadaCuadro.push(f), impacto: ms => congelado = Math.max(congelado, ms / 1000),
    get t() { return t; }, get velocidad() { return vel; }, set velocidad(v) { vel = v; }
  };
})();
const Curva = {
  sale: k => 1 - (1 - k) ** 3, entra: k => k * k * k, suave: k => k < .5 ? 2 * k * k : 1 - 2 * (1 - k) ** 2,
  rebota: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2
};

/* ================= matrices ================= */
const M4 = {
  por(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); },
  // posición, giro en Y, inclinación hacia atrás en X, escala
  modelo(x, y, z, ry, rx, sx, sy, sz, rz = 0) {
    const a = Math.cos(ry), b = Math.sin(ry), c = Math.cos(rx), d = Math.sin(rx), e = Math.cos(rz), f = Math.sin(rz);
    return new Float32Array([(a * e + b * d * f) * sx, c * f * sx, (-b * e + a * d * f) * sx, 0, (-a * f + b * d * e) * sy, c * e * sy, (b * f + a * d * e) * sy, 0, b * c * sz, -d * sz, a * c * sz, 0, x, y, z, 1]);
  },
  aplica(m, x, y, z) { return [0, 1, 2, 3].map(i => m[i] * x + m[4 + i] * y + m[8 + i] * z + m[12 + i]); }
};

/* ================= motor ================= */
const Motor = (() => {
  const PX = 1 / 16, NL = window.LUCES || 6;   // luces a la vez: 6 en la partida; el refugio pide más
  let gl, cv, prog, pp, U = {}, UP = {}, vp, camara = { x: 0, y: 0, z: 0 }, W = 0, H = 0, dpr = 1;
  const PITCH = 54 * Math.PI / 180, FOV = 24 * Math.PI / 180;
  let calidad = 'alta', sacude = 0; const quieto = matchMedia('(prefers-reduced-motion:reduce)');
  const CALIDAD = { alta: { dpr: 2, part: 1 }, media: { dpr: 1.25, part: .7 }, baja: { dpr: 1, part: .25 } };

  const VS = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec2 u; layout(location=2) in vec3 c;
  uniform mat4 VP,M; uniform vec4 L[${NL}]; uniform vec3 LC[${NL}]; uniform vec3 amb; uniform vec2 du; uniform float corte,cae;
  out vec2 vu; out vec3 vc;
  void main(){ vec4 w=M*vec4(p,1.); gl_Position=VP*w; vu=u+du;
    vec3 l=amb; for(int i=0;i<${NL};i++){ vec3 d=L[i].xyz-w.xyz; float q=dot(d,d),c=max(0.,1.-q*corte); l+=LC[i]*L[i].w*c*c/(1.+cae*q); }
    if(cae<1.){ float m=max(l.r,max(l.g,l.b)); if(m>1.) l*=(1.+(m-1.)*.3)/m; }   // muchas luces juntas no queman el dibujo
    vc=c*l; }`;
  const FS = `#version 300 es
  precision mediump float; in vec2 vu; in vec3 vc; uniform sampler2D T; uniform vec4 brillo; uniform float dis,alfa; uniform vec2 tam; out vec4 o;
  void main(){ vec4 t=texture(T,vu); if(t.a*alfa<.02||(alfa>=1.&&t.a<.5)) discard;
    if(dis>0.){ vec2 q=floor(vu*tam); float h=fract(sin(dot(q,vec2(12.98,78.23)))*437.58); if(h<dis) discard; }
    vec3 c=t.rgb*vc; c=mix(c,brillo.rgb,brillo.a); o=vec4(c,t.a*min(alfa,1.)); }`;
  const VP_ = `#version 300 es
  layout(location=0) in vec3 p; layout(location=1) in vec4 c; uniform mat4 VP; out vec4 vc; void main(){ gl_Position=VP*vec4(p,1.); vc=c; }`;
  const FP_ = `#version 300 es
  precision mediump float; in vec4 vc; out vec4 o; void main(){ o=vc; }`;
  function programa(v, f) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, s]) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); });
    gl.linkProgram(p); return p;
  }

  /* ---------- texturas ---------- */
  // Todo lo subido a la tarjeta gráfica recuerda de dónde salió: si el celular se queda sin memoria y la vacía, se vuelve a subir (ver «pierde»)
  let subidos = [], limpiar = 400; const recuerda = o => { subidos.push(new WeakRef(o)); if (subidos.length > limpiar) { subidos = subidos.filter(r => r.deref()); limpiar = subidos.length * 2 + 400; } return o; };
  function textura(fuente, repite, suave) { const tx = { t: null, w: fuente.width, h: fuente.height, sube() { this.t = creaTextura(this.f, repite, suave); }, f: fuente }; tx.sube(); return recuerda(tx); }
  function creaTextura(fuente, repite, suave) {
    uT = 0; const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(k => gl.texParameteri(gl.TEXTURE_2D, k, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE));
    if (suave) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); }
    return t;
  }
  function subir(tx, fuente) { uT = 0; tx.f = fuente; gl.bindTexture(gl.TEXTURE_2D, tx.t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente); }
  // una imagen que tarda o falla se vuelve a pedir (3 veces): una sola que no llegue no puede dejar la partida parada
  const unaImg = (url, ms) => new Promise((r, x) => { const i = new Image(), t = setTimeout(() => { i.onload = i.onerror = null; x(Error('Tarda demasiado ' + url)); }, ms); i.onload = () => { clearTimeout(t); r(i); }; i.onerror = () => { clearTimeout(t); x(Error('No carga ' + url)); }; i.src = url; });
  const cargarImg = async url => { for (let n = 0; ; n++) try { return await unaImg(url, 7000 + n * 4000); } catch (e) { if (n > 1) throw e; await new Promise(r => setTimeout(r, 400 * (n + 1))); } };
  const hojas = new Map();
  // Hoja de sprites: imagen, textura y sus píxeles (para extruir)
  function hoja(url) {
    if (!hojas.has(url)) hojas.set(url, cargarImg(url).then(i => {
      const c = document.createElement('canvas'); c.width = i.width; c.height = i.height;
      const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(i, 0, 0);
      return { img: c, w: i.width, h: i.height, px: g.getImageData(0, 0, i.width, i.height).data, tx: textura(c), url };
    }).catch(e => { hojas.delete(url); throw e; }));
    return hojas.get(url);
  }
  // la hoja, o a los `ms` una vacía que se rellena sola cuando llega la de verdad: con internet lento la partida sigue en vez de quedarse parada
  async function hojaYa(url, ms = 5000) {
    const h = await Promise.race([hoja(url).catch(() => null), new Promise(r => setTimeout(r, ms, null))]); if (h) return h;
    const c = document.createElement('canvas'); c.width = c.height = 256; const v = { img: c, w: 256, h: 256, px: new Uint8ClampedArray(256 * 256 * 4), tx: textura(c), url: url + '#vacia', vacia: true };
    (async () => { for (let n = 0; n < 40; n++) try { Object.assign(v, await hoja(url), { vacia: false }); return; } catch { await new Promise(r => setTimeout(r, 3000)); } })(); return v;
  }

  /* ---------- mallas ---------- */
  function malla(v) { const m = { vao: null, b: null, n: v.length / 8, v: new Float32Array(v), sube() { if (this.v) creaMalla(this); } }; m.sube(); return recuerda(m); }
  function creaMalla(m) {
    uV = 0; const vao = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    [[0, 3, 0], [1, 2, 12], [2, 3, 20]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); });
    gl.bindVertexArray(null); m.vao = vao; m.b = b;
  }
  function libera(m) { gl.deleteVertexArray(m.vao); gl.deleteBuffer(m.b); m.v = m.vao = m.b = null; }
  // cuadrilátero a,b,c,d (antihorario) con uv u0,v0 (en a) a u1,v1 (en c) y sombra s (número o [r,g,b])
  function quad(v, a, b, c, d, u0, v0, u1, v1, s = 1) {
    const [r, g, z] = Array.isArray(s) ? s : [s, s, s];
    const P = [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]];
    P.forEach(([p, x, y]) => v.push(p[0], p[1], p[2], x, y, r, g, z));
  }
  // Cuadro de sprite con grosor: cara, espalda y un canto por cada borde de píxel
  const mallas = new Map();
  function extruir(h, sx, sy, w, al, grosor = 3) {
    const k = h.url + '|' + sx + ',' + sy + ',' + w + ',' + al + ',' + grosor;
    if (mallas.has(k)) return mallas.get(k);
    const v = [], op = (x, y) => x >= 0 && y >= 0 && x < w && y < al && h.px[((sy + y) * h.w + sx + x) * 4 + 3] > 127;
    const X = x => (x - w / 2) * PX, Y = y => (al - y) * PX, z = grosor * PX / 2, uw = 1 / h.w, vh = 1 / h.h;
    const u0 = sx * uw, u1 = (sx + w) * uw, v0 = sy * vh, v1 = (sy + al) * vh;
    quad(v, [X(0), 0, z], [X(w), 0, z], [X(w), Y(0), z], [X(0), Y(0), z], u0, v1, u1, v0, 1);
    quad(v, [X(0), 0, -z], [X(w), 0, -z], [X(w), Y(0), -z], [X(0), Y(0), -z], u0, v1, u1, v0, .5);
    for (let y = 0; y < al; y++) for (let x = 0; x < w; x++) {
      if (!op(x, y)) continue;
      const u = (sx + x + .5) * uw, t = (sy + y + .5) * vh, a = X(x), b = X(x + 1), c = Y(y), d = Y(y + 1);
      if (!op(x - 1, y)) quad(v, [a, d, -z], [a, d, z], [a, c, z], [a, c, -z], u, t, u, t, .62);
      if (!op(x + 1, y)) quad(v, [b, d, z], [b, d, -z], [b, c, -z], [b, c, z], u, t, u, t, .5);
      if (!op(x, y - 1)) quad(v, [a, c, z], [b, c, z], [b, c, -z], [a, c, -z], u, t, u, t, 1.22);
      if (!op(x, y + 1)) quad(v, [a, d, -z], [b, d, -z], [b, d, z], [a, d, z], u, t, u, t, .4);
    }
    const m = malla(v); mallas.set(k, m); return m;
  }

  /* ---------- cámara: encuadra una caja del mundo en un rectángulo de pantalla ---------- */
  let derecha = [1, 0, 0], arriba = [0, Math.sin(Math.PI / 2 - PITCH), 0], marco = { x0: -4, x1: 4, z0: -4, z1: 4, y1: 1 }, zona = null, base = { d: 20, z: 0 };
  function matrizVista(d, cx, cz) {
    const s = Math.sin(PITCH), c = Math.cos(PITCH), ex = cx, ey = d * s, ez = cz + d * c;
    camara = { x: ex, y: ey, z: ez };
    // ejes: derecha (1,0,0), arriba (0,c,-s), atrás (0,s,c)
    const V = new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, -ex, -(ey * c - ez * s), -(ey * s + ez * c), 1]);
    arriba = [0, c, -s];
    const P = M4.persp(FOV, W / H, 1, 80);
    if (zona) { P[8] = -((zona.x + zona.w / 2) / (W / dpr) * 2 - 1); P[9] = ((zona.y + zona.h / 2) / (H / dpr) * 2 - 1); }
    return M4.por(P, V);
  }
  function encuadrar() {
    const w = W / dpr, h = H / dpr; zona = zona || { x: 0, y: 0, w, h };
    const pts = []; [marco.x0, marco.x1].forEach(x => { pts.push([x, 0, marco.z1], [x, marco.y1, marco.z0], [x, 0, marco.z0], [x, marco.y0 || 0, marco.z1]); });
    const mide = (d, cz) => { const m = matrizVista(d, (marco.x0 + marco.x1) / 2, cz); let a = 1e9, b = -1e9, c = 1e9, e = -1e9; pts.forEach(p => { const q = M4.aplica(m, ...p), x = (q[0] / q[3] * .5 + .5) * w, y = (.5 - q[1] / q[3] * .5) * h; a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); e = Math.max(e, y); }); return { a, b, c, e }; };
    let lo = 6, hi = 70, cz = 0;
    for (let i = 0; i < 26; i++) {
      const d = (lo + hi) / 2;
      for (let j = 0; j < 5; j++) { const r = mide(d, cz), m = (r.c + r.e) / 2 - (zona.y + zona.h / 2); cz += m / ((r.e - r.c) || 1) * (marco.z1 - marco.z0); }
      const r = mide(d, cz); if (r.b - r.a > zona.w || r.e - r.c > zona.h) lo = d; else hi = d;
    }
    base = { d: hi, z: cz };
  }
  let vela = 0; const velar = ms => vela = Math.max(vela, performance.now() + ms);   // con algo encima (Motor.tapado) no se dibuja, salvo un rato después de cambiar de tamaño, de calidad o de figuras
  function medir() {
    velar(600);
    dpr = Math.min(Math.max(1, devicePixelRatio || 1), cansado ? 1.25 : CALIDAD[calidad].dpr);
    const w = cv.clientWidth, h = cv.clientHeight; W = cv.width = Math.max(2, Math.round(w * dpr)); H = cv.height = Math.max(2, Math.round(h * dpr));
    encuadrar();
  }
  const aPantalla = (x, y, z) => { const q = M4.aplica(vp, x, y, z); return { x: (q[0] / q[3] * .5 + .5) * W / dpr, y: (.5 - q[1] / q[3] * .5) * H / dpr, k: H / dpr / (2 * Math.tan(FOV / 2) * q[3]) }; };
  // Punto del suelo (y=0) bajo un punto de la pantalla, en unidades del mundo
  let pan = [0, 0];   // desplaza la cámara sin volver a encuadrar (el refugio sigue al héroe)
  function alSuelo(px, py) {
    let x = pan[0], z = pan[1];
    for (let i = 0; i < 12; i++) { const a = aPantalla(x, .06, z); x += (px - a.x) / a.k; z += (py - a.y) / (a.k * Math.sin(PITCH)); }
    return { x, z };
  }

  /* ---------- partículas ---------- */
  const MAXP = 1600, datos = new Float32Array(MAXP * 6 * 7); let parts = [], pb, pvao;
  const hex = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255) : c;
  const al = (a, b) => a + Math.random() * (b - a), uno = a => a[Math.random() * a.length | 0];
  // lado y velocidades en píxeles de sprite, como la receta. Se mueve en el plano de la cámara (x, arriba).
  function particula(o) {
    if (parts.length >= MAXP) return;
    parts.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, vida: .3, t: 0, lado: 3, alfa: .65, modo: 0 }, o, { c: hex(o.c) }));
  }
  const cantidad = n => Math.max(1, Math.round(n * CALIDAD[calidad].part));
  function nace(p, cols, radio, vida, lado, vel) {
    const a = arriba;
    const r = al(-radio, radio) * PX, s = al(-radio, radio) * PX, vx = al(-vel, vel) * PX, vs = al(-vel, vel) * PX;
    particula({ x: p[0] + r, y: p[1] + s * a[1], z: p[2] + s * a[2], vx, vy: vs * a[1], vz: vs * a[2], c: uno(cols), vida, lado, alfa: cols.alfa || .65 });
  }
  function estallido(p, cols, n = 26, v0 = 6, v1 = 26) {
    for (let i = 0; i < cantidad(n); i++) { const a = al(0, 6.2832), v = al(v0, v1) * PX, s = Math.sin(a) * v; particula({ x: p[0], y: p[1], z: p[2], vx: Math.cos(a) * v, vy: s * arriba[1], vz: s * arriba[2], c: uno(cols), vida: al(.2, .5), lado: al(2, 5), alfa: cols.alfa || .65 }); }   // cols.alfa: colores que tienen que tapar (el negro del cieno)
  }
  // Disparo de varita: la receta tal cual (0,75 s; una emisión cada 6 ms; punta densa, estela suelta; 26 al llegar)
  async function disparo(a, b, cols, ms = 750) {
    let paso = 0; const saltar = CALIDAD[calidad].part;
    await Reloj.anim(ms, k => {
      while (paso < k * 120) {
        const q = paso / 120, p = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * q);
        if (Math.random() < saltar) { nace(p, cols, 2.5, al(.07, .14), al(2, 5), 4); if (paso % 3 === 0) nace(p, cols, 1.5, al(.25, .45), al(3, 5), 2); }
        paso++;
      }
    });
    estallido(b, cols, 26);
  }
  // Nube: 16 bocanadas (partícula «vapor» de specks.png teñida), cada una desfasada; radio 14 px, tamaño 11 a 18, giro ±160°
  let humos = [], vapor = null, cuadroHumo = null; const tintes = new Map();
  function tinte(c) {
    if (!tintes.has(c)) { const k = document.createElement('canvas'); k.width = k.height = 7; const g = k.getContext('2d'); g.drawImage(vapor, 91, 0, 7, 7, 0, 0, 7, 7); g.globalCompositeOperation = 'source-in'; g.fillStyle = c; g.fillRect(0, 0, 7, 7); tintes.set(c, textura(k)); }
    return tintes.get(c);
  }
  async function nube(p, cols, seg = 2.4, radio = 14) {
    vapor = vapor || await cargarImg('assets/ui/specks.png').catch(() => cargarImg('../assets/ui/specks.png'));
    if (!cuadroHumo) { const v = []; quad(v, [-.5, -.5, 0], [.5, -.5, 0], [.5, .5, 0], [-.5, .5, 0], 0, 1, 1, 0); cuadroHumo = malla(v); }
    for (let i = 0; i < cantidad(16); i++) {
      const a = al(0, 6.28), d = radio * Math.sqrt(Math.random()) * PX;
      humos.push({ x: p[0] + Math.cos(a) * d, y: p[1] + al(.1, .4), z: p[2] + Math.sin(a) * d, c: uno(cols), f: Math.random(), g: uno([-1, 1]), t0: Reloj.t, fin: Reloj.t + seg });
    }
  }
  function pintarHumo(t) {
    humos = humos.filter(h => h.fin > t);
    for (const h of humos) {
      const k = ((t - h.t0) / 4 + h.f) % 1, a = .85 * Math.sin(Math.PI * k) * Math.min(1, (t - h.t0) * 4, (h.fin - t) * 3), l = (11 + 7 * k) * PX;
      if (a > .02) pinta(cuadroHumo, tinte(h.c), M4.modelo(h.x, h.y, h.z, 0, -PITCH, l, l, l, h.g * k * 2.8), { alfa: a });
    }
  }
  const polvo = p => { for (let i = 0; i < cantidad(7); i++) particula({ x: p[0] + al(-.16, .16), y: p[1] + .04, z: p[2] + al(-.05, .12), vx: al(-.5, .5), vy: al(.15, .5), g: -.5, c: uno(['#b8ad97', '#8d826e', '#6d6456']), vida: al(.25, .5), lado: al(1.5, 3.5), alfa: .55 }); };
  const sangre = (p, c, dir = 0) => { for (let i = 0; i < cantidad(14); i++) particula({ x: p[0], y: p[1] + al(-.1, .2), z: p[2] + .1, vx: dir * al(.4, 1.8) + al(-.6, .6), vy: al(.4, 1.9), vz: al(-.3, .4), g: -6, c, vida: al(.3, .6), lado: al(1.5, 3), alfa: 1 }); };
  function pintarParticulas(dt) {
    let n = 0; const r = derecha, u = arriba, vivas = [];
    const cuad = (x, y, z, l, c, a) => {
      const h = l * PX / 2; if (n >= MAXP * 6) return;
      for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { datos.set([x + i * h, y + j * h * u[1], z + j * h * u[2], c[0], c[1], c[2], a], n * 7); n++; }
    };
    for (const p of parts) {
      p.t += dt; if (p.t >= p.vida) continue; vivas.push(p);
      const q = 1 - p.t / p.vida;
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g && p.y < .05) { p.y = .05; p.vx *= .8; p.vz *= .8; }
      cuad(p.x, p.y, p.z, p.modo === 1 ? p.lado * q : Math.max(1, p.lado * (.4 + .6 * q)), p.c, p.alfa * Math.min(1, q * 1.4));
    }
    parts = vivas; if (!n) return;
    olvida(); gl.useProgram(pp); gl.uniformMatrix4fv(UP.VP, false, vp); gl.bindVertexArray(pvao); gl.bindBuffer(gl.ARRAY_BUFFER, pb);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, datos.subarray(0, n * 7)); gl.drawArrays(gl.TRIANGLES, 0, n);
  }

  /* ---------- dibujo ---------- */
  const ID = M4.modelo(0, 0, 0, 0, 0, 1, 1, 1), SIN = [0, 0, 0, 0];
  // lo último que se le dijo a la tarjeta gráfica: repetirlo era la mitad del trabajo de cada cuadro. «olvida» al empezar cada cuadro y cuando otro dibujo lo cambia
  let uT = 0, uV = 0, uB = null, uDis = -1, uAlfa = -1, uW = -1, uH = -1, uX = NaN, uY = NaN; const olvida = () => { uT = uV = 0; uB = null; uDis = uAlfa = uW = uH = -1; uX = uY = NaN; };
  function pinta(m, tx, modelo = ID, o = {}) {
    const b = o.brillo || SIN, dis = o.dis || 0, alfa = o.alfa == null ? 1 : o.alfa, du = o.du || 0, dv = o.dv || 0;
    if (tx.t !== uT) gl.bindTexture(gl.TEXTURE_2D, uT = tx.t); gl.uniformMatrix4fv(U.M, false, modelo);
    if (b !== SIN || uB !== SIN) gl.uniform4fv(U.brillo, uB = b); if (dis !== uDis) gl.uniform1f(U.dis, uDis = dis); if (alfa !== uAlfa) gl.uniform1f(U.alfa, uAlfa = alfa);
    if (tx.w !== uW || tx.h !== uH) gl.uniform2f(U.tam, uW = tx.w, uH = tx.h); if (du !== uX || dv !== uY) gl.uniform2f(U.du, uX = du, uY = dv);
    if (m.vao !== uV) gl.bindVertexArray(uV = m.vao);
    // vidrio: se ve a través, pero sin que asomen sus propias caras de atrás. Primero solo su profundidad y luego el color (va en la fase «encima»)
    if (o.vidrio) { gl.colorMask(false, false, false, false); gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, m.n); gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL); gl.uniform1f(U.alfa, uAlfa = o.vidrio); }
    gl.drawArrays(gl.TRIANGLES, 0, m.n); if (o.vidrio) gl.depthFunc(gl.LESS);
  }
  let escena = null, luces = [], ambiente = [.78, .76, .84], corte = 0, cae = 1.1;   // cae: cuánto se apaga la luz con la distancia; menos de 1, luz ancha y suave (noche del refugio)
    // corte: 1/alcance², para noches cerradas; 0 = la luz no se corta
  const VACIO = new Float32Array(NL * 4);
  function luz(sinLuz) {
    const L = new Float32Array(NL * 4), C = new Float32Array(NL * 3);
    if (!sinLuz) luces.slice(0, NL).forEach((l, i) => { L.set([l.x, l.y, l.z, l.f], i * 4); C.set(l.c, i * 3); });
    gl.uniform4fv(U.L, sinLuz ? VACIO : L); gl.uniform3fv(U.LC, C); gl.uniform1f(U.corte, corte); gl.uniform1f(U.cae, cae); gl.uniform3fv(U.amb, sinLuz ? [1, 1, 1] : ambiente);
  }
  // en Ligero, y en el menú de los celulares, se dibuja uno de cada dos cuadros (30 por segundo): el teléfono descansa y no se calienta
  let resto = 0, ultimo = 0, visto = 0;   // Motor.tapado: true, no se dibuja; un número, un cuadro cada tantos milisegundos
  function cuadro(dt, t) {
    resto += dt; if (calidad === 'baja' || Motor.calmo) { const a = performance.now(); if (a - ultimo < 28) return; ultimo = a; } dt = Math.min(.1, resto); resto = 0;
    if (!perdido && gl.isContextLost()) pierde(); if (perdido || !escena || Motor.pausa || Reloj.rapido || !cv.clientWidth) return;
    const otro = cv.clientWidth * dpr - W > 2 || W - cv.clientWidth * dpr > 2 || Math.abs(cv.clientHeight * dpr - H) > 2; if (Motor.tapado && !otro) { const a = performance.now(); if (a > vela && !(Motor.tapado > 1 && a - visto >= Motor.tapado)) { resto = dt; return; } visto = a; } if (otro) medir();
    sacude = Math.max(0, sacude - dt * 5); const s = sacude * sacude * .09;
    vp = matrizVista(base.d, (marco.x0 + marco.x1) / 2 + pan[0] + Math.sin(t * 71) * s, base.z + pan[1] + Math.cos(t * 83) * s);
    gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    olvida(); gl.useProgram(prog); gl.uniformMatrix4fv(U.VP, false, vp); luz();
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true);
    escena.solido(dt, t);
    gl.enable(gl.BLEND); gl.depthMask(false);
    escena.encima(dt, t);
    luz(true); pintarHumo(t); pintarParticulas(dt);
    gl.useProgram(prog); luz(true); gl.disable(gl.DEPTH_TEST);
    escena.letreros(dt, t);
    gl.bindVertexArray(null);
  }
  /* ---------- el celular se queda sin memoria gráfica ----------
     El navegador borra todo lo dibujado y el tablero quedaba en blanco para siempre. Ahora se espera a que la devuelva, se sube todo otra vez (con menos detalle)
     y la partida sigue donde iba. Si no la devuelve en 6 s, se ofrece recargar */
  let perdido = false, cansado = false, espera = 0, cartel = null;
  function pierde(e) { if (e) e.preventDefault(); if (perdido) return; perdido = true; cv.style.visibility = 'hidden'; clearTimeout(espera); const mira = () => { if (!perdido) return; if (document.hidden) { espera = setTimeout(mira, 2000); return; } avisa(); }; espera = setTimeout(mira, 6000); }
  function vuelve() { cansado = true; prepara(); subidos.forEach(r => { const o = r.deref(); if (o) o.sube(); }); perdido = false; clearTimeout(espera); if (cartel) { cartel.remove(); cartel = null; } cv.style.visibility = ''; medir(); }
  function avisa() { if (cartel) return; cartel = document.createElement('div'); cartel.id = 'sin-tablero'; const p = document.createElement('p'), b = document.createElement('button'); p.textContent = 'Tu celular se quedó sin memoria para dibujar el tablero. Cierra otras pestañas y recarga.'; b.textContent = 'Recargar'; b.className = 'principal'; b.onclick = () => location.reload(); cartel.append(p, b); document.body.append(cartel); }
  function iniciar(canvas, esc) {
    cv = canvas; gl = cv.getContext('webgl2', { alpha: true, antialias: calidad !== 'baja', premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (!gl) throw Error('Este navegador no tiene WebGL2');
    cv.addEventListener('webglcontextlost', pierde); cv.addEventListener('webglcontextrestored', vuelve); prepara();
    escena = esc; medir(); vp = matrizVista(base.d, 0, base.z); Reloj.cuadro(cuadro);
  }
  function prepara() {
    prog = programa(VS, FS); pp = programa(VP_, FP_);
    ['VP', 'M', 'L', 'LC', 'amb', 'brillo', 'dis', 'alfa', 'tam', 'du', 'corte', 'cae'].forEach(n => U[n] = gl.getUniformLocation(prog, n)); UP.VP = gl.getUniformLocation(pp, 'VP');
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    pvao = gl.createVertexArray(); pb = gl.createBuffer(); gl.bindVertexArray(pvao); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, datos.byteLength, gl.DYNAMIC_DRAW);
    [[0, 3, 0], [1, 4, 12]].forEach(([i, n, o]) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, o); }); gl.bindVertexArray(null);
  }
  return {
    pausa: false, calmo: false, tapado: false, velar, PX, PITCH, modelo: M4.modelo, iniciar, medir, hoja, hojaYa, cargarImg, textura, subir, malla, libera, quad, extruir, pinta, aPantalla, alSuelo, particula, estallido, disparo, nube, polvo, sangre, al, uno, cantidad,
    encuadre(m, z) { marco = m; zona = z; if (cv) medir(); },
    pan: (x, z) => { pan[0] = x; pan[1] = z; }, luces: v => luces = v, ambiente: v => ambiente = v, corte: v => corte = v, cae: v => cae = v, sacudir: f => sacude = quieto.matches ? 0 : Math.min(1.4, sacude + f),
    get calidad() { return calidad; }, set calidad(v) { calidad = v; if (cv) medir(); }, get arriba() { return arriba; }, get particulas() { return parts.length; }, get lienzo() { return cv; }
  };
})();
