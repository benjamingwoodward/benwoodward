// How high the land is under each point of the plan. The opening uses these heights until the relief flattens into the map in world/ui/alive/survey.js.
import ground from "../data/island-ground.json";
import { AWAY, VIEWS, eyeOf } from "../world/ui/air.js";
import type { View } from "./lines";

const SQUARE = 8, STEP = 1.5;                          // meters between two points on the plan, and of height for each step

/** The number of columns, and then a digit for each point, row by row: 0 to 9 and a to z. The plan shows the land from the air, as flat as paper. So each point of it is where the eye sees the ground. */
export const reliefOf = (view: View) => {
  const { wide, high } = VIEWS[view], { look, right, up, ahead } = eyeOf(VIEWS[view]), { half, square, low, fine, heights } = ground.grid, bytes = Buffer.from(heights, "base64"), count = (2 * half) / square + 1;
  const columns = Math.ceil(wide / SQUARE) + 1, rows = Math.ceil(high / SQUARE) + 1;
  const digits = Array.from({ length: columns * rows }, (_, i) => {
    const x = (i % columns) * SQUARE - wide / 2, y = Math.floor(i / columns) * SQUARE - high / 2, way = [0, 1, 2].map(k => ahead[k] * AWAY + right[k] * x - up[k] * y), eye = look.map((v, k) => v - ahead[k] * AWAY), far = -eye[1] / way[1];
    const [column, row] = [0, 2].map(k => Math.round((eye[k] + way[k] * far + half) / square)), near = [-2, -1, 0, 1, 2], around = near.flatMap(j => near.map(k => (Math.min(column + j, row + k) < 0 || Math.max(column + j, row + k) >= count ? 0 : Math.max(low + bytes[(row + k) * count + column + j] * fine, 0))));
    return Math.min(Math.round(around.reduce((sum, v) => sum + v, 0) / around.length / STEP), 35).toString(36);          // soft, because it stands only for a moment
  });
  return `${columns} ${digits.join("")}`;
};
