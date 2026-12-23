// Strokes on a grid. The ground and the water have far too many strokes to store, so the graphics card works out each one from the
// number of its cell. This file finds, for every stroke size, the rectangle of cells the camera can see. One draw call per size.
import * as T from 'three';
import { PAINT_LAYER } from './crowd.js';
import { QUAD } from './strokes.js';

/** For the vertex shader: the size of the cells, the number of this cell, and a rank from 0 to 1 that is spread evenly over neighbors. */
export const CELL = /* glsl */`
float cellSize() { return modelMatrix[0].x; }
ivec2 cellId() { int row = int(modelMatrix[1].y + .5); return ivec2(floor(modelMatrix[3].xz / modelMatrix[0].x + .5)) + ivec2(gl_InstanceID % row, gl_InstanceID / row); }
float cellRank(ivec2 c) { int v = 0; for (int b = 0; b < 4; b++) { int i = (c.x >> b) & 1, j = (c.y >> b) & 1; v |= (((i ^ j) << 1) | j) << (2 * (3 - b)); } return (float(v) + .5) / 256.; }
`;

export class Field {
  /**
   * sizes: cells in meters, one draw call each. wide: how wide a stroke is, in cells. least: the smallest width on the screen, in thousandths of the picture's height.
   * low, high: the heights between which the ground lies. edge: how far the field reaches from the middle of the island.
   */
  constructor(material, { sizes, wide, least, low, high, edge }) {
    Object.assign(this, { sizes, wide, least, low, high, edge, group: new T.Group() });
    this.meshes = sizes.map(() => {
      const geometry = new T.InstancedBufferGeometry(), mesh = new T.Mesh(geometry, material);
      geometry.index = QUAD.index;
      geometry.setAttribute('position', QUAD.attributes.position);
      mesh.frustumCulled = false;
      mesh.userData.shadow = false;
      mesh.layers.set(PAINT_LAYER);
      this.group.add(mesh);
      return mesh;
    });
    this.rays = Array.from({ length: 25 }, () => new T.Vector3());
  }

  /** Fits every grid to what the camera sees. px: size on the screen of one meter at one meter distance. Returns the number of cells. */
  update(camera, px) {
    const eye = camera.position, { rays, edge, low, high } = this, clip = v => Math.min(edge, Math.max(-edge, v));
    let sum = 0;
    rays.forEach((ray, i) => ray.set((i % 5 - 2) * .52, ((i / 5 | 0) - 2) * .52, .5).unproject(camera).sub(eye).normalize());
    this.sizes.forEach((size, k) => {
      const far = size * this.wide * px / (.7 * this.least);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      const see = (ray, t) => { const x = eye.x + ray.x * t, z = eye.z + ray.z * t; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); };
      const meet = (ray, height) => { const t = (height - eye.y) / ray.y; return t > 0 ? Math.min(t, far) : far; };
      for (const ray of rays) {
        see(ray, meet(ray, low));
        see(ray, eye.y < high && ray.y <= 0 ? 0 : meet(ray, high));                  // the camera may stand inside the layer: then start at the camera
      }
      const a = Math.floor(clip(x0) / size) - 1, b = Math.floor(clip(z0) / size) - 1, columns = Math.ceil(clip(x1) / size) + 1 - a, rows = Math.ceil(clip(z1) / size) + 1 - b, mesh = this.meshes[k];
      mesh.geometry.instanceCount = columns * rows;
      mesh.position.set(a * size, 0, b * size);
      mesh.scale.set(size, columns, size);
      mesh.updateMatrixWorld();
      mesh.visible = columns > 2 && rows > 2;
      if (mesh.visible) sum += columns * rows;
    });
    return sum;
  }

  dispose() { for (const mesh of this.meshes) mesh.geometry.dispose(); }
}
