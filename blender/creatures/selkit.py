from fellkit import *
# Seal pup in a moulted fur cape three sizes too big: droopy hood, one pearl button, hem dragging behind.
DOVE, SPOT, TRIM, CREAM, INK, BLUSH, LINE, PEARL, MOUTH, TONGUE = '#A3B4CB', '#6C80A6', '#FFF8EA', '#FFF0DC', '#2B3150', '#F4A9A8', '#7E8FB2', '#F7F4FF', '#7A2F4E', '#F08A96'
m = Model('selkit', .5, gait='hop', bounce=.62, stride=.9, radius=.24, gilded={DOVE: '#E9B949', SPOT: '#B5762A', TRIM: '#FFFFFF', CREAM: '#FFF4E4', LINE: '#C98A34', PEARL: '#BFF0EA'})
_d = m.decal; m.decal = lambda b, s, c, n, o, *a, rings=0, **k: _d(b, s, c, n, o, *a, rings=rings or (1 if np.ptp(np.array(o)[:, 0]) < .04 * m.height else 2), **k)
def oval(rx, ry, n=14): a = np.linspace(0, 2 * math.pi, n, endpoint=False); return np.c_[np.cos(a) * rx, np.sin(a) * ry]
def stick(shell, c, n, outline, color, lift=.002):   # freckle that bends with the skin under it (same weights as the shell)
    keep = m.emit
    def emit(mat, Pt, N, F, C, mul, bn, W):
        names, D = [], []
        for g, bo, _ in shell.prims:
            q = np.maximum(g(Pt), 0)
            if bo in names: i = names.index(bo); D[i] = np.minimum(D[i], q)
            else: names.append(bo); D.append(q)
        D = np.array(D).T; W = np.exp(-(D - D.min(1, keepdims=True)) / (.022 * max(.35, m.height) ** .8)); W = W * np.array([[m.near(a, b) for b in names] for a in names])[D.argmin(1)]; W[W < .02] = 0; keep(mat, Pt, shell.grad(Pt), F, C, mul, names, W / W.sum(1, keepdims=True))
    m.emit = emit; m.decal(names_of(shell), shell, c, n, outline, color, lift=lift, mat='skin', rings=2); del m.emit
names_of = lambda sh: sh.prims[0][1]
m.bone('hips', (0, .19, -.05)).bone('chest', (0, .20, .02), 'hips').bone('neck', (0, .255, .04), 'chest').bone('head', (0, .275, .05), 'neck').bone('jaw', (0, .275, .14), 'head')
m.bone2('legFL1', (.098, .165, .065), 'chest').bone2('legFL2', (.165, .075, .090), 'legFL1').bone('tail1', (0, .095, -.19), 'hips').bone('tail2', (0, .055, -.275), 'tail1')
m.bone('dyn_h1', (0, .465, -.045), 'head').bone('dyn_h2', (.060, .478, -.120), 'dyn_h1').bone('dyn_c1', (0, .205, -.155), 'chest').bone('dyn_c2', (0, .095, -.245), 'dyn_c1')
b = m.shell('body', CREAM, k=.05, tris=2450)
b.ball('chest', (0, .175, .025), (.122, .130, .118)).ball('hips', (0, .115, -.08), (.115, .100, .135)).limb('tail1', (0, .085, -.17), (0, .055, -.27), .070, .036)
b.ball('head', (0, .335, .055), (.133, .122, .122)).ball2('head', (.030, .296, .162), (.040, .031, .034), k=.018).ball('head', (0, .270, .158), (.034, .021, .032), k=.014)
b.tube2(['legFL1', 'legFL1', 'legFL2'], [(.086, .175, .06), (.128, .115, .084), (.164, .056, .108), (.200, .026, .126)], [.056, .044, .034, .018], n=9, k=.025).ball2('legFL2', (.205, .024, .128), (.070, .018, .052), rot=(0, 28, -8), k=.022)
b.ball2('tail2', (.052, .036, -.325), (.036, .017, .062), rot=(0, 34, 0), k=.025); b.cut(plane((0, .004, 0), (0, 1, 0)), .012)
b.paint2(SPOT, inter(plane((.166, .056, .106), (-.072, .089, -.042)), plane((0, .10, 0), (0, 1, 0)), plane((0, 0, 0), (0, 0, -1)))).paint(SPOT, plane((0, 0, -.338), (0, 0, 1)))   # dipped flippers, as she keeps when she grows up
# the hooded cape: one seamless skin, a flared cylinder whose radius is a function of angle and height
pr = lambda pts: (lambda C: (lambda y: np.interp(y, C[::-1, 0], C[::-1, 1])))(catmull([(a, c, 0) for a, c in pts], 80))
back, side = pr([(.300, .100), (.250, .142), (.180, .196), (.110, .262), (.055, .335), (.010, .400)]), pr([(.300, .100), (.250, .134), (.180, .166), (.110, .186), (.055, .200), (.010, .214)])
sm = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1)); ZC = .015
def rho(th, y): t = sm((th - 1.45) / 1.6); return side(y) + (back(y) - side(y)) * t + .009 * np.sin(th * 9.0 + 1.2) * np.clip((.24 - y) / .2, 0, 1)
def cape(x, y, z):
    zz = z - ZC; r = np.hypot(x, zz); th = np.arctan2(np.abs(x), zz); s_ = (rho(th, y + .004) - rho(th, y - .004)) / .008; d = (r - rho(th, y)) / np.sqrt(1 + s_ * s_)
    hem = .022 + .020 * np.sin(th * 6.2 + .6) ** 2 * sm((th - .9) / .8); th0 = .10 + 1.45 * sm((.252 - y) / .16)
    return smax(smax(np.abs(d) - .0085, hem - y, .008), smax(y - .292, (th0 - th) * r * .8, .01), .008)
def band(lo, hi, bone): g = lambda P: np.maximum(cape(P[:, 0], P[:, 1], P[:, 2]), np.maximum(lo - P[:, 1], P[:, 1] - hi)); g.lo, g.hi = V(-.26, lo - .01, -.42), V(.26, hi + .01, .24); return g
c = m.shell('cape', DOVE, k=.02, tris=2800, bone='chest', res=.0052, ao=.3)
for lo, hi, bn in ((.19, .31, 'chest'), (.085, .195, 'dyn_c1'), (.0, .09, 'dyn_c2')): c.add(band(lo, hi, bn), bn, k=.0015)
c.ball('head', (0, .350, .035), (.166, .150, .158), k=.02).tube(['head', 'dyn_h1', 'dyn_h2'], [(0, .43, -.02), (.022, .492, -.075), (.068, .490, -.130), (.112, .428, -.160), (.122, .360, -.158)], [.075, .056, .042, .026, .010], n=12, k=.04)
c.torus('neck', (0, .262, .030), .106, .028, rot=(10, 0, 0), k=.02)
FO = (0, .336, .195); c.cut(ball(FO, (.122, .098, .150)), .012)
inside = field(lambda x, y, z: np.maximum(np.hypot(x, z - ZC) - rho(np.arctan2(np.abs(x), z - ZC), y), y - .262))
c.paint(LINE, inside).paint(TRIM, ball(FO, (.137, .112, .165)), only=field(lambda x, y, z: np.maximum(.06 - z, .20 - y)))
c.paint(TRIM, field(lambda x, y, z: y - (.040 + .020 * np.sin(np.arctan2(np.abs(x), z - ZC) * 6.2 + .6) ** 2 * sm((np.arctan2(np.abs(x), z - ZC) - .9) / .8))), only=field(lambda x, y, z: -(np.hypot(x, z - ZC) - rho(np.arctan2(np.abs(x), z - ZC), y))))
for t, y, r in ((2.42, .150, .034), (-2.52, .165, .030), (3.14, .195, .031), (1.80, .190, .027), (-1.86, .180, .030), (1.98, .098, .031), (-2.04, .092, .027), (2.72, .072, .029), (-2.86, .078, .034)):   # moulted-fur freckles
    q = rho(np.array([abs(t)]), np.array([y]))[0]; sl = (rho(np.array([abs(t)]), np.array([y + .01]))[0] - rho(np.array([abs(t)]), np.array([y - .01]))[0]) / .02; stick(c, (q * math.sin(t), y, ZC + q * math.cos(t)), (math.sin(t), -sl, math.cos(t)), oval(r, r * .86, 16), SPOT)
for p_, r in (((.112, .448, .030), .030), ((-.128, .432, .040), .026), ((.160, .345, -.030), .033), ((-.160, .360, -.040), .036), ((-.055, .435, -.100), .034), ((-.040, .497, .040), .021)): d_ = V(*p_) - V(0, .350, .035); stick(c, p_, d_ / V(.166, .150, .158) ** 2, oval(r, r * .9, 16), SPOT)
pl = m.shell('pearl', PEARL, k=.004, tris=160, ao=0, bone='chest'); pl.ball('chest', (0, .240, .168), .022)
m.decal('chest', pl, (-.006, .248, .19), (-.2, .3, 1), oval(.006, .005, 8), '#FFFFFF', rings=1, lift=.002, mat='eye')
no = m.shell('nose', INK, k=.008, tris=200, ao=0, bone='head'); no.ball('head', (0, .318, .188), (.021, .014, .013)).ball('head', (0, .309, .190), (.010, .010, .010))
a = np.linspace(math.pi, 2 * math.pi, 11); m.decal('jaw', b, (0, .286, .19), (0, -.12, 1), np.r_[np.c_[np.cos(a) * .021, np.sin(a) * .024], [(.012, .003), (0, .001), (-.012, .003)]], MOUTH, rings=2, lift=.0025)
m.decal('jaw', b, (0, .271, .19), (0, -.12, 1), oval(.011, .0065, 10), TONGUE, rings=1, lift=.0042)   # a proper giggle
for s in (1, -1):
    for u, v in ((.034, .298), (.046, .290), (.040, .282)): m.decal('head', b, (s * u, v, .19), (s * .45, -.05, 1), oval(.0032, .0032, 7), INK, rings=1, lift=.002)
    m.decal('head', b, (s * .092, .300, .15), (s * .85, -.05, 1), oval(.017, .011), BLUSH, lift=.002)
m.eyes(b, (.062, .347, .165), (.42, .02, 1), .031, iris='#3D4C86', style='round', tall=1.22, iris_scale=.90, look=(-.02, -.02))
m.save('creatures')
