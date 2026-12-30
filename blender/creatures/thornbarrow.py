"""Thornbarrow: huge low-shouldered badger that has grown into the hill: a turfed burial mound on its back, a ring of tiny stones and a wind-bent hawthorn."""
from fellkit import *
CREAM, CHAR, TURF, FRINGE, EARTH, STONE, HAW, BARK, BERRY, CLAW, MOUTH, TONGUE, INK = '#FFF3DC', '#4B435C', '#7CBF50', '#3E9A48', '#9A6B45', '#CFC7B8', '#2F7F45', '#7A4E36', '#E8344C', '#E9DCC0', '#8C3247', '#E07C84', '#262031'
m = Model('thornbarrow', 1.9, gait='quad', bounce=.55, stride=.9, energy=.7, radius=.82, gilded={TURF: '#F5C451', FRINGE: '#E0982F', HAW: '#D9622F', EARTH: '#8C4A3C', CHAR: '#6B3350', BERRY: '#3FB7C4', STONE: '#F2E9DA', BARK: '#59405E', CREAM: '#FFF6E6'})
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
def claw(bone, pts, r, color, K=7, n=4):
    """Curved tapering claw."""
    C = catmull(pts, n + 1); T = norm(np.gradient(C, axis=0)); VV = []
    for i in range(n): u = norm(np.cross(T[i], V(1, .1, 0))); w = np.cross(T[i], u); q = r * (1 - .62 * (i / n) ** 1.6); VV += [C[i] + (u * math.cos(a) + w * math.sin(a) * .85) * q for a in np.linspace(0, math.tau, K, endpoint=False)]
    m.part(bone, VV + [C[-1]], [(i * K + j, i * K + (j + 1) % K, (i + 1) * K + (j + 1) % K, (i + 1) * K + j) for i in range(n - 1) for j in range(K)] + [((n - 1) * K + j, (n - 1) * K + (j + 1) % K, n * K) for j in range(K)], color, 'skin', 70)

m.bone('hips', (0, 1.02, -.36)).bone('chest', (0, .80, .08), 'hips').bone('neck', (0, .74, .42), 'chest').bone('head', (0, .70, .60), 'neck').bone('jaw', (0, .600, .84), 'head').bone2('earL1', (.205, .85, .685), 'head')
m.bone2('legFL1', (.40, .66, .20), 'chest').bone2('legFL2', (.47, .38, .19), 'legFL1').bone2('legFL3', (.49, .14, .20), 'legFL2').bone2('legBL1', (.33, .62, -.52), 'hips').bone2('legBL2', (.39, .36, -.56), 'legBL1').bone2('legBL3', (.41, .13, -.58), 'legBL2')
m.bone('tail1', (0, .64, -.86), 'hips').bone('tail2', (0, .62, -1.02), 'tail1')
b = m.shell('body', CHAR, k=.13, tris=2560, res=.0160, ao=.35)
bodyH, bodyC, dome = ball((0, .68, -.44), (.42, .37, .44)), ball((0, .72, .14), (.47, .42, .42)), ball((0, .99, -.17), (.55, .47, .66))
b.add(bodyH, 'hips').add(bodyC, 'chest').ball('neck', (0, .70, .46), (.36, .32, .30))
b.ball('head', (0, .690, .800), (.300, .245, .270)).ball('head', (0, .580, 1.040), (.130, .092, .170), k=.10).ball2('head', (.165, .600, .880), (.125, .100, .135), k=.08)
b.limb2('head', (.23, .60, .82), (.375, .505, .74), .075, .016, k=.05).limb2('head', (.25, .70, .76), (.405, .650, .66), .070, .016, k=.05)
ear = ball((.245, .905, .690), (.084, .092, .048), (0, 0, -28)); b.add(ear, 'earL1', .03).add(ball((-.245, .905, .690), (.084, .092, .048), (0, 0, 28)), 'earR1', .03)
b.ball2('legFL1', (.42, .60, .20), (.185, .28, .225)).limb2('legFL2', (.465, .42, .19), (.485, .20, .20), .165, .158).ball2('legFL3', (.495, .105, .275), (.178, .108, .205), k=.06)
b.ball2('legBL1', (.345, .54, -.52), (.185, .25, .24)).limb2('legBL2', (.39, .38, -.57), (.41, .18, -.58), .148, .138).ball2('legBL3', (.415, .095, -.515), (.145, .095, .180), k=.06)
for d in (-.105, -.035, .035, .105): b.ball2('legFL3', (.498 + d, .070, .425 - abs(d) * .45), (.042, .058, .060), k=.022)
for d in (-.080, 0, .080): b.ball2('legBL3', (.418 + d, .062, -.375 - abs(d) * .4), (.044, .052, .055), k=.022)
b.tube(['tail1', 'tail2'], [(0, .64, -.84), (0, .60, -.98), (0, .62, -1.12)], [.13, .12, .03], n=6)
lobes = lambda a, n, d: -d * np.abs(np.cos(a * n / 2)) ** .8
def skirt(base, n, d, off=0.): return field(lambda x, y, z: base + .95 * np.maximum(0, z - .10) - .10 * np.clip(-(z + .5), 0, .5) + lobes(np.arctan2(z + .15, x * 1.25) + np.pi / 2 + off, n, d) - y)
soil, turf = skirt(.74, 12, .085, math.pi / 12), skirt(.86, 12, .13)
def layer(core, out, edge, bone):
    """A blanket `out` metres thick over a body shape, ending in a scalloped edge."""
    f = lambda P: smax(core(P) - out, edge(P), .04); f.lo, f.hi = V(-.7, .3, -1.0), V(.7, 1.6, .7); b.add(f, bone, .03); return f
for core, out, bone in ((bodyH, .055, 'hips'), (bodyC, .055, 'chest'), (dome, 0, 'hips')): layer(core, out, turf, bone)
b.cut(plane((0, .006, 0), (0, 1, 0)), .03)
stripe = lambda P: smin(smin(limb((.075, .632, 1.165), (.150, .700, 1.045), .020, .066)(P), limb((.150, .700, 1.045), (.180, .860, .890), .070, .084)(P), .08), limb((.180, .860, .890), (.19, .84, .55), .084, .10)(P), .04)
ruff = lambda P: np.minimum(limb((.23, .60, .82), (.375, .505, .74), .088, .030)(P), limb((.25, .70, .76), (.405, .650, .66), .082, .030)(P))
b.paint(CREAM, ball((0, .655, .90), (.44, .30, .34)), ball((0, .44, .42), (.22, .24, .20)), ball((0, .60, -1.08), (.16, .16, .13)))
b.paint2(CHAR, lambda P: np.minimum(stripe(P), ear(P) - .02)).paint2(CREAM, ruff).paint2(CREAM, ball((.310, 1.005, .690), (.085, .065, .10)))
tail = lambda P: .185 - limb((0, .63, -.90), (0, .60, -1.12), .01, .01)(P); b.paint(EARTH, lambda P: np.maximum(soil(P), tail(P))).paint(TURF, lambda P: np.maximum(turf(P) - .012, tail(P)))
mouth(b, .567, 1.240, [(0, .024), (.008, .002), (.036, -.010), (.070, .004), (.100, .034)], .016, .125, ball((0, .548, 1.10), (.055, .070, .075)), tris=200)
for s in (1, -1): claw('head', [(.072 * s, .580, 1.150), (.078 * s, .545, 1.160), (.076 * s, .512, 1.150)], .017, CREAM, K=6, n=3)
nose = m.shell('nose', INK, k=.02, tris=120, ao=0, bone='head'); nose.ball('head', (0, .635, 1.190), (.064, .044, .040)).ball('head', (0, .612, 1.198), (.036, .032, .028))
m.decal('head', nose, (0, .655, 1.23), (0, .5, 1), [(math.cos(t) * .022 - .014, math.sin(t) * .008) for t in np.linspace(0, 6.283, 10, endpoint=False)], '#A79DB8', rings=1, lift=.008)
eyes(b, (.160, .708, 1.035), (.46, .06, 1), .058, '#D89A34', tall=1.12, at=.74, droop=.06, look=(-.02, -.04), e=.0022)
for s in (1, -1):   # wise, grassy eyebrows
    for x, y, z, L, a, c in ((.205, .800, .985, .175, 78, TURF), (.165, .812, 1.010, .150, 48, FRINGE), (.130, .806, 1.030, .120, 14, TURF)): t = math.radians(a); blade('head', (x * s, y - .020, z - .010), ((x + math.sin(t) * L) * s, y + math.cos(t) * L * .8 + .012, z - .055 - .25 * L), .066, c, back=FRINGE, up=(.2 * s, .5, 1), curl=.16, fold=.18, thick=.012, n=5)
for s, S in ((1, 'L'), (-1, 'R')):
    for d in (-.105, -.035, .035, .105): x, z = .498 + d, .460 - abs(d) * .45; claw(f'legF{S}3', [(x * s, .085, z), ((x + d * .10) * s, .088, z + .080), ((x + d * .18) * s, .058, z + .155), ((x + d * .2) * s, .008, z + .195)], .036, CLAW)
    for d in (-.080, 0, .080): x, z = .418 + d, -.345 - abs(d) * .4; claw(f'legB{S}3', [(x * s, .070, z), ((x + d * .1) * s, .066, z + .055), ((x + d * .15) * s, .010, z + .110)], .030, CLAW, n=3)
# the ring of tiny stones
top = lambda x, z: .99 + .47 * math.sqrt(max(0, 1 - (x / .55) ** 2 - ((z + .17) / .66) ** 2))
st = m.shell('stones', STONE, k=.004, tris=600, res=.0115, ao=.3, bone='hips'); rng = np.random.default_rng(4)
for i in range(8):
    a = (i + .5) * math.tau / 8; x, z = math.sin(a) * .345, -.19 + math.cos(a) * .40; h = (.125, .150, .115, .140, .160, .120, .145, .130)[i]; y = top(x, z); st.box('hips', (x, y + h * .55, z), (.052, h, .034), .024, rot=(math.cos(a) * 9 + rng.uniform(-4, 4), math.degrees(a), -math.sin(a) * 9 + rng.uniform(-4, 4)))
# the barrow's doorway: two uprights and a capstone round a dark passage, looking out over the badger's head
for s in (1, -1): st.box('hips', (.105 * s, 1.225, .392), (.042, .130, .048), .026, rot=(-10, 6 * s, 3 * s))
st.box('hips', (0, 1.355, .372), (.185, .040, .068), .028, rot=(-8, 0, 2)); m.cube('hips', (0, 1.200, .345), (.085, .140, .050), INK, rot=(-10, 0, 0))
# hawthorn, bent flat by a lifetime of west wind: everything streams towards the tail
tr = m.shell('trunk', BARK, k=.03, tris=300, res=.011, ao=.2, bone='hips')
tr.tube('hips', [(.0, 1.40, -.080), (.020, 1.52, -.030), (.0, 1.64, -.085), (-.015, 1.745, -.245), (.0, 1.800, -.430)], [.078, .050, .044, .036, .022], n=12).tube('hips', [(.0, 1.62, -.070), (.100, 1.690, -.150), (.150, 1.720, -.290)], [.034, .026, .016], n=6)
for a in (0, 1.3, 2.6, 3.9, 5.2): tr.limb('hips', (.0, 1.45, -.07), (math.cos(a) * .12, 1.425, -.07 + math.sin(a) * .12), .030, .012)
cr = m.shell('crown', HAW, k=.030, tris=680, res=.015, ao=.45, bone='hips')
for c, r in (((-.01, 1.775, -.150), (.135, .070, .120)), ((-.02, 1.835, -.310), (.185, .085, .185)), ((.03, 1.870, -.500), (.165, .080, .190)), ((-.05, 1.845, -.690), (.125, .058, .170)), ((.0, 1.820, -.860), (.070, .034, .120)), ((.170, 1.745, -.330), (.110, .055, .160)), ((.165, 1.735, -.500), (.065, .034, .110))): cr.ball('hips', c, r, rot=(-6, 0, 0))
for x, y, z in ((.075, 1.735, -.060), (-.115, 1.765, -.095), (.275, 1.730, -.280), (.215, 1.705, -.420), (-.200, 1.815, -.260), (.040, 1.950, -.380), (.095, 1.945, -.440), (-.150, 1.855, -.520), (-.120, 1.810, -.740), (.030, 1.800, -.920)):
    P = cr.project(np.array([[x, y, z]]), 8)[0]; m.lathe('hips', tuple(P - V(0, .030, 0)), [(.0, 0), (.026, .010), (.034, .031), (.024, .052), (0, .060)], BERRY, seg=7)
# tufts of longer grass, grouped
for x, z, n in ((.30, .27, 3), (-.36, .16, 3), (.44, -.36, 3), (-.36, -.58, 3), (.10, -.72, 3)):
    y = top(x, z) - .02
    for i in range(n): a = (i - 1) * .75 + math.atan2(x, z + .17); blade('hips', (x + (i - 1) * .02, y, z), (x + math.sin(a) * .11 + x * .10, y + (.17 if i == 1 else .12), z + math.cos(a) * .10), .050, TURF if i == 1 else FRINGE, up=(-math.sin(a), .2, -math.cos(a)), curl=.10, thick=.010, n=4)
m.save('creatures')
