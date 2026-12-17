// Shattered Knight: todos los datos del juego (héroes, armas, enemigos, jefes, biomas, dificultades). Licencia GPLv3, ver LEEME.md
"use strict";
const T = 16;                       // tamaño de una casilla
const VERSION = "1.0";

// ------------------------------------------------------------ dificultades
// hp/dano: multiplicador de enemigos; elite: probabilidad de enemigo élite; pisos: cuántos pisos tiene la partida (Infinity = sin fin)
const RUSH_ORDEN = () => BIOMAS.flatMap(b => b.jefes);   // orden de la Avalancha: los 20 jefes, bioma por bioma
const DIFICULTADES = [
  { id: 0, nom: "Fácil",     color: "#7fd16a", pisos: 6,        hp: .75, dano: .6,  elite: 0,    cant: .8,  gemas: 1,   desc: "Para aprender. 6 pisos y 2 jefes." },
  { id: 1, nom: "Normal",    color: "#e8d36a", pisos: 9,        hp: 1,   dano: 1,   elite: .05,  cant: 1,   gemas: 1.6, desc: "La aventura de verdad. 9 pisos y 3 jefes." },
  { id: 2, nom: "Difícil",   color: "#f0a040", pisos: 12,       hp: 1.45, dano: 1.3, elite: .15,  cant: 1.15, gemas: 2.4, desc: "Enemigos duros y élites. 12 pisos y 4 jefes." },
  { id: 3, nom: "Pesadilla", color: "#e8604a", pisos: 15,       hp: 2,   dano: 1.7, elite: .3,   cant: 1.3, gemas: 3.5, desc: "Los 5 biomas completos, con 5 jefes brutales." },
  { id: 4, nom: "Calvario",  color: "#c060e0", pisos: 18,       hp: 2.8, dano: 2.3, elite: .5,   cant: 1.45, gemas: 5,  desc: "Casi todos son élites. 18 pisos y 6 jefes." },
  { id: 5, nom: "Imposible", color: "#ff3050", pisos: Infinity, hp: 3.6, dano: 3,   elite: .7,   cant: 1.6, gemas: 8,  desc: "Sin final. Cada piso es más duro que el anterior." },
  { id: 6, nom: "Avalancha", color: "#ff9a30", pisos: Infinity, rush: true, hp: 1.25, dano: 1.2, elite: 0, cant: 1, gemas: 7, desc: "Jefe tras jefe, sin parar. Los 20 jefes y luego otra vuelta, más duros. Entre uno y otro: cofres, portal y un respiro." },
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
  { id: 1, nom: "Rara",       color: "#5aa8ff", mult: 1.25 },
  { id: 2, nom: "Épica",      color: "#c070ff", mult: 1.55 },
  { id: 3, nom: "Legendaria", color: "#ffb020", mult: 2 },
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
  hacha_guerra:   { nom: "Hacha de guerra", tipo: "melee", icono: ["items", 9, 7],  dano: 41, cad: 1.2, alc: 30, arco: 2.6, coste: 2, sfx: "chop", golpe: "aplasta" },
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
  bumeran:        { nom: "Bumerán",         tipo: "disp", icono: ["items", 12, 9], dano: 16, cad: 2,   vel: 250, alc: 160, desp: .04, coste: 1, estilo: "shuriken", color: "#e8c060", perfora: 2, sfx: "miss" },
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
    enem: ["rat", "goblin", "snake", "gnoll", "kobold", "crab", "slime", "swarm", "gnoll_sapper"], elite: ["crab", "gnoll"], jefes: ["goo", "ratking", "crabking", "slimeking"] },
  { id: "prision", nom: "Prisión", tiles: "tiles_prison", musica: ["prison_1", "prison_2", "prison_3", "prison_1_pt", "prison_2_pt"], mcombate: ["prison_tense", "caves_tense", "boss_trial"], mjefe: "prison_boss", mjefes: ["prison_boss", "ost_boss_fight"], fondo: "#000000", luz: "#e0c8a0",
    enem: ["skeleton", "thief", "brigand", "guard", "shaman", "bat", "skullshaman", "brute", "mummy", "bloodbat"], elite: ["guard", "brute"], jefes: ["tengu", "thiefking", "huntsman", "skeletonking"] },
  { id: "cuevas", nom: "Cuevas", tiles: "tiles_caves", alt: "tiles_caves_crystal", musica: ["caves_1", "caves_2", "caves_3", "caves_1_pt", "caves_2_pt"], mcombate: ["caves_tense", "city_tense", "boss_trial"], mjefe: "caves_boss", mjefes: ["caves_boss", "ost_boss_fight", "caves_boss_finale"], hierba: 1, fondo: "#000000", luz: "#c0b8d8",
    enem: ["spinner", "gnoll_guard", "slugger", "geomante", "dm200", "fungal_spinner", "bat", "brute", "spiderbot", "minotaur"], elite: ["dm200", "gnoll_guard"], jefes: ["dm300", "firedragon", "shadowyog", "qliphoth"] },
  { id: "ciudad", nom: "Ciudad enana", tiles: "tiles_city", alt: "tiles_gold", musica: ["city_1", "city_2", "city_3", "city_1_pt", "city_2_pt", "level_ancity"], mcombate: ["city_tense", "halls_tense", "boss_trial"], mjefe: "city_boss", mjefes: ["city_boss", "ost_boss_fight", "city_boss_finale"], fondo: "#000000", luz: "#d8b8c8",
    enem: ["ghoul", "warlock", "goblinsand", "monk", "golem", "elemental", "necromancer", "goblinfat", "guard_captain", "minotaur"], elite: ["golem", "monk"], jefes: ["king", "bossnecro", "diamondking", "coldguard"] },
  { id: "salones", nom: "Salones demoníacos", tiles: "tiles_halls", alt: "tiles_fire", musica: ["halls_1", "halls_2", "halls_3", "halls_1_pt", "halls_2_pt"], mcombate: ["halls_tense", "city_tense", "boss_trial"], mjefe: "halls_boss", mjefes: ["halls_boss", "ost_boss_fight", "halls_boss_finale"], fondo: "#000000", luz: "#ffb090",
    enem: ["succubus", "eye", "demon_fodder", "scorpio", "ripper", "wraith", "fire_elemental", "deathknight", "dreadknight", "bloodbat"], elite: ["ripper", "scorpio"], jefes: ["icegirl", "firewitch", "swordling", "slimeprincess"] },
];
BIOMAS.forEach((b, i) => { b.idx = i; });

const JEFES = {
  goo: { nom: "Goo, el Pantano Vivo", spr: "goo", esc: 2.4, hp: 900, vel: 34, r: 14, dano: 14, color: "#58c050", ataques: [
    { t: "salto", p: 3, dano: 1.3 }, { t: "lluvia", p: 2, n: 9, rad: 22, color: "#70e040" }, { t: "anillo", p: 2, n: 14, v: 85, estilo: "veneno", color: "#70e040" }, { t: "invoca", p: 1, tipo: "slime", n: 2 }] },
  ratking: { nom: "Rey Rata", spr: "ratking", esc: 2.2, hp: 800, vel: 58, r: 11, dano: 14, color: "#c8a060", ataques: [
    { t: "embestida", p: 3, v: 220 }, { t: "invoca", p: 2, tipo: "rat", n: 4 }, { t: "rafaga", p: 2, n: 5, abre: .7, v: 120, estilo: "hueso", color: "#d8c8a0" }, { t: "anillo", p: 1, n: 12, v: 90, estilo: "hueso", color: "#d8c8a0" }] },
  crabking: { nom: "Rey Cangrejo", spr: "crabking", esc: 2.4, hp: 1000, vel: 40, r: 12, dano: 15, color: "#f06048", ataques: [
    { t: "rafaga", p: 3, n: 3, abre: .35, v: 150, estilo: "orbe", color: "#ff7a5a" }, { t: "salto", p: 2, dano: 1.2 }, { t: "muro", p: 2, hueco: 3, v: 70, estilo: "orbe", color: "#ff7a5a" }, { t: "anillo", p: 2, n: 16, v: 80, estilo: "orbe", color: "#ff7a5a" }] },
  slimeking: { nom: "Rey Limo", spr: "slimeking", esc: 2.4, hp: 950, vel: 36, r: 12, dano: 14, color: "#4a90e0", ataques: [
    { t: "invoca", p: 3, tipo: "slime", n: 3 }, { t: "espiral", p: 2, brazos: 3, dur: 2.6, v: 80, estilo: "veneno", color: "#60b0ff" }, { t: "lluvia", p: 2, n: 8, rad: 22, color: "#60b0ff" }, { t: "salto", p: 2, dano: 1.2 }] },

  tengu: { nom: "Tengu, el Asesino", spr: "tengu", esc: 2.4, hp: 1100, vel: 52, r: 10, dano: 15, color: "#d0d0d8", ataques: [
    { t: "teleport", p: 3, n: 5, abre: .8, v: 125, estilo: "orbe", color: "#f0f0ff" }, { t: "rafaga", p: 2, n: 7, abre: 1.1, v: 135, estilo: "orbe", color: "#f0f0ff" }, { t: "anillo", p: 2, n: 18, v: 90, estilo: "rayo", color: "#e0e0ff" }, { t: "lluvia", p: 2, n: 10, rad: 20, color: "#ffc060" }] },
  thiefking: { nom: "Rey de los Ladrones", spr: "thiefking", esc: 2.4, hp: 1000, vel: 62, r: 10, dano: 16, color: "#e04050", ataques: [
    { t: "embestida", p: 3, v: 240 }, { t: "invoca", p: 2, tipo: "thief", n: 3 }, { t: "salva", p: 2, n: 8, v: 150, estilo: "flecha", color: "#d0d0d0" }, { t: "muro", p: 1, hueco: 3, v: 80, estilo: "flecha", color: "#d0d0d0" }] },
  huntsman: { nom: "El Gran Cazador", spr: "huntsman", esc: 2.4, hp: 1050, vel: 56, r: 10, dano: 15, color: "#c05030", ataques: [
    { t: "salva", p: 3, n: 10, v: 190, estilo: "flecha", color: "#e8d8a0" }, { t: "rafaga", p: 2, n: 9, abre: 1.6, v: 140, estilo: "flecha", color: "#e8d8a0" }, { t: "muro", p: 2, hueco: 3, v: 100, estilo: "flecha", color: "#e8d8a0" }, { t: "embestida", p: 1, v: 230 }] },
  skeletonking: { nom: "Rey Esqueleto", spr: "skeletonking", esc: 2.6, hp: 1200, vel: 34, r: 12, dano: 17, color: "#e8e0d0", ataques: [
    { t: "invoca", p: 3, tipo: "skeleton", n: 3 }, { t: "anillo", p: 2, n: 20, v: 85, estilo: "hueso", color: "#e8e0d0" }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 85, estilo: "hueso", color: "#e8e0d0" }, { t: "lluvia", p: 2, n: 10, rad: 20, color: "#d0d0c0" }] },

  dm300: { nom: "DM-300", spr: "dm300", esc: 2.4, hp: 1500, vel: 28, r: 15, dano: 18, color: "#e8d040", ataques: [
    { t: "espiral", p: 3, brazos: 2, dur: 3, v: 95, estilo: "rayo", color: "#ffe040" }, { t: "lluvia", p: 3, n: 12, rad: 24, color: "#ff8030" }, { t: "salto", p: 2, dano: 1.4 }, { t: "invoca", p: 1, tipo: "dm200", n: 1 }, { t: "rafaga", p: 2, n: 4, abre: .3, v: 160, estilo: "rayo", color: "#ffe040" }] },
  firedragon: { nom: "Dragón Ígneo", spr: "firedragon", esc: 2.5, hp: 1500, vel: 44, r: 16, dano: 18, color: "#ff5020", ataques: [
    { t: "rafaga", p: 3, n: 11, abre: 1.4, v: 130, estilo: "fuego", color: "#ff7a28", efecto: "quemar" }, { t: "lluvia", p: 2, n: 12, rad: 24, color: "#ff5020" }, { t: "embestida", p: 2, v: 240 }, { t: "anillo", p: 2, n: 20, v: 95, estilo: "fuego", color: "#ff7a28" }] },
  shadowyog: { nom: "Sombra de Yog", spr: "shadowyog", esc: 2.2, hp: 1400, vel: 30, r: 14, dano: 17, color: "#9070c0", ataques: [
    { t: "persigue", p: 3, n: 4, v: 70, estilo: "sombra", color: "#a070e0" }, { t: "espiral", p: 2, brazos: 3, dur: 3, v: 80, estilo: "sombra", color: "#a070e0" }, { t: "anillo", p: 2, n: 16, v: 85, estilo: "sombra", color: "#a070e0" }, { t: "invoca", p: 1, tipo: "eye", n: 1 }] },
  qliphoth: { nom: "Corazón Qliphoth", spr: "qliphoth", esc: 1.7, hp: 1600, vel: 0, r: 16, dano: 18, color: "#d02040", ataques: [
    { t: "espiral", p: 3, brazos: 5, dur: 3.2, v: 80, estilo: "sangre", color: "#ff3050" }, { t: "lluvia", p: 3, n: 14, rad: 22, color: "#ff3050" }, { t: "invoca", p: 2, tipo: "bat", n: 5 }, { t: "muro", p: 2, hueco: 3, v: 75, estilo: "sangre", color: "#ff3050" }] },

  king: { nom: "Rey de los Enanos", spr: "king", esc: 2.6, hp: 1700, vel: 56, r: 11, dano: 20, color: "#f0c040", ataques: [
    { t: "embestida", p: 3, v: 230 }, { t: "salto", p: 2, dano: 1.4 }, { t: "invoca", p: 2, tipo: "undead", n: 3 }, { t: "anillo", p: 2, n: 18, v: 95, estilo: "orbe", color: "#ffd860" }] },
  bossnecro: { nom: "Gran Nigromante", spr: "bossnecro", esc: 2.4, hp: 1500, vel: 40, r: 11, dano: 17, color: "#7040c0", ataques: [
    { t: "invoca", p: 3, tipo: "skeleton", n: 4 }, { t: "persigue", p: 2, n: 5, v: 75, estilo: "sombra", color: "#8a50d0" }, { t: "lluvia", p: 2, n: 12, rad: 22, color: "#8a50d0" }, { t: "rafaga", p: 2, n: 7, abre: 1, v: 125, estilo: "sombra", color: "#8a50d0" }] },
  diamondking: { nom: "Rey Diamante", spr: "diamondking", esc: 2.4, hp: 1800, vel: 40, r: 12, dano: 19, color: "#40e0f0", ataques: [
    { t: "muro", p: 3, hueco: 3, v: 85, estilo: "rayo", color: "#60e8ff" }, { t: "rafaga", p: 3, n: 8, abre: 1.2, v: 150, estilo: "rayo", color: "#60e8ff" }, { t: "salto", p: 2, dano: 1.4 }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 90, estilo: "rayo", color: "#60e8ff" }] },
  coldguard: { nom: "Guardia Gélido", spr: "coldguard", esc: 2.5, hp: 1700, vel: 46, r: 11, dano: 18, color: "#90c8f0", ataques: [
    { t: "rafaga", p: 3, n: 5, abre: .6, v: 140, estilo: "hielo", color: "#b0ecff", efecto: "lento" }, { t: "anillo", p: 2, n: 22, v: 90, estilo: "hielo", color: "#b0ecff", efecto: "lento" }, { t: "embestida", p: 2, v: 240 }, { t: "muro", p: 2, hueco: 3, v: 85, estilo: "hielo", color: "#b0ecff" }] },

  icegirl: { nom: "Dama de Escarcha", spr: "icegirl", esc: 2.4, hp: 2000, vel: 44, r: 12, dano: 20, color: "#a0e0ff", ataques: [
    { t: "espiral", p: 3, brazos: 5, dur: 3.4, v: 85, estilo: "hielo", color: "#b0ecff" }, { t: "lluvia", p: 3, n: 14, rad: 22, color: "#a0e0ff" }, { t: "persigue", p: 2, n: 5, v: 75, estilo: "hielo", color: "#b0ecff" }, { t: "anillo", p: 2, n: 24, v: 90, estilo: "hielo", color: "#b0ecff" }] },
  firewitch: { nom: "Bruja Carmesí", spr: "firewitch", esc: 2.4, hp: 2000, vel: 48, r: 12, dano: 20, color: "#ff6040", ataques: [
    { t: "rafaga", p: 3, n: 9, abre: 1.3, v: 140, estilo: "fuego", color: "#ff7a28", efecto: "quemar" }, { t: "lluvia", p: 3, n: 14, rad: 24, color: "#ff5020" }, { t: "invoca", p: 2, tipo: "fire_elemental", n: 2 }, { t: "anillo", p: 2, n: 22, v: 95, estilo: "fuego", color: "#ff7a28" }] },
  swordling: { nom: "Espada Errante", spr: "swordling", esc: 2.4, hp: 1900, vel: 70, r: 10, dano: 21, color: "#c0c8e0", ataques: [
    { t: "embestida", p: 4, v: 270, veces: 3 }, { t: "salva", p: 2, n: 10, v: 190, estilo: "flecha", color: "#e0e8ff" }, { t: "anillo", p: 2, n: 18, v: 100, estilo: "flecha", color: "#e0e8ff" }, { t: "muro", p: 2, hueco: 3, v: 95, estilo: "flecha", color: "#e0e8ff" }] },
  slimeprincess: { nom: "Princesa Gelatina", spr: "slimeprincess", esc: 2.8, hp: 2100, vel: 38, r: 12, dano: 20, color: "#f070c0", ataques: [
    { t: "lluvia", p: 3, n: 14, rad: 24, color: "#f070c0" }, { t: "invoca", p: 3, tipo: "slime", n: 4 }, { t: "espiral", p: 2, brazos: 4, dur: 3, v: 90, estilo: "veneno", color: "#f070c0" }, { t: "salto", p: 2, dano: 1.5 }] },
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

// movimientos extra de jefe (17-12-2026): cada jefe recibe 3 de estos 5 según su lugar en la lista
Object.keys(JEFES).forEach((id, i) => { const j = JEFES[id], est = (j.ataques.find(a => a.estilo) || { estilo: "orbe" }).estilo, col = j.color;
  const extra = [{ t: "barrido", p: 2, v: 115, estilo: est, color: col }, { t: "cruz", p: 2, rad: 15, color: col }, { t: "terremoto", p: 2, rad: 19, color: col }, { t: "rabia", p: 1 }, { t: "dispersion", p: 2, v: 95, estilo: est, color: col }];
  for (let k = 0; k < 3; k++) j.ataques.push(extra[(i + k * 2) % 5]); });
