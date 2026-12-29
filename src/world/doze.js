// On phones memory is short. A place that is far away is drawn as one shape (see afar.js), so nobody needs its pieces, and they sleep: the graphics card gets
// their room back. When the car comes closer, a helper unpacks them once more, because the browser still has the file. Until then the one shape stands in for them.
// What moves in a place never sleeps.
import { chooseList, emptied, geometryOf } from './place.js';

const FAR = 60, NEAR = 48;                             // meters: from the first on a place falls asleep, and closer than the second it wakes up
const ASKS = .25;                                      // seconds between two looks around
const WITH = 30, STAYS = 4;                            // meters between the camera and the car, and the seconds that it has to stay so close: then the first flight is over, and the places that it shows may sleep too
const AGAIN = 10;                                      // seconds until a place that could not wake up is called again

/**
 * known: all places but the car itself. car: a group. toured(name): does the first flight come by this place? unpack(place): loads its pieces once more.
 * tell(place, awake): a place has fallen asleep, or it is awake again.
 */
export function makeDoze({ known, car, toured, unpack, tell }) {
  let since = 0, close = 0, settled = false, checkAfter = 0;

  const sleepers = place => place.models.filter(({ userData: { afar, fine, acts } }) => !afar && !fine && !acts), shapeOf = place => place.models.find(({ userData }) => userData.afar);
  const away = (place, eye) => { const far = place.box.distanceToPoint(car.position); return settled && place.view ? Math.min(far, place.view.distance(eye)) : far; };

  const sleep = place => {
    for (const mesh of sleepers(place)) {
      const { geometry, userData } = mesh;
      mesh.geometry = emptied(geometry);
      userData.asleep = true;
      geometry.dispose();
    }
    shapeOf(place).userData.stands = place.asleep = true;
    tell(place, false);
  };

  const wake = async place => {
    place.wakes = true;
    const arrays = await unpack(place).catch(() => null), { pieces } = place.files.big;
    if (arrays) {
      for (const mesh of sleepers(place)) {
        const { userData, geometry: { userData: { level } } } = mesh, { number } = userData;
        mesh.geometry = geometryOf(arrays[number], pieces[number]);
        chooseList(mesh.geometry, level);
        userData.asleep = false;
      }
      shapeOf(place).userData.stands = place.asleep = false;
      tell(place, true);
    }
    setTimeout(() => { place.wakes = false; }, arrays ? 0 : AGAIN * 1000);
  };

  return {
    /** A place has just arrived, and the look has dressed it. If it is far away, its pieces sleep before the graphics card has heard of them. */
    arrive(place) { if (known.includes(place) && shapeOf(place) && !toured(place.name) && away(place) > FAR) sleep(place); },
    /** Call once per frame. A cut can put the camera in a different town. */
    update(eye, dt, cut, film) {
      close = eye.distanceTo(car.position) < WITH ? close + dt : 0;
      // Starting the biography means the opening flight is over, even if
      // it was skipped. A close-up may be well ahead of the car.
      settled ||= film || close > STAYS;
      // Scrubbing freezes story time, but the new view still needs its
      // detail. Keep the usual rate limit while a finger drags the timeline.
      if (!dt) {
        const now = performance.now();
        if (now < checkAfter) return;
        checkAfter = now + ASKS * 1000;
      } else {
        checkAfter = 0;
        if (!cut && (since += dt) < ASKS) return;
      }
      since = 0;
      for (const place of known) {
        if (!place.view || place.wakes || !shapeOf(place)) continue;
        const far = away(place, eye);
        if (place.asleep ? far < NEAR : far > FAR && (settled || !toured(place.name))) { if (place.asleep) wake(place); else sleep(place); }
      }
    },
  };
}
