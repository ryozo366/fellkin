import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Grassy long barrow, 7 m wide, with a megalith doorway on +z. Node 'crystals' (chalk-gold points and the lit lintel spiral) can be hidden when the den sleeps.
p = Prop('barrow_den'); rng = np.random.default_rng(17)
S = [ball((0, -.75, -2.4), (3.45, 3.75, 4.9)), ball((0, -.35, 1.05), (2.85, 3.15, 1.95)), ball((-.6, -.8, -4.6), (2.7, 2.8, 3.2))]; way = rbox((0, .85, 2.4), (.86, 1.20, 2.2), .15)
nz = lambda P: .07 * np.sin(P[:, 0] * 1.7 + 1) * np.cos(P[:, 2] * 1.3) + .035 * np.sin(P[:, 0] * 4.1 + P[:, 2] * 3.3); g0, g1, g2, e0, dk = (hexlin(h) for h in ('#79BC44', '#9AD056', '#4F8E3E', '#8A6B4B', '#2B2236'))
def paint(P, N):
    n = .5 + .5 * np.sin(P[:, 0] * 2.1 + P[:, 2] * .7) * np.cos(P[:, 2] * 1.9 - P[:, 0]); c = mix(np.tile(g0, (len(P), 1)), g1, sstep(.55, .98, N[:, 1]) * (.45 + .5 * n)); c = mix(c, g2, sstep(.75, .0, P[:, 1]) * .75); w = way(P)
    c = mix(c, e0, sstep(.30, .05, w)); return mix(c, dk, sstep(.02, -.10, w - .06) * sstep(2.75, 2.1, P[:, 2]))
sculpt(p, 'plain_FFFFFF', S, cuts=[(way, .10)], k=.9, res=.17, tris=1900, disp=nz, tint=paint, floor=-.12)
p.mesh('plain_241C30', [(-.95, -.05, .75), (.95, -.05, .75), (.95, 2.1, .75), (-.95, 2.1, .75)], [(0, 1, 2, 3)]); disc(p, 'plain_9C7F5C', (0, .015, 3.35), 1.05, seg=14); p.mesh('plain_5B463F', [(-.98, .010, 3.3), (.98, .010, 3.3), (.98, .010, .7), (-.98, .010, .7)], [(0, 1, 2, 3)])
c0, c1 = hexlin('#C2B7A5'), hexlin('#8F877F'); grime = lambda h: (lambda P: mix(np.tile(c0, (len(P), 1)), c1, sstep(h * .6, 0, P[:, 1]) * .7))
slab(p, 'plain_A99F92', (0, 2.08, 2.05), (1.25, .17, .95), .07, (3, 0, 0), warp=.03, seed=8)
for x, ry, s in ((-1.08, 8, 3), (1.08, -8, 9)):
    with p.at((x, 0, 2.92), (0, ry, 0)): monolith(p, 'plain_FFFFFF', 2.05, .72, .62, seed=s, topw=.88, tint=grime(2))
slab(p, 'plain_C2B7A5', (0, 2.24, 2.92), (1.72, .27, .42), .09, (0, 0, -2), warp=.05, seed=4); slab(p, 'plain_B3A898', (.08, 2.60, 2.70), (1.15, .15, .36), .07, (0, 4, 3), warp=.05, seed=6)
for i, (x, z, h) in enumerate([(-1.95, 2.55, 1.35), (-2.70, 1.75, 1.05), (-3.25, .70, .85), (1.95, 2.55, 1.25), (2.72, 1.75, 1.10), (3.25, .70, .80), (-3.45, -.6, .62), (3.45, -.6, .66), (-3.5, -2.2, .55), (3.5, -2.2, .5), (-2.9, -4.6, .5), (2.7, -4.8, .55), (-1.3, -6.7, .5), (1.0, -6.8, .55)]):
    with p.at((x, 0, z), (0, math.degrees(math.atan2(x, z + 2.4)), 0)): monolith(p, 'plain_FFFFFF', h, .78, .42, seed=20 + i, rings=4, topw=.74, rough=.16, tint=grime(h))
for i in range(16): a = rng.random() * TAU; r = .35 + .5 * rng.random(); x, z = math.sin(a) * 3.3 * r, -2.2 + math.cos(a) * 4.4 * r; f = np.array([[x, y, z] for y in np.linspace(0, 4.4, 110)]); d = np.min([g(f) for g in S], axis=0); y = f[np.argmax(d > 0), 1] + .12; tuft(p, '86C24A', (x, y - .05, z), .55, 2, i)
for i, (x, z) in enumerate([(-1.6, 3.3), (1.55, 3.35), (-2.4, 2.6), (2.5, 2.5), (3.7, .2), (-3.8, .1)]): tuft(p, '6FB043', (x, -.03, z), .62, 2, 40 + i)
for i, (x, z) in enumerate([(-1.35, .9), (.9, .4), (1.7, -.6), (-.6, -.7), (-1.9, -1.6), (.5, -2.3), (1.6, 1.0)]): f = np.array([[x, y, z] for y in np.linspace(0, 4.4, 110)]); d = np.min([g(f) for g in S], axis=0); y = f[np.argmax(d > 0), 1] + .10; daisy(p, 'plain_FFFDF5', 'plain_FFC93C', (x, y, z), .15, 6)
with p.node('crystals', (0, 0, 2.9)):
    for i, (x, z, h, r, lx, lz, kids) in enumerate([(-.98, 3.50, .86, .125, 8, 12, 4), (1.04, 3.46, .96, .135, 6, -14, 4), (-1.66, 3.16, .50, .085, 10, 16, 3), (1.66, 3.18, .46, .080, 10, -16, 3), (-.55, 2.42, .52, .080, 4, -8, 2), (.55, 2.34, .60, .088, 4, 8, 2), (.06, 1.72, .80, .115, 0, 3, 3)]): crystal_cluster(p, (x, 0, z), h, r, (lx, lz), 31 + i, kids)
    R_, T_, C_ = [0, .35, .62, .84, 1.0], np.linspace(0, TAU, 18, endpoint=False), []; P_ = [(math.sin(t) * q, .022, 3.35 + math.cos(t) * q) for q in R_ for t in T_]   # their light, pooled on the worn threshold
    for x, y, z in P_: q = min(math.hypot(x + .92, z - 3.5), math.hypot(x - .96, z - 3.46), math.hypot(x, z - 2.2) * 1.1); C_.append(mix(hexlin('#9C7F5C')[None], hexlin('#FFD98C'), np.array([.85 * (1 - sstep(.10, .95, q)) * (1 - sstep(.80, 1.0, math.hypot(x, z - 3.35)))]))[0])
    put(p, 'plain_FFFFFF', P_, [(i * 18 + j, i * 18 + (j + 1) % 18, i * 18 + 18 + (j + 1) % 18, i * 18 + 18 + j) for i in range(4) for j in range(18)], [(0, 1, 0)] * len(P_), tint=C_)
    with p.at((0, 2.24, 3.352), (-1, 0, -2)):
        spiral(p, 'glow_FFE3A0', (0, 0, 0), .19, .036, 2.0, n=24)
        for s in (1, -1): ribbon(p, 'glow_FFE3A0', [(s * .30, .03, .02), (s * .55, -.05, .02), (s * .82, .05, .02), (s * 1.12, -.03, .02), (s * 1.38, .03, .02)], [.034, .034, .012], 10, side=(0, 1, 0), both=False)
p.save(dist=1.1)
