# Recorta del cajón de assets (GPLv3) todo lo que usa el juego. Uso: python3 preparar.py
import base64, io, json, os, shutil, subprocess
from PIL import Image, ImageChops
A = "/mnt/D/Descargas OwO/assets/"
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
for c in ("img", "sonidos", "musica"): os.makedirs(os.path.join(R, c), exist_ok=True)
def abre(f): return Image.open(A + f + ".png").convert("RGBA")
def cr(f, x, y, w, h): return abre(f).crop((x, y, x + w, y + h))
def guarda(im, n): im.save(os.path.join(R, "img", n + ".png"))
def tinte(im, rgb):
    a = im.getchannel("A"); o = ImageChops.multiply(im.convert("RGB"), Image.new("RGB", im.size, rgb)).convert("RGBA"); o.putalpha(a); return o

B, SEA = "environment/tiles_beach", "environment/custom_tiles/sea_sites"
# arena: 0 lisa, 1 estrella, 2 algas, 3 piedritas, 4 concha
tiras = [cr(B, x, y, 16, 16) for x, y in [(0, 0), (16, 0), (32, 0), (48, 0), (16, 96)]]
suelo = Image.new("RGBA", (16 * len(tiras), 16))
for i, t in enumerate(tiras): suelo.alpha_composite(t, (i * 16, 0))
guarda(suelo, "arena")
# agua: 8 cuadros de 32, llevada a turquesa
w = abre("environment/water0_cycle").convert("RGB")
r, g, b = w.split()
w = Image.merge("RGB", (r.point(lambda v: v * 0.75), g.point(lambda v: min(255, v * 1.45)), b.point(lambda v: min(255, v * 1.72)))).convert("RGBA")
guarda(w, "agua")
guarda(abre("effects/water_sheen_a"), "brillo")
guarda(abre("sprites/crab").crop((0, 0, 224, 16)), "cangrejo")
guarda(abre("sprites/village_fisher").crop((0, 0, 144, 16)), "pescador")
guarda(cr("effects/critters", 0, 16, 128, 16), "gaviota")
guarda(cr("effects/critters", 0, 96, 96, 16), "pez")
guarda(cr("sprites/boats", 64, 0, 32, 32), "barco")
guarda(cr(SEA, 160, 0, 16, 48), "faro")
guarda(cr(SEA, 192, 0, 48, 32), "palmeras")
guarda(abre("environment/custom_tiles/delve_flag"), "bandera")
guarda(abre("effects/specks"), "chispas")
guarda(cr("effects/fx_light", 18, 0, 58, 60), "luz")
# icono de la pestaña
cr("sprites/crab", 0, 0, 16, 16).resize((64, 64), Image.NEAREST).save(os.path.join(R, "img", "icono.png"))

# marcos, botones, letra e iconos dentro de piel.css
def uri(b, tipo): return "url(data:%s;base64,%s)" % (tipo, base64.b64encode(b).decode())
def png(im, e=3):
    o = io.BytesIO(); im.resize((im.width * e, im.height * e), Image.NEAREST).save(o, "PNG"); return uri(o.getvalue(), "image/png")
def cromo(x, y, w, h): return cr("interfaces/chrome", x, y, w, h)
def boton(rojo):
    p = cromo(38, 0 if rojo else 6, 6, 6); o = Image.new("RGBA", (12, 12))
    c = [(0, 2), (2, 4), (4, 6)]; d = [(0, 2), (2, 10), (10, 12)]
    for (a0, a1), (x0, x1) in zip(c, d):
        for (b0, b1), (y0, y1) in zip(c, d): o.alpha_composite(p.crop((a0, b0, a1, b1)).resize((x1 - x0, y1 - y0), Image.NEAREST), (x0, y0))
    return o
def justo(im):
    im = im.crop(im.getbbox()); l = max(im.size); o = Image.new("RGBA", (l, l)); o.alpha_composite(im, ((l - im.width) // 2, (l - im.height) // 2)); return o
IC = "interfaces/icons"
iconos = {"menu": cr(IC, 101, 0, 13, 16), "cerrar": cr(IC, 80, 32, 16, 16), "info": cr(IC, 16, 32, 16, 16),
          "bandera": abre("environment/custom_tiles/delve_flag"), "cangrejo": cr("sprites/crab", 0, 0, 16, 16),
          "gaviota": cr("effects/critters", 64, 16, 16, 16), "nueva": cr("sprites/boats", 64, 0, 32, 32)}
piezas = {"marco": png(cromo(0, 0, 20, 20)), "pergamino": png(cromo(32, 32, 32, 32)), "gris": png(boton(False)), "rojo": png(boton(True)),
          "cafe": png(tinte(boton(False), (255, 205, 140))), "verde": png(tinte(boton(False), (150, 255, 160)))}
css = "/* generado por herramientas/preparar.py */\n:root {\n" + "".join("  --%s: %s;\n" % kv for kv in piezas.items())
css += "".join("  --i-%s: %s;\n" % (k, png(justo(v), 3)) for k, v in iconos.items()) + "}\n"
css += '@font-face { font-family: "Pixel"; src: %s format("truetype"); }\n' % uri(open(A + "fonts/pixel_font.ttf", "rb").read(), "font/ttf")
open(os.path.join(R, "piel.css"), "w").write(css)

Image.open(A + "splashes/fishing.jpg").convert("RGB").resize((1280, 720), Image.LANCZOS).save(os.path.join(R, "img", "portada.jpg"), quality=80)
for k, n in {"menu": "theme_1", "dia": "sewers_1", "noche": "caves_1"}.items():
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", A + "music/%s.ogg" % n, "-ac", "2", "-b:a", "96k", os.path.join(R, "musica", k + ".mp3")], check=True)
# efectos dentro de sonidos.js para que abra tambien con doble clic
SON = "amb_lap_1 amb_lap_2 amb_lap_3 amb_bird_1 amb_bird_2 amb_cricket_1 amb_cricket_2 amb_splash_1 trample click item badge levelup puff".split()
d = {}
for n in SON:
    f = A + "sounds/%s.mp3" % n
    if os.path.exists(f): d[n] = "data:audio/mpeg;base64," + base64.b64encode(open(f, "rb").read()).decode()
    else: print("falta", n)
os.rmdir(os.path.join(R, "sonidos"))
open(os.path.join(R, "sonidos.js"), "w").write("const SONIDOS=" + json.dumps(d) + ";\n")
print("listo")
