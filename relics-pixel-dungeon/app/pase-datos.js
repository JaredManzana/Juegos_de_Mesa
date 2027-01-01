/* Pase: los 30 niveles, las misiones y los contadores. Se carga en el juego y en el refugio.
   Los números de verdad los lleva la base (datos/supabase-pase.sql): si se cambia un premio o una misión, cambiarlo en los dos sitios. */
const PaseDatos = (() => {
  const L = localStorage, lee = (k, si) => { try { return JSON.parse(L.getItem(k)) ?? si; } catch { return si; } }, pon = (k, v) => { try { L.setItem(k, JSON.stringify(v)); } catch { /* sin sitio */ } };
  const PASO = 100, PASO_FIN = 200, NIVELES = 30, PRECIO = 200, GUARDA = 3, VALE_MISION = 30, CASA = 'Ya está en Construir, dentro de tu refugio.';
  // t: clase; n: rocío; id: con qué nombre lo usa el resto del juego; como: qué se hace con él
  const R = n => ({ t: 'rocio', n, nom: n + ' de rocío', como: 'Ya está en tu refugio.' }), S = () => ({ t: 'sobre', nom: 'Sobre de Goo', como: 'Trae 5 cartas brillantes. Se guarda en tu Inventario.' });
  const P = [S(), R(80), { t: 'sticker', id: 'saluda', nom: 'Rata que saluda', como: 'Emote para hablar con tu rival.' }, { t: 'casa', id: 'barriles', nom: 'Barriles', como: CASA }, { t: 'dorso', id: 'rejilla', nom: 'Dorso de rejilla', como: 'El revés de tus cartas. Tu rival lo ve.' },
    R(100), { t: 'casa', id: 'desague', nom: 'Desagüe', como: CASA }, S(), { t: 'sticker', id: 'burla', nom: 'Gnoll burlón', como: 'Emote para hablar con tu rival.' }, { t: 'mascota', id: 'rata-albina', nom: 'Rata albina', como: 'Te espera en tu refugio.' },
    R(120), { t: 'marco', id: 'tuberia', nom: 'Marco de tubería', como: 'El marco de tu retrato en el perfil.' }, { t: 'casa', id: 'antorchas', nom: 'Antorchas', como: CASA }, { t: 'sticker', id: 'aplauso', nom: 'Cangrejo que aplaude', como: 'Emote para hablar con tu rival.' }, { t: 'tablero', id: 'inundada', nom: 'Tablero inundado', como: 'Elígelo en Inventario, En partida.' },
    R(150), S(), { t: 'casa', id: 'fuente', nom: 'Fuente de piedra', como: CASA }, { t: 'titulo', id: 'matarratas', nom: 'Título «Matarratas»', como: 'Se ve junto a tu nombre.' }, { t: 'victoria', id: 'goo', nom: 'Victoria: Goo estalla', como: 'Sale cada vez que ganas.' },
    R(180), { t: 'sticker', id: 'furia', nom: 'Goo furioso', como: 'Emote para hablar con tu rival.' }, { t: 'casa', id: 'obra', nom: 'Suelo y pared', como: 'Para construir en tu refugio, con piedra.' }, S(), { t: 'vale', id: 'oro', nom: 'Carta dorada', como: 'La carta que tú elijas, en dorado.' },
    R(220), { t: 'borde', id: 'baba', nom: 'Baba de Goo', como: 'El marco de tus cartas. Tu rival lo ve.' }, S(), R(250), { t: 'mascota', id: 'mini-goo', nom: 'Mini Goo', como: 'La mascota te espera en tu refugio.' }];
  const premio = n => n <= NIVELES ? P[n - 1] : S(), nivel = p => p < NIVELES * PASO ? Math.floor(p / PASO) : NIVELES + Math.floor((p - NIVELES * PASO) / PASO_FIN);
  // cada día salen una de cada grupo, las mismas para todos. k: qué se cuenta; n: cuánto pide; i: su dibujo en la hoja de iconos
  const MIS = [
    [['juega', 2, 'Juega 2 partidas'], ['dano', 25, 'Quítale 25 de vida al héroe rival'], ['gana', 1, 'Gana una partida'], ['bajas', 6, 'Vence 6 criaturas'], ['cartas', 20, 'Juega 20 cartas']],
    [['criatura', 8, 'Invoca 8 criaturas'], ['arrojadizo', 5, 'Lanza 5 arrojadizos'], ['consumible', 4, 'Usa 4 consumibles'], ['edificio', 2, 'Construye 2 edificios'], ['trampa', 2, 'Coloca 2 trampas']],
    [['riega', 5, 'Riega 5 plantas'], ['pica', 8, 'Rompe 8 piedras'], ['mima', 3, 'Acaricia 3 veces a tus criaturas'], ['siembra', 6, 'Siembra 6 semillas'], ['vende', 20, 'Gana 20 de rocío vendiendo cosecha'], ['cosecha', 4, 'Cosecha 4 plantas']]];
  const CERO = Date.UTC(2027, 0, 1), dia = (d = 0) => new Date(Date.now() - 5 * 36e5 + d * 864e5).toISOString().slice(0, 10), num = d => Math.round((Date.parse(d + 'T00:00:00Z') - CERO) / 864e5), masDias = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);   // día de Lima, como la base
  const cual = (d, i, c = 0) => { const n = num(d), g = MIS[i], m = (i === 1 ? n * 2 + Math.floor(n / 5) : n) + c; return g[(m % g.length + g.length) % g.length]; }, texto = k => { for (const g of MIS) for (const q of g) if (q[0] === k) return q[2]; return ''; };
  // lo hecho cada día: { dia: { juega: 2 } }. Una misión suma su día y los dos siguientes
  const AV = 'relics.pase.avance', SIRVE = new Set([...MIS.flat().map(q => q[0]), 'estelar']), avance = () => { const a = lee(AV, {}), q = {}; for (let i = 0; i < GUARDA; i++) { const d = dia(-i); if (a[d]) q[d] = a[d]; } return q; };
  function suma(k, n = 1) { if (!SIRVE.has(k) || !(n > 0)) return; const a = avance(), d = dia(); a[d] = a[d] || {}; a[d][k] = Math.min(999, (a[d][k] || 0) + Math.floor(n)); pon(AV, a); }
  const hecho = (a, d, k) => { let n = 0; for (let i = 0; i < GUARDA; i++) n += ((a[masDias(d, i)] || {})[k]) || 0; return n; };
  // lo último que dijo la base, para no esperar: { u, d }
  const copia = () => { const c = lee('relics.pase', null); return c && c.d ? c.d : null; }, tengo = (t, id) => { const c = copia(); return !!c && Array.isArray(c.r) && c.r.some(n => n <= NIVELES && P[n - 1] && P[n - 1].t === t && P[n - 1].id === id); };
  return { P, MIS, PASO, PASO_FIN, NIVELES, PRECIO, GUARDA, VALE_MISION, premio, nivel, dia, num, masDias, cual, texto, avance, suma, hecho, copia, tengo, lee, pon };
})();
