// The original meshes play the long shots and retain their touch targets.
// Hide only the painted surfaces. Keep every animation channel, including
// the transforms inherited by lamps, dust, sound cues and the opening camera.
import { Vector3 } from 'three';
import { joint } from './clay.js';

export function closeup({ stage, clock }, root, nodes, reach) {
  const distanceModels = nodes.map((node) => {
    const model = node.children.filter((child) => child.isMesh);
    const group = joint(node);
    if (model.length) group.add(...model);
    return group;
  });
  const point = new Vector3();
  root.visible = false;
  return (node, x = 0, y = 0, scale = 1) => {
    if (node && node !== root.parent) {
      node.add(root);
      root.position.set(x, y, 0);
      root.scale.setScalar(scale);
    }
    // The film camera cuts after the place ticks. Keep the close model
    // ready while this encounter is active, including the first frame.
    const near =
      !!node &&
      (!!clock.cinema ||
        stage.camera.position.distanceTo(point.set(x, y, 0).applyMatrix4(node.matrixWorld)) <
          reach + (root.visible ? 4 : 0));
    if (near !== root.visible) {
      for (const model of distanceModels) model.visible = !near;
      root.visible = near;
    }
    return near;
  };
}
