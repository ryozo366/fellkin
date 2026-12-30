"""Vanewing: a steeple-top swift with a weathercock's arrow for a crest and the whole compass rose for a tail."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wagfinch import *
SLATE, IRON, STEEL, GOLD, WHITE = '#6B7A99', '#363E56', '#C6D0E2', '#F7BC33', '#FFFDF4'
m = Model('vanewing', 1.3, gait='bird', bounce=.7, stride=1.0, tailWag=.6, energy=.8, gilded={SLATE: '#B24A34', IRON: '#4A2233', STEEL: '#F4D9A0', GOLD: '#FFE07A', WHITE: '#FFF3DA'})
m.bone('hips', (0, .540, -.040)).bone('chest', (0, .600, .100), 'hips').bone('neck', (0, .745, .165), 'chest').bone('head', (0, .820, .200), 'neck').bone('jaw', (0, .836, .330), 'head').bone('crest', (0, 1.00, .190), 'head')
m.bone('tail1', (0, .52, -.27), 'hips').bone('tail2', (0, .70, -.40), 'tail1')
m.bone2('wingL1', (.170, .765, .130), 'chest').bone2('wingL2', (.225, .570, -.080), 'wingL1').bone2('legL1', (.095, .39, .0), 'hips').bone2('legL2', (.105, .200, -.028), 'legL1').bone2('legL3', (.105, .05, .0), 'legL2')
b = fine(m, 'body', SLATE, k=.12, tris=2300, ao=.28)
b.ball('hips', (0, .515, -.130), (.142, .132, .230), rot=(-16, 0, 0)).ball('chest', (0, .590, .100), (.180, .178, .182)).ball('neck', (0, .740, .170), (.152, .115, .150)).ball('head', (0, .888, .205), (.176, .146, .178))
b.tube(['hips', 'tail1', 'tail1'], [(0, .505, -.23), (0, .535, -.315), (0, .590, -.360)], [.095, .058, .028], n=6, k=.08).ball2('legL1', (.098, .375, .000), (.076, .100, .092), k=.06).limb2('legL1', (.102, .32, -.010), (.106, .185, -.026), .060, .044, k=.04)
for s in (1, -1):   # feathered breeches
    for i in range(7): t = 2 * math.pi * i / 7; d = V(math.sin(t), 0, math.cos(t)); b.limb('legL1' if s > 0 else 'legR1', V(.106 * s, .200, -.026) + d * .022, V(.106 * s, .140, -.026) + d * .044, .030, .006, k=.02)
def bib(P, grow=0.0):
    x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; w = np.interp(y, [.40, .48, .54, .62, .72, .80, .88], [-.12, .0, .080, .124, .138, .166, .200])
    return smax(smax((x - w - grow) * .8, y - (.862 + .20 * x), .03), .10 - z, .03)
b.paint(GOLD, lambda P: smax(bib(P, .052), P[:, 1] - .690 - .2 * np.abs(P[:, 0]), .01)).paint(WHITE, bib)
cov = closed([(-.02, -.03), (.078, -.018), (.118, .08), (.122, .20), (.104, .31), (.074, .300), (.050, .365), (.014, .345), (-.012, .410), (-.048, .378), (-.072, .420), (-.102, .32), (-.110, .15), (-.084, .02)], 46)
for j, (pts, wd) in enumerate([([(.206, .590, -.030), (.216, .465, -.250), (.180, .390, -.560), (.110, .420, -.900)], .150), ([(.210, .650, -.050), (.222, .530, -.240), (.196, .455, -.480), (.146, .470, -.740)], .145), ([(.212, .700, -.060), (.226, .590, -.220), (.208, .525, -.400), (.176, .525, -.580)], .138)]):   # long iron scythes that cross behind
    l = sum(np.linalg.norm(np.diff(catmull(pts, 30), axis=0), axis=1)); petal(m, ['wingL1', 'wingL2'], blade(wd, l, 24, .46, .7), [(x - .022 + .014 * j, y, z) for x, y, z in pts], (.12, .84, -.52), .016, STEEL, IRON, inset=.86, cup=.8, split=(.30, .4))
petal(m, ['wingL1', 'wingL2'], cov, [(.138, .850, .190), (.206, .760, .110), (.236, .640, -.010), (.240, .530, -.160), (.226, .460, -.310)], (0, .78, -.62), .048, STEEL, SLATE, inset=.88, cup=1.6, split=(.55, .4))
R0 = V(0, .850, -.470); TILT = -30; RT = rotm(TILT, 0, 0)   # the compass rose, fanned back like a peacock's tail
def point(ang, ln, wd, c1, c2, z=0, h=.030, r0=.07):
    a = math.radians(ang); d, u = V(math.sin(a), math.cos(a), 0), V(math.cos(a), -math.sin(a), 0); q = [d * .01, u * wd + d * r0, d * ln, -u * wd + d * r0, d * r0 + V(0, 0, h), d * r0 - V(0, 0, h)]
    m.part('tail2', [R0 + RT @ (p + V(0, 0, z)) for p in q], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (1, 0, 5), (2, 1, 5), (3, 2, 5), (0, 3, 5)], [c1, c1, c2, c2, c1, c1, c2, c2], smooth_angle=20)
for a in (45, 135, 225, 315): point(a, .285, .060, SLATE, IRON, 0, .022, .080)
for a, l in ((0, .460), (90, .460), (180, .360), (270, .460)): point(a, l, .098, STEEL, IRON, 0, .040, .100)
rg = m.shell('ring', GOLD, k=.004, tris=560, ao=0, bone='tail2', res=.010); rg.torus('tail2', R0, .305, .0200, rot=(90 + TILT, 0, 0))
m.lathe('tail2', R0, [(0, -.072), (.046, -.058), (.068, 0), (.046, .058), (0, .072)], GOLD, seg=16, rot=(90 + TILT, 0, 0))
c = V(0, 1.018, .195); y = 1.138   # weathervane arrow on its post
m.lathe('crest', c, [(.026, 0), (.018, .03), (.016, .085), (.030, .092), (.040, .108), (.043, .122), (.036, .144), (.020, .158), (0, .162)], GOLD, seg=16, smooth_angle=60)
m.lathe('crest', (0, y, .195), [(0, -.235), (.016, -.23), (.016, .20), (0, .205)], IRON, seg=8, rot=(90, 0, 0))
t, bz = V(0, y, .195 + .370), .195 + .165
m.part('crest', [t, (.088, y, bz), (0, y + .094, bz), (-.088, y, bz), (0, y - .094, bz), (0, y, bz + .045)], [(0, 1, 2), (0, 2, 3), (0, 3, 4), (0, 4, 1), (5, 2, 1), (5, 3, 2), (5, 4, 3), (5, 1, 4)], GOLD, smooth_angle=20)
for k in range(4):
    u = rotm(0, 0, 45 + 90 * k) @ V(1, 0, 0); o = np.cross(u, V(0, 0, 1)) * .008; q = [V(0, y, z + .075) + u * h for z, h in ((.040, .006), (-.020, .092), (-.180, .104), (-.130, .006))]; m.part('crest', [p + o for p in q] + [p - o for p in q], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], STEEL, smooth_angle=20)
bk = m.shell('beak', IRON, k=.03, tris=300, ao=0, bone='head'); bk.limb('head', (0, .874, .322), (0, .866, .420), .060, .032).limb('head', (0, .866, .420), (0, .820, .466), .031, .005); bk.cut(inter(plane((0, .834, 0), (0, 1, 0)), plane((0, 0, .420), (0, 0, 1))), .004)
jw = m.shell('jaw', IRON, k=.01, tris=140, ao=0, bone='jaw'); jw.limb('jaw', (0, .835, .322), (0, .832, .408), .038, .014)
f = m.shell('feet', IRON, k=.02, tris=620, ao=.1, bone='legL2'); f.limb2('legL2', (.105, .26, -.030), (.105, .05, -.005), .032, .027)
toes = ((-28, .115), (0, .142), (28, .115), (180, .080))
for a, l in toes: r = math.radians(a); f.limb2('legL3', (.105, .040, .0), (.105 + math.sin(r) * l, .026, .0 + math.cos(r) * l), .032, .021)
for s in (1, -1):
    for a, l in toes: r = math.radians(a); d = V(math.sin(r) * s, 0, math.cos(r)); m.spike('legL3' if s > 0 else 'legR3', V(.105 * s, .030, .0) + d * l, V(.105 * s, .003, .0) + d * (l + .055), .019, GOLD, seg=6)
thrifty(m); stick = m.decal; SZ = .052
def lidded(bone, shell, c, n, outline, color, *a, **k):   # level half-lids: knows where north is, and is a little smug about it
    O = np.array(outline, float); h = SZ * 1.1
    if bone.startswith('eye') and color != '#FFFFFF': O[:, 1] = np.minimum(O[:, 1], (.78 if color == '#1B1826' else .65) * h - .02 * O[:, 0] * (1 if bone == 'eyeL' else -1))
    stick(bone, shell, c, n, O, color, *a, **k)
m.decal = lidded; m.eyes(b, (.092, .912, .350), (.54, .08, 1), SZ, iris='#F0A81E', white='#FFFFFE', style='round', tall=1.1, iris_scale=.9, look=(-.02, -.16))
for s in m.shells: s.mesh()   # then drop the body on its legs a little: a swift has short ones
m.shells = []; low = lambda y: np.interp(y, [-1, .10, .42, 2], [-1, .10, .31, 1.89])
for B in m.buf.values(): B['P'] = [np.c_[P[:, 0], low(P[:, 1]), P[:, 2]] * 1.06 for P in B['P']]
m.bones = {n: (V(p[0], float(low(p[1])), p[2]) * 1.06, par) for n, (p, par) in m.bones.items()}
m.save('creatures')
