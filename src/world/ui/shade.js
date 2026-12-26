// Where words stand, the light in the picture goes down. The island does that itself, in the last step of the picture (../look/shade.js), because a layer of the page
// over a moving picture costs too much. Here it is worked out where: a band along the lower edge, and a corner behind the line of the story.
import { chapterAt } from '../story.js';

/** Here the words stand over the whole width of the picture: the same as in the style sheets. */
export const UPRIGHT = '(orientation: portrait) and (max-width: 62rem)';

/** From the air the words stand over the lower part, on the color of the plan. `above`: so far over the words it reaches, `soft` (upright `softTall`): over so much of it the light goes down, all in em. `side`: the same two on phones on their side. */
export const AIR = { color: '#091942', deep: .86, above: 13, soft: 18, softTall: 27.5, side: { above: 6, soft: 9 } };
const SIDE = '(orientation: landscape) and (max-height: 30rem)';          // phones on their side: the same as in the style sheets

const partsOf = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), hexOf = parts => '#' + parts.map(part => Math.round(part).toString(16).padStart(2, '0')).join('');

/** The paint runs only from the second color to the first one there, instead of from black to white. So white words can be read, whatever is painted behind them: 4.5 to 1 and more. */
const LIGHT = {
  fly: ['#707074', '#091942'],          // black turns into the blue of the plan, because over the plan it begins. White is gray, for the sea and the morning that follow
  harbor: ['#705460', '#302434'],
  workshop: ['#586854', '#1e2c2a'],
  market: ['#685a4a', '#2c2624'],
  arctic: ['#685c94', '#262040'],
  mountains: ['#6e586e', '#2c2438'],
  crossroads: ['#62644e', '#262a2a'],
  desert: ['#70584a', '#302424'],
  hackathon: ['#5e5c80', '#202036'],
  city: ['#5e5c80', '#202036'],
  observatory: ['#5c647c', '#222636'],
  end: ['#485e96', '#142252'],
};
/** The color around the large photos of a place. */
export const groundOf = id => {
  const [light, dark] = (LIGHT[id] ?? LIGHT.observatory).map(partsOf);
  return hexOf(dark.map((part, i) => part + (light[i] - part) * .22));
};
/** The same as a layer of `color` in front of the picture, `deep` thick. */
const layer = (color, deep) => {
  const dark = partsOf(color).map(part => part * deep);
  return { light: hexOf(dark.map(part => part + 255 * (1 - deep))), dark: hexOf(dark) };
};

/** page: the words from the air. noted(): does a note or a hint stand above the line of time? */
export function makeShade(hud, { page, noted, tell }) {
  const upright = matchMedia(UPRIGHT), side = matchMedia(SIDE), look = getComputedStyle(hud), ben = page.querySelector('.ben'), skip = hud.querySelector('.skip');
  let last = '';

  /** The lengths are those of the design, where 1em is 16 pixels. */
  function shadeOf(state, s, speaks) {
    const { clientWidth: width, clientHeight: height } = hud, unit = parseFloat(look.fontSize) / 16, tall = upright.matches;
    const band = (full, soft, [light, dark]) => ({ height: full * unit, soft: soft * unit, light, dark });
    if (state === 'end') return { band: band((height - page.offsetTop - ben.offsetTop) / unit, tall ? 90 : 110, LIGHT.end) };          // the first of the last words stands where the shade is full
    if (state === 'fly' && !speaks) {
      if ('lands' in hud.dataset && !skip.matches(':focus-visible')) return {};
      const words = skip.offsetTop + skip.firstElementChild.offsetTop;
      return { band: band((height - words) / unit + 8, side.matches ? 60 : tall ? 120 : 150, LIGHT.fly) };
    }
    if (state !== 'drive' && state !== 'fly') {
      const { above, soft } = side.matches ? AIR.side : { above: AIR.above, soft: tall ? AIR.softTall : AIR.soft };
      return { band: { height: page.offsetHeight + (above - soft) * 16 * unit, soft: soft * 16 * unit, ...layer(AIR.color, AIR.deep) } };
    }
    const colors = LIGHT[chapterAt(s).id], [light, dark] = colors, high = noted();
    // a hint stands above the sentence on phones: for as long as it is there, the shade reaches over it
    if (tall) return { band: speaks ? band((high ? 230 : 148) + speaks / unit, high ? 130 : 170, colors) : band(high ? 172 : 118, 90, colors) };
    const edge = side.matches ? [high && !speaks ? 156 : 64, 40] : [high ? 150 : 96, 72];
    if (!speaks) return { band: band(...edge, colors) };
    // the lower left corner of the window, where the words stand
    const [wide, up, across, down] = side.matches ? [.46 * width / unit, high ? 156 : 94, 240, 90] : [500, 150, 460, 200];
    return { box: { x: wide * unit - width, y: height - up * unit - speaks, w: width, h: height, soft: [across * unit, down * unit], light, dark }, band: band(...edge, colors) };
  }
  return {
    /** state: see hud.js. s: where the car is on the road, in meters. speaks: a line of the story stands there, so many pixels high. atOnce: nobody may see it change. */
    update(state, s, speaks, atOnce) {
      const shade = shadeOf(state, s, speaks), now = JSON.stringify(shade);
      if (now === last && !atOnce) return;
      last = now;
      tell('shade', { ...shade, atOnce });
    },
  };
}
