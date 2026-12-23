// The small islands around the big one. On the farthest stands a lighthouse, and its light goes round and round.
const TURN = 8;                                        // seconds for one time around

export function create({ part }) {
  const beacon = part('beacon');
  if (!beacon) return {};
  let angle = 0;
  return {
    tick(dt) {
      angle = (angle + dt / TURN * 2 * Math.PI) % (2 * Math.PI);
      beacon.turn('z', angle);
    },
  };
}
