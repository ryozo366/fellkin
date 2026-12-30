"""Conkit: scrappy red squirrel in a conker husk for a helmet. Its great curled brush runs out into a string, and the string into a polished conker."""
from fellkit import *
FUR, FURD, CREAM, HUSK, HUSKD, PITH, NUT, EYE, TWINE, DARK, LEAF, LEAFL, STALK = '#E2622B', '#A83A1C', '#FFE9C6', '#93BF45', '#6B9634', '#F4EDC4', '#7C3015', '#EBC99A', '#D9B57C', '#3A1D22', '#4E9A3F', '#A9CC4C', '#7A5238'
m = Model('conkit', .4, gait='biped', bounce=1.4, stride=.8, armSwing=1.2, gilded={FUR: '#F0B63A', FURD: '#C07A1E', CREAM: '#FFF6DC', HUSK: '#A03C5E', HUSKD: '#742846', PITH: '#FFEBCB', NUT: '#2C4478', TWINE: '#F4E3B4', LEAF: '#E0702E', LEAFL: '#F6B445', STALK: '#6A4634'})
m.bone('hips', (0, .145, 0)).bone('chest', (0, .165, 0), 'hips').bone('neck', (0, .200, .004), 'chest').bone('head', (0, .215, .006), 'neck').bone('jaw', (0, .226, .06), 'head').bone2('earL1', (.066, .312, -.012), 'head')
m.bone2('armL1', (.050, .176, .004), 'chest', posed=(0, 0, 40)).bone2('armL2', (.084, .140, .006), 'armL1').bone2('legL1', (.038, .098, 0), 'hips').bone2('legL2', (.052, .060, .014), 'legL1').bone2('legL3', (.054, .026, -.006), 'legL2')
TP = [(0, .098, -.040), (0, .076, -.108), (0, .165, -.160), (-.022, .285, -.146), (-.078, .398, -.120)]; TIP = (-.166, .404, -.082); STR = [TIP, (-.206, .368, -.040), (-.226, .318, -.002), (-.232, .280, .012)]
for i in range(1, 6): m.bone(f'tail{i}', TP[i - 1], f'tail{i-1}' if i > 1 else 'hips')
m.bone('dyn_c1', TIP, 'tail5').bone('dyn_c2', STR[2], 'dyn_c1')
grow = lambda f, e: lambda P: f(P) - e
b = m.shell('body', FUR, k=.022, tris=3300, ao=.3, res=.0042)
b.ball('hips', (0, .106, -.002), (.070, .058, .060)).ball('chest', (0, .160, .002), (.053, .050, .046)).limb('neck', (0, .175, .002), (0, .215, .006), .040, .046)
b.ball('head', (0, .264, .012), (.094, .079, .080)).ball2('head', (.050, .238, .044), (.046, .036, .040), k=.022).ball('head', (0, .239, .080), (.029, .022, .023), k=.02)
b.limb2('head', (.078, .240, .018), (.120, .214, -.010), .026, .003, k=.012)
# ears: small and round, each with the long tuft of a red squirrel
EAR = [ball((.072, .336, -.012), (.027, .038, .015), (0, 0, -18)), ball((-.072, .336, -.012), (.027, .038, .015), (0, 0, 18))]; b.add(EAR[0], 'earL1', .010).add(EAR[1], 'earR1', .010)
b.tube2('earL1', [(.079, .358, -.013), (.091, .398, -.018), (.118, .446, -.030)], [.0155, .0125, .0015], n=7, k=.008)
b.limb2('armL1', (.046, .178, .004), (.084, .140, .006), .021, .019).limb2('armL2', (.084, .140, .006), (.106, .115, .036), .018, .020).ball2('armL2', (.114, .106, .048), (.029, .028, .028), k=.010).ball2('armL2', (.094, .117, .058), (.010, .010, .013), k=.006)
b.ball2('legL1', (.048, .086, .004), (.040, .046, .048)).limb2('legL2', (.053, .062, .010), (.055, .026, -.004), .026, .021).ball2('legL3', (.057, .017, .032), (.026, .017, .052), k=.014)
b.tube(['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], [(0, .100, -.036), (0, .072, -.104), (0, .150, -.166), (-.014, .265, -.158), (-.050, .374, -.134), (-.112, .432, -.106), (-.166, .404, -.082)], [.020, .044, .060, .069, .064, .046, .008], n=17, k=.012)
for bn, a_, z_, r in (('tail3', (-.004, .200, -.180), (-.008, .300, -.262), .046), ('tail4', (-.032, .322, -.160), (-.046, .428, -.218), .044), ('tail2', (0, .100, -.150), (0, .170, -.248), .042)): b.limb(bn, a_, z_, r, .006, k=.030)   # brush of the tail
b.cut(plane((0, .002, 0), (0, 1, 0)), .007)
b.paint(CREAM, field(lambda x, y, z: np.maximum((np.hypot(x / .042, (y - .122) / .072) - 1) * .04, -z)))
b.paint2(CREAM, ball((.034, .226, .066), (.058, .030, .062), rot=(0, 0, 6)), only=field(lambda x, y, z: .190 - y)).paint2(CREAM, ball((.074, .338, .006), (.017, .028, .016), (0, 0, -18)))
b.paint2(FURD, field(lambda x, y, z: np.maximum(.366 - y + .010 * np.cos(z * 220), .078 - x)), only=field(lambda x, y, z: -.075 - z))
b.paint(FURD, field(lambda x, y, z: .372 - y + .16 * (x + .05) + .010 * np.sin(np.arctan2(z + .13, x + .05) * 5)), only=field(lambda x, y, z: z + .068 - .55 * np.clip(-x - .06, 0, 1)))
b.paint2(FURD, field(lambda x, y, z: np.linalg.norm(np.c_[x - .117, y - .102, z - .052], axis=1) - .036 + .003 * np.sin(np.arctan2(z - .03, x - .1) * 6)), only=field(lambda x, y, z: .074 - np.abs(x))).paint2(FURD, field(lambda x, y, z: np.maximum(y - .030 + .003 * np.sin(np.arctan2(z, x - .055) * 5), .018 - x)))
nose = m.shell('nose', DARK, k=.006, tris=130, ao=0, bone='head'); nose.ball('head', (0, .247, .100), (.0125, .009, .008))
m.decal('jaw', b, (0, .226, .098), (0, -.12, 1), [(-.021, .008), (-.010, .003), (0, .005), (.010, .003), (.021, .009), (.013, -.007), (.004, -.012), (-.006, -.011), (-.014, -.005)], DARK, rings=1); m.decal('jaw', b, (0, .226, .098), (0, -.12, 1), [(-.006, .0045), (.006, .0045), (.005, -.004), (-.005, -.004)], '#FFFFFF', rings=1, lift=.0052)
m.eyes(b, (.041, .268, .085), (.42, .02, 1), .0262, iris='#4E8A2E', style='round', tall=1.2, line=DARK, look=(-.02, .0))
for s in (1, -1): m.decal('head', b, (.043 * s, .3035, .078), (.35 * s, .15, 1), [(-s * .024, -.006), (-s * .022, .001), (s * .004, .009), (s * .024, .010), (s * .006, .003)], DARK, rings=1, lift=.003)
# husk helmet: domed, split in three, rimmed with pith
cc = V(0, .288, -.004); T = rotm(-20, 0, 0); hR = V(.110, .098, .106)
h = m.shell('helmet', HUSK, k=.008, tris=700, ao=.15, bone='head'); h.ball('head', cc, hR); up = T @ V(0, 1, 0)
h.cut(field(lambda x, y, z: ((np.c_[x, y, z] - cc) @ up) - .008 + .014 * np.cos(np.arctan2(x, z) * 3)), .005)
h.paint(PITH, field(lambda x, y, z: ((np.c_[x, y, z] - cc) @ up) - .024 + .014 * np.cos(np.arctan2(x, z) * 3)))
g = math.pi * (3 - 5 ** .5)
for i in range(28):
    v = 1 - (i + .5) / 28 * .72; q = i * g + .4; d = T @ V(math.sqrt(1 - v * v) * math.sin(q), v, math.sqrt(1 - v * v) * math.cos(q)); p = cc + d * hR
    if abs(d[0]) > .50 and p[1] > .29 and abs(p[2] + .014) < .034: continue
    n = norm(d / hR); m.spike('head', p - n * .004, p + n * (.030 if v < .9 else .036), .0120, HUSKD, seg=6)
# the stalk it fell from the tree by, and one leaflet still on it
m.lathe('head', cc + up * .092, [(.0125, 0), (.0085, .010), (.0075, .026), (.0110, .034), (0, .036)], STALK, seg=7, rot=(-34, 0, 10))
for a_, L_, w_ in ((14, .105, .044), (-46, .070, .030)): r_ = math.radians(a_); m.leaf('head', cc + up * .100, cc + up * .100 + V(-math.sin(r_) * L_, math.cos(r_) * L_ * .62, -math.cos(r_) * L_ * .72), w_, LEAF, thick=.005, up=(0, .7, .7), shape=.62, n=7, bend=.12, back=LEAFL)
# twine: chin strap and tail
def ribbon(bones, pts, widths, thick, color, side=(1, 0, 0), n=12, seg=6, mat='skin'):
    C = catmull(pts, n); u = np.linspace(0, 1, n); T_ = norm(np.gradient(C, axis=0)); S = norm(np.array(side, float) - (T_ @ np.array(side, float))[:, None] * T_); B = np.cross(T_, S); w = np.interp(u, np.linspace(0, 1, len(widths)), widths); h_ = np.minimum(w, thick); A = np.linspace(0, 2 * math.pi, seg, endpoint=False); P, N, W = [], [], []
    for i in range(n):
        f = np.clip(u[i] * len(bones) - .5, 0, len(bones) - 1); W_ = np.maximum(0, 1 - np.abs(np.arange(len(bones)) - f))
        for a in A: P.append(C[i] + S[i] * math.cos(a) * w[i] + B[i] * math.sin(a) * h_[i]); N.append(norm(S[i] * math.cos(a) / w[i] + B[i] * math.sin(a) / h_[i])); W.append(W_)
    F = np.array([t for i in range(n - 1) for j in range(seg) for k in [(j + 1) % seg] for t in ((i * seg + j, i * seg + k, (i + 1) * seg + k), (i * seg + j, (i + 1) * seg + k, (i + 1) * seg + j))]); P, N = np.array(P), np.array(N); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if np.einsum('ij,ij->i', fn, N[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    m.emit(mat, P, N, F, [color] * len(P), np.ones(len(P)), bones, np.array(W))
q = b.project(np.array([(x, y, z) for x, y, z in [(.092, .312, .006), (.098, .275, .022), (.096, .250, .030), (.084, .218, .034), (.048, .196, .044), (0, .190, .050)]])); q = q + b.grad(q) * .002; q = [tuple(p) for p in q]
ribbon(['head'], q + [mx(p) for p in q[-2::-1]], [.0042, .0042], .0042, TWINE, n=18, seg=5)
ribbon(['dyn_c1', 'dyn_c2'], [(-.150, .412, -.090)] + STR, [.0066, .0066], .0066, TWINE, n=14)
c = V(-.234, .243, .016); nut = m.shell('conker', NUT, k=.01, tris=420, ao=0, bone='dyn_c2'); nut.ball('dyn_c2', c, (.045, .041, .044)); nut.paint(EYE, ball(c + V(.012, -.016, .038), (.024, .018, .017)))
m.decal('dyn_c2', nut, c + V(-.012, .020, .03), (-.30, .5, 1), [(math.cos(t) * .010, math.sin(t) * .0055 + math.cos(t) * .003) for t in np.linspace(0, 6.283, 12, endpoint=False)], '#FFE7D2', rings=1, lift=.002)
m.lathe('dyn_c2', c + V(.001, .038, -.001), [(.0110, -.004), (.0110, .006), (.004, .011)], TWINE, seg=7); m.lathe('dyn_c1', TIP, [(.0110, -.010), (.0145, 0), (.0110, .010)], TWINE, seg=7, rot=(35, 0, 60))
# the great brush: flame-shaped locks in courses up the outside of the tail, a pale streak down the middle
up_ = lambda P: np.c_[P[:, 0] * 2 - .15 * (P[:, 1] > .25), np.full(len(P), 1.0), -.30 + .9 * (P[:, 1] - .18) * 2]
T_ = [((0, .082, -.100), (0, -.55, -1)), ((-.004, .150, -.158), (0, -.1, -1)), ((-.010, .220, -.156), (0, .1, -1)), ((-.022, .290, -.148), (0, .2, -1)), ((-.045, .350, -.138), (-.1, .45, -1))]
m.coat(b, [(o, d, 84, 5, .078, .046) for o, d in T_], up_, FUR, tip='#F59A55', root=FURD, far=.2, seed=3, axis=(0, 1, 0), lift=.30, sink=.08)
m.coat(b, [(o, d, 0, 1, .085, .036) for o, d in T_], up_, CREAM, root='#F0B27A', far=.2, seed=20, axis=(0, 1, 0), lift=.44, sink=.02)
m.save('creatures')
