// Shattered Ancient: los 6 heroes (las clases de Shattered) y sus habilidades. ic = casilla en items.png
"use strict";

// habilidad: n nombre, t tipo, cd enfriamiento, m mana, v potencia (una cifra por nivel)
const h = (n, t, ic, cd, m, v, extra) => Object.assign({ n, t, ic, cd, m, v }, extra);

const CLASES = {
  warrior: { pas: ["Aguante", "Bajo 40% de vida recibe 20% menos dano"], n: "Guerrero", rol: "Aguante, cuerpo a cuerpo", hp: 620, mana: 200, dmg: 44, vel: 56, rango: 20, cad: .9, sube: [72, 4.6, 16],
    compras: ["botas", "espada", "malla", "escudo", "coraza", "runa", "espadaR", "amuleto", "sello"],
    hab: [
      h("Embate", "dash", [0, 6], [11, 10, 9, 8], [35, 40, 45, 50], [60, 95, 130, 165], { d: "Embiste y dana a su paso" }),
      h("Sello", "escudo", [3, 7], [16, 15, 14, 13], [40, 40, 40, 40], [110, 170, 230, 290], { d: "Escudo que absorbe dano" }),
      h("Giro", "giro", [0, 7], [10, 9, 8, 7], [50, 55, 60, 65], [70, 100, 130, 160], { d: "Golpea a todo alrededor" }),
      h("Furia", "furia", [1, 8], [60, 50, 40], [90, 110, 130], [220, 320, 420], { d: "Gran estallido que aturde" })] },
  mage: { pas: ["Canalizador", "Cada muerte que remata le da 25 de mana"], n: "Mago", rol: "Dano magico a distancia", hp: 500, mana: 300, dmg: 36, vel: 54, rango: 68, cad: 1.05, sube: [54, 3.6, 26], bala: "#c080ff",
    compras: ["botas", "varita", "runa", "baculo", "anillo", "veloces", "malla", "varita", "cetro"],
    hab: [
      h("Misil", "proyectil", [0, 13], [8, 7, 6, 5], [45, 50, 55, 60], [90, 140, 190, 240], { r: 125, color: "#c080ff", d: "Proyectil magico" }),
      h("Escarcha", "zona", [0, 21], [13, 12, 11, 10], [60, 65, 70, 75], [60, 95, 130, 165], { r: 100, radio: 34, frena: [.3, .35, .4, .45], color: "#90e0ff", d: "Dana y frena en un area" }),
      h("Parpadeo", "salto", [0, 19], [18, 15, 12, 9], [50, 45, 40, 35], [60, 68, 76, 84], { d: "Se teletransporta" }),
      h("Meteoro", "zona", [0, 5], [70, 60, 50], [130, 160, 190], [260, 390, 520], { r: 120, radio: 46, demora: .8, aturde: 1, color: "#ff7a30", d: "Cae tras un instante" })] },
  rogue: { pas: ["Traicion", "Por la espalda hace 25% mas dano"], n: "Picaro", rol: "Asesino rapido", hp: 540, mana: 210, dmg: 48, vel: 61, rango: 19, cad: .82, sube: [60, 5.2, 16],
    compras: ["botas", "espada", "diente", "mazo", "anillo", "veloces", "espada", "anillo", "vampiro"],
    hab: [
      h("Sombra", "punalada", [1, 8], [12, 11, 10, 9], [45, 50, 55, 60], [70, 115, 160, 205], { r: 80, d: "Salta a la espalda del rival" }),
      h("Humo", "invis", [0, 15], [22, 19, 16, 13], [50, 50, 50, 50], [2.5, 3, 3.5, 4], { d: "Invisible y mas veloz" }),
      h("Veneno", "proyectil", [0, 24], [10, 9, 8, 7], [40, 45, 50, 55], [40, 60, 80, 100], { r: 100, veneno: [20, 30, 40, 50], color: "#80ff60", d: "Dardo que envenena 4 s" }),
      h("Ejecutar", "ejecutar", [0, 3], [50, 40, 30], [90, 100, 110], [200, 300, 400], { r: 45, d: "Mas dano cuanta menos vida" })] },
  huntress: { pas: ["Punteria", "De lejos hace 15% mas dano"], n: "Cazadora", rol: "Tiradora", hp: 520, mana: 220, dmg: 45, vel: 57, rango: 78, cad: .95, sube: [56, 4.8, 17], bala: "#e8d8a0",
    compras: ["botas", "guante", "espada", "frenesi", "anillo", "veloces", "espada", "diente", "mazo"],
    hab: [
      h("Lanza", "proyectil", [12, 9], [9, 8, 7, 6], [40, 45, 50, 55], [85, 130, 175, 220], { r: 135, color: "#e8d8a0", d: "Lanza de largo alcance" }),
      h("Raices", "zona", [0, 24], [15, 14, 13, 12], [55, 60, 65, 70], [50, 80, 110, 140], { r: 100, radio: 28, enraiza: [1, 1.3, 1.6, 1.9], color: "#70d060", d: "Atrapa en el sitio" }),
      h("Viento", "celeridad", [2, 16], [18, 16, 14, 12], [45, 45, 45, 45], [.3, .4, .5, .6], { d: "Corre y ataca mas rapido" }),
      h("Lluvia", "lluvia", [0, 10], [65, 55, 45], [120, 140, 160], [50, 75, 100], { r: 110, radio: 48, color: "#e8d8a0", d: "Flechas durante 3 s" })] },
  duelist: { pas: ["Ritmo", "Cada 3er golpe seguido hace 50% mas"], n: "Duelista", rol: "Pelea uno contra uno", hp: 580, mana: 200, dmg: 47, vel: 58, rango: 22, cad: .88, sube: [66, 5, 15],
    compras: ["botas", "espada", "anillo", "vampiro", "escudo", "amuleto", "corazon", "guante", "espada"],
    hab: [
      h("Estocada", "dash", [0, 8], [9, 8, 7, 6], [30, 35, 40, 45], [55, 90, 125, 160], { d: "Se lanza con la espada" }),
      h("Guardia", "guardia", [3, 7], [15, 14, 13, 12], [35, 35, 35, 35], [.4, .5, .6, .7], { d: "Recibe menos dano" }),
      h("Frenesi", "celeridad", [4, 7], [18, 16, 14, 12], [40, 40, 40, 40], [.4, .55, .7, .85], { d: "Ataca mucho mas rapido" }),
      h("Acero", "rafaga", [2, 7], [55, 45, 35], [90, 105, 120], [60, 85, 110], { r: 40, d: "Cinco tajos seguidos" })] },
  cleric: { pas: ["Aura", "Cura poco a poco a los aliados cerca"], n: "Clerigo", rol: "Apoyo y curacion", hp: 560, mana: 270, dmg: 38, vel: 55, rango: 50, cad: 1, sube: [62, 3.8, 23], bala: "#fff0a0",
    compras: ["botas", "escudo", "anillo", "estandarte", "anillo", "veloces", "varita", "runa", "baculo"],
    hab: [
      h("Luz", "curar", [0, 3], [10, 9, 8, 7], [55, 65, 75, 85], [110, 160, 210, 260], { r: 110, d: "Cura aliado o dana rival" }),
      h("Bendicion", "bendicion", [3, 7], [18, 16, 14, 12], [70, 75, 80, 85], [80, 120, 160, 200], { radio: 80, d: "Escudo a los aliados cerca" }),
      h("Condena", "condena", [0, 19], [16, 15, 14, 13], [60, 65, 70, 75], [50, 80, 110, 140], { r: 90, aturde: [1, 1.2, 1.4, 1.6], d: "Aturde a un enemigo" }),
      h("Milagro", "milagro", [12, 3], [90, 75, 60], [150, 175, 200], [220, 340, 460], { radio: 70, d: "Cura a todo tu equipo" })] },
};
const ORDEN_CLASES = ["warrior", "mage", "rogue", "huntress", "duelist", "cleric"];
