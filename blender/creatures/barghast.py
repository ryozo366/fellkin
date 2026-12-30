"""Barghast: giant gaunt black hound. Legs dissolve into trailing mist, a snapped iron chain swings from its collar, and an old iron lantern, burning blue, hangs from the crook of its tail."""
from fellkit import *
INK, INKL, DEEP, MIST, MISTL, IRON, IRONL, BLUE, CORE, TOOTH, MAW = '#312E52', '#4F4B7C', '#1C1A33', '#9FB2E2', '#DCE7FF', '#66738C', '#9AA8BF', '#2468F2', '#9FDCFF', '#EEF1FA', '#2A3E9A'
m = Model('barghast', 1.5, gait='quad', bounce=.75, stride=1.15, radius=.62, gilded={INK: '#5C2A38', INKL: '#8A4448', DEEP: '#331722', MIST: '#F0BE72', MISTL: '#FFF0C8', IRON: '#C89B3C', IRONL: '#F4D37A', BLUE: '#F2780C', CORE: '#FFE08A', MAW: '#A3341E', '#3C82F5': '#F28A1C'})
m.bone('hips', (0, .56, -.22)).bone('chest', (0, 1.02, .08), 'hips').bone('neck', (0, 1.12, .34), 'chest').bone('head', (0, 1.22, .62), 'neck').bone('jaw', (0, 1.165, .72), 'head')
m.bone2('earL1', (.085, 1.33, .64), 'head')
TP = [(0, 1.00, -.54), (.02, 1.00, -.78), (.09, 1.14, -.98), (.21, 1.36, -1.04), (.34, 1.52, -.94), (.41, 1.49, -.79), (.415, 1.39, -.73)]
for i in range(1, 7): m.bone(f'tail{i}', TP[i - 1], f'tail{i-1}' if i > 1 else 'hips')
m.bone('dyn_flame', TP[6], 'tail6')
m.bone2('legFL1', (.125, .95, .27), 'chest').bone2('legFL2', (.145, .55, .22), 'legFL1').bone2('legFL3', (.150, .15, .25), 'legFL2')
m.bone2('legBL1', (.115, .92, -.40), 'hips').bone2('legBL2', (.150, .59, -.32), 'legBL1').bone2('legBL3', (.155, .33, -.56), 'legBL2')
def ribbon(bones, pts, widths, thick, color, side=(1, 0, 0), n=12, seg=8, mat='skin', tip=None):
    """Tapering blade with an elliptical section, skinned smoothly along a bone chain."""
    C = catmull(pts, n); u = np.linspace(0, 1, n); T = norm(np.gradient(C, axis=0)); S = norm(np.array(side, float) - (T @ np.array(side, float))[:, None] * T); B = np.cross(T, S); w = np.interp(u, np.linspace(0, 1, len(widths)), widths); h = np.minimum(np.interp(u, np.linspace(0, 1, len(widths)), np.array(widths)) * .9, thick)
    A = np.linspace(0, 2 * math.pi, seg, endpoint=False); P, N, W, col = [], [], [], []
    for i in range(n):
        f = np.clip(u[i] * len(bones) - .5, 0, len(bones) - 1); W_ = np.maximum(0, 1 - np.abs(np.arange(len(bones)) - f))
        for a in A: P.append(C[i] + S[i] * math.cos(a) * w[i] + B[i] * math.sin(a) * h[i]); N.append(norm(S[i] * math.cos(a) / max(w[i], 1e-4) + B[i] * math.sin(a) / max(h[i], 1e-4))); W.append(W_); col.append(tip if tip and u[i] > .62 else color)
    F = [t for i in range(n - 1) for j in range(seg) for k in [(j + 1) % seg] for t in ((i * seg + j, i * seg + k, (i + 1) * seg + k), (i * seg + j, (i + 1) * seg + k, (i + 1) * seg + j))]
    P, N, F = np.array(P), np.array(N), np.array(F); fn = np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]])
    if np.einsum('ij,ij->i', fn, N[F[:, 0]]).sum() < 0: F = F[:, ::-1]
    m.emit(mat, P, N, F, col, np.ones(len(P)), bones, np.array(W))

b = m.shell('body', INK, k=.09, tris=3250, res=.0125, ao=.3)
def tuft(bone, a, z, r, r1=.010, k=.045, both=True): (b.limb2 if both else b.limb)(bone, a, z, r, r1, k=k)
b.ball('chest', (0, 1.00, .20), (.185, .265, .27)).ball('chest', (0, 1.19, .10), (.125, .13, .22)).ball('hips', (0, .98, -.18), (.115, .125, .22)).ball('hips', (0, .97, -.42), (.135, .145, .17))
b.limb('neck', (0, 1.10, .30), (0, 1.21, .60), .155, .115)
b.ball('head', (0, 1.255, .68), (.120, .112, .150)).limb('head', (0, 1.225, .78), (0, 1.185, 1.02), .080, .054, k=.05).ball2('head', (.075, 1.20, .70), (.058, .068, .095), k=.04)
b.cut(field(lambda x, y, z: np.maximum(y - (1.172 - .10 * (z - .72)), .735 - z)), .012)                    # flat roof of the mouth
b.tube2('earL1', [(.070, 1.32, .66), (.125, 1.45, .57), (.165, 1.575, .43)], [.056, .050, .008], n=8, k=.025)
for sx in (1, -1): b.cut(ball((.137 * sx, 1.482, .612), (.026, .088, .034), rot=(-40, 0, -20.5 * sx)), .010).cut(ball((.190 * sx, 1.452, .555), .026), .008)   # hollow, and an old notch
# ragged hackles, ruff: broad overlapping clumps swept back
for bn, a, z, r in (('neck', (0, 1.24, .50), (0, 1.43, .26), .105), ('chest', (0, 1.23, .22), (0, 1.48, -.05), .130), ('chest', (0, 1.17, -.02), (0, 1.36, -.33), .120), ('hips', (0, 1.05, -.26), (0, 1.13, -.52), .085)): b.limb(bn, a, z, r, .012, k=.06)
b.ball('chest', (0, 1.235, -.10), (.055, .110, .170), k=.05).ball('hips', (0, 1.120, -.235), (.075, .125, .175), k=.06)
tuft('neck', (.075, 1.19, .42), (.190, 1.27, .16), .090, k=.055); tuft('chest', (.095, 1.10, .24), (.250, 1.06, -.06), .100, k=.055)
tuft('chest', (.055, .95, .38), (.090, .70, .36), .085, k=.05); b.limb('chest', (0, .98, .42), (0, .64, .46), .095, .012, k=.05)
tuft('head', (.080, 1.215, .66), (.190, 1.13, .47), .065, .010, .035); tuft('hips', (.090, .93, -.44), (.150, .76, -.66), .080, k=.05)
b.tube(['tail1', 'tail2', 'tail3', 'tail4', 'tail5', 'tail6'], TP, [.065, .085, .090, .078, .056, .040, .020], n=22, k=.03)
b.limb('tail3', (.08, 1.13, -.94), (.02, 1.34, -1.24), .100, .012, k=.07).limb('tail4', (.21, 1.36, -1.00), (.16, 1.60, -1.17), .085, .012, k=.06).limb('tail2', (.02, 1.00, -.72), (.02, 1.09, -1.06), .085, .012, k=.06)
# long legs
b.ball2('legFL1', (.120, .98, .25), (.080, .175, .125)).limb2('legFL1', (.132, .86, .25), (.145, .56, .22), .075, .050).limb2('legFL2', (.145, .56, .22), (.150, .16, .25), .049, .040).ball2('legFL3', (.153, .060, .305), (.074, .058, .105), k=.04)
b.ball2('legBL1', (.110, .92, -.41), (.085, .185, .145)).limb2('legBL1', (.128, .82, -.40), (.150, .60, -.33), .090, .058).limb2('legBL2', (.150, .60, -.33), (.155, .34, -.55), .055, .038).limb2('legBL3', (.155, .34, -.55), (.156, .12, -.50), .038, .042).ball2('legBL3', (.158, .058, -.445), (.072, .056, .100), k=.04)
tuft('legBL2', (.153, .37, -.53), (.165, .47, -.68), .042, .006, .025); tuft('legFL1', (.140, .60, .18), (.165, .50, .04), .042, .006, .025)
for z, bn in ((.40, 'legFL3'), (-.35, 'legBL3')):
    for dx in (-.040, .0, .040): b.ball2(bn, (.155 + dx, .042, z - abs(dx) * .4), (.026, .034, .036), k=.012)
b.cut(plane((0, .004, 0), (0, 1, 0)), .02)
def mist(x, y, z):
    zc = np.where(z > -.05, .25, -.52); a = np.arctan2(np.abs(x) - .15, z - zc); return y - (.36 + .085 * np.sin(a * 3 + .8) + .03 * np.sin(a * 7))
b.paint(INKL, limb((0, .98, .42), (0, .64, .46), .103, .020), limb((.055, .95, .38), (.090, .70, .36), .092, .018), limb((-.055, .95, .38), (-.090, .70, .36), .092, .018), only=field(lambda x, y, z: np.maximum(y - 1.03, .36 - z)))   # paler breast
b.paint(INKL, field(lambda x, y, z: mist(x, y, z) - .085)); b.paint(MIST, field(mist)); b.paint(MISTL, field(lambda x, y, z: mist(x, y, z) + .17))
b.paint(MAW, field(lambda x, y, z: np.maximum(np.maximum(y - (1.180 - .10 * (z - .72)), .745 - z), np.abs(x) - .068)))
b.paint2(INKL, ball((.137, 1.482, .612), (.030, .094, .038), rot=(-40, 0, -20.5)), only=field(lambda x, y, z: 1.36 - y))
br = m.shell('brow', INK, k=.02, tris=260, bone='head', ao=.1); br.limb2('head', (.020, 1.312, .832), (.110, 1.366, .735), .024, .030).limb2('head', (.105, 1.364, .735), (.190, 1.418, .600), .028, .006)
j = m.shell('jawshell', INK, k=.02, tris=400, bone='jaw', ao=.15); j.limb('jaw', (0, 1.145, .70), (0, 1.115, .955), .056, .034).limb('jaw', (0, 1.105, .84), (0, 1.02, .80), .030, .006, k=.03); j.cut(field(lambda x, y, z: (1.156 - .10 * (z - .72)) - y), .008); j.paint(MAW, field(lambda x, y, z: (1.150 - .10 * (z - .72)) - y))
for s in (1, -1):
    m.spike('head', (.036 * s, 1.155, .985), (.038 * s, 1.075, 1.000), .014, TOOTH, seg=6); m.spike('head', (.050 * s, 1.165, .87), (.050 * s, 1.125, .875), .011, TOOTH, seg=6); m.spike('jaw', (.024 * s, 1.125, .950), (.024 * s, 1.185, .962), .010, TOOTH, seg=6)
nose = m.shell('nose', DEEP, k=.012, tris=170, ao=0, bone='head'); nose.ball('head', (0, 1.212, 1.062), (.040, .030, .030))
m.height, H_ = 0.75, m.height; m.eyes(b, (.076, 1.283, .802), (.62, .14, 1), .049, style='lantern', glow='#3C82F5', line=DEEP, tall=.84); m.height = H_   # eye layers sit at a lift that suits the size of this head
# iron collar with the snapped chain
cc = (0, 1.165, .485); m.lathe('neck', cc, [(.128, -.040), (.168, -.040), (.176, -.026), (.172, -.014), (.172, .014), (.176, .026), (.168, .040), (.128, .040), (.128, -.040)], [IRON, IRONL, IRONL, IRON, IRONL, IRONL, IRON, IRON], seg=22, rot=(72.5, 0, 0), smooth_angle=30)
def link(bone, c, side, r=.040, L=.030, t=.0135, span=14, seg=5):
    """One oval iron link; span < 14 leaves it snapped open."""
    A = np.linspace(-.5 * math.pi, 1.5 * math.pi, 15)[:span + 1]; P, F = [], []; u = V(1, 0, 0) if side else V(0, 0, 1); w = np.cross(u, V(0, 1, 0))
    for a in A:
        o = u * math.cos(a) + V(0, 1, 0) * math.sin(a); q = V(*c) + o * r + V(0, L * np.sign(round(math.sin(a), 6)), 0); P += [q + (o * math.cos(b) + w * math.sin(b)) * t for b in np.linspace(0, 2 * math.pi, seg, endpoint=False)]
    n = len(A); F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
    if span < 14: F += [tuple(range(seg)), tuple(range((n - 1) * seg, n * seg))]
    m.part(bone, P, F, IRONL, smooth_angle=75)
m.bone('dyn_c1', (0, .985, .545), 'neck').bone('dyn_c2', (0, .860, .546), 'dyn_c1').bone('dyn_c3', (0, .690, .546), 'dyn_c2')
link('neck', (0, .990, .546), 0, r=.036, L=.012); link('dyn_c1', (0, .912, .546), 1); link('dyn_c2', (0, .820, .546), 0); link('dyn_c2', (0, .728, .546), 1); link('dyn_c3', (0, .636, .546), 0, span=9)
# mist streaming off the heels: one broad curling wisp and one small one per leg
k_ = 0
for bn, x0, y0, z0, sc in (('legFL3', .155, .12, .20, .85), ('legBL3', .160, .13, -.53, 1.05)):
    for sx in (1, -1):
        for q, (dy, wd, L) in enumerate(((.060, .062, 1.0), (-.040, .040, .66))):
            par = bn if sx > 0 else mirror_name(bn); k_ += 1; r1, r2 = f'dyn_m{k_}a', f'dyn_m{k_}b'; L *= sc; X = sx * x0; p0 = (X, y0 + dy * .4, z0 + .02); m.bone(r1, p0, par).bone(r2, (X + sx * .02, y0 + dy - .01, z0 - .22 * L), r1)
            ribbon([r1, r2], [p0, (X + sx * .010, y0 + dy - .035, z0 - .13 * L), (X + sx * .030, y0 + dy - .005, z0 - .28 * L), (X + sx * .055, y0 + dy + .100, z0 - .41 * L), (X + sx * .060, y0 + dy + .160, z0 - .56 * L)], [.026, wd, wd * .85, wd * .5, .003], .022, MIST, side=(.25 * sx, 1, .2), tip=MISTL, n=10, seg=6)
# the lantern: iron cap and dish, four thin bars, a drop of blue fire
x, y, z = TP[6]; LS = 1.0; LY = y - .335
f = m.shell('flame', BLUE, k=.035, tris=420, ao=0, mat='glow', bone='dyn_flame'); f.ball('dyn_flame', (x, LY + .098, z), (.078, .074, .078)).tube('dyn_flame', [(x, LY + .11, z), (x + .022, LY + .185, z + .004), (x - .008, LY + .262, z)], [.066, .040, .004], n=6).tube('dyn_flame', [(x - .035, LY + .10, z + .010), (x - .060, LY + .155, z + .014), (x - .046, LY + .205, z + .010)], [.040, .024, .003], n=5)
f.paint(CORE, field(lambda X, Y, Z: Y - (LY + .108 + .022 * np.sin(np.arctan2(X - x, Z - z) * 3))))
m.lathe('dyn_flame', (x, LY, z), [(0, -.020), (.060, -.020), (.100, -.004), (.112, .014), (.100, .022), (.050, .022)], [IRON, IRON, IRONL, IRONL, IRON], seg=12, smooth_angle=35)
m.lathe('dyn_flame', (x, LY, z), [(.060, .238), (.108, .238), (.114, .252), (.072, .286), (.036, .304), (.030, .322), (0, .326)], [IRON, IRONL, IRON, IRON, IRONL, IRONL], seg=12, smooth_angle=35)
for a_ in (45, 135, 225, 315):
    c_, s_ = math.cos(math.radians(a_)), math.sin(math.radians(a_)); V_ = []
    for r_, h_ in ((.100, .012), (.128, .075), (.128, .175), (.102, .245)): V_ += [(x + s_ * r_ + dx * c_, LY + h_, z + c_ * r_ - dx * s_) for dx in (-.0085, .0085)] + [(x + s_ * (r_ - .014), LY + h_, z + c_ * (r_ - .014))]
    m.part('dyn_flame', V_, [(i * 3 + j, i * 3 + (j + 1) % 3, i * 3 + 3 + (j + 1) % 3, i * 3 + 3 + j) for i in range(3) for j in range(3)], IRON, smooth_angle=30)
A = np.linspace(0, 2 * math.pi, 11)[:-1]; m.part('dyn_flame', [(x + (.030 + .009 * math.cos(b_)) * math.cos(a_), y + .004 + (.030 + .009 * math.cos(b_)) * math.sin(a_), z + .009 * math.sin(b_)) for a_ in A for b_ in (0, 2.09, 4.19)], [(i * 3 + j, i * 3 + (j + 1) % 3, ((i + 1) % 10) * 3 + (j + 1) % 3, ((i + 1) % 10) * 3 + j) for i in range(10) for j in range(3)], IRONL, smooth_angle=80)
m.save('creatures')
