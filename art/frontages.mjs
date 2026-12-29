// Snapshot the same foundations and lanterns the street builder uses. No
// WebGL context or HTML canvas is needed by the terrain builder.
import * as T from 'three';
import { readFileSync } from 'node:fs';
import { streets } from '../src/world/streets/index.js';
import { makeRoad } from '../src/world/road.js';

export function frontages(road) {
  const stage = { models: [new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial())] };
  const town = streets({ island: { stage }, add: () => {}, road, floor: { height: (_x, _z, y) => y } });
  const { solids, lights, yards } = town;
  town.dispose();
  stage.models[0].geometry.dispose();
  stage.models[0].material.dispose();
  return { solids, lights, yards };
}
if (import.meta.main) {
  const road = makeRoad(JSON.parse(readFileSync(0, 'utf8')));
  process.stdout.write(JSON.stringify(frontages(road)));
}
