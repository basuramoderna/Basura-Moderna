# Sonidos de las interfaces 18.0, sintetizados desde cero (mono, 22 050 Hz). Uso: python3 herramientas/sintetizar_sonidos.py assets/sonidos
import numpy as np, subprocess, sys, os, wave
R = 22050
rng = np.random.default_rng(18)
t = lambda d: np.arange(int(R * d)) / R
def env(n, a=.002, d=.1, curva=4):
    x = np.arange(n) / R
    e = np.minimum(1, x / max(a, 1e-4)) * np.exp(-np.maximum(0, x - a) / max(d, 1e-4) * curva / 4)
    return e
def ruido(d): return rng.uniform(-1, 1, int(R * d))
def filtro_bajo(x, fc):
    a = np.exp(-2 * np.pi * fc / R); y = np.zeros_like(x); v = 0.0
    for i, s in enumerate(x): v = (1 - a) * s + a * v; y[i] = v
    return y
def filtro_alto(x, fc): return x - filtro_bajo(x, fc)
def banda(x, f1, f2): return filtro_alto(filtro_bajo(x, f2), f1)
def seno(f, d, fase=0): return np.sin(2 * np.pi * np.cumsum(np.full(int(R * d), f) if np.isscalar(f) else f) / R + fase)
def mezclar(*partes):
    n = max(len(p) for _, p in partes); y = np.zeros(n)
    for desde, p in partes:
        i = int(R * desde); y[i:i + len(p)] += p[:max(0, n - i)]
    return y
def guardar(nombre, x, carpeta):
    x = x / (np.max(np.abs(x)) + 1e-9) * .89
    fade = min(len(x), int(R * .004)); x[-fade:] *= np.linspace(1, 0, fade)
    w = os.path.join('/tmp', nombre + '.wav')
    with wave.open(w, 'wb') as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-ac', '1', '-ar', str(R), '-b:a', '48k', os.path.join(carpeta, nombre + '.mp3')], check=True)

def pegar():  # afiche que se pega con engrudo: golpe sordo y chasquido húmedo
    golpe = filtro_bajo(ruido(.09), 380) * env(int(R * .09), .001, .05) * 3
    humedo = banda(ruido(.16), 600, 2600) * env(int(R * .16), .01, .09) * (0.6 + 0.4 * np.sin(2 * np.pi * 37 * t(.16)))
    return mezclar((0, golpe), (.012, humedo * .7))
def rasgar():  # papel que se rasga
    d = .32; x = banda(ruido(d), 900, 5200)
    tirones = (rng.uniform(0, 1, int(R * d)) > .55).astype(float); tirones = filtro_bajo(tirones, 90)
    return x * tirones * env(int(R * d), .02, .25, 3)
def grapa():  # corchetera de muro
    clic = filtro_alto(ruido(.012), 3000) * env(int(R * .012), .0005, .004)
    metal = (seno(3270, .07) + .6 * seno(4810, .07) + .3 * seno(6950, .07)) * env(int(R * .07), .0005, .02)
    golpe = filtro_bajo(ruido(.05), 300) * env(int(R * .05), .001, .02) * 2
    return mezclar((0, clic), (.002, metal * .5), (.004, golpe))
def rueda():  # muesca de la barra de años
    return mezclar((0, filtro_alto(ruido(.006), 2500) * env(int(R * .006), .0003, .002)), (0, seno(1850, .025) * env(int(R * .025), .0005, .006) * .5))
def zumbido():  # zumbido de messenger (vibra la ventana)
    d = .5; f = 74 + 10 * np.sin(2 * np.pi * 9 * t(d))
    base = np.sign(seno(f, d)) * .5 + seno(f * 2, d) * .3
    traqueteo = banda(ruido(d), 1500, 4000) * (np.sin(2 * np.pi * 26 * t(d)) > .3) * .25
    return (filtro_bajo(base, 900) + traqueteo) * env(int(R * d), .01, .45, 2.2)
def campana(f, d, brillo=2.0):
    x = t(d); m = np.sin(2 * np.pi * f * 3.5 * x) * brillo * np.exp(-x * 9)
    return np.sin(2 * np.pi * f * x + m) * np.exp(-x * 5)
def conectado():  # alguien se conectó: tres notas que suben (no es la de ningún programa)
    return mezclar((0, campana(659.3, .5)), (.11, campana(987.8, .5) * .8), (.22, campana(1318.5, .7, 1.2) * .7))
def mensaje():  # llegó un mensaje: pop
    d = .09; f = np.linspace(980, 430, int(R * d))
    return mezclar((0, seno(f, d) * env(int(R * d), .001, .05)), (0, filtro_alto(ruido(.005), 2000) * .3))
def tecla():  # tecla mecánica del minicomponente
    clic = filtro_alto(ruido(.004), 3500) * env(int(R * .004), .0002, .0015)
    plastico = banda(ruido(.04), 250, 1400) * env(int(R * .04), .001, .015) * 1.6
    resorte = seno(2300, .05) * env(int(R * .05), .001, .02) * .15
    return mezclar((0, clic), (.003, plastico), (.003, resorte), (.06, clic * .6), (.062, plastico * .5))
def bandeja():  # bandeja del cambiador de CD
    d = .42; motor = np.sign(seno(118 + 30 * t(d) / d, d)) * .35 + banda(ruido(d), 300, 1800) * .25
    motor = filtro_bajo(motor, 1200) * env(int(R * d), .03, .5, 1.5)
    clac = banda(ruido(.05), 400, 3000) * env(int(R * .05), .0005, .015) * 2.2
    return mezclar((0, motor), (d - .02, clac))
def casete():  # tapa de la casetera
    clonc = filtro_bajo(ruido(.07), 500) * env(int(R * .07), .001, .03) * 2.5
    boing = seno(np.linspace(420, 330, int(R * .25)), .25) * env(int(R * .25), .002, .2) * .35
    return mezclar((0, clonc), (.01, boing), (.015, filtro_alto(ruido(.01), 2500) * .5))
def pitido():  # pitido del tótem
    b = np.sign(seno(1760, .085)) * env(int(R * .085), .002, .5, .5)
    return mezclar((0, filtro_bajo(b, 5000)), (.13, filtro_bajo(b, 5000)))
def imprimir():  # impresora térmica sacando la entrada
    d = .75; pasos = (np.sin(2 * np.pi * 58 * t(d)) > .2).astype(float)
    zumb = banda(ruido(d), 1800, 6000) * filtro_bajo(pasos, 400) * .8 + np.sign(seno(232, d)) * .12
    corte = filtro_alto(ruido(.02), 2500) * env(int(R * .02), .0005, .006)
    return mezclar((0, zumb * env(int(R * d), .02, 2, .5)), (d, corte * 1.5))
def estuche():  # estuche de CD que se abre
    clac = banda(ruido(.03), 700, 4500) * env(int(R * .03), .0003, .008) * 2
    plastico = (seno(1180, .06) + .5 * seno(2630, .06)) * env(int(R * .06), .0005, .02) * .4
    return mezclar((0, clac), (0, plastico), (.05, clac * .7))
def carta():  # carta que se da vuelta
    d = .18; f1 = np.linspace(1200, 3800, int(R * d))
    soplo = banda(ruido(d), 900, 4500) * np.sin(np.linspace(0, np.pi, int(R * d))) ** 2 * .6
    chas = filtro_alto(ruido(.01), 3000) * env(int(R * .01), .0003, .003)
    return mezclar((0, soplo), (d - .01, chas * 1.4))
def ding():  # aviso del panel de control / bloc de notas (original)
    return mezclar((0, campana(1046.5, .7, 1.4)), (.07, campana(1568, .6, .9) * .55))
def buzon():  # tapa metálica del buzón
    d = .5; x = t(d)
    metal = (np.sin(2 * np.pi * 523 * x) + .7 * np.sin(2 * np.pi * 1342 * x) + .5 * np.sin(2 * np.pi * 2207 * x) + .3 * np.sin(2 * np.pi * 3518 * x)) * np.exp(-x * 9)
    golpe = filtro_bajo(ruido(.05), 400) * env(int(R * .05), .001, .02) * 2.5
    return mezclar((0, golpe), (0, metal * .55), (.16, golpe * .5), (.16, metal[:int(R * .3)] * .2))
def hoja():  # 18.1: hoja del cuadernillo que se da vuelta: roce de papel que sube y baja, y el golpecito al caer
    d = .34; x = t(d)
    roce = banda(ruido(d), 700, 4200) * np.sin(np.pi * np.minimum(1, x / .26)) ** 2 * (.7 + .3 * np.sin(2 * np.pi * 11 * x))
    cae = filtro_bajo(ruido(.05), 500) * env(int(R * .05), .001, .02) * 1.6
    return mezclar((0, roce * .8), (.25, cae))

# Uso: python3 herramientas/sintetizar_sonidos.py assets/sonidos [nombre…] (sin nombres, los hace todos)
carpeta = sys.argv[1]
TODOS = [pegar, rasgar, grapa, rueda, zumbido, conectado, mensaje, tecla, bandeja, casete, pitido, imprimir, estuche, carta, ding, buzon, hoja]
for f in [f for f in TODOS if not sys.argv[2:] or f.__name__ in sys.argv[2:]]:
    guardar(f.__name__, f(), carpeta)
    print(f.__name__, os.path.getsize(os.path.join(carpeta, f.__name__ + '.mp3')))
