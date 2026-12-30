import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
# Dog-rose bush.
p = Prop('bush_flower'); crown(p, '4F9447', [((0, .58, 0), (.74, .64, .68)), ((-.55, .42, .10), (.50, .46, .48)), ((.55, .46, .05), (.52, .48, .48)), ((.05, .38, .45), (.50, .42, .40)), ((.1, .42, -.42), (.50, .44, .42))], n=215, ground=.10, size=.58, seed=7, cell='small', centre=(0, .2, 0), blob=.82, blossom=('F49AB8', .40, 'blossom', .30)); p.save()
