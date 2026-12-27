# Genera las voces grabadas (web/voz-*.mp3) y sus datos (web/voz-datos.js).
# Necesita: espeak-ng, ffmpeg, mbrola y los paquetes mbrola-<voz> de cada voz de VOCES.
import os,pathlib
RAIZ=pathlib.Path(__file__).resolve().parent.parent; TRABAJO=RAIZ/"herramientas"/"trabajo"
TRABAJO.mkdir(exist_ok=True); os.chdir(TRABAJO)
import subprocess,wave,json
from concurrent.futures import ThreadPoolExecutor
K="empezar seguir linea lineaok bingo bingook mal fin".split()
I={ # cifras del 0 al 9 y frases, en el orden de K
"es":("cero uno dos tres cuatro cinco seis siete ocho nueve",["Empezamos.","Seguimos.","¡Han cantado línea! Paramos para comprobar.","Línea correcta. ¡Seguimos para bingo!","¡Han cantado bingo! Paramos para comprobar.","¡Bingo correcto! Enhorabuena.","No es correcto. Seguimos jugando.","Ya han salido los noventa números."]),
"en":("zero one two three four five six seven eight nine",["Let's start.","Let's continue.","Someone has called line! Let's check it.","The line is correct. Now we play for bingo!","Someone has called bingo! Let's check it.","The bingo is correct! Congratulations.","That is not correct. We keep playing.","All ninety numbers have been called."]),
"fr":("zéro un deux trois quatre cinq six sept huit neuf",["On commence.","On continue.","Quelqu'un a crié ligne ! On vérifie.","La ligne est bonne. On continue pour le bingo !","Quelqu'un a crié bingo ! On vérifie.","Le bingo est bon ! Félicitations.","Ce n'est pas bon. On continue.","Les quatre-vingt-dix numéros sont sortis."]),
"de":("null eins zwei drei vier fünf sechs sieben acht neun",["Wir fangen an.","Es geht weiter.","Jemand hat eine Linie! Wir prüfen sie.","Die Linie stimmt. Weiter geht es bis zum Bingo!","Jemand hat Bingo! Wir prüfen es.","Das Bingo stimmt! Herzlichen Glückwunsch.","Das stimmt nicht. Wir spielen weiter.","Alle neunzig Zahlen wurden gezogen."]),
"it":("zero uno due tre quattro cinque sei sette otto nove",["Cominciamo.","Continuiamo.","Hanno fatto linea! Controlliamo.","La linea è giusta. Si continua per il bingo!","Hanno fatto bingo! Controlliamo.","Il bingo è giusto! Complimenti.","Non è giusto. Continuiamo a giocare.","Sono usciti tutti i novanta numeri."]),
"pt":("zero um dois três quatro cinco seis sete oito nove",["Vamos começar.","Vamos continuar.","Alguém fez linha! Vamos conferir.","A linha está certa. Continuamos para o bingo!","Alguém fez bingo! Vamos conferir.","O bingo está certo! Parabéns.","Não está certo. Continuamos a jogar.","Já saíram os noventa números."])}
def frases(l):
    D=I[l][0].split(); r={str(n):(str(n) if n<10 else f"{n}; {D[n//10]}, {D[n%10]}.") for n in range(1,91)}
    r.update(zip(K,I[l][1])); return r
FS={l:frases(l) for l in I}; F=FS["es"]
# Motes de las bolas, de la migración que los carga: solo en las voces españolas, en su propia grabación.
import re
MOTES=re.findall(r'^    \(\d+, "(.+)"\),$',(RAIZ/"api/migraciones/versions/0007_motes.py").read_text(),re.M)
FM={f"m{i}":f"¡{m[0].upper()+m[1:]}!" for i,m in enumerate(MOTES)}
E={"e/":"e","o/":"o"}
# id, nombre, tono, símbolos que cambian respecto a la voz es2
VOCES=[("es2","Hombre 1",1,{}),("es3","Mujer",1.75,{"tS":"H","x":"j","T":"z","L":"Y","w":"u","rr":"R","J":"N"}),("es1","Hombre 2",1,{}),
 ("es4","Hombre 3",1,{"w":"u"}),("mx1","Mexicano 1",1,{"T":"s","L":"jj"}),("mx2","Mexicano 2",1,{"T":"s","L":"j","J":"ny"}),("robot","Robot",1,None)]
VOCES=[v+("es",) for v in VOCES]+[(v,n,1,m,l) for v,n,l,m in [("en1","Hombre (Reino Unido)","en",{}),("us1","Mujer (EE. UU.)","en",{}),("us2","Hombre (EE. UU.)","en",{}),("fr4","Mujer","fr",{}),("fr1","Hombre","fr",{}),("de7","Mujer","de",{}),("de6","Hombre","de",{}),("it4","Mujer","it",{"i/":"i","ss":"s"}),("it3","Hombre","it",{"i/":"i","ss":"s"}),("pt1","Mujer (Portugal)","pt",{"oo":"o"}),("br3","Hombre (Brasil)","pt",{})]]
def una(a):
    (v,_,f,m,lang),k=a; F=FS[lang]|FM; w=f"v/{v}_{k}.wav"
    if m is None: subprocess.run(["espeak-ng","-v","es","-s","135","-w",w,F[k]],check=True); return
    p=subprocess.run(["espeak-ng","-v","mb-es2" if lang=="es" else "mb-"+v,"-s","125","-q","--pho",F[k]],check=True,capture_output=True,text=True).stdout
    L=[]
    for l in p.split("\n"):
        c,*r=l.split("\t"); c=E.get(c,c) if lang=="es" else c; c=m.get(c,c)
        if lang=="es" and c=="s" and L and L[-1].startswith("s\t"): continue
        previo=L[-1].split("\t")[0] if L else ""
        if v=="es3" and c==previo and c in ("a","o"): continue
        if v=="es3" and (previo,c)==("s","j"): L.append("_\t25")
        if lang=="it" and c=="_" and previo=="j": L[-1]="i"+L[-1][1:]
        if v=="br3" and previo=="z" and c in ("l","b","n"): L[-1]="s"+L[-1][1:]; L.append("_\t15")
        L.append("\t".join([c]+r))
    if lang=="it":
        import re
        L=re.sub(r"(?m)^j(\t.*\n+_)",r"i\1","\n".join(L)).split("\n")
    e=subprocess.run(["mbrola","-e","-f",str(f),f"/usr/share/mbrola/{v}/{v}","-",w],input="\n".join(L)+"\n",check=True,capture_output=True,text=True)
    if "unknown" in e.stderr: print("SONIDO PERDIDO",v,k,e.stderr[:120])
os.makedirs("v",exist_ok=True)
with ThreadPoolExecutor(8) as x: list(x.map(una,[(v,k) for v in VOCES for k in [*F,*(FM if v[4]=="es" else [])]]))
def montar(a):
    v,claves,fichero=a; t=0; pos={}; o=wave.open(f"v/{fichero}.wav","wb")
    for k in claves:
        w=wave.open(f"v/{v}_{k}.wav"); r=w.getframerate()
        if t==0: o.setnchannels(1); o.setsampwidth(2); o.setframerate(r)
        d=w.readframes(10**9); n=len(d)//2; pos[k]=[round(t,2),round(n/r+.12,2)]; sil=int(r*.25); o.writeframes(d+b"\0\0"*sil); t+=(n+sil)/r
    o.close(); subprocess.run(["ffmpeg","-y","-loglevel","error","-i",f"v/{fichero}.wav","-af","loudnorm=I=-14:TP=-1","-ar","22050","-ac","1","-b:a","40k",str(RAIZ/"web"/f"voz-{fichero}.mp3")],check=True); return v,pos
with ThreadPoolExecutor(8) as x: POS=dict(x.map(montar,[(v[0],F,v[0]) for v in VOCES]))
with ThreadPoolExecutor(8) as x: PM=dict(x.map(montar,[(v[0],FM,"motes-"+v[0]) for v in VOCES if v[4]=="es"]))
PM={v:{m.lower():p[f"m{i}"] for i,m in enumerate(MOTES)} for v,p in PM.items()}
j=lambda o:json.dumps(o,ensure_ascii=False,separators=(",",":"))
(RAIZ/"web"/"voz-datos.js").write_text("// Lo genera herramientas/generar.py: no se edita a mano.\n"
 f"const FRASES={j(FS)},\nPOS={j(POS)},\nPOS_MOTES={j(PM)},\nVOCES={j([[v[0],v[1],v[4]] for v in VOCES])};\n// ===== FIN DEL ARCHIVO web/voz-datos.js =====\n")
# ===== FIN DEL ARCHIVO herramientas/generar.py =====
