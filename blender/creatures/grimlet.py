"""Grimlet: shaggy ink-black hound pup. The tail is a shepherd's crook with a drop of lantern fire hanging from it."""
from fellkit import *
INK, INKL, EARIN, MIST, MISTL, NOSE, BLUE, CORE = '#38345A', '#5A5688', '#7C86C8', '#C6D4F0', '#EEF4FF', '#17152A', '#2468F2', '#9FDCFF'
m = Model('grimlet', .5, gait='quad', bounce=1.35, stride=.85, tailWag=1.7, gilded={INK: '#5A2E3E', INKL: '#8C4A50', EARIN: '#E79A6C', MIST: '#F6D79A', MISTL: '#FFF3D2', BLUE: '#F2780C', CORE: '#FFE08A', '#3E8BE8': '#D9791E'})
m.bone('hips', (0, .165, -.075)).bone('chest', (0, .185, .03), 'hips').bone('neck', (0, .225, .075), 'chest').bone('head', (0, .255, .095), 'neck').bone('crest', (0, .395, .12), 'head').bone('jaw', (0, .245, .185), 'head')
m.bone('earL1', (.066, .375, .085), 'head').bone('earL2', (.09, .43, .075), 'earL1').bone('earR1', (-.066, .375, .085), 'head').bone('earR2', (-.13, .415, .09), 'earR1')
TP = [(0, .195, -.150), (.015, .235, -.215), (.065, .325, -.250), (.130, .412, -.232), (.180, .432, -.185), (.196, .398, -.152)]
for i in range(1, 6): m.bone(f'tail{i}', TP[i - 1], f'tail{i-1}' if i > 1 else 'hips')
m.bone('dyn_flame', TP[5], 'tail5')
m.bone2('legFL1', (.058, .150, .050), 'chest').bone2('legFL2', (.062, .085, .052), 'legFL1').bone2('legBL1', (.062, .155, -.095), 'hips').bone2('legBL2', (.068, .085, -.112), 'legBL1')

b = m.shell('body', INK, k=.034, tris=4700, res=.0046)
def tuft(bone, a, z, r, r1=.004, k=.016, both=True): (b.limb2 if both else b.limb)(bone, a, z, r, r1, k=k)
b.ball('hips', (0, .175, -.085), (.078, .076, .085)).ball('chest', (0, .185, .020), (.084, .086, .085)).limb('neck', (0, .205, .055), (0, .27, .09), .066, .070)
b.ball('head', (0, .305, .115), (.122, .104, .108)).ball('head', (0, .262, .208), (.052, .040, .056), k=.045).ball2('head', (.066, .262, .150), (.056, .046, .052), k=.035)
# shaggy cheeks, chest ruff, elbows, back and a fringe: few big clumps, never thorns
tuft('head', (.080, .262, .110), (.166, .205, .078), .046, .006, k=.022); tuft('head', (.084, .305, .082), (.172, .284, .040), .040, .006, k=.022)
for x, y, z, X, Y, Z, r in ((.030, .195, .080, .038, .112, .122, .038), (.062, .205, .050, .104, .128, .070, .034)): tuft('chest', (x, y, z), (X, Y, Z), r, .005, k=.018)
tuft('hips', (.045, .190, -.115), (.092, .138, -.182), .040, .005, k=.02)
for bn, z, Z, y in (('chest', .01, -.066, .276), ('hips', -.06, -.146, .258)): b.limb(bn, (0, .232, z), (0, y, Z), .042, .005, k=.024)
b.limb('crest', (.012, .372, .120), (-.012, .478, .116), .040, .004, k=.02).limb('crest', (-.026, .372, .112), (-.070, .446, .108), .034, .004, k=.018).limb('crest', (.012, .378, .070), (.004, .448, .036), .034, .004, k=.018)
# ears: left pricked, right flopped
b.tube(['earL1', 'earL2'], [(.058, .365, .080), (.086, .430, .072), (.112, .498, .058)], [.036, .030, .004], n=7, k=.014); b.cut(ball((.093, .425, .108), (.021, .046, .024), rot=(8, 0, -21)), .006)
b.tube(['earR1', 'earR2'], [(-.058, .365, .080), (-.098, .418, .080), (-.142, .410, .100), (-.168, .350, .118)], [.036, .034, .031, .005], n=10, k=.014)
b.tube(['tail1', 'tail2', 'tail3', 'tail4', 'tail5'], TP, [.030, .042, .044, .036, .024, .010], n=16, k=.012)
b.limb('tail2', (.034, .275, -.225), (.010, .352, -.305), .046, .006, k=.026).limb('tail3', (.092, .368, -.236), (.072, .456, -.288), .042, .006, k=.024).limb('tail1', (.008, .215, -.185), (.0, .262, -.268), .040, .006, k=.024)
# legs with cloud paws
b.limb2('legFL1', (.056, .165, .045), (.061, .090, .052), .038, .030).limb2('legFL2', (.061, .090, .052), (.063, .040, .056), .029, .029).ball2('legFL2', (.064, .029, .068), (.039, .029, .044), k=.02)
b.ball2('legBL1', (.056, .160, -.092), (.040, .056, .054)).limb2('legBL1', (.062, .130, -.095), (.066, .085, -.112), .036, .028).limb2('legBL2', (.066, .085, -.112), (.066, .040, -.100), .027, .028).ball2('legBL2', (.067, .029, -.088), (.039, .029, .044), k=.02)
for z, bn in ((.034, 'legFL2'), (-.128, 'legBL2')): b.limb2(bn, (.066, .048, z), (.074, .078, z - .034), .018, .003, k=.010)   # heel wisps
b.cut(plane((0, .003, 0), (0, 1, 0)), .010)
b.paint(INKL, ball((0, .246, .232), (.074, .048, .060)))
b.paint(INKL, ball((0, .160, .108), (.052, .062, .040)))   # paler breast
b.paint(EARIN, limb((-.105, .392, .106), (-.158, .358, .134), .022, .006), only=field(lambda x, y, z: .098 - z))
def mist(x, y, z):
    zc = np.where(z > -.02, .062, -.098); a = np.arctan2(np.abs(x) - .064, z - zc); return y - (.062 + .013 * np.sin(a * 4 + .6))
b.paint(MIST, field(mist)); b.paint(MISTL, field(lambda x, y, z: mist(x, y, z) + .030))
b.paint(EARIN, ball((.093, .425, .106), (.024, .049, .028), rot=(8, 0, -21)), only=field(lambda x, y, z: .074 - z - .0 * y))
nose = m.shell('nose', NOSE, k=.008, tris=260, ao=0, bone='head'); nose.ball('head', (0, .281, .262), (.0235, .017, .015))
m.decal('jaw', b, (0, .243, .262), (0, -.1, 1), [(-.026, .009), (-.013, -.002), (0, .006), (.013, -.002), (.026, .009), (.013, -.0075), (0, .0005), (-.013, -.0075)], NOSE, rings=1)
m.eyes(b, (.060, .318, .215), (.36, .05, 1), .0325, iris='#3E8BE8', style='round', tall=1.24, line='#17152A', look=(-.02, .02))
for s in (1, -1): m.decal('head', b, (.058 * s, .372, .200), (.3 * s, .4, 1), [(math.cos(t) * .0125, math.sin(t) * .0085 + .25 * s * math.cos(t) * .0125 * -1) for t in np.linspace(0, 6.283, 14, endpoint=False)], MIST, rings=1, lift=.0025)
x, y, z = TP[5]; G = 1.35   # the lantern drop
f = m.shell('flame', BLUE, k=.016, tris=620, ao=0, mat='glow', bone='dyn_flame'); f.ball('dyn_flame', (x, y - .066 * G, z), (.031 * G, .034 * G, .031 * G)).tube('dyn_flame', [(x, y - .056 * G, z), (x + .005, y - .026 * G, z), (x - .001, y + .005, z)], [.026 * G, .014 * G, .003], n=6)
for P_, R_ in (([(.018, -.066, .006), (.050, -.040, .008), (.040, .006, .004), (.056, .036, .002)], [.034, .024, .013, .002]), ([(-.018, -.070, .004), (-.046, -.052, .008), (-.044, -.018, .006)], [.028, .017, .002]), ([(0, -.070, -.018), (.004, -.050, -.044), (-.006, -.010, -.046)], [.026, .017, .002])): f.tube('dyn_flame', [(x + p[0] * G, y + p[1] * G, z + p[2] * G) for p in P_], [r * G for r in R_], n=7, k=.012)
f.paint(CORE, field(lambda X, Y, Z: Y - (y - .064 * G + .009 * np.sin(np.arctan2(X - x, Z - z) * 3))))
m.save('creatures')
