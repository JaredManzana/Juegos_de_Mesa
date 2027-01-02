/* Errores, sugerencias y quejas desde dentro del juego (datos/supabase-update-0103.sql). Se leen en el taller, pestaña Reportes.
   Si es urgente, el botón de WhatsApp de la misma ventana (data-wa, lo une menu.js) */
const Opina = (() => {
  const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s); let tipo = 'error', va = false;
  const di = (t, mal) => { const e = $('#opina .nota'); e.textContent = t; e.classList.toggle('mal', !!mal); };
  const marca = () => $$('#opina [data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tipo));
  function abre() { $('#ajustes').classList.remove('ve'); di(''); marca(); $('#opina').classList.add('ve'); }
  const cierra = () => $('#opina').classList.remove('ve');
  async function manda(e) {
    e.preventDefault(); const c = $('#opina textarea'), t = c.value.trim(), b = $('#opina .principal'); if (va) return;
    if (t.length < 8) return di('Cuéntalo con un poco más de detalle.', true);
    if (!Acceso.usuario()) return di('Para enviarlo desde aquí entra con tu cuenta, o escríbenos por WhatsApp.', true);
    va = true; b.disabled = true; di('Enviando…');
    try { const ok = await Acceso.rpc('relics_opina', { p_tipo: tipo, p_texto: t.slice(0, 800), p_version: $('meta[name=version]').content }, true); if (ok) { c.value = ''; di('¡Recibido! Gracias por ayudar a mejorar el juego.'); Sonido.suena('oro'); } else di('Ya mandaste muchos hoy. Si es urgente, usa WhatsApp.', true); }
    catch (x) { di(x && x.estado === 404 ? 'El envío todavía no está disponible. Usa WhatsApp.' : 'No se pudo enviar. Revisa tu internet.', true); }
    va = false; b.disabled = false;
  }
  $$('[data-opina]').forEach(b => b.onclick = abre); $('#opina form').onsubmit = manda; $$('#opina [data-t]').forEach(b => b.onclick = () => { tipo = b.dataset.t; marca(); });
  $('#opina').onclick = e => (e.target === $('#opina') || e.target.closest('.cierra')) && cierra();
  addEventListener('keydown', e => { if (e.key === 'Escape' && $('#opina').classList.contains('ve')) { e.stopImmediatePropagation(); cierra(); } }, true);
  return { abre };
})();
