#!/usr/bin/env python3
"""Copia al juego los dibujos, sonidos y música que usa, desde la Biblioteca Pixel Dungeon."""
import shutil, csv
from pathlib import Path
L = Path("/mnt/D/Descargas OwO/Biblioteca Pixel Dungeon")
J = Path(__file__).resolve().parent.parent
IMG = {
  **{f"heroe_{n}": f"sprites/heroes/{n}.png" for n in "warrior mage rogue huntress".split()},
  "rey": "sprites/npcs/ratking.png", "chispas": "efectos/specks.png",
  "cosas": "sprites/objetos/items.png", 
  **{f"b_{n}": f"sprites/enemigos/{n}.png" for n in "rat crab thief goldthief skeleton bat monk mimic golem".split()},
  **{f"t_{n}": f"mapas/2.5D/tiles_{n}.png" for n in "sewers prison caves city halls".split()},
  **{f"agua{i}": f"mapas/water{i}.png" for i in range(5)},
  "llama": "efectos/fireball-short.png",
  **{f"f_{n}": f"pantallas/{n}.jpg" for n in "sewers prison caves city halls".split()},
}
SND = "gold step door_open unlock chains hit hit_strong levelup badge item mimic bones puff wood_break shatter bell click trumpet_note harp_note teleport grass secret mastery water amb_rat_1 amb_rat_2 amb_drip_1 amb_drip_2 amb_bat_1 amb_chime rocks miss".split()
MUS = "theme_1 sewers_1 sewers_2 prison_1 caves_1 city_1 halls_1 theme_2 theme_finale".split()
usados = []
for k, r in IMG.items():
    ext = Path(r).suffix
    shutil.copy(L / r, J / "img" / (k + ext)); usados.append(r)
for n in SND:
    shutil.copy(L / "sonidos" / f"{n}.mp3", J / "snd" / f"{n}.mp3"); usados.append(f"sonidos/{n}.mp3")
for n in MUS:
    shutil.copy(L / "musica" / f"{n}.ogg", J / "mus" / f"{n}.ogg"); usados.append(f"musica/{n}.ogg")
cat = {f["archivo"]: f["de qué mods viene"] for f in csv.DictReader(open(L / "catalogo.csv", encoding="utf-8"))}
for r in usados:
    o = cat.get(r, "?")
    if "Shattered" not in o and "Warped" not in o: print("OJO licencia:", r, o)
print(len(usados), "archivos copiados")
