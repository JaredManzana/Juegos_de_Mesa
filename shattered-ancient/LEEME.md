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

## Versión 15
- Arriba salen todos los héroes con vida y maná; al rival que no ves no se le muestra, y a los caídos se les ve la cuenta para volver.
- Señales como en Dota: un toque avisa donde estás, arrastrando se pone donde quieras, sobre un enemigo (atacar) o un compañero. Sobre tu vida, maná, habilidad u objeto lo dice al equipo. Señal nueva de Retirada y frases «Regresa a base» y «Ataquemos a Goo».
- Jungla repartida (7 campamentos por cuarto), sin el muro junto a la línea; la base en alto con escalinatas y el río hundido.
- Torre nueva junto a las barricadas, botón Fortificar, edificios más duros y ya no se derrumban solos. Desde el minuto 20 el equipo que va ganando recibe refuerzos.
- Reaparecer tarda según cómo vaya la partida; se puede pagar para revivir (una vez cada 5 minutos).
- Goo: grito, charcos de ácido, embestida y crías; no se cura mientras quede alguien en su cueva; su corazón cae al suelo y lo recoge quien llegue.
- Se ve el alcance al atacar, tocar varias veces vale como mantener, fija al héroe más herido que no huya y a los neutrales si no hay otra cosa.

## Versión 16
- Escudo de fortificar, alcance de ataque, áreas de habilidades y zonas en pixel art.
- PC: habilidades Q E R F (Ctrl + tecla para subirlas), objetos 2 3 4 Z X C (se ordenan arrastrando), lanzado rápido donde está el cursor (mantener muestra el alcance), clic derecho para mover y atacar, rueda para la tienda, K rueda de mensajes, Enter chat, Alt + clic para señales, G cambiar blanco, Espacio volver a tu héroe.
- Dentro de la partida el navegador no usa sus atajos; en pantalla completa con Chrome o Edge tampoco Ctrl+W.

## Versión 17
- Modo computadora: se activa al usar el teclado (y se apaga al tocar la pantalla). Menú inferior como en Dota, con el mapa abajo a la izquierda y el oro y la tienda abajo a la derecha.
- Clic en un enemigo, aliado, tropa o torre: el menú muestra su vida, maná, habilidades y objetos.
- Rueda del ratón para alejar la cámara. Escape sale de la pantalla completa.
- Tab cambia de blanco; la tecla | (arriba de Tab) muestra a todos. V, Ctrl+clic o Alt+clic para señales.
- Auto ataque que se puede apagar (ajustes o botón del menú). Clic derecho cerca de un enemigo también lo ataca.
- Flechas, lanzas, dardos y bolas de energía en los disparos; animación propia para cada habilidad y objeto, con su dibujo y nombre sobre el héroe.

## Versión 18
- Explicación de cada habilidad y objeto al poner el ratón encima, o manteniendo el dedo en el celular.
- Los monstruos de la jungla tienen habilidades (activas y pasivas); los más fuertes dos o tres.
- Casco Dominador: controlas un monstruo o tropa. 1 selecciona todo, Tab alterna, Espacio tu héroe, clic derecho les da órdenes.
- En computadora W A S D (y flechas) mueven la cámara; el héroe va con clic derecho.
- Señales solo con Alt + clic (o V). Cambiar blanco pasa a la G.

## Versión 19
- Arreglado: las tropas de línea no avanzaban (error de la versión 18).
- Día y noche de 4 minutos cada uno. De noche se ve menos (el pícaro y la cazadora casi no pierden vista), antorchas, héroes y edificios alumbran, y murciélagos y arañas atacan más rápido.
- Intro sin paseo rápido: dos tomas lentas con fundido.
- Menú principal nuevo, con los héroes y sus habilidades.

## Versión 20
- 11 héroes nuevos (17 en total): Carnicero, Espadachín, Sombra, Rey caído, Verdugo, Hechicera, Rompetierra, Tirador, Liche, Pugna y Arcanista.
- Arcanista: tres elementos (Cuarzo, Viento, Ascua) y diez hechizos según los tres últimos que toques.
- Habilidades pasivas, hechizos que se cortan si te mueves, paredes que bloquean, tótems y espíritus invocados.
- Código nuevo: heroes2.js (datos), poderes.js (efectos en la partida), efectos2.js (animaciones).

## Versión 21
- 20 héroes más (37 en total): Piromante, Hechicero, Tronador, Reina oscura, Jinete lunar, Ventolera, Antimago, Cronomante, Caballero, Cazamareas, Rey rata, Erizo, Curandero vudú, Encantador, Segador, Víbora, Acechador, Vacío, Comandante y Autómata.
- Selección de héroe con todos a la vista.
- Código nuevo: heroes3.js, poderes2.js, efectos3.js.

## Versión 22
- Centinela (da visión) y Centry (descubre invisibles y centinelas rivales). Se apuntan y se plantan; 3 golpes los rompen.
- 20 objetos nuevos, en la pestaña "Mas" de la tienda, y la Gema de la verdad.
- PC: la cámara ya no sigue al héroe. Espacio una vez lo elige; dos veces seguidas lleva la cámara. V elige tus tropas controladas y T señala.
- Código nuevo: objetos2.js, efectos4.js.
- Comandante más débil: duelo +6 (tope 48), dura menos, menos vida, daño y contraataque.

## Versión 23
- Mapa nuevo como el de Dota: 3 lineas (arriba, medio y abajo), rio en diagonal, torres del medio mas cerca del rio.
  Tu bando esta abajo a la izquierda; el otro, arriba a la derecha, con tema tetrico.
- Cada linea tiene 3 torres y 2 barricadas. Junto al cristal hay 2 torres mas.
  Se puede atacar las torres de adentro al romper una linea, y el cristal al caer esas 2 torres.
  Sin las barricadas de una linea, por ahi salen tus tropas reforzadas.
- Goo tiene 2 cuevas: de dia abajo, de noche arriba.
- Runas de botin (cada 3 min), runas del rio (agua primero; desde el min 6 dano doble, velocidad, regeneracion,
  invisibilidad, arcana o escudo), lotos, santuarios de sabiduria (cada 7 min), vigias, portales gemelos
  (quedate quieto encima) y el Tormento (min 10, siempre del lado contrario a Goo; devuelve parte del dano).
- El centinela (ward amarillo) es gratis.
- Ping de cada persona (en la sala, en la tabla y bajo su retrato): verde bien, amarillo regular, rojo malo.

## Version 24
- El pergamino de portal lleva a cualquiera de tus torres: tocalo y luego toca la torre (en el mapa o en el minimapa).
  Tocalo dos veces para ir a tu fuente.
- Las bases tienen construcciones y adornos (decorado.js), y los caminos tambien.

## Version 25
- Cuando dos personas no logran conectarse directo, pasan por el servidor de Cloudflare (cercano) en vez del anterior.
  Las claves temporales las entrega un Worker propio (servidor/worker.js). Si falla, se usa el servidor de antes.

## Version 26
- Adornos, edificios, runas, santuarios, portales y el Tormento dibujados con sprites de Pixel Dungeon (ya no con figuras hechas a mano).
- Tropas mucho mas suaves despues del minuto 15, con tope.
- El cristal recibe menos de la mitad de dano que antes y las tropas ya no multiplican tanto contra edificios.

## Version 27
- Adornos a tamano real, sin objetos de inventario ni techos: muros, puertas, pilares, estatuas, barriles y cristales de las casillas de Pixel Dungeon.

## Version 28
- Mapa nuevo siguiendo la disposicion de Dota: lineas metidas hacia dentro, franjas exteriores con portales, lotos, santuario y Tormento, fosos en las puntas del rio, senderos y un arbol por casilla.
- Sin construcciones de adorno en las bases; cuarteles pequenos.
- index.html?mapa abre un visor del mapa entero.

## Version 29
- Mapa ajustado mirando el mapa interactivo actual: jungla de grupos de arboles con senderos anchos y curvos, un brazo de agua por lado, base cuadrada con muralla y fosos pegados al rio cerca del centro.

## Version 30
- Alturas claras: el rio y los brazos van abajo, con orillas de acantilado; terrazas altas en la jungla; escaleras anchas donde cruza un sendero; la base con el mismo estilo.

## Version 31
- Alturas calcadas de una ilustracion de referencia: donde esta lo alto, el agua y cada escalera.
- Acantilados de roca y escaleras de piedra con barandas.

## Version 32
- Rio del medio mas angosto (las primeras torres del medio quedan mas cerca) y con mas bajadas.
- Sin el grupo de arboles de la isla alta, en los dos lados. Goo sin paredes, en el agua.
- Campamentos, runas, Tormentor, loto y portal reubicados segun el mapa de referencia.

## Version 33
- Vuelve la cueva de Goo; rio del medio aun mas angosto.
- Bases nuevas: cesped, calzadas de piedra, plaza del cristal, cerezos, flores, pedestales, barriles y estandartes.
- Cristal al doble de tamano, una torre mas junto a el y la tercera torre de cada linea dentro de la base.

## Version 34
- Cueva de Goo mas grande y entera, con el rio ancho alrededor (delgado solo en la linea del medio). Goo se mueve mas por ella.
- Bajadas en la orilla izquierda del brazo del rio (en los dos bandos).
- La barra de arriba muestra siempre a todos; al rival sin vision no se le ve la vida.
- Barriles enteros, menos arboles junto al campamento y matas, flores y piedras en los huecos.

## Version 35 y 36

- Portal gemelo y pergamino ya no dejan al heroe metido en una pared.
- El paso entre el lado claro y el oscuro es un degradado, y los barriles se ven enteros.
- Tienda rehecha en `objetos3.js`: los 186 objetos que hoy se venden en Dota 2 (sin neutrales), con sus precios y recetas a la mitad y los atributos convertidos a la escala del juego. Fuente: dota2.com/datafeed y la lista `shops.txt` del juego.
- Pestanas Basicos, Mejoras y Combate, con una columna por categoria ordenada por precio.
- Pasivas propias de cada heroe en `pasivas.js`, adaptadas de las innatas oficiales.
- Oro y experiencia: se empieza con 400, la curva de experiencia sigue la de Dota achicada, las tropas y monstruos valen mas con el tiempo, matar paga segun nivel y racha, ayudar tambien paga, morir ya no quita oro y revivir cuesta segun tu patrimonio. Estas formulas son aproximaciones, no se leyeron de una fuente.

## Version 37

- Arreglado el lado oscuro, que desde la version 35 se pintaba corrido 20 casillas (translate sin limpiar al unir los dos lienzos).
- Iconos de la tienda elegidos uno por uno: variantes de color de la hoja original y dos sombreros nuevos.

## Version 38

- Goo ya no salta de cueva: al anochecer y al amanecer camina hasta la otra. Al heroe que pille se lo traga, le va bajando vida (no lo mata) y lo escupe al llegar. Si matan a Goo en el camino, los suelta.
- Animaciones nuevas (archivo animar.js): al caminar, respirar, atacar, recibir golpe, morir, llegar las tropas, teletransporte y revivir, rastro en las barras de vida, chispazo al golpear, humo y fuego en edificios danados, numeros que saltan y entrada de la tienda.

## Version 39

- Al revivir, la camara vuelve a tu heroe y suena una campana con un acorde.
- Escaleras de piedra nuevas en 3/4 (escaleras.js): con peldanos, costados y sombra, orientadas segun la subida, tambien en diagonal.

## Version 40

- Existencias como en Dota, compartidas por equipo: Hierba 10, Pocion 5, Claridad 5, Mango 4, Granada 3, Humo 4, Centinela 4, Centry 8 y Gema 1; cada una vuelve sola con su tiempo.
- Las Gotas magicas salen desde el 4:30 y la Esquirla desde el 16:30, una por heroe.

## Version 41
- **Rendimiento:** las peleas grandes pasan de 18 a unos 57 fps (PC, pelea de 10 heroes) sin quitar animaciones: minimapa a 10 veces por segundo, vision calculada una vez, aros, luces y textos pintados una sola vez y reutilizados.
- **Sonidos** (`sonidos.js`): cada habilidad, hechizo, objeto activo y monstruo tiene el suyo (222), mezclado en el navegador a partir de grabaciones de Shattered Pixel Dungeon (GPLv3) con capas de aire, golpe grave y eco. Suenan segun distancia y lado; si uno no esta listo a tiempo no suena tarde. Goo ruge como monstruo.
- **Ambiente** con grabaciones: viento, rio y pajaros de dia; grillos, buho, aullidos, susurros y ranas de noche.
- **Musica:** distinta de dia y de noche (pistas sewers y prison de Shattered Pixel Dungeon, GPLv3); la de pelea ahora tiene melodia.

## Version 42
- **Creeps:** desde el minuto 18 tienen como un tercio menos de vida (ya no crece con los minutos, solo su golpe), las super tropas salen en lugar de una normal y si en una linea ya se juntaron muchas salen menos.
- **Aviso de ataque:** cartel rojo grande que parpadea ("ATACAN TU TORRE DE ABAJO"), alarma, marca en el minimapa y flecha en el borde; al tocarlo la camara va a ver.
- **Portal:** tiene su casilla propia (tecla 5 en PC), no ocupa la mochila, y al revivir recibes uno (si tienes menos de 3).
- **Preparacion:** chat de equipo al elegir heroe y, despues, 40 segundos para comprar y hablar; los bots dicen a que linea van y se acomodan si dices la tuya.
- **Bandos:** areas y proyectiles con aro celeste (tu equipo) o rojo (enemigo); las areas enemigas se rellenan de rojo.
- **Celular:** como en Mobile Legends, rombo grande de ataque con "solo torre" arriba a la derecha y "solo tropas" abajo a la izquierda.
- **Rangos:** el de las torres es tenue y sale solo cuando andas cerca (fuerte si te esta disparando). El del centinela tiene la forma de lo que de verdad ve: arboles, construcciones y alturas lo tapan.
- **Fortificar:** mientras dura, las torres (menos las primeras) disparan a todos los enemigos a su alcance; cada 2 barricadas perdidas vuelve a estar lista.
