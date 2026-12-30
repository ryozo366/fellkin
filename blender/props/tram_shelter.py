import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _arch import *
# Brasswick tram shelter, 5 m: fluted iron columns, a curved green canopy with a glazed clerestory and valance, slatted bench, and a roundel sign with a little tram.
p = Build('tram_shelter', 161); IR, HI, ST = 'plain_1F6F73', 'cream', 'stone#D6CAB2'; hw, zb, zf, h = 2.4, -.75, .75, 2.55
p.b(ST, (0, .05, 0), (hw + .35, .10, 1.15), .04)
for x in (-hw, 0, hw):
    p.lathe(IR, (x, .14, zb), [(.13, 0), (.13, .12), (.09, .18), (.065, .30), (.055, .9), (.055, 2.0), (.09, 2.08), (.10, 2.16), (.06, 2.2), (.05, 2.42)], 10)
    for y0, z1, y1, k in ((1.75, zf + .28, h + .02, .30), (1.9, zb - .35, h - .02, .22)):
        a, b = (zb + .02, y0), (z1, y1); m = (zb + (z1 - zb) * k, y1 - .02); P = [((1 - u) ** 2 * a[0] + 2 * u * (1 - u) * m[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * m[1] + u * u * b[1]) for u in np.linspace(0, 1, 7)]
        for (za, ya), (zc, yc) in zip(P[:-1], P[1:]): p.beam(IR, (x, ya, za), (x, yc, zc), .035, .035, up=(1, 0, 0))
    c = [(-(zb + .52) + .17 * math.sin(t), 2.36 + .17 * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 14, endpoint=False)]
    with p.at((x, 0, 0), (0, 90, 0)): p.band(HI, c, -.035, .012, -.022, .022, closed=True, faces='foib')
# back and end screens: panelled dado, glass above
def screen(x0, x1, tag):
    L = x1 - x0; c = (x0 + x1) / 2; p.bar(IR, (c, .62, 0), (L / 2, .32, .025), back=True); k = max(1, round(L / .6))
    for f in (1, -1):
        for i in range(k): p.bar(HI, (x0 + L * (i + .5) / k, .62, f * .03), (L / k / 2 - .06, .24, .008), back=True)
    for y in (.28, .97, 1.95): p.bar(IR, (c, y, 0), (L / 2, .035, .04), back=True)
    for i in range(1, k): p.bar(IR, (x0 + L * i / k, 1.46, 0), (.018, .48, .022), back=True)
    p.quad('glass', (x0, 1.0, .004), (x1, 1.0, .004), (x1, 1.92, .004), (x0, 1.92, .004)); p.quad('glass', (x1, 1.0, -.004), (x0, 1.0, -.004), (x0, 1.92, -.004), (x1, 1.92, -.004))
for a, b in ((-hw + .06, -.06), (.06, hw - .06)):
    with p.at((0, .1, zb)): screen(a, b, 0)
for q in (-1, 1):
    with p.at((q * hw, .1, 0), (0, 90, 0)): screen(-.25, .69, 1); p.b(IR, (-.28, .97, 0), (.035, 1.0, .035), .01)
# canopy: shallow barrel, seamed, with a glazed strip along the crown
zs = np.linspace(-1.0, 1.0, 11); ZC, HWZ = .06, 1.28; arc = lambda u: (ZC + HWZ * u, h + .02 + .46 * math.sqrt(max(0, 1 - (u * .93) ** 2)) - .17); X = hw + .42; m = 10
for i in range(10):
    (z0, y0), (z1, y1) = arc(zs[i]), arc(zs[i + 1]); mat = 'glass' if i in (4, 5) else 'sage'; p.quad(mat, (-X, y0, z0), (-X, y1, z1), (X, y1, z1), (X, y0, z0)); p.quad(HI if mat != 'glass' else 'glass', (-X, y0 - .04, z0), (X, y0 - .04, z0), (X, y1 - .04, z1), (-X, y1 - .04, z1))
    for q in (-1, 1): p.beam(HI, (q * X, y0 - .02, z0), (q * X, y1 - .02, z1), .035, .06, up=(1, 0, 0))
    for k in range(1, m): p.beam('plain_4B8B57' if mat != 'glass' else IR, (-X + 2 * X * k / m, y0 + .012, z0), (-X + 2 * X * k / m, y1 + .012, z1), .016, .016, up=(1, 0, 0), cap=False)
for i in (4, 6): z, y = arc(zs[i]); p.beam(IR, (-X, y + .01, z), (X, y + .01, z), .03, .03, up=(0, 1, 0))
for u in (-1, 1):
    z, y = arc(u); p.beam(HI, (-X, y - .02, z), (X, y - .02, z), .05, .045, up=(0, 0, 1)); n = 20
    for k in range(n):
        x0, x1 = -X + 2 * X * k / n, -X + 2 * X * (k + 1) / n; c = [(x0, y - .06), (x0, y - .17), ((x0 + x1) / 2, y - .25), (x1, y - .17), (x1, y - .06)]; f = [(a, b, z + .01 * u) for a, b in c]; g = [(a, b, z - .012 * u) for a, b in c]; mt = 'marigold' if k % 2 else HI; p.mesh(mt, f if u > 0 else f[::-1], [tuple(range(5))]); p.mesh(mt, g[::-1] if u > 0 else g, [tuple(range(5))])
# bench
for x in (-1.9, -.65, .65, 1.9): p.beam(IR, (x, .1, -.18), (x, .52, -.18), .03, .03); p.beam(IR, (x, .1, -.55), (x, .95, -.66), .03, .03); p.beam(IR, (x, .52, -.62), (x, .52, -.14), .03, .03, up=(0, 1, 0))
for i in range(4): p.b('timber#B08355', (0, .56, -.20 - .115 * i), (2.05, .018, .048), .008)
for i in range(3): p.b('timber#B08355', (0, .70 + .12 * i, -.655 - .012 * i), (2.05, .048, .016), .008)
# roundel sign on its own post at +x, timetable board inside
with p.at((hw + .95, 0, .75)):
    p.lathe(IR, (0, 0, 0), [(.12, 0), (.12, .10), (.06, .18), (.045, .5), (.045, 2.65), (.08, 2.70), (.08, 2.76), (.02, 2.80)], 10); p.lathe('brass', (0, 3.62, 0), [(.03, 0), (.06, .05), (.03, .12), (.001, .18)], 8); p.beam(IR, (0, 2.75, 0), (0, 3.64, 0), .03, .03)
    for f in (0, 180):
        with p.at((0, 3.18, 0), (0, f, 0)):
            p.disc(HI, (0, 0, 0), .44, 0, .04, 24); p.disc('claret', (0, 0, .035), .38, 0, .02, 24); s = .30
            p.plate(HI, [(-.86 * s, -.45 * s), (.86 * s, -.45 * s), (.86 * s, .45 * s), (.72 * s, .62 * s), (-.72 * s, .62 * s), (-.86 * s, .45 * s)], .05, .07, back=False); [p.bar('claret', (x * s, .18 * s, .072), (.17 * s, .20 * s, .004)) for x in (-.55, 0, .55)]; p.bar('marigold', (0, -.18 * s, .072), (.86 * s, .06 * s, .004)); [p.disc(HI, (x * s, -.55 * s, .05), .17 * s, 0, .025, 10) for x in (-.45, .45)]; p.beam(HI, (0, .60 * s, .06), (.32 * s, .98 * s, .06), .012, .012); p.beam(HI, (.05 * s, .98 * s, .06), (.55 * s, .98 * s, .06), .012, .012)
with p.at((-1.2, 1.56, zb + .05)): p.b('timber#7A5538', (0, 0, .01), (.40, .28, .02), .01); p.bar('chalk', (0, 0, .035), (.35, .23, .004)); [p.bar(c, (-.10 + .02 * i, .14 - .09 * i, .042), (.20 - .02 * i, .016, .003)) for i, c in enumerate(('claret', 'teal', 'marigold', 'navy'))]; [p.disc(c, (.24, .14 - .09 * i, .04), .025, 0, .004, 8) for i, c in enumerate(('claret', 'teal', 'marigold', 'navy'))]
for x in (-1.2, 1.2): p.lamp(x, h + .08, .15, .9)
p.save(dist=1.2)
