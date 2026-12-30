"""Maylord: the leaf-clad figure of May morning. A walking cone of layered leaves, blossom crown, twig arms, and two bright eyes in the dark gap."""
from fellkit import *
DEEP, LEAF, FRESH, SHADE, BARK, PETAL, PINK, GOLD, EYE, HALO = '#2F7F45', '#56A845', '#93CF5B', '#231E36', '#8A5F42', '#FFF6EA', '#F59BB8', '#FFC247', '#FFE07A', '#C98B2E'
m = Model('maylord', 1.7, gait='biped', bounce=.9, stride=.7, energy=.9, armSwing=.55, radius=.55, gilded={DEEP: '#C2661F', LEAF: '#E59A2C', FRESH: '#FFD25E', BARK: '#5B3A52', PINK: '#8E6BD6', PETAL: '#F4EEFF', GOLD: '#FF7F6B', EYE: '#9FF0FF', HALO: '#3E8FB0'})
PROF = np.array([(0, .10), (.10, .50), (.34, 1), (.60, .84), (.82, .42), (1, .0)])
def blade(bone, base, tip, width, color, back=None, up=(0, 1, 0), curl=0., fold=.22, thick=.010, n=7, prof=PROF, mat='skin'):
    """Thick pointed leaf with a folded midrib; curl > 0 arches it towards `up`, so the tip droops back."""
    a, d = V(*base), V(*tip) - V(*base); L = np.linalg.norm(d); d = d / L; s = norm(np.cross(d, V(*up)) + 1e-9); q = norm(np.cross(s, d)); VV, FF, CC = [], [], []
    for t in np.linspace(0, 1, n):
        w = width * .5 * max(np.interp(t, prof[:, 0], prof[:, 1]), .015); c = a + d * L * t + q * curl * L * 4 * t * (1 - t); th = thick * (1 - .6 * t); VV += [c - s * w + q * fold * w, c + q * th, c + s * w + q * fold * w, c - q * th]
    for i in range(n - 1):
        for j in range(4): k = (j + 1) % 4; FF.append((i * 4 + j, (i + 1) * 4 + j, (i + 1) * 4 + k, i * 4 + k)); CC.append(back if back and j in (2, 3) else color)
    return m.part(bone, VV, FF, CC, mat, 60)
def weigh(bones, p, q, a=.30, b=.70):
    """Re-skin the part just added so it bends along p→q from the first bone to the second."""
    u, d = m.buf['skin'], V(*q) - V(*p); t = np.clip((u['P'][-1] - V(*p)) @ d / (d @ d), 0, 1); w = np.clip((t - a) / (b - a), 0, 1); w = w * w * (3 - 2 * w); ids = [m.order.index(x) for x in bones]
    u['J'][-1] = np.tile(ids + [0, 0], (len(t), 1)); u['W'][-1] = np.c_[1 - w, w, 0 * w, 0 * w]
def flower(bone, c, n, R, petal, centre=GOLD, twist=0.):
    """Five round petals and a golden heart, a closed solid of eighty triangles, facing n."""
    c, n = V(*c), norm(V(*n)); u = norm(np.cross(n, V(.1, 1, .05))); w = np.cross(n, u); K = 20; rad = (.94, 1.04, .94, .60); A = np.radians([(i // 4) * 72 + (13, 36, 59, 72)[i % 4] for i in range(K)]) + twist
    ring = lambda f, z: [c + (u * math.cos(a) + w * math.sin(a)) * R * f(i) + n * R * z(i) for i, a in enumerate(A)]
    VV = [c + n * R * .26] + ring(lambda i: .29, lambda i: .17) + ring(lambda i: rad[i % 4], lambda i: .20 if i % 4 != 3 else .05) + [c - n * R * .16]
    FF = [(0, 1 + (i + 1) % K, 1 + i) for i in range(K)] + [(1 + i, 1 + (i + 1) % K, 1 + K + (i + 1) % K, 1 + K + i) for i in range(K)] + [(1 + K + i, 1 + K + (i + 1) % K, 1 + 2 * K) for i in range(K)]
    m.part(bone, VV, FF, [centre] * K + [petal] * 2 * K, 'skin', 62)

OUT, REST = 58, 26
so, co = math.sin(math.radians(OUT)), math.cos(math.radians(OUT)); arm = lambda d, z=0, o=0: (.275 + so * d + co * o, .965 - co * d + so * o, .03 + z)
m.bone('hips', (0, .80, 0)).bone('chest', (0, .88, 0), 'hips').bone('neck', (0, 1.02, 0), 'chest').bone('head', (0, 1.08, 0), 'neck').bone('crest', (0, 1.44, -.01), 'head')
m.bone2('armL1', arm(0), 'chest', posed=(0, 0, REST)).bone2('armL2', arm(.27), 'armL1').bone2('armL3', arm(.50), 'armL2').bone2('legL1', (.15, .36, 0), 'hips').bone2('legL2', (.16, .20, .01), 'legL1').bone2('legL3', (.165, .07, 0), 'legL2')
m.bone('dyn_hem1', (0, .66, 0), 'hips').bone('dyn_hem2', (0, .42, 0), 'dyn_hem1').bone2('dyn_ribL1', (.10, 1.36, -.17), 'head').bone2('dyn_ribL2', (.17, 1.08, -.31), 'dyn_ribL1')
# the dark inside, with the gap cut into its hood
b = m.shell('inside', DEEP, k=.05, tris=1100, res=.013, ao=.3)
b.limb('dyn_hem1', (0, .40, 0), (0, .62, 0), .335, .300).limb('hips', (0, .62, 0), (0, .78, 0), .300, .265).limb('chest', (0, .78, 0), (0, 1.02, 0), .265, .205).ball('head', (0, 1.22, 0), (.215, .235, .205))
b.cut(rbox((0, 1.180, .255), (.24, .102, .100), .05), .02); b.paint(SHADE, rbox((0, 1.180, .24), (.26, .118, .130), .06))
m.eyes(b, (.078, 1.200, .155), (.06, 0, 1), .054, style='lantern', tall=1.26, glow=EYE, line=HALO)
q = np.linspace(-1, 1, 9); m.bone('mouth', (0, 1.122, .16), 'head').decal('mouth', b, (0, 1.122, .16), (0, 0, 1), np.r_[np.c_[q * .052, .020 * q * q], np.c_[q[::-1] * .052, .020 * q * q - .017 * (1 - q * q)]], EYE, mat='glow', rings=1)   # a crescent of the same light: it is smiling in there
# five skirts of leaves and a hood, darkest at the hem, freshest at the shoulders
rng = np.random.default_rng(7); jit = lambda k: rng.uniform(-k, k)   # hand-laid, not machine-cut
def tier(bones, y0, r0, y1, r1, n, w, color, back, off=0., curl=.10, N=5, front=None):
    for i in range(n):
        a = (i + off + jit(.13)) * math.tau / n; s, c = math.sin(a), math.cos(a); y, r = (y1 + jit(.032), r1 + jit(.016)) if front is None else front(a, y1, r1); p, q = (s * r0, y0, c * r0), (s * r, y, c * r); blade(bones[0], p, q, w, color, back=back, up=(s, .35, c), curl=curl, fold=-.16, thick=.014, n=N)
        if len(bones) > 1: weigh(bones, p, q, .1, .8)
tier(['dyn_hem1', 'dyn_hem2'], .47, .33, .140, .53, 14, .275, DEEP, DEEP, 0)
tier(['hips', 'dyn_hem1'], .65, .29, .290, .475, 13, .265, LEAF, DEEP, .5)
tier(['hips'], .82, .255, .470, .415, 12, .250, LEAF, DEEP, 0)
tier(['chest', 'hips'], .97, .215, .640, .355, 11, .235, FRESH, LEAF, .5)
tier(['chest'], 1.085, .190, .820, .300, 10, .215, FRESH, LEAF, 0)
tier(['head'], 1.43, .06, 1.15, .275, 11, .200, LEAF, DEEP, .5, .16, 6, lambda a, y, r: (y + .165 * max(0, math.cos(a)) ** 1.3, r - .004 * max(0, math.cos(a))))
for s in (1, -1): blade('head', (.016 * s, 1.322, .205), (.158 * s, 1.300 + .034, .218), .062, DEEP, back=LEAF, up=(.2 * s, .4, 1), curl=.14, fold=-.12, thick=.014, n=5)   # leaf brows, raised
for s in (1, -1): blade('head', (.012 * s, 1.066, .225), (.205 * s, 1.026, .225), .080, FRESH, back=LEAF, up=(.2 * s, .4, 1), curl=.16, fold=-.12, thick=.014, n=6)   # leaf moustache
blade('head', (0, 1.070, .215), (0, .905, .290), .120, FRESH, back=LEAF, up=(0, .3, 1), curl=.12, fold=-.14, thick=.014, n=6)
for s in (1, -1): blade('chest', (.150 * s, 1.085, .025), (.425 * s, .925, .045), .235, FRESH, back=LEAF, up=(.5 * s, 1, 0), curl=.14, fold=-.16, thick=.014, n=6)   # leaf epaulettes hide the shoulder joints
# twig arms and rooty feet
t = m.shell('twigs', BARK, k=.018, tris=950, res=.0095, ao=.2, bone='armL1')
t.tube2(['armL1', 'armL2'], [arm(-.03, 0, -.012), arm(.06, 0, .012), arm(.17, .01, -.012), arm(.27, 0, .014), arm(.39, .012, -.006), arm(.51, .02, .004)], [.040, .036, .030, .033, .026, .024], n=13)
for d, z, o in ((.15, .055, .0), (.165, -.005, .045), (.15, -.05, .0), (.075, .075, -.05)): t.limb2('armL3', arm(.50, .02), arm(.50 + d * .55, .02 + z * .8, o * .9), .022, .016, k=.012).limb2('armL3', arm(.50 + d * .55, .02 + z * .8, o * .9), arm(.50 + d, .02 + z, o * .7 - .012), .016, .007, k=.008)
t.limb2('armL1', arm(.13), arm(.20, -.02, .085), .017, .006, k=.02).limb2('armL2', arm(.31), arm(.375, .02, .075), .015, .006, k=.02)
t.limb2('legL1', (.15, .42, 0), (.16, .20, .01), .062, .052).limb2('legL2', (.16, .20, .01), (.165, .08, .0), .052, .056)
for x, z in ((.105, .115), (.170, .150), (.235, .105), (.165, -.085)): t.limb2('legL3', (.165, .060, .01), (x, .026, z + .03), .052, .024, k=.03)
t.cut(plane((0, .004, 0), (0, 1, 0)), .012)
for s, S in ((1, 'L'), (-1, 'R')):
    X = lambda p: (p[0] * s, p[1], p[2])
    for bn, p, q, w in ((f'arm{S}1', arm(.19, -.02, .078), arm(.27, -.03, .165), .085), (f'arm{S}2', arm(.37, .02, .070), arm(.45, .03, .150), .075), (f'arm{S}2', arm(.42, .0, -.012), arm(.52, -.02, -.105), .080)): blade(bn, X(p), X(q), w, FRESH, back=LEAF, up=(0, .3, 1), curl=.10, fold=.18, n=5)
# blossom: a crown, a swag across the chest, and a few strays in pairs
for i in range(10):   # the crown: a thick wreath, wider than the head
    a = i * math.tau / 10; big = i % 2 == 0; s, c = math.sin(a), math.cos(a); flower('head', (s * .238, 1.392 + (.018 if big else -.010), c * .228 - .005), (s, .55, c), .108 if big else .088, PETAL if big else PINK, twist=i)
    a += math.tau / 20; s, c = math.sin(a), math.cos(a); blade('head', (s * .205, 1.350, c * .200 - .005), (s * .315, 1.535 - .03 * (i % 2), c * .305 - .005), .125, LEAF if i % 2 else FRESH, back=DEEP, up=(s, .2, c), curl=.12, fold=-.16, thick=.012, n=5)
for a, y, R0, col in ((-62, .955, .056, PINK), (-38, .905, .066, PETAL), (-12, .872, .058, PINK), (14, .868, .070, PETAL), (40, .902, .058, PINK), (64, .955, .064, PETAL)):
    a = math.radians(a); r = .215 + (1.085 - y) * .42 + .030; flower('chest', (math.sin(a) * r, y, math.cos(a) * r), (math.sin(a), .30, math.cos(a)), R0, col, twist=a * 3)
for bn, a, y, r, R0, col in (('hips', 48, .555, .405, .066, PETAL), ('hips', 33, .515, .425, .050, PINK), ('hips', -72, .545, .410, .062, PETAL), ('hips', 170, .600, .395, .066, PETAL), ('hips', 154, .555, .415, .050, PINK), ('dyn_hem2', -28, .230, .500, .062, PETAL), ('dyn_hem2', -41, .265, .488, .048, PINK), ('dyn_hem2', 118, .235, .500, .060, PETAL)):
    a = math.radians(a); flower(bn, (math.sin(a) * (r + .026), y, math.cos(a) * (r + .026)), (math.sin(a), .38, math.cos(a)), R0 * 1.12, col, twist=a * 2)
# a posy on top: one great blossom, its companions, and a spray of new leaves
flower('crest', (0, 1.545, .060), (0, .62, 1), .128, PINK, twist=.3)
for s in (1, -1): flower('crest', (.105 * s, 1.500, -.030), (.95 * s, .85, .10), .092, PETAL, twist=.5 * s)
flower('crest', (0, 1.520, -.115), (0, .7, -1), .098, PINK, twist=.9)
for a, t, L, col in ((-34, 0, .22, FRESH), (0, -8, .27, LEAF), (34, 0, .22, FRESH), (-70, -14, .17, LEAF), (70, -14, .17, LEAF), (-20, -46, .19, LEAF), (20, -46, .19, FRESH)):
    r, q = math.radians(a), math.radians(t); blade('crest', (.02 * math.sin(r), 1.480, -.020), (math.sin(r) * L, 1.480 + math.cos(r) * math.cos(q) * L, -.020 + math.sin(q) * L), .100, col, back=DEEP, up=(0, .1, 1), curl=.08, fold=.18, n=6)
# two maypole ribbons down the back
RIB = np.array([(0, .75), (.1, 1), (.9, 1), (1, .55)])
for s, S in ((1, 'L'), (-1, 'R')): p, q = (.085 * s, 1.385, -.165), (.235 * s, .820, -.440); blade(f'dyn_rib{S}1', p, q, .085, PINK, back=PETAL, up=(.3 * s, .5, -1), curl=.09, fold=0, thick=.007, n=9, prof=RIB); weigh([f'dyn_rib{S}1', f'dyn_rib{S}2'], p, q)
m.swell('head', 1.30, whole=True)   # a big head carries the face at any distance
m.save('creatures')
