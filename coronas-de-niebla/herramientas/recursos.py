# Mete imagenes y sonidos dentro de recursos.js para que el juego abra con doble clic (sin servidor).
import base64, glob, os, json
raiz = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
def uri(ruta, tipo): return "data:%s;base64,%s" % (tipo, base64.b64encode(open(ruta, "rb").read()).decode())
img = {os.path.basename(f)[:-4]: uri(f, "image/png") for f in sorted(glob.glob(raiz + "/img/*.png"))}
son = {os.path.basename(f)[:-4]: uri(f, "audio/mpeg") for f in sorted(glob.glob(raiz + "/sonidos/*.mp3"))}
open(raiz + "/recursos.js", "w").write("// generado por herramientas/recursos.py\nconst RECURSOS=" + json.dumps({"img": img, "son": son}) + ";\n")
