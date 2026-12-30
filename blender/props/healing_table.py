import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _room import *
# The Wayside's mending table: a round oak table with six brass cradles (three holding Tether Orbs) ringed about a copper samovar whose glass heart glows amber.
p = Build('healing_table', 181); R = .78; h = .86; CU = 'plain_C97B4A'
p.lathe(OAKD, (0, .12, 0), [(.05, 0), (.13, .02), (.15, .07), (.13, .12), (.085, .16), (.075, .24), (.10, .36), (.115, .44), (.09, .50), (.12, .53), (.12, .56), (.09, .58), (.26, .66), (.40, .68)], 16)
foot = [(.08, .30), (.16, .30), (.27, .24), (.36, .14), (.47, .09), (.56, .085), (.585, .04), (.56, 0), (.45, .0), (.33, .045), (.22, .12), (.13, .16), (.08, .17)]
for i in range(4):
    with p.at((0, 0, 0), (0, 45 + 90 * i, 0)): p.plate(OAK, foot, -.045, .045); p.disc('marigold', (.545, .045, .046), .024, 0, .004, 10); p.disc('marigold', (.545, .045, -.046), .024, 0, .004, 10, (0, 180, 0))
p.lathe(OAK, (0, h - .07, 0), [(R - .10, 0), (R - .02, .015), (R, .035), (R, .06), (R - .02, .07)], 28); p.lathe(OAKL, (0, h, 0), [(R - .02, 0), (0, .0)], 28); p.lathe('plum', (0, h + .002, 0), [(R - .07, 0), (R - .07, .006), (.0, .006)], 28); p.lathe('marigold', (0, h + .009, 0), [(R - .09, 0), (R - .13, .0)], 28)
p.lathe('cream', (0, h + .009, 0), [(R - .375, 0), (R - .395, 0)], 28)
for i in range(6):
    a = math.radians(60 * i + 30); x, z = math.sin(a) * (R - .22), math.cos(a) * (R - .22); y = h + .008
    p.lathe('brass', (x, y, z), [(.095, 0), (.095, .012), (.05, .025), (.045, .045), (.075, .07), (.088, .10), (.078, .10), (.06, .075)], 14)
    if i % 2 == 0: orb(p, (x, y + .135, z), .078)
    s = V(math.sin(a), 0, math.cos(a)); p.tube(CU, [tuple(s * .17 + V(0, h + .10, 0)), tuple(s * .27 + V(0, h + .13, 0)), tuple(s * .36 + V(0, h + .06, 0)), tuple(s * .47 + V(0, h + .03, 0))], [.017, .014], 6, 6)
y = h + .008
p.lathe(CU, (0, y, 0), [(.20, 0), (.20, .03), (.13, .06), (.12, .10), (.19, .16), (.215, .22), (.20, .26)], 18); p.lathe('glow_FFB347', (0, y + .25, 0), [(.165, 0), (.185, .08), (.17, .18), (.13, .24)], 16)
for i in range(8):
    a = 2 * math.pi * i / 8; P = [(math.sin(a) * r, y + .25 + v, math.cos(a) * r) for r, v in ((.19, 0), (.205, .08), (.19, .18), (.14, .25))]; [p.beam('brass', u, v, .010, .010, up=(math.sin(a), 0, math.cos(a)), cap=False) for u, v in zip(P[:-1], P[1:])]
p.lathe(CU, (0, y + .48, 0), [(.15, 0), (.17, .02), (.16, .05), (.09, .12), (.05, .14), (.05, .20), (.07, .22), (.07, .24), (.02, .25)], 16); p.lathe('brass', (0, y + .72, 0), [(.02, 0), (.045, .03), (.03, .07), (.001, .11)], 10)
for q in (-1, 1): c = [(q * (.19 + .08 * math.sin(t)), y + .21 + .07 * math.cos(t)) for t in np.linspace(.1, math.pi - .1, 8)]; p.band('brass', c if q > 0 else c[::-1], -.014, .014, -.014, .014, faces='foib')
p.beam('brass', (0, y + .10, .16), (0, y + .10, .26), .014, .014, up=(0, 1, 0)); p.beam('brass', (0, y + .10, .25), (0, y + .05, .27), .012, .012); p.beam('plum', (-.035, y + .135, .22), (.035, y + .135, .22), .010, .010, up=(0, 1, 0))
p.save(dist=.6)
