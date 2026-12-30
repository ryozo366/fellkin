import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# Field-station bookcase, 1.8 x 2.25 m, front on +z: field guides, an ammonite, a globe, a pressed-leaf frame and a sleepy plant.
p = Build('bookshelf', 191); w, h, d = 1.8, 2.15, .38; T = OAK
for q in (-1, 1): p.b(T, (q * (w / 2 - .03), h / 2, 0), (.035, h / 2, d / 2), .012)
p.bar('timber#7F5638', (0, h / 2, -d / 2 + .02), (w / 2 - .03, h / 2 - .02, .012), back=True); p.b(T, (0, .06, .0), (w / 2, .06, d / 2 + .01), .014); p.b(OAKL, (0, h, 0), (w / 2 + .06, .035, d / 2 + .05), .02); p.b(T, (0, h - .06, .005), (w / 2 + .02, .035, d / 2 + .015), .012); p.plate(T, [(-.55, h + .03), (.55, h + .03), (.42, h + .10), (.16, h + .13), (0, h + .22), (-.16, h + .13), (-.42, h + .10)], -.03, .02, (0, 0, d / 2 - .02)); p.disc('brass', (0, h + .11, d / 2), .035, 0, .015, 10)
ys = [.12, .56, .97, 1.38, 1.76]
for y in ys[1:]: p.b(OAKL, (0, y - .015, .005), (w / 2 - .05, .016, d / 2 - .01), .006)
z = -.02; D2 = .13; x0, x1 = -w / 2 + .08, w / 2 - .08
books(p, x0, .30, ys[0], z, D2, 3, .38); p.crate(.60, 0, ys[0], hw=.21, hd=.13, hh=.10, goods=('plain_DCCDB0', 'plain_CDB890'), n=6)
books(p, x0, -.18, ys[1], z, D2, 5, .34); books(p, .30, x1, ys[1], z, D2, 6, .34)
p.lathe('brass', (.06, ys[1], z), [(.075, 0), (.075, .015), (.02, .03), (.015, .07)], 10); p.puff('plain_5FA9C4', (.06, ys[1] + .185, z), .105, 2, jit=0); [p.puff('sage', (.06 + a, ys[1] + .185 + b, z + c), r, 1, jit=.2) for a, b, c, r in ((.05, .03, .075, .045), (-.05, -.03, .08, .035), (-.03, .06, .06, .03))]; p.band('brass', [(.06 + .118 * math.sin(t), ys[1] + .185 + .118 * math.cos(t)) for t in np.linspace(-2.8, .5, 10)], -.008, .008, z - .01, z + .01, faces='foib')
books(p, -.32, x1, ys[2], z, D2, 7, .33)
sp = [(math.cos(t) * .022 * math.exp(.105 * t), math.sin(t) * .022 * math.exp(.105 * t)) for t in np.linspace(0, 15.5, 44)]  # ammonite
for i, (a, b) in enumerate(zip(sp[:-1], sp[1:])): r = .010 + .030 * i / 43; p.beam('stone#CDBB98' if i % 2 else 'stone#B7A27E', (-.58 + a[0], ys[2] + .155 + a[1], z + .02), (-.58 + b[0], ys[2] + .155 + b[1], z + .02), r, r * 1.2, up=(0, 0, 1), cap=i == 42)
p.b(OAKD, (-.58, ys[2] + .015, z + .02), (.11, .015, .06), .006)
books(p, x0, .02, ys[3], z, D2, 9, .30); books(p, .52, x1, ys[3], z, D2, 10, .30)
with p.at((.27, ys[3] + .15, z + .02), (-8, 0, 0)): p.b(OAKD, (0, 0, 0), (.15, .145, .014), .01); p.bar('chalk', (0, 0, .010), (.125, .12, .006)); p.plate('leafdk', [(0, -.09), (.05, -.02), (.045, .05), (0, .095), (-.045, .05), (-.05, -.02)], .016, .02, back=False); p.beam('leaflt', (0, -.10, .021), (0, .085, .021), .003, .002)
books(p, -.40, .55, ys[4], z, D2, 12, .28); p.pot(.72, z + .01, y=ys[4], k=.42, bloom='lilac'); p.lamp(-.62, ys[4] + .335, z + .03, .8); p.b(OAKD, (-.62, ys[4] + .01, z + .03), (.07, .01, .07), .004)
for i in range(3): p.b(('claret', 'navy', 'marigold')[i], (.45 - .02 * i, h + .06 + .05 * i, .0), (.17 - .015 * i, .024, .12), .006, rot=(0, 8 * i - 6, 0))
p.save(dist=.45)
