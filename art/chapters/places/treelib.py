"""Every kind of tree once, around the origin."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from place import *
K = Place('treelib', alone=True)
for k in ('pine', 'spruce', 'birch', 'oak', 'palm', 'poplar', 'mesquite', 'cherry', 'bush'):
    with K.node(k): K.tree_shape(k)
K.save()
