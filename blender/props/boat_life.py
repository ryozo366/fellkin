import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Gullhaven's lifeboat, 8 m, bow at +z, afloat at y=0 (draws 0.5 m): deep teal hull, marigold collar, cream wheelhouse, radar arch with a real lamp.
p = Prop('boat_life'); L, B = 8.0, 2.9; O = hull(p, L, B, 1.45, sheer=.34, draft=.50, n=12, skin='plain_1C7F86', strake=CREAM, rail=AMBER, transom=.86, top=.24, deck=('plain_C9D2D0', .10))
Y = .92
for s in (1, -1):  # fat rubbing collar
    Z = np.linspace(-1, 1, 10); sweep(p, AMBER, [(s * (B / 2 * (.86 + .14 * math.sin((z + 1) * math.pi / 2)) if z < 0 else s * 0 + s * B / 2 * max(.018, 1 - z ** 2.3) ** .72) * 1.03 if z < 0 else s * B / 2 * max(.018, 1 - z ** 2.3) ** .72 * 1.03, .72 + .34 * (z ** 2 * (1.35 if z > 0 else .5)), z * L / 2 + .39 * max(0, z) ** 3) for z in Z], [.10, .10, .09], 14, 6)
def cabin(y0, y1, z0, z1, w0, w1, rake, m): P = [(sx * w0, y0, z) for z in (z0, z1) for sx in (-1, 1)] + [(sx * w1, y1, z) for z in (z0 + .10, z1 - rake) for sx in (-1, 1)]; F = [(2, 3, 7, 6), (1, 0, 4, 5), (3, 1, 5, 7), (0, 2, 6, 4), (6, 7, 5, 4)]; bm = bmesh.new(); vs = [bm.verts.new(q) for q in P]; [bm.faces.new([vs[i] for i in f]) for f in F]; bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not e.is_boundary], offset=.07, segments=1, affect='EDGES'); bm_put(p, m, bm)
cabin(Y - .05, Y + .62, -1.55, 2.05, .98, .90, .45, CREAM); cabin(Y + .55, Y + 1.62, -1.10, 1.10, .86, .74, .42, CREAM)
G_ = 'plain_27405C'
def pane(q): p.mesh(G_, q, [(0, 1, 2, 3)])
w_ = lambda y: np.interp(y, [Y + .55, Y + 1.62], [.86, .74]); fz = lambda y: np.interp(y, [Y + .55, Y + 1.62], [1.10, .68]); a, b = Y + .88, Y + 1.40
for x0, x1 in ((-.70, -.26), (-.21, .21), (.26, .70)): pane([(x0, a, fz(a) + .012), (x1, a, fz(a) + .012), (x1 * .93, b, fz(b) + .012), (x0 * .93, b, fz(b) + .012)])
for s in (1, -1):
    for z0, z1 in ((-.85, -.28), (-.20, .38)): q = [(s * (w_(a) + .012), a, z1), (s * (w_(a) + .012), a, z0), (s * (w_(b) + .012), b, z0), (s * (w_(b) + .012), b, z1 - .06)]; pane(q if s > 0 else q[::-1])
    for z in (-1.0, -.2, .6): q = [(s * .958, Y + .22, z + .24), (s * .958, Y + .22, z - .24), (s * .935, Y + .44, z - .24), (s * .935, Y + .44, z + .24)]; pane(q if s > 0 else q[::-1])
slab(p, AMBER, (0, Y + 1.66, -.18), (.86, .055, 1.02), .03)
for s in (1, -1): sweep(p, CREAM, [(s * .70, Y + 1.66, -.80), (s * .62, Y + 2.10, -.90), (s * .20, Y + 2.34, -.95), (0, Y + 2.36, -.95)], [.055, .05, .045, .045], 6, 6, cap=(False, False))
lathe(p, 'plain_4C5A69', (0, Y + 2.38, -.95), [(.05, 0), (.05, .10), (.05, .10), (.16, .11), (.16, .20), (.16, .20), (0, .23)], 10); orb(p, 'glow_FFB03A', (0, Y + 1.80, .50), .10, 8, 6); lathe(p, IRON, (0, Y + 1.70, .50), [(.12, 0), (.12, .05), (.12, .05), (0, .05)], 8)
rod(p, IRON, (.45, Y + 1.7, -.95), (.50, Y + 3.1, -1.05), .014, 4); rod(p, IRON, (-.45, Y + 1.7, -.95), (-.48, Y + 2.7, -1.02), .014, 4)
rl = [(-1.12, -3.4), (-1.18, -1.8), (-1.16, 0), (-.98, 1.6), (-.52, 3.0), (0, 3.75), (.52, 3.0), (.98, 1.6), (1.16, 0), (1.18, -1.8), (1.12, -3.4)]; yy = lambda z: Y + .02 + .34 * ((z / 4) ** 2 * (1.35 if z > 0 else .5))
sweep(p, 'plain_E8ECEA', [(x, yy(z) + .55, z) for x, z in rl], [.026], 16, 5); [rod(p, 'plain_E8ECEA', (x, yy(z) - .06, z), (x, yy(z) + .55, z), .020, 4) for x, z in rl]
ring(p, AMBER, (.42, Y + 1.10, -1.115), .19, .05, 12, 6, (90, 0, 0))
slab(p, WOOD_D, (0, Y + .16, -2.5), (.50, .16, .36), .03); slab(p, CLARET, (0, Y + .35, -2.5), (.53, .035, .39), .02)
def side(z, y, s):  # a point on the hull skin
    zs = [np.interp(y, [q[1] for q in r], [q[2] for q in r]) for r in O]; xs = [np.interp(y, [q[1] for q in r], [q[0] for q in r]) for r in O]; return (s * (np.interp(z, zs, xs) + .012), y, z)
for s in (1, -1):
    for z0, w_, m in ((.55, .62, AMBER), (1.32, .16, CREAM)):
        G2 = [[side(z0 + .55 * t + w_ * k, .02 + .52 * t, s) for k in (0, .5, 1)] for t in np.linspace(0, 1, 4)]; loft(p, m, G2, flip=s > 0)
p.save(ground=False, dist=.8)
