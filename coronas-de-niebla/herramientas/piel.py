# Prepara con los assets (GPLv3): suelo, agua, ambiente, botones y marcos de la interfaz, fondos, musica y sonidos.
# Uso: python3 piel.py   (despues: python3 recursos.py)
import os, io, base64, shutil, subprocess
from PIL import Image, ImageChops
import os
A = os.environ.get("ASSETS", "assets") + "/"  # carpeta de assets de Warped / Shattered Pixel Dungeon
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
def abre(f): return Image.open(A + f).convert("RGBA")
def cr(f, x, y, w, h): return abre(f + ".png").crop((x, y, x + w, y + h))
def guarda(im, n): im.save(os.path.join(RAIZ, "img", n + ".png"))
def tinte(im, rgb):
    a = im.getchannel("A"); o = ImageChops.multiply(im.convert("RGB"), Image.new("RGB", im.size, rgb)).convert("RGBA"); o.putalpha(a); return o

# ---------------- suelo: una fila por tema (verano, otono, nieve), celdas de 16
OW, TOWN, DRESS, FEAT = "environment/tiles_overworld", "environment/tiles_town", "environment/overworld_dress", "environment/terrain_features"
suelo = Image.new("RGBA", (16 * 16, 3 * 16 * 4))
def pon(t, x, y): suelo.alpha_composite(t, (x * 16, y * 16))
TEMAS = [("verano", None, 2), ("otono", (255, 214, 150), 2), ("nieve", None, 0)]
for k, (tema, tono, borde) in enumerate(TEMAS):
    b = k * 4
    for i in range(4):  # fila b: 4 pastos, camino, tierra de bosque
        t = cr(OW, 80, 272, 16, 16) if tema == "nieve" else cr(TOWN, i * 16, 0, 16, 16)
        if tema == "nieve" and i: t = t.transpose([Image.FLIP_LEFT_RIGHT, Image.FLIP_TOP_BOTTOM, Image.ROTATE_180][i - 1])
        pon(tinte(t, tono) if tono else t, i, b)
    camino = cr(OW, 96, 272, 16, 16); pon(camino, 4, b); pon(camino.transpose(Image.ROTATE_90), 5, b)
    for c in range(16):  # fila b+1: flecos que se montan sobre agua y camino (mascara: 1 arriba, 2 derecha, 4 abajo, 8 izquierda)
        t = cr(DRESS, c * 16, 32 if borde == 2 else borde * 16, 16, 16)
        pon(tinte(t, tono) if tono else t, c, b + 1)
    # fila b+2: matas y flores; fila b+3: arboles extra
    matas = [cr(FEAT, x * 16, y * 16, 16, 16) for x, y in ([(2, 12), (3, 12), (4, 14), (5, 14), (2, 12), (5, 14)] if tema == "nieve" else [(0, 16), (1, 16), (0, 12), (4, 12), (4, 16), (5, 16)] if tema == "otono" else [(0, 12), (1, 12), (4, 12), (5, 12), (0, 15), (1, 15)])]
    for i, t in enumerate(matas): pon(t, i, b + 2)
guarda(suelo, "suelo")
guarda(cr("environment/water_frozen", 0, 0, 32, 32), "agua")
guarda(abre("effects/water_sheen_a.png"), "brillo")
guarda(abre("effects/swamp_mist.png"), "bruma")
guarda(abre("effects/critters.png"), "bichos")
guarda(abre("environment/custom_tiles/delve_flag.png"), "bandera")
guarda(cr("sprites/king", 0, 0, 32, 16), "rey")
guarda(cr("effects/fx_light", 0, 0, 72, 64), "luz")

# ---------------- iconos sueltos
def justo(im):
    b = im.getbbox(); im = im.crop(b); l = max(im.size); o = Image.new("RGBA", (l, l)); o.alpha_composite(im, ((l - im.width) // 2, (l - im.height) // 2)); return o
IC, IT = "interfaces/icons", "sprites/items"
ICONOS = {"oro": (IC, 16, 0), "mad": (IT, 16, 528), "com": (IC, 225, 80, 14, 16), "menu": (IC, 101, 0, 13, 16), "espada": (IC, 48, 0), "pico": (IT, 96, 144), "cerrar": (IC, 80, 32), "copa": (IC, 144, 32), "volver": (IC, 192, 16), "escudo": (IT, 64, 144), "filo": (IT, 0, 144), "info": (IC, 16, 32)}
ico = {k: justo(cr(v[0], v[1], v[2], *(v[3:] or (16, 16)))) for k, v in ICONOS.items()}
tira = Image.new("RGBA", (len(ico) * 16, 16))
for i, (k, im) in enumerate(ico.items()): tira.alpha_composite(im, (i * 16 + (16 - im.width) // 2, (16 - im.height) // 2))
guarda(tira, "iconos")

# ---------------- marcos y botones: van dentro del CSS para que abra con doble clic
def datos(b, tipo): return "url(data:%s;base64,%s)" % (tipo, base64.b64encode(b).decode())
def png(im, e=3):
    o = io.BytesIO(); im.resize((im.width * e, im.height * e), Image.NEAREST).save(o, "PNG"); return datos(o.getvalue(), "image/png")
def cromo(x, y, w, h): return cr("interfaces/chrome", x, y, w, h)
def boton(rojo):
    """boton de 12x12 armado con la pieza de 6x6 de chrome, para que tenga centro que estirar"""
    p = cromo(38, 0 if rojo else 6, 6, 6); o = Image.new("RGBA", (12, 12))
    cortes = [(0, 2), (2, 4), (4, 6)]; dest = [(0, 2), (2, 10), (10, 12)]
    for (a0, a1), (x0, x1) in zip(cortes, dest):
        for (b0, b1), (y0, y1) in zip(cortes, dest): o.alpha_composite(p.crop((a0, b0, a1, b1)).resize((x1 - x0, y1 - y0), Image.NEAREST), (x0, y0))
    return o
piezas = {"marco": png(cromo(0, 0, 20, 20)), "plata": png(cromo(86, 0, 22, 22)), "rojo": png(boton(True)), "gris": png(boton(False)),
          "pergamino": png(cromo(32, 32, 32, 32)), "verde": png(tinte(boton(False), (150, 255, 140))), "cafe": png(tinte(boton(False), (255, 205, 140)))}
css = "/* generado por herramientas/piel.py: marcos y botones sacados de chrome.png, letra pixel y fondos */\n"
css += ':root {\n' + "".join("  --%s: %s;\n" % (k, v) for k, v in piezas.items())
css += "".join("  --i-%s: %s;\n" % (k, png(v, 3)) for k, v in ico.items()) + "}\n"
css += '@font-face { font-family: "Pixel"; src: %s format("truetype"); }\n' % datos(open(A + "fonts/pixel_font.ttf", "rb").read(), "font/ttf")
open(os.path.join(RAIZ, "piel.css"), "w").write(css)

# ---------------- pinturas de fondo, musica y sonidos de ambiente
os.makedirs(os.path.join(RAIZ, "fondos"), exist_ok=True)
for n in ["overworld", "battle", "catacombs", "field", "fortress", "shop"]:
    Image.open(A + "splashes/%s.jpg" % n).convert("RGB").resize((1280, 720), Image.LANCZOS).save(os.path.join(RAIZ, "fondos", n + ".jpg"), quality=78)
os.makedirs(os.path.join(RAIZ, "musica"), exist_ok=True)
MUSICA = {"menu": "theme_1", "dia1": "sewers_1", "dia2": "prison_2", "noche": "caves_1", "pelea": "city_tense", "victoria": "theme_finale"}
for k, n in MUSICA.items():
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", A + "music/%s.ogg" % n, "-ac", "2", "-b:a", "96k", os.path.join(RAIZ, "musica", k + ".mp3")], check=True)
for n in "amb_bird_1 amb_bird_2 amb_coo amb_cricket_1 amb_cricket_2 amb_wind_1 amb_wind_2 amb_crackle howl bell trumpet_note tree_fall hit_crush hit_strong mine".split():
    shutil.copy(A + "sounds/%s.mp3" % n, os.path.join(RAIZ, "sonidos", n + ".mp3"))
print("listo")
