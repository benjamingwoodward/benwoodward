// Words stand right in the painting, and where they stand the light goes down: the paint runs only from a dark color to a light one there, instead of from
// black to white. So they can be read whatever is painted behind them. The last step of the picture does that, because layers of the page that filter a
// running canvas would cost a phone much more.

const COMES = .9, GOES = .4;                           // seconds until the light is down, and until it is back

/** The way from 0 to 1 in time. Across the soft edges the shader does the same. */
const ease = t => t * t * (3 - 2 * t);
/** '#rrggbb' as three numbers up to 255. */
const parts = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16));

/** uv: where in the picture. c: a color of the screen, 0 to 1. noise: up to half a step of 255 up or down, so that no steps are seen. */
export const SHADED = /* glsl */`
uniform vec4 uBoxAt; uniform vec3 uBox, uBoxDark, uBoxLess, uBand, uBandDark, uBandLess;
float fades(float t) { t = clamp(t, 0., 1.); return 1. - t * t * (3. - 2. * t); }
vec3 shaded(vec3 c, vec2 uv, float noise) {
  float box = 0., band = fades(uv.y * uBand.x - uBand.y) * uBand.z;
  if (uBox.z > 0.) { box = fades(length(max(abs(uv - uBoxAt.xy) * uBoxAt.zw - uBox.xy, 0.))) * uBox.z; c += (uBoxDark - c * uBoxLess) * box; }
  // The caption and the timeline often overlap. Keep the deeper of their
  // shades at the join instead of flattening the corner under both.
  if (box + band > 0.) c += (uBandDark - c * uBandLess) * max(0., band - box) + noise;
  return c;
}`;

/** Numbers on their way to where they should be. */
function makeWay(...start) {
  let from = start, now = start, to = start, past = 0, time = 0;
  return {
    get now() { return now; },
    /** seconds: 0 is at once. The same goal again changes nothing. */
    go(goal, seconds) {
      if (!seconds) now = to = goal;
      else if (goal.some((x, i) => x !== to[i])) [from, to, past, time] = [now, goal, 0, seconds];
    },
    /** Returns whether something has moved. */
    step(dt) {
      if (now === to) return false;
      past += dt;
      now = past < time ? to.map((x, i) => from[i] + (x - from[i]) * ease(past / time)) : to;
      return true;
    },
  };
}

export function makeShade() {
  // of both: the shape, the dark color, how much shorter the way from there to the light one is than from black to white, and at the end how much of all this there is, 0 to 1
  const band = makeWay(0, 1, 0, 0, 0, 0, 0, 0, 0), box = makeWay(0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0);
  const uniforms = Object.fromEntries(['uBoxAt', 'uBox', 'uBoxDark', 'uBoxLess', 'uBand', 'uBandDark', 'uBandLess'].map(name => [name, { value: [] }]));
  let width = 1, height = 1, beyond = { above: 0, below: 0 };

  /** The two colors as the shader wants them. */
  const colors = ({ light, dark }) => { const from = parts(dark); return [...from.map(x => x / 255), ...parts(light).map((x, i) => 1 - (x - from[i]) / 255)]; };

  /** Tells the shader where everything is now. There, both axes go from 0 to 1, and the vertical one goes up. */
  function tell() {
    const send = (name, ...values) => { uniforms[name].value = values; };
    const [high, above] = band.now, [x, y, w, h, beside, over] = box.now;
    send('uBand', height / above, (high + beyond.below) / above, band.now[8]);
    send('uBandDark', ...band.now.slice(2, 5));
    send('uBandLess', ...band.now.slice(5, 8));
    send('uBoxAt', (x + w / 2) / width, 1 - (beyond.above + y + h / 2) / height, width / beside, height / over);
    send('uBox', w / 2 / beside, h / 2 / over, box.now[12]);
    send('uBoxDark', ...box.now.slice(6, 9));
    send('uBoxLess', ...box.now.slice(9, 12));
  }

  /** What nobody sees yet starts in its place, and what goes stays in its place. */
  function put(way, goal, atOnce) {
    if (goal && !way.now[goal.length]) way.go([...goal, 0], 0);
    way.go(goal ? [...goal, 1] : [...way.now.slice(0, -1), 0], atOnce ? 0 : goal ? COMES : GOES);
  }

  tell();
  return {
    uniforms,
    /**
     * Where the light goes down from now on. Without anything all of it comes back.
     *   band    { height, soft, light, dark }, along the lower edge of the window
     *   box     { x, y, w, h, soft, light, dark }, under the band
     * light, dark: '#rrggbb', what white and black become. soft: over so many pixels around it the light comes back, for a box also [sideways, up and down].
     * Lengths are pixels of the page, and y counts from the top of the window. The band goes on below it, where there is more of the picture.
     * atOnce: without the time it takes, for visitors who want less motion, for a new size of the window and for the first picture.
     */
    set({ band: low, box: words } = {}, atOnce = false) {
      const [beside, over = beside] = [words?.soft].flat();
      put(band, low && [low.height, Math.max(low.soft, 1), ...colors(low)], atOnce);
      put(box, words && [words.x, words.y, words.w, words.h, Math.max(beside, 1), Math.max(over, 1), ...colors(words)], atOnce);
      tell();
    },
    /** Size of the picture in pixels of the page. outside: { above, below }, what of it lies outside of the window. */
    resize(w, h, outside) { [width, height, beyond] = [w, h, outside]; tell(); },
    /** Call once per picture. */
    step(dt) {
      let moved = false;
      for (const way of [band, box]) if (way.step(dt)) moved = true;
      if (moved) tell();
    },
  };
}
