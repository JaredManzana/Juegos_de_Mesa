/* Novedades: qué cambió en cada actualización. La más nueva va primero; al añadir una, cambia sola la marca roja.
   Cada renglón: tipo (nuevo, cartas o arreglo) y el texto. */
const Novedades = (() => {
  const LISTA = [
    { id: 'pirana-20270102', titulo: 'Pirañas y arreglos del refugio', fecha: '2 de enero de 2027', l: [
      ['nuevo', 'Las pirañas ya no se quedan paradas: fuera del agua van echadas y en el agua nadan.'],
      ['arreglo', 'El refugio ya no deja de abrir por un mueble que tu versión no conoce. Si algo falla al abrirlo, se reintenta solo y te dice qué pasó.']] },
    { id: 'grande-20270102', titulo: 'Refugios, Ranked y la Fuente', fecha: '2 de enero de 2027', l: [
      ['cartas', 'Nueva estructura, la Fuente (cuesta 6): crea agua a su alrededor y cada 2 turnos saca una piraña que no hace daño. Máximo 2 vivas.'],
      ['cartas', 'El fuego del suelo ahora daña a las estructuras.'],
      ['cartas', 'Las estructuras ya no hacen daño el turno en que las pones.'],
      ['cartas', 'El Señuelo y la Piedra de agresión ya no hacen que se ataque en diagonal a quien no puede.'],
      ['cartas', 'En los sobres, las cartas brillantes (10 %) y doradas (5 %) salen por suerte, no seguro.'],
      ['nuevo', 'Partida clasificatoria: rangos más largos (Prisión 5 estrellas, Cavernas en adelante 10). Tu rango se recalcula con tus puntos.'],
      ['nuevo', 'Antes de empezar te pregunta si estás listo, y puedes proponer paz desde Ajustes (2 veces).'],
      ['nuevo', 'Rendirte o dejarte ganar en clasificatoria te deja 1 hora sin jugarla. Las cuentas nuevas juegan primero una de comprobación que no cuenta.'],
      ['nuevo', 'Visita el refugio de un amigo desde su ficha. Si está dentro, le ayudas y los recursos son para él.'],
      ['nuevo', 'En Ajustes, Acerca del juego, y en el Buzón puedes reportar errores, sugerir o quejarte.'],
      ['nuevo', 'Los premios de códigos y regalos salen en grande. Los mazos copiados llevan el nombre de su dueño.'],
      ['nuevo', 'Vuelve el brillo de las cartas.'],
      ['arreglo', 'Emparejar ya no deja a dos personas buscando sin encontrarse.'],
      ['arreglo', 'Refugio: arreglado perder progreso o rocío entre aparatos, y adelantar la hora del celular ya no acelera huevos ni cultivos.']] },
    { id: 'whatsapp-20270102', titulo: 'Nuevo grupo de WhatsApp', fecha: '2 de enero de 2027', l: [
      ['arreglo', 'Cambiamos de grupo de WhatsApp. Entra al nuevo desde el botón verde del menú.']] },
    { id: 'agua-20270102', titulo: 'Cartas de agua', fecha: '2 de enero de 2027', l: [
      ['nuevo', 'Las criaturas de agua ahora llevan una gota en su carta: Piraña, Piraña fantasmal, Cangrejo, Cangrejo ermitaño y Cangrejo de gran tenaza.']] },
    { id: 'legal-20270102', titulo: 'Privacidad, seguridad y accesibilidad', fecha: '2 de enero de 2027', l: [
      ['nuevo', 'En el chat, toca un mensaje para reportarlo o bloquear a quien lo escribió.'],
      ['nuevo', 'En Ajustes, Tu cuenta, puedes borrar tu cuenta y sus datos.'],
      ['nuevo', 'En Ajustes, Acerca del juego: Privacidad, Términos, Créditos y Contacto.'],
      ['arreglo', 'Se puede hacer zoom en los menús y textos, y el foco del teclado se ve mejor.']] },
    { id: 'fluido-20270102', titulo: 'Juego más fluido y cómodo', fecha: '2 de enero de 2027', l: [
      ['arreglo', 'El inicio, el Pase y las partidas le exigen menos a tu celular.'],
      ['arreglo', 'El libro de cartas y las cartas de tu mano siguen mejor al dedo.'],
      ['arreglo', 'Botones más fáciles de tocar y títulos que se leen mejor en pantallas pequeñas.'],
      ['arreglo', 'Contra los bots, la entrada «VS» sale entera solo la primera vez del día. El final se salta con un toque.']] },
    { id: 'cartas-20270101234756', titulo: 'Cartas ajustadas', fecha: '1 de enero de 2027', l: [
      ['cartas', "Espectro infernal: armadura de 0 a 2."]] },
    { id: 'regalos-20270101', titulo: 'Regalos y códigos', fecha: '1 de enero de 2027', l: [
      ['nuevo', 'Los anuncios ahora pueden traer regalos, fotos y eventos con cuenta atrás.'],
      ['nuevo', 'En el Buzón puedes canjear códigos de regalo.'],
      ['nuevo', 'Los regalos ya pueden traer sobres, cartas brillantes, adornos y cosas para tu refugio.']] },
    { id: 'refugio-20270101-mandos', titulo: 'Refugio más cómodo', fecha: '1 de enero de 2027', l: [
      ['nuevo', 'Construir: arrastra para mirar y toca el suelo para poner la pieza.'],
      ['nuevo', 'Huerto: las semillas salen en una tira pequeña y dicen si son diurnas o nocturnas. Deja apretado el botón de acción y camina para sembrar, regar o cosechar de corrido.'],
      ['nuevo', 'En Ajustes, Pantalla, puedes mover el joystick y el botón de acción, que ahora es redondo.']] },
    { id: 'arreglo-20270101-carga', titulo: 'Partidas que no arrancaban', fecha: '1 de enero de 2027', l: [
      ['arreglo', 'Con internet lento la partida ya empieza: antes el tablero se quedaba vacío y en 0/0.'],
      ['arreglo', 'Si un rival deja de responder y se le acaba el tiempo, se le esperan 30 segundos y la partida termina. Ya no se queda infinita.'],
      ['arreglo', 'De noche, las luces de tu refugio alumbran más y más lejos.']] },
    { id: 'mascotas-zona', titulo: 'Manda a tus mascotas', fecha: '1 de enero de 2027', l: [
      ['nuevo', 'En la ficha de cada mascota puedes mandarla a pasear en un sitio del refugio o dejarla quieta ahí.']] },
    { id: 'arreglo-20270101-aviso', titulo: 'Aviso de partida y títulos', fecha: '1 de enero de 2027', l: [
      ['arreglo', 'En la partida, el título sale debajo del nombre y ya no tapa la pantalla del celular.'],
      ['nuevo', 'El aviso de quien busca partida dice si es Casual o Ranked y muestra su rango.']] },
    { id: 'arreglo-20270101-refugio', titulo: 'Mejoras del refugio', fecha: '1 de enero de 2027', l: [
      ['nuevo', 'Desde el refugio puedes ver quién está conectado, y los demás ven que estás en tu refugio.'],
      ['arreglo', 'El aviso de quien busca partida sale arriba, como en el inicio, y el botón de chat es el mismo.'],
      ['cartas', 'Los sobres traen 3 cartas brillantes, y los de cada tipo traen las 3 de su tipo.']] },
    { id: 'mega-20270101', titulo: 'La gran actualización', fecha: '1 de enero de 2027', l: [
      ['nuevo', 'Refugio nuevo: camina por tu propia casa, tala, pica, cultiva, construye y adorna. Lo que pagaste por tus muebles de antes vuelve en rocío.'],
      ['nuevo', 'Mascotas: doma criaturas, incuba huevos y llévalas contigo por el refugio.'],
      ['nuevo', 'Mina y cueva: baja por materiales y busca partida en Bots, Casual o Ranked sin salir del refugio.'],
      ['nuevo', 'Ranked: 5 rangos y uno sin tope, con su tabla, su historial y premios cada temporada.'],
      ['nuevo', 'Amigos y buzón: agrega gente, mira su perfil, rétala y mándale regalos.'],
      ['nuevo', 'Pase gratis, Expedición 1: Goo. Dura 45 días y tiene misiones y 30 niveles de premios.'],
      ['nuevo', 'Inventario: antes se llamaba Personalizar. Ahí están tus sobres, tus objetos y todo lo que puedes ponerte.'],
      ['nuevo', 'Sobres de cartas brillantes: por ahora se guardan. Se abrirán cuando termine la beta, porque hoy todos tienen todas las cartas.'],
      ['nuevo', 'Tengu, el segundo jefe de la semana: lanza sombras, rayos y bombas. Avisa antes de atacar.'],
      ['cartas', 'Cinco cartas de agua y hierba: infusión acuática, nubes de tormenta, varita de recrecimiento, piedra de terror y piedra de clarividencia.'],
      ['arreglo', 'En el celular, el refugio se maneja con palanca y botón de acción, de pie o acostado. También puedes tocar a dónde ir.'],
      ['arreglo', 'Los bots ya no se confunden cuando tienen en la mano una copia de la imagen prismática.']] },
    { id: 'arreglo-20270101124014', titulo: 'Arreglo de errores', fecha: '1 de enero de 2027', l: [
      ['arreglo', "Imagen prismática: si la copia vuelve a tu mano, se queda como esa carta (con su costo aumentado) y ya no copia otra. Al ir a la basura vuelve a ser la imagen."]] },
    { id: 'arreglo-20270101120520', titulo: 'Arreglo de errores', fecha: '1 de enero de 2027', l: [
      ['arreglo', "Imagen prismática: al copiar una carta cara ya no se queda en costo 10 (una de costo 10 ahora sale en 12)."], ['arreglo', "Al héroe ya no le afecta ningún estado, como veneno, sangrado o debilidad."]] },
    { id: 'cartas-20261231213044', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Ladrón: vida de 3 a 4."], ['cartas', "Señuelo: costo de 5 a 4, vida de 5 a 3, inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable, ahora es común."]] },
    { id: 'cartas-20261231204054', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Imagen prismática: costo de 1 a 2, oro de más de 1 a 2."]] },
    { id: 'cartas-20261231204010', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Enano: vida de 5 a 4, daño de 3 a 2."]] },
    { id: 'cartas-20261231182122', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Gnoll fiero acorazado: vida de 5 a 3, daño de 3 a 2, armadura de 3 a 5, daño de más de 2 a 3, ahora es épica."]] },
    { id: 'cartas-20261231181925', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Dardo de esfumahoja: costo de 2 a 3."]] },
    { id: 'platino-20261231152000', titulo: 'El Platino se revisa', fecha: '31 de diciembre de 2026', l: [
      ['arreglo', 'El Platino ahora lo entrega el creador, después de revisar los logros.']] },
    { id: 'platino-20261231150500', titulo: 'Platino justo', fecha: '31 de diciembre de 2026', l: [
      ['arreglo', 'El título y el marco Platino ahora piden una cuenta de 30 días o más.']] },
    { id: 'cartas-20261231143311', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "DM100: ahora es poco común."], ['cartas', "DM200: ahora es épica."]] },
    { id: 'cartas-20261231143154', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Infusión infernal: cuánto crece el fuego de 2 a 1."]] },
    { id: 'cartas-20261231140418', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Lanza: daño al de detrás de 2 a 1."]] },
    { id: 'titulos-20261231133122', titulo: 'Títulos especiales', fecha: '31 de diciembre de 2026', l: [
      ['nuevo', 'Ahora hay títulos especiales para algunos jugadores o para todos. Si te toca uno, lo verás en «Personalizar».']] },
    { id: 'cartas-20261231125923', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "Infusión infernal: costo de 9 a 10, daño de 2 a 1, cuánto crece el fuego de 1 a 2."]] },
    { id: 'cartas-20261231125145', titulo: 'Cartas ajustadas', fecha: '31 de diciembre de 2026', l: [
      ['cartas', "DM200: costo de 9 a 10, vida de 7 a 6."]] },
    { id: 'cartas-20261230230744', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Poción de levitación: costo de 1 a 0."]] },
    { id: 'cartas-20261230230717', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Poción de purificación: costo de 1 a 3."]] },
    { id: 'cartas-20261230224936', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Estatua viva: vida de 5 a 4, armadura de 3 a 2."], ['cartas', "Escorpión de aguijones: vida de 4 a 3, armadura de 0 a 1, velocidad de 2 a 1."], ['cartas', "Estatua acorazada: armadura de 4 a 2."]] },
    { id: 'cartas-20261230192715', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Súcubo: alcance de 2 a 1."]] },
    { id: 'cartas-20261230190000', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Pequeño goo: inmune a cieno."], ['cartas', "Esqueleto: vida de 5 a 3, velocidad de 1 a 2, inmune a sangrado, ahora es poco común."], ['cartas', "Ruedacuevas: inmune a lisiado."], ['cartas', "Araña de hongo: inmune a lisiado."], ['cartas', "Elemental de hielo: inmune a congelación, ahora vuela."], ['cartas', "Ojo demoníaco: ahora vuela."], ['cartas', "Sirviente del rey: inmune a sangrado."], ['cartas', "Señuelo: inmune a gases, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Roca: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Centinela: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Cristal centinela: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Pilar eléctrico: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Corazón podrido: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Invocador demoníaco: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Trampa de dardo: costo de 2 a 3."], ['cartas', "Dardo envenenado: costo de 4 a 5."], ['cartas', "Trampa de teletransporte: costo de 1 a 4."], ['cartas', "Alarma: a cuántas casillas llega de 3 a 4."], ['cartas', "Elemental de rayos: inmune a parálisis, ahora vuela."], ['cartas', "Elemental de fuego: inmune a fuego, ahora vuela."], ['cartas', "Tumba embrujada: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Vela de ritual: inmune a gases, veneno, sangrado, corrosión, cieno, congelación, lisiado, raíces, parálisis, sueño, ceguera, hechizo, debilidad, vulnerable."], ['cartas', "Trampa de rebaño: ovejas de 3 a 4."]] },
    { id: 'estructuras-20261230', titulo: 'Máximo 2 estructuras', fecha: '30 de diciembre de 2026', l: [
      ['cartas', 'Máximo 2 estructuras tuyas en el campo. Los mimics en forma de cofre cuentan.'] ] },
    { id: 'mimic-escudo-20261230', titulo: 'Mimics sin escudo al despertar', fecha: '30 de diciembre de 2026', l: [
      ['cartas', 'El mimic solo tiene escudo en forma de cofre: al despertar lo pierde.'] ] },
    { id: 'limites-20261230', titulo: 'Nuevos límites', fecha: '30 de diciembre de 2026', l: [
      ['cartas', 'Máximo 2 trampas tuyas en el campo.'], ['cartas', 'Cada consumible se puede usar una sola vez sobre la misma tropa.'] ] },
    { id: 'cartas-20261230163800', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Mimic: armadura de 2 a 1."], ['cartas', "Mimic de oro: armadura de 2 a 1."], ['cartas', "Mimic de cristal: armadura de 2 a 1."], ['cartas', "Mimic de ébano: armadura de 3 a 2."]] },
    { id: 'cartas-20261230160456', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Enano monje: costo de 6 a 8, vida de 5 a 4."], ['cartas', "Anciano monje: costo de 9 a 10, vida de 5 a 4, velocidad de 2 a 1."]] },
    { id: 'cartas-20261230160240', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Cofre: vida de 3 a 1."], ['cartas', "Cofre de oro: vida de 4 a 1."], ['cartas', "Cofre de cristal: vida de 4 a 1."], ['cartas', "Cofre de ébano: vida de 5 a 1, armadura de 1 a 0."]] },
    { id: 'cartas-20261230160057', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Elixir de poderío: costo de 7 a 4, vida de más de 2 a 1."]] },
    { id: 'cartas-20261230155729', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Golem de tierra: daño de 4 a 2, armadura de 3 a 5."]] },
    { id: 'cartas-20261230155034', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Reglas de la partida: cartas de más para quien va segundo de 1 a 0, turnos que tardan en abrirse los cofres y mimics de 4 a 6."], ['cartas', "Mimic: daño de 3 a 2."], ['cartas', "Golem de tierra: vida de 5 a 3, daño de 2 a 4."], ['cartas', "Mimic de oro: daño de 3 a 2."], ['cartas', "Golem: vida de 6 a 5, cada cuántos turnos de 2 a 4."], ['cartas', "Mimic de cristal: daño de 3 a 2."], ['cartas', "Mimic de ébano: daño de 3 a 2."], ['cartas', "Sirviente del rey: daño de 3 a 1, daño de más como mucho de 2 a 4."], ['cartas', "Armadura de tierra: costo de 4 a 5, turnos sin moverse de 3 a 4."], ['cartas', "Poción de purificación: turnos inmune a gases de 3 a 4."], ['cartas', "Pastel de carne: costo de 10 a 9, vida máxima de más de 2 a 1, daño de más de 1 a 0."], ['cartas', "Elixir de poderío: vida de más de 3 a 2."], ['cartas', "Toque helado: costo de 3 a 2."]] },
    { id: 'cartas-20261230104804', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Armadura de tierra: costo de 5 a 4, armadura de 5 a 4, turnos sin moverse de 2 a 3."], ['cartas', "Semilla de tierra: costo de 2 a 1, armadura de 3 a 2, turnos sin moverse de 1 a 3."]] },
    { id: 'cartas-20261230102817', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Elemental de hielo: costo de 7 a 8."]] },
    { id: 'cartas-20261230102317', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Elemental de hielo: costo de 6 a 7, vida de 5 a 3, daño de 2 a 3."], ['cartas', "Elemental de rayos: costo de 6 a 8, vida de 6 a 3, velocidad de 1 a 2."], ['cartas', "Elemental de fuego: costo de 7 a 6, vida de 5 a 4."]] },
    { id: 'cartas-20261230101203', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Corazón podrido: costo de 6 a 8, vida de 4 a 2, armadura de 5 a 8, ahora es épica."]] },
    { id: 'cartas-20261230100648', titulo: 'Cartas ajustadas', fecha: '30 de diciembre de 2026', l: [
      ['cartas', "Bomba de fuego: costo de 9 a 10."], ['cartas', "Bomba divina: costo de 7 a 8, daño (se hace el doble) de 4 a 5."], ['cartas', "Piedra explosiva: costo de 2 a 3."]] },
    { id: 'cartas-20261229232352', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Guardián de cristal: turnos hasta volver de 1 a 3."]] },
    { id: 'cartas-20261229232312', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Canto de sirena: costo de 10 a 7, costo máximo de la víctima de 4 a 3, ahora es rara."]] },
    { id: 'cartas-20261229231259', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Reglas de la partida: cartas al empezar de 5 a 4."]] },
    { id: 'cartas-20261229225613', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Nigromante de espectros: ahora es rara."], ['cartas', "Gnoll fiero: ahora es poco común."], ['cartas', "Gnoll zapador: ahora es común."], ['cartas', "Enano monje: ahora es poco común."], ['cartas', "Escorpión corrosivo: ahora es rara."], ['cartas', "Pilar eléctrico: ahora es rara."], ['cartas', "Invocador demoníaco: ahora es rara."], ['cartas', "Shuriken: ahora es rara."], ['cartas', "Bomba eléctrica: ahora es épica."], ['cartas', "Bomba de humo: costo de 2 a 4."], ['cartas', "Poción de velocidad: ahora es poco común."], ['cartas', "Poción de invisibilidad: costo de 2 a 3."], ['cartas', "Poción de fuego: ahora es rara."], ['cartas', "Imagen prismática: ahora es poco común."], ['cartas', "Retribución: costo de 7 a 6, ahora es rara."], ['cartas', "DM100 mejorado: ahora es rara."], ['cartas', "Tumba embrujada: costo de 3 a 1, vida de 4 a 2."], ['cartas', "Cofre de ébano: ahora es épica."], ['cartas', "Alquimizar: ahora es épica."], ['cartas', "Reloj de arena: ahora es rara."], ['cartas', "Cadenas etéreas: ahora es poco común."]] },
    { id: 'cartas-20261229223900', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Capa de espinas: costo de 2 a 6."]] },
    { id: '2026-12-29-enano-con-enano', titulo: 'El Enano solo revive con otro Enano', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Enano: revive solo si tienes otro Enano igual vivo. Ya no cuentan el enano monje, el enano mago ni el anciano monje.']] },
    { id: 'cartas-20261229213126', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Mimic: armadura de 0 a 2."], ['cartas', "Mimic de oro: daño de 2 a 3, armadura de 1 a 2."], ['cartas', "Mimic de cristal: armadura de 1 a 2."], ['cartas', "Mimic de ébano: armadura de 2 a 3."]] },
    { id: 'cartas-20261229211552', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Cofre de oro: oro si se abre solo de 5 a 8, oro si lo golpean de 2 a 3."]] },
    { id: 'cartas-20261229210446', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Cofre de oro: oro si se abre solo de 8 a 5, oro si lo golpean de 3 a 2."]] },
    { id: 'cartas-20261229201425', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Látigo podrido: costo de 6 a 5."]] },
    { id: '2026-12-29-entrega-premios', titulo: '¡Goo ha caído!', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Al entrar recibes tus premios del jefe en una cinemática: el emote, el marco y, si quedaste entre los 3 primeros, el título.'],
      ['nuevo', 'El título del jefe se gana en cuanto cae. Ya no hay que esperar al lunes.']] },
    { id: '2026-12-29-piedra-mimics', titulo: 'Piedra contra mimics', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'La piedra arrojadiza ya no hace daño extra a los mimics.']] },
    { id: 'cartas-20261229194606', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Mimic: daño de 2 a 3."], ['cartas', "Mimic de oro: armadura de 0 a 1."], ['cartas', "Mimic de cristal: armadura de 0 a 1."], ['cartas', "Mimic de ébano: armadura de 1 a 2."]] },
    { id: '2026-12-29-tp-fila-rival', titulo: 'Teletransporte con límite', fecha: '29 de diciembre de 2026', l: [
      ['arreglo', 'Nada que teletransporte puede dejar una carta en la fila donde invoca su rival.']] },
    { id: 'cartas-20261229162145', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Mimic: vida de 3 a 2."], ['cartas', "Mimic de oro: vida de 4 a 3, daño de 3 a 2."], ['cartas', "Mimic de cristal: vida de 4 a 3, velocidad de 2 a 1."], ['cartas', "Mimic de ébano: daño de 4 a 3."]] },
    { id: '2026-12-29-mimics-en-la-arena', titulo: 'Cofres en cualquier parte', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Los cofres y los mimics ya se pueden poner como un edificio: en toda la arena menos en la fila roja del rival.']] },
    { id: '2026-12-29-contra-trampas', titulo: 'Contra las trampas', fecha: '29 de diciembre de 2026', l: [
      ['arreglo', 'Las victorias en línea y el rocío ahora los revisa el servidor. El rocío tiene un tope de 700 al día.'],
      ['arreglo', 'Para comprar en el refugio hace falta internet.']] },
    { id: 'cartas-20261229150849', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Pergamino de furia: costo de 2 a 5."]] },
    { id: '2026-12-29-rocio-partidas', titulo: 'Más rocío por jugar', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Contra personas, las 6 primeras partidas del día dan 40 de rocío al ganar y 10 al perder. Después, ganar da 15, sin límite.'],
      ['nuevo', 'Contra bots, ganar da 10 de rocío y una semilla en las 6 primeras del día. Perder ya no da.'],
      ['nuevo', 'Contra personas hace falta que los dos tengan cuenta y llegar a la ronda 8. Repetir rival el mismo día paga la mitad cada vez.']] },
    { id: 'cartas-20261229144104', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Corazón podrido: costo de 3 a 6, vida de 9 a 4, armadura de 0 a 5."], ['cartas', "Dardo envenenado: costo de 2 a 4, veneno (turnos) de 4 a 3."], ['cartas', "Trampa eléctrica: costo de 3 a 4."], ['cartas', "Gas venenoso: costo de 3 a 4."], ['cartas', "Trampa explosiva: costo de 4 a 6."], ['cartas', "Derrumbe: costo de 3 a 5."], ['cartas', "Trampa de rebaño: ovejas de 2 a 3, turnos que dura de 2 a 3."], ['cartas', "Trampa desintegradora: costo de 5 a 8."]] },
    { id: '2026-12-29-celular-ordenado', titulo: 'El celular, ordenado', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Los emotes, el chat, el historial y los avisos ya no se abren encima del tablero.'],
      ['arreglo', 'Botones y textos que se encimaban, se cortaban o se salían de la pantalla: Biblioteca, inicio, bots, álbum y tienda del refugio.'],
      ['arreglo', 'Al abrir el teclado, los menús ya no se corren.']] },
    { id: '2026-12-29-sin-zoom', titulo: 'Sin zoom en el celular', fecha: '29 de diciembre de 2026', l: [
      ['arreglo', 'La pantalla ya no se agranda al pellizcarla ni con doble toque.']] },
    { id: '2026-12-29-tablero-blanco', titulo: 'Arreglos para celular', fecha: '29 de diciembre de 2026', l: [
      ['arreglo', 'En algunos celulares el tablero se quedaba en blanco. Ahora vuelve solo y la partida sigue donde iba.'],
      ['arreglo', 'Si tienes activado «Sitio para computadoras» y todo se ve chiquito, el juego te dice cómo quitarlo.']] },
    { id: '2026-12-29-refugio-feo', titulo: 'Un refugio por arreglar', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Los refugios nuevos empiezan abandonados: suelo de tierra, paredes de roca, telarañas, maleza y escombros. Límpialo todo y el jardín revive.'],
      ['nuevo', 'La tienda del refugio ahora vende paredes: de calabozo, de ladrillo, con libros y hasta con oro.'],
      ['nuevo', 'Si ya tenías tu refugio, sigue como lo dejaste.'],
      ['arreglo', 'Tu héroe ya no estorba al limpiar cuando está parado encima de la suciedad.']] },
    { id: 'cartas-20261229131644', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Rata albina: vida de 3 a 2."], ['cartas', "Rata fétida: vida de 5 a 4."], ['cartas', "Mimic de ébano: vida de 5 a 4."]] },
    { id: '2026-12-29-golpes-diagonal', titulo: 'Gnoll fiero y mimics: nunca en diagonal', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Gnoll fiero: su último ataque al morir ya no alcanza a quien lo mató en diagonal.'],
      ['cartas', 'Mimics: si los golpean en diagonal despiertan, pero no muerden.']] },
    { id: '2026-12-29-contra-heroe', titulo: 'Error corregido: nadie contraataca en diagonal', fecha: '29 de diciembre de 2026', l: [
      ['arreglo', 'El héroe todavía contraatacaba en diagonal cuando le pegaban en una casilla de al lado. Ya no pasa: nadie contraataca en diagonal, tenga el alcance que tenga.']] },
    { id: '2026-12-29-creativo', titulo: 'Modo creativo y muchos logros', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Mimic de ébano: el golpe doble ahora solo sale cuando ya despertó y le pegan. Antes era en su primer ataque.'],
      ['cartas', 'Corazón podrido: al ser dañado suelta veneno 1. Antes, veneno 2.'],
      ['cartas', 'A las estructuras ya no les afecta ningún efecto negativo. Antes todavía podían recibir sangrado y cieno.'],
      ['nuevo', 'Modo creativo: saca cualquier carta, sin gastar oro, y maneja los dos lados del tablero. Está en Bots y en la Biblioteca.'],
      ['nuevo', 'Más de 150 logros. Quien los consiga todos gana el título y el marco de cartas Platino.'],
      ['nuevo', 'Tus últimas 10 partidas se guardan en Ver partidas. Puedes verlas otra vez, saltar a cualquier turno, cambiar la velocidad y enviárselas a un amigo con un enlace.'],
      ['nuevo', 'Luce hasta 3 de tus logros: elígelos en Personalizar y el rival los verá al empezar la partida.'],
      ['nuevo', 'El rival ve tu marco: en tus cartas, en tu retrato y al empezar la partida.'],
      ['arreglo', 'En celulares con la cámara dentro de la pantalla, el juego ya no queda tapado.'], ['arreglo', 'En celular, el anuncio importante ya no tapa los botones.']] },
    { id: '2026-12-29-contraataque', titulo: 'Error corregido: el contraataque', fecha: '29 de diciembre de 2026', l: [
      ['arreglo', 'Fue un error nuestro: las criaturas contraatacaban en diagonal. Ya no pasa. Ahora solo se contraataca en vertical y en horizontal, nunca en diagonal.']] },
    { id: '2026-12-29-cofres', titulo: 'Cofres… o quizás no', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Llegan 4 cofres: normal, de oro, de cristal y de ébano. A los 4 turnos (2 tuyos y 2 del rival) se abren solos y te dan su premio. Si alguien los golpea de cerca antes, se lleva uno más chico.'],
      ['cartas', 'Los mimics ahora son estructuras iguales a un cofre: muerden a quien los golpea y despiertan. Cuestan menos y tienen menos vida o daño. Mimic: de 4 a 3 de costo; de oro: de 7 a 5; de cristal: de 8 a 6; de ébano: de 10 a 8.'],
      ['cartas', 'Imagen prismática: se convierte en la última carta que jugaste y cuesta 1 más.'],
      ['cartas', 'Golem: acerca a un enemigo al empezar tu turno, 2 casillas como mucho, y nunca lo deja pegado a un héroe. Vida de 7 a 6 y daño de 4 a 3.'],
      ['cartas', 'Infusión infernal: costo de 8 a 9. Pergamino de furia: costo de 1 a 2.']] },
    { id: '2026-12-29-rocio-a-la-vista', titulo: 'Balance y tus premios, a la vista', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'La invisibilidad dura 3 turnos del rival; antes no se acababa hasta atacar.'], ['cartas', 'Piedra de sueño: duerme 10 turnos como mucho; antes, hasta que la golpearan.'], ['cartas', 'Pergamino de furia: además despierta a tus criaturas dormidas.'],
      ['arreglo', 'Las criaturas invisibles ya se ven transparentes, sin agujeros.'],
      ['nuevo', 'Al terminar una partida ves en grande las gotas de rocío y las semillas que ganas, y cuántos premios te quedan hoy.'], ['nuevo', 'Tus gotas de rocío salen arriba a la izquierda en el inicio. Tócalas para ir a tu refugio.'],
      ['nuevo', 'El refugio es más tranquilo: se fueron los minijuegos. A tus criaturas las acaricias y les das de comer, y así te quieren más.'], ['nuevo', 'El marco de Goo ahora es negro, con la baba corriendo por el metal.']] },
    { id: '2026-12-29-trampas-a-la-vista', titulo: 'Trampas más claras', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Al dejar una trampa sale un letrero, y junto a cada jugador se ve cuántas tiene en el tablero. No dice cuál es ni dónde está.'], ['nuevo', 'Las novedades se abren solas tras cada actualización, con los cambios de balance primero.']] },
    { id: 'cartas-20261229100213', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Señuelo: costo de 2 a 5, armadura de 0 a 1."], ['cartas', "Bomba de humo: costo de 1 a 2."], ['cartas', "Piedra de salto: costo de 4 a 5."]] },
    { id: '2026-12-29-emotes', titulo: 'Tus emotes, tu título y tu marco', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Ahora llevas 6 emotes a la partida. Elige cuáles en Personalizar.'], ['nuevo', 'También en Personalizar: tu título de jugador y el marco de tus cartas. Se ganan con el jefe de la semana.']] },
    { id: '2026-12-29-vuelo-y-estructuras', titulo: 'Volar de verdad', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Las criaturas que vuelan pasan por encima de las demás al moverse. Acaban siempre en una casilla libre.'], ['cartas', 'Las estructuras ya no se envenenan ni sufren corrosión.'], ['arreglo', 'El Centinela y el Látigo podrido se ven bien en su carta y en el tablero.']] },
    { id: '2026-12-29-dos-biomas', titulo: 'Tu mitad del mapa', fecha: '29 de diciembre de 2026', l: [
      ['nuevo', 'Elige el bioma de tu mitad del tablero: alcantarillas, prisión, cuevas, ciudad enana o infierno. El rival pone la suya y una grieta las separa.'], ['nuevo', 'Botón Personalizar en el inicio: tu mapa, tu héroe y las mascotas que van en lugar de tus reliquias.'],
      ['nuevo', 'La música junta los dos biomas: suena una canción de cada uno. Con poca vida suena la tensa de quien va peor.'], ['nuevo', 'Cada bioma tiene ahora sus propias salas a los lados: celdas, depósitos de agua, grutas, salones y lagos de lava.']] },
    { id: '2026-12-29-invisibles-y-contra', titulo: 'Invisibles, contraataques y DM100', fecha: '29 de diciembre de 2026', l: [
      ['cartas', 'Los arrojadizos ya alcanzan a las criaturas invisibles y les quitan la invisibilidad.'], ['cartas', 'Tu héroe y tus reliquias pueden pegarle a una criatura invisible que tengan justo delante.'],
      ['cartas', 'Ninguna criatura contraataca a quien le pega de lado, desde su misma fila.'], ['cartas', 'DM100: el +1 de daño ahora es cuando pega de lejos, no de cerca.']] },
    { id: 'cartas-20261229085139', titulo: 'Cartas ajustadas', fecha: '29 de diciembre de 2026', l: [
      ['cartas', "Invocador demoníaco: costo de 4 a 6, vida de 8 a 7."], ['cartas', "Piedra de salto: costo de 1 a 4, ahora es rara."]] },
    { id: '2026-12-28-mascotas-y-aliados', titulo: 'Tus criaturas del refugio, a la vista de todos', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'El rival ya ve las criaturas que pones en lugar de tus reliquias, y tú las suyas, con su nombre debajo.'], ['nuevo', 'Para pegarle a uno de los tuyos ya no hay botón: elige quién ataca, toca al de color naranja y confirma.'], ['nuevo', 'Tu héroe y tus reliquias también pueden pegarle a una criatura o edificio tuyo que tengan justo delante.']] },
    { id: 'cartas-20261228204725', titulo: 'Cartas ajustadas', fecha: '28 de diciembre de 2026', l: [
      ['cartas', "Reloj de arena: costo de 3 a 6."]] },
    { id: '2026-12-28-celulares-viejos', titulo: 'Arreglo para celulares con Android sin actualizar', fecha: '28 de diciembre de 2026', l: [
      ['arreglo', 'En algunos celulares la partida se quedaba en 0 de oro y sin cartas, y el menú salía corrido. Ya se puede jugar.']] },
    { id: '2026-12-28-balance-objetos', titulo: 'Balance de arrojadizos y consumibles', fecha: '28 de diciembre de 2026', l: [
      ['cartas', '56 cartas cambian de costo. Suben muchas de daño y de defensa que salían muy baratas, como kunai, jabalina, bomba, poción de fuego y poción de escudo.'], ['cartas', 'Bajan 24 que casi nadie aprovechaba, como reloj de arena, toque helado, sangre de dragón e imagen prismática.'],
      ['cartas', 'Tridente: 6 de daño (antes 8). Martillo de hierro: 4 (antes 5). Bomba de metralla: 2 (antes 3).'], ['cartas', 'Canto de sirena: solo criaturas de costo 4 o menos.'], ['cartas', 'Canción de cuna: ahora duerme solo a las criaturas rivales.']] },
    { id: '2026-12-28-invocar-mano', titulo: 'Estados, invocaciones y mano', fecha: '28 de diciembre de 2026', l: [
      ['cartas', 'Nigromante, nigromante de espectros e invocador demoníaco: si su invocación muere, pueden volver a invocar. Solo pueden tener una viva a la vez.'], ['cartas', 'El máximo de cartas en la mano baja de 10 a 6.'],
      ['nuevo', 'Las criaturas cambian de aspecto con cada estado: hielo si están congeladas, rayos si están paralizadas, gotas si sangran y más.'], ['cartas', 'Estado nuevo, congelado: lo causan la bomba de hielo, la congelación, la trampa de escarcha y el toque helado. Antes paralizaban.'], ['cartas', 'Estado nuevo, cieno: lo causa el jefe Goo y daña igual que la corrosión, pero se lava al moverse a una casilla de los lados del tablero, junto al agua.']] },
    { id: '2026-12-28-tenaza-sangrado', titulo: 'Cangrejo de gran tenaza y sangrado', fecha: '28 de diciembre de 2026', l: [
      ['cartas', 'Cangrejo de gran tenaza: tras bloquear, tarda 2 turnos en volver a hacerlo. Ahora también bloquea arrojadizos.'], ['cartas', 'El sangrado quita 1 de vida por turno, igual para todos.'],
      ['cartas', 'Los que no tienen sangre ya no sangran: esqueletos, espectros, estatuas, máquinas, gólems, cristales, elementales y edificios. Las plantas sí.']] },
    { id: 'cartas-20261228172308', titulo: 'Cartas ajustadas', fecha: '28 de diciembre de 2026', l: [
      ['cartas', "Pastel de carne: costo de 6 a 10."]] },
    { id: 'cartas-20261228172113', titulo: 'Cartas ajustadas', fecha: '28 de diciembre de 2026', l: [
      ['cartas', "Martillo de hierro: costo de 8 a 10, ahora es épica."]] },
    { id: 'cartas-20261228172003', titulo: 'Cartas ajustadas', fecha: '28 de diciembre de 2026', l: [
      ['cartas', "Lanza: costo de 4 a 6."]] },
    { id: 'cartas-20261228171938', titulo: 'Cartas ajustadas', fecha: '28 de diciembre de 2026', l: [
      ['cartas', "Cadenas etéreas: costo de 2 a 10, ahora es épica."]] },
    { id: '2026-12-28-mazo-20', titulo: 'Los mazos son de 20 cartas', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'Los mazos pasan de 40 a 20 cartas, con un máximo de 2 copias de cada una. Muchos lo pidieron: armar un mazo es más fácil y menos partidas llegan a la muerte súbita.'], ['nuevo', 'Tus mazos se pasaron solos a 20 cartas y conservan su estilo. Al editarlos ves las cartas que no entraron, por si quieres cambiarlas.'],
      ['nuevo', 'Los códigos de mazos de 40 siguen sirviendo: al pegarlos se convierten.'], ['cartas', 'Los cuatro mazos de regalo están más parejos entre sí, y los bots Infernal e Imposible estrenan mazos de 20.'], ['arreglo', 'Al ganarle a un bot, el rival vuelve a mostrar su gesto.']] },
    { id: '2026-12-28-minijuegos', titulo: 'Los juegos del refugio, rehechos', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'Pesca en el estanque: tu mascota te avisa cuando pican. Hay 12 peces para el álbum, y algunos solo salen de noche.'], ['nuevo', 'Paseo por la mazmorra: salta y agáchate por los cinco lugares de la mazmorra, y supera tu récord.'], ['nuevo', 'Cocina de pociones: los vecinos llegan con pedidos raros. Descubre las 12 recetas.'],
      ['nuevo', 'Contra la máquina ya no hay reloj: piensa tu turno todo lo que quieras. En línea sigue siendo de un minuto.'], ['nuevo', 'Los demás juegos del refugio ya no tienen reloj, traen sorpresas, y cada criatura juega a su manera.'], ['arreglo', 'Se fue el aviso de jugar. Ahora, si quiere jugar, tu mascota te trae la pelota.']] },
    { id: '2026-12-38-cartas', titulo: '38 cartas nuevas', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'Goo casi cae el primer día, así que crece: ahora tiene 3000 de vida, y lo que ya le quitaron cuenta. Quien ya le había hecho daño se lleva el gesto «¡Casi!».'], ['nuevo', 'Ocho gestos nuevos de la mazmorra: mimic, esqueleto, ojo, ladrón, gólem, bomba, ración y ankh. Se van cinco de los antiguos.'],
      ['cartas', 'Llegan 38 cartas: 14 arrojadizos, 12 consumibles, 6 criaturas, 2 edificios y 4 trampas. Ya son 168.'], ['cartas', 'Entre ellas: dardos con efecto, bomba de lana, infusión infernal, rosa marchita, reloj de arena, los elementales y la estatua acorazada.'],
      ['nuevo', 'Compartir mazos, rehecho: copias solo el código, ves que se copió y puedes mandarlo por WhatsApp o al chat del juego.'], ['nuevo', 'Al pegar un código ves el mazo y le pones nombre antes de guardarlo.'],
      ['nuevo', 'Los objetos ahora son dos tipos. Arrojadizos: armas, bombas, piedras, semillas y pociones que se lanzan. Consumibles: pociones que se beben, pergaminos, comida y ankh.'], ['nuevo', 'Las cartas que no apuntan a nadie, como la poción de experiencia, se activan soltándolas en cualquier parte del tablero.']] },
    { id: '2026-12-bots-ajedrez', titulo: 'Bots que calculan', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'Desde Difícil, los bots prueban cientos de jugadas por dentro, imaginan tu respuesta y eligen la mejor, como en el ajedrez. No ven tu mano ni tus trampas.'], ['nuevo', 'Dos niveles más: Infernal e Imposible, con mazos temibles y oro de más.'], ['nuevo', 'Los mazos de otros jugadores ahora los lleva un bot que calcula como el Infernal.'], ['nuevo', 'Dos logros: «Jaque» y «Jaque mate».']] },
    { id: '2026-12-goo-ajuste', titulo: 'Goo, un poco más justo', fecha: '28 de diciembre de 2026', l: [
      ['cartas', 'Al reventar siempre deja una casilla libre en cada fila: métete ahí y te salvas.'], ['cartas', 'Cuando su golpe alcanza todo el tablero, vuelve a empezar desde una sola fila.'], ['cartas', 'Ya no se cura: si no lo hieres, cura a sus pequeños goos.'], ['cartas', 'Ya no suelta goos en el turno en que se hincha. A cambio, los suelta de a dos y su golpe crece más rápido.']] },
    { id: '2026-12-ordenar', titulo: 'Ordena tus cartas', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'En la Biblioteca y al armar un mazo puedes ordenar las cartas por oro, calidad, tipo, nombre, vida o daño, en los dos sentidos.'], ['arreglo', 'Ya puedes escribir el nombre de tus mazos y buscar cartas con el teclado.'], ['arreglo', 'Pasar las páginas de la Biblioteca va mucho más fluido.']] },
    { id: '2026-12-jefe-goo', titulo: 'El jefe de la semana: Goo', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'El Goo ocupa toda la fila de enfrente. Se hincha un turno, marca el suelo y al siguiente revienta: pega y aléjate a tiempo.'], ['nuevo', 'Tiene una sola vida entre todos los jugadores. Peleas 3 veces al día y tu daño se suma.'], ['nuevo', 'Premios del Goo: un gesto por pelear, un borde de carta si cae esta semana y el título «Pegajoso» para los 3 que más daño hagan.']] },
    { id: '2026-12-refugio', titulo: 'Tu refugio', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'Al terminar el tutorial se abre tu refugio: un lugar tuyo con criaturas, huerto y tienda.'], ['nuevo', 'Cuida huevos, ponles nombre a tus criaturas y juega con ellas a cinco minijuegos.'], ['nuevo', 'Tus criaturas te acompañan en la fogata del inicio y pueden ocupar el lugar de tus reliquias.'], ['nuevo', 'Tus partidas dan semillas y rocío, y el desafío diario da un huevo.']] },
    { id: '2026-12-tutorial', titulo: 'Tutorial nuevo', fecha: '28 de diciembre de 2026', l: [
      ['nuevo', 'Una mano te guía paso a paso, y puedes salir cuando quieras.'], ['nuevo', 'Toca dos veces una figura del tablero para ver su carta.'], ['nuevo', 'En Ajustes, Partida, puedes quitar los textos de ayuda.']] },
    { id: 'cartas-20261227231723', titulo: 'Cartas ajustadas', fecha: '27 de diciembre de 2026', l: [
      ['cartas', "Poción de velocidad: costo de 1 a 2."], ['cartas', "Ciegahierba: costo de 1 a 0."]] },
    { id: '2026-12-tablon', titulo: 'Anuncios y encuestas', fecha: '27 de diciembre de 2026', l: [
      ['nuevo', 'Los anuncios del juego salen en el inicio, encima de «Jugar partida».'], ['nuevo', 'Encuestas: vota con tu cuenta y ayuda a decidir qué cambia.'], ['cartas', 'La piedra de salto cuesta 1 de oro (antes 5) y el bumerán cuesta 7 (antes 6).']] },
    { id: '2026-12-repeticiones', titulo: 'Repeticiones y reglas nuevas', fecha: '27 de diciembre de 2026', l: [
      ['nuevo', 'Copia una partida al terminarla y vuelve a verla, o pásasela a un amigo: pégala en Ver partidas, «Ver una repetición».'], ['nuevo', 'Puedes pegar a tus propias criaturas y edificios, atacando o con un arrojadizo, y usar en tus criaturas las pociones, pergaminos y piedras que eran solo para el enemigo. El juego siempre te pregunta antes.'],
      ['cartas', 'Los héroes tienen 15 de vida.'], ['cartas', 'La muerte súbita empieza en el turno 30.'], ['cartas', 'Volver a barajar tu basura ya no quita vida.'],
      ['arreglo', 'Al acabar, el juego dice de qué cayó el héroe.'], ['arreglo', 'Si no puedes atacar o poner una carta, te dice por qué.'], ['arreglo', 'Siempre se puede salir de una partida, aunque algo se quede trabado.']] },
    { id: '2026-12-salto-epicas', titulo: 'Piedra de salto y cartas épicas', fecha: '27 de diciembre de 2026', l: [
      ['cartas', 'La piedra de salto ahora cuesta 5 y mueve hasta 2 casillas. No se puede usar en una criatura que ya se movió o ya atacó en ese turno.'], ['cartas', 'Las cartas moradas ahora se llaman épicas.'], ['arreglo', 'Las cartas ya no tienen una línea de píxeles que sobresalía del marco.']] },
    { id: '2026-12-heroe-ataca', titulo: 'Tu héroe se defiende', fecha: '27 de diciembre de 2026', l: [
      ['nuevo', 'Tu héroe y cada reliquia pueden golpear a quien tengan justo delante: tócalos y luego toca al enemigo. Quitan 1, una vez por turno cada uno.'], ['cartas', 'El fuego y los gases ahora también dañan a las criaturas que vuelan.'], ['arreglo', 'La fogata del menú ya no se queda encendida en medio del tablero.']] },
    { id: '2026-12-cuentas', titulo: 'Tu cuenta y tu app', fecha: '27 de diciembre de 2026', l: [
      ['nuevo', 'Ahora se juega con cuenta: tus mazos, tu héroe y tus logros van contigo a cualquier celular o computadora.'], ['nuevo', 'Desafío diario: cada día un rival distinto con un mazo especial, el mismo para todos.'], ['nuevo', 'App para Android: pantalla completa y partidas contra bots sin internet.'], ['nuevo', 'Cuatro gestos con frase: ¡Hola!, ¡Bien jugado!, ¡Uy! y la rata que se ríe.'],
      ['nuevo', 'Toca dos veces una carta de tu mano para verla en grande.'], ['arreglo', 'El tablero se ve más grande en el celular.'], ['arreglo', 'El modo oscuro del celular o del navegador ya no estropea los dibujos.'], ['arreglo', 'Tu héroe acampa en la sala de verdad, con las criaturas de tu mazo.'] ] },
    { id: '2026-12-cara-nueva', titulo: 'La cara nueva', fecha: '27 de diciembre de 2026', l: [
      ['nuevo', 'Menú nuevo: tu héroe acampa junto a una fogata y todo está en la barra de abajo.'], ['nuevo', 'Biblioteca: un libro con todas las cartas, para verlas en grande y comparar dos.'], ['nuevo', 'Comparte tu mazo con un código.'], ['nuevo', 'Ranking y logros.'],
      ['nuevo', 'Editor de mazos más amplio y filtros con iconos: por costo, por rareza o por lo que hace la carta.'], ['nuevo', 'Puedes robar una carta por 2 de oro y tirar la que no te sirva.'], ['nuevo', 'Más música, y tres niveles de gráficos para celulares que se traban.'],
      ['cartas', 'Los golpes del héroe no se esquivan, y esquivar es siempre un 25 %.'], ['cartas', 'Nadie salta por encima de otro al moverse, y un aliado delante también tapa el disparo.'], ['cartas', 'La muerte súbita llega más tarde: en el turno 22.'], ['cartas', 'El bumerán vuelve a tu mano una sola vez.'], ['cartas', 'Las barajas Muralla enana y Bestias del abismo, más parejas.'], ['arreglo', 'El sonido ya se oye en los celulares donde se quedaba mudo.'], ['arreglo', '«Contra bots» cabe entero en pantallas bajas.'] ] },
    { id: '2026-12-reliquias', titulo: 'El héroe ocupa toda su fila', fecha: '27 de diciembre de 2026', l: [
      ['nuevo', 'Cuatro reliquias acompañan al héroe: golpear una también le quita vida.'], ['nuevo', 'Cinco niveles de bots, de Fácil a Pesadilla.'], ['nuevo', 'Revancha al acabar una partida en línea.'], ['nuevo', 'Reta los mazos de otros jugadores: los lleva la máquina.'], ['cartas', 'Ya no hay dos cartas que hagan lo mismo.'], ['cartas', 'Cuatro barajas de regalo para empezar.'] ] },
    { id: '2026-12-beta', titulo: 'Empieza la beta', fecha: '26 de diciembre de 2026', l: [['nuevo', 'Partidas en línea, chat, tutorial y 130 cartas con todas sus habilidades.']] }
  ];
  const CL = 'relics.novedades', N = { nuevo: 'Nuevo', cartas: 'Cartas', arreglo: 'Arreglos' }, $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const punto = () => { $('#b-novedades .punto').hidden = localStorage.getItem(CL) === LISTA[0].id; };
  // lo que este aparato no ha visto. Si no se sabe qué fue lo último, solo las 3 más nuevas
  const sinVer = () => { const i = LISTA.findIndex(v => v.id === localStorage.getItem(CL)); return LISTA.slice(0, i < 0 ? 3 : i); }, alDia = () => { localStorage.setItem(CL, LISTA[0].id); punto(); };
  // tras una actualización se abre sola, una vez, al llegar al inicio; nunca encima de otra ventana
  function mira() { if (localStorage.getItem(CL) === LISTA[0].id || !document.body.classList.contains('en-menu') || $('#menu').dataset.p !== 'inicio' || ElRefugio.abierto || document.querySelector('.capa.ve,#cartel.ve,#gente.ve,#chat.ve')) return false; Menu.ir('novedades'); return true; }
  // lo no visto va arriba y junto, con el balance primero; debajo, lo anterior
  function pinta() { const n = sinVer(), junto = n.length ? [{ titulo: 'Lo nuevo desde tu última visita', fecha: n[0].fecha, l: n.flatMap(v => v.l), ya: 1 }] : []; $('#novedades').replaceChildren(...[...junto, ...LISTA.slice(n.length)].map(v => { const d = el('article', v.ya ? 'reciente' : ''); d.append(el('h3', '', v.titulo), el('small', '', v.fecha)); for (const t of v.ya ? ['cartas', 'nuevo', 'arreglo'] : Object.keys(N)) { const l = v.l.filter(x => x[0] === t); if (!l.length) continue; const u = el('ul', 't-' + t); u.append(el('li', 'sello', v.ya && t === 'cartas' ? 'Cambios de balance' : N[t]), ...l.map(x => el('li', '', x[1]))); d.append(u); } return d; })); $('#novedades').scrollTop = 0; alDia(); }
  return { pinta, punto, mira, alDia };
})();
