import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from _nature import *
p = Prop('bush'); crown(p, '5C9F40', [((0, .52, 0), (.72, .60, .66)), ((-.52, .40, .12), (.48, .44, .46)), ((.52, .42, -.05), (.52, .46, .48)), ((.12, .36, .42), (.48, .40, .40))], n=200, ground=.10, size=.52, tilt=.22, seed=3, cell='round', centre=(0, .2, 0), blob=.82); p.save()
