import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Magnus: gentle giant of the fells. Barrel chest, chestnut beard in a fat plait, slouched knitted bonnet, cream fisherman's jumper, teal kilt with a plaid thrown over the shoulder, shepherd's crook.
SKIN, BEARD, OCHRE, OCHRED, CREAM, CREAMD, KILT, KILTD, LINE, BOOT, CLARET, BRASS, WOOD = '#EDB894', '#7A4630', '#E8A23C', '#C47E24', '#FBEFD6', '#E3CFA8', '#2F7A80', '#205A63', '#F2C75A', '#6B452F', '#B0344E', '#F0BE4C', '#A87448'
m = cast('magnus', 1.78, SKIN, iris='#3F7F78', brow='#5A3222', eye=.0268, tall=1.08, lid=.13, tilt=-.09, mouth=None, blush=.58, age=.35, kh=1.13, girth=1.36, sh=.160, lx=.086, hang=16, jaw=1.20, cheek=1.32, nose=1.6, nose_w=1.4, neck=1.25, tris=640, brow_kw=dict(th=.0175, w=.038, arch=.010, tilt=-.12, y=1.366)); m.extras['height'] = 1.8; S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
paws(m, size=1.10, fist='L', tris=450); shoe(m, BOOT, sole='#33272A', top=.165, fat=.08, lace=LINE, toe='#553523', r=.051, tris=360)
for q, b in ((1, 'legL2'), (-1, 'legR2')): m.lathe(b, S((m.lx + .004) * q, .145, .002), [(w * k, y * k) for w, y in ((.044, 0), (.050, .024), (.062, .08), (.066, .17), (.063, .232), (.073, .236), (.073, .276), (.060, .279))], [CREAM, CREAM, CREAM, CREAM, CREAMD, CREAMD, CREAMD], seg=10, smooth_angle=60); m.leaf(b, S((m.lx + .070) * q, .378, .012), S((m.lx + .076) * q, .300, .014), .026 * k, CLARET, thick=.006, up=(q, 0, 0), n=5, shape=.7)
legs(m, SKIN, r=(.066, .048, .044), to=.36, tris=110)
K = [(.42, .200, .178), (.60, .174, .152), (.72, .150, .126), (.86, .140, .118)]; sk = skirt(m, KILT, K, .425, .82, tris=380); n = 18; sk.bump = folds(m, .0050, n, .43, .68)
for i in range(n):   # stitched pleats: a thin raised line in every valley, gold on every third
    a = 2 * math.pi * (i + .5) / n; c = lambda y, a=a: (lambda rx, rz: S(rx * 1.45 * math.sin(a), y, rz * 1.45 * math.cos(a)))(np.interp(y, [p[0] for p in K], [p[1] for p in K]), np.interp(y, [p[0] for p in K], [p[2] for p in K]))
    if i % 3 == 1: strap(m, sk, [c(.700), c(.60), c(.50), c(.428)], .0070 * k, .0030 * k, LINE, n=5, wfn=m.body_w)
for y, w in ((.468, .012), (.575, .009)): belt(m, K, y - w / 2, y + w / 2, LINE, d=.0065, t=.002, seg=18)
P = fat([(.60, .150, .124), (.70, .146, .120)] + grow(MASC[2:], .014), .056, .018, at=.82); t = top(m, CREAM, P, y0=.685, tris=500); sleeves(t, m, (.066, .061, .053), to=.330); cuff(t, m, .292, .344, .060, CREAMD); t.paint(CREAMD, m.bf(lambda x, y, z: y - .728))
for r, y, w in ((.070, 1.106, .026),): loop(m, 'chest', S(0, y, -.002), (r * k * 1.12, r * 1.04 * k), (w * k, w * 1.15 * k), (12, 0, 0), CREAMD, seg=16, ts=5)
# plaid: a broad fold from the left shoulder to the right hip, pinned with brass, its end hanging down his back
fold = Puff(t, .003); path = [(.140, 1.080, -.03), (.126, 1.074, .06), (.060, .990, .16), (-.030, .885, .18), (-.115, .785, .15), (-.142, .742, .10)]; tail = [(.146, 1.078, .0), (.140, 1.055, -.08), (.128, .96, -.15), (.120, .86, -.17), (.116, .742, -.17)]
B.band(m, fold, path, [.078, .088, .096, .090, .080], .014, KILT, 11, weights=m.body_w); B.band(m, fold, tail, [.080, .088, .092, .094], .015, KILT, 8, weights=m.body_w)
for o, w, c in ((.018, .012, LINE),): B.band(m, Puff(t, .017), [(x + o * .72, y + o * .72, z) for x, y, z in path], w, .005, c, 9, weights=m.body_w); B.band(m, Puff(t, .018), [(x + o, y, z) for x, y, z in tail[1:]], w, .005, c, 5, weights=m.body_w)
c = V(*S(.108, 1.046, .1)); 
for _ in range(40): c = c + V(0, 0, 1) * float(np.clip(.022 * k - t.f(c[None])[0], -.03, .03))
ring(m, 'chest', c, (.35, .35, 1), .023 * k, .0055 * k, BRASS, seg=12, ts=5); blob(m, 'chest', c, [.011 * k, .011 * k, .008 * k], CLARET, seg=7, rows=5)
# sporran: a shaggy pouch on a chain
sp = around(m, K, .640, 0, .012 * k); blob(m, 'hips', sp + V(0, -.006, .004) * k, [.058 * k, .064 * k, .026 * k], '#FFF6E6', seg=12, rows=7); m.lathe('hips', sp + V(0, .026, .008) * k, [(.054 * k, -.006 * k), (.058 * k, .004 * k), (.044 * k, .030 * k), (0, .042 * k)], BRASS, seg=12, squash=(1, .58))
for x in (-.028, 0, .028): m.leaf('hips', sp + V(x, .012, .030) * k, sp + V(x * 1.1, -.052 - .012 * (x == 0), .034) * k, .020 * k, BEARD, thick=.008 * k, up=(0, 0, 1), n=5, shape=.72)
belt(m, P, .700, .726, BOOT, d=.004, t=.004, seg=20, buckle=BRASS)
# beard: broad and combed, a row of soft points, then the fat plait lying on his chest
bd = chinbeard(m, BEARD, drop=.052, wide=.114, full=.018, tache=.0195, curl=.006, tris=420, amp=.0045, bones=False); B.mouths(h, bd, 'open', y=1.2200, w=.0265, lip=None)
G = shades(BEARD, .36, .26); L = comb(m, G)
for s in (1, -1):
    for x0, y0, z0, x1, y1, z1, w in ((.098, 1.222, .040, .084, 1.128, .080, .026), (.076, 1.206, .082, .060, 1.108, .112, .028), (.046, 1.196, .118, .034, 1.092, .134, .027)): L([(x0 * s, y0, z0), (x0 * 1.03 * s, y0 * .5 + y1 * .5 + .006, z0 * .5 + z1 * .5 + .014), (x1 * s, y1, z1)], w, centre=(0, 1.20, .02), wide=.5, tip=2.0, th=.55, n=6)
PL = catmull([h.w((0, 1.176, .132)), h.w((0, 1.120, .146)), S(0, 1.030, .172), S(.004, .955, .188), S(.006, .895, .194)], 30); T_, N_, B_ = B.frames(PL / k, (0, 1.0, 0)); nL = 7
def wt(t_): names, W = B.chainw([('head', 0), ('chest', .34)], np.array([t_])); return {b: float(w) for b, w in zip(names, W[0]) if w > .01}
for i in range(nL):
    q = (i + .5) / nL; j = int(q * 29); s_ = 1 if i % 2 else -1; r = .036 * (1 - .26 * q); p, T1, N1, B1 = PL[j] / k, T_[j], N_[j], B_[j]
    B.sweep(m, [p + B1 * s_ * r - T1 * r * 1.4, p + B1 * s_ * r * .92 + N1 * r * .40 - T1 * r * .4, p + B1 * s_ * r * .30 + N1 * r * .42 + T1 * r * .8, p - B1 * s_ * r * .40 + T1 * r * 1.6], [r * .45, r * .90, r * .88, r * .30], [r * .45, r * .74, r * .72, r * .30], G, wt(q), 5, ROUND[:6], up=tuple(N1))
e = PL[-1] / k; B.sweep(m, [e + V(0, .016, 0), e, e - V(0, .014, 0)], [.021, .026, .021], [.020, .024, .020], OCHRE, 'chest', 4, OVAL8, up=(0, 0, 1))
for a in (-1, 0, 1): B.lock(m, [e, e + V(a * .014, -.024, .004), e + V(a * .016, -.050, .002)], .014, G, .8, 'chest', 5, (0, .75, 0))
# hair to the collar, and the bonnet
crop(m, BEARD, .004, 20, .009, (0, 1.150, -.130), temple=.036, brow=1.440, arc=2, nape=1.190, tris=240)
u = h.shell('bonnet', OCHRE, k=.030, tris=300, ao=.22); u.ball('head', (0, 1.440, -.022), (.156, .070, .162), (6, 0, 0)).ball('head', (-.034, 1.488, -.040), (.182, .058, .180), (8, 0, 13)); u.cut(plane((0, 1.398, 0), (0, 1, -.16)), .008)
loop(m, 'head', h.w((0, 1.404, -.014)), (.146 * h.q, .152 * h.q), (.0165 * h.q, .0260 * h.q), (-10, 0, 0), lambda i: OCHRED if i % 2 else '#D98F2E', seg=22, ts=5)
blob(m, 'head', h.w((-.046, 1.558, -.046)), .036 * h.q, CLARET, seg=9, rows=6)
f = grip(m, 'L'); Q = lambda h_, dy=0, dz=0: f(.018 + .11 * h_ - .75 * dz, h_ + dy, .030 + .10 * h_ + .66 * dz)   # leans out past the elbow, so it never cuts through the sleeve
pipe(m, 'handL', [Q(-.655), Q(-.30), Q(0), Q(.36), Q(.72), Q(.86), Q(.86, .085, .030), Q(.86, .105, .078), Q(.86, .065, .118), Q(.86, .012, .112), Q(.86, -.008, .088)], [.0125, .0145, .0155, .0160, .0165, .0165, .0170, .0175, .0170, .0150, .0110], WOOD, n=16, ts=6); loop(m, 'handL', Q(.700), (.021, .021), (.007, .020), f.rot, CLARET, seg=9, ts=4); m.lathe('handL', Q(-.655), [(.0150, -.02), (.0165, .03), (0, .032)], '#4A4458', seg=7, rot=f.rot)
m.save('humans')
