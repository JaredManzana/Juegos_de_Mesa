# Shattered Ancient (beta)

Juego tipo Dota en pixel art, inspirado en Pixel Dungeon. De 1 contra 1 hasta 5 contra 5, contra bots o con amigos.

Jugar con amigos: uno toca "Crear sala", copia el link y lo manda. Los demas entran, eligen equipo y heroe.
El que crea la sala no debe cerrar el juego: su equipo es el que mueve la partida.

En iPhone, para verlo a pantalla completa: Compartir > Agregar a inicio.

## Creditos y licencia
Sprites, musica y sonidos: Shattered Pixel Dungeon (c) Evan Debenham y Pixel Dungeon (c) Watabou (musica de Kristjan Haaristo).
Por usar esos recursos, este juego se distribuye bajo la licencia GPLv3 (archivo LICENSE).
La conexion entre jugadores usa PeerJS (licencia MIT).

## Novedades (versión 10)
- Señales para el equipo: botón bajo el chat (Atacar, Cuidado, Ayuda) y luego tocar el mapa. En PC: Ctrl+clic ataca, Alt+clic cuidado.
- La vida se recupera en la fuente, detrás del cristal; la fuente quema al enemigo que entra.
- Al canalizar el portal solo se puede cancelar (el pergamino vuelve).
- Cada héroe tiene una pasiva. Bots en Fácil, Normal o Difícil (se elige en la sala).
- Final con el cristal que se rompe, y resumen de la partida.
- Música de batalla propia (musica.js) que entra cuando hay pelea.

## Versiones 11 y 12
- Mapa (mapa.js): línea central, río que la cruza, junglas arriba y abajo con 12 campamentos, mesetas con rampas y el foso de Goo en el río. Desde abajo no se ve lo que está arriba, y atacar hacia arriba falla 1 de cada 4.
- Fuente nueva (estanque con estatua).
- Objetos nuevos: Claridad, Mango, Hierba curativa, Rama de hierro, Lente etérea, Varita mágica, Botas de fase, Botas arcanas y Cota espinada.

- Jungla rehecha con pasto y arboles. Los dibujos de `img/bosque.png`, `img/wfeat.png` y `img/arboles.png` vienen de Warped Pixel Dungeon (derivado de Shattered Pixel Dungeon, GPLv3).

## Versión 13
- Mapa 40% más largo y con más jungla: 24 campamentos con murciélagos, serpientes (esquivan), arañas (envenenan), esqueletos, brutos, escorpiones (atacan de lejos) y gólems, además de slimes y cangrejos.
- El cristal solo se puede atacar después de romper las dos barricadas (y la torre interior). En el minuto 20 el derrumbe tumba todo a la vez.
- Tienda por categorías (Uso, Piezas, Raras, Apoyo, Magia, Defensa, Armas), recetas de hasta 4 piezas y en cadena, con 32 objetos nuevos y la Lente etérea convertida en receta (objetos.js).
- Chat: frases rápidas o escribir, para el equipo o para todos (en PC: Enter escribe al equipo, Shift+Enter a todos).
- Arreglado: un cuelgue que podía ocurrir en partidas largas al caer las dos barricadas.
- Sala en línea distinta de la versión anterior: todos deben recargar.

## Versión 14
- Tienda rehecha (tienda.js): pestaña Guía (qué sacar al empezar, en los primeros minutos, lo principal, para el final y según cómo vaya la pelea, distinto para cada héroe), Piezas y Objetos en columnas, y una ficha con título aparte, números, qué hace y cuándo sacarlo. Vender pide tocar el botón Vender.
- Si no eliges meta, el juego sugiere el siguiente objeto de la guía.
- Letra más nítida (también en celulares de pantalla densa).
- La experiencia se gana un 25% más despacio.
