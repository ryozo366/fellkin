import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Match steward: marigold turban in crisp crossing folds, neat black beard, hi-vis tabard with silver bands, radio on the chest.
SKIN, BEARD, TURB, TURBD, VIS, VISD, SILV, NAVY, NAVYD, TROU, BOOT = '#BE7E54', '#33283A', '#F29A2E', '#B65F14', '#D8F03C', '#A9C21C', '#E9EEF2', '#3A4A80', '#2B3862', '#43436A', '#2B2838'
m = cast('steward', 1.76, SKIN, iris='#5A3320', brow=BEARD, eye=.0268, tall=1.10, lid=.12, tilt=-.02, mouth=None, blush=.34, kh=1.07, girth=1.10, sh=.146, lx=.080, hang=12, jaw=1.10, cheek=1.12, chin=.002, nose=1.3, nose_w=1.15, tris=820, brow_kw=dict(th=.0125, w=.035, arch=.008, tilt=-.04, y=1.358)); S, H, k, h = m.S, m.H, m.kb, m.h
paws(m, size=1.04, tris=540); shoe(m, BOOT, sole='#1E1C28'); trews(m, TROU, .075, .060, .055, .056, tris=480)
P = [(.60, .158, .124), (.70, .152, .120)] + grow(MASC[2:], .010); t = top(m, NAVY, P, y0=.69, tris=760); sleeves(t, m, (.056, .051, .046), to=.330); cuff(t, m, .306, .342, .050, NAVYD)
slit = lambda y: .006 + .50 * np.clip(y - .985, 0, 1); v = layer(m, t, VIS, .013, .665, arm=(.110, .072), front=lambda x, y, z: np.where(z > 0, slit(y) - np.abs(x), -1.), neck=(1.05, .080, .070), tris=560); v.paint(VISD, m.bf(lambda x, y, z: y - .684))
for y in (.745, .862): belt(m, P, y - .018, y + .018, SILV, d=.0165, t=.003, seg=22)
for s in (1, -1): B.band(m, v, [(.086 * s, .880, .15), (.086 * s, .97, .15), (.086 * s, 1.045, .11), (.088 * s, 1.085, .02), (.088 * s, 1.050, -.10), (.088 * s, .97, -.14), (.088 * s, .880, -.14)], .031, .0045, SILV, 15)
B.band(m, Puff(t, .010), [(0, y, .16) for y in (1.02, .92, .80, .672)], .010, .005, VISD, 7); collar(m, Puff(t, .018), '#F4F6FA', r=(.050, .058, .084), y=(1.098, 1.136, 1.080), gap=11, point=.026)
strap(m, t, [S(0, 1.075, .1), S(0, 1.04, .11), S(0, .98, .12)], .012 * k, .005 * k, '#C9402F', n=5)   # tie
c = V(*S(-.088, .985, .1)); c[2] = 0
for _ in range(60): c = c + V(0, 0, 1) * float(np.clip(.012 * k - v.f(c[None])[0], -.02, .02))
m.cube('chest', c, (.021 * k, .036 * k, .013 * k), '#262433', bevel=.005); m.cube('chest', c + V(0, .010, .014) * k, (.013 * k, .010 * k, .003 * k), '#8FA0B8'); pipe(m, 'chest', [c + V(-.010, .03, 0) * k, c + V(-.010, .088, 0) * k], .0045 * k, '#262433', n=2, smooth=False); m.cube('chest', c + V(.010, .041, 0) * k, (.005 * k, .007 * k, .005 * k), '#F05A4A')
pocket(m, v, S(.086, .955, .16), (.030 * k, .021 * k), '#FFFFFF', n=(.2, 0, 1), t=.009); pocket(m, v, S(.086, .962, .17), (.021 * k, .006 * k), NAVY, n=(.2, 0, 1), t=.012)
bd = chinbeard(m, BEARD, drop=.022, wide=.101, tache=.0110, tris=560, curl=.002); B.mouths(h, bd, 'open', y=1.2215, w=.0245, lip=None)
# turban: a dome, then folds laid alternately from each side, crossing in a clean inverted V over the brow
B.scalp(h, BEARD, drop=1.236, tris=170, brow_y=1.36, temple=-.030, arc=3); u = h.shell('turban', TURB, k=.03, tris=420, ao=.25); u.ball('head', (0, 1.420, -.026), (.146, .108, .152)).ball('head', (0, 1.372, -.044), (.146, .076, .140)); u.cut(field(lambda x, y, z: y - 1.372 + .30 * np.abs(x) + .30 * np.minimum(0, z - .06)), .010)
G = [(0, TURBD), (.10, TURB), (.45, '#FFB347'), (.75, TURB), (1, TURBD)]
for i in range(4):
    q = i / 3; R = 1 - .06 * q - .16 * q * q
    for s in ((1, -1) if i % 2 == 0 else (-1, 1)):
        yf, ys, yb = 1.408 + .031 * i, 1.352 + .036 * i, 1.300 + .037 * i; e = .0035 * (s > 0); zf = (.1455 + e) * (1 - .04 * q - .20 * q * q)
        B.sweep(h, [(-.034 * s, yf - .010, zf - .016), (.010 * s, yf + .003, zf), (.084 * s * R, yf * .60 + ys * .40, .117 * R), (.1525 * s * R, ys + .006, .020), (.146 * s * R, ys * .52 + yb * .48, -.084 * R), (.070 * s * R, yb + .004, -.160 * R), (-.026 * s, yb, -.172 * R)], [.018, .026, .029, .031, .031, .030, .020], [.008, .013, .014, .014, .014, .013, .008], G, 'head', 12, LENS, centre=(0, 1.39, -.02))
m.save('humans')
