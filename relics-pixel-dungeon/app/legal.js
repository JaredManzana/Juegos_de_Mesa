/* Privacidad, términos, créditos y contacto (las mismas páginas de privacidad/, terminos/ y creditos/, leídas dentro de una ventana),
   borrar la cuenta y el zoom, que se permite en menús y textos pero no sobre el tablero ni el refugio. */
const Legal = (() => {
  const $ = s => document.querySelector(s), CORREO = 'mikecraftmarques@gmail.com';
  const NOMBRES = { privacidad: 'Privacidad', terminos: 'Términos', creditos: 'Créditos y licencia', contacto: 'Contacto' };
  const CONTACTO = `<p>Responsable: Arturo Marquez (Jared Manzana).</p><p>Correo: <strong>${CORREO}</strong></p><p>Dirección: San Isidro, Mariscal Cáceres, Camaná, Arequipa, Perú.</p><p><button type="button" class="copia-correo">Copiar correo</button></p>`;
  let antes = null, pedido = 0;
  async function abre(cual, ancla) {
    const v = $('#legal'), t = v.querySelector('.legal-t'), n = ++pedido; if (!v.classList.contains('ve')) antes = document.activeElement;
    v.querySelector('h1').textContent = NOMBRES[cual]; v.classList.add('ve'); $('#legal-x').focus({ preventScroll: true });
    if (cual === 'contacto') { t.innerHTML = CONTACTO; t.querySelector('.copia-correo').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(CORREO); b.textContent = 'Copiado'; } catch { b.textContent = 'Cópialo a mano'; } }; return; }
    t.textContent = 'Cargando…';
    try {
      const r = await fetch(cual + '/index.html'); if (!r.ok) throw Error(r.status); const d = new DOMParser().parseFromString(await r.text(), 'text/html'); if (n !== pedido) return;   // es un archivo nuestro
      t.innerHTML = d.querySelector('article').innerHTML; t.scrollTop = 0; if (ancla) { const h = t.querySelector('#' + ancla); if (h) t.scrollTop = h.offsetTop - t.offsetTop; }
    } catch { if (n === pedido) t.textContent = 'No se pudo cargar. Revisa tu internet y prueba otra vez.'; }
  }
  function cierra() { pedido++; $('#legal').classList.remove('ve'); if (antes && antes.isConnected) antes.focus({ preventScroll: true }); }

  /* ---------- borrar la cuenta ---------- */
  function borrar() {
    const v = $('#borra'), f = v.querySelector('form'); f.reset(); v.querySelector('.error').textContent = ''; v.querySelector('h1').textContent = '¿Borrar tu cuenta?'; v.classList.add('ve'); f.clave.focus({ preventScroll: true });
  }
  async function confirma(e) {
    e.preventDefault(); const v = $('#borra'), f = e.currentTarget, b = f.querySelector('.principal'), mal = t => { v.querySelector('.error').textContent = t; if (t) Sonido.suena('error'); };
    if (b.disabled) return; if (!f.clave.value) return mal('Escribe tu contraseña.');
    mal(''); b.disabled = true; b.textContent = 'Borrando…';
    const r = await Acceso.borra(f.clave.value);
    if (r) { mal(r); b.disabled = false; b.textContent = 'Borrar para siempre'; }
  }

  /* ---------- zoom ---------- */
  const META = 'width=device-width,initial-scale=1,viewport-fit=cover,';
  let libre = null;
  function zoom() {
    const ve = s => $(s)?.classList.contains('ve'), si = !!(ve('#legal') || ve('#borra') || ve('#ajustes') || ve('#ver') || ve('#entrada') || document.body.classList.contains('en-menu') && !$('#marco-refugio'));
    if (si === libre) return; libre = si; document.documentElement.classList.toggle('con-zoom', si);
    $('meta[name=viewport]').content = META + (si ? 'maximum-scale=5' : 'maximum-scale=1,user-scalable=no');   // volver a 1 también deshace el zoom que hubiera
  }

  function iniciar() {
    document.addEventListener('click', e => { const a = e.target.closest('[data-doc]'); if (!a) return; e.preventDefault(); abre(a.dataset.doc, a.dataset.ancla); });
    $('#legal').addEventListener('click', e => { if (e.target === $('#legal') || e.target.closest('#legal-x')) return cierra(); const a = e.target.closest('.legal-t a'); if (a && !/^(https?:|mailto:)/.test(a.getAttribute('href'))) e.preventDefault(); });
    $('#b-borra-cuenta').onclick = borrar; $('#borra form').onsubmit = confirma; $('#borra .no').onclick = () => $('#borra').classList.remove('ve');
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      for (const s of ['#legal', '#borra', '#ajustes']) if ($(s).classList.contains('ve')) { e.stopImmediatePropagation(); if (s === '#legal') cierra(); else $(s).classList.remove('ve'); return; }
    }, true);
    const m = new MutationObserver(zoom); for (const s of ['#ajustes', '#ver', '#entrada', '#legal', '#borra']) m.observe($(s), { attributes: true, attributeFilter: ['class'] });
    m.observe(document.body, { attributes: true, attributeFilter: ['class'], childList: true }); zoom();   // childList: el refugio entra como un marco
  }
  iniciar();
  return { abre, cierra };
})();
