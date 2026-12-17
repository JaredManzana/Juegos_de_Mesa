// Shattered Knight: todos los datos del juego (héroes, armas, enemigos, jefes, biomas, dificultades). Licencia GPLv3, ver LEEME.md
"use strict";
const T = 16;                       // tamaño de una casilla
const VERSION = "1.0";

// ------------------------------------------------------------ dificultades
// hp/dano: multiplicador de enemigos; elite: probabilidad de enemigo élite; pisos: cuántos pisos tiene la partida (Infinity = sin fin)
const RUSH_ORDEN = () => BIOMAS.flatMap(b => b.jefes);   // orden de la Avalancha: todos los jefes, bioma por bioma
const DIFICULTADES = [
  { id: 0, nom: "Fácil",     color: "#7fd16a", pisos: 6,        hp: .75, dano: .6,  elite: 0,    cant: .8,  gemas: 1,   desc: "Para aprender. 6 pisos y 2 jefes." },
  { id: 1, nom: "Normal",    color: "#e8d36a", pisos: 9,        hp: 1,   dano: 1,   elite: .05,  cant: 1,   gemas: 1.6, desc: "La aventura de verdad. 9 pisos y 3 jefes." },
  { id: 2, nom: "Difícil",   color: "#f0a040", pisos: 12,       hp: 1.45, dano: 1.3, elite: .15,  cant: 1.15, gemas: 2.4, desc: "Enemigos duros y élites. 12 pisos y 4 jefes." },
  { id: 3, nom: "Pesadilla", color: "#e8604a", pisos: 15,       hp: 2,   dano: 1.7, elite: .3,   cant: 1.3, gemas: 3.5, desc: "Los 5 biomas completos, con 5 jefes brutales." },
  { id: 4, nom: "Calvario",  color: "#c060e0", pisos: 18,       hp: 2.8, dano: 2.3, elite: .5,   cant: 1.45, gemas: 5,  desc: "Casi todos son élites. 18 pisos y 6 jefes." },
  { id: 5, nom: "Imposible", color: "#ff3050", pisos: Infinity, hp: 3.6, dano: 3,   elite: .7,   cant: 1.6, gemas: 8,  desc: "Sin final. Cada piso es más duro que el anterior." },
  { id: 6, nom: "Avalancha", color: "#ff9a30", pisos: Infinity, rush: true, hp: 1.25, dano: 1.2, elite: 0, cant: 1, gemas: 7, desc: "Jefe tras jefe, sin parar. Los 47 jefes y luego otra vuelta, más duros. Entre uno y otro: cofres, portal y un respiro." },
];
// cuánto sube todo al jugar con más gente (1 a 4 jugadores)
const porJugadores = n => ({ hp: 1 + .65 * (n - 1), cant: 1 + .35 * (n - 1), jefe: 1 + .85 * (n - 1), botin: 1 + .25 * (n - 1) });

// ------------------------------------------------------------ héroes
// habilidad: id que entiende sim.js; pasiva: modificadores fijos
const HEROES = [
  { id: "warrior", nom: "Guerrero", spr: "warrior", hp: 85, arm: 22, en: 180, vel: 82, arma: "espada_corta",
    hab: { id: "grito", nom: "Grito de guerra", cd: 11, desc: "Onda que empuja y aturde a los enemigos cercanos y te da escudo." },
    habs: [{ id: "grito", nom: "Grito de guerra", cd: 11, desc: "Onda que empuja y aturde a los enemigos cercanos y te da escudo." }, { id: "torbellino", nom: "Torbellino", cd: 8, desc: "Giras con la espada: golpeas a todos los que te rodean y los empujas." }, { id: "salto", nom: "Salto aplastante", cd: 10, desc: "Saltas hacia donde apuntas y al caer aturdes y dañas en área." }],
    pas: "Golpes cuerpo a cuerpo +35% de daño.", mod: { melee: .35 } },
  { id: "mage", nom: "Maga", spr: "mage", hp: 60, arm: 16, en: 260, vel: 84, arma: "varita_chispas", arma2: "daga",
    hab: { id: "meteoros", nom: "Lluvia de meteoros", cd: 13, desc: "Caen 7 meteoros sobre los enemigos más cercanos." },
    habs: [{ id: "meteoros", nom: "Lluvia de meteoros", cd: 13, desc: "Caen 7 meteoros sobre los enemigos más cercanos." }, { id: "nova", nom: "Nova glacial", cd: 10, desc: "Un anillo de hielo daña y congela a los enemigos cercanos." }, { id: "cadena", nom: "Rayo en cadena", cd: 9, desc: "Un rayo salta entre hasta 6 enemigos cercanos." }],
    pas: "Las armas mágicas gastan 30% menos de energía.", mod: { magia: .3 } },
  { id: "rogue", nom: "Pícaro", spr: "rogue", hp: 65, arm: 18, en: 190, vel: 92, arma: "daga",
    hab: { id: "sombra", nom: "Paso sombrío", cd: 8, desc: "Te lanzas hacia delante, eres invisible 2 s y tu siguiente golpe es crítico." },
    habs: [{ id: "sombra", nom: "Paso sombrío", cd: 8, desc: "Te lanzas hacia delante, eres invisible 2 s y tu siguiente golpe es crítico." }, { id: "dagas", nom: "Abanico de dagas", cd: 7, desc: "Lanzas 9 dagas en abanico hacia donde apuntas." }, { id: "humo", nom: "Cortina de humo", cd: 11, desc: "Aturde a los cercanos y te vuelves invisible 3 s." }],
    pas: "20% de probabilidad de golpe crítico.", mod: { crit: .2 } },
  { id: "huntress", nom: "Cazadora", spr: "huntress", hp: 65, arm: 18, en: 200, vel: 88, arma: "arco_corto", arma2: "espada_corta",
    hab: { id: "lluvia", nom: "Tormenta de flechas", cd: 12, desc: "3 s disparando en todas direcciones al doble de velocidad." },
    habs: [{ id: "lluvia", nom: "Tormenta de flechas", cd: 12, desc: "3 s disparando en todas direcciones al doble de velocidad." }, { id: "certero", nom: "Disparo certero", cd: 8, desc: "Una flecha gigante que atraviesa todo y hace daño enorme." }, { id: "espinas", nom: "Trampa de espinas", cd: 10, desc: "Dejas una zona de espinas que daña y frena a quien la pise." }],
    pas: "Las flechas atraviesan 1 enemigo más y llegan más lejos.", mod: { perfora: 1, alcance: .25 } },
  { id: "duelist", nom: "Duelista", spr: "duelist", hp: 70, arm: 20, en: 190, vel: 90, arma: "estoque",
    hab: { id: "estocada", nom: "Estocada", cd: 7, desc: "Embistes atravesando enemigos: daño enorme y no te pueden herir." },
    habs: [{ id: "estocada", nom: "Estocada", cd: 7, desc: "Embistes atravesando enemigos: daño enorme y no te pueden herir." }, { id: "parada", nom: "Parada y réplica", cd: 9, desc: "1 s de guardia: borras balas, aturdes cercanos y tu siguiente golpe es crítico." }, { id: "furia", nom: "Danza de acero", cd: 12, desc: "4 s con 70% más de velocidad de ataque y de movimiento." }],
    pas: "+20% de velocidad de ataque.", mod: { cad: .2 } },
  { id: "cleric", nom: "Clériga", spr: "cleric", hp: 75, arm: 20, en: 210, vel: 84, arma: "varita_arcana", arma2: "daga",
    hab: { id: "luz", nom: "Luz sagrada", cd: 15, desc: "Cura a todo el equipo, borra balas enemigas y da escudo." },
    habs: [{ id: "luz", nom: "Luz sagrada", cd: 15, desc: "Cura a todo el equipo, borra balas enemigas y da escudo." }, { id: "escudo", nom: "Égida sagrada", cd: 14, desc: "Todo el equipo es invulnerable 2.5 s y gana escudo." }, { id: "castigo", nom: "Castigo divino", cd: 10, desc: "Una explosión de luz daña a todos los enemigos cercanos y los quema." }],
    pas: "Recupera vida al limpiar una sala.", mod: { sanaSala: 18 } },
];

// icono de cada habilidad: fila y columna de hero_skills.png (16×16)
const ICO_HAB = { grito: [20, 2], torbellino: [1, 0], salto: [18, 1], meteoros: [4, 4], nova: [3, 6], cadena: [6, 6], sombra: [6, 0], dagas: [8, 2], humo: [8, 1], lluvia: [15, 5], certero: [10, 3], espinas: [23, 6], estocada: [9, 2], parada: [9, 4], furia: [9, 5], luz: [18, 4], escudo: [19, 5], castigo: [19, 4] };
for (const h of HEROES) for (const hb of h.habs) hb.ic = ICO_HAB[hb.id] || [0, 0];
// ropas cosméticas (fila de la hoja de cada héroe); 0 = la de siempre
const COSMETICOS = [
  { id: 0, nom: "Ropa de siempre", costo: 0 }, { id: 1, nom: "Túnica de tela", costo: 30 }, { id: 2, nom: "Cuero curtido", costo: 45 },
  { id: 3, nom: "Cota de malla", costo: 70 }, { id: 4, nom: "Armadura escarlata", costo: 100 }, { id: 5, nom: "Manto del bosque", costo: 100 }, { id: 6, nom: "Atuendo heroico", costo: 160 },
];
// equipo inicial elegible (por jugador) y mutadores de la partida (los elige el anfitrión)
const INICIOS = [
  { id: 0, nom: "Clásico", desc: "El arma de tu héroe y una de apoyo.", ic: ["swords", 0, 0] },
  { id: 1, nom: "Guerrero", desc: "Espada corta y hacha: todo cuerpo a cuerpo.", armas: ["espada_corta", "hacha"], ic: ["swords", 2, 0] },
  { id: 2, nom: "Tirador", desc: "Arco corto y daga: ataca desde lejos.", armas: ["arco_corto", "daga"], ic: ["ranged", 0, 0] },
  { id: 3, nom: "Mago", desc: "Varita de chispas y bastón: más energía (+40).", armas: ["varita_chispas", "baston"], en: 40, ic: ["wands", 0, 0] },
];
const MUTADORES = [
  { id: "horda", nom: "Horda", desc: "40% más enemigos y 50% más oro.", ic: ["items", 3, 11] },
  { id: "cristal", nom: "Cañón de cristal", desc: "Tienes 40% menos vida pero haces 50% más daño.", ic: ["items", 12, 2] },
  { id: "veloz", nom: "Furia veloz", desc: "Los enemigos se mueven 25% más rápido.", ic: ["items", 2, 8] },
  { id: "tesoro", nom: "Tesoro maldito", desc: "Enemigos con 25% más vida, pero 80% más oro y más gemas.", ic: ["items", 8, 13] },
  { id: "jefes", nom: "Jefes furiosos", desc: "Los jefes tienen 35% más vida.", ic: ["items", 1, 8] },
];
// colores de aura de cada jugador (para reconocer aliados)
const AURAS = ["#ffe070", "#50d8ff", "#ff6a9a", "#78f070"];
// ------------------------------------------------------------ rarezas y armas
const RAREZAS = [
  { id: 0, nom: "Común",      color: "#d8d8d8", mult: 1 },
  { id: 1, nom: "Rara",       color: "#5aa8ff", mult: 1.12 },
  { id: 2, nom: "Épica",      color: "#c070ff", mult: 1.28 },
  { id: 3, nom: "Legendaria", color: "#ffb020", mult: 1.55 },
];
// tipo: melee (arco de golpe) | disp (proyectiles). cad = ataques por segundo. coste = energía por disparo
// icono: [hoja, cuadro]. estilo: forma de la bala. efecto: quemar, congelar, veneno
const ARMAS = {
  // cuerpo a cuerpo: "golpe" = cómo se mueve el arma (tajo | estocada | aplasta)
  espada_corta:   { nom: "Espada corta",    tipo: "melee", icono: ["items", 0, 6],  dano: 15, cad: 3,   alc: 24, arco: 1.9, coste: 0, sfx: "hit_slash", golpe: "tajo" },
  estoque:        { nom: "Estoque",         tipo: "melee", icono: ["items", 14, 7], dano: 13, cad: 4.2, alc: 29, arco: .9,  coste: 0, sfx: "hit_stab", golpe: "estocada", crit: .1 },
  espada_larga:   { nom: "Espada larga",    tipo: "melee", icono: ["items", 0, 7],  dano: 24, cad: 2.1, alc: 28, arco: 2.1, coste: 0, sfx: "hit_slash", golpe: "tajo" },
  espada_ancha:   { nom: "Espada ancha",    tipo: "melee", icono: ["items", 8, 7],  dano: 29, cad: 1.8, alc: 29, arco: 2.2, coste: 0, sfx: "hit_slash", golpe: "tajo" },
  espada_cristal: { nom: "Hoja de cristal", tipo: "melee", icono: ["items", 11, 7], dano: 19, cad: 2.6, alc: 26, arco: 1.9, coste: 0, sfx: "hit_magic", golpe: "tajo", onda: { dano: .6, vel: 170, estilo: "onda", color: "#7fe8ff" } },
  espada_sombria: { nom: "Hoja sombría",    tipo: "melee", icono: ["items", 12, 7], dano: 21, cad: 2.4, alc: 27, arco: 2,   coste: 0, sfx: "hit_magic", golpe: "tajo", onda: { dano: .55, vel: 150, estilo: "sombra", color: "#b060ff" } },
  mandoble:       { nom: "Mandoble",        tipo: "melee", icono: ["items", 0, 8],  dano: 38, cad: 1.3, alc: 34, arco: 2.6, coste: 2, sfx: "hit_strong", golpe: "tajo" },
  daga:           { nom: "Daga",            tipo: "melee", icono: ["items", 3, 6],  dano: 9,  cad: 5.5, alc: 18, arco: 1.4, coste: 0, sfx: "hit_stab", golpe: "estocada", crit: .15 },
  hoz:            { nom: "Hoz",             tipo: "melee", icono: ["items", 13, 6], dano: 13, cad: 4.4, alc: 21, arco: 2.4, coste: 0, sfx: "hit_slash", golpe: "tajo", crit: .2 },
  hacha:          { nom: "Hacha",           tipo: "melee", icono: ["items", 9, 6],  dano: 26, cad: 1.9, alc: 25, arco: 2,   coste: 0, sfx: "chop", golpe: "tajo" },
  hacha_guerra:   { nom: "Hacha de guerra", tipo: "melee", icono: ["items", 9, 7],  dano: 30, cad: 1.35, alc: 30, arco: 6.3, coste: 2, sfx: "chop", golpe: "aplasta", desc: "Gira y golpea a todos los que te rodean" },
  maza:           { nom: "Maza",            tipo: "melee", icono: ["items", 1, 6],  dano: 30, cad: 1.5, alc: 25, arco: 2,   coste: 1, sfx: "hit_crush", golpe: "aplasta" },
  martillo:       { nom: "Martillo de guerra", tipo: "melee", icono: ["items", 1, 8], dano: 54, cad: .9, alc: 28, arco: 2.4, coste: 3, sfx: "hammer", golpe: "aplasta" },
  lanza:          { nom: "Lanza",           tipo: "melee", icono: ["items", 10, 6], dano: 22, cad: 2,   alc: 41, arco: .6,  coste: 0, sfx: "hit_stab", golpe: "estocada" },
  tridente:       { nom: "Tridente",        tipo: "melee", icono: ["items", 13, 9], dano: 27, cad: 1.8, alc: 40, arco: .8,  coste: 0, sfx: "hit_stab", golpe: "estocada" },
  alabarda:       { nom: "Alabarda",        tipo: "melee", icono: ["items", 3, 8],  dano: 42, cad: 1.05, alc: 38, arco: 2.4, coste: 2, sfx: "hit_crush", golpe: "aplasta" },
  guadana:        { nom: "Guadaña",         tipo: "melee", icono: ["items", 6, 8],  dano: 36, cad: 1.2, alc: 36, arco: 3.1, coste: 2, sfx: "reap", golpe: "tajo" },
  machete:        { nom: "Machete",         tipo: "melee", icono: ["swords", 4, 0], dano: 22, cad: 2.7, alc: 26, arco: 2,   coste: 0, sfx: "hit_slash", golpe: "tajo" },
  espada_dorada:  { nom: "Espada dorada",   tipo: "melee", icono: ["swords", 5, 0], dano: 31, cad: 2,   alc: 30, arco: 2.2, coste: 0, sfx: "hit_strong", golpe: "tajo" },
  espada_esmeralda:{ nom: "Hoja esmeralda", tipo: "melee", icono: ["swords", 3, 0], dano: 20, cad: 2.5, alc: 28, arco: 1.9, coste: 0, sfx: "hit_magic", golpe: "tajo", onda: { dano: .6, vel: 180, estilo: "veneno", color: "#60e890" } },
  // a distancia
  katana:         { nom: "Katana",          tipo: "melee", icono: ["swords", 7, 0], dano: 21, cad: 3.4, alc: 28, arco: 1.5, coste: 0, sfx: "hit_slash", golpe: "tajo", crit: .22 },
  cimitarra:      { nom: "Cimitarra",       tipo: "melee", icono: ["items", 2, 7],  dano: 18, cad: 3,   alc: 26, arco: 2,   coste: 0, sfx: "hit_slash", golpe: "tajo" },
  baston:         { nom: "Bastón largo",    tipo: "melee", icono: ["items", 5, 6],  dano: 14, cad: 3,   alc: 38, arco: 1.1, coste: 0, sfx: "hit_crush", golpe: "estocada" },
  guantelete:     { nom: "Guantelete",      tipo: "melee", icono: ["items", 2, 6],  dano: 11, cad: 5.2, alc: 15, arco: 1.6, coste: 0, sfx: "hit_crush", golpe: "aplasta" },
  honda:          { nom: "Honda",           tipo: "disp", icono: ["items", 8, 9],  dano: 11, cad: 3.2, vel: 220, alc: 170, desp: .06, coste: .5, estilo: "roca", color: "#a89880", sfx: "miss" },
  bumeran:        { nom: "Bumerán",         tipo: "disp", icono: ["items", 12, 9], dano: 16, cad: 2,   vel: 250, alc: 160, desp: .04, coste: 1, estilo: "shuriken", color: "#e8c060", perfora: 2, vuelve: 1, sfx: "miss", desc: "Vuelve a tu mano y pega otra vez" },
  arco_compuesto: { nom: "Arco compuesto",  tipo: "disp", icono: ["ranged", 2, 0], dano: 15, cad: 2.4, vel: 250, alc: 210, desp: .03, coste: 1, estilo: "flecha", color: "#e8d8a0", perfora: 1, sfx: "hit_arrow" },
  ballesta_pesada:{ nom: "Ballesta pesada", tipo: "disp", icono: ["ranged", 3, 0], dano: 52, cad: .75, vel: 330, alc: 290, desp: .01, coste: 4, estilo: "flecha", color: "#c8c8d8", perfora: 3, sfx: "atk_crossbow" },
  arco_veneno:    { nom: "Arco ponzoñoso",  tipo: "disp", icono: ["ranged", 6, 0], dano: 12, cad: 2.4, vel: 240, alc: 200, desp: .05, coste: 2, estilo: "flecha", color: "#88e848", efecto: "veneno", sfx: "hit_arrow" },
  arco_corto:     { nom: "Arco corto",      tipo: "disp", icono: ["ranged", 0, 0], dano: 12, cad: 2.6, vel: 230, alc: 190, desp: .05, coste: 1, estilo: "flecha", color: "#e8d8a0", sfx: "hit_arrow" },
  arco_largo:     { nom: "Arco largo",      tipo: "disp", icono: ["items", 0, 9],  dano: 26, cad: 1.4, vel: 290, alc: 260, desp: .02, coste: 2, estilo: "flecha", color: "#e8d8a0", perfora: 1, sfx: "hit_arrow" },
  ballesta:       { nom: "Ballesta",        tipo: "disp", icono: ["ranged", 1, 0], dano: 34, cad: 1,   vel: 320, alc: 280, desp: .01, coste: 3, estilo: "flecha", color: "#c8c8d8", perfora: 2, sfx: "atk_crossbow" },
  arco_fuego:     { nom: "Arco de brasas",  tipo: "disp", icono: ["ranged", 4, 0], dano: 14, cad: 2.4, vel: 240, alc: 190, desp: .05, coste: 2, estilo: "flecha", color: "#ff8030", efecto: "quemar", sfx: "hit_arrow" },
  arco_runico:    { nom: "Arco rúnico",     tipo: "disp", icono: ["ranged", 5, 0], dano: 11, cad: 1.7, vel: 250, alc: 190, desp: .22, bal: 3, coste: 3, estilo: "flecha", color: "#ff6050", sfx: "atk_spiritbow" },
  ballesta_rep:   { nom: "Ballesta repetidora", tipo: "disp", icono: ["ranged", 7, 0], dano: 8, cad: 6.5, vel: 270, alc: 200, desp: .14, coste: 1, estilo: "flecha", color: "#c8c8d8", sfx: "atk_crossbow" },
  varita_chispas: { nom: "Varita de chispas", tipo: "disp", icono: ["wands", 0, 0], dano: 10, cad: 4,  vel: 200, alc: 170, desp: .06, coste: 1, estilo: "orbe", color: "#6ad8ff", sfx: "zap" },
  varita_arcana:  { nom: "Varita arcana",   tipo: "disp", icono: ["wands", 9, 0],  dano: 9,  cad: 2.6, vel: 210, alc: 180, desp: .1,  bal: 2, coste: 2, estilo: "orbe", color: "#ffe070", sfx: "zap" },
  varita_fuego:   { nom: "Varita de fuego", tipo: "disp", icono: ["wands", 7, 0],  dano: 17, cad: 2.2, vel: 190, alc: 170, desp: .05, coste: 3, estilo: "fuego", color: "#ff7a28", efecto: "quemar", explota: 20, sfx: "burning" },
  varita_rayo:    { nom: "Varita de rayos", tipo: "disp", icono: ["wands", 3, 0],  dano: 14, cad: 3,   vel: 330, alc: 220, desp: .03, coste: 2, estilo: "rayo", color: "#fff070", perfora: 3, sfx: "snd_lightning" },
  varita_hielo:   { nom: "Varita glacial",  tipo: "disp", icono: ["wands", 12, 0], dano: 13, cad: 3,   vel: 200, alc: 170, desp: .05, coste: 2, estilo: "hielo", color: "#b0ecff", efecto: "congelar", sfx: "snd_crystal" },
  varita_veneno:  { nom: "Varita ponzoñosa", tipo: "disp", icono: ["wands", 8, 0], dano: 8,  cad: 3.4, vel: 190, alc: 170, desp: .08, coste: 2, estilo: "veneno", color: "#88e848", efecto: "veneno", sfx: "gas" },
  cetro_oscuro:   { nom: "Cetro oscuro",    tipo: "disp", icono: ["wands", 13, 0], dano: 9,  cad: 1.3, vel: 110, alc: 260, desp: .5,  bal: 3, coste: 3, estilo: "sombra", color: "#b060ff", teledirigida: 1, sfx: "ghost" },
  baston_metralla:{ nom: "Bastón de metralla", tipo: "disp", icono: ["wands", 10, 0], dano: 6, cad: 1.2, vel: 240, alc: 120, desp: .45, bal: 7, coste: 3, estilo: "orbe", color: "#ffb060", sfx: "blast" },
  cetro_llamas:   { nom: "Cetro de llamas", tipo: "disp", icono: ["wands", 1, 0],  dano: 4,  cad: 14,  vel: 150, alc: 80,  desp: .3,  coste: .5, estilo: "fuego", color: "#ff6a20", efecto: "quemar", perfora: 9, sfx: "puff" },
  shuriken:       { nom: "Shuriken",        tipo: "disp", icono: ["ammo", 0, 0],  dano: 7,  cad: 6,   vel: 260, alc: 150, desp: .12, coste: 1, estilo: "shuriken", color: "#e0e0f0", sfx: "miss" },
  dardos:         { nom: "Dardos",          tipo: "disp", icono: ["ammo", 1, 0],   dano: 9,  cad: 4.6, vel: 280, alc: 170, desp: .08, coste: 1, estilo: "dardo", color: "#c0c0c0", sfx: "miss" },
  jabalina:       { nom: "Jabalinas",       tipo: "disp", icono: ["ammo", 5, 0],  dano: 30, cad: 1.2, vel: 300, alc: 230, desp: .02, coste: 2, estilo: "flecha", color: "#c8b080", perfora: 3, sfx: "hit_arrow" },
  hachas_arroj:   { nom: "Hachas arrojadizas", tipo: "disp", icono: ["gnoll_tomahawks", 0, 0], dano: 22, cad: 1.7, vel: 210, alc: 170, desp: .06, coste: 2, estilo: "hacha", color: "#d0d0d0", perfora: 1, sfx: "chop" },
  // ---- armas nuevas (17-12-2026): cada una con su mecánica y su dibujo propio. desc = lo que se lee al mirarla
  rodela:         { nom: "Rodela",          tipo: "melee", icono: ["items", 3, 7],  dano: 16, cad: 2.3, alc: 21, arco: 2.2, coste: 0, sfx: "hit_crush", golpe: "aplasta", refleja: 1, desc: "Devuelve los proyectiles enemigos que alcanza" },
  espadas_gemelas:{ nom: "Espadas gemelas", tipo: "melee", icono: ["items", 4, 7],  dano: 11, cad: 2.5, alc: 24, arco: 1.9, coste: 0, sfx: "hit_slash", golpe: "tajo", doble: 1, desc: "Cada ataque da dos tajos seguidos" },
  latigo:         { nom: "Látigo de cadena", tipo: "melee", icono: ["items", 10, 7], dano: 13, cad: 2.8, alc: 56, arco: .5, coste: 0, sfx: "hit_slash", golpe: "estocada", jala: 1, desc: "Muy largo; acerca a los enemigos que golpea" },
  pico:           { nom: "Pico de minero",  tipo: "melee", icono: ["items", 13, 7], dano: 23, cad: 1.7, alc: 24, arco: 1.7, coste: 0, sfx: "chop", golpe: "aplasta", rompe: 2.4, desc: "Rompe escudos y corazas: daño x2,4 contra ellos" },
  kris:           { nom: "Daga ondulada",   tipo: "melee", icono: ["daggers", 3, 0], dano: 9, cad: 4.4, alc: 19, arco: 1.4, coste: 0, sfx: "hit_stab", golpe: "estocada", efecto: "sangrar", crit: .1, desc: "Las heridas sangran y siguen dañando" },
  daga_verdugo:   { nom: "Daga del verdugo", tipo: "melee", icono: ["items", 4, 6], dano: 13, cad: 3.2, alc: 20, arco: 1.3, coste: 0, sfx: "hit_stab", golpe: "estocada", ejecuta: .2, desc: "Remata a los enemigos con menos del 20% de vida" },
  espada_vampira: { nom: "Espada vampírica", tipo: "melee", icono: ["swords", 2, 0], dano: 19, cad: 2.4, alc: 27, arco: 1.9, coste: 0, sfx: "hit_magic", golpe: "tajo", robo: .07, desc: "Te cura el 7% del daño que hace" },
  pica:           { nom: "Pica de caballería", tipo: "melee", icono: ["items", 2, 8], dano: 18, cad: 1.7, alc: 58, arco: .45, coste: 0, sfx: "hit_stab", golpe: "estocada", punta: 1.9, desc: "Largo alcance: duele el doble con la punta" },
  bo:             { nom: "Bastón de monje", tipo: "melee", icono: ["items", 11, 6], dano: 12, cad: 3.6, alc: 33, arco: 1.7, coste: 0, sfx: "hit_crush", golpe: "tajo", combo: 3, desc: "Cada tercer golpe es más fuerte y aturde" },
  escudo_asalto:  { nom: "Escudo de asalto", tipo: "melee", icono: ["items", 4, 8], dano: 20, cad: 1.6, alc: 22, arco: 1.8, coste: 1, sfx: "hit_strong", golpe: "aplasta", embiste: 1, desc: "Embistes al atacar y aturdes a quien topas" },
  punos_hierro:   { nom: "Manoplas de hierro", tipo: "melee", icono: ["items", 5, 8], dano: 8, cad: 3.4, alc: 16, arco: 1.7, coste: 0, sfx: "hit_crush", golpe: "aplasta", acelera: 1, desc: "Cada golpe seguido te hace más veloz" },
  espada_plata:   { nom: "Espada de plata", tipo: "melee", icono: ["swords", 9, 0], dano: 20, cad: 2.5, alc: 28, arco: 1.9, coste: 0, sfx: "hit_slash", golpe: "tajo", bendito: 1.7, desc: "Daño x1,7 contra muertos vivientes y espectros" },
  // a distancia
  bomba:          { nom: "Bomba de mano",   tipo: "disp", icono: ["items", 0, 5],  dano: 12, cad: .85, vel: 125, alc: 125, desp: .03, coste: 3, estilo: "bomba", color: "#ff9a30", explota: 34, sfx: "miss", desc: "Estalla al caer: daño en área" },
  molotov:        { nom: "Cóctel molotov",  tipo: "disp", icono: ["items", 2, 5],  dano: 8,  cad: .9,  vel: 125, alc: 125, desp: .03, coste: 3, estilo: "molotov", color: "#ff6a20", charco: { r: 24, dur: 5, efecto: "fuego", dano: 14 }, sfx: "miss", desc: "Deja un charco de fuego que arde 5 s" },
  granada_cegadora:{ nom: "Granada cegadora", tipo: "disp", icono: ["items", 7, 5], dano: 6, cad: .9,  vel: 130, alc: 125, desp: .03, coste: 3, estilo: "granada", color: "#ffe070", aturde: { r: 36, t: 2 }, sfx: "miss", desc: "Estalla en luz: aturde a todos los cercanos" },
  cuchillos:      { nom: "Cuchillos de lanzar", tipo: "disp", icono: ["items", 12, 6], dano: 9, cad: 2.1, vel: 290, alc: 150, desp: .3, bal: 3, coste: 1.5, estilo: "cuchillo", color: "#d8d8e8", crit: .25, sfx: "miss", desc: "Tres cuchillos en abanico; pegan críticos" },
  arpon:          { nom: "Arpón",           tipo: "disp", icono: ["items", 10, 9], dano: 26, cad: 1,   vel: 320, alc: 210, desp: .015, coste: 2, estilo: "arpon", color: "#e8d070", arrastra: 1, sfx: "hit_arrow", desc: "Clava y arrastra al enemigo hasta ti" },
  varita_cadena:  { nom: "Varita de cadena", tipo: "disp", icono: ["wands", 4, 0], dano: 15, cad: 2.2, vel: 280, alc: 190, desp: .04, coste: 3, estilo: "rayo", color: "#9ad0ff", salta: 4, sfx: "snd_lightning", desc: "El rayo salta a 4 enemigos cercanos más" },
  varita_gravedad:{ nom: "Varita de gravedad", tipo: "disp", icono: ["wands", 11, 0], dano: 10, cad: .8, vel: 140, alc: 170, desp: .03, coste: 4, estilo: "gravedad", color: "#9060d0", pozo: { r: 52, dur: 2.4, dano: 60 }, sfx: "ghost", desc: "Crea un pozo que atrae a todos y estalla" },
  baston_tormenta:{ nom: "Báculo de tormenta", tipo: "disp", icono: ["wands", 5, 0], dano: 34, cad: .75, vel: 0, alc: 200, desp: 0, coste: 4, estilo: "rayo", color: "#fff070", tormenta: { n: 4, r: 15 }, sfx: "snd_lightning", desc: "Llama 4 rayos sobre los enemigos" },
  varita_rebote:  { nom: "Varita rebotante", tipo: "disp", icono: ["wands", 2, 0],  dano: 11, cad: 3.2, vel: 200, alc: 360, desp: .06, coste: 1.5, estilo: "orbe", color: "#a0ff90", rebota: 3, perfora: 1, sfx: "zap", desc: "El disparo rebota 3 veces en las paredes" },
  varita_laser:   { nom: "Varita láser",    tipo: "disp", icono: ["wands", 6, 0],  dano: 22, cad: 1.6, vel: 0, alc: 250, desp: 0, coste: 3, estilo: "rayo", color: "#ff5070", laser: 1, sfx: "snd_ray", desc: "Haz instantáneo que atraviesa a todos" },
  minas:          { nom: "Minas de pólvora", tipo: "disp", icono: ["items", 1, 5], dano: 60, cad: 1.1, vel: 0, alc: 0, desp: 0, coste: 3, estilo: "bomba", color: "#ff9a30", mina: { r: 26, dur: 14 }, sfx: "trap", desc: "Las dejas en el suelo: estallan al pisarlas" },
};
// cómo suena y se ve cada sufijo de las armas raras
const SUFIJOS = [
  { id: "rapida",  nom: "veloz",        cad: .22 },
  { id: "pesada",  nom: "demoledora",   dano: .3,  cad: -.1 },
  { id: "ahorra",  nom: "eficiente",    coste: -.5 },
  { id: "afilada", nom: "afilada",      crit: .2 },
  { id: "ardiente", nom: "ardiente",    efecto: "quemar" },
  { id: "gelida",  nom: "gélida",       efecto: "congelar" },
  { id: "toxica",  nom: "tóxica",       efecto: "veneno" },
  { id: "perfora", nom: "perforante",   perfora: 1 },
];

// ------------------------------------------------------------ reliquias del altar
const RELIQUIAS = [
  { id: "dano",    nom: "Furia",           desc: "+18% de daño",                 icono: 1, ico: 17,  col: "#e84030", aplica: m => m.dano += .18 },
  { id: "cad",     nom: "Frenesí",         desc: "+15% de velocidad de ataque",  icono: 8, ico: 23,  col: "#f08a28", aplica: m => m.cad += .15 },
  { id: "vel",     nom: "Pies ligeros",    desc: "+12% de velocidad al caminar", icono: 3, ico: 0,  col: "#38c070", aplica: m => m.vel += .12 },
  { id: "crit",    nom: "Ojo certero",     desc: "+15% de golpe crítico",        icono: 4, ico: 19,  col: "#e8d030", aplica: m => m.crit += .15 },
  { id: "perfora", nom: "Punta de acero",  desc: "Los disparos atraviesan 1 más", icono: 6, ico: 12, col: "#a8a8b8", aplica: m => m.perfora += 1 },
  { id: "hp",      nom: "Corazón de piedra", desc: "+35 de vida máxima",         icono: 1, ico: 9,  col: "#e84060", aplica: (m, p) => { p.hpMax += 35; p.hp += 35; } },
  { id: "arm",     nom: "Coraza rúnica",   desc: "+25 de armadura máxima",       icono: 6, ico: 16,  col: "#7090b8", aplica: (m, p) => { p.armMax += 25; p.arm += 25; } },
  { id: "en",      nom: "Pozo de maná",    desc: "+80 de energía máxima",        icono: 0, ico: 25,  col: "#3898f0", aplica: (m, p) => { p.enMax += 80; p.en += 80; } },
  { id: "coste",   nom: "Sabiduría",       desc: "Las armas gastan 25% menos de energía", icono: 2, ico: 2, col: "#5ad0e8", aplica: m => m.coste += .25 },
  { id: "vamp",    nom: "Sed de sangre",   desc: "Curas 1 de vida por cada 4 enemigos", icono: 9, ico: 14, col: "#b02030", aplica: m => m.vamp += .25 },
  { id: "iman",    nom: "Imán",            desc: "Atraes monedas y orbes desde lejos", icono: 10, ico: 8, col: "#c0c0d8", aplica: m => m.iman += 60 },
  { id: "botin",   nom: "Avaricia",        desc: "+50% de oro y más soltados",   icono: 4, ico: 6,  col: "#f0c020", aplica: m => m.botin += .5 },
  { id: "quema",   nom: "Chispa viva",     desc: "20% de prender fuego a lo que golpeas", icono: 8, ico: 3, col: "#ff6a20", aplica: m => m.quema += .2 },
  { id: "multi",   nom: "Eco",             desc: "25% de disparar dos veces",    icono: 11, ico: 1, col: "#a070f0", aplica: m => m.multi += .25 },
  { id: "estalla", nom: "Muerte explosiva", desc: "Los enemigos explotan al morir", icono: 8, ico: 18, col: "#ff9030", aplica: m => m.estalla += 1 },
  { id: "sala",    nom: "Descanso",        desc: "Recuperas 20 de vida al limpiar una sala", icono: 5, ico: 10, col: "#f06090", aplica: m => m.sanaSala += 20 },
  { id: "aura",    nom: "Aura de espinas", desc: "Dañas a los enemigos que te rodean", icono: 7, ico: 15, col: "#80e060", aplica: m => m.aura += 1 },
  { id: "regen",   nom: "Piel de escudo",  desc: "La armadura se recupera el doble de rápido", icono: 6, ico: 11, col: "#60a0e0", aplica: m => m.regen += 1 },
];

// ------------------------------------------------------------ enemigos
// ia: cuerpo | tirador | abanico | embestida | bomba | invoca | torreta | errante | anillo | teleport
// disp: [cantidad, abierto (rad), velocidad, estilo, color]
const ENEMIGOS = {
  rat:      { nom: "Rata",       spr: "rat",      hp: 16,  vel: 62, dano: 9,  r: 5, ia: "cuerpo", oro: 1 },
  snake:    { nom: "Serpiente",  spr: "snake",    hp: 12,  vel: 42, dano: 9,  r: 4, ia: "embestida", carga: 150, oro: 1 },
  gnoll:    { nom: "Gnoll",      spr: "gnoll",    hp: 22,  vel: 48, dano: 10, r: 5, ia: "tirador", dist: 80, cd: 2, disp: [1, 0, 125, "hacha", "#d0d0d0"], oro: 2 },
  crab:     { nom: "Cangrejo",   spr: "crab",     hp: 38,  vel: 44, dano: 12, r: 6, ia: "cuerpo", oro: 2 },
  slime:    { nom: "Limo",       spr: "slime",    hp: 30,  vel: 34, dano: 11, r: 6, ia: "cuerpo", oro: 2 },
  swarm:    { nom: "Enjambre",   spr: "swarm",    hp: 9,   vel: 72, dano: 6,  r: 4, ia: "errante", vuela: 1, oro: 1, grupo: 3 },
  skeleton: { nom: "Esqueleto",  spr: "skeleton", hp: 30,  vel: 54, dano: 12, r: 5, ia: "cuerpo", oro: 2 },
  thief:    { nom: "Ladrón",     spr: "thief",    hp: 22,  vel: 70, dano: 11, r: 5, ia: "embestida", carga: 190, oro: 4 },
  guard:    { nom: "Guardia",    spr: "guard",    hp: 62,  vel: 42, dano: 16, r: 6, ia: "cuerpo", oro: 3 },
  shaman:   { nom: "Chamán",     spr: "shaman",   hp: 28,  vel: 46, dano: 9,  r: 5, ia: "abanico", dist: 95, cd: 2.2, disp: [3, .5, 105, "rayo", "#d070ff"], oro: 3 },
  bat:      { nom: "Murciélago", spr: "bat",      hp: 16,  vel: 88, dano: 8,  r: 5, ia: "errante", vuela: 1, oro: 1 },
  brute:    { nom: "Bruto",      spr: "brute",    hp: 78,  vel: 46, dano: 18, r: 6, ia: "embestida", carga: 170, oro: 4 },
  spinner:  { nom: "Araña",      spr: "spinner",  hp: 36,  vel: 50, dano: 8,  r: 5, ia: "tirador", dist: 90, cd: 1.8, disp: [1, 0, 100, "telarana", "#e8f0e8"], efecto: "lento", oro: 3 },
  gnoll_guard: { nom: "Guardia gnoll", spr: "gnoll_guard", hp: 84, vel: 46, dano: 15, r: 6, ia: "cuerpo", oro: 4 },
  geomante: { nom: "Geomante",   spr: "gnoll_geomancer", hp: 42, vel: 40, dano: 10, r: 5, ia: "anillo", dist: 100, cd: 2.8, disp: [10, 0, 80, "roca", "#a09080"], oro: 4 },
  dm200:    { nom: "Mecha DM-200", spr: "dm200",  hp: 110, vel: 34, dano: 14, r: 8, ia: "tirador", dist: 100, cd: 1.4, disp: [2, .22, 110, "gas", "#9ad060"], oro: 6 },
  ghoul:    { nom: "Necrófago",  spr: "ghoul",    hp: 54,  vel: 58, dano: 15, r: 5, ia: "cuerpo", oro: 3 },
  warlock:  { nom: "Brujo",      spr: "warlock",  hp: 38,  vel: 44, dano: 12, r: 5, ia: "tirador", dist: 105, cd: 1.6, disp: [1, 0, 95, "sombra", "#8a50d0"], teledirigida: 1, oro: 5 },
  monk:     { nom: "Monje",      spr: "monk",     hp: 52,  vel: 82, dano: 15, r: 5, ia: "embestida", carga: 210, oro: 4 },
  golem:    { nom: "Gólem",      spr: "golem",    hp: 150, vel: 30, dano: 24, r: 8, ia: "cuerpo", oro: 8 },
  elemental:{ nom: "Elemental",  spr: "elemental",hp: 46,  vel: 52, dano: 11, r: 5, ia: "abanico", dist: 85, cd: 1.9, disp: [3, .45, 110, "fuego", "#ff8030"], efecto: "quemar", oro: 4, vuela: 1 },
  necromancer: { nom: "Nigromante", spr: "necromancer", hp: 56, vel: 38, dano: 10, r: 5, ia: "invoca", dist: 110, cd: 5, invoca: "skeleton", n: 2, oro: 6 },
  succubus: { nom: "Súcubo",     spr: "succubus", hp: 60,  vel: 56, dano: 12, r: 5, ia: "abanico", dist: 90, cd: 1.7, disp: [5, .9, 100, "corazon", "#e03060"], oro: 6 },
  eye:      { nom: "Ojo maldito", spr: "eye",     hp: 72,  vel: 34, dano: 13, r: 7, ia: "anillo", dist: 110, cd: 2.4, disp: [14, 0, 95, "rayo", "#ff4060"], vuela: 1, oro: 7 },
  scorpio:  { nom: "Escorpión",  spr: "scorpio",  hp: 80,  vel: 62, dano: 14, r: 7, ia: "tirador", dist: 80, cd: 1.2, disp: [1, 0, 150, "dardo", "#ffc030"], oro: 6 },
  ripper:   { nom: "Destripador", spr: "ripper",  hp: 66,  vel: 98, dano: 18, r: 5, ia: "embestida", carga: 260, oro: 6 },
  wraith:   { nom: "Espectro",   spr: "wraith",   hp: 44,  vel: 60, dano: 13, r: 5, ia: "teleport", dist: 90, cd: 2.6, disp: [3, .3, 115, "sombra", "#9090c0"], vuela: 1, oro: 6 },
  fire_elemental: { nom: "Llama viva", spr: "fire_elemental", hp: 60, vel: 60, dano: 13, r: 5, ia: "abanico", dist: 80, cd: 1.6, disp: [4, .6, 115, "fuego", "#ff6a20"], efecto: "quemar", vuela: 1, oro: 6 },
  statue:   { nom: "Estatua animada", spr: "statue", hp: 110, vel: 36, dano: 20, r: 6, ia: "cuerpo", oro: 5 },
  crystal:  { nom: "Guardián de cristal", spr: "crystal_guardian", hp: 90, vel: 0, dano: 13, r: 6, ia: "torreta", cd: 1.2, disp: [3, .3, 125, "cristal", "#60c8ff"], oro: 6 },
  bee:      { nom: "Abeja",      spr: "bee",      hp: 10,  vel: 90, dano: 7,  r: 4, ia: "errante", vuela: 1, oro: 1, grupo: 3 },
  goblin:   { nom: "Goblin",     spr: "goblin",   hp: 34,  vel: 88, dano: 10, r: 5, ia: "zigzag", oro: 2 },
  kobold:   { nom: "Kobold saltarín", spr: "kobold", hp: 42, vel: 62, dano: 13, r: 5, ia: "salto", oro: 3 },
  gnoll_sapper: { nom: "Zapador gnoll", spr: "gnoll_sapper", hp: 26, vel: 105, dano: 34, r: 5, ia: "explota", oro: 3 },
  brigand:  { nom: "Bandido",    spr: "brigand",  hp: 46,  vel: 58, dano: 9,  r: 5, ia: "rafaga", dist: 85, cd: 1.7, disp: [1, 0, 150, "dardo", "#e8c060"], oro: 4 },
  skullshaman: { nom: "Chamán calavera", spr: "skullshaman", hp: 52, vel: 40, dano: 10, r: 5, ia: "cura", dist: 115, cd: 3.6, disp: [3, .35, 100, "hueso", "#d8d0b0"], oro: 6 },
  mummy:    { nom: "Momia",      spr: "mummy",    hp: 135, vel: 24, dano: 20, r: 7, ia: "cuerpo", oro: 6 },
  bloodbat: { nom: "Murciélago de sangre", spr: "bloodbat", hp: 22, vel: 108, dano: 9, r: 4, ia: "zigzag", vuela: 1, oro: 2, grupo: 3 },
  slugger:  { nom: "Babosa venenosa", spr: "slugger", hp: 62, vel: 36, dano: 11, r: 5, ia: "rafaga", dist: 95, cd: 2.1, disp: [1, 0, 105, "veneno", "#80e040"], efecto: "lento", oro: 5 },
  fungal_spinner: { nom: "Hongo de esporas", spr: "fungal_spinner", hp: 66, vel: 0, dano: 11, r: 6, ia: "torreta", cd: 2.2, disp: [8, 0, 70, "veneno", "#90d040"], oro: 6 },
  spiderbot: { nom: "Araña mecánica", spr: "spiderbot", hp: 72, vel: 70, dano: 15, r: 6, ia: "salto", oro: 6 },
  minotaur: { nom: "Minotauro",  spr: "minotaur", hp: 150, vel: 40, dano: 26, r: 8, ia: "embestida", carga: 290, oro: 8 },
  goblinfat: { nom: "Goblin matón", spr: "goblinfat", hp: 95, vel: 40, dano: 18, r: 7, ia: "cuerpo", oro: 5 },
  goblinsand: { nom: "Goblin de arena", spr: "goblinsand", hp: 40, vel: 84, dano: 9, r: 5, ia: "zigzag", oro: 3 },
  guard_captain: { nom: "Capitán de la guardia", spr: "guard_captain", hp: 120, vel: 52, dano: 18, r: 7, ia: "salto", oro: 7 },
  deathknight: { nom: "Caballero de la muerte", spr: "deathknight", hp: 130, vel: 46, dano: 22, r: 6, ia: "embestida", carga: 250, oro: 8 },
  dreadknight: { nom: "Caballero del terror", spr: "dreadknight", hp: 118, vel: 56, dano: 24, r: 6, ia: "salto", oro: 8 },
  demon_fodder: { nom: "Demonio menor", spr: "demon_fodder", hp: 18, vel: 98, dano: 8, r: 4, ia: "zigzag", oro: 1, grupo: 4 },
  undead:   { nom: "No muerto",  spr: "undead",   hp: 36,  vel: 50, dano: 13, r: 5, ia: "cuerpo", oro: 3 },
};

// ------------------------------------------------------------ biomas y jefes
// ataques de jefe: t = tipo (lo ejecuta sim.js), p = peso, el resto son parámetros
const BIOMAS = [
  { id: "alcantarillas", nom: "Alcantarillas", tiles: "tiles_sewers", alt: "tiles_sewers_oozy", musica: ["sewers_1", "sewers_2", "sewers_3", "sewers_1_pt", "sewers_2_pt"], mcombate: ["sewers_tense", "prison_tense", "boss_trial"], mjefe: "sewers_boss", mjefes: ["sewers_boss", "ost_boss_fight"], hierba: 1, fondo: "#000000", luz: "#aac8a0",
    enem: ["rat", "goblin", "snake", "gnoll", "kobold", "crab", "slime", "swarm", "gnoll_sapper"], elite: ["crab", "gnoll"], jefes: ["goo", "ratking", "crabking", "slimeking", "giantcrab", "gnoll_sapper", "bee", "seagirl"] },
  { id: "prision", nom: "Prisión", tiles: "tiles_prison", musica: ["prison_1", "prison_2", "prison_3", "prison_1_pt", "prison_2_pt"], mcombate: ["prison_tense", "caves_tense", "boss_trial"], mjefe: "prison_boss", mjefes: ["prison_boss", "ost_boss_fight"], fondo: "#000000", luz: "#e0c8a0",
    enem: ["skeleton", "thief", "brigand", "guard", "shaman", "bat", "skullshaman", "brute", "mummy", "bloodbat"], elite: ["guard", "brute"], jefes: ["tengu", "thiefking", "huntsman", "skeletonking", "guard_captain", "statue", "skullshaman", "minotaur", "mimic"] },
  { id: "cuevas", nom: "Cuevas", tiles: "tiles_caves", alt: "tiles_caves_crystal", musica: ["caves_1", "caves_2", "caves_3", "caves_1_pt", "caves_2_pt"], mcombate: ["caves_tense", "city_tense", "boss_trial"], mjefe: "caves_boss", mjefes: ["caves_boss", "ost_boss_fight", "caves_boss_finale"], hierba: 1, fondo: "#000000", luz: "#c0b8d8",
    enem: ["spinner", "gnoll_guard", "slugger", "geomante", "dm200", "fungal_spinner", "bat", "brute", "spiderbot", "minotaur"], elite: ["dm200", "gnoll_guard"], jefes: ["dm300", "firedragon", "shadowyog", "qliphoth", "crystal_guardian", "fungal_spinner", "spiderbot", "dmspider"] },
  { id: "ciudad", nom: "Ciudad enana", tiles: "tiles_city", alt: "tiles_gold", musica: ["city_1", "city_2", "city_3", "city_1_pt", "city_2_pt", "level_ancity"], mcombate: ["city_tense", "halls_tense", "boss_trial"], mjefe: "city_boss", mjefes: ["city_boss", "ost_boss_fight", "city_boss_finale"], fondo: "#000000", luz: "#d8b8c8",
    enem: ["ghoul", "warlock", "goblinsand", "monk", "golem", "elemental", "necromancer", "goblinfat", "guard_captain", "minotaur"], elite: ["golem", "monk"], jefes: ["king", "bossnecro", "diamondking", "coldguard", "dwarfgeneral", "golem", "goblinfat", "dm640", "mummy"] },
  { id: "salones", nom: "Salones demoníacos", tiles: "tiles_halls", alt: "tiles_fire", musica: ["halls_1", "halls_2", "halls_3", "halls_1_pt", "halls_2_pt"], mcombate: ["halls_tense", "city_tense", "boss_trial"], mjefe: "halls_boss", mjefes: ["halls_boss", "ost_boss_fight", "halls_boss_finale"], fondo: "#000000", luz: "#ffb090",
    enem: ["succubus", "eye", "demon_fodder", "scorpio", "ripper", "wraith", "fire_elemental", "deathknight", "dreadknight", "bloodbat"], elite: ["ripper", "scorpio"], jefes: ["icegirl", "firewitch", "swordling", "slimeprincess", "deathknight", "dreadknight", "yogs_eye", "yogs_brain", "yogs_heart", "yogs_teeth", "yogfist_fire", "yogfist_rock", "yogfist_rot"] },
];
BIOMAS.forEach((b, i) => { b.idx = i; });

// Cada jefe tiene SUS ataques (17-12-2026): lo que hace encaja con lo que es. fam = familia de sonido (audio.js, jv_*).
// Ataques ya existentes: salto, lluvia, anillo, invoca, embestida, rafaga, muro, espiral, salva, persigue, teleport, barrido, cruz, terremoto, rabia, dispersion.
// Ataques nuevos (js/jefes2.js): meteoros, grieta, charcos, minas, laser, ondas, atrae, gancho, escudo, canaliza, torbellino, rayos. x = texto que aparece al prepararlo.
const JEFES = {
  // ---------------------------------------------------------------- ALCANTARILLAS
  goo: { nom: "Goo, el Pantano Vivo", fam: "slime", spr: "goo", esc: 2.4, hp: 900, vel: 34, r: 14, dano: 14, color: "#58c050", ataques: [
    { t: "salto", p: 3, dano: 1.3, x: "¡Chapoteo!" }, { t: "charcos", p: 3, n: 5, rad: 20, dur: 7, efecto: "veneno", color: "#70e040", x: "¡Moco ácido!" }, { t: "anillo", p: 2, n: 14, v: 85, estilo: "veneno", color: "#70e040" },
    { t: "invoca", p: 1, tipo: "slime", n: 2 }, { t: "canaliza", p: 2, pct: .06, dur: 2.6, color: "#70e040", x: "Absorbe el pantano" }, { t: "lluvia", p: 2, n: 9, rad: 22, color: "#70e040", x: "¡Gotas de ácido!" }] },
  ratking: { nom: "Rey Rata", fam: "bestia", spr: "ratking", esc: 2.2, hp: 800, vel: 58, r: 11, dano: 14, color: "#c8a060", ataques: [
    { t: "embestida", p: 3, v: 220 }, { t: "invoca", p: 3, tipo: "rat", n: 5, x: "¡A mí, mi corte!" }, { t: "rafaga", p: 2, n: 5, abre: .7, v: 120, estilo: "hueso", color: "#d8c8a0" },
    { t: "minas", p: 2, n: 5, rad: 13, dur: 7, color: "#c8a060", x: "¡Ratoneras!" }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 85, estilo: "hueso", color: "#d8c8a0", x: "¡Chillido!" }] },
  crabking: { nom: "Rey Cangrejo", fam: "bicho", spr: "crabking", esc: 2.4, hp: 1000, vel: 40, r: 12, dano: 15, color: "#f06048", ataques: [
    { t: "rafaga", p: 3, n: 3, abre: .35, v: 150, estilo: "orbe", color: "#ff7a5a", x: "¡Burbujas!" }, { t: "salto", p: 2, dano: 1.2, x: "¡Aplastar!" }, { t: "muro", p: 2, hueco: 3, v: 70, estilo: "orbe", color: "#ff7a5a", x: "¡Marea!" },
    { t: "gancho", p: 3, color: "#f06048", x: "¡Pinza!" }, { t: "escudo", p: 2, pct: .1, dur: 6, color: "#f06048", x: "Se encierra en el caparazón" }, { t: "grieta", p: 2, n: 9, rad: 13, color: "#f06048", x: "¡Pinzazo al suelo!" }] },
  slimeking: { nom: "Rey Limo", fam: "slime", spr: "slimeking", esc: 2.4, hp: 950, vel: 36, r: 12, dano: 14, color: "#4a90e0", ataques: [
    { t: "invoca", p: 3, tipo: "slime", n: 3, x: "¡Se divide!" }, { t: "espiral", p: 2, brazos: 3, dur: 2.6, v: 80, estilo: "veneno", color: "#60b0ff" }, { t: "charcos", p: 3, n: 5, rad: 20, dur: 7, efecto: "veneno", color: "#60b0ff", x: "¡Baba!" },
    { t: "salto", p: 2, dano: 1.2 }, { t: "atrae", p: 2, rad: 90, dur: 1.8, color: "#60b0ff", x: "¡Te traga!" }, { t: "escudo", p: 1, pct: .08, dur: 6, color: "#60b0ff", x: "Se endurece" }] },
  giantcrab: { nom: "Cangrejo Colosal", fam: "bicho", spr: "giantcrab", esc: 2.4, hp: 1100, vel: 44, r: 14, dano: 16, color: "#e04030", ataques: [
    { t: "salto", p: 3, dano: 1.4, x: "¡Pisotón!" }, { t: "torbellino", p: 2, dur: 2.4, v: 70, brazos: 4, estilo: "orbe", color: "#ff6a50", x: "¡Giro de pinzas!" }, { t: "gancho", p: 2, color: "#e04030", x: "¡Atrapa!" },
    { t: "grieta", p: 2, n: 10, rad: 14, color: "#e04030", x: "¡Golpe de pinza!" }, { t: "escudo", p: 2, pct: .12, dur: 6, color: "#e04030", x: "Caparazón de acero" }, { t: "muro", p: 2, hueco: 3, v: 75, estilo: "orbe", color: "#ff6a50" }] },
  gnoll_sapper: { nom: "Zapador Gnoll", fam: "bestia", spr: "gnoll_sapper", esc: 3, hp: 850, vel: 52, r: 9, dano: 14, color: "#d0a050", ataques: [
    { t: "minas", p: 3, n: 6, rad: 15, dur: 8, color: "#ffb030", x: "¡Minas!" }, { t: "meteoros", p: 3, n: 7, rad: 18, color: "#ffb030", fuego: 0, x: "¡Dinamita!" }, { t: "invoca", p: 2, tipo: "gnoll", n: 3, x: "¡Cuadrilla!" },
    { t: "rafaga", p: 2, n: 4, abre: .5, v: 130, estilo: "hacha", color: "#d0d0d0" }, { t: "terremoto", p: 2, rad: 18, color: "#d0a050", x: "¡Derrumbe!" }] },
  bee: { nom: "Abeja Reina", fam: "bicho", spr: "bee", esc: 3.2, hp: 800, vel: 70, r: 10, dano: 13, color: "#f0c030", vuela: 1, ataques: [
    { t: "persigue", p: 3, n: 5, v: 80, estilo: "dardo", color: "#f0c030", x: "¡Aguijones!" }, { t: "torbellino", p: 2, dur: 2.6, v: 90, brazos: 3, estilo: "dardo", color: "#f0c030", x: "¡Enjambre!" },
    { t: "charcos", p: 2, n: 4, rad: 18, dur: 7, efecto: "veneno", color: "#f0c030", x: "¡Miel pegajosa!" }, { t: "invoca", p: 2, tipo: "bee", n: 4 }, { t: "salva", p: 2, n: 8, v: 170, estilo: "dardo", color: "#f0c030" }] },
  seagirl: { nom: "Hechicera de las Mareas", fam: "agua", spr: "seagirl", esc: 2.6, hp: 950, vel: 46, r: 11, dano: 14, color: "#58a8ff", ataques: [
    { t: "ondas", p: 3, n: 3, huecos: 2, v: 80, estilo: "hielo", color: "#58a8ff", x: "¡Marejada!" }, { t: "lluvia", p: 2, n: 10, rad: 20, color: "#58a8ff", x: "¡Aguacero!" }, { t: "atrae", p: 3, rad: 95, dur: 1.9, color: "#58a8ff", x: "¡Remolino!" },
    { t: "charcos", p: 2, n: 5, rad: 20, dur: 7, efecto: "hielo", color: "#58a8ff", x: "¡Inundación!" }, { t: "rafaga", p: 2, n: 5, abre: .8, v: 130, estilo: "hielo", color: "#9fd0ff" }, { t: "muro", p: 1, hueco: 3, v: 80, estilo: "hielo", color: "#58a8ff", x: "¡Ola gigante!" }] },

  // ---------------------------------------------------------------- PRISIÓN
  tengu: { nom: "Tengu, el Asesino", fam: "metal", spr: "tengu", esc: 2.4, hp: 1100, vel: 52, r: 10, dano: 15, color: "#d0d0d8", ataques: [
    { t: "teleport", p: 3, n: 5, abre: .8, v: 125, estilo: "orbe", color: "#f0f0ff", x: "¡Desaparece!" }, { t: "rafaga", p: 2, n: 7, abre: 1.1, v: 135, estilo: "shuriken", color: "#f0f0ff", x: "¡Shuriken!" }, { t: "anillo", p: 2, n: 18, v: 90, estilo: "shuriken", color: "#e0e0ff" },
    { t: "minas", p: 3, n: 5, rad: 15, dur: 7, color: "#ffc060", x: "¡Bombas de humo!" }, { t: "meteoros", p: 2, n: 6, rad: 15, color: "#ffc060", fuego: 0, x: "¡Lluvia de bombas!" }] },
  thiefking: { nom: "Rey de los Ladrones", fam: "metal", spr: "thiefking", esc: 2.4, hp: 1000, vel: 62, r: 10, dano: 16, color: "#e04050", ataques: [
    { t: "embestida", p: 3, v: 240 }, { t: "invoca", p: 2, tipo: "thief", n: 3, x: "¡Mi banda!" }, { t: "salva", p: 2, n: 8, v: 150, estilo: "dardo", color: "#d0d0d0", x: "¡Cuchillos!" },
    { t: "minas", p: 2, n: 5, rad: 13, dur: 8, color: "#e04050", x: "¡Cepos!" }, { t: "gancho", p: 2, color: "#e04050", x: "¡Lazo!" }, { t: "lluvia", p: 2, n: 9, rad: 16, color: "#ffd050", x: "¡Monedas explosivas!" }] },
  huntsman: { nom: "El Gran Cazador", fam: "bestia", spr: "huntsman", esc: 2.4, hp: 1050, vel: 56, r: 10, dano: 15, color: "#c05030", ataques: [
    { t: "salva", p: 3, n: 10, v: 190, estilo: "flecha", color: "#e8d8a0", x: "¡Fuego a discreción!" }, { t: "rafaga", p: 2, n: 9, abre: 1.6, v: 140, estilo: "flecha", color: "#e8d8a0" }, { t: "muro", p: 2, hueco: 3, v: 100, estilo: "flecha", color: "#e8d8a0", x: "¡Red de flechas!" },
    { t: "minas", p: 3, n: 6, rad: 13, dur: 8, color: "#c05030", x: "¡Trampas de caza!" }, { t: "lluvia", p: 2, n: 10, rad: 14, color: "#e8d8a0", x: "¡Flechas del cielo!" }, { t: "embestida", p: 1, v: 230 }] },
  skeletonking: { nom: "Rey Esqueleto", fam: "hueso", spr: "skeletonking", esc: 2.6, hp: 1200, vel: 34, r: 12, dano: 17, color: "#e8e0d0", ataques: [
    { t: "invoca", p: 3, tipo: "skeleton", n: 4, x: "¡Levantaos!" }, { t: "anillo", p: 2, n: 20, v: 85, estilo: "hueso", color: "#e8e0d0" }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 85, estilo: "hueso", color: "#e8e0d0" },
    { t: "grieta", p: 3, n: 10, rad: 13, color: "#e8e0d0", x: "¡Huesos del suelo!" }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 80, estilo: "hueso", color: "#e8e0d0", x: "¡Ola de huesos!" }, { t: "canaliza", p: 2, pct: .05, dur: 2.6, color: "#e8e0d0", x: "Se reensambla" }] },
  guard_captain: { nom: "Capitana de la Guardia", fam: "metal", spr: "guard_captain", esc: 2.9, hp: 1150, vel: 56, r: 10, dano: 16, color: "#8aa0c8", ataques: [
    { t: "invoca", p: 3, tipo: "guard", n: 2, x: "¡Guardias, a mí!" }, { t: "salva", p: 2, n: 8, v: 170, estilo: "flecha", color: "#c8c8d8", x: "¡Ballestas!" }, { t: "gancho", p: 2, color: "#8aa0c8", x: "¡Cadena!" },
    { t: "muro", p: 2, hueco: 3, v: 85, estilo: "flecha", color: "#c8c8d8", x: "¡Formación!" }, { t: "escudo", p: 2, pct: .1, dur: 6, color: "#8aa0c8", x: "¡Escudos en alto!" }, { t: "minas", p: 2, n: 5, rad: 13, dur: 8, color: "#8aa0c8", x: "¡Cepos!" }, { t: "embestida", p: 2, v: 230 }] },
  statue: { nom: "Estatua Viviente", fam: "piedra", spr: "statue", esc: 3, hp: 1250, vel: 30, r: 10, dano: 17, color: "#a8a8b8", ataques: [
    { t: "grieta", p: 3, n: 11, rad: 14, color: "#a8a8b8", x: "¡Puñetazo de piedra!" }, { t: "muro", p: 2, hueco: 3, v: 70, estilo: "roca", color: "#a8a8b8" }, { t: "escudo", p: 2, pct: .12, dur: 6, color: "#a8a8b8", x: "Piel de granito" },
    { t: "salto", p: 2, dano: 1.5, x: "¡Se desploma!" }, { t: "terremoto", p: 2, rad: 18, color: "#a8a8b8" }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 75, estilo: "roca", color: "#a8a8b8", x: "¡Onda de piedra!" }] },
  skullshaman: { nom: "Chamán Calavera", fam: "hueso", spr: "skullshaman", esc: 3, hp: 1100, vel: 44, r: 9, dano: 15, color: "#b8e0a0", ataques: [
    { t: "invoca", p: 3, tipo: "skeleton", n: 4, x: "¡Alzad las calaveras!" }, { t: "persigue", p: 3, n: 5, v: 75, estilo: "hueso", color: "#b8e0a0", x: "¡Calaveras voladoras!" }, { t: "lluvia", p: 2, n: 10, rad: 16, color: "#b8e0a0" },
    { t: "ondas", p: 2, n: 3, huecos: 2, v: 80, estilo: "hueso", color: "#b8e0a0" }, { t: "charcos", p: 2, n: 4, rad: 20, dur: 7, efecto: "sombra", color: "#7aa060", x: "¡Tierra maldita!" }, { t: "canaliza", p: 1, pct: .05, dur: 2.6, color: "#b8e0a0", x: "Roba almas" }] },
  minotaur: { nom: "Minotauro del Laberinto", fam: "bestia", spr: "minotaur", esc: 3.1, hp: 1250, vel: 50, r: 11, dano: 19, color: "#c07040", ataques: [
    { t: "embestida", p: 4, v: 290, veces: 2, x: "¡Cornada!" }, { t: "salto", p: 2, dano: 1.4, x: "¡Pisotón!" }, { t: "grieta", p: 2, n: 9, rad: 14, color: "#c07040", x: "¡Hachazo!" },
    { t: "torbellino", p: 2, dur: 2.4, v: 80, brazos: 3, estilo: "roca", color: "#c07040", x: "¡Hacha giratoria!" }, { t: "rabia", p: 2, x: "¡Se enfurece!" }, { t: "terremoto", p: 1, rad: 16, color: "#c07040" }] },
  mimic: { nom: "Rey Mímico", fam: "carne", spr: "mimic", esc: 3.2, hp: 1150, vel: 46, r: 11, dano: 16, color: "#e8b830", ataques: [
    { t: "lluvia", p: 3, n: 10, rad: 16, color: "#ffd050", x: "¡Lluvia de monedas!" }, { t: "gancho", p: 2, color: "#e8b830", x: "¡Lengua!" }, { t: "embestida", p: 2, v: 230 },
    { t: "minas", p: 2, n: 5, rad: 13, dur: 8, color: "#e8b830", x: "¡Cofres trampa!" }, { t: "canaliza", p: 2, pct: .06, dur: 2.6, color: "#e8b830", x: "Se traga el oro" }, { t: "invoca", p: 1, tipo: "thief", n: 3 }] },

  // ---------------------------------------------------------------- CUEVAS
  dm300: { nom: "DM-300", fam: "maquina", spr: "dm300", esc: 2.4, hp: 1500, vel: 28, r: 15, dano: 18, color: "#e8d040", ataques: [
    { t: "meteoros", p: 3, n: 9, rad: 20, color: "#a09080", fuego: 0, x: "¡Se derrumba el techo!" }, { t: "terremoto", p: 2, rad: 19, color: "#e8d040", x: "¡Terremoto!" }, { t: "laser", p: 3, n: 2, dur: 3.2, spin: .9, warn: 1, color: "#ff5030", x: "¡Láser del taladro!" },
    { t: "minas", p: 3, n: 6, rad: 17, dur: 8, color: "#e8d040", x: "¡Cargas de minero!" }, { t: "espiral", p: 2, brazos: 2, dur: 3, v: 95, estilo: "rayo", color: "#ffe040" }, { t: "rafaga", p: 2, n: 4, abre: .3, v: 160, estilo: "rayo", color: "#ffe040" },
    { t: "invoca", p: 1, tipo: "dm200", n: 1 }, { t: "escudo", p: 2, pct: .1, dur: 6, color: "#e8d040", x: "Blindaje reforzado" }, { t: "grieta", p: 2, n: 11, rad: 15, color: "#a09080", x: "¡Taladro!" }] },
  firedragon: { nom: "Dragón Ígneo", fam: "fuego", spr: "firedragon", esc: 2.5, hp: 1500, vel: 44, r: 16, dano: 18, color: "#ff5020", ataques: [
    { t: "rafaga", p: 3, n: 11, abre: 1.4, v: 130, estilo: "fuego", color: "#ff7a28", efecto: "quemar", x: "¡Aliento de fuego!" }, { t: "meteoros", p: 3, n: 8, rad: 20, color: "#ff5020", fuego: 1, x: "¡Lluvia de meteoros!" }, { t: "embestida", p: 2, v: 240 },
    { t: "barrido", p: 2, v: 120, estilo: "fuego", color: "#ff7a28", x: "¡Barrido de llamas!" }, { t: "charcos", p: 2, n: 5, rad: 22, dur: 7, efecto: "fuego", color: "#ff5020", x: "¡Tierra ardiente!" }, { t: "salto", p: 2, dano: 1.4, x: "¡Cae en picada!" }, { t: "anillo", p: 1, n: 20, v: 95, estilo: "fuego", color: "#ff7a28" }] },
  shadowyog: { nom: "Sombra de Yog", fam: "sombra", spr: "shadowyog", esc: 2.2, hp: 1400, vel: 30, r: 14, dano: 17, color: "#9070c0", ataques: [
    { t: "persigue", p: 3, n: 4, v: 70, estilo: "sombra", color: "#a070e0", x: "¡Sombras hambrientas!" }, { t: "espiral", p: 2, brazos: 3, dur: 3, v: 80, estilo: "sombra", color: "#a070e0" }, { t: "atrae", p: 3, rad: 100, dur: 2, color: "#a070e0", x: "¡El vacío te llama!" },
    { t: "ondas", p: 2, n: 4, huecos: 2, v: 80, estilo: "sombra", color: "#a070e0", x: "¡Ecos oscuros!" }, { t: "charcos", p: 2, n: 5, rad: 20, dur: 7, efecto: "sombra", color: "#7050b0", x: "¡Sombra reptante!" }, { t: "invoca", p: 1, tipo: "eye", n: 1 }] },
  qliphoth: { nom: "Corazón Qliphoth", fam: "carne", spr: "qliphoth", esc: 1.7, hp: 1600, vel: 0, r: 16, dano: 18, color: "#d02040", ataques: [
    { t: "ondas", p: 4, n: 4, huecos: 2, v: 75, estilo: "sangre", color: "#ff3050", x: "¡Latido!" }, { t: "espiral", p: 2, brazos: 5, dur: 3.2, v: 80, estilo: "sangre", color: "#ff3050" }, { t: "charcos", p: 3, n: 6, rad: 22, dur: 8, efecto: "sangre", color: "#d02040", x: "¡Sangre ardiente!" },
    { t: "invoca", p: 2, tipo: "bat", n: 5 }, { t: "canaliza", p: 2, pct: .06, dur: 2.6, color: "#ff3050", x: "El corazón late más fuerte" }, { t: "atrae", p: 2, rad: 100, dur: 1.8, color: "#ff3050", x: "¡Succión!" }, { t: "muro", p: 1, hueco: 3, v: 75, estilo: "sangre", color: "#ff3050" }] },
  crystal_guardian: { nom: "Guardián de Cristal", fam: "cristal", spr: "crystal_guardian", esc: 3.1, hp: 1450, vel: 36, r: 11, dano: 18, color: "#70e0ff", ataques: [
    { t: "laser", p: 3, n: 3, dur: 3, spin: -.7, warn: 1, color: "#70e0ff", x: "¡Refracción!" }, { t: "meteoros", p: 3, n: 8, rad: 15, color: "#70e0ff", fuego: 0, x: "¡Cristales del techo!" }, { t: "muro", p: 2, hueco: 3, v: 85, estilo: "rayo", color: "#70e0ff" },
    { t: "escudo", p: 2, pct: .12, dur: 6, color: "#70e0ff", x: "Facetas de diamante" }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 90, estilo: "rayo", color: "#70e0ff" }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 85, estilo: "rayo", color: "#70e0ff", x: "¡Resonancia!" }] },
  fungal_spinner: { nom: "Madre Fúngica", fam: "planta", spr: "fungal_spinner", esc: 3, hp: 1400, vel: 24, r: 11, dano: 17, color: "#80d070", ataques: [
    { t: "charcos", p: 4, n: 6, rad: 22, dur: 8, efecto: "veneno", color: "#80d070", x: "¡Esporas!" }, { t: "invoca", p: 2, tipo: "spinner", n: 2, x: "¡Crías!" }, { t: "persigue", p: 2, n: 5, v: 70, estilo: "veneno", color: "#80d070", x: "¡Esporas buscadoras!" },
    { t: "gancho", p: 2, color: "#e8f0e8", x: "¡Telaraña!" }, { t: "anillo", p: 2, n: 18, v: 80, estilo: "veneno", color: "#80d070" }, { t: "ondas", p: 1, n: 3, huecos: 2, v: 75, estilo: "veneno", color: "#80d070" }] },
  spiderbot: { nom: "Araña Mecánica Prime", fam: "maquina", spr: "spiderbot", esc: 3.1, hp: 1500, vel: 62, r: 11, dano: 17, color: "#b0b8c8", ataques: [
    { t: "salto", p: 3, dano: 1.3, x: "¡Salta!" }, { t: "rafaga", p: 2, n: 5, abre: .6, v: 140, estilo: "telarana", color: "#e8f0e8", x: "¡Red!" }, { t: "laser", p: 2, n: 1, dur: 2.6, spin: 1.5, warn: .9, color: "#ff4060", x: "¡Barrido láser!" },
    { t: "minas", p: 3, n: 6, rad: 14, dur: 8, color: "#b0b8c8", x: "¡Minas de proximidad!" }, { t: "gancho", p: 2, color: "#e8f0e8", x: "¡Cable de arrastre!" }, { t: "invoca", p: 1, tipo: "dm200", n: 1 }] },
  dmspider: { nom: "DM-300 Araña de Guerra", fam: "maquina", spr: "dmspider", esc: 3.2, hp: 1600, vel: 56, r: 14, dano: 19, color: "#e04050", ataques: [
    { t: "salto", p: 3, dano: 1.4, x: "¡Aplasta!" }, { t: "laser", p: 3, n: 2, dur: 3, spin: .8, warn: .9, color: "#ff2040", x: "¡Cañones láser!" }, { t: "rafaga", p: 2, n: 6, abre: .7, v: 150, estilo: "rayo", color: "#ff4060" },
    { t: "gancho", p: 2, color: "#e04050", x: "¡Garra!" }, { t: "meteoros", p: 2, n: 7, rad: 16, color: "#ff4060", fuego: 0, x: "¡Misiles!" }, { t: "escudo", p: 2, pct: .1, dur: 6, color: "#e04050", x: "Blindaje" }] },

  // ---------------------------------------------------------------- CIUDAD ENANA
  king: { nom: "Rey de los Enanos", fam: "metal", spr: "king", esc: 2.6, hp: 1700, vel: 56, r: 11, dano: 20, color: "#f0c040", ataques: [
    { t: "embestida", p: 3, v: 230 }, { t: "salto", p: 2, dano: 1.4 }, { t: "invoca", p: 2, tipo: "undead", n: 3, x: "¡Mi guardia eterna!" },
    { t: "grieta", p: 3, n: 11, rad: 15, color: "#f0c040", x: "¡Martillazo real!" }, { t: "torbellino", p: 2, dur: 2.4, v: 80, brazos: 4, estilo: "orbe", color: "#ffd860", x: "¡Remolino real!" }, { t: "escudo", p: 2, pct: .12, dur: 6, color: "#f0c040", x: "Armadura de oro" }, { t: "anillo", p: 1, n: 18, v: 95, estilo: "orbe", color: "#ffd860" }] },
  bossnecro: { nom: "Gran Nigromante", fam: "sombra", spr: "bossnecro", esc: 2.4, hp: 1500, vel: 40, r: 11, dano: 17, color: "#7040c0", ataques: [
    { t: "invoca", p: 3, tipo: "skeleton", n: 4, x: "¡Levantaos de vuestras tumbas!" }, { t: "persigue", p: 2, n: 5, v: 75, estilo: "sombra", color: "#8a50d0", x: "¡Almas!" }, { t: "charcos", p: 3, n: 5, rad: 21, dur: 8, efecto: "sombra", color: "#6a40a0", x: "¡Cementerio!" },
    { t: "canaliza", p: 3, pct: .07, dur: 2.8, color: "#8a50d0", x: "Cosecha de almas" }, { t: "atrae", p: 2, rad: 95, dur: 1.9, color: "#8a50d0", x: "¡Tus almas me pertenecen!" }, { t: "rafaga", p: 2, n: 7, abre: 1, v: 125, estilo: "sombra", color: "#8a50d0" }, { t: "lluvia", p: 2, n: 12, rad: 18, color: "#8a50d0" }] },
  diamondking: { nom: "Rey Diamante", fam: "cristal", spr: "diamondking", esc: 2.4, hp: 1800, vel: 40, r: 12, dano: 19, color: "#40e0f0", ataques: [
    { t: "muro", p: 3, hueco: 3, v: 85, estilo: "rayo", color: "#60e8ff" }, { t: "laser", p: 3, n: 4, dur: 3.2, spin: .6, warn: 1.1, color: "#60e8ff", x: "¡Prisma!" }, { t: "meteoros", p: 3, n: 8, rad: 17, color: "#60e8ff", fuego: 0, x: "¡Esquirlas de diamante!" },
    { t: "salto", p: 2, dano: 1.4 }, { t: "escudo", p: 3, pct: .14, dur: 6, color: "#60e8ff", x: "Coraza de diamante" }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 90, estilo: "rayo", color: "#60e8ff" }] },
  coldguard: { nom: "Guardia Gélido", fam: "hielo", spr: "coldguard", esc: 2.5, hp: 1700, vel: 46, r: 11, dano: 18, color: "#90c8f0", ataques: [
    { t: "rafaga", p: 3, n: 5, abre: .6, v: 140, estilo: "hielo", color: "#b0ecff", efecto: "lento", x: "¡Lanzas de hielo!" }, { t: "anillo", p: 2, n: 22, v: 90, estilo: "hielo", color: "#b0ecff", efecto: "lento" }, { t: "embestida", p: 2, v: 240, x: "¡Carga helada!" },
    { t: "charcos", p: 3, n: 5, rad: 22, dur: 8, efecto: "hielo", color: "#b0ecff", x: "¡Suelo helado!" }, { t: "escudo", p: 3, pct: .12, dur: 6, color: "#b0ecff", x: "Muralla de hielo" }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 85, estilo: "hielo", color: "#b0ecff", x: "¡Ola de escarcha!" }] },
  dwarfgeneral: { nom: "General Enano", fam: "metal", spr: "dwarfgeneral", esc: 3.2, hp: 1750, vel: 54, r: 11, dano: 19, color: "#d05040", ataques: [
    { t: "embestida", p: 3, v: 250, veces: 2, x: "¡Carga!" }, { t: "invoca", p: 2, tipo: "guard", n: 3, x: "¡A formar!" }, { t: "muro", p: 2, hueco: 3, v: 90, estilo: "flecha", color: "#e0c0a0", x: "¡Descarga de ballestas!" },
    { t: "grieta", p: 3, n: 11, rad: 15, color: "#d05040", x: "¡Hachazo de guerra!" }, { t: "escudo", p: 2, pct: .1, dur: 6, color: "#d05040", x: "¡Escudos arriba!" }, { t: "rabia", p: 2, x: "¡Por el rey!" }, { t: "salva", p: 2, n: 9, v: 180, estilo: "flecha", color: "#e0c0a0" }] },
  golem: { nom: "Gólem Ancestral", fam: "piedra", spr: "golem", esc: 3, hp: 1900, vel: 30, r: 13, dano: 22, color: "#a09080", ataques: [
    { t: "meteoros", p: 3, n: 9, rad: 20, color: "#a09080", fuego: 0, x: "¡Lluvia de rocas!" }, { t: "grieta", p: 3, n: 12, rad: 16, color: "#a09080", x: "¡Puño de roca!" }, { t: "terremoto", p: 3, rad: 20, color: "#a09080", x: "¡Terremoto!" },
    { t: "salto", p: 2, dano: 1.6, x: "¡Se desploma!" }, { t: "escudo", p: 2, pct: .14, dur: 6, color: "#a09080", x: "Piel de roca" }, { t: "muro", p: 1, hueco: 3, v: 70, estilo: "roca", color: "#a09080" }] },
  goblinfat: { nom: "Rey Goblin Glotón", fam: "bestia", spr: "goblinfat", esc: 3.3, hp: 1700, vel: 44, r: 12, dano: 18, color: "#90b050", ataques: [
    { t: "salto", p: 3, dano: 1.4, x: "¡Barrigazo!" }, { t: "meteoros", p: 3, n: 8, rad: 17, color: "#ffa040", fuego: 1, x: "¡Bombas goblin!" }, { t: "minas", p: 2, n: 6, rad: 15, dur: 8, color: "#ffa040", x: "¡Barriles trampa!" },
    { t: "invoca", p: 2, tipo: "goblin", n: 3, x: "¡Mi tribu!" }, { t: "canaliza", p: 3, pct: .07, dur: 2.8, color: "#90b050", x: "¡A comer!" }, { t: "embestida", p: 2, v: 220 }] },
  dm640: { nom: "DM-640 Dorado", fam: "maquina", spr: "dm640", esc: 3.3, hp: 1850, vel: 32, r: 15, dano: 20, color: "#ffc820", ataques: [
    { t: "meteoros", p: 3, n: 9, rad: 18, color: "#ffc820", fuego: 1, x: "¡Misiles de oro!" }, { t: "laser", p: 3, n: 3, dur: 3.2, spin: .8, warn: 1, color: "#ffe050", x: "¡Cañón dorado!" }, { t: "minas", p: 2, n: 7, rad: 16, dur: 8, color: "#ffc820" },
    { t: "espiral", p: 2, brazos: 3, dur: 3, v: 95, estilo: "rayo", color: "#ffe050" }, { t: "escudo", p: 3, pct: .14, dur: 6, color: "#ffc820", x: "Placas de oro" }, { t: "invoca", p: 1, tipo: "dm200", n: 2 }, { t: "terremoto", p: 2, rad: 19, color: "#ffc820" }] },
  mummy: { nom: "Faraón Momia", fam: "hueso", spr: "mummy", esc: 3.1, hp: 1750, vel: 40, r: 11, dano: 19, color: "#d8c890", ataques: [
    { t: "atrae", p: 3, rad: 100, dur: 2, color: "#d8c890", x: "¡Tormenta de arena!" }, { t: "charcos", p: 3, n: 5, rad: 22, dur: 8, efecto: "veneno", color: "#c8b070", x: "¡Arenas movedizas!" }, { t: "invoca", p: 2, tipo: "ghoul", n: 3, x: "¡Mi guardia momificada!" },
    { t: "ondas", p: 2, n: 3, huecos: 2, v: 80, estilo: "hueso", color: "#d8c890", x: "¡Plaga de langostas!" }, { t: "canaliza", p: 2, pct: .06, dur: 2.8, color: "#d8c890", x: "Se renueva las vendas" }, { t: "lluvia", p: 2, n: 10, rad: 17, color: "#d8c890" }] },

  // ---------------------------------------------------------------- SALONES DEMONÍACOS
  icegirl: { nom: "Dama de Escarcha", fam: "hielo", spr: "icegirl", esc: 2.4, hp: 2000, vel: 44, r: 12, dano: 20, color: "#a0e0ff", ataques: [
    { t: "espiral", p: 3, brazos: 5, dur: 3.4, v: 85, estilo: "hielo", color: "#b0ecff", x: "¡Ventisca!" }, { t: "lluvia", p: 3, n: 14, rad: 18, color: "#a0e0ff", x: "¡Carámbanos!" }, { t: "persigue", p: 2, n: 5, v: 75, estilo: "hielo", color: "#b0ecff", x: "¡Copos buscadores!" },
    { t: "charcos", p: 3, n: 5, rad: 22, dur: 8, efecto: "hielo", color: "#a0e0ff", x: "¡Se congela el suelo!" }, { t: "laser", p: 2, n: 2, dur: 3, spin: .7, warn: 1, color: "#b0ecff", x: "¡Rayo glacial!" }, { t: "atrae", p: 2, rad: 100, dur: 1.9, color: "#a0e0ff", x: "¡Vientos helados!" }] },
  firewitch: { nom: "Bruja Carmesí", fam: "fuego", spr: "firewitch", esc: 2.4, hp: 2000, vel: 48, r: 12, dano: 20, color: "#ff6040", ataques: [
    { t: "rafaga", p: 3, n: 9, abre: 1.3, v: 140, estilo: "fuego", color: "#ff7a28", efecto: "quemar", x: "¡Bolas de fuego!" }, { t: "meteoros", p: 3, n: 9, rad: 19, color: "#ff5020", fuego: 1, x: "¡Lluvia de brasas!" }, { t: "invoca", p: 2, tipo: "fire_elemental", n: 2, x: "¡Elementales!" },
    { t: "torbellino", p: 2, dur: 2.6, v: 85, brazos: 4, estilo: "fuego", color: "#ff7a28", x: "¡Tornado de fuego!" }, { t: "charcos", p: 3, n: 5, rad: 22, dur: 8, efecto: "fuego", color: "#ff5020", x: "¡Círculo de llamas!" }, { t: "anillo", p: 2, n: 22, v: 95, estilo: "fuego", color: "#ff7a28" }] },
  swordling: { nom: "Espada Errante", fam: "metal", spr: "swordling", esc: 2.4, hp: 1900, vel: 70, r: 10, dano: 21, color: "#c0c8e0", ataques: [
    { t: "embestida", p: 4, v: 270, veces: 3, x: "¡Triple estocada!" }, { t: "salva", p: 2, n: 10, v: 190, estilo: "flecha", color: "#e0e8ff", x: "¡Lluvia de filos!" }, { t: "torbellino", p: 3, dur: 2.6, v: 100, brazos: 3, estilo: "flecha", color: "#e0e8ff", x: "¡Torbellino de acero!" },
    { t: "teleport", p: 2, n: 6, abre: .6, v: 150, estilo: "flecha", color: "#e0e8ff", x: "¡Tajo desde las sombras!" }, { t: "muro", p: 2, hueco: 3, v: 95, estilo: "flecha", color: "#e0e8ff" }, { t: "anillo", p: 1, n: 18, v: 100, estilo: "flecha", color: "#e0e8ff" }] },
  slimeprincess: { nom: "Princesa Gelatina", fam: "slime", spr: "slimeprincess", esc: 2.8, hp: 2100, vel: 38, r: 12, dano: 20, color: "#f070c0", ataques: [
    { t: "lluvia", p: 3, n: 14, rad: 20, color: "#f070c0", x: "¡Llanto de gelatina!" }, { t: "invoca", p: 3, tipo: "slime", n: 4, x: "¡Mis súbditos!" }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 90, estilo: "veneno", color: "#f070c0" },
    { t: "salto", p: 2, dano: 1.5 }, { t: "charcos", p: 3, n: 6, rad: 22, dur: 8, efecto: "veneno", color: "#f070c0", x: "¡Charcos de gelatina!" }, { t: "canaliza", p: 2, pct: .06, dur: 2.8, color: "#f070c0", x: "Se relame" }, { t: "gancho", p: 2, color: "#f070c0", x: "¡Lengua pegajosa!" }] },
  deathknight: { nom: "Caballero de la Muerte", fam: "metal", spr: "deathknight", esc: 3.1, hp: 2100, vel: 56, r: 10, dano: 21, color: "#a070e0", ataques: [
    { t: "embestida", p: 3, v: 260, veces: 2, x: "¡Carga de la muerte!" }, { t: "grieta", p: 3, n: 12, rad: 15, color: "#a070e0", x: "¡Tajo infernal!" }, { t: "persigue", p: 2, n: 5, v: 75, estilo: "sombra", color: "#a070e0", x: "¡Almas condenadas!" },
    { t: "torbellino", p: 2, dur: 2.5, v: 100, brazos: 3, estilo: "sombra", color: "#a070e0" }, { t: "escudo", p: 2, pct: .12, dur: 6, color: "#a070e0", x: "Armadura maldita" }, { t: "anillo", p: 2, n: 20, v: 95, estilo: "sombra", color: "#a070e0" }] },
  dreadknight: { nom: "Caballero del Terror", fam: "sombra", spr: "dreadknight", esc: 3.1, hp: 2150, vel: 54, r: 10, dano: 21, color: "#e04070", ataques: [
    { t: "barrido", p: 3, v: 115, estilo: "sombra", color: "#e04070", x: "¡Filo del terror!" }, { t: "minas", p: 3, n: 6, rad: 15, dur: 8, color: "#e04070", x: "¡Runas de terror!" }, { t: "atrae", p: 3, rad: 100, dur: 1.9, color: "#e04070", x: "¡Terror absoluto!" },
    { t: "invoca", p: 2, tipo: "wraith", n: 2, x: "¡Espectros!" }, { t: "rafaga", p: 2, n: 8, abre: 1.1, v: 140, estilo: "sombra", color: "#e04070" }, { t: "embestida", p: 2, v: 260 }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 85, estilo: "sombra", color: "#e04070" }] },
  yogs_eye: { nom: "Ojo de Yog", fam: "carne", spr: "yogs_eye", esc: 3, hp: 2050, vel: 26, r: 11, dano: 20, color: "#ff4060", vuela: 1, ataques: [
    { t: "laser", p: 4, n: 3, dur: 3.4, spin: .8, warn: 1.1, color: "#ff4060", x: "¡Mirada de Yog!" }, { t: "persigue", p: 2, n: 5, v: 70, estilo: "sangre", color: "#ff4060", x: "¡Lágrimas de sangre!" }, { t: "ondas", p: 2, n: 3, huecos: 2, v: 85, estilo: "sangre", color: "#ff4060", x: "¡Pulso!" },
    { t: "atrae", p: 2, rad: 100, dur: 1.9, color: "#ff4060", x: "¡No apartes la vista!" }, { t: "rayos", p: 3, n: 9, rad: 15, color: "#ff4060", x: "¡Rayos del ojo!" }, { t: "invoca", p: 1, tipo: "eye", n: 2 }] },
  yogs_brain: { nom: "Cerebro de Yog", fam: "sombra", spr: "yogs_brain", esc: 3, hp: 2000, vel: 24, r: 11, dano: 20, color: "#b070e0", vuela: 1, ataques: [
    { t: "rayos", p: 4, n: 10, rad: 15, color: "#b070e0", x: "¡Descarga psíquica!" }, { t: "persigue", p: 3, n: 5, v: 70, estilo: "sombra", color: "#b070e0", x: "¡Pensamientos intrusivos!" }, { t: "ondas", p: 2, n: 4, huecos: 2, v: 80, estilo: "sombra", color: "#b070e0", x: "¡Onda mental!" },
    { t: "escudo", p: 2, pct: .12, dur: 6, color: "#b070e0", x: "Barrera mental" }, { t: "atrae", p: 2, rad: 95, dur: 1.9, color: "#b070e0" }, { t: "invoca", p: 1, tipo: "warlock", n: 2 }] },
  yogs_heart: { nom: "Corazón de Yog", fam: "carne", spr: "yogs_heart", esc: 3, hp: 2100, vel: 0, r: 11, dano: 20, color: "#e02040", ataques: [
    { t: "ondas", p: 4, n: 4, huecos: 2, v: 75, estilo: "sangre", color: "#e02040", x: "¡Latido!" }, { t: "canaliza", p: 3, pct: .07, dur: 2.8, color: "#e02040", x: "Bombea sangre" }, { t: "charcos", p: 3, n: 6, rad: 22, dur: 8, efecto: "sangre", color: "#e02040", x: "¡Sangre de Yog!" },
    { t: "invoca", p: 2, tipo: "bloodbat", n: 4 }, { t: "espiral", p: 2, brazos: 5, dur: 3.2, v: 80, estilo: "sangre", color: "#e02040" }, { t: "atrae", p: 2, rad: 100, dur: 1.9, color: "#e02040" }] },
  yogs_teeth: { nom: "Fauces de Yog", fam: "carne", spr: "yogs_teeth", esc: 3, hp: 2100, vel: 40, r: 11, dano: 22, color: "#ff2030", ataques: [
    { t: "atrae", p: 4, rad: 105, dur: 1.8, color: "#ff2030", x: "¡Te devora!" }, { t: "salto", p: 3, dano: 1.5, x: "¡Mordisco!" }, { t: "grieta", p: 2, n: 10, rad: 14, color: "#ff2030", x: "¡Colmillos del suelo!" },
    { t: "rafaga", p: 2, n: 8, abre: 1.2, v: 140, estilo: "sangre", color: "#ff2030", x: "¡Escupe sangre!" }, { t: "charcos", p: 2, n: 5, rad: 20, dur: 7, efecto: "sangre", color: "#ff2030", x: "¡Saliva ácida!" }, { t: "embestida", p: 2, v: 250 }] },
  yogfist_fire: { nom: "Puño Ardiente de Yog", fam: "fuego", spr: "yogfist_fire", esc: 3, hp: 2000, vel: 46, r: 11, dano: 21, color: "#ffb020", ataques: [
    { t: "embestida", p: 3, v: 260, veces: 2, x: "¡Puñetazo!" }, { t: "grieta", p: 3, n: 11, rad: 14, color: "#ff8020", x: "¡Golpe de fuego!" }, { t: "meteoros", p: 3, n: 8, rad: 18, color: "#ff8020", fuego: 1, x: "¡Puño de meteoros!" },
    { t: "torbellino", p: 2, dur: 2.4, v: 90, brazos: 4, estilo: "fuego", color: "#ffb020" }, { t: "charcos", p: 2, n: 5, rad: 21, dur: 8, efecto: "fuego", color: "#ff8020" }] },
  yogfist_rock: { nom: "Puño de Roca de Yog", fam: "piedra", spr: "yogfist_rock", esc: 3, hp: 2100, vel: 34, r: 11, dano: 22, color: "#8a8a98", ataques: [
    { t: "salto", p: 3, dano: 1.6, x: "¡Puñetazo de roca!" }, { t: "terremoto", p: 3, rad: 20, color: "#8a8a98", x: "¡Terremoto!" }, { t: "meteoros", p: 3, n: 9, rad: 19, color: "#8a8a98", fuego: 0, x: "¡Lluvia de rocas!" },
    { t: "escudo", p: 3, pct: .14, dur: 6, color: "#8a8a98", x: "Piel de granito" }, { t: "grieta", p: 2, n: 12, rad: 15, color: "#8a8a98" }, { t: "muro", p: 1, hueco: 3, v: 70, estilo: "roca", color: "#8a8a98" }] },
  yogfist_rot: { nom: "Puño Podrido de Yog", fam: "planta", spr: "yogfist_rot", esc: 3, hp: 2050, vel: 40, r: 11, dano: 21, color: "#80b060", ataques: [
    { t: "charcos", p: 4, n: 6, rad: 22, dur: 8, efecto: "veneno", color: "#80b060", x: "¡Putrefacción!" }, { t: "salto", p: 2, dano: 1.4 }, { t: "rafaga", p: 3, n: 7, abre: 1, v: 130, estilo: "veneno", color: "#80b060", x: "¡Esporas podridas!" },
    { t: "atrae", p: 2, rad: 95, dur: 1.9, color: "#80b060", x: "¡Hedor insoportable!" }, { t: "canaliza", p: 2, pct: .06, dur: 2.6, color: "#80b060", x: "Se regenera" }, { t: "persigue", p: 2, n: 5, v: 70, estilo: "veneno", color: "#80b060" }] },
};

// ------------------------------------------------------------ mejoras permanentes (se compran con gemas)
const MEJORAS = [
  { id: "hp",   nom: "Vitalidad",   desc: "+8 de vida inicial",     max: 6, costo: [10, 18, 30, 46, 68, 100], icono: "❤" },
  { id: "arm",  nom: "Armadura",    desc: "+6 de armadura inicial", max: 6, costo: [10, 18, 30, 46, 68, 100], icono: "▣" },
  { id: "en",   nom: "Reserva",     desc: "+20 de energía inicial", max: 6, costo: [8, 15, 26, 40, 60, 90],   icono: "◆" },
  { id: "dano", nom: "Fuerza",      desc: "+3% de daño",            max: 6, costo: [14, 24, 38, 56, 80, 120], icono: "⚔" },
  { id: "oro",  nom: "Bolsa",       desc: "+40 de oro al empezar",  max: 5, costo: [6, 12, 22, 36, 55],        icono: "●" },
  { id: "suerte", nom: "Suerte",    desc: "+8% de armas raras",     max: 5, costo: [12, 22, 36, 55, 80],       icono: "★" },
];

// ------------------------------------------------------------ pequeñas ayudas compartidas
const rarezaColor = r => RAREZAS[r].color;
function nombreArma(a) {
  const b = ARMAS[a.id];
  return b.nom + (a.suf ? " " + SUFIJOS.find(s => s.id === a.suf).nom : "");
}
// estadísticas finales de un arma (con rareza y sufijo)
function statsArma(a) {
  const b = ARMAS[a.id], r = RAREZAS[a.r].mult, s = a.suf ? SUFIJOS.find(x => x.id === a.suf) : null;
  const o = Object.assign({}, b);
  o.dano = b.dano * r * (1 + (s && s.dano || 0));
  o.cad = b.cad * (1 + (s && s.cad || 0));
  o.coste = b.coste * (1 + (s && s.coste || 0));
  o.crit = (b.crit || 0) + (s && s.crit || 0);
  o.perfora = (b.perfora || 0) + (s && s.perfora || 0);
  if (s && s.efecto) o.efecto = s.efecto;
  return o;
}

// (los movimientos genéricos repartidos por índice se quitaron: ahora cada jefe tiene los suyos)
