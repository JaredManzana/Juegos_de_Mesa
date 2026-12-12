# Recorta los sprites de Pixel Dungeon (GPLv3) a una sola hoja para el juego.
# Uso: python3 hoja.py [prueba]
import sys, json
from PIL import Image, ImageDraw
import os
A = os.environ.get("ASSETS", "assets") + "/"  # carpeta de assets de Warped / Shattered Pixel Dungeon
# clave: (archivo, ancho, alto, fila_y)
U = {
 "peon_b":("traveller_farmer",12,15,0), "espada_b":("rm_guards",12,15,16), "arco_b":("huntress",12,15,45), "mago_b":("mage",12,15,30),
 "pesado_b":("golem",17,19,0), "maquina_b":("dm200",21,18,0), "ave_b":("eagle",16,14,0),
 "paladin":("warrior",12,15,75), "archimaga":("mage",12,15,75), "capitana":("duelist",12,15,75),
 "peon_m":("gnoll_sapper",12,15,0), "hacha_m":("gnoll_guard",12,16,0), "arco_m":("gnoll_archer",12,15,0), "chaman_m":("shaman",12,15,0),
 "pesado_m":("brute",12,16,0), "lobo_m":("great_wolf",16,16,0), "bestia_m":("bison",16,16,0), "ave_m":("vulture",16,16,0),
 "caudillo":("brute",12,16,16), "vidente":("gnoll_geomancer",12,15,0), "desollador":("ripper",15,14,0),
 "peon_c":("thief",12,13,13), "hueso_c":("skeleton",12,15,0), "gul_c":("ghoul",12,14,0), "brujo_c":("warlock",12,15,0), "nigro_c":("necromancer",16,16,0),
 "pesado_c":("mummy",12,16,0), "maquina_c":("giant_scorpio",16,16,0), "ave_c":("bat",15,15,0),
 "senorhueso":("guard_v2",12,16,0), "condesa":("succubus",12,15,0), "verdugo":("tengu",14,16,0),
 "peon_s":("fairy",15,15,0), "guarda_s":("dewprotector",12,15,0), "arco_s":("rogue",12,15,45), "druida_s":("crystal_guardian",12,15,16),
 "pesado_s":("elder_yeti",16,16,0), "maquina_s":("spinner",16,16,0), "ave_s":("spirit_hawk",16,12,0),
 "centinela":("huntress",12,15,90), "anciano":("oni",15,14,0), "sombra":("rogue",12,15,75), "errante":("cleric",12,15,75), "monje":("monk",15,14,0),
 "rata":("rat",16,15,0), "limo":("slime",14,12,0), "cangrejo":("crab",16,16,0), "serpiente":("snake",12,11,0), "lobo":("wolf_brown",16,16,0),
 "arana":("spinner",16,16,16), "escorpion":("scorpio",17,17,0), "yeti":("yeti",16,16,0), "rey_cangrejo":("crabking",16,16,0), "demonio":("ice_demon_lord",20,20,0),
 "tendero":("shopkeeper",14,14,0), "tabernero":("rm_town_townsfolk_innkeeper",16,16,0), "capataz":("rm_town_townsfolk_mercenary",16,16,0),
 "merc_diablo":("imp",12,14,0), "merc_toro":("minotaur",12,16,0), "merc_maquina":("dm100",16,14,0), "oveja":("sheep",16,15,0),
}
def cargar(n): return Image.open(A+"sprites/"+n+".png").convert("RGBA")
def cuadro(im,w,h,y,i):
    x=i*w
    c=Image.new("RGBA",(w,h))
    if x<im.width and y<im.height: c.paste(im.crop((x,y,min(x+w,im.width),min(y+h,im.height))),(0,0))
    return c
if len(sys.argv)>1:
    out=Image.new("RGBA",(2*16*62, (len(U)+1)//2*66),(70,95,70,255)); d=ImageDraw.Draw(out)
    for k,(n,(f,w,h,y)) in enumerate(U.items()):
        ox,oy=(k%2)*16*62,(k//2)*66
        im=cargar(f)
        for i in range(16):
            c=cuadro(im,w,h,y,i); out.alpha_composite(c.resize((w*3,h*3),0),(ox+i*62,oy+2))
            d.text((ox+i*62,oy+52),str(i),fill="white")
        d.text((ox+20,oy+52),n,fill="yellow")
    out.save(sys.argv[1]); sys.exit()

# cuadros: 2 quieto, 4 andar, 3 atacar
HEROE=("0 1","2 3 4 5","13 14 15"); GNOLL=("0 1","4 5 6 7","2 3 1"); COMUN=("0 1","2 3 4 5","6 7 8")
F = {"peon_b":("0 1","4 5 6 7","9 10 11"),"espada_b":("0 1","2 3 4 5","9 10 11"),
 "arco_b":HEROE,"mago_b":HEROE,"paladin":HEROE,"archimaga":HEROE,"capitana":HEROE,"arco_s":HEROE,"sombra":HEROE,"centinela":HEROE,"errante":HEROE,
 "peon_m":GNOLL,"hacha_m":GNOLL,"arco_m":GNOLL,"chaman_m":GNOLL,"vidente":GNOLL,"pesado_m":GNOLL,"caudillo":GNOLL,"serpiente":GNOLL,
 "lobo_m":("0 1","4 5 6 5","2 3 1"),"lobo":("0 1","4 5 6 5","2 3 1"),"bestia_m":("0 0","1 2 3 4","5 6 7"),"ave_m":("0 1","0 1 2 1","5 6 0"),
 "ave_b":("0 2","0 1 2 3","1 3 4"),"ave_c":("0 1","0 1 2 3","1 2 0"),"ave_s":("0 1","0 1 2 3","1 3 0"),
 "desollador":("0 1","2 3 4 5","9 10 11"),"peon_c":("0 1","2 3 2 3","10 11 12"),"hueso_c":("0 0","4 5 6 7","14 15 9"),
 "brujo_c":("0 1","2 3 4 5","6 7 1"),"pesado_c":("0 1","2 3 4 5","7 8 9"),"maquina_c":("0 1","2 3 4 5","5 6 7"),
 "senorhueso":("0 1","2 3 4 5","6 7 8"),"verdugo":("0 1","6 7 8 1","6 7 8"),"peon_s":("0 1","2 3 4 5","1 2 3"),
 "pesado_s":("0 1","2 3 1 0","2 3 4"),"yeti":("0 1","2 3 1 0","2 3 4"),"maquina_s":("0 1","2 3 4 5","1 3 5"),"arana":("0 1","2 3 4 5","1 3 5"),
 "anciano":("0 1","2 3 4 5","5 6 7"),"monje":("0 1","2 3 4 5","3 4 6"),"rata":("0 1","4 5 6 5","7 8 9"),"limo":("0 1","2 3 4 5","3 4 5"),
 "cangrejo":("0 1","2 3 4 5","8 9 10"),"escorpion":("0 1","2 3 4 5","4 5 6"),"rey_cangrejo":("0 1","2 3 4 5","7 8 9"),
 "demonio":("0 1","2 3 4 5","6 8 7"),"tendero":("0 1","0 1 0 1","0 1 0"),"tabernero":("0 1","2 3 4 5","2 3 4"),"capataz":("0 1","2 3 4 5","2 3 4"),
 "merc_diablo":("0 1","2 3 4 0","1 3 4"),"merc_toro":("0 1","2 3 1 0","4 5 6"),"oveja":("0 1","0 1 2 3","1 2 3"),
}
C=24
hoja=Image.new("RGBA",(9*C,len(U)*C)); meta={}
for r,(n,(f,w,h,y)) in enumerate(U.items()):
    im=cargar(f); ids=" ".join(F.get(n,COMUN)).split()
    for k,i in enumerate(ids):
        c=cuadro(im,w,h,y,int(i))
        hoja.alpha_composite(c,(k*C+(C-w)//2, r*C+C-1-h))   # apoyado abajo y centrado, con margen
    meta[n]=[r,w,h]
hoja.save("../img/unidades.png")
open("../sprites.js","w").write("// generado por herramientas/hoja.py: fila, ancho y alto de cada sprite\nconst SPRITES="+json.dumps(meta,separators=(",",":"))+";\n")
# objetos y arboles
cargar("items").save("../img/objetos.png")
d=Image.open(A+"environment/overworld_dress.png").convert("RGBA"); d.crop((0,32,256,160)).save("../img/deco.png")
