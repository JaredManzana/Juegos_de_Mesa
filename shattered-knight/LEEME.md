# Shattered Knight (v1.0)

Juego de mazmorras cooperativo estilo Soul Knight, hecho con los assets de Pixel Dungeon. Hasta 4 jugadores en línea, 6 dificultades y 20 jefes.

## Cómo se juega
- Se abre `index.html` desde un servidor web (por ejemplo `python3 -m http.server` en esta carpeta) o desde GitHub Pages. No instala nada.
- Teclado: WASD mover · ratón apuntar y atacar · Espacio habilidad · Q cambiar arma · E interactuar · Esc pausa.
- Celular: joystick izquierdo, botón ⚔ (arrastrar para apuntar), ★ habilidad, ⇄ arma, ✋ interactuar.
- Multijugador: uno toca «Crear sala» y comparte el código o el enlace (`?sala=CODIGO`). Manda quien crea la sala (PeerJS + TURN de ExpressTURN, ver el cuaderno).
- La dificultad escala con los jugadores (más vida y más enemigos) en `porJugadores()` de `js/datos.js`.

## Qué trae
- 6 héroes con habilidad y pasiva, 27 armas (4 rarezas y sufijos al azar), 18 reliquias, tienda, altares, fuentes, cofres y barriles.
- 5 biomas × 4 jefes cada uno (20 jefes con ataques propios y 3 fases). Cada 3 pisos hay jefe.
- Dificultades: Fácil (6 pisos), Normal (9), Difícil (12), Pesadilla (15), Calvario (18) e Imposible (infinito).
- Taller de mejoras permanentes con gemas (se guardan en el navegador).

## Archivos
- `js/datos.js` héroes, armas, enemigos, jefes, dificultades · `js/mapa.js` pisos · `js/sim.js` reglas del juego (solo corre en el anfitrión)
- `js/red.js` sala en línea y «fotos» de la partida · `js/render.js` y `js/hud.js` dibujo · `js/audio.js` música y sonido · `js/main.js` menús y controles
- `herramientas/preparar.py` copia los assets de la Biblioteca Pixel Dungeon y genera `js/atlas.js`.

## Cuenta de la comunidad
`index.html` carga `../comun/cuenta.js` (si existe) y guarda victorias y récords con el id `shattered-knight`. Para que cuente en el ranking hay que añadir el id a `JUEGOS` en `cuenta.js`, a `GAME_LIST` de la comunidad y ampliar el check de la tabla `partidas` en Supabase.

## Créditos y licencia
Sprites, música y sonidos: Shattered Pixel Dungeon © Evan Debenham y Pixel Dungeon © Watabou, y los mods de la Biblioteca Pixel Dungeon. Por usarlos, este juego se distribuye bajo GPLv3 (archivo `LICENSE`). Conexión: PeerJS (MIT).
