// The earth, made of the two materials of this site: paper where it is day, the blue sheet where it is night. Every place that somebody came from is a dot on it.
import land from "../data/land-dots.json";
import { still } from "./dom";
import type { Visit } from "./visit";

const RAD = Math.PI / 180, TOUCH = 18; // pixels around a dot in which it is meant
type Vector = [number, number, number];
const toVector = (lat: number, lng: number): Vector => [Math.cos(lat * RAD) * Math.sin(lng * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lng * RAD)];
const dot = ([a, b, c]: Vector, x: number, y: number, z: number) => a * x + b * y + c * z;

/** The land, see scripts/drawing/land.mjs. */
const dots = (() => {
  const bytes = Uint8Array.from(atob(land.bits), letter => letter.charCodeAt(0)), found: number[] = [];
  let bit = 0;
  for (let lat = -90 + land.step / 2; lat < 90; lat += land.step) {
    const count = Math.max(Math.round(360 * Math.cos(lat * RAD) / land.step), 1);
    for (let i = 0; i < count; i++, bit++) if (bytes[bit >> 3] >> (bit & 7) & 1) found.push(...toVector(lat, (i + .5) / count * 360 - 180));
  }
  return Float32Array.from(found);
})();

/** Where the sun stands straight above. Good to about half a degree. */
export function sunAt(ts: number): Vector {
  const days = ts / 864e5 - 10957.5, mean = (357.529 + .98560028 * days) * RAD, seen = (280.459 + .98564736 * days + 1.915 * Math.sin(mean) + .02 * Math.sin(2 * mean)) * RAD, tilt = 23.439 * RAD;
  const lat = Math.asin(Math.sin(tilt) * Math.sin(seen)) / RAD, right = Math.atan2(Math.cos(tilt) * Math.sin(seen), Math.cos(seen)) / RAD, turned = (18.697374558 + 24.06570982441908 * days) * 15;
  return toVector(lat, ((right - turned) % 360 + 540) % 360 - 180);
}

export type Spot = { key: string; at: Vector; visits: Visit[]; here: boolean };
/** One digit is about ten kilometers, so a city is one spot. */
function spotsOf(visits: Visit[]): Spot[] {
  const spots = new Map<string, Spot>();
  for (const visit of visits) {
    if (visit.lat == null || visit.lng == null) continue;
    const key = `${visit.lat.toFixed(1)},${visit.lng.toFixed(1)}`, spot = spots.get(key);
    if (spot) { spot.visits.push(visit); spot.here ||= visit.here; } else spots.set(key, { key, at: toVector(visit.lat, visit.lng), visits: [visit], here: visit.here });
  }
  // the red ones lie on top, and the small ones on the large ones
  return [...spots.values()].sort((a, b) => +a.here - +b.here || b.visits.length - a.visits.length);
}

/** say: the spot that is meant, and where on the canvas it is. As long as nobody points at one, that is the newest. */
export function makeGlobe(canvas: HTMLCanvasElement, { say, press }: { say: (spot: Spot | null, x?: number, y?: number) => void; press: (spot: Spot) => void }) {
  const pen = canvas.getContext("2d")!, style = getComputedStyle(document.documentElement), color = (name: string) => style.getPropertyValue(`--${name}`).trim();
  const paper = color("paper"), ink = color("ink"), blue = color("blue"), chalk = color("chalk"), mark = color("mark"), dim = color("ink-dim");
  let spots: Spot[] = [], lat = 34, lng = -50, size = 0, sharp = 1, sun = sunAt(Date.now()), running = 0, places: { spot: Spot; x: number; y: number }[] = [], meant: string | null = null, newest: string | null = null;

  function draw() {
    if (size < 20) return;
    const r = size / 2 - 1, middle = size / 2, a = -lng * RAD, b = lat * RAD, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    const turn = (x: number, y: number, z: number): Vector => { const x1 = x * ca + z * sa, z1 = z * ca - x * sa; return [x1, y * cb - z1 * sb, y * sb + z1 * cb]; };
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    pen.clearRect(0, 0, size, size);
    pen.save();
    pen.beginPath();
    pen.arc(middle, middle, r, 0, 7);
    pen.clip();
    // the night: half of the edge, and the line where the sun goes down, which from here looks like half an ellipse
    const [sx, sy, sz] = turn(...sun);
    pen.save();
    pen.translate(middle, middle);
    pen.rotate(Math.atan2(-sy, sx));
    pen.beginPath();
    pen.arc(0, 0, r + 1, Math.PI / 2, -Math.PI / 2);
    pen.ellipse(0, 0, Math.max(Math.abs(sz) * r, .01), r + 1, 0, -Math.PI / 2, Math.PI / 2, sz > 0);
    pen.fillStyle = blue;
    pen.fill();
    pen.restore();
    const wide = Math.max(r / 300 * 1.45, .62);
    for (const night of [false, true]) {
      pen.beginPath();
      for (let i = 0; i < dots.length; i += 3) {
        if (dot(sun, dots[i], dots[i + 1], dots[i + 2]) < 0 !== night) continue;
        const [x, y, z] = turn(dots[i], dots[i + 1], dots[i + 2]);
        if (z < .02) continue;
        const px = middle + x * r, py = middle - y * r, small = wide * (.55 + .45 * z);
        pen.moveTo(px + small, py);
        pen.arc(px, py, small, 0, 7);
      }
      pen.fillStyle = night ? chalk : dim;
      pen.globalAlpha = night ? .62 : .72;
      pen.fill();
    }
    pen.globalAlpha = 1;
    places = [];
    for (const spot of spots) {
      const [x, y, z] = turn(...spot.at);
      if (z < .08) continue;
      const night = dot(sun, ...spot.at) < 0, px = middle + x * r, py = middle - y * r;
      pen.beginPath();
      pen.arc(px, py, (3 + 1.7 * Math.sqrt(spot.visits.length)) * Math.min(size / 560 + .25, 1.1), 0, 7);
      pen.fillStyle = spot.here ? mark : night ? "#ffffff" : ink;
      pen.strokeStyle = night ? blue : paper;
      pen.lineWidth = 3;
      pen.stroke();
      pen.fill();
      places.push({ spot, x: px, y: py });
    }
    pen.restore();
    pen.beginPath();
    pen.arc(middle, middle, r + .5, 0, 7);
    pen.lineWidth = 1;
    pen.strokeStyle = ink;
    pen.stroke();
    tell();
  }
  function tell() {
    const place = places.find(({ spot: { key } }) => key === meant) ?? places.find(({ spot: { key } }) => key === newest);
    say(place?.spot ?? null, place?.x, place?.y);
  }

  new ResizeObserver(() => {
    if (canvas.clientWidth === size) return;
    size = canvas.clientWidth;
    sharp = Math.min(devicePixelRatio || 1, 2.5);
    canvas.width = canvas.height = Math.round(size * sharp);
    draw();
  }).observe(canvas);

  // a finger turns it around only, because up and down scrolls the page
  let held: { x: number; y: number; lat: number; lng: number; moved: boolean } | null = null;
  const nearest = ({ clientX, clientY }: MouseEvent) => {
    const box = canvas.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top;
    return places.map(place => ({ ...place, away: Math.hypot(place.x - x, place.y - y) })).filter(({ away }) => away < TOUCH).sort((a, b) => a.away - b.away)[0];
  };
  const mean = (spot?: Spot) => { canvas.toggleAttribute("data-meant", !!spot); if (meant === (spot?.key ?? null)) return; meant = spot?.key ?? null; tell(); };
  canvas.addEventListener("pointerdown", event => { cancelAnimationFrame(running); held = { x: event.clientX, y: event.clientY, lat, lng, moved: false }; });
  canvas.addEventListener("pointermove", event => {
    if (!held) { if (event.pointerType === "mouse") mean(nearest(event)?.spot); return; }
    const angle = 115 / size, dx = event.clientX - held.x, dy = event.clientY - held.y;
    if (!held.moved && Math.hypot(dx, dy) < 4) return;
    if (!held.moved) { held.moved = true; canvas.setPointerCapture(event.pointerId); mean(); }
    lng = held.lng - dx * angle;
    if (event.pointerType === "mouse") lat = Math.min(Math.max(held.lat + dy * angle, -80), 80);
    draw();
  });
  canvas.addEventListener("pointerup", event => { const near = !held?.moved && nearest(event); held = null; if (near) { mean(near.spot); press(near.spot); } });
  canvas.addEventListener("pointercancel", () => { held = null; });
  canvas.addEventListener("pointerleave", () => { if (!held) mean(); });

  return {
    show(visits: Visit[], now: number) {
      sun = sunAt(now);
      spots = spotsOf(visits);
      const last = visits.find(({ here, lat }) => here && lat != null) ?? visits.find(({ lat }) => lat != null);
      newest = spots.find(({ visits }) => visits.includes(last!))?.key ?? null;
      draw();
    },
    /** Turns to a place. */
    aim({ lat: toLat, lng: toLng }: { lat: number; lng: number }, at_once = false) {
      const from = [lat, lng], goal = [Math.min(Math.max(toLat * .8, -50), 50), toLng], around = ((goal[1] - from[1]) % 360 + 540) % 360 - 180, start = performance.now();
      cancelAnimationFrame(running);
      if (still() || at_once) { [lat, lng] = goal; draw(); return; }
      const step = (time: number) => { const t = Math.min((time - start) / 900, 1), e = 1 - (1 - t) ** 3; lat = from[0] + (goal[0] - from[0]) * e; lng = from[1] + around * e; draw(); if (t < 1) running = requestAnimationFrame(step); };
      running = requestAnimationFrame(step);
    },
  };
}
