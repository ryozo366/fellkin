"""Conkeror: heavyweight squirrel champion, all shoulders and fists. Bark pauldrons, a husk helm plumed with a chestnut leaf, and a towering brush of a tail that swings a wrecking-ball conker."""
from fellkit import *
FUR, FURD, CREAM, HUSK, HUSKD, PITH, NUT, EYE, BARK, BARKL, BARKD, LEAF, LEAFL, DARK, TWINE = '#CE4F26', '#8E2F1B', '#FFE3BC', '#8DB843', '#5F8A30', '#F1EBBF', '#6E2A13', '#E6BF8C', '#7E5842', '#A98160', '#5E3F31', '#4E9A3F', '#A9CC4C', '#34191E', '#D3AC72'
m = Model('conkeror', 1.3, gait='biped', bounce=.8, stride=1.05, radius=.52, armSwing=.9, tailWag=.8, gilded={FUR: '#E8A92E', FURD: '#AD6A18', CREAM: '#FFF4D8', HUSK: '#97355A', HUSKD: '#6C2342', PITH: '#FFE9C6', NUT: '#2A4176', BARK: '#6A5A78', BARKL: '#9E8DB0', BARKD: '#4C4060', LEAF: '#D9632B', LEAFL: '#F6B445', TWINE: '#F1DEAE'})
m.bone('hips', (0, .45, 0)).bone('chest', (0, .58, .0), 'hips').bone('neck', (0, .84, .04), 'chest').bone('head', (0, .90, .07), 'neck').bone('jaw', (0, .940, .18), 'head').bone2('earL1', (.135, 1.12, .04), 'head')
m.bone2('armL1', (.268, .780, 0), 'chest', posed=(0, 0, 40)).bone2('armL2', (.405, .620, .0), 'armL1').bone2('legL1', (.105, .36, 0), 'hips').bone2('legL2', (.150, .225, .055), 'legL1').bone2('legL3', (.156, .09, -.02), 'legL2')
TP = [(0, .37, -.11), (0, .28, -.34), (-.02, .52, -.53), (-.07, .88, -.50), (-.20, 1.19, -.42)]; TIP = (-.485, 1.225, -.27); FC = V(-.640, .775, -.010); STR = [TIP, (-.590, 1.165, -.150), (-.632, 1.060, -.060), (-.640, .960, -.015)]
for i in range(1, 6): m.bone(f'tail{i}', TP[i - 1], f'tail{i-1}' if i > 1 else 'hips')
m.bone('dyn_c1', TIP, 'tail5').bone('dyn_c2', STR[2], 'dyn_c1')
grow = lambda f, e: lambda P: f(P) - e
b = m.shell('body', FUR, k=.06, tris=2550, res=.0118, ao=.3)
b.ball('hips', (0, .365, -.005), (.175, .130, .150)).ball('hips', (0, .490, .005), (.178, .135, .145)).ball('chest', (0, .690, .005), (.270, .185, .180)).ball2('chest', (.130, .835, -.02), (.165, .095, .125))
b.ball('head', (0, 1.000, .085), (.172, .148, .155)).ball2('head', (.090, .942, .140), (.094, .076, .082), k=.035).ball('head', (0, .955, .222), (.058, .046, .050), k=.035)
b.limb2('head', (.125, .950, .085), (.222, .895, .020), .056, .008, k=.025).limb2('head', (.120, .905, .080), (.185, .835, .035), .045, .008, k=.02)
EAR = [ball((s * .140, 1.165, .030), (.048, .072, .028), (0, 0, -16 * s)) for s in (1, -1)]; b.add(EAR[0], 'earL1', .018).add(EAR[1], 'earR1', .018).tube2('earL1', [(.156, 1.205, .028), (.176, 1.290, .012), (.225, 1.390, -.025)], [.029, .024, .003], n=7, k=.014)
# chest fluff, three hanging falls
FL = [ball((0, .760, .085), (.150, .095, .115)), limb((0, .730, .130), (0, .535, .215), .110, .012), limb((.080, .745, .115), (.112, .585, .200), .088, .010), limb((-.080, .745, .115), (-.112, .585, .200), .088, .010)]
for f in FL: b.add(f, 'chest', .030)
b.ball2('armL1', (.272, .775, .0), (.128, .118, .118), k=.05).limb2('armL1', (.275, .770, 0), (.405, .620, .0), .106, .082, k=.05).limb2('armL2', (.405, .620, .0), (.452, .558, .070), .084, .114, k=.045).limb2('armL2', (.452, .558, .070), (.515, .485, .155), .114, .086, k=.045)
b.ball2('armL2', (.552, .440, .198), (.112, .100, .108), rot=(0, 0, 40), k=.03).ball2('armL2', (.478, .478, .250), (.040, .037, .056), rot=(30, 0, 0), k=.016)
for u in (-.056, 0, .056): b.ball2('armL2', (.574 + u * .82, .398 + u * .72, .272), (.036, .037, .046), k=.012)
b.ball2('legL1', (.125, .330, .005), (.130, .130, .140)).limb2('legL1', (.138, .290, .025), (.155, .225, .050), .105, .080).limb2('legL2', (.155, .225, .050), (.162, .09, -.015), .076, .060).ball2('legL3', (.166, .050, .080), (.072, .050, .135), k=.035)
for dx in (-.042, 0, .042): b.ball2('legL3', (.168 + dx, .038, .190 - abs(dx) * .5), (.027, .032, .038), k=.012)
b.tube(['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], [(0, .38, -.09), (0, .275, -.32), (-.02, .48, -.545), (-.055, .82, -.530), (-.150, 1.15, -.455), (-.330, 1.320, -.350), (-.485, 1.225, -.270)], [.070, .135, .185, .208, .195, .140, .024], n=20, k=.04)
for bn, a_, z_, r in (('tail3', (-.02, .62, -.60), (-.03, .95, -.86), .150), ('tail4', (-.09, .99, -.53), (-.13, 1.33, -.72), .145), ('tail2', (0, .32, -.50), (0, .55, -.82), .135)): b.limb(bn, a_, z_, r, .018, k=.09)
b.cut(plane((0, .004, 0), (0, 1, 0)), .02)
b.paint(CREAM, lambda P: smax(np.min([f(P) for f in FL], axis=0) - .013, .045 + .22 * np.abs(P[:, 0]) - P[:, 2], .02)).paint(CREAM, field(lambda x, y, z: np.maximum((np.hypot(x / .118, (y - .46) / .150) - 1) * .11, .02 - z)))
b.paint2(CREAM, ball((.060, .925, .195), (.115, .058, .110), rot=(0, 0, 8)), only=field(lambda x, y, z: .845 - y)).paint2(CREAM, ball((.144, 1.172, .062), (.030, .052, .030), (0, 0, -16)))
b.paint2(FURD, field(lambda x, y, z: np.maximum(1.222 - y + .018 * np.cos(z * 60), .12 - x)), only=field(lambda x, y, z: -.20 - z))
b.paint2(FURD, field(lambda x, y, z: np.linalg.norm(np.c_[x - .560, y - .430, z - .215], axis=1) - .142 + .014 * np.sin(np.arctan2(z - .13, x - .5) * 6)), only=field(lambda x, y, z: .36 - np.abs(x))).paint2(FURD, field(lambda x, y, z: np.maximum(y - (.090 + .012 * np.sin(np.arctan2(z, x - .16) * 5)), .05 - x)))
b.paint(FURD, field(lambda x, y, z: 1.075 - y + .16 * (x + .1) + .022 * np.sin(np.arctan2(z + .46, x + .15) * 5)), only=field(lambda x, y, z: z + .21 + .55 * np.minimum(0, x + .14)))
nose = m.shell('nose', DARK, k=.01, tris=170, ao=0, bone='head'); nose.ball('head', (0, .976, .268), (.026, .018, .016)).ball('head', (0, .966, .268), (.014, .014, .013))
m.decal('jaw', b, (0, .930, .255), (0, -.15, 1), [(-.064, .020), (-.032, .005), (0, .009), (.032, .005), (.064, .026), (.042, -.014), (.012, -.030), (-.018, -.027), (-.044, -.010)], DARK, rings=2); m.decal('jaw', b, (0, .930, .255), (0, -.15, 1), [(-.018, .007), (.018, .007), (.015, -.014), (-.015, -.014)], '#FFFFFF', rings=1, lift=.007)
m.height, H_ = 0.9, m.height; m.eyes(b, (.074, 1.022, .222), (.46, .02, 1), .0385, iris='#5E9A2E', style='fierce', tall=1.16, line=DARK, look=(-.02, -.04)); m.height = H_   # eye layers sit at a lift that suits the size of this head
for s in (1, -1): m.decal('head', b, (.076 * s, 1.078, .210), (.40 * s, .2, 1), [(-s * .052, -.024), (-s * .050, .002), (s * .012, .024), (s * .060, .030), (s * .014, .004)], DARK, rings=1, lift=.006)
def spikes(bone, c, R, up, n, lo, L, r, skip=None):
    g = math.pi * (3 - 5 ** .5); up = norm(V(*up)); a = norm(np.cross(up, V(0, 0, 1) if abs(up[2]) < .9 else V(1, 0, 0))); e = np.cross(up, a)
    for i in range(n):
        v = 1 - (i + .5) / n * (1 - lo); q = i * g; d = up * v + (a * math.cos(q) + e * math.sin(q)) * math.sqrt(max(0, 1 - v * v)); p = c + d * R; nn = norm(d / np.asarray(R, float) if np.ndim(R) else d)
        if skip and skip(p, d): continue
        m.spike(bone, p - nn * L * .12, p + nn * L, r, HUSKD, seg=6)
# helm
cc = V(0, 1.050, .060); T = rotm(-20, 0, 0); up = T @ V(0, 1, 0); hR = V(.196, .176, .186)
h = m.shell('helm', HUSK, k=.012, tris=480, ao=.15, bone='head'); h.ball('head', cc, hR); h.cut(field(lambda x, y, z: ((np.c_[x, y, z] - cc) @ up) - .020 + .024 * np.cos(np.arctan2(x, z) * 3)), .008); h.paint(PITH, field(lambda x, y, z: ((np.c_[x, y, z] - cc) @ up) - .050 + .024 * np.cos(np.arctan2(x, z) * 3)))
spikes('head', cc, hR, up, 24, .32, .056, .021, lambda p, d: (abs(p[0]) > .10 and abs(p[2] - .03) < .06 and p[1] > 1.08) or (abs(p[0]) < .06 and p[2] < .09 and p[1] > 1.15))
for a, L, w in ((0, .36, .120), (40, .32, .108), (-40, .32, .108), (78, .23, .085), (-78, .23, .085)):   # chestnut-leaf plume
    r = math.radians(a); base = V(0, 1.205, .005); tip = base + V(math.sin(r) * L, math.cos(r) * L * .72, -math.cos(r) * L * .72 - .02); m.leaf('head', base, tip, w, LEAF, thick=.014, up=(0, .7, .7), shape=.66, n=8, bend=.12, back=LEAFL)
# bark pauldrons
def bark(side, c, r, K, f0, f1, off, jag, cols):
    """A plate of split bark: K rough staves bent over the shoulder, each with its own height, colour and broken end."""
    bn = 'chest'; PS = np.radians(np.linspace(-74, 50, K + 1)); FI = 6
    for j in range(K):
        fe = f1 - jag[j % len(jag)]; o = off[j % len(off)]; V_, F_ = [], []; A = np.radians(np.linspace(f0, fe, FI))
        for d in (0, -.030):
            for p in (PS[j] + .012, PS[j + 1] - .012): V_ += [V(side * (c[0] + (r[0] + o + d) * math.cos(p) * math.sin(a)), c[1] + (r[1] + o + d) * math.cos(p) * math.cos(a), c[2] + (r[2] + o * .5) * math.sin(p)) for a in A]
        q = lambda s_, t_, i: s_ * 2 * FI + t_ * FI + i
        for i in range(FI - 1): F_ += [(q(0, 0, i), q(0, 1, i), q(0, 1, i + 1), q(0, 0, i + 1)), (q(0, 0, i), q(0, 0, i + 1), q(1, 0, i + 1), q(1, 0, i)), (q(0, 1, i), q(1, 1, i), q(1, 1, i + 1), q(0, 1, i + 1))]
        F_ += [(q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(0, 1, 0)), (q(0, 0, FI - 1), q(0, 1, FI - 1), q(1, 1, FI - 1), q(1, 0, FI - 1))]; m.part(bn, V_, F_, cols[j % len(cols)], smooth_angle=38)
for sd in (1, -1):
    bark(sd, (.262, .775, .0), (.182, .160, .165), 6, -54, 62, (0, .014, .004, .016, .002, .010), (14, 2, 10, 0, 9, 16), (BARK, BARKD, BARK, BARKL, BARKD, BARK))
    bark(sd, (.256, .790, .0), (.196, .180, .145), 4, -60, 16, (0, .012, .004, .010), (8, 0, 10, 4), (BARKL, BARK, BARKL, BARK))
# flail
def rope(bones, pts, r, color, n=16, seg=7):
    C = catmull(pts, n); T_ = norm(np.gradient(C, axis=0)); S = norm(np.cross(T_, V(.2, .3, 1))); B = np.cross(T_, S); P, N, W = [], [], []; u = np.linspace(0, 1, n)
    for i in range(n):
        f = np.clip(u[i] * len(bones) - .5, 0, len(bones) - 1); W_ = np.maximum(0, 1 - np.abs(np.arange(len(bones)) - f)); q = r * (1.0 if i % 2 else 1.28)
        for a in np.linspace(0, 2 * math.pi, seg, endpoint=False): d = S[i] * math.cos(a) + B[i] * math.sin(a); P.append(C[i] + d * q); N.append(d); W.append(W_)
    F = np.array([t for i in range(n - 1) for j in range(seg) for k in [(j + 1) % seg] for t in ((i * seg + j, i * seg + k, (i + 1) * seg + k), (i * seg + j, (i + 1) * seg + k, (i + 1) * seg + j))]); P, N = np.array(P), np.array(N); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if np.einsum('ij,ij->i', fn, N[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    m.emit('skin', P, N, F, [color] * len(P), np.ones(len(P)), bones, np.array(W))
rope(['dyn_c1', 'dyn_c2'], [(-.450, 1.250, -.290)] + STR, .030, TWINE, n=13, seg=6); m.lathe('dyn_c1', TIP, [(.044, -.035), (.056, 0), (.044, .035)], TWINE, seg=8, rot=(40, 0, 60))
fc = FC; R = .200; op = norm(V(-.10, .06, 1)); hs = m.shell('husk', HUSK, k=.012, tris=600, ao=.12, bone='dyn_c2'); hs.ball('dyn_c2', fc, R)
sd_ = norm(V(1, .28, .10)); ln_ = norm(V(-.28, 1, 0)); mer = lambda P: np.abs((P - fc) @ sd_); gap = lambda P: .098 - .34 * np.clip(np.abs((P - fc) @ ln_) - .02, 0, 1); hs.cut(lambda P: np.maximum(mer(P) - gap(P), -((P - fc) @ op)), .012)
hs.paint(PITH, lambda P: np.maximum(mer(P) - gap(P) - .024, -((P - fc) @ op) + .02))
nt = m.shell('nut', NUT, k=.01, tris=300, ao=0, bone='dyn_c2'); nt.ball('dyn_c2', fc + op * .012, R - .022); nt.paint(EYE, ball(fc + op * (R - .02) + V(0, -.075, 0), (.055, .037, .04)))
m.decal('dyn_c2', nt, fc + op * R + V(-.02, .05, 0), op, [(math.cos(t) * .024, math.sin(t) * .038 + math.cos(t) * .008) for t in np.linspace(0, 6.283, 12, endpoint=False)], '#F8D9C0', rings=1, lift=.004)
spikes('dyn_c2', fc, R, -op, 34, -.62, .078, .028, lambda p, d: (d @ op > .30 and abs((p - fc) @ sd_) < .135) or d[1] > .93)
# the towering brush: flame-shaped locks in courses up its outside, a pale streak down the middle
up_ = lambda P: np.c_[P[:, 0] * .7 - .35 * (P[:, 1] > .85), np.full(len(P), 1.0), -.35 + 1.1 * np.maximum(0, P[:, 1] - .62)]
T_ = [((0, .300, -.30), (0, -.6, -1)), ((-.015, .455, -.525), (0, -.15, -1)), ((-.035, .660, -.540), (0, .1, -1)), ((-.055, .860, -.525), (0, .2, -1)), ((-.105, 1.040, -.485), (-.1, .35, -1))]
m.coat(b, [(o, d, 84, 5, .245, .150) for o, d in T_], up_, FUR, tip='#F2904E', root=FURD, far=.6, seed=3, axis=(0, 1, 0), lift=.28, sink=.08)
m.coat(b, [(o, d, 0, 1, .260, .115) for o, d in T_], up_, CREAM, root='#EBA66C', far=.6, seed=20, axis=(0, 1, 0), lift=.42, sink=.02)
m.save('creatures')
