import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Hill hawthorn in May, 4.6 m: three knotted stems bent by the prevailing wind, crown streaming to +x under white blossom.
p = Prop('hawthorn')
for S, w in (([(0, -.1, 0), (-.22, .7, .05), (.10, 1.5, 0), (.75, 2.5, .1)], [.26, .19, .16, .07]), ([(.12, -.1, .08), (.30, .6, .22), (.20, 1.4, .45), (.9, 2.4, .8)], [.18, .13, .11, .05]), ([(-.05, -.1, -.1), (-.28, .8, -.25), (.05, 1.7, -.5), (.4, 2.5, -.75)], [.17, .13, .10, .05])): trunk(p, DARK_BARK, S, w, seg=7, n=8, flare=.75, lobes=4, hgt=.2)
crown(p, '5E9C45', [((.55, 3.2, 0), (1.45, 1.05, 1.35)), ((1.75, 2.95, .1), (1.20, .80, 1.05)), ((-.55, 2.75, .2), (.95, .75, .95)), ((.55, 2.65, 1.05), (1.05, .75, .85)), ((.65, 2.75, -1.05), (1.10, .80, .85))], n=430, size=.98, seed=5, cell='small', blossom=('FFF4EC', .40, 'blossom', .56))
p.save()
