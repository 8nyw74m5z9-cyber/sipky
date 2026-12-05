# AR model pro vyznačení odhodové čáry: otevře se v AR Quick Look na iPhonu (LiDAR najde podlahu, měřítko 1 : 1).
# Souřadnice v metrech, osa Y nahoru, počátek = pata zdi přímo pod středem terče, osa Z míří k hráči.
#   bílá čára      – položit přesně k patě zdi pod terčem
#   svislá linka   – po zdi nahoru ke křížku
#   červený křížek – střed bullu 173 cm nad podlahou, žlutý kruh = obrys terče (451 mm)
#   zelená čára    – odhodová čára, přední hrana 237 cm od čela terče (měřeno po podlaze)
# Použití: python tools/gen_oche_usdz.py  -> ar/oche.usdz + ar/oche_2 … oche_60.usdz (model posunutý o N cm dolů)
import math, os, zipfile

BULL_H, OCHE = 1.73, 2.37
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'ar', 'oche.usdz')

def box(x0, x1, y0, y1, z0, z1):
    p = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    return p, f

def ring(cy, r_out, r_in, z0, z1, n=96):
    p, f = [], []
    for i in range(n):
        a = 2 * math.pi * i / n
        for r in (r_out, r_in):
            for z in (z0, z1): p.append((r * math.sin(a), cy + r * math.cos(a), z))
    for i in range(n):
        a, b = 4 * i, 4 * ((i + 1) % n)
        # vnější hrana 0/1, vnitřní 2/3 (z0/z1)
        f += [(a + 1, b + 1, b + 3, a + 3), (a, a + 2, b + 2, b), (a, b, b + 1, a + 1), (a + 2, a + 3, b + 3, b + 2)]
    return p, f

def mesh(name, geo, mat):
    p, f = geo
    pts = ', '.join(f'({x:.4f}, {y:.4f}, {z:.4f})' for x, y, z in p)
    return f'''
        def Mesh "{name}"
        {{
            int[] faceVertexCounts = [{', '.join('4' for _ in f)}]
            int[] faceVertexIndices = [{', '.join(str(i) for q in f for i in q)}]
            point3f[] points = [{pts}]
            uniform bool doubleSided = 1
            uniform token subdivisionScheme = "none"
            rel material:binding = </Root/Mat/{mat}>
        }}'''

def material(name, rgb):
    c = f'({rgb[0]}, {rgb[1]}, {rgb[2]})'
    return f'''
        def Material "{name}"
        {{
            token outputs:surface.connect = </Root/Mat/{name}/S.outputs:surface>
            def Shader "S"
            {{
                uniform token info:id = "UsdPreviewSurface"
                color3f inputs:diffuseColor = {c}
                color3f inputs:emissiveColor = {c}
                float inputs:roughness = 0.6
                token outputs:surface
            }}
        }}'''

parts = [
    ('ZedPata', box(-0.75, 0.75, 0, 0.004, 0, 0.015), 'White'),
    ('Osa', box(-0.005, 0.005, 0, 0.003, 0.015, OCHE), 'Grey'),
    ('Odhod', box(-0.6, 0.6, 0, 0.006, OCHE, OCHE + 0.04), 'Green'),
    ('ZedLinka', box(-0.004, 0.004, 0, BULL_H - 0.16, 0.001, 0.005), 'White'),
    ('KrizH', box(-0.15, 0.15, BULL_H - 0.006, BULL_H + 0.006, 0.002, 0.008), 'Red'),
    ('KrizV', box(-0.006, 0.006, BULL_H - 0.15, BULL_H + 0.15, 0.002, 0.008), 'Red'),
    ('Obrys', ring(BULL_H, 0.2255, 0.2205, 0.001, 0.006), 'Yellow'),
]
mats = {'White': (1, 1, 1), 'Grey': (0.75, 0.75, 0.75), 'Green': (0.2, 1, 0.35), 'Red': (1, 0.15, 0.1), 'Yellow': (1, 0.85, 0.1)}

def build(drop, align='horizontal'):
  return f'''#usda 1.0
(
    defaultPrim = "Root"
    metersPerUnit = 1
    upAxis = "Y"
)

def Xform "Root" (
    assetInfo = {{ string name = "Odhodova cara" }}
    kind = "component"
)
{{
    token preliminary:anchoring:type = "plane"
    token preliminary:planeAnchoring:alignment = "{align}"

    def Scope "Mat"
    {{{''.join(material(k, v) for k, v in mats.items())}
    }}

    def Xform "Geo"
    {{
        double3 xformOp:translate = (0, {-drop:.3f}, 0)
        float xformOp:rotateX = {-90 if align == 'vertical' else 0}
        uniform token[] xformOpOrder = ["xformOp:rotateX", "xformOp:translate"]{''.join(mesh(n, g, m) for n, g, m in parts)}
    }}
}}
'''

# usdz = nekomprimovaný zip, data každého souboru musí začínat na násobku 64 bajtů
# drop = o kolik je plocha, kterou iPhone vzal za podlahu, výš než skutečná podlaha (posun celého modelu dolů)
def write(path, usda):
    data, name = usda.encode('utf-8'), 'oche.usda'
    pad = (-(30 + len(name) + 4)) % 64
    zi = zipfile.ZipInfo(name, date_time=(2026, 12, 5, 0, 0, 0))
    zi.compress_type = zipfile.ZIP_STORED
    zi.extra = (0x1986).to_bytes(2, 'little') + pad.to_bytes(2, 'little') + bytes(pad)
    with zipfile.ZipFile(path, 'w') as z: z.writestr(zi, data)
    with open(path, 'rb') as fh: raw = fh.read()
    assert raw.index(data[:20]) % 64 == 0

os.makedirs(os.path.dirname(OUT), exist_ok=True)
write(OUT, build(0))
for cm in range(2, 62, 2): write(OUT.replace('oche.usdz', f'oche_{cm}.usdz'), build(cm / 100))
# na zeď: Quick Look bere osu Y modelu jako kolmici ze zdi, proto otočení o −90° kolem X (nahoru = Y, od zdi = Z)
# zeď (z = 0) se přichytí sama, posouvá se jen výška, dokud bílá čára nesedne na podlahu
# počátek (kotva) je v křížku: chyba náklonu zdi se pak projeví dole u podlahy, ne na křížku (méně „plave“ při chůzi)
write(OUT.replace('oche.usdz', 'oche_zed.usdz'), build(BULL_H, 'vertical'))
print('ok', len(os.listdir(os.path.dirname(OUT))), 'souborů')
