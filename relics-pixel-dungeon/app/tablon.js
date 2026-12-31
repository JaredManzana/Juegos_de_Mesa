/* Tablón: anuncios y encuestas que Jared escribe en el taller (herramientas/taller.py). Salen de tablon.json, aparte de las versiones del juego,
   y los votos van a Supabase (datos/supabase-encuestas.sql), uno por cuenta. Si algo falla, el juego sigue igual. */
const Tablon = (() => {
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, L = localStorage, VISTO = 'relics.tablon', PRUEBA = 'relics.votos';
  const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' '), fecha = f => { const [a, m, d] = String(f).split('-').map(Number); return MES[m - 1] ? `${d} de ${MES[m - 1]} de ${a}` : ''; };
  let lista = [], votos = {}, mios = {}, aviso = {};
  const lee = k => { try { return JSON.parse(L.getItem(k)) || {}; } catch { return {}; } }, texto = (x, n) => String(x == null ? '' : x).slice(0, n), hay = x => /^[a-z0-9-]{3,60}$/.test(x.id) && x.titulo;
  async function carga() {
    try { const r = await fetch((EN_WEB ? '' : '../datos/') + 'tablon.json?t=' + Math.floor(Date.now() / 6e4), { cache: 'no-store' }); if (!r.ok) return; const d = await r.json();
      lista = (Array.isArray(d.avisos) ? d.avisos : []).filter(x => x && hay(x) && x.publicado !== false).map(x => ({ id: x.id, encuesta: x.tipo === 'encuesta', titulo: texto(x.titulo, 80), texto: texto(x.texto, 1200), fecha: x.fecha, importante: !!x.importante, cerrada: !!x.cerrada, opciones: (Array.isArray(x.opciones) ? x.opciones : []).slice(0, 6).map(o => texto(o, 60)) }));
      Premios.dados(d.titulos); Estilo.punto();
    } catch { return; } cinta(); if ($('#menu').dataset.p === 'tablon') pinta();
  }
  // en el inicio: lo importante más nuevo; si no hay, lo último
  function cinta() { const b = $('#b-tablon'), x = lista.find(x => x.importante) || lista[0], ya = lee(VISTO); b.hidden = !x; if (!x) return; b.classList.toggle('importa', x.importante); b.querySelector('span').textContent = x.titulo; b.querySelector('small').textContent = x.encuesta && !x.cerrada ? 'Vota' : 'Leer'; b.querySelector('.punto').hidden = lista.every(x => ya[x.id]); }
  async function cuentas() {
    const l = lista.filter(x => x.encuesta).map(x => x.id); if (!l.length) return;
    if (!EN_WEB) { mios = lee(PRUEBA); votos = {}; for (const i in mios) votos[i] = { [mios[i]]: 1 }; return; }
    try { const v = {}; for (const f of await Acceso.rpc('relics_votos_de', { p_encuestas: l })) (v[f.encuesta] = v[f.encuesta] || {})[f.opcion] = +f.votos; votos = v; } catch {}
    if (Acceso.usuario()) try { const m = {}; for (const f of await Acceso.rpc('relics_mis_votos', {}, true)) m[f.encuesta] = f.opcion; mios = m; } catch {}
  }
  async function vota(x, i, b) {
    b.parentNode.querySelectorAll('button').forEach(q => q.disabled = true); let ok = false; aviso[x.id] = '';
    if (!EN_WEB) { L.setItem(PRUEBA, JSON.stringify({ ...lee(PRUEBA), [x.id]: i })); ok = true; } else if (!Acceso.usuario()) aviso[x.id] = 'Entra con tu cuenta para votar.'; else try { ok = await Acceso.rpc('relics_vota', { p_encuesta: x.id, p_opcion: i }, true) === true; } catch {}
    if (ok) { Sonido.suena('boton'); await cuentas(); mios[x.id] = i; } else aviso[x.id] = aviso[x.id] || 'No se pudo votar. Prueba dentro de un rato.'; pinta(true);
  }
  function encuesta(x) {
    const d = el('div', 'encuesta'), v = votos[x.id] || {}, yo = mios[x.id], t = x.opciones.reduce((s, _, i) => s + (v[i] || 0), 0), ve = x.cerrada || yo != null;
    x.opciones.forEach((o, i) => { const n = v[i] || 0, b = el('button', 'voto' + (yo === i ? ' mio' : '')), p = t ? Math.round(n * 100 / t) : 0; if (ve) { const r = el('i'); r.style.width = p + '%'; b.append(r); } b.append(el('span', '', o)); if (ve) b.append(el('b', '', p + ' %')); b.disabled = x.cerrada; if (!x.cerrada) { b.setAttribute('aria-pressed', yo === i); b.onclick = () => yo !== i && vota(x, i, b); } d.append(b); });
    const s = t === 1 ? '1 voto' : t + ' votos'; d.append(el('small', '', aviso[x.id] || (x.cerrada ? 'Encuesta cerrada. ' + s + '.' : ve ? s + '. Puedes cambiar el tuyo.' : 'Toca una opción para votar.'))); return d;
  }
  async function pinta(ya) {
    const c = $('#tablon'), dib = () => { const y = c.scrollTop; c.replaceChildren(...lista.map(x => { const a = el('article', x.importante ? 'importa' : ''), h = el('div', 'cab-t'); if (x.importante) h.append(el('b', 'sello', 'Importante')); if (x.encuesta) h.append(el('b', 'sello enc', 'Encuesta')); h.append(el('small', '', fecha(x.fecha))); a.append(h, el('h3', '', x.titulo)); if (x.texto) a.append(el('p', '', x.texto)); if (x.encuesta) a.append(encuesta(x)); return a; })); if (!lista.length) c.append(el('p', 'solo', 'Todavía no hay anuncios.')); c.scrollTop = y; };
    dib(); L.setItem(VISTO, JSON.stringify(Object.fromEntries(lista.map(x => [x.id, 1])))); cinta(); if (ya === true) return; await cuentas(); if ($('#menu').dataset.p === 'tablon') dib();
  }
  function iniciar() { carga(); setInterval(() => !document.hidden && document.body.classList.contains('en-menu') && carga(), 6e5); }
  return { iniciar, pinta, carga };
})();
