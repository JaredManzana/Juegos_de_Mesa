# Coronas de Niebla (primera versión jugable)

Juego de estrategia en tiempo real para navegador (PC y celular), inspirado en Warcraft 3 pero con razas,
héroes y mapas propios. No usa nada de Blizzard.

**Para jugar:** https://jaredmanzana.github.io/Juegos_de_Mesa/coronas-de-niebla/ (o doble clic en `index.html`).

Versión **alpha**: contra bots o con amigos en línea.

## Qué tiene
- **En línea con amigos** (hasta 4): uno crea la sala y comparte el código o el enlace. Bandos a elección, se pueden sumar bots.
  Se juega desde la página publicada (o un servidor local) y necesita internet. El equipo de quien crea la sala mueve la partida: si lo cierra, se acaba.
  Si alguien se desconecta, la computadora cuida su reino hasta que vuelva a entrar con el mismo código.
- 4 razas con su forma de jugar: El Bastión, La Manada, La Cripta y El Bosque.
- Oro, madera, comida (máximo 100) e impuesto por ejército grande.
- Edificios, 3 niveles de sede, mejoras, cola de producción, punto de reunión, reparar y cancelar.
- 14 héroes (3 por raza y 2 de taberna), 4 habilidades, nivel 10, 6 espacios de objetos, revivir.
- Monstruos neutrales con botín, mercader, mercenarios, taberna, fuente y tienda propia.
- Tipos de ataque y armadura, voladores, asedio, torres, invisibilidad.
- Día y noche, niebla de guerra, minimapa.
- Bots en 3 niveles; de 1 contra 1 a 4 jugadores, también 2 contra 2. 3 mapas.

## Todavía no tiene (siguientes etapas)
1. Más unidades por raza (WC3 tiene unas 12; aquí hay 7) y más habilidades de tropa.
2. Cargar tropas en transportes, comercio de recursos entre aliados, objetos cargados por unidades normales.
3. Campaña con historia y editor de mapas.

## Créditos y licencia
Sprites, baldosas, interfaz, letra, pinturas, música y sonidos: Shattered Pixel Dungeon (c) Evan Debenham, Pixel Dungeon (c) Watabou y Warped Pixel Dungeon.
Por usar esos recursos, el juego se distribuye bajo GPLv3 (archivo LICENSE).
Los edificios se arman juntando piezas de esos recursos. Regla del proyecto: primero los assets; dibujar algo propio es el último recurso.

## Para cambiarlo
`datos.js` números de razas, héroes y objetos · `juego.js` reglas · `bots.js` rivales · `dibujo.js` mapa ·
`ui.js` controles · `inicio.js` menú · `red.js` sala y juego en línea. Para rehacer imágenes desde los assets: `python3 herramientas/hoja.py` (unidades), `edificios.py`, `piel.py`
(suelo, botones, música) y al final `recursos.py`.
Al publicar en internet, sube el número `?v=` de `index.html` en cada cambio.
