#!/bin/bash
# Builds the island. What comes out is the raw world in art/build/world, and `npm run world -- art/build/world` makes the files of the site from it.
#
#   ./build.sh harbor london     models these chapters (chapters/places/), takes them onto the island, works out how light falls on them and packs everything. About three minutes
#   ./build.sh --all             everything from the start: the first time, and after a change of the layout. About a quarter of an hour
#   ./build.sh --first           models the first island. Its houses stand on this one too, so that has to be done once before all else. It takes long, because of the car: see first/lighter.py
#
# PYTHON=/path/to/python       one that has bpy, numpy, scipy, trimesh, embreex and Pillow
# RAYS=24                      more is smoother
# TEXELS=1024                  of the light on the ground, along each side
set -e
cd "$(dirname "$0")"
PYTHON=${PYTHON:-python3}; export WEB=$PWD/build/world
run() { echo "[$SECONDS s] $*"; "$PYTHON" "$@"; }

if [ "$1" = --first ]; then
  run first/island.py; WEB=$PWD/first/build/world run first/ground.py
  for place in animals bridge child church defender finish forest grove hack isles market props pure redo river rock sauna shed shop start top town toys_{apart,arm,bear,bike,covered,drawing,front,parcel} valley way west; do run first/places/$place.py; done
  exit
fi
[ -f first/build/town.npz ] || { echo 'The first island is missing: ./build.sh --first'; exit 1; }

ALL=; NAMES=("$@")
if [ "$1" = --all ]; then ALL=1; NAMES=($(cd chapters/places; ls *.py | sed 's/\.py$//' | grep -v '^between$\|^car$\|^firstshop$\|^treelib$') between); fi       # between: what fills the gaps, so it comes last
[ ${#NAMES[@]} -gt 0 ] || { sed -n '2,10s/^# \{0,1\}//p' build.sh; exit 1; }
mkdir -p build/world/models chapters/build

if [ -n "$ALL" ]; then                                 # the land, and what comes to it from the first island. Cars, animals and other things that move are the same on both
  for pack in animals defender props toys_{apart,arm,bear,bike,covered,drawing,front,parcel}; do cp -u first/build/$pack.{json,npz} build/; done
  rm -f build/occupied.npz build/chapters.json
  run places/workshop.py ground; run island.py; run ground.py; run places/finland.py; run places/far.py; run places/lakes.py; run places/workshop.py; run places/spans.py; run places/trunk.py; run places/yard.py; run places/street.py
  run chapters/island.py; run next.py
fi
for name in "${NAMES[@]}"; do run chapters/places/$name.py; done
run bring.py "${NAMES[@]}"
run island.py; run ground.py; run places/woods.py      # once more: nothing grows where a chapter stands
if [ -n "$ALL" ]; then BAKED=$("$PYTHON" names.py); else BAKED=$( (printf 'ch_%s\n' "${NAMES[@]}"; "$PYTHON" names.py --missing | tr ' ' '\n'; echo grove) | sort -u); fi
run bake.py $BAKED ground --rays ${RAYS:-24} --ground ${TEXELS:-1024}
if [ -n "$ALL" ]; then run bake.py $("$PYTHON" names.py --alone) --rays 96; fi      # one sees the car from very close
run split.py
echo "[$SECONDS s] done. Now: npm run world -- art/build/world"
