// Shattered Ancient: la tienda completa (objetos vigentes, escalados a este juego). Licencia GPLv3, ver LEEME.md
"use strict";
// fila: id | nombre | icono col,fila | precio de referencia | piezas | atributos | extra | que hace
// atributos: F fuerza, A agilidad, I intelecto, T todo, d dano, hp, mp, ar armadura, as vel. ataque, ms movimiento,
// hr cura por s, mr mana por s, rm resist. magica, ev evasion, ls robo, sa poder magico, sls robo magico, sr tenacidad
const A = (t, cd, ex) => ({ act: Object.assign({ t, cd, mira: "yo" }, ex) });
const AP = (t, cd, r, ex) => A(t, cd, Object.assign({ mira: "punto", r }, ex));
const G = (t, cd, ex) => Object.assign({ uso: true }, A(t, cd, ex));
const PAS = st => ({ s: st });          // pasivas que se guardan como estadistica
const TIENDA = {
// ------------------------------ consumibles
C: [
["portal","Portal","0,19",100,"","",{uso:1},"Canaliza y vuelves a tu fuente, o junto a una torre tuya."],
["claridad","Claridad","4,22",60,"","",{uso:1},"Recupera mana poco a poco. Se corta si te pegan."],
["fatua","Fuego fatuo","3,3",65,"","d2",G("comer",5),"Cura 130 de vida al instante."],
["mango","Mango","0,32",65,"","hr.4",{uso:1},"Da 120 de mana al instante."],
["hierba","Hierba curativa","4,17",90,"","",{uso:1},"Cura poco a poco durante unos segundos."],
["pocion","Pocion","0,23",100,"","",{uso:1},"Cura mucho durante 5 segundos."],
["granada","Granada de sangre","9,5",50,"","hp50",AP("granada",10,100),"La lanzas: dana y frena en la zona."],
["humo","Humo de engano","8,5",50,"","",G("humo",30),"Tu equipo cercano se vuelve invisible unos segundos."],
["polvo","Polvo revelador","9,27",80,"","",G("polvo",15),"Descubre a los invisibles a tu alrededor."],
["centinela","Centinela","1,32",0,"","",G("guarda",1,{mira:"punto",r:70,clase:"obs"}),"Da vision a tu equipo durante 3 minutos."],
["centry","Centry","2,32",50,"","",G("guarda",1,{mira:"punto",r:70,clase:"cen"}),"Descubre invisibles y centinelas rivales."],
["botella","Botella","1,25",675,"","",A("botella",6,{cargas:3}),"Tiene 3 tragos de vida y mana. Se rellena en tu fuente."],
["gota","Gotas magicas","3,32",225,"","mr.6",PAS({gota:22}),"Frena parte del dano de habilidades."],
["esquirla","Esquirla de Aghanim","9,29",1400,"","",G("consumir",1,{da:{cdr:.08,poder:.08}}),"Se gasta: menos espera y mas poder para siempre."],
],
// ------------------------------ atributos
A: [
["rama","Rama de hierro","1,4",55,"","T1",{},""],
["guantelete","Guanteletes de fuerza","5,8",140,"","F3",{},""],
["zapatillas","Zapatillas agiles","4,32",140,"","A3",{},""],
["manto_i","Manto sabio","5,32",140,"","I3",{},""],
["diadema_c","Aro sencillo","6,32",155,"","T2",{},""],
["cinturon","Cinturon de fuerza","7,32",450,"","F6",{},""],
["banda","Banda elfica","8,32",450,"","A6",{},""],
["tunica","Tunica de mago","9,32",450,"","I6",{},""],
["corona","Corona","12,3",450,"","T4",{},""],
["ogro","Hacha de ogro","9,7",1000,"","F10",{},""],
["presteza","Hoja de presteza","2,7",1000,"","A10",{},""],
["varita","Baston de mago","0,13",1000,"","I10",{},""],
["tiara","Diadema","10,32",1000,"","T6",{},""],
["fantasma","Cetro fantasmal","5,13",1500,"","T5",A("fantasma",22),"Te vuelves fantasma: los golpes te atraviesan, la magia te pega mas."],
],
// ------------------------------ armas y armadura
E: [
["hacha_l","Hacha de lenador","11,9",100,"","",PAS({lena:12}),"Pegas mas a tropas y monstruos."],
["aro_p","Anillo protector","9,14",175,"","ar2",{},""],
["filos","Hojas de ataque","4,7",450,"","d9",{},""],
["gelido","Orbe helado","9,17",300,"","",PAS({frio:.15}),"Tus golpes frenan."],
["orbe_c","Orbe corrosivo","13,19",300,"","",PAS({corroe:2}),"Tus golpes bajan la armadura."],
["orbe_v","Orbe venenoso","11,32",350,"","",PAS({veneno:8}),"Tus golpes envenenan."],
["guante","Guantes","2,6",450,"","as20",{},""],
["malla","Cota de malla","2,11",500,"","ar4",{},""],
["vara","Vara larga","11,6",900,"","d10",{},""],
["malla_p","Cota de placas","3,11",950,"","ar7",{},""],
["punos","Punos relampago","12,32",1000,"","as35",{},""],
["casco_h","Yelmo de hierro","11,3",975,"","ar4 hr4",{},""],
["espada","Espada ancha","0,7",1000,"","d15",{},""],
["espadon","Espadon","8,7",1350,"","d20",{},""],
["mitril","Martillo mitril","6,9",1600,"","d24",{},""],
],
// ------------------------------ varios
V: [
["aro_r","Anillo de cura","3,14",175,"","hr1.3",{},""],
["mascara_s","Mascara de sabio","13,32",175,"","mr.7",{},""],
["cordon","Cordon de viento","8,9",225,"","ms20",{},""],
["palo","Palo magico","4,9",200,"","",A("cargas",17),"Junta cargas cuando un rival cercano usa poderes; al usarlo curan."],
["gorro","Gorro peludo","1,38",250,"","hp125",{},""],
["sombrero","Sombrero de mago","0,38",250,"","mp125",{},""],
["botas","Botas","2,16",500,"","ms45",{},""],
["mascara_v","Mascara vudu","15,32",650,"","sls15",{},""],
["capa","Capa","0,33",900,"","rm18",{},""],
["chal","Chal","1,33",450,"","rm10",{},""],
["sombraA","Amuleto sombrio","2,33",900,"","",A("velo",18,{radio:90}),"Vuelve invisible a un aliado (o a ti) un momento."],
["mascara","Mascara morbida","3,33",900,"","ls18",{},""],
["piedra_a","Piedra abismal","12,1",900,"","",PAS({cdr:.06}),"Tus poderes llegan mas lejos: esperas un poco menos."],
["gema","Gema de la verdad","1,26",900,"","",PAS({gema:1}),"Descubres invisibles y centinelas cercanos."],
["daga","Daga de salto","2,9",2250,"","",AP("salto",15,95),"Saltas al instante. No sirve si te acaban de pegar."],
],
// ------------------------------ tienda secreta
S: [
["amuleto","Anillo de salud","0,14",700,"","hr4.5",{},""],
["anillo","Piedra del vacio","4,33",700,"","mr1.8",{},""],
["escudo","Potenciador vital","4,26",1000,"","hp250",{},""],
["runa","Potenciador de energia","12,26",800,"","mp250",{},""],
["potenciador","Potenciador","9,26",1200,"","hp175 mp175",{},""],
["talisman","Talisman de evasion","5,33",1300,"","ev15",{},""],
["coraza_p","Placas de acero","4,11",1400,"","ar10",{},""],
["tarrasca","Anillo de tarrasca","1,14",1700,"","hr12",{},""],
["selene","Tiara lunar","6,33",1700,"","mr5",{},""],
["hiper","Hiperpiedra","13,26",2000,"","as60",{},""],
["filo","Filo demoniaco","12,7",2200,"","d40",{},""],
["aguila","Canto del aguila","12,9",2800,"","A25",{},""],
["reaver","Saqueador","3,8",2800,"","F25",{},""],
["mistico","Baston mistico","2,13",2800,"","I25",{},""],
["orbe","Orbe definitivo","5,1",2800,"","T15",{},""],
["reliquia","Reliquia sagrada","0,3",3400,"","d55",{},""],
],
// ------------------------------ accesorios
M: [
["bendita","Varita magica","3,13",460,"palo rama rama","T3",A("cargas",15),"Junta cargas cuando un rival cercano usa poderes; al usarlo curan."],
["brazal","Brazal","3,30",505,"diadema_c guantelete","F5 A2 I2 hr.8 hp50",{},""],
["munequera","Munequera espectral","7,33",505,"diadema_c zapatillas","A5 F2 I2 as10 ar1.8",{},""],
["talisman_n","Talisman nulo","8,33",505,"diadema_c manto_i","I5 F2 A2 mp60 mr1",{},""],
["poder","Botas de poder","9,33",1400,"botas guante cinturon","F10 as25 ms45",{},"Las botas que se ajustan a tu heroe."],
["alma","Anillo de alma","4,14",805,"aro_p guantelete guantelete","F6 ar2",A("alma",25),"Cambias vida por mana."],
["corrosion","Orbe de corrosion","10,33",880,"gelido orbe_c zapatillas zapatillas","A7",PAS({frio:.12,corroe:3}),"Tus golpes frenan y corroen."],
["honda","Honda de sangre","3,4",925,"mascara_s manto_i manto_i granada","hp100 mr1.3 I8",AP("granada",30,120,{fuerte:2}),"Lanzas una granada potente."],
["fase","Botas de fase","11,33",1450,"botas malla filos","d15 ar4 ms45",A("fase",8),"Corres mucho mas unos segundos."],
["halcon","Hoja del halcon","4,6",1125,"filos gorro mascara_s","hp200 mr1.8 d14",{},""],
["pers","Perseverancia","6,29",1400,"amuleto anillo","hr5.5 mr2.3",{},""],
["olvido","Baston del olvido","4,13",1625,"punos tunica mascara_s","I10 as35 mr1.3",{},""],
["veloces","Botas de viaje","0,12",2500,"botas","ms90",{},"Las botas mas rapidas."],
["locura","Mascara de la locura","12,33",1800,"mascara vara","d15 as10 ls22",A("locura",16),"Atacas muchisimo mas rapido, pero pierdes armadura y poderes."],
["midas","Mano de Midas","5,29",2200,"guante","as40",A("midas",70,{r:70}),"Convierte una tropa o monstruo en oro."],
["luna","Esquirla lunar","13,33",4000,"hiper hiper","as140",G("consumir",1,{da:{cad:.35}}),"Sirve puesta, o se consume para atacar mas rapido para siempre."],
],
// ------------------------------ apoyo
P: [
["basilio","Anillo de basilio","7,14",425,"mascara_s","mr.3",PAS({auraM:1.2}),"Da mana poco a poco a tu equipo cercano."],
["tocado","Tocado curativo","14,33",425,"aro_r","hr.5",PAS({auraV:2.5}),"Cura poco a poco a tu equipo cercano."],
["urna","Urna de sombras","14,15",875,"mascara_s aro_p diadema_c","mr1 T2 ar2",AP("urna",10,100),"Maldicion que quita vida al rival."],
["tranquilas","Botas serenas","15,33",900,"botas cordon aro_r","ms65 hr14",{},"Rapidas y curan mucho."],
["arcanas","Botas arcanas","0,34",1500,"botas basilio sombrero","ms50 mr.3 mp150",A("mana",50,{radio:90}),"Da mana a tu equipo cercano."],
["estandarte","Caliz sanador","3,7",1775,"tocado malla","ar5",A("curar",50,{radio:110}),"Cura de golpe a tu equipo cercano."],
["esencia","Destilador de esencia","6,30",1775,"urna malla sombrero","mr1.5 T3 ar6 mp150",AP("urna",10,110),"Maldicion mas fuerte."],
["tambor","Tambor de guerra","5,3",1625,"tocado cinturon cordon","F8",A("tambor",45,{radio:100}),"Tu equipo ataca y corre mas."],
["impulso","Baston impulso","6,13",2200,"varita gorro","I10 hp175",AP("empuje",19,75),"Te empuja hacia donde apuntes."],
["grebas","Grebas guardianas","1,34",4350,"arcanas estandarte","ms55 ar5 mp150 mr1",A("grebas",45,{radio:110}),"Cura, da mana y limpia a tu equipo cercano."],
["vasija","Vasija de espiritus","2,34",2725,"urna tiara","mr1.8 T10 ar2",AP("vasija",10,110),"Maldicion que se come la vida del rival."],
["portadoras","Botas del abanderado","3,34",4225,"tranquilas tambor tarrasca","F8 ms65 hr18",A("tambor",30,{radio:110,fuerte:1}),"Tambor que hace volar a tu equipo."],
["caduceo","Caduceo","4,34",5400,"impulso filacteria","F8 A8 I20 hp175 hr6 mr3",AP("empuje",19,80),"Empuje y mucho poder."],
["relicario","Relicario sagrado","13,3",2250,"bendita corona","T7",PAS({amp:.15}),"Tus curas y las que recibes rinden mas."],
["capaF","Capa fulgurante","5,34",2150,"sombraA chal","rm20",A("velo",15,{radio:90}),"Vuelve invisible a un aliado y lo protege."],
["pipa","Pipa","0,18",3725,"tarrasca capa chal","hr14 rm20",A("pipa",50,{radio:100}),"Barrera contra magia para tu equipo."],
],
// ------------------------------ magia
G: [
["velo","Velo de discordia","6,34",1700,"mascara_v tunica gorro","hp175 I10 sls18 sa8",AP("velo_d",16,100),"Los rivales de la zona reciben mas dano de poderes."],
["atos","Vara de Atos","12,13",2250,"varita escudo","I15 hp275",AP("atos",18,110),"Enraiza a un rival."],
["eul","Cetro de Eul","7,34",2600,"varita anillo cordon","I10 mr2.5 ms20",AP("tornado",23,90),"Levanta a un rival en un tornado."],
["meteoro","Martillo meteoro","14,9",2750,"kaya corona","F6 A6 I22 sa6",AP("meteoro",24,120),"Cae un meteoro que dana y aturde."],
["sangrienta","Piedra sangrienta","8,34",4700,"velo alma_r","hp625 mp450 I15 sls20",A("sangre",30),"Te curas mucho con tus poderes."],
["red","Cadenas eternas","8,15",4650,"atos potenciador piedra_a","hp450 mp200 I20",AP("red",17,110),"Enraiza a todos los de una zona."],
["viento","Despertar del viento","9,34",6800,"eul mistico","ms25 mr3 I35",A("viento",19),"Te envuelves en viento: nada te toca mientras huyes."],
["estelar","Forja estelar","10,34",6000,"meteoro orbe","F24 A24 I40 sa6",AP("meteoro",24,130,{fuerte:1}),"Meteoro mucho mas fuerte."],
["lente","Lente eterea","7,15",2100,"runa anillo","mp300 mr2.5",PAS({cdr:.05}),"Poderes un poco mas seguidos."],
["filacteria","Filacteria","9,28",2600,"pers tiara","T6 hr5.5 mr2.3",PAS({poder:.12}),"Potencia tus poderes."],
["dagon","Dagon","1,13",3000,"potenciador corona sombrero","T6 hp200 mp350",AP("dagon",26,90),"Rayo que hace mucho dano magico."],
["orquidea","Orquidea","6,16",3275,"olvido espadon","as35 d20 mr2.5 I12",AP("orquidea",18,100),"Silencia a un rival."],
["aghanim","Cetro de Aghanim","11,34",4200,"potenciador varita ogro presteza","T10 hp175 mp175",PAS({agha:1}),"Mejora tu definitiva."],
["crella","Cayado de Crella","12,34",4800,"fantasma alma_r","T6 hp450 mp450",A("fantasma",20,{fuerte:1}),"Te vuelves fantasma y sigues lanzando."],
["octarino","Nucleo octarino","4,28",5100,"alma_r selene","hp450 mp450 mr6",PAS({cdr:.22}),"Tus poderes vuelven antes."],
["espina_s","Espina sangrienta","13,34",6250,"orquidea olvido","I25 as70 mr4 d20",AP("orquidea",15,110,{fuerte:1}),"Silencio que ademas castiga."],
["bendicion","Bendicion de Aghanim","14,34",5800,"aghanim","T10 hp175 mp175",Object.assign(PAS({agha:1}),G("consumir",1,{da:{agha:1,dmg:10,vida:200,mana:200}})),"Se consume: el efecto del cetro queda en ti y libera el hueco."],
["refresco","Orbe revigorizante","15,34",5000,"tarrasca selene","hr14 mr7",A("refrescar",180),"Todos tus poderes vuelven a estar listos."],
["eterea","Hoja eterea","11,7",5200,"orbe fantasma","A25 F25 I25",AP("eterea",20,100),"Vuelve etereo a un rival: la magia le duele mas."],
["vyse","Guadana de Vyse","13,6",5200,"mistico selene","I30 mr8.5",AP("oveja",20,100),"Convierte a un rival en bicho indefenso."],
],
// ------------------------------ defensa
D: [
["broquel","Broquel","0,35",425,"aro_p","",PAS({daAura:2}),"Armadura para tu equipo cercano."],
["paves","Paves","1,35",1250,"sombrero gorro aro_p","ar3 mp175 hp175",AP("barrera",16,110),"Escudo para un aliado."],
["vanguardia","Vanguardia","2,35",1700,"escudo amuleto","hp250 hr4.5",PAS({bloqueo:30}),"Muchas veces bloquea parte del golpe."],
["brazalete","Brazalete de Mordiggian","3,35",2500,"casco_h guante filos","d15 as25 ar6 hr5",A("furia",12,{dmg:35}),"Cambias vida por una furia de ataque."],
["vampiro","Colmillo de Vladimir","4,35",2200,"broquel basilio mascara filos","mr.8",PAS({auraR:.15,daAura:2,auraM:1}),"Robo de vida y armadura para tu equipo."],
["cresta","Medallon solar","2,28",2575,"paves malla cordon","ar7 mp200 hp200",AP("cresta",16,110),"Armadura y velocidad para un aliado."],
["carmesi","Guardia carmesi","4,8",3725,"vanguardia broquel casco_h","hp250 hr9 ar5",A("guardia",40,{radio:110}),"Tu equipo aguanta mucho mas unos segundos."],
["sabatones","Sabatones de Mordiggian","5,35",5950,"fase brazalete","d40 as30 ar10 hr5 ms45",A("furia",12,{dmg:55}),"Botas con la furia del brazalete."],
["devocion","Devocion de Ristul","6,35",3800,"vampiro malla_p mascara_v","mr1",PAS({auraR:.2,daAura:3,auraM:1.5}),"Aura de robo mas fuerte."],
["espinas","Cota espinada","5,11",2350,"espada malla_p","d15 ar7",A("espinas",25),"Devuelve el dano que recibes."],
["dominador","Casco dominador","7,35",2550,"casco_h corona","T6 ar6 hr6",AP("dominar",45,85),"Un monstruo de la jungla pelea para ti."],
["vendas","Vendas consagradas","1,17",2600,"escudo chal corona","rm12 T5 hp250",PAS({gota:35}),"Frena mucho dano magico."],
["alma_r","Refuerzo del alma","8,35",3000,"potenciador escudo runa","hp425 mp425",{},""],
["disco","Disco de eones","5,17",3000,"escudo runa","hp250 mp300 sr75",PAS({eones:1}),"Si te dejan muy herido, te limpia y protege solo."],
["loto","Orbe de loto","0,28",3850,"pers coraza_p runa","ar10 hr6.5 mr4 mp250",AP("loto",15,110),"Limpia y protege de poderes a un aliado."],
["bkb","Vara del Rey Negro","1,8",4050,"mitril ogro","F10 d24",A("bkb",90),"Te vuelves inmune a la magia un momento."],
["shiva","Guardia de hielo","9,35",4500,"coraza_p malla_p piedra_a","ar17",Object.assign(PAS({auraFrio:1}),A("shiva",27)),"Frena a los de cerca y suelta una ola de hielo."],
["linken","Esfera de Linken","10,35",4800,"pers orbe","T17 hr6.5 mr4.3",PAS({linken:1}),"Bloquea un poder dirigido cada tanto."],
["asalto","Coraza de asalto","10,11",5125,"broquel hiper coraza_p","as30 ar10",PAS({aura:1}),"Armadura para los tuyos, menos para el rival."],
["corazon","Corazon de tarrasca","0,4",5300,"reaver tarrasca","F40 hr14",{},"Muchisima vida y cura."],
],
// ------------------------------ armas
W: [
["crystalys","Crystalys","8,6",2000,"espadon filos","d32",PAS({crit:.25}),"A veces golpe critico."],
["aplasta","Aplastacraneos","1,6",2875,"mitril cinturon","d30 F10",PAS({rompe:.2}),"A veces aturde."],
["maelstrom","Maelstrom","10,7",2950,"mitril guante","d25 as25",PAS({rayo:.25,rayoD:60}),"A veces salta un rayo entre rivales."],
["sombraH","Hoja sombria","11,35",3250,"espadon punos sombraA","d25 as35",A("emboscada",25),"Te vuelves invisible; el primer golpe duele mas."],
["dedalo","Dedalo","12,35",5200,"crystalys filo","d88",PAS({crit:.3,critX:.4}),"Criticos enormes."],
["abisal","Hoja abisal","13,35",6150,"aplasta lanza","d35 F30 A15",Object.assign(PAS({rompe:.25}),AP("abismo",35,60)),"Aturde de cerca a quien quieras."],
["mjollnir","Mjollnir","14,35",5500,"maelstrom hiper","d25 as90",Object.assign(PAS({rayo:.3,rayoD:95}),AP("barrera",35,100)),"Rayos al pegar y escudo para un aliado."],
["filo_p","Hoja de plata","15,35",5700,"sombraH filo","d70 as35",A("emboscada",23,{fuerte:1}),"Invisible, y al salir rompe al rival."],
["cazamagos","Cazamagos","0,8",3100,"pers capa filos orbe_v","rm18 hr5.5 mr2.5 d12",PAS({veneno:10}),"Para aguantar y castigar magos."],
["alabarda","Alabarda","2,8",2400,"ogro casco_h","F12 ar4.5 hr4.5",AP("alabarda",15,90),"Desarma a un rival."],
["desolador","Desoladora","0,36",3500,"mitril mitril orbe_c","d55",PAS({corroe:6}),"Rompe armaduras."],
["furia","Furia de batalla","1,36",3900,"pers espada espada hacha_l","d50 hr7.5 mr2.8",PAS({barrido:.45,lena:15}),"De cerca pegas a varios."],
["anulador","Anulador","13,9",4350,"reliquia malla_p","d75 ar10",AP("anular",10,80),"Quita protecciones y frena sin parar."],
["rompecielos","Rompecielos","2,36",6000,"alabarda sange talisman","F35 ar5 hr5 ev25",AP("alabarda",15,100,{fuerte:1}),"Desarme mas largo."],
["manta","Manto de reflejos","1,15",4550,"yasha tiara","F10 A26 I10 as15 ms6",A("reflejos",34),"Te limpia y te esfuma un instante para despistar."],
["resplandor","Resplandor","3,36",4700,"reliquia talisman","d55 ev25",PAS({quema:32}),"Quema a los rivales cercanos."],
["monkey","Vara del Rey Mono","4,36",5000,"filo punos vara","d55 as50",PAS({certero:.75}),"Tus golpes no fallan."],
["satanico","Satanico","5,36",5050,"reaver espadon mascara","F25 d25 ls25",A("satanico",40),"Robo de vida brutal un momento."],
["mariposa","Mariposa","6,36",5000,"aguila talisman vara","A30 ev30 as30 d30",{},"Evasion y velocidad."],
["estoque","Estoque divino","14,7",5600,"reliquia filo","d250 sa25",{},"Dano brutal. Si mueres, lo pierdes."],
],
// ------------------------------ artefactos
R: [
["sange","Sange","7,36",2000,"ogro cinturon","F16",PAS({tenaz:.12}),"Aguante contra controles."],
["yasha","Yasha","8,36",2000,"presteza banda","A16 as15 ms10",{},""],
["kaya","Kaya","9,36",2000,"varita tunica","I16 sa6",{},""],
["lanza","Lanza del dragon","10,6",2000,"presteza cinturon","A15 F10",PAS({largo:14}),"Los heroes a distancia alcanzan mas."],
["sk","Kaya y Sange","10,36",4000,"kaya sange","F16 I16 sa10",PAS({tenaz:.18}),""],
["sangey","Sange y Yasha","11,36",4000,"sange yasha","F16 A16 sr16 as20 ms10",{},""],
["ky","Yasha y Kaya","12,36",4000,"yasha kaya","A16 I16 as20 sa10 ms10",{},""],
["huracan","Lanza huracan","10,9",4550,"impulso lanza","I15 hp200 A20 F15 as100",Object.assign(PAS({largo:18}),AP("huracan",19,90)),"Te apartas del rival y lo apartas de ti."],
["espadaR","Sable del eco","13,36",2700,"ogro espada anillo","d20 F15 mr1.8",PAS({doble:.3}),"A veces golpeas dos veces."],
["difusora","Hoja difusora","14,36",2500,"presteza tunica","A15 I10",Object.assign(PAS({quemaMana:28}),AP("frenar",15,80)),"Quema mana y frena."],
["bruja","Hoja de bruja","15,36",2775,"olvido malla","as40 I12 mr1.5 ar5",PAS({veneno:16}),"Golpes que envenenan."],
["arsenal","Arsenal del experto","5,9",2550,"presteza espada","A10 d15",PAS({reparte:.35}),"A distancia tus golpes saltan a otro rival."],
["arpon","Arpon","0,37",4700,"espadaR lanza","d25 F30 A15 mr2.5",AP("arpon",19,110),"Te acercas y acercas al rival."],
["dispersor","Dispersor","1,37",6100,"difusora aguila","A40 I10",Object.assign(PAS({quemaMana:40}),AP("frenar",15,100,{fuerte:1})),"Quema mana, frena y limpia."],
["parasma","Parasma","2,37",5975,"bruja mistico","I40 as40 ar7 mr1.5",PAS({veneno:34}),"Veneno muy fuerte."],
["hidra","Aliento de hidra","0,9",5900,"arsenal lanza orbe_v","A25 F20 d20",PAS({reparte:.5,veneno:14,largo:14}),"Veneno y golpes que saltan."],
["salto_f","Salto arrollador","3,37",6800,"daga reaver","F25",AP("salto",15,100,{extra:"golpe"}),"Salto que frena a los de la llegada."],
["salto_v","Salto veloz","4,37",6800,"daga aguila","A25 ms40",AP("salto",15,100,{extra:"prisa"}),"Salto y sales corriendo."],
["salto_a","Salto arcano","5,37",6800,"daga mistico","I25",AP("salto",9,120),"Salto mas largo y mas seguido."],
["skadi","Ojo de Skadi","6,26",5900,"orbe orbe gelido","T32",PAS({frio:.4}),"Frena mucho con cada golpe."],
],
};
// pestana -> columnas
const SECCIONES = {
  basicos: [["Consumo", "C"], ["Atributos", "A"], ["Armas", "E"], ["Varios", "V"], ["Secreta", "S"]],
  mejoras: [["Accesorios", "M"], ["Apoyo", "P"], ["Magia", "G"]],
  combate: [["Defensa", "D"], ["Armas", "W"], ["Artefactos", "R"]],
};
const CUANDO = { C: "Para aguantar en la linea.", A: "Pieza temprana y barata; sirve para armar otros.", E: "Pieza para armar objetos de pelea.", V: "Pieza util desde el principio.",
  S: "Pieza cara para los objetos grandes.", M: "Los primeros minutos.", P: "Si juegas apoyando a tu equipo.", G: "Para heroes de poderes.", D: "Si te matan rapido.", W: "Para rematar y hacer dano.", R: "Objeto de mitad y final de partida." };

(function armarTienda() {
  const ref = {};   // precio de referencia de cada uno
  for (const l of Object.values(TIENDA)) for (const f of l) ref[f[0]] = f[3];
  const medio = v => Math.round(v / 10) * 5;       // aqui todo cuesta la mitad
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
  const convertir = txt => {
    const s = {}, mas = (k, v) => s[k] = (s[k] || 0) + v;
    const F = n => { mas("vida", n * 18); mas("regenVida", n * .1); }, Ag = n => { mas("cad", n * .0065); mas("armadura", n * .15); }, In = n => { mas("mana", n * 12); mas("regenMana", n * .07); mas("poder", n * .002); };
    for (const par of txt.split(" ").filter(Boolean)) {
      const k = par.match(/^[a-zA-Z]+/)[0], n = +par.slice(k.length);
      if (k === "F") { F(n); mas("dmg", n * .45); } else if (k === "A") { Ag(n); mas("dmg", n * .55); } else if (k === "I") { In(n); mas("dmg", n * .35); }
      else if (k === "T") { F(n); Ag(n); In(n); mas("dmg", n * .7); }
      else if (k === "d") mas("dmg", n > 100 ? 110 + (n - 100) * .3 : n);
      else if (k === "hp") mas("vida", n); else if (k === "mp") mas("mana", n * .65); else if (k === "ar") mas("armadura", n);
      else if (k === "as") mas("cad", n * .0058); else if (k === "ms") mas("vel", n * .22); else if (k === "hr") mas("regenVida", n); else if (k === "mr") mas("regenMana", n * 1.6);
      else if (k === "rm") mas("resmag", n / 100); else if (k === "ev") mas("evasion", n / 100); else if (k === "ls") mas("robo", n * .0065);
      else if (k === "sa") mas("poder", n / 100); else if (k === "sls") mas("robom", n / 100); else if (k === "sr") mas("tenaz", n * .0035);
    }
    for (const k in s) s[k] = ["vida", "mana", "dmg", "vel"].includes(k) ? Math.round(s[k]) : ["regenVida", "regenMana", "armadura"].includes(k) ? r1(s[k]) : r2(s[k]);
    for (const k in s) if (!s[k]) delete s[k];
    return s;
  };
  const libres = [];
  for (const [cat, lista] of Object.entries(TIENDA)) for (const [id, n, ic, precio, de, atr, extra, que] of lista) {
    const st = convertir(atr);
    for (const [k, v] of Object.entries(extra.s || {})) st[k] = r2((st[k] || 0) + v);
    const o = { n, ic: ic.replace("x", "").split(",").map(Number), precio: medio(precio), st, cat };
    if (extra.uso) o.uso = true;
    if (extra.act) o.act = extra.act;
    if (de) { o.de = de.split(" "); o.receta = Math.max(0, medio(precio) - o.de.reduce((a, c) => a + medio(ref[c]), 0)); o.precio = 0; }
    OBJETOS[id] = o;
    DETALLE[id] = [que || (o.de ? "Une sus piezas en un solo hueco." : "Mejora tus estadisticas."), CUANDO[cat]];
  }
  for (const [pestana, cols] of Object.entries(SECCIONES))
    COLUMNAS[pestana] = cols.map(([nombre, cat]) => [nombre, pestana === "basicos" ? 2 : 4, TIENDA[cat].map(f => f[0]).sort((a, b) => precioTotal(a) - precioTotal(b))]);
})();

// ------------------------------------------------------------ guia y compras de los bots, por tipo de heroe
const RUTAS = {
  warrior: [["botas", "hierba"], ["brazal", "vanguardia"], ["fase", "espinas", "bkb"], ["corazon", "asalto"]],
  mage: [["botas", "claridad"], ["arcanas", "bendita"], ["atos", "aghanim", "eul"], ["vyse", "octarino"]],
  rogue: [["botas", "hierba"], ["munequera", "poder"], ["desolador", "sombraH", "bkb"], ["dedalo", "mariposa"]],
  huntress: [["botas", "hierba"], ["munequera", "poder"], ["maelstrom", "yasha", "lanza"], ["mjollnir", "mariposa", "monkey"]],
  duelist: [["botas", "pocion"], ["fase", "brazal"], ["aplasta", "sangey", "bkb"], ["satanico", "abisal"]],
  cleric: [["botas", "claridad"], ["tranquilas", "bendita"], ["estandarte", "capaF", "pipa"], ["grebas", "vyse"]],
};
const PARECIDOS = Object.assign({ carnicero: "warrior", espadachin: "duelist", sombra: "rogue", rey: "warrior", verdugo: "warrior", hechicera: "cleric", rompetierra: "duelist", tirador: "huntress", liche: "mage", pugna: "mage", arcanista: "mage" }, PARECIDO3);
for (const k in GUIA) delete GUIA[k];
Object.assign(GUIA, RUTAS);
for (const [nuevo, como] of Object.entries(PARECIDOS)) GUIA[nuevo] = RUTAS[como];
for (const cls in GUIA) COMPRAS[cls] = GUIA[cls].flat().filter(id => !OBJETOS[id].uso || id === "pocion" || id === "hierba");
SEGUN.length = 0;
SEGUN.push(["Te aturden o frenan", ["bkb", "disco"]], ["Te matan con magia", ["capa", "pipa"]], ["Te matan a golpes", ["espinas", "shiva"]], ["El rival se escapa", ["atos", "skadi"]], ["El rival esquiva", ["monkey"]], ["Hay invisibles", ["centry", "gema"]]);

// ------------------------------------------------------------ usos nuevos
const equipoCerca = (h, r, f) => { for (const c of J.heroes) if (c.team === h.team && vivo(c) && dist(h, c) < r) { f(c); emit({ e: "cura", id: c.id }); } };
const prisa = (c, v, t) => { c.prisa = Math.max(v, c.tPrisa > 0 ? c.prisa : 0); c.tPrisa = Math.max(t, c.tPrisa || 0); };
const librar = c => { c.stun = c.raiz = c.tFreno = c.tDesarme = c.tMudo = c.tOveja = c.tCorroe = c.tVelo = 0; c.ven = null; };
Object.assign(USOS2, {
  comer: h => { if (h.hp >= h.max) return false; curar(h, h, 130); return h; },
  botella: (h, a) => {
    const x = h.inv.find(x => x && x.id === "botella");
    if (x.c === undefined) x.c = 3;
    if (!x.c || (h.hp >= h.max && h.mana >= h.maxMana)) { avisar(x.c ? "Ya estas lleno" : "La botella esta vacia", h); return false; }
    x.c--; curar(h, h, 110); h.mana = Math.min(h.maxMana, h.mana + 70); return h;
  },
  granada: (h, a, o, p, dx, dy) => { const q = puntoEn(h, p, a.r, dx, dy), k = a.fuerte || 1; for (const e of rivalesEn(h, q, 34)) { frenar(e, .3, 2); magico(h, e, 60 * k); } emit({ e: "onda", x: q.x, y: q.y, r: 34, c: "#ff4050" }); return q; },
  humo: h => { equipoCerca(h, 90, c => { c.tInv = 8; chispas(c.x, c.y - 8, "#b0b0c0", 10); }); return h; },
  polvo: h => { const g = ponerGuarda(h, "cen", h.x, h.y); g.dura = 10; g.hp = 9; return h; },
  consumir: (h, a) => {
    if (a.da.cdr) h.tomada = 1;   // la esquirla solo una vez por heroe
    const P = h.perm = h.perm || {};
    for (const [k, v] of Object.entries(a.da)) P[k] = k === "agha" ? 1 : (P[k] || 0) + v;
    recalcular(h); avisar("Mejora permanente", h); return h;
  },
  tambor: (h, a) => { equipoCerca(h, a.radio, c => { prisa(c, a.fuerte ? .6 : .4, 6); if (a.fuerte) c.raiz = c.tFreno = 0; }); emit({ e: "onda", x: h.x, y: h.y, r: a.radio, c: "#ffd060" }); return h; },
  barrera: (h, a, o, p) => { const c = aliadoEn(h, p, a.r); c.escudo = Math.max(c.escudo || 0, 250); c.tEscudo = 8; return c; },
  guardia: (h, a) => { equipoCerca(h, a.radio, c => { c.tGuardia = 7; c.guardia = .3; }); emit({ e: "onda", x: h.x, y: h.y, r: a.radio, c: "#ff6060" }); return h; },
  furia: (h, a) => { if (h.hp <= 180) return false; h.hp -= 120; h.tBrio = 8; h.brio = a.dmg; prisa(h, .25, 8); return h; },
  anular: (h, a, o) => { if (!inmune(o)) { o.escudo = o.tInv = o.tEtereo = o.tBrio = o.tPrisa = 0; o.tMudo = 2; frenar(o, .5, 4); } return o; },
  vasija: (h, a, o) => { o.ven = { t: 7, acum: 0, dps: 25 + o.max * .025, de: h }; return o; },
  arpon: (h, a, o) => { const dx = o.x - h.x || h.dir, dy = o.y - h.y; if (!inmune(o)) moverRecto(o, -dx, -dy, 6); moverRecto(h, dx, dy, 8); h.orden = {}; return o; },
  viento: h => { librar(h); h.tEtereo = h.tDesarme = 2.5; h.tInvul = 2.5; prisa(h, .6, 3); return h; },
  reflejos: h => { librar(h); h.tInv = 2.5; chispas(h.x, h.y - 8, "#80c0ff", 24); return h; },
});
CONTRA2.push("anular", "vasija", "arpon");
Object.assign(BOT_USA, {
  comer: h => h.hp < h.max * .35, botella: h => h.hp < h.max * .6 || h.mana < h.maxMana * .4, granada: rivalCerca, humo: () => false, polvo: () => false, consumir: () => true,
  tambor: (h, r) => r && dist(h, r) < 90, barrera: (h, r) => r && h.hp < h.max * .6, guardia: (h, r) => r && h.hp < h.max * .6,
  furia: (h, r) => r && h.hp > h.max * .6 && dist(h, r) < h.rango + 30, anular: rivalCerca, vasija: rivalCerca, arpon: () => false, viento: h => h.huye, reflejos: (h, r) => r && h.hp < h.max * .4,
});
