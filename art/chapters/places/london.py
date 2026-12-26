"""Chapter I: London and Florida, the two cities on both sides of the road where it comes down to the sea."""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from cities.base import start
from cities import london, florida
K = start('london', 3); london.build(K); florida.build(K); K.save()
