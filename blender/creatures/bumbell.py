"""Bumbell: a fuzzy striped bumblebee that is also the grip of a brass handbell; the bell is its abdomen and it rings as it flies."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wagfinch import *
PLUM, PLUMD, CREAM, BRASS, BRASSD, ROSE, WING, LILAC = '#8A4A80', '#5E2F5E', '#FFF3DC', '#F0B63C', '#C98422', '#EE6F9C', '#FFFAF0', '#D3BDF0'
m = Model('bumbell', .4, gait='float', buzz=1, tailWag=.8, gilded={PLUM: '#2F7F86', PLUMD: '#1F5563', CREAM: '#F4FBEF', BRASS: '#FFE08A', BRASSD: '#E0A93E', ROSE: '#FF9A5C', WING: '#FFFCEB', LILAC: '#FFD9A0'})
m.bone('hips', (0, .185, -.01)).bone('chest', (0, .215, .0), 'hips').bone('head', (0, .245, .012), 'chest').bone('mouth', (0, .2135, .118), 'head').bone('tail1', (0, .170, -.018), 'hips').bone('dyn_clap', (0, .120, -.026), 'tail1')
m.bone2('armL1', (.076, .196, .050), 'chest').bone2('wingL1', (.045, .285, -.085), 'chest').bone2('wingL2', (.050, .250, -.085), 'wingL1')
b = fine(m, 'body', PLUM, k=.035, tris=2350, ao=.26, edge=.0135)
b.ball('chest', (0, .196, -.004), (.102, .058, .098)).ball('head', (0, .260, .008), (.116, .102, .108))
tuft = lambda bone, c, d, r, l: b.limb(bone, c, tuple(V(*c) + norm(V(*d)) * l), r, .011, k=.024)
for n, y0, y1, r0, r1, rr, o in ((10, .186, .152, .072, .122, .040, .5), (10, .212, .190, .078, .120, .036, 0)):   # two shaggy rows of ruff
    for i in range(n): a = 2 * math.pi * (i + o) / n; c = V(math.sin(a), 0, .95 * math.cos(a)); b.limb('chest', c * r0 + V(0, y0, -.004), c * r1 + V(0, y1, -.004), rr, .009, k=.020)
b.tube('head', [(0, .340, .010), (0, .374, -.010), (0, .386, -.042)], [.022, .015, .004], n=6, k=.024)   # one windswept tuft
wob = lambda x, z, n, d: d * np.cos(np.arctan2(x, z) * n)
def face(x, y, z): x = np.abs(x); return smax(smin((np.hypot((x - .044) / .062, (y - .258) / .058) - 1) * .055, (np.hypot(x / .070, (y - .214) / .040) - 1) * .045, .02), .030 - z, .012)
stripe = lambda x, y, z: np.maximum(np.abs(y - .262 - wob(x, z, 10, .006)) - .0165, z - .06)
b.paint(CREAM, field(lambda x, y, z: smin(smin(y - .206 - wob(x, z, 10, .006), face(x, y, z), .030), stripe(x, y, z), .012)))
up = closed([(0, -.014), (.020, .010), (.038, .055), (.052, .110), (.054, .158), (.038, .196), (.008, .212), (-.024, .200), (-.042, .160), (-.040, .108), (-.026, .055), (-.014, .012)], 36); lo = closed([(0, -.012), (.018, .010), (.032, .050), (.034, .094), (.016, .124), (-.012, .122), (-.032, .092), (-.032, .050), (-.016, .010)], 26)
petal(m, 'wingL1', up, [(.036, .282, -.090), (.100, .322, -.112), (.172, .362, -.118), (.236, .386, -.104)], (-.45, .85, .28), .011, WING, LILAC, inset=.76, cup=1.0)
petal(m, 'wingL2', lo, [(.040, .250, -.092), (.092, .250, -.114), (.158, .236, -.118)], (0, 1, .2), .010, WING, LILAC, inset=.72, cup=1.0)
ROT = (5, 0, 0); BC = (0, .172, -.012); prof = [(0, .014), (.036, .012), (.058, .002), (.067, -.014), (.071, -.034), (.0745, -.050), (.080, -.068), (.0905, -.086), (.108, -.102), (.121, -.112), (.1225, -.120), (.114, -.126), (.086, -.104), (.064, -.060), (.050, -.010), (0, -.004)]
m.lathe('tail1', BC, prof, [BRASS] * 4 + [PLUM] * 2 + [BRASS] * 2 + [BRASSD] * 3 + [PLUMD] * 4, seg=24, rot=ROT, smooth_angle=60)   # brass with a plum enamel stripe: bell and bee at once
for r_, y_ in ((.0705, -.0335), (.0795, -.0675)): m.lathe('tail1', BC, [(r_ - .004, y_ + .006), (r_ + .0035, y_ + .003), (r_ + .0045, y_ - .002), (r_ - .002, y_ - .006)], BRASSD, seg=24, rot=ROT, smooth_angle=70)
c = m.shell('clap', BRASSD, k=.01, tris=240, ao=0, bone='dyn_clap'); c.limb('dyn_clap', (0, .130, -.014), (0, .054, -.021), .009, .009).ball('dyn_clap', (0, .033, -.022), .031)
ar = m.shell('arms', PLUMD, k=.014, tris=420, ao=.1, bone='armL1'); ar.limb2('armL1', (.072, .200, .048), (.112, .176, .088), .018, .017).ball2('armL1', (.115, .174, .092), (.021, .020, .021))
m.bone2('antL1', (.032, .345, .036), 'head').bone2('antL2', (.062, .402, .040), 'antL1').bone2('dyn_rL', (.122, .412, .048), 'antL2')
for s, q in (('L', 1), ('R', -1)): ribbon(m, [f'ant{s}1', f'ant{s}2', f'dyn_r{s}'], [(q * x, y, z) for x, y, z in ((.030, .335, .034), (.040, .385, .034), (.078, .422, .040), (.124, .410, .050), (.142, .362, .056), (.128, .326, .052))], [(q * -.5, .3, .8), (q * .3, .8, .6), (q * .9, .3, .5)], (.016, .026, .036, .042), *((ROSE, PLUMD)[::q]), th=.007, n=14, fork=.6)
thrifty(m); m.eyes(b, (.050, .256, .110), (.44, .04, 1), .0265, iris='#6B3FA0', style='round', tall=1.2, iris_scale=.88, look=(-.02, -.02))
m.decal('mouth', b, (0, .221, .114), (0, -.1, 1), [(-.016, .005), (-.007, .001), (.007, .001), (.016, .005), (.011, -.006), (0, -.0115), (-.011, -.006)], '#7A2B4E', rings=1)
for s in (1, -1): m.decal('head', b, (s * .086, .224, .086), (.8 * s, 0, 1), [(math.cos(t) * .013, math.sin(t) * .008) for t in np.linspace(0, 6.283, 14, endpoint=False)], '#FFB3B8', rings=2, lift=.003)
m.save('creatures')
