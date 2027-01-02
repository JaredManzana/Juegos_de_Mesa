"""Icono de la app (carta con corona, otra detrás, llamas verdes del título) y logo de Jared para la entrada.
arte/dorso.png es el dorso de carta que dibuja el propio juego (Carta3D.dorso). Uso: python3 iconos.py"""
import math, os, subprocess
from PIL import Image, ImageFilter, ImageEnhance, ImageDraw
os.chdir(os.path.dirname(os.path.abspath(__file__))); A = '../juego/assets/'; N = 432
dorso = Image.open('arte/dorso.png').convert('RGBA'); cosas = Image.open(A + 'sprites/objetos/items.png').convert('RGBA'); hoja = Image.open(A + 'menu/llama.png').convert('RGBA')

# fondo: resplandor verde que se apaga hacia un borde casi negro, en píxeles grandes, y las llamas del título
C = 72; f = Image.new('RGBA', (C, C)); px = f.load()
for y in range(C):
    for x in range(C):
        d = math.hypot(x - 35.5, (y - 37) * .96) / 36; k = max(0, 1 - d) ** .75; k = round(k * 9) / 9 * (.35 if max(abs(x - 35.5), abs(y - 35.5)) > 23.6 else 1)
        px[x, y] = (int(6 + 26 * k), int(14 + 176 * k), int(10 + 62 * k), 255)
fondo = f.resize((N, N), 0)
def llama(i, alto, x, y, luz=1):
    c = hoja.crop((i % 4 * 61, i // 4 * 61, i % 4 * 61 + 61, i // 4 * 61 + 61)); c = c.crop(c.getbbox()); e = max(1, round(alto / c.height)); c = c.resize((c.width * e, c.height * e), 0)
    if luz != 1: a = c.getchannel('A'); c = ImageEnhance.Brightness(c.convert('RGB')).enhance(luz).convert('RGBA'); c.putalpha(a)
    fondo.alpha_composite(c, (max(0, int(x - c.width / 2)), max(0, int(y - c.height))))
for i, h, x, y, l in ((2, 250, 216, 236, .9), (6, 210, 312, 236, .9), (0, 250, 104, 340, 1), (5, 250, 334, 340, 1.1), (3, 200, 150, 376, 1.1), (1, 200, 290, 380, 1.1)): llama(i, h, x, y, l)

# cartas
def carta(centro, tinte=None):
    c = dorso.copy(); g = ImageDraw.Draw(c)
    if centro:
        cor = cosas.crop((60 % 16 * 16, 60 // 16 * 16, 60 % 16 * 16 + 16, 60 // 16 * 16 + 16)); cor = cor.crop(cor.getbbox()).resize((cor.crop(cor.getbbox()).width * 3, cor.crop(cor.getbbox()).height * 3), 0)
        for r, q in ((30, (92, 44, 74)), (24, (134, 72, 62)), (17, (186, 112, 58))): g.polygon([(24, 40 - r), (24 + min(r, 19), 40), (24, 40 + r), (24 - min(r, 19), 40)], fill=q)
        for m in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            s = Image.new('RGBA', cor.size, (38, 14, 20, 255)); s.putalpha(cor.getchannel('A')); c.alpha_composite(s, (24 - cor.width // 2 + m[0], 40 - cor.height // 2 + m[1]))
        c.alpha_composite(cor, (24 - cor.width // 2, 40 - cor.height // 2))
    b = Image.new('RGBA', (52, 84), (14, 7, 12, 255)); b.paste(c, (2, 2)); return ImageEnhance.Brightness(b).enhance(tinte) if tinte else b
def pon(capa, c, e, giro, x, y):
    g = c.resize((round(c.width * e * 4), round(c.height * e * 4)), 0).rotate(giro, Image.BICUBIC, expand=True); g = g.resize((g.width // 4, g.height // 4), Image.LANCZOS)
    s = Image.new('RGBA', capa.size); n = Image.new('RGBA', g.size, (0, 12, 4, 210)); n.putalpha(g.getchannel('A').point(lambda a: a * 210 // 255)); s.alpha_composite(n, (int(x - g.width / 2) + 5, int(y - g.height / 2) + 9)); capa.alpha_composite(s.filter(ImageFilter.GaussianBlur(5))); capa.alpha_composite(g, (int(x - g.width / 2), int(y - g.height / 2)))
frente = Image.new('RGBA', (N, N)); pon(frente, carta(False, .85), 2.5, 20, 176, 206); pon(frente, carta(True), 2.75, -10, 230, 220)
fondo.save('res/mipmap-xxxhdpi/ic_fondo.png'); frente.save('res/mipmap-xxxhdpi/ic_frente.png')
# el mismo icono, ya recortado, para el aviso de la web y para verlo aquí
todo = fondo.copy(); todo.alpha_composite(frente); r = todo.crop((66, 66, 366, 366)); m = Image.new('L', (1200, 1200)); ImageDraw.Draw(m).rounded_rectangle((0, 0, 1199, 1199), 264, fill=255); r.putalpha(m.resize((300, 300), Image.LANCZOS))
r.resize((224, 224), Image.LANCZOS).save(A + 'ui/icono-app.webp', quality=92); r.save('arte/vista-icono.png')
subprocess.run(['inkscape', '/mnt/D/05 Proyectos/Software-Restaurante/marca/logo-oscuro.svg', '--export-type=png', '-w', '1100', '-o', 'res/drawable-nodpi/logo.png'], check=True, stderr=subprocess.DEVNULL)
