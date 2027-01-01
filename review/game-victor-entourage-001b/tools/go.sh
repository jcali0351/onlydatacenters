#!/bin/sh
# go.sh WORKDIR PREP_NAME FILE_NAME : rig, export and check one companion (about 20 s). Run from the repository root.
set -e; D=review/game-victor-entourage-001b
"${BLENDER:-blender}" --background --factory-startup --python $D/tools/rig.py -- "$1" "$2" "$PWD/$D/assets" 2>&1 | grep "Error\|error\|line \|unweighted\|surgery\|leg points\|dress\|contact\|planted\|repainted\|GLB\|DONE"
cp "$1/$3-clips.json" $D/source/
node $D/tools/check.cjs "$PLAYWRIGHT" "$3"
