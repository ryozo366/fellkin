import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from villager_a import *
# Pip: the smallest warden about, lost inside a hand-me-down puffer coat, mustard hat with a bobble the size of a turnip, gap-toothed grin.
SKIN, HAIR, COAT, COATD, HAT, CREAM, CREAMD, WELL, SOLE = '#F7CDAE', '#B9713A', '#6FA9DE', '#4C86C2', '#F5B93C', '#FFF3DC', '#EBD3A4', '#D6456A', '#8E2B48'
m = cast('pip', 1.10, SKIN, iris='#4B7FC0', brow='#A66A2E', eye=.0335, tall=1.16, lid=.06, tilt=-.02, mouth='open', mouth_w=.030, mouth_y=1.2255, blush=.62, kh=1.0, girth=1.24, sh=.130, lx=.080, hang=20, jaw=1.02, cheek=1.22, chin=-.004, nose=.95, nose_up=.002, ears=False, tris=880, brow_kw=dict(th=.0115, w=.031, arch=.011, tilt=-.14, y=1.370)); m.extras['height'] = 1.15; m.armR = .088; S, H, R, k, h = m.S, m.H, m.R, m.kb, m.h
B.freckles(h, m.fv, SKIN, amt=.45); B.blob(h, 'mouth', m.fv, (0, 1.2255, .115), (0, -.04, 1), [(-.0040, -.0028), (.0040, -.0028), (.0040, -.0088), (-.0040, -.0088)], '#6E2230', .0034, 1)   # the gap
hands(m, WELL, big=1.45, tris=380, to=.33); shoe(m, WELL, sole=SOLE, top=.27, fat=.14, r=.052, rim=SOLE, tris=480); legs(m, '#4B4A78', r=(.062, .050, .040), to=.24, tris=200)
P = [(.46, .182, .160), (.60, .172, .150), (.75, .158, .138), (.88, .150, .130), (.98, .150, .118), (1.04, .134, .102), (1.075, .100, .084), (1.11, .066, .066)]
t = top(m, COAT, P, y0=.47, y1=1.10, tris=2150, k=.026); t.bump = quilt(m, .112, .0165, .03); t.wfn = long_w(t); sleeves(t, m, (.066, .064, .060), to=.320)
strap(m, t, [S(0, 1.06, .12), S(0, .90, .14), S(0, .70, .15), S(0, .49, .16)], .012 * k, .009 * k, CREAM, n=30, wfn=t.wfn); m.leaf('chest', S(0, 1.045, .150), S(.004, .990, .162), .020 * k, HAT, thick=.006, up=(0, 0, 1), n=5)
for s in (1, -1): pocket(m, t, S(.092 * s, .66, .15), (.046 * k, .040 * k), COATD, n=(.35 * s, 0, 1), wfn=t.wfn, t=.009); pocket(m, t, S(.092 * s, .692, .16), (.050 * k, .012 * k), '#3F75B0', n=(.35 * s, 0, 1), wfn=t.wfn, t=.014)
loop(m, 'chest', S(0, 1.094, -.004), (.100 * k, .094 * k), (.034 * k, .040 * k), (10, 0, 0), COATD, seg=20, ts=7)
# hair: a tousle that has escaped the hat
G = shades(HAIR, .32, .24); L = comb(m, G); crop(m, blend(HAIR, '#5A2F14', .15), .001, 18, .006, (0, 1.250, -.150), temple=.036, brow=1.420, arc=.8, nape=1.214, tris=360)
for x0, x1, y1, z1, w in ((-.050, -.100, 1.336, .094, .027), (-.026, -.064, 1.346, .130, .028), (.004, -.018, 1.340, .147, .027), (.026, .040, 1.354, .146, .025), (.056, .088, 1.338, .114, .027)): L([(x0, 1.420, .124), (x0 * .5 + x1 * .5, 1.400, .156 - 4.0 * x1 * x1), (x1 * .98, y1 + .024, z1 + .010), (x1 * 1.08, y1, z1)], w, wide=.42, tip=1.9, n=7, root=.8)
for s in (1, -1):
    for a0, a1, y1, w in ((70, 60, 1.262, .026), (88, 80, 1.238, .027), (108, 104, 1.226, .026)): L([hp(a0 * s, 1.380, 1.0), hp((a0 + 4) * s, 1.330, 1.07), hp(a1 * s, 1.284, 1.08), hp((a1 - 10) * s, y1, 1.12)], w, wide=.45, tip=2.0, th=.5, n=7)
u = h.shell('hat', HAT, k=.02, tris=440, ao=.22); u.ball('head', (0, 1.398, -.018), (.158, .150, .162)); u.cut(field(lambda x, y, z: y - 1.386 - .22 * z), .008)
for yb, sec in ((1.398, (.0205, .0300)),): loop(m, 'head', h.w((0, yb, -.014)), (.154 * h.q, .160 * h.q), (sec[0] * h.q, sec[1] * h.q), (-12, 0, 0), lambda i: CREAM if i % 2 else CREAMD, seg=32, ts=6)
C = V(0, 1.600, -.046); curls(m, CREAM, [((0, 1.600, -.046), .062)], [(C + d * .058, 1) for d in fib(26)], .0270, 460, 'bobble', lift=.30, res=.0085)
m.save('humans')
