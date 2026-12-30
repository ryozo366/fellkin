import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Sarsen, 3.3 m, carved with the hill-figure's own spiral and running lines.
p = Prop('standing_stone_a'); c0, c1, c2 = hexlin('#B9AE9C'), hexlin('#8F877F'), hexlin('#8FAF55')
monolith(p, 'plain_FFFFFF', 3.3, 1.35, .72, seed=4, lean=.12, rough=.15, tint=lambda P: mix(mix(np.tile(c0, (len(P), 1)), c1, sstep(1.2, -.1, P[:, 1]) * .6), c2, sstep(.42, .05, P[:, 1]) * .8 + sstep(3.05, 3.3, P[:, 1]) * .5))
with p.at((.02, 0, .358), (-1.15, 0, 0)):
    spiral(p, CHALK, (.02, 2.02, 0), .40, .060, 2.4, thick=.035, n=30)
    for k, y in enumerate((1.36, 1.18, 1.00)): ribbon(p, CHALK, [(-.42 + .03 * k, y + .05, .042), (-.16, y - .05, .042), (.14, y + .05, .042), (.44 - .03 * k, y - .04, .042)], [.03, .052, .052, .03], 9, side=(0, 1, 0), both=False)
for i, (x, z, s) in enumerate([(-.62, .32, .42), (.58, .36, .50), (.70, -.20, .40), (-.55, -.34, .42)]): tuft(p, '7DBB45', (x, -.03, z), s, 2, i)
p.save(dist=.7)
