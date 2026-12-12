// Coronas de Niebla: razas, unidades, edificios, heroes, objetos y monstruos. Todo original.
"use strict";

const TILE = 16, COMIDA_MAX = 100, COLA_MAX = 5, NIVEL_MAX = 10, DIA = 180, NOCHE = 180;
const COLORES = ["#4aa8ff", "#ff5a4a", "#3fd6a0", "#f2c14e", "#b06cff", "#ff8c2a", "#ff6fc0", "#35e0e8", "#9be03c", "#b07c50", "#e8e8f4", "#6a6ae8"];
const NOMBRE_COLOR = ["Azul", "Rojo", "Verde", "Amarillo", "Morado", "Naranja", "Rosa", "Celeste", "Lima", "Marrón", "Blanco", "Índigo"];
// experiencia acumulada para llegar a cada nivel
const XP_NIVEL = [0, 0, 200, 500, 900, 1400, 2000, 2700, 3500, 4400, 5400];
// los monstruos dan cada vez menos: desde nivel 5 ya no dan nada
const XP_CREEP = [0, .8, .7, .6, .5, 0, 0, 0, 0, 0, 0];

// ataque contra armadura
const TABLA = {
  normal: { ligera: 1, media: 1.5, pesada: 1, fortaleza: .7, heroe: 1, sin: 1 },
  perforante: { ligera: 2, media: .75, pesada: 1, fortaleza: .35, heroe: .5, sin: 1.5 },
  asedio: { ligera: 1, media: .5, pesada: 1, fortaleza: 1.5, heroe: .5, sin: 1.5 },
  magico: { ligera: 1.25, media: .75, pesada: 2, fortaleza: .35, heroe: .5, sin: 1 },
  caos: { ligera: 1, media: 1, pesada: 1, fortaleza: 1, heroe: 1, sin: 1 },
  heroe: { ligera: 1, media: 1, pesada: 1, fortaleza: .5, heroe: 1, sin: 1 },
};
const NOMBRE_ATAQUE = { normal: "Normal (bueno contra armadura media)", perforante: "Perforante (bueno contra armadura ligera)", asedio: "Asedio (bueno contra edificios)", magico: "Mágico (bueno contra armadura pesada)", caos: "Caos (daña igual a todo)", heroe: "De héroe" };
const NOMBRE_ARMADURA = { ligera: "ligera", media: "media", pesada: "pesada", fortaleza: "de edificio", heroe: "de héroe", sin: "sin armadura" };

// ---------------------------------------------------------------- unidades
const ROLES_U = {
  obrero: { hp: 240, dmg: 6, cd: 1.5, rng: 8, vel: 46, arm: 0, at: "normal", def: "media", comida: 1, oro: 75, mad: 0, t: 15, vis: 7 },
  melee: { hp: 440, dmg: 14, cd: 1.3, rng: 8, vel: 46, arm: 2, at: "normal", def: "pesada", comida: 2, oro: 135, mad: 0, t: 20, vis: 8 },
  distancia: { hp: 310, dmg: 19, cd: 1.6, rng: 82, vel: 44, arm: 0, at: "perforante", def: "media", comida: 3, oro: 180, mad: 30, t: 24, vis: 9 },
  magico: { hp: 300, dmg: 12, cd: 1.8, rng: 90, vel: 44, arm: 0, at: "magico", def: "ligera", comida: 2, oro: 150, mad: 30, t: 26, vis: 9, mana: 200 },
  pesado: { hp: 900, dmg: 34, cd: 1.6, rng: 10, vel: 43, arm: 3, at: "normal", def: "media", comida: 5, oro: 300, mad: 90, t: 40, vis: 8 },
  asedio: { hp: 380, dmg: 78, cd: 3.6, rng: 140, vel: 34, arm: 2, at: "asedio", def: "pesada", comida: 4, oro: 230, mad: 110, t: 38, vis: 9, area: 26 },
  volador: { hp: 500, dmg: 34, cd: 1.8, rng: 56, vel: 62, arm: 1, at: "perforante", def: "ligera", comida: 4, oro: 270, mad: 70, t: 36, vis: 11, aire: true },
};

// ---------------------------------------------------------------- edificios
const ROLES_E = {
  sede: { hp: 1500, oro: 385, mad: 205, t: 90, tam: 4, comida: 12, arm: 5, vis: 11 },
  granja: { hp: 500, oro: 80, mad: 20, t: 25, tam: 2, comida: 8, arm: 3, vis: 7 },
  altar: { hp: 900, oro: 180, mad: 50, t: 35, tam: 3, arm: 4, vis: 8 },
  cuartel: { hp: 1500, oro: 160, mad: 60, t: 40, tam: 3, arm: 4, vis: 8 },
  aserradero: { hp: 900, oro: 120, mad: 0, t: 35, tam: 3, arm: 4, vis: 8 },
  tienda: { hp: 500, oro: 130, mad: 30, t: 25, tam: 2, arm: 3, vis: 7 },
  torre: { hp: 550, oro: 100, mad: 60, t: 28, tam: 2, arm: 4, vis: 12, dmg: 26, cd: 1, rng: 112, at: "perforante" },
  santuario: { hp: 900, oro: 150, mad: 140, t: 45, tam: 3, arm: 4, vis: 8, tier: 2 },
  taller: { hp: 1000, oro: 140, mad: 140, t: 45, tam: 3, arm: 4, vis: 8, tier: 2 },
  nido: { hp: 1100, oro: 230, mad: 150, t: 50, tam: 3, arm: 4, vis: 9, tier: 3 },
  pozo: { hp: 700, oro: 150, mad: 0, t: 40, tam: 3, arm: 4, vis: 7, enMina: true },
};
// que entrena cada edificio y desde que nivel de la sede
const ENTRENA = { sede: ["obrero"], cuartel: ["melee", "distancia", "pesado"], santuario: ["magico"], taller: ["asedio"], nido: ["volador"] };
const TIER_UNIDAD = { obrero: 1, melee: 1, distancia: 1, pesado: 3, magico: 2, asedio: 2, volador: 3 };
const SUBIR_SEDE = [null, null, { oro: 300, mad: 180, t: 55 }, { oro: 360, mad: 240, t: 65 }];

// mejoras: tres niveles, atadas al nivel de la sede
const MEJORAS = {
  armas: { n: "Armas", d: "+15% de daño a todas tus tropas por nivel", ed: "aserradero", ic: [1, 6], costo: [[100, 50], [150, 100], [200, 150]], t: 40 },
  armadura: { n: "Armadura", d: "+2 de armadura a todas tus tropas por nivel", ed: "aserradero", ic: [2, 13], costo: [[100, 75], [150, 125], [200, 175]], t: 40 },
  lena: { n: "Recolección", d: "Tus obreros traen más madera por viaje", ed: "aserradero", ic: [3, 9], costo: [[0, 100], [0, 200]], t: 35 },
  magia: { n: "Maestría mágica", d: "Tus hechiceros tienen más maná y lanzan más fuerte", ed: "santuario", ic: [11, 1], costo: [[100, 100], [150, 150]], t: 40 },
};

// ---------------------------------------------------------------- razas
const RAZAS = {
  bastion: {
    n: "El Bastión", lema: "Murallas, milicia y magia", color: "#7fb8ff",
    d: "Fácil de aprender. Tus obreros pueden volverse milicia para defender (botón A las armas) y varios juntos construyen más rápido.",
    obrero: "peon_b",
    u: { obrero: ["Aldeano", "peon_b"], melee: ["Escudero", "espada_b"], distancia: ["Ballestera", "arco_b"], magico: ["Sanadora", "mago_b"], pesado: ["Coloso de hierro", "pesado_b"], asedio: ["Catapulta rodante", "maquina_b"], volador: ["Águila de guerra", "ave_b"] },
    e: { sede: ["Ayuntamiento", "Fortaleza", "Castillo"], granja: "Granja", altar: "Altar de los Reyes", cuartel: "Cuartel", aserradero: "Herrería y aserradero", tienda: "Bazar", torre: "Atalaya", santuario: "Capilla", taller: "Taller", nido: "Aguilera" },
    hechizo: { n: "Curación", d: "Cura a un aliado herido", t: "curar", mana: 25, cd: 2, v: 60 },
    heroes: ["aldric", "ysolda", "bruna"],
  },
  manada: {
    n: "La Manada", lema: "Fuerza bruta y saqueo", color: "#ffa05a",
    d: "Para atacar. Sus tropas pegan duro y ganan oro al golpear edificios enemigos. Los obreros pueden esconderse en las madrigueras para disparar.",
    obrero: "peon_m",
    u: { obrero: ["Cachorro", "peon_m"], melee: ["Hachero", "hacha_m"], distancia: ["Lanzador", "arco_m"], magico: ["Chamán", "chaman_m"], pesado: ["Bruto", "pesado_m"], asedio: ["Bisonte ariete", "bestia_m"], volador: ["Buitre jinete", "ave_m"] },
    e: { sede: ["Gran Tienda", "Bastida", "Ciudadela de guerra"], granja: "Madriguera", altar: "Altar de la Luna", cuartel: "Barraca", aserradero: "Forja", tienda: "Trueque", torre: "Torre de pinchos", santuario: "Choza espiritual", taller: "Corral de bestias", nido: "Risco" },
    hechizo: { n: "Sed de sangre", d: "Un aliado ataca y corre más rápido", t: "frenesi", mana: 40, cd: 3, v: .4 },
    heroes: ["gorrak", "urda", "moka"],
  },
  cripta: {
    n: "La Cripta", lema: "Muertos que no descansan", color: "#c79bff",
    d: "Distinta: los acólitos sacan oro sin cargarlo, los gules cortan la madera y los edificios solo se levantan sobre tierra podrida (cerca de tu sede o tus zigurats).",
    obrero: "peon_c",
    u: { obrero: ["Acólito", "peon_c"], melee: ["Gul", "gul_c"], distancia: ["Brujo de huesos", "brujo_c"], magico: ["Nigromante", "nigro_c"], pesado: ["Momia colosal", "pesado_c"], asedio: ["Escorpión de cripta", "maquina_c"], volador: ["Murciélago sombrío", "ave_c"] },
    e: { sede: ["Necrópolis", "Salón de difuntos", "Ciudadela negra"], granja: "Zigurat", altar: "Altar de sombras", cuartel: "Cripta", aserradero: "Osario", tienda: "Reliquiario", torre: "Obelisco", santuario: "Templo maldito", taller: "Matadero", nido: "Campanario", pozo: "Mina embrujada" },
    hechizo: { n: "Levantar muertos", d: "Levanta dos esqueletos de un cadáver cercano", t: "levantar", mana: 75, cd: 6, v: 2 },
    heroes: ["hueso", "vesna", "ombra"],
  },
  bosque: {
    n: "El Bosque", lema: "Espíritus y sigilo", color: "#8fe070",
    d: "Para jugar con astucia. Los espíritus sacan madera sin talar árboles, envuelven la mina para sacar oro, y de noche tus tropas se curan solas.",
    obrero: "peon_s",
    u: { obrero: ["Espíritu", "peon_s"], melee: ["Guardián de piedra", "guarda_s"], distancia: ["Exploradora", "arco_s"], magico: ["Druida", "druida_s"], pesado: ["Gigante de escarcha", "pesado_s"], asedio: ["Erizo lanzador", "maquina_s"], volador: ["Halcón espectral", "ave_s"] },
    e: { sede: ["Árbol madre", "Árbol anciano", "Árbol eterno"], granja: "Pozo de luna", altar: "Altar de los ancestros", cuartel: "Claro de guerra", aserradero: "Salón del cazador", tienda: "Nido de maravillas", torre: "Vigía", santuario: "Círculo druida", taller: "Zarzal", nido: "Copa alta", pozo: "Raíz envolvente" },
    hechizo: { n: "Raíces", d: "Atrapa y daña a un enemigo", t: "raices", mana: 60, cd: 5, v: 2.5 },
    heroes: ["lira", "roble", "umbrio"],
  },
};
const ORDEN_RAZAS = ["bastion", "manada", "cripta", "bosque"];
// pequeñas diferencias de cada raza
const AJUSTE = {
  bastion: { distancia: { hp: 330 } },
  manada: { melee: { hp: 500, dmg: 16, oro: 150 }, distancia: { dmg: 21 }, pesado: { hp: 1000 }, obrero: { hp: 260 } },
  cripta: { melee: { hp: 360, dmg: 13, oro: 120, vel: 52, def: "pesada" }, obrero: { hp: 210 }, volador: { dmg: 32, vel: 68 } },
  bosque: { distancia: { rng: 96, hp: 280, dmg: 20 }, obrero: { hp: 150, dmg: 3, oro: 60 }, melee: { arm: 4 } },
};
const TIPOS = {}; // "raza.rol" -> datos completos
for (const r of ORDEN_RAZAS) for (const rol in ROLES_U) {
  const [n, spr] = RAZAS[r].u[rol];
  TIPOS[r + "." + rol] = Object.assign({ n, spr, rol, raza: r }, ROLES_U[rol], (AJUSTE[r] || {})[rol]);
}
TIPOS["bastion.milicia"] = Object.assign({}, TIPOS["bastion.obrero"], { n: "Milicia", rol: "milicia", spr: "peon_b", hp: 240, dmg: 14, arm: 4, def: "pesada", vel: 54 });
TIPOS.esqueleto = { n: "Esqueleto", spr: "hueso_c", rol: "invocado", hp: 190, dmg: 14, cd: 1.3, rng: 8, vel: 48, arm: 1, at: "normal", def: "pesada", comida: 0, vis: 7 };
TIPOS.agua = { n: "Guardián de agua", spr: "limo", rol: "invocado", hp: 420, dmg: 24, cd: 1.5, rng: 70, vel: 40, arm: 1, at: "perforante", def: "pesada", comida: 0, vis: 8 };
TIPOS.lobo_e = { n: "Lobo espiritual", spr: "lobo_m", rol: "invocado", hp: 280, dmg: 18, cd: 1.1, rng: 8, vel: 66, arm: 1, at: "normal", def: "pesada", comida: 0, vis: 9 };
TIPOS.treant = { n: "Brote guerrero", spr: "druida_s", rol: "invocado", hp: 340, dmg: 18, cd: 1.5, rng: 8, vel: 44, arm: 1, at: "normal", def: "pesada", comida: 0, vis: 7 };
TIPOS.infernal = { n: "Coloso infernal", spr: "demonio", rol: "invocado", hp: 1500, dmg: 52, cd: 1.4, rng: 12, vel: 46, arm: 6, at: "caos", def: "pesada", comida: 0, vis: 9 };
// mercenarios
TIPOS.m_diablo = { n: "Diablillo mercenario", spr: "merc_diablo", rol: "mercenario", hp: 340, dmg: 20, cd: 1.5, rng: 76, vel: 52, arm: 1, at: "perforante", def: "media", comida: 2, oro: 170, mad: 20, vis: 9 };
TIPOS.m_toro = { n: "Toro mercenario", spr: "merc_toro", rol: "mercenario", hp: 780, dmg: 30, cd: 1.5, rng: 10, vel: 48, arm: 3, at: "normal", def: "media", comida: 4, oro: 280, mad: 40, vis: 8 };
TIPOS.m_maquina = { n: "Autómata demoledor", spr: "merc_maquina", rol: "mercenario", hp: 460, dmg: 68, cd: 3.2, rng: 120, vel: 40, arm: 2, at: "asedio", def: "pesada", comida: 3, oro: 260, mad: 60, area: 22, vis: 9 };
const MERCENARIOS = ["m_diablo", "m_toro", "m_maquina"];
// monstruos neutrales: nivel = experiencia y botin
const creep = (n, spr, lv, hp, dmg, o) => Object.assign({ n, spr, lv, hp, dmg, rol: "creep", cd: 1.5, rng: 10, vel: 42, arm: Math.floor(lv / 3), at: "normal", def: "media", vis: 7, comida: 0 }, o);
Object.assign(TIPOS, {
  c_rata: creep("Rata gigante", "rata", 1, 190, 8), c_limo: creep("Limo", "limo", 2, 280, 11, { def: "pesada" }),
  c_cangrejo: creep("Cangrejo", "cangrejo", 2, 300, 12, { def: "pesada" }), c_serpiente: creep("Víbora", "serpiente", 3, 260, 17, { rng: 60, at: "perforante" }),
  c_lobo: creep("Lobo salvaje", "lobo", 3, 420, 18, { vel: 56 }), c_arana: creep("Araña", "arana", 4, 520, 20, { def: "ligera" }),
  c_escorpion: creep("Escorpión", "escorpion", 5, 560, 26, { rng: 66, at: "perforante" }), c_yeti: creep("Yeti", "yeti", 6, 900, 34, { def: "pesada" }),
  c_rey: creep("Rey cangrejo", "rey_cangrejo", 8, 1250, 40, { def: "pesada", area: 20 }), c_demonio: creep("Señor del hielo", "demonio", 10, 2100, 56, { at: "caos", area: 26, rng: 14 }),
});
const CAMPOS = {
  1: [["c_rata", "c_rata", "c_limo"], ["c_cangrejo", "c_rata", "c_rata"], ["c_limo", "c_limo", "c_serpiente"]],
  2: [["c_lobo", "c_lobo", "c_serpiente"], ["c_arana", "c_serpiente", "c_cangrejo"], ["c_escorpion", "c_lobo"]],
  3: [["c_yeti", "c_arana", "c_escorpion"], ["c_rey", "c_cangrejo", "c_cangrejo"], ["c_demonio", "c_yeti"]],
};

// ---------------------------------------------------------------- heroes
// habilidad: t = tipo, v = potencia por nivel, m = maná, cd = espera, r = alcance, ar = radio
const hab = (n, t, ic, d, o) => Object.assign({ n, t, ic, d, m: 0, cd: 1, v: [0, 0, 0], r: 100 }, o);
const H = (n, titulo, spr, o, habs) => Object.assign({ n, titulo, spr, habs, hp: 600, mana: 240, dmg: 30, cd: 1.6, rng: 8, vel: 50, arm: 3, sube: [75, 3.5, 24, .4] }, o);
const HEROES = {
  aldric: H("Aldric", "Paladín", "paladin", { hp: 700, rol: "Aguanta y cura" }, [
    hab("Luz sanadora", "luz", [4, 25], "Cura a un aliado, o daña a un muerto viviente", { m: 65, cd: 6, v: [220, 340, 460] }),
    hab("Escudo sagrado", "invul", [2, 13], "Nada puede hacerle daño por unos segundos", { m: 40, cd: 30, v: [5, 7, 9] }),
    hab("Aura de firmeza", "aura", [2, 16], "Pasiva: más armadura para los aliados cercanos", { pasiva: true, aura: "arm", v: [2, 3.5, 5] }),
    hab("Resurrección", "resucitar", [0, 3], "Devuelve a la vida hasta 6 tropas caídas cerca", { m: 200, cd: 180, v: [6] })]),
  ysolda: H("Ysolda", "Archimaga", "archimaga", { hp: 500, mana: 320, dmg: 26, rng: 90, arm: 2, bala: "#8fd8ff", rol: "Magia a distancia" }, [
    hab("Ventisca", "lluvia", [11, 1], "Hielo que cae varias veces en una zona", { m: 75, cd: 8, v: [40, 55, 70], ar: 40, r: 130, color: "#bfe8ff" }),
    hab("Guardián de agua", "invocar", [5, 25], "Invoca un guardián que dispara", { m: 125, cd: 22, v: [1, 1.35, 1.7], que: "agua", cant: 1 }),
    hab("Aura de claridad", "aura", [8, 17], "Pasiva: tu gente recupera maná más rápido", { pasiva: true, aura: "mana", v: [.8, 1.6, 2.4] }),
    hab("Gran regreso", "regreso", [0, 21], "Lleva a la archimaga y a tu ejército cercano a tu base", { m: 100, cd: 45, v: [0] })]),
  bruna: H("Bruna", "Reina de la colina", "capitana", { hp: 750, mana: 210, dmg: 34, rol: "Aturde y aguanta" }, [
    hab("Martillazo", "rayo", [1, 8], "Lanza su martillo: daña y aturde", { m: 75, cd: 9, v: [100, 180, 260], aturde: [2.5, 3, 3.5], r: 100, color: "#ffe08a" }),
    hab("Trueno", "pisoton", [9, 9], "Golpea el suelo: daña y frena a los de alrededor", { m: 90, cd: 8, v: [60, 100, 140], ar: 48, frena: .5 }),
    hab("Golpe certero", "pasiva", [3, 9], "Pasiva: a veces aturde al golpear", { pasiva: true, efecto: "bash", v: [.2, .3, .4] }),
    hab("Avatar", "avatar", [14, 9], "Se vuelve gigante: mucha más vida, daño y armadura", { m: 150, cd: 150, v: [500], dur: 40 })]),
  gorrak: H("Gorrak", "Filo errante", "desollador", { hp: 600, dmg: 40, cd: 1.5, vel: 56, rol: "Asesino" }, [
    hab("Paso de viento", "invis", [8, 17], "Se vuelve invisible y corre; el primer golpe duele más", { m: 75, cd: 8, v: [40, 70, 100], dur: 12 }),
    hab("Tajo brutal", "pasiva", [0, 7], "Pasiva: a veces pega mucho más fuerte", { pasiva: true, efecto: "critico", v: [2, 3, 4] }),
    hab("Reflejos", "replicas", [4, 4], "Crea copias falsas para confundir", { m: 115, cd: 25, v: [1, 2, 3] }),
    hab("Torbellino de acero", "torbellino", [4, 7], "Gira cortando todo a su alrededor", { m: 180, cd: 100, v: [110], dur: 6, ar: 34 })]),
  urda: H("Urda", "Jefa de guerra", "caudillo", { hp: 800, mana: 200, dmg: 34, vel: 48, rol: "Primera línea" }, [
    hab("Ola de choque", "ola", [9, 9], "Onda que daña en línea recta", { m: 100, cd: 8, v: [90, 150, 210], r: 120, color: "#ffb060" }),
    hab("Pisotón", "pisoton", [3, 9], "Aturde a los enemigos de alrededor", { m: 90, cd: 8, v: [25, 50, 75], ar: 42, aturde: [2, 2.7, 3.4] }),
    hab("Aura de marcha", "aura", [2, 18], "Pasiva: tu gente corre más", { pasiva: true, aura: "vel", v: [.1, .2, .3] }),
    hab("Renacer", "pasiva", [0, 3], "Pasiva: al morir vuelve a levantarse", { pasiva: true, efecto: "renacer", cd: 200, v: [1] })]),
  moka: H("Moka", "Vidente", "vidente", { hp: 500, mana: 300, dmg: 26, rng: 90, arm: 2, bala: "#a0d0ff", rol: "Rayos y lobos" }, [
    hab("Cadena de rayos", "cadena", [1, 14], "Un rayo que salta entre enemigos", { m: 100, cd: 9, v: [90, 135, 180], r: 110, color: "#a0d0ff" }),
    hab("Lobos espirituales", "invocar", [0, 2], "Invoca dos lobos", { m: 90, cd: 22, v: [1, 1.35, 1.7], que: "lobo_e", cant: 2 }),
    hab("Ojo lejano", "ojo", [8, 4], "Muestra cualquier rincón del mapa", { m: 50, cd: 10, v: [8], r: 9999, ar: 100 }),
    hab("Terremoto", "lluvia", [12, 9], "Destroza edificios y frena en una zona", { m: 150, cd: 90, v: [50], ar: 70, r: 120, color: "#c89060", edif: 2.5, olas: 12, frena: .6 })]),
  hueso: H("Señor Hueso", "Caballero caído", "senorhueso", { hp: 700, vel: 54, dmg: 34, rol: "Jinete de la muerte" }, [
    hab("Abrazo oscuro", "luz", [9, 25], "Cura a un muerto viviente aliado, o daña a un vivo", { m: 75, cd: 6, v: [220, 340, 460], oscura: true }),
    hab("Pacto", "pacto", [0, 2], "Sacrifica una tropa tuya para curarse", { m: 25, cd: 12, v: [.8, 1.1, 1.4] }),
    hab("Aura profana", "aura", [1, 16], "Pasiva: tu gente corre más y se cura sola", { pasiva: true, aura: "profana", v: [1, 2, 3] }),
    hab("Legión de los caídos", "resucitar", [0, 2], "Levanta hasta 6 cadáveres para que peleen un rato", { m: 175, cd: 180, v: [6], temporal: 40 })]),
  vesna: H("Vesna", "Condesa", "condesa", { hp: 620, mana: 270, dmg: 32, vel: 52, rol: "Roba vida" }, [
    hab("Enjambre", "ola", [9, 17], "Nube de murciélagos en línea recta", { m: 110, cd: 9, v: [75, 130, 200], r: 120, color: "#b070ff" }),
    hab("Sueño", "dormir", [13, 3], "Duerme a un enemigo hasta que lo golpeen", { m: 50, cd: 9, v: [15, 25, 35], r: 90 }),
    hab("Aura vampírica", "aura", [3, 25], "Pasiva: tus guerreros cuerpo a cuerpo roban vida", { pasiva: true, aura: "vamp", v: [.15, .3, .45] }),
    hab("Coloso infernal", "invocar", [6, 17], "Cae un coloso que aturde al llegar", { m: 175, cd: 180, v: [1], que: "infernal", cant: 1, r: 110, ar: 36 })]),
  ombra: H("Ombra", "Liche", "nigro_c", { hp: 480, mana: 320, dmg: 26, rng: 92, arm: 2, bala: "#90e0ff", rol: "Hielo y muerte" }, [
    hab("Nova de hielo", "zona", [13, 17], "Estalla hielo que daña y frena", { m: 110, cd: 8, v: [100, 160, 220], ar: 38, r: 110, frena: .45, color: "#90e0ff" }),
    hab("Piel de escarcha", "escudo", [2, 13], "Da mucha armadura a un aliado", { m: 40, cd: 5, v: [5, 8, 11], dur: 30, r: 110 }),
    hab("Rito oscuro", "rito", [9, 25], "Sacrifica una tropa tuya para recuperar maná", { m: 0, cd: 15, v: [.35, .55, .75] }),
    hab("Invierno eterno", "lluvia", [0, 21], "Podredumbre helada en una zona enorme", { m: 200, cd: 150, v: [45], ar: 80, r: 140, color: "#a0f0d0", edif: 1.5, olas: 30 })]),
  lira: H("Lira", "Centinela", "centinela", { hp: 520, dmg: 30, rng: 100, vel: 52, arm: 2, bala: "#ffd080", rol: "Tiradora" }, [
    hab("Flechas de fuego", "pasiva", [1, 12], "Pasiva: sus flechas hacen daño extra", { pasiva: true, efecto: "fuego", v: [10, 18, 26] }),
    hab("Búho vigía", "ojo", [8, 4], "Muestra una zona del mapa", { m: 40, cd: 12, v: [20], r: 9999, ar: 90 }),
    hab("Aura de puntería", "aura", [3, 9], "Pasiva: más daño para tus tiradores", { pasiva: true, aura: "punteria", v: [.1, .2, .3] }),
    hab("Lluvia de estrellas", "estrellas", [0, 5], "Caen estrellas sobre todos los enemigos cercanos", { m: 200, cd: 180, v: [45], ar: 110, dur: 10 })]),
  roble: H("Roble", "Anciano del bosque", "anciano", { hp: 620, mana: 290, dmg: 28, rng: 70, bala: "#90f070", rol: "Apoyo y control" }, [
    hab("Raíces", "raices", [1, 17], "Atrapa a un enemigo y le hace daño", { m: 75, cd: 9, v: [15, 25, 35], dur: [5, 7, 9], r: 110 }),
    hab("Fuerza del bosque", "brotes", [12, 17], "Convierte árboles en guerreros", { m: 100, cd: 20, v: [2, 3, 4], r: 110, ar: 40 }),
    hab("Aura de espinas", "aura", [4, 16], "Pasiva: quien pega cuerpo a cuerpo se hace daño", { pasiva: true, aura: "espinas", v: [.15, .25, .35] }),
    hab("Calma", "calma", [3, 25], "Cura poco a poco a todos los aliados cercanos", { m: 150, cd: 120, v: [40], ar: 110, dur: 10 })]),
  umbrio: H("Zeth", "Cazador umbrío", "sombra", { hp: 640, dmg: 34, vel: 56, arm: 3, rol: "Caza héroes" }, [
    hab("Quemar maná", "quemar", [11, 1], "Le quita maná al enemigo y lo daña", { m: 50, cd: 7, v: [60, 110, 160], r: 50 }),
    hab("Inmolación", "inmolar", [6, 17], "Arde y quema a los que están cerca", { m: 35, cd: 20, v: [12, 20, 28], ar: 30, dur: 12 }),
    hab("Evasión", "pasiva", [4, 4], "Pasiva: a veces esquiva los golpes", { pasiva: true, efecto: "evasion", v: [.12, .22, .32] }),
    hab("Metamorfosis", "avatar", [0, 2], "Se transforma en demonio: más vida y ataca de lejos", { m: 150, cd: 150, v: [600], dur: 45, rng: 80 })]),
  // heroes neutrales de la taberna
  errante: H("La Errante", "Viajera", "errante", { hp: 640, mana: 270, rol: "Un poco de todo", neutral: true }, [
    hab("Frasco ardiente", "zona", [3, 25], "Explosión de fuego en una zona", { m: 90, cd: 8, v: [80, 130, 180], ar: 34, r: 100, color: "#ff8a40" }),
    hab("Canto curativo", "curazona", [12, 17], "Cura a los aliados de alrededor", { m: 110, cd: 14, v: [120, 190, 260], ar: 60 }),
    hab("Paso ligero", "pasiva", [2, 18], "Pasiva: a veces esquiva los golpes", { pasiva: true, efecto: "evasion", v: [.1, .18, .26] }),
    hab("Tormenta", "lluvia", [1, 14], "Rayos sobre una zona amplia", { m: 180, cd: 130, v: [70], ar: 70, r: 130, color: "#d0c0ff", olas: 14 })]),
  monje: H("Tuko", "Monje", "monje", { hp: 660, mana: 230, dmg: 34, vel: 56, rol: "Ágil y molesto", neutral: true }, [
    hab("Patada voladora", "rayo", [2, 18], "Golpea de lejos y aturde", { m: 70, cd: 9, v: [90, 150, 210], aturde: [1.5, 2, 2.5], r: 90, color: "#ffd0a0" }),
    hab("Gran salto", "salto", [0, 21], "Salta a otro sitio", { m: 50, cd: 10, v: [90, 115, 140] }),
    hab("Puño de hierro", "pasiva", [2, 9], "Pasiva: a veces pega mucho más fuerte", { pasiva: true, efecto: "critico", v: [1.8, 2.4, 3] }),
    hab("Furia interior", "avatar", [14, 9], "Más vida, daño y armadura", { m: 130, cd: 140, v: [450], dur: 35 })]),
};
const HEROES_TABERNA = ["errante", "monje"];

// ---------------------------------------------------------------- objetos
const OBJETOS = {
  vida: { n: "Poción de vida", ic: [0, 25], oro: 150, uso: "curar", v: 350, cargas: 1, d: "Recupera 350 de vida al instante" },
  mana: { n: "Poción de maná", ic: [5, 25], oro: 150, uso: "mana", v: 200, cargas: 1, d: "Recupera 200 de maná" },
  portal: { n: "Pergamino de regreso", ic: [0, 21], oro: 300, uso: "portal", cargas: 1, d: "Lleva al héroe y a los suyos a su sede más cercana al héroe... tras 3 segundos quieto" },
  sanacion: { n: "Pergamino de sanación", ic: [1, 21], oro: 200, uso: "sanarzona", v: 160, cargas: 1, d: "Cura 160 a todos tus soldados cercanos" },
  botas: { n: "Botas veloces", ic: [2, 18], oro: 250, vel: 10, d: "Camina bastante más rápido" },
  garras: { n: "Garras de guerra", ic: [2, 9], oro: 350, dmg: 9, d: "+9 de daño" },
  anillo: { n: "Anillo de defensa", ic: [0, 16], oro: 300, arm: 4, d: "+4 de armadura" },
  corazon: { n: "Corazón de gigante", ic: [6, 1], oro: 400, hp: 250, d: "+250 de vida máxima" },
  amuleto: { n: "Amuleto del sabio", ic: [8, 17], oro: 350, mmax: 150, regm: 1, d: "+150 de maná y lo recupera antes" },
  regen: { n: "Anillo de vida", ic: [3, 16], oro: 300, regh: 4, d: "Recupera vida todo el tiempo" },
  varita: { n: "Vara de tormenta", ic: [1, 14], oro: 250, uso: "rayo", v: 180, cargas: 3, d: "Lanza un rayo al enemigo más cercano (3 usos)" },
  huevo: { n: "Silbato de lobos", ic: [9, 17], oro: 250, uso: "lobos", cargas: 2, d: "Llama a dos lobos (2 usos)" },
  tomo_f: { n: "Libro de fuerza", ic: [14, 3], tomo: "dmg", v: 5, d: "+5 de daño para siempre" },
  tomo_v: { n: "Libro de vida", ic: [6, 17], tomo: "hp", v: 120, d: "+120 de vida para siempre" },
  tomo_x: { n: "Libro de experiencia", ic: [9, 4], tomo: "xp", v: 250, d: "El héroe gana 250 de experiencia" },
  cruz: { n: "Cruz del regreso", ic: [0, 3], oro: 800, renacer: true, d: "Si el héroe muere, revive allí mismo (se gasta)" },
};
const TIENDA_BASE = ["vida", "mana", "portal", "sanacion", "botas", "huevo"];
const TIENDA_MERCADER = ["botas", "garras", "anillo", "corazon", "amuleto", "regen", "varita", "cruz"];
const BOTIN = { 1: ["vida", "mana", "huevo", "sanacion"], 2: ["botas", "garras", "anillo", "regen", "tomo_v", "varita"], 3: ["corazon", "amuleto", "garras", "tomo_f", "tomo_x", "cruz"] };
