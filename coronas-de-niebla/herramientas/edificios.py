# Arma los edificios y sitios con las piezas de los assets (GPLv3): paredes, techos, puertas y adornos.
# Uso: python3 edificios.py [prueba.png]
import os, sys, json
from PIL import Image, ImageDraw
import os
A = os.environ.get("ASSETS", "assets") + "/"  # carpeta de assets de Warped / Shattered Pixel Dungeon
AQUI = os.path.dirname(os.path.abspath(__file__))
_c = {}
def hoja(f):
    if f not in _c: _c[f] = Image.open(A + f + ".png").convert("RGBA")
    return _c[f]
def cr(f, x, y, w, h): return hoja(f).crop((x, y, x + w, y + h))
def recorte(im): b = im.getbbox(); return im.crop(b) if b else im

TS, TR, H, ROOF = "environment/tiles_town_summer", "environment/tiles_town_remixed", "sprites/homestead", "environment/roofs"
TECHO = {"paja": 0, "madera": 1, "pizarra": 2, "teja": 3, "hoja": 4}
def pared_de(tipo, w, h):
    im = Image.new("RGBA", (w * 16, h * 16))
    for y in range(h):
        for x in range(w):
            lado = 0 if x == 0 else 2 if x == w - 1 else 1
            if tipo == "troncos": t = cr(TS, lado * 16, 16, 16, 16)
            elif tipo == "estacas": t = cr(TS, 208 + lado * 16, 112 + 16, 16, 16)
            elif tipo == "piedra": t = cr("environment/tiles_prison", 0, 80, 16, 16)
            elif tipo == "blanca": t = cr(TS, 16, 142, 16, 16)
            elif tipo == "oro": t = cr("environment/tiles_caves_gnoll", 64 + (x % 4) * 16, 80, 16, 16)
            elif tipo == "roca": t = cr("environment/tiles_caves_gnoll", (x % 4) * 16, 80, 16, 16)
            im.alpha_composite(t, (x * 16, y * 16))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, w * 16 - 1, h * 16 - 1], outline=(30, 20, 14, 255))
    d.rectangle([1, 1, w * 16 - 2, 2], fill=(0, 0, 0, 80))
    return im
def techo_de(tipo, w, h, punta=True):
    """techo autoarmado; la mitad derecha usa la fila oscura para dar volumen"""
    im = Image.new("RGBA", (w * 16, h * 16))
    fila = TECHO[tipo] * 2
    for y in range(h):
        for x in range(w):
            c = (1 if y > 0 else 0) | (2 if x < w - 1 else 0) | (4 if y < h - 1 else 0) | (8 if x > 0 else 0)
            t = cr(ROOF, c * 16, (fila + (1 if x * 2 >= w else 0)) * 16, 16, 16)
            if tipo == "hoja":
                base = Image.new("RGBA", (16, 16), (38, 74, 44, 255)); base.alpha_composite(t); t = base
            im.alpha_composite(t, (x * 16, y * 16))
    if punta:  # hastial: se recortan las esquinas de arriba en diagonal
        W, Hh = im.size; px = im.load(); corte = min(Hh - 8, W // 4)
        for x in range(W):
            borde = max(0, corte - min(x, W - 1 - x) // 2 - (0 if min(x, W - 1 - x) // 2 < corte else 99))
            for y in range(borde): px[x, y] = (0, 0, 0, 0)
            if borde: px[x, borde] = (30, 20, 14, 255)
        d = ImageDraw.Draw(im); d.line([(W // 2, 1), (W // 2, Hh - 1)], fill=(30, 20, 14, 255))
    return im

PUERTA = {"madera": cr(TR, 130, 160, 16, 16), "arco": cr("environment/tiles_town", 32, 80, 16, 16), "reja": cr("environment/tiles_prison", 160, 48, 16, 16), "hueco": cr("environment/tiles_prison", 192, 48, 16, 16), "verja": cr("environment/tiles_prison", 208, 48, 16, 16)}
VENTANA = cr(TR, 100, 162, 9, 12)

def casa(w, techo, pared, th=2, ph=1, puerta="arco", ventanas=True, punta=True):
    p = pared_de(pared, w, ph)
    t = techo_de(techo, w, th, punta)
    im = Image.new("RGBA", (w * 16, t.height + p.height - 3))
    py = t.height - 3
    im.alpha_composite(p, (0, py))
    if ventanas and w >= 3:
        for x in (4, w * 16 - 13): im.alpha_composite(VENTANA, (x, py + p.height - 14))
    if puerta: im.alpha_composite(PUERTA[puerta], ((w * 16 - 16) // 2, py + p.height - 16))
    im.alpha_composite(t, (0, 0))
    return im

# ------------------------------------------------------------ adornos
def hs(c, f, h=1): return recorte(cr(H, c * 16, f * 16, 16, 16 * h))
ADORNO = {
    "banco": hs(0, 0), "yunque": hs(1, 0), "horno": hs(3, 0), "fragua": hs(7, 0), "caldero": hs(11, 0), "bastidor": hs(13, 0), "cuero": hs(14, 0),
    "huerto": hs(4, 1), "cofre": hs(8, 1), "campana": hs(10, 1), "estela": hs(1, 2), "poste": hs(3, 2), "pinchos": hs(4, 2), "antorcha": hs(5, 2),
    "lena": recorte(cr(TR, 80, 160 + 0, 0 + 16, 16)) if False else recorte(cr("sprites/items", 16, 33 * 16, 16, 16)),
    "lapida": recorte(cr(TR, 160, 144, 16, 16)), "lapida2": recorte(cr(TR, 112, 144, 16, 16)),
    "heno": recorte(cr(TR, 216, 176, 16, 16)), "barril": recorte(cr(TR, 232, 160, 16, 16)),
    "estatua": recorte(cr("sprites/statue", 0, 0, 12, 15)), "santo": recorte(cr("sprites/cave_shrine", 0, 0, 16, 16)),
    "tumba": recorte(cr("sprites/dwarfkingtomb", 0, 0, 16, 16)), "idolo": recorte(cr("sprites/sunken_idol", 0, 0, 16, 16)),
    "pilar": recorte(cr("sprites/pylon", 10, 0, 11, 32)), "cristal": recorte(cr("sprites/crystal_spire", 0, 0, 30, 48)),
    "c_rojo": recorte(cr("sprites/sentry", 0, 0, 11, 16)), "c_azul": recorte(cr("sprites/sentry", 11, 0, 11, 16)), "c_morado": recorte(cr("sprites/sentry", 22, 0, 10, 16)),
    "pozo": recorte(cr("environment/tiles_forest", 48, 96, 16, 16)), "olla": recorte(cr("sprites/witch_cauldron", 0, 0, 16, 16)), "tablon": recorte(cr("sprites/notice_board", 0, 0, 16, 16)),
    "carreta": recorte(cr("sprites/caravan_train", 0, 0, 32, 16)), "banderines": recorte(cr("effects/market_bunting", 0, 0, 32, 32)),
    "abeto": recorte(cr("environment/overworld_dress", 0, 48, 16, 16)), "arbusto": recorte(cr("environment/overworld_dress", 9 * 16, 48, 16, 16)),
    "roble": recorte(cr("environment/terrain_features", 15 * 16, 0, 16, 16)), "roca": recorte(cr("environment/overworld_dress", 4 * 16, 8 * 16, 16, 16)),
    "seta": recorte(cr("environment/overworld_dress", 5 * 16, 77 * 16 - 0, 16, 16)), "seta2": recorte(cr("environment/overworld_dress", 7 * 16, 77 * 16, 16, 16)),
    "vagon": recorte(cr("environment/overworld_dress", 6 * 16, 76 * 16, 16, 16)),
    "oro": recorte(cr("sprites/items", 32, 16, 16, 16)), "tendero": recorte(cr("sprites/shopkeeper", 0, 0, 14, 14)),
}
W, HH = 96, 104
def lienzo(): return Image.new("RGBA", (W, HH))
BASE = HH - 2
def pon(im, pieza, x, base=BASE):
    """apoya la pieza centrada en x (relativo al centro) con su pie en 'base'"""
    if isinstance(pieza, str): pieza = ADORNO[pieza]
    im.alpha_composite(pieza, (W // 2 + x - pieza.width // 2, base - pieza.height))
def piso(im, ancho, alto, f="environment/tiles_prison", col=0):
    t = cr(f, col * 16, 0, 16, 16); p = Image.new("RGBA", (ancho, alto))
    for y in range(0, alto, 16):
        for x in range(0, ancho, 16): p.alpha_composite(t, (x, y))
    ImageDraw.Draw(p).rectangle([0, 0, ancho - 1, alto - 1], outline=(30, 22, 18, 255))
    pon(im, p, 0)

# ------------------------------------------------------------ razas
R = {
    "bastion": dict(techo="teja", pared="troncos", dura="blanca", puerta="arco", cristal="c_azul", luz="antorcha"),
    "manada": dict(techo="paja", pared="estacas", dura="estacas", puerta="hueco", cristal="c_rojo", luz="antorcha"),
    "cripta": dict(techo="pizarra", pared="piedra", dura="piedra", puerta="reja", cristal="c_morado", luz="estela"),
    "bosque": dict(techo="hoja", pared="troncos", dura="troncos", puerta="hueco", cristal="c_azul", luz="seta"),
}
def torre_casa(e, muros=2, ancho=2): return casa(ancho, e["techo"], e["dura"], th=1, ph=muros, puerta=None, ventanas=False)

def sede(raza, tier):
    e, im = R[raza], lienzo()
    if tier >= 2:
        t = torre_casa(e, 3 if tier == 3 else 2)
        pon(im, t, -28, BASE - 6); pon(im, t, 28, BASE - 6)
    if raza == "bastion":
        if tier == 1: pon(im, casa(4, "teja", "troncos", th=2, ph=2), 0); pon(im, "campana", 0, BASE - 46)
        elif tier == 2: pon(im, recorte(cr(TS, 144, 0, 48, 60)), 0, BASE - 14); pon(im, casa(4, "teja", "troncos", th=2, ph=1), 0)
        else:
            t = recorte(cr(TS, 144, 0, 48, 60)); pon(im, t, -26, BASE - 8); pon(im, t, 26, BASE - 8)
            pon(im, recorte(cr(TR, 80, 32, 48, 64)), 0)
    else:
        if tier == 3: pon(im, torre_casa(e, 4), 0, BASE - 12)
        pon(im, casa(4 if tier > 1 else 5, e["techo"], e["pared"], th=2, ph=1 if tier == 1 else 2, puerta=e["puerta"]), 0)
    if raza == "cripta": pon(im, "c_morado", -34); pon(im, "c_morado", 34); pon(im, "lapida", 20)
    elif raza == "manada": pon(im, "pinchos", -30); pon(im, "pinchos", 30); pon(im, "antorcha", -14); pon(im, "antorcha", 14)
    elif raza == "bosque": pon(im, "roble", -36); pon(im, "roble", 36); pon(im, "arbusto", -20); pon(im, "arbusto", 20)
    else: pon(im, "antorcha", -13); pon(im, "antorcha", 13)
    return im

def granja(raza, tier):
    e, im = R[raza], lienzo()
    if raza == "cripta":
        pon(im, pared_de("piedra", 2, 1), 0); pon(im, pared_de("piedra", 1, 1), 0, BASE - 14); pon(im, "c_morado", 0, BASE - 28); pon(im, "lapida2", -13)
    elif raza == "bosque":
        piso(im, 26, 14, "environment/tiles_temple"); pon(im, "pozo", 0, BASE - 2); pon(im, "c_azul", 0, BASE - 19); pon(im, "seta", -13); pon(im, "arbusto", 13)
    else:
        pon(im, casa(2, e["techo"], e["pared"], th=1, ph=1, puerta=e["puerta"]), 0)
        pon(im, "heno" if raza == "bastion" else "pinchos", 13)
    return im

def altar(raza, tier):
    e, im = R[raza], lienzo()
    piso(im, 48, 26, "environment/tiles_temple" if raza == "bosque" else "environment/tiles_city" if raza == "bastion" else "environment/tiles_prison")
    centro = {"bastion": "estatua", "manada": "santo", "cripta": "tumba", "bosque": "cristal"}[raza]
    if raza == "bosque": pon(im, centro, 0, BASE - 8); pon(im, "seta", -16); pon(im, "seta2", 16)
    else:
        pon(im, pared_de(e["dura"], 1, 1), 0, BASE - 7); pon(im, centro, 0, BASE - 21)
    luz = "pilar" if raza == "bastion" else e["luz"]
    if raza != "bosque": pon(im, luz, -18, BASE - 4); pon(im, luz, 18, BASE - 4)
    else: pon(im, "c_azul", -20, BASE - 10); pon(im, "c_azul", 20, BASE - 10)
    return im

def cuartel(raza, tier):
    e, im = R[raza], lienzo()
    pon(im, casa(3, e["techo"], e["pared"], th=2, ph=1, puerta=e["puerta"]), 0)
    pon(im, "pinchos", -20); pon(im, e["luz"], 21)
    return im

def aserradero(raza, tier):
    e, im = R[raza], lienzo()
    if raza == "bastion": pon(im, recorte(cr(TR, 0, 128, 48, 48)), -4)
    else: pon(im, casa(3, e["techo"], e["pared"], th=1, ph=1, puerta=e["puerta"], ventanas=False), -3)
    pon(im, "yunque", 17); pon(im, "lena", -18); pon(im, "lena", -8)
    return im

def tienda(raza, tier):
    e, im = R[raza], lienzo()
    pon(im, casa(2, e["techo"], e["pared"], th=1, ph=1, puerta=None, punta=False), 0, BASE - 5)
    pon(im, "banderines", 0, BASE - 3); pon(im, "cofre", -9); pon(im, "tablon", 9)
    return im

def torre(raza, tier):
    e, im = R[raza], lienzo()
    pon(im, torre_casa(e, 3), 0)
    pon(im, PUERTA[e["puerta"]], 0)
    pon(im, e["cristal"], 0, BASE - 26)
    return im

def santuario(raza, tier):
    e, im = R[raza], lienzo()
    pon(im, casa(3, e["techo"], e["dura"], th=1, ph=2, puerta=e["puerta"]), 0)
    pon(im, "cristal" if raza in ("bosque", "cripta") else e["cristal"], 0, BASE - 42)
    pon(im, "pilar", -22); pon(im, "pilar", 22)
    return im

def taller(raza, tier):
    e, im = R[raza], lienzo()
    pon(im, casa(3, e["techo"], e["pared"], th=1, ph=2, puerta=None, ventanas=False), 0)
    pon(im, "fragua" if raza != "cripta" else "olla", 0); pon(im, "yunque", -16); pon(im, "banco", 16)
    return im

def nido(raza, tier):
    e, im = R[raza], lienzo()
    t = torre_casa(e, 2, 1); pon(im, t, -20); pon(im, t, 20)
    pon(im, casa(2, e["techo"], e["dura"], th=2, ph=3, puerta=e["puerta"]), 0)
    pon(im, "campana" if raza == "bastion" else "bastidor" if raza == "manada" else e["cristal"], 0, BASE - 55)
    return im

def veta(extra):
    im = lienzo()
    pon(im, pared_de("roca", 3, 1), 0, BASE - 14); pon(im, pared_de("oro", 1, 1), 0, BASE - 29)
    pon(im, pared_de("oro", 1, 1), -16, BASE); pon(im, pared_de("oro", 1, 1), 16, BASE)
    pon(im, PUERTA["hueco"], 0); pon(im, "roca", -23); pon(im, "roca", 23)
    pon(im, "vagon", 12); pon(im, "oro", -13)
    if extra == "cripta": pon(im, "c_morado", -18, BASE - 24); pon(im, "c_morado", 18, BASE - 24); pon(im, "lapida", -24)
    if extra == "bosque": pon(im, "roble", -20, BASE - 22); pon(im, "roble", 20, BASE - 22); pon(im, "arbusto", 0, BASE - 38); pon(im, "seta", -24)
    return im

def pozo(raza, tier): return veta(raza)
FAB = dict(sede=sede, granja=granja, altar=altar, cuartel=cuartel, aserradero=aserradero, tienda=tienda, torre=torre, santuario=santuario, taller=taller, nido=nido, pozo=pozo)

def mercader():
    im = lienzo(); pon(im, casa(3, "madera", "troncos", th=1, ph=1, puerta=None, punta=False), 0, BASE - 9)
    pon(im, "banderines", -8, BASE - 8); pon(im, "banderines", 8, BASE - 8); pon(im, "tendero", 0, BASE - 9); pon(im, "cofre", -13); pon(im, "barril", 16); pon(im, "tablon", 2)
    return im
def mercenarios():
    im = lienzo(); pon(im, "carreta", -8, BASE - 16); pon(im, "bastidor", 17, BASE - 16); pon(im, "horno", 0, BASE - 4)
    pon(im, "antorcha", -20); pon(im, "antorcha", 20); pon(im, "pinchos", -9); pon(im, "barril", 12)
    return im
def taberna():
    im = lienzo(); pon(im, casa(3, "teja", "troncos", th=2, ph=1, puerta="arco"), -1); pon(im, "barril", 20); pon(im, "barril", 24, BASE - 9); pon(im, "tablon", -20)
    return im
def fuente():
    im = lienzo(); piso(im, 32, 18, "environment/tiles_city"); pon(im, "pozo", 0, BASE - 2); pon(im, "c_azul", 0, BASE - 24)
    return im

celdas = {}
for raza in R:
    for tipo, fab in FAB.items():
        for tier in (1, 2, 3) if tipo == "sede" else (1,):
            celdas["%s.%s.%d" % (raza, tipo, tier)] = fab(raza, tier)
celdas.update({"mina": veta(None), "mercader": mercader(), "mercenarios": mercenarios(), "taberna": taberna(), "fuente": fuente()})

COLS = 8
atlas = Image.new("RGBA", (COLS * W, ((len(celdas) + COLS - 1) // COLS) * HH)); meta = {}
for i, (k, im) in enumerate(celdas.items()):
    x, y = (i % COLS) * W, (i // COLS) * HH
    atlas.alpha_composite(im, (x, y))
    meta[k] = [x, y, HH - im.getbbox()[1]]  # posicion y altura usada
if len(sys.argv) > 1:
    g = Image.new("RGBA", atlas.size, (92, 132, 74, 255)); g.alpha_composite(atlas)
    d = ImageDraw.Draw(g)
    for k, (x, y, h) in meta.items(): d.text((x + 2, y + 2), k, fill="white")
    g.resize((g.width * 2, g.height * 2), 0).save(sys.argv[1])
atlas.save(os.path.join(AQUI, "../img/edificios.png"))
open(os.path.join(AQUI, "../edificios.js"), "w").write("// generado por herramientas/edificios.py: celda 96x104, [x, y, alto]\nconst EDIF=" + json.dumps(meta, separators=(",", ":")) + ";\n")
