// The workshop, for those who come closer: the arm that has drawn the car wants to hold it once, the drawing beside it is under voltage, an eraser lies on the way, and in front of the garage the car
// slides apart into all its parts. Each of them stays where it belongs, begins only with somebody who has come to it, and ends as soon as they want to drive on.
// All of it is loaded when a car comes near, see ../places/workshop.js.
import { makeApart } from './apart.js';
import { makeArm } from './arm.js';
import { makeRub } from './rub.js';
import { makeSpark } from './spark.js';

/**
 * world: what every place gets, see ../places/index.js, and besides
 *   began(), done   seconds since the drawing of the arm has got up, and after how many of them it has drawn the car
 *   stand           the chalk outline in front of the garage, and what the camera shows there while the car is in pieces
 */
export function makeYard(world) {
  const given = { ...world, ground: world.stage.ground, put: world.copies.put, bring: counts => world.copies.bring('yard', counts) };
  const arm = makeArm(given), spark = makeSpark(given), rub = makeRub(given), apart = makeApart(given), all = { arm, spark, rub, apart };

  /** If one of them fails, only that one is gone. */
  function safely(name, run) { try { return all[name] && run(all[name]); } catch (error) { console.error(`"${name}" does not play any more.`, error); try { all[name].rest?.(); } catch { /* it is gone anyway */ } all[name] = null; } }

  return {
    /** The arm has the car, so the camera is taken. */
    get busy() { return !!all.arm?.busy; },
    get armIsFree() { return all.arm?.free ?? true; },
    get things() { return [...safely('spark', one => one.things) ?? [], ...safely('apart', one => one.things) ?? []]; },
    /** Where the horn is heard by the drawing: { at, HEARS, strike }. */
    spark,
    /** opened: for how many seconds the garage has been open, below 0 if it is not. */
    tick(dt, opened) {
      safely('arm', one => one.tick(dt));
      safely('spark', one => one.tick(dt));
      safely('rub', one => one.tick(dt));
      safely('apart', one => one.tick(dt, opened));
    },
    leave() { for (const name of Object.keys(all)) safely(name, one => (one.leave ?? one.rest)?.()); },
  };
}
