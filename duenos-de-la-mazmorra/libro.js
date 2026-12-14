/* El libro: cómo se juega Dueños de la Mazmorra */
(() => {
const d = (n) => `<img class="dibujo" src="img/${n}.png?v=1" alt="">`;
const PAGINAS = [
['La meta', `${d('corona')}<p>Gana quien quede con dinero cuando <b>todos los demás hayan quebrado</b>. Juegan de 2 a 8, personas o bots.</p>
<p>Si el anfitrión puso límite de tiempo, al acabarse gana quien tenga más <b>patrimonio</b>: dinero, propiedades (las hipotecadas valen la mitad) y edificios.</p>
<h3>Para entrar</h3><ul><li>Uno toca <b>Crear sala nueva</b> y pasa el código de 4 letras.</li><li>Los demás ponen su nombre, el código y tocan <b>Unirme</b>.</li><li>Cada quien elige personaje en la sala.</li></ul>`],
['Tu turno', `${d('libro')}<ul><li>Al empezar todos tiran los dados: <b>el número más alto abre</b>; los empatados vuelven a tirar.</li>
<li>Cada quien empieza con 1500 de oro (se puede cambiar).</li>
<li>Toca <b>Tirar dados</b>, tu personaje avanza y pasa lo que diga la casilla.</li>
<li><b>Dobles:</b> vuelves a tirar. <b>Tres dobles seguidos:</b> al calabozo.</li>
<li>Cuando acabes, toca <b>Terminar turno</b>.</li>
<li>Cada vez que <b>pasas por La Entrada</b> cobras 200.</li></ul>
<p>Construir, hipotecar y proponer tratos se puede <b>en cualquier momento</b>, también en turnos ajenos.</p>`],
['Comprar y subastar', `${d('oro')}<p>Si caes en una sala, portal o servicio <b>sin dueño</b>, puedes comprarlo al precio que marca.</p>
<p>Si no quieres (o no puedes), <b>se subasta</b> y puede pujar cualquiera, incluido tú.</p>
<ul><li>Toca +1, +10, +50 o +100 para subir.</li><li>Cada puja alarga el reloj.</li><li><b>Me retiro</b> te saca de esa subasta.</li><li>Gana la puja más alta cuando se acaba el tiempo o todos se retiran.</li><li>Solo puedes pujar el dinero que tienes; puedes hipotecar en plena subasta para juntar más.</li></ul>`],
['Alquiler', `${d('m_rat').replace('class="dibujo"', 'class="dibujo" style="width:88px;height:44px;object-fit:cover;object-position:left"')}<p>Si caes en algo de otro, le pagas alquiler.</p>
<ul><li><b>Salas:</b> lo que dice su escritura. Si el dueño tiene <b>todo el color</b> sin edificios, cobra el doble.</li>
<li><b>Portales:</b> 25, 50, 100 o 200 según cuántos tenga (1 a 4).</li>
<li><b>Antorchas y Pozo:</b> 4 veces los dados con uno; 10 veces con los dos.</li>
<li><b>Hipotecada:</b> no cobra nada.</li></ul>
<p>El alquiler se cobra solo. Con la regla <b>«Hay que pedir el alquiler»</b>, el dueño debe tocar <b>Cobrar</b> antes de que tire el siguiente, o lo pierde.</p>`],
['Puestos y castillos', `${d('castillo0')}<ul><li>Necesitas <b>todas las salas de un color</b> y ninguna hipotecada.</li>
<li>Se edifica <b>parejo</b>: no puedes poner el 2.º puesto en una sala si otra del color aún no tiene el 1.º.</li>
<li>Hasta 4 puestos; el quinto edificio es un <b>castillo</b> (devuelves los 4 puestos a la banca).</li>
<li>La banca solo tiene <b>32 puestos y 12 castillos</b>. Si quedan pocos y varios quieren, <b>se subastan</b>.</li>
<li>Se venden a <b>mitad de precio</b>, también parejo. Si no hay 4 puestos para deshacer un castillo, usa «Vender todo el color».</li></ul>
<p>Todo esto está en <b>Mis salas</b>.</p>`],
['Hipotecas', `${d('llave')}<ul><li>Hipotecar te da <b>la mitad del precio</b>. Antes hay que vender los edificios de ese color.</li>
<li>Levantar la hipoteca cuesta esa mitad <b>más 10 %</b>.</li>
<li>Si recibes una propiedad hipotecada (por trato o quiebra) pagas ya un 10 %, o la levantas en ese momento. Si solo pagas el 10 %, al levantarla después se cobra otra vez.</li></ul>`],
['Tratos', `${d('pergamino')}<p>Toca <b>Tratos</b>, elige con quién y marca qué das y qué pides: oro, salas, portales, servicios y llaves del calabozo.</p>
<ul><li>El otro puede <b>aceptar</b>, <b>rechazar</b> o hacer una <b>contraoferta</b>.</li>
<li>No se pueden cambiar salas de un color con edificios: véndelos primero.</li>
<li>Usa el <b>Chat</b> para negociar.</li></ul>`],
['El calabozo', `${d('jaula')}<p>Vas preso si caes en <b>¡Guardia!</b>, si una carta lo dice o si sacas tres dobles. No cobras La Entrada en ese viaje.</p>
<h3>Para salir</h3><ul><li>Paga <b>50</b> antes de tirar.</li><li>Usa una <b>llave</b> (de Pergamino o Cofre).</li><li>Saca <b>dobles</b>: sales y avanzas, pero no repites.</li><li>Al <b>tercer intento fallido</b> pagas 50 y avanzas.</li></ul>
<p>Preso igual cobras alquiler, construyes y haces tratos. Si solo pasas por el Calabozo estás <b>de visita</b>: no pasa nada.</p>`],
['Casillas y cartas', `${d('cofre')}<table><tr><td><b>Pergamino</b> y <b>Cofre</b></td><td>Sacas una carta: viajar, cobrar, pagar, reparaciones, llave o calabozo.</td></tr>
<tr><td><b>Cuota del Gremio</b></td><td>Pagas 200.</td></tr><tr><td><b>Tributo al Rey Rata</b></td><td>Pagas 100.</td></tr>
<tr><td><b>Fogata</b></td><td>Descanso. Con la regla «Bote en la fogata», te llevas lo pagado en multas, cuotas y cartas.</td></tr>
<tr><td><b>¡Guardia!</b></td><td>Directo al calabozo.</td></tr></table>`],
['Deudas y quiebra', `${d('m_mimic').replace('class="dibujo"', 'class="dibujo" style="width:88px;height:44px;object-fit:cover;object-position:left"')}<p>Si no te alcanza para pagar, la partida espera a que juntes: <b>vende edificios, hipoteca o haz un trato</b>. En cuanto tengas suficiente se paga solo.</p>
<p>Si no puedes, toca <b>Declarar quiebra</b>:</p><ul><li><b>Debías a un jugador:</b> se queda con tu dinero, propiedades y llaves (tus edificios se venden a mitad de precio).</li><li><b>Debías a la banca:</b> tus propiedades se subastan una por una.</li></ul>`],
['Apurar y saltar', `${d('antorcha')}<p>¿Alguien se demora? Desde los <b>30 segundos</b> de espera:</p>
<ul><li><b>¡Apúrate!</b> (el botón grande): le tiembla la pantalla y le vibra el celular.</li>
<li><b>Saltar:</b> se vota. Si la mayoría acepta, el juego hace lo mínimo por esa persona: tira, no compra, se retira de subastas y paga hipotecando.</li></ul>
<p>Sirve igual cuando alguien se desconecta.</p>`],
['Opciones de la sala', `${d('pocion')}<ul><li><b>Dinero inicial:</b> 1000, 1500 o 2000.</li><li><b>Subastas:</b> se pueden apagar.</li><li><b>Límite de tiempo:</b> para partidas cortas.</li><li><b>Repartir 2 propiedades</b> al empezar (partida rápida).</li><li><b>Doble en La Entrada:</b> caer justo da 400.</li><li><b>Bote en la fogata.</b></li><li><b>El preso no cobra.</b></li><li><b>Hay que pedir el alquiler.</b></li></ul>`],
['Si algo falla', `${d('m_ghost').replace('class="dibujo"', 'class="dibujo" style="width:88px;height:44px;object-fit:cover;object-position:left"')}<ul><li><b>No conecta:</b> revisen el código. El anfitrión debe tener el juego abierto en pantalla. Con datos móviles, prueben wifi.</li>
<li><b>Me salí:</b> entra con el mismo código y el mismo nombre.</li><li><b>Se cerró al anfitrión:</b> que abra el juego y toque «Retomar la partida».</li>
<li><b>Pantalla completa en iPhone:</b> Compartir → «Agregar a inicio» y ábrelo desde ese icono.</li><li><b>Música:</b> el botón ♪ la apaga o la prende; en ☰ Menú eliges la canción. Suena tras el primer toque.</li><li><b>Sin sonido:</b> mira en ☰ Menú y el volumen del celular.</li><li><b>Se ve raro tras un cambio:</b> recarga la página.</li></ul>`]
];
let pag = 0;
function pinta() {
  const l = document.getElementById('libro');
  l.innerHTML = `<header>${PAGINAS.map((p, i) => `<button data-pag="${i}" class="${i === pag ? 'sel' : ''}">${p[0]}</button>`).join('')}<button data-cerrar style="margin-left:auto">✕ Cerrar</button></header>
  <article class="pasa"><h2>${PAGINAS[pag][0]}</h2>${PAGINAS[pag][1]}</article>
  <footer><button data-pag="${pag - 1}" ${pag ? '' : 'disabled'}>‹ Anterior</button><span>Hoja ${pag + 1} de ${PAGINAS.length}</span><button data-pag="${pag + 1}" ${pag < PAGINAS.length - 1 ? '' : 'disabled'}>Siguiente ›</button></footer>`;
  const s = l.querySelector('header .sel'); s.parentNode.scrollLeft = s.offsetLeft - 80;
}
window.Libro = {
  abre() { pinta(); document.getElementById('libroVelo').hidden = false },
  paginas: PAGINAS.length
};
document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('libroVelo').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (e.target.id === 'libroVelo' || (b && 'cerrar' in b.dataset)) e.currentTarget.hidden = true;
    else if (b && b.dataset.pag != null) { pag = +b.dataset.pag; pinta() }
  });
});
})();
