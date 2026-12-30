"""Brambrock: stocky upright badger whose head looks out of a great bramble hedge: a leafy ruff from shoulder to shoulder with red berries, thorny canes and forearm guards of bark."""
from fellkit import *
CREAM, CHAR, HEDGE, LEAF, BERRY, BARK, WOOD, MOUTH, TONGUE, INK = '#FFF3DC', '#4B435C', '#2F7F45', '#74BC4C', '#E8344C', '#8B5A38', '#DDB070', '#8C3247', '#F08A8E', '#262031'
m = Model('brambrock', 1.0, gait='biped', bounce=1.1, stride=.85, radius=.36, armSwing=.8, gilded={HEDGE: '#B8762A', LEAF: '#F5C451', BERRY: '#3FB7C4', CHAR: '#6B3350', BARK: '#59405E', WOOD: '#E9C9A0', CREAM: '#FFF6E6'})
grow = lambda f, e: lambda P: f(P) - e
def stroke(bone, sh, c, n, pts, w, color, up=(0, 1, 0), lift=.004, seg=12, ends=.35):
    """Tapered ink line projected onto a shell; pts are (u, v) metres, +u = the viewer's right."""
    n = norm(V(*n)); U = norm(np.cross(V(*up), n)); W = np.cross(n, U); Q = catmull([(*p, 0) for p in pts], seg)[:, :2]; T = norm(np.gradient(Q, axis=0)); h = w * .5 * (ends + (1 - ends) * np.sin(np.linspace(0, np.pi, seg)))[:, None]
    O = np.c_[-T[:, 1], T[:, 0]] * h; Q = np.vstack([Q + O, Q - O]); P = V(*c) + Q[:, :1] * U + Q[:, 1:] * W + n * .25 * m.height
    for _ in range(60): P = P - n * np.clip(sh.f(P), 0, None)[:, None] * .85
    F = np.array([t for i in range(seg - 1) for t in ((i, i + seg, i + seg + 1), (i, i + seg + 1, i + 1))]); m.emit('eye', P + n * lift, np.tile(n, (2 * seg, 1)), F, [color] * (2 * seg), np.ones(2 * seg), [bone], np.ones((2 * seg, 1)))
def eyes(sh, c, n, size, iris, tall=1.22, at=1.3, droop=0., look=(-.02, -.02), e=.0013, shut=INK):
    """Bright eyes whose own shape is trimmed by the upper lid, so nothing floats off the head. at: lid height; droop > 0 sinks outwards (gentle), < 0 inwards (keen)."""
    h, IR, T, K = size * tall, size * .8, np.linspace(0, math.tau, 26, endpoint=False), np.linspace(0, math.tau, 12, endpoint=False)
    for s, sx in (('L', 1), ('R', -1)):
        cc, nn, eb = (c[0] * sx, *c[1:]), (n[0] * sx, *n[1:]), 'eye' + s; m.bone(eb, cc, 'head').bone('lid' + s, cc, 'head'); ix, iy = look[0] * size * 6 * sx, look[1] * size
        low = lambda u: at * h - droop * u * sx - .16 * u * u / size; el = lambda rx, ry, x=0, y=0, up=0: [(u, min(v, low(u) + up)) for u, v in zip(np.cos(T) * rx + x, np.sin(T) * ry + y)]; dot = lambda r, x, y: [(math.cos(t) * r + x, math.sin(t) * r * 1.15 + y) for t in K]
        D = lambda o, color, k, **kw: m.decal(eb, sh, cc, nn, o, color, e * k, **kw); D(el(size * 1.17, h * 1.13, 0, .085 * h, size * .08), INK, 1); D(el(size, h), '#FFFFFF', 2.2); D(el(IR, h * .85, ix, iy), iris, 3.4, mul=lambda q: .62 + .38 * np.clip((iy - q[1]) / (h * .7) + .5, 0, 1))
        D(el(IR * .52, h * .48, ix, iy), '#14111E', 4.6, rings=2); D(dot(IR * .36, ix - IR * .34, iy + h * .28), '#FFFFFF', 6, rings=1); D(dot(IR * .17, ix + IR * .36, iy - h * .3), '#FFFFFF', 6, rings=1)
        if at < 1.1: stroke(eb, sh, cc, nn, [(u, low(u)) for u in np.linspace(-1.12, 1.12, 9) * size], size * .22, INK, lift=e * 5, seg=10, ends=.5)
        x = np.linspace(-1, 1, 14); v = lambda x: -.22 * h - .42 * h * x * x; m.decal('lid' + s, sh, cc, nn, np.r_[np.c_[x * size * 1.12, v(x) + size * .13], np.c_[x[::-1] * size * 1.12, v(x[::-1]) - size * .13]], shut, e * 2, rings=1)
class Skin:
    """The body as it is before the mouth is cut out of it."""
    def __init__(s, sh): s.prims = list(sh.prims)
    def f(s, P):
        d = None
        for g, _, k in s.prims: v = g(P); d = v if d is None else smin(d, v, k)
        return d
def mouth(b, y, z, pts, w, under, tongue, color=CREAM, tris=230, chin=99.):
    """Carve a hinged lower jaw out of the muzzle, so a closed mouth is only a smile line. pts: that line for x > 0, relative to height y; z: just in front of the lips; under: depth of the chin; chin: its half-width, for faces too broad to swing whole."""
    e, whole, (X, Y) = .0022 * m.height, Skin(b), zip(*pts); q = np.array([[X[-1], y + Y[-1], z]])
    while whole.f(q)[0] > 0: q[0, 2] -= e * .5
    yc, zc = q[0, 1:]; lo, hi = V(-2.2 * X[-1], y - under, zc - under * 1.6), V(2.2 * X[-1], yc + under * .2, z + under * .2); top = lambda x: y + np.interp(np.abs(x), X[2:], Y[2:]) + w * .05 - 1.2 * np.maximum(0, np.abs(x) - X[-1])
    J = lambda P: smax(smax((P[:, 1] - top(P[:, 0])) * .8, (zc - e - 1.3 * (yc - P[:, 1]) - P[:, 2]) * .61, e), np.maximum(lo[1] - P[:, 1], (np.hypot(P[:, 0] / chin, np.minimum(P[:, 1] - yc, 0) / under) - 1) * min(chin, under)), e); f = lambda P: smax(whole.f(P) - e * 1.4, J(P), e); f.lo, f.hi = lo, hi
    def ao(*p):   # the same soft occlusion as the face around it, so the seam stays invisible
        P = np.c_[p]; N = norm(np.stack([whole.f(P + o) - whole.f(P - o) for o in np.eye(3) * 1e-4], 1)); d = .055 * m.height ** .7; return 1 - b.ao * np.clip(sum(np.clip((d * k - whole.f(P + N * d * k)) / (d * k), 0, 1) for k in (1, 2.2)) * .675, 0, 1)
    j = m.shell('jaw', color, k=0, tris=tris, res=(hi - lo).max() / 40, ao=0, bone='jaw').shade(ao); j.add(f, 'jaw'); inside = lambda P: whole.f(P) + e * 2.2
    j.paint(MOUTH, inside).paint(TONGUE, lambda P: np.maximum(tongue(P), inside(P) + e)); b.cut(grow(J, -e * 2.6), e); b.paint(MOUTH, lambda P: np.maximum(J(P), whole.f(P) + e * 1.5))   # the jaw laps over the rim, so no gap shows
    for s in (1, -1): stroke('head', whole, (0, y, z), (0, -.1, 1), [(u * s, v) for u, v in pts], w, INK, lift=e * 2.4, ends=.55)
PROF = np.array([(0, .10), (.10, .50), (.34, 1), (.60, .84), (.82, .42), (1, .0)])
def blade(bone, base, tip, width, color, back=None, up=(0, 1, 0), curl=0., fold=.22, thick=.010, n=7, prof=PROF, mat='skin'):
    """Thick pointed leaf with a folded midrib; curl > 0 arches it towards `up`, so the tip droops back."""
    a, d = V(*base), V(*tip) - V(*base); L = np.linalg.norm(d); d = d / L; s = norm(np.cross(d, V(*up)) + 1e-9); q = norm(np.cross(s, d)); VV, FF, CC = [], [], []
    for t in np.linspace(0, 1, n):
        w = width * .5 * max(np.interp(t, prof[:, 0], prof[:, 1]), .015); c = a + d * L * t + q * curl * L * 4 * t * (1 - t); th = thick * (1 - .6 * t); VV += [c - s * w + q * fold * w, c + q * th, c + s * w + q * fold * w, c - q * th]
    for i in range(n - 1):
        for j in range(4): k = (j + 1) % 4; FF.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + k, i * 4 + k)); CC.append(back if back and j in (2, 3) else color)
    return m.part(bone, VV, FF, CC, mat, 60)

OUT, REST = 50, 30   # arms are sculpted 50 degrees out and come to rest 20 degrees out
so, co = math.sin(math.radians(OUT)), math.cos(math.radians(OUT))
arm = lambda d, z=0, o=0: (.215 + so * d + co * o, .545 - co * d + so * o, z)
m.bone('hips', (0, .47, -.01)).bone('chest', (0, .50, 0), 'hips').bone('neck', (0, .60, .01), 'chest').bone('head', (0, .66, .05), 'neck').bone('crest', (0, .880, .09), 'head').bone('jaw', (0, .705, .130), 'head')
m.bone2('earL1', (.122, .845, .045), 'head').bone2('armL1', arm(0), 'chest', posed=(0, 0, REST)).bone2('armL2', arm(.16), 'armL1', posed=(14, 0, 0)).bone2('armL3', arm(.32), 'armL2')
m.bone2('legL1', (.115, .27, 0), 'hips').bone2('legL2', (.135, .15, .012), 'legL1').bone2('legL3', (.140, .06, 0), 'legL2').bone('tail1', (0, .27, -.14), 'hips').bone('tail2', (0, .27, -.21), 'tail1')
m.bone2('dyn_caneL1', (.225, .800, -.115), 'chest').bone2('dyn_caneL2', (.375, .860, -.100), 'dyn_caneL1')
b = m.shell('body', CHAR, k=.05, tris=2100, res=.0080)
b.ball('hips', (0, .285, -.005), (.205, .155, .172)).ball('chest', (0, .43, -.005), (.210, .160, .168)).ball('chest', (0, .540, -.01), (.222, .092, .130)).limb('neck', (0, .58, 0), (0, .69, .04), .10, .10)
b.ball('head', (0, .765, .080), (.172, .138, .142)).ball('head', (0, .716, .212), (.070, .046, .078), k=.05).ball2('head', (.100, .722, .112), (.074, .056, .072), k=.04)
b.limb2('head', (.135, .722, .082), (.204, .668, .050), .040, .009, k=.03).limb2('head', (.142, .772, .062), (.216, .742, .022), .038, .009, k=.03)
ear = ball((.140, .872, .045), (.047, .053, .027), (0, 0, -24)); b.add(ear, 'earL1', .016).add(ball((-.140, .872, .045), (.047, .053, .027), (0, 0, 24)), 'earR1', .016)
b.ball2('armL1', arm(.0), (.082, .080, .080)).limb2('armL1', arm(.02), arm(.16), .078, .066).limb2('armL2', arm(.16), arm(.32), .066, .062).ball2('armL3', arm(.372, .008), (.078, .070, .080), rot=(0, 0, OUT), k=.03)
b.ball2('legL1', (.120, .220, .010), (.105, .105, .115)).limb2('legL2', (.134, .15, .012), (.140, .075, -.002), .080, .070).ball2('legL3', (.144, .048, .040), (.080, .050, .102), k=.03)
for d in (-.042, 0, .042): b.ball2('legL3', (.146 + d * 1.1, .033, .122 - abs(d) * .35), (.028, .029, .032), k=.010).ball2('armL3', arm(.424 - abs(d) * .3, .012 + d * 1.1, .004), (.030, .034, .0245), k=.008)
b.tube(['tail1', 'tail2'], [(0, .27, -.13), (0, .27, -.20), (0, .295, -.25)], [.06, .062, .02], n=6); b.cut(plane((0, .004, 0), (0, 1, 0)), .016)
stripe = lambda P: smin(smin(limb((.042, .742, .278), (.084, .780, .205), .008, .050)(P), limb((.084, .778, .205), (.104, .855, .125), .050, .050)(P), .02), limb((.104, .855, .125), (.11, .845, -.05), .050, .06)(P), .02)
b.paint(CREAM, ball((0, .745, .135), (.245, .160, .175)), ball((0, .36, .14), (.135, .190, .11)), ball((0, .285, -.225), (.075, .075, .060))).paint2(CHAR, lambda P: np.minimum(stripe(P), ear(P) - .010)).paint2(CREAM, lambda P: np.minimum(limb((.135, .722, .082), (.204, .668, .050), .046, .016)(P), limb((.157, .769, .052), (.216, .742, .022), .042, .018)(P))).paint2(CREAM, ball((.176, .932, .046), (.047, .040, .06)))
mouth(b, .710, .310, [(0, .014), (.004, .001), (.019, -.005), (.038, .003), (.053, .018)], .0085, .070, ball((0, .698, .245), (.030, .034, .036)))
nose = m.shell('nose', INK, k=.012, tris=130, ao=0, bone='head'); nose.ball('head', (0, .749, .280), (.034, .024, .022)).ball('head', (0, .737, .284), (.019, .017, .015))
m.decal('head', nose, (0, .760, .305), (0, .5, 1), [(math.cos(t) * .012 - .007, math.sin(t) * .0045) for t in np.linspace(0, 6.283, 10, endpoint=False)], '#A79DB8', rings=1, lift=.004)
eyes(b, (.089, .782, .214), (.45, .06, 1), .040, '#A8642C', tall=1.18, at=.86, droop=-.02, e=.0014)
for s in (1, -1): m.spike('head', (.040 * s, .716, .272), (.043 * s, .688, .276), .0085, '#FFFFFF', seg=6)
# the hedge: a shaggy bramble ruff that rises behind the head from shoulder to shoulder
h = m.shell('hedge', HEDGE, k=.028, tris=560, res=.0105, ao=.45, bone='chest'); ARC = catmull([(-.235, .570, .015), (-.285, .680, -.055), (-.262, .820, -.110), (-.150, .915, -.140), (0, .945, -.145), (.150, .915, -.140), (.262, .820, -.110), (.285, .680, -.055), (.235, .570, .015)], 13)
for i, p in enumerate(ARC): h.ball('chest', tuple(p), .066 + .016 * (i % 2))
h.ball('chest', (0, .76, -.155), (.225, .165, .070)).ball('chest', (0, .60, -.135), (.190, .12, .095)).ball('chest', (0, .47, -.165), (.120, .12, .065)).ball('hips', (0, .36, -.165), (.075, .085, .050))
for i in range(6): a = math.radians(-62 + i * 24.8); h.ball('chest', (math.sin(a) * .200, .570 - .042 * math.cos(a), -.010 + math.cos(a) * .160), .056)
def leaf(bone, base, d, L, w, up, light=True, curl=.12, n=5): d = norm(V(*d)); blade(bone, base, V(*base) + d * L, w, LEAF if light else HEDGE, back=HEDGE, up=up, curl=curl, fold=.20, thick=.013, n=n)
C0 = V(0, .74, -.10)
for i in range(13):   # two rows round the ruff: long dark leaves behind, broad fresh ones lapping over the front
    p = ARC[i]; d = norm((p - C0) * V(1, 1, .3)); leaf('chest', p + d * .030 + V(0, 0, -.010), d + V(0, .06, -.12), .175, .135, (0, 0, 1), i % 4 == 2, curl=-.08)
    if i < 12: q = (p + ARC[i + 1]) / 2; d = norm((q - C0) * V(1, 1, .3)); leaf('chest', q - d * .062 + V(0, 0, .052), d + V(0, -.05, .26), .165, .150, (0, 0, 1), i % 3 != 1, curl=.13)
for i in range(7): a = math.radians(-66 + i * 22); leaf('chest', (math.sin(a) * .250, .586 - .030 * math.cos(a), .000 + math.cos(a) * .195), (math.sin(a) * .9, -.95, math.cos(a) * .75), .160, .140, (math.sin(a), 1, math.cos(a)), i % 2 == 0)
for y, z, n in ((.905, -.185, 3), (.80, -.220, 2), (.690, -.235, 3), (.580, -.240, 2), (.465, -.232, 2), (.375, -.210, 1)):
    for q in range(n): x = (q - (n - 1) / 2) * .135; leaf('chest' if y > .43 else 'hips', (x, y, z + abs(x) * .25), (x * 2.2, -1, -.45), .165, .145, (0, .5, -1), (q + n) % 2 == 0)
# berries: few, big and grouped
br = m.shell('berries', BERRY, k=.006, tris=720, res=.0056, ao=.3, bone='chest')
def berry(bone, c, r):
    br.ball(bone, c, r * .84)
    for i in range(9): y = 1 - 2 * (i + .5) / 9; q = math.sqrt(1 - y * y); a = i * 2.39996; br.ball(bone, (c[0] + math.cos(a) * q * r * .62, c[1] + y * r * .70, c[2] + math.sin(a) * q * r * .62), r * .48)
for p, r in (((.075, .528, .225), .043), ((-.245, .905, -.035), .045), ((-.185, .950, -.050), .036), ((.07, .640, -.280), .042)): berry('chest', p, r)
# thorny canes: one woven through the ruff, two that spring from it and hang a berry each
W = [ARC[i] + norm((ARC[i] - C0) * V(1, 1, .3)) * o + V(0, 0, f) for i, o, f in ((1, .055, .060), (2, .010, .088), (4, -.050, .085), (5, .020, .098), (7, .075, .060), (8, .020, .095), (10, -.040, .080), (11, .040, .070))]
c = m.shell('woven', BARK, k=.004, tris=330, res=.0075, ao=0, bone='chest'); c.tube('chest', W, [.012, .017, .018, .018, .017, .012], n=22); Q = catmull(W, 22)
for i in (3, 6, 9, 12, 15, 18): t = norm(Q[i + 1] - Q[i]); o = norm(np.cross(t, V(0, 0, 1)) * (1 if i % 2 else -1) + V(0, 0, .5)); m.spike('chest', Q[i] + o * .008, Q[i] + o * .050, .011, WOOD, seg=5)
for s, S in ((1, 'L'), (-1, 'R')):
    C = [(.215, .790, -.105), (.320, .880, -.110), (.425, .860, -.080), (.475, .765, -.045)]; C = [(x * s, y, z) for x, y, z in C]
    n = ['dyn_cane%s1' % S, 'dyn_cane%s2' % S]; c = m.shell('cane' + S, BARK, k=.004, tris=190, res=.0070, ao=0, bone=n[0]); c.tube(n, C, [.021, .018, .014, .009], n=11); Q = catmull(C, 11)
    for i in (3, 5, 7, 9): t = norm(Q[i + 1] - Q[i]); o = norm(np.cross(t, V(0, 0, 1))) * (1 if i % 4 == 1 else -1); m.spike(n[0 if i < 5 else 1], Q[i] + o * .009, Q[i] + o * .050 - t * .012, .011, WOOD, seg=5)
    berry(n[1], tuple(Q[-1] - V(0, .030, 0)), .038)
    for dx, dy, dz in ((.8, -.35, .35), (-.8, -.25, .35)): leaf(n[1], Q[-1], (dx * s, dy, dz), .105, .080, (0, 1, .2))
# bark forearm guards: ridged, flared at the elbow, pale cut wood at both rims
for sx, S in ((1, 'L'), (-1, 'R')):
    K, VV, FF, CC = 18, [], [], []; rows = ((.128, .082, 0), (.120, .118, 1), (.142, .114, 1), (.205, .098, 1), (.270, .092, 1), (.292, .094, 1), (.288, .072, 0))
    for d, r, w in rows: VV += [(lambda q: (q[0] * sx, q[1], q[2]))(arm(d + w * .007 * math.sin(i * 2.4 + 1), math.sin(i * math.tau / K) * (r + (.008 * w if i % 2 else 0)), math.cos(i * math.tau / K) * (r + (.008 * w if i % 2 else 0)))) for i in range(K)]
    for a_ in range(len(rows) - 1):
        for i in range(K): FF.append((a_ * K + i, a_ * K + (i + 1) % K, (a_ + 1) * K + (i + 1) % K, (a_ + 1) * K + i)); CC.append(BARK if a_ in (2, 3) else WOOD)
    m.part('arm%s2' % S, VV, FF, CC, smooth_angle=28)
for d in (-.042, 0, .042):
    for s, S in ((1, 'L'), (-1, 'R')): p = V(*arm(.440 - abs(d) * .3, .014 + d * 1.1, .006)); q = p + V(so, -co, 0) * .064 + V(0, 0, .016); m.spike(f'arm{S}3', (p[0] * s, p[1], p[2]), (q[0] * s, q[1], q[2]), .019, CREAM, seg=6); m.spike(f'leg{S}3', ((.146 + d * 1.1) * s, .032, .142 - abs(d) * .4), ((.148 + d * 1.25) * s, .010, .194 - abs(d) * .5), .017, CREAM, seg=6)
# bramble sprig on the brow
for a, L in ((8, .105), (-58, .090), (62, .085)): r = math.radians(a); d = V(math.sin(r), math.cos(r) * .9, .30); leaf('crest', V(0, .888, .100) + d * .012, d, L, .070, (0, -.2, 1), True, curl=.12)
br.ball('crest', (0, .902, .128), .021)
m.save('creatures')
