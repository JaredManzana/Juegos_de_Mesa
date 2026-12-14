#!/usr/bin/env python3
"""Arma la portada (190x120) del juego para Juegos Amigos con sus propios dibujos."""
from pathlib import Path
from PIL import Image
J = Path(__file__).resolve().parent.parent
im = lambda n: Image.open(J / "img" / n).convert("RGBA")
T, cosas, rey = im("t_sewers.png"), im("cosas.png"), im("rey.png")
p = Image.new("RGBA", (190, 120), (11, 9, 14, 255))
pon = lambda hoja, caja, x, y: p.alpha_composite(hoja.crop(caja), (x, y))
for y in range(24, 120, 16):
    for x in range(0, 192, 16):
        pon(T, (16, 0, 32, 16) if (x + y) % 5 == 0 else (0, 0, 16, 16), x, y) if x + 16 <= 190 else p.alpha_composite(T.crop((0, 0, 190 - x, 16)), (x, y))
for x in range(0, 176, 16):
    pon(T, (48, 48, 64, 80), x, 8)
p.alpha_composite(T.crop((48, 48, 62, 80)), (176, 8))
for x, y in [(8, 30), (160, 30)]: pon(T, (32, 144, 48, 176), x, y)
for x, y in [(44, 70), (58, 80), (72, 74), (100, 80), (116, 70), (130, 82), (68, 90), (106, 92), (86, 94), (30, 88), (146, 92)]:
    pon(cosas, (32, 16, 48, 32), x, y)
m = 3 * 17  # fila del gorro navideño
r = rey.crop((0, m, 16, m + 17)).resize((48, 51), Image.NEAREST); p.alpha_composite(r, (71, 34))
h = im("heroe_warrior.png").crop((24, 15, 36, 30)).resize((24, 30), Image.NEAREST)
p.alpha_composite(h.transpose(Image.FLIP_LEFT_RIGHT), (136, 60))
p.save(J.parent / "comun" / "img" / "portada_rey.png")
