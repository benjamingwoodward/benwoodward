"""Chapter I: Shanghai, on the point where the road turns south."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from cities.base import start
from cities import shanghai
K = start('shanghai', 5); shanghai.build(K); K.save()
