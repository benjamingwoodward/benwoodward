// The start of the road. The wooden car from the photo rolls after the Defender when that leaves, see frame.py. It never gets into its way: as long as they are side by side it keeps its distance, no
// matter whether the Defender hurries, stops, or comes back.
import { smooth } from './motion.js';

const LONG = [3.9, 5.4], WIDE = 2.35;                  // meters from the middle of one to the middle of the other: along the road they are side by side below the first and not above the second, and then they need so much room
const BACK = .7;                                       // m/s: so gently it turns in again behind the Defender

export function create({ car, place, hand }) {
  const wood = hand('woodcar'), { elements } = place.nodes.woodcar.matrixWorld;
  let aside = 0;
  return {
    tick(dt) {
      const x = elements[12] - wood.by.x - car.x, z = elements[14] - wood.by.z - car.z, cos = Math.cos(car.yaw), sin = Math.sin(car.yaw);              // where it would be by itself
      const beside = 1 - smooth(...LONG, Math.abs(x * sin + z * cos));
      aside = Math.max(beside * (WIDE - (x * cos - z * sin)), aside - BACK * dt, 0);
      wood.by.set(cos * aside, 0, -sin * aside);
    },
  };
}
