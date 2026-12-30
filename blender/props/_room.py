from _arch import *
OAK, OAKD, OAKL = 'timber#9C6B42', 'timber#6E4A32', 'timber#C08F5C'
def panel(p, mat, c, half, inset='cream', yaw=0, bv=.012, rim=.05):
    with p.at(c, (0, yaw, 0)): p.b(mat, (0, 0, 0), half, bv); p.b(inset, (0, 0, half[2] + .002), (half[0] - rim, half[1] - rim, .012), .008)
def turned(p, mat, x, z, h, r=.04, y=0, seg=8): p.lathe(mat, (x, y, z), [(r * .7, 0), (r * 1.0, .02), (r * .8, h * .12), (r * 1.15, h * .30), (r * .75, h * .44), (r * 1.25, h * .62), (r * .8, h * .72), (r * 1.1, h * .80), (r * 1.1, h)], seg)
def teacup(p, x, y, z, k=1.0, col='cream', drink='plain_9A5A2E'):
    with p.at((x, y, z), scale=k): p.lathe(col, (0, 0, 0), [(.03, 0), (.085, .008), (.095, .018), (.05, .012)], 12); p.lathe(col, (0, .014, 0), [(.022, 0), (.045, .02), (.052, .058), (.046, .058)], 10); p.disc(drink, (0, .062, 0), .046, 0, .001, 10, (-90, 0, 0)); c = [(.05 + .024 * math.sin(t), .045 + .02 * math.cos(t)) for t in np.linspace(.2, math.pi - .2, 6)]; p.band(col, c, -.006, .006, -.006, .006, faces='foib')
def teapot(p, x, y, z, k=1.0, col='teal', rot=0):
    with p.at((x, y, z), (0, rot, 0), k):
        p.lathe(col, (0, 0, 0), [(.05, 0), (.10, .02), (.125, .08), (.115, .14), (.07, .175), (.04, .18)], 14); p.lathe(col, (0, .176, 0), [(.062, 0), (.05, .02), (.012, .032)], 12); p.puff('brass', (0, .222, 0), .018, jit=0); p.tube(col, [(.10, .06, 0), (.16, .09, 0), (.19, .16, 0)], [.028, .014], 5, 7)
        c = [(-.105 - .055 * math.sin(t), .10 + .055 * math.cos(t)) for t in np.linspace(math.pi - .1, .1, 8)][::-1]; p.band(col, c, -.011, .011, -.011, .011, faces='foib')
def books(p, x0, x1, y, z, d, seed, hmax=.30):
    r = np.random.default_rng(seed); pal = ('claret', 'teal', 'marigold', 'navy', 'sage', 'plum', 'cream', 'coral', 'plain_7A5538', 'lilac'); x = x0
    while x < x1 - .03:
        w = .026 + .034 * r.random(); w = min(w, (x1 - x) / 2 if x1 - x < .1 else w); h = hmax * (.70 + .30 * r.random()); lean = 0 if r.random() < .86 else r.random() * 9 - 3; dd = d * (.86 + .14 * r.random()); c = pal[int(r.integers(len(pal)))]
        with p.shade(.86 + .2 * r.random()): p.bar(c, (x + w / 2, y + h / 2, z + (dd - d)), (w / 2 - .0015, h / 2, dd), rot=(0, 0, lean), only='frlt')
        if h > hmax * .82: p.bar('brass' if c != 'marigold' else 'claret', (x + w / 2, y + h * .78, z + (dd - d) + .0015), (w / 2 - .0005, .010, dd), rot=(0, 0, lean), only='f'); p.bar('brass' if c != 'marigold' else 'claret', (x + w / 2, y + h * .22, z + (dd - d) + .0015), (w / 2 - .0005, .006, dd), rot=(0, 0, lean), only='f')
        x += w
    return p
def orb(p, c, r=.07, lit=True):
    """Tether Orb: amber glass lantern globe in a brass lattice."""
    p.puff('glow_FFB347' if lit else 'glass', c, r * .84, 2, jit=0)
    for a in (0, 60, 120):
        with p.at(c, (0, a, 0)): ring = [(r * math.sin(t), r * math.cos(t)) for t in np.linspace(0, 2 * math.pi, 14, endpoint=False)]; p.band('brass', ring, -r * .10, r * .06, -r * .09, r * .09, closed=True, faces='foib')
    p.lathe('brass', (c[0], c[1] - r * .10, c[2]), [(r * .9, 0), (r * 1.12, 0), (r * 1.12, r * .2), (r * .9, r * .2)], 14, False); p.puff('brass', (c[0], c[1] + r * 1.08, c[2]), r * .2, jit=0)
