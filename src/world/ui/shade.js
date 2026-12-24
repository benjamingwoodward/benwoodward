// Where words stand, the light in the picture goes down. The island does that itself, in the last step of the picture (../look/shade.js), because a layer of the page
// over a moving picture costs too much. Here it is worked out where: a band along the lower edge, and beside the car a box behind the words of a place. In flight it is only
// the corner behind "Sound" and "Skip".
import { chapterAt } from '../story.js';
import { UPRIGHT } from './card.js';

/** From the air the words stand over the lower part, on the color of the plan. `above`: so far over the words it reaches, `soft` (upright `softTall`): over so much of it the light goes down, all in em. `side`: the same two on phones on their side. */
export const AIR = { color: '#091942', deep: .86, above: 13, soft: 18, softTall: 27.5, side: { above: 6, soft: 9 } };
const SIDE = '(orientation: landscape) and (max-height: 30rem)';          // phones on their side: the same as in the style sheets

const partsOf = color => [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16)), hexOf = parts => '#' + parts.map(part => Math.round(part).toString(16).padStart(2, '0')).join('');

/** The paint runs only from the second color to the first one there, instead of from black to white. So white words can be read, whatever is painted behind them: 4.5 to 1 and more. */
const LIGHT = {
  fly: { sky: ['#707074', '#091942'] },          // black turns into the blue of the plan, because over the plan it begins. White is gray, for the snow and the sunrise that follow
  start: { ground: ['#705460', '#302434'], tall: ['#705460', '#1e1222'] },
  child: { sky: ['#506e94', '#0a1a30'], ground: ['#586854', '#1e2c2a'], tall: ['#5a725a', '#0a1e18'] },
  shed: { sky: ['#506e94', '#0a1a30'], ground: ['#685a4a', '#2c2624'], tall: ['#706050', '#1c1410'] },
  shop: { sky: ['#526e93', '#0a1a2e'], ground: ['#62644e', '#262a2a'], tall: ['#686e4e', '#141c12'] },
  hack: { sky: ['#785c5c', '#20121a'], ground: ['#70584a', '#302424'], tall: ['#745c4e', '#1e1212'] },
  finland: { sky: ['#785c8c', '#1a0e2c'], ground: ['#685c94', '#262040'], tall: ['#70629c', '#181034'] },
  run: { sky: ['#5c688e', '#0e142c'], ground: ['#5c647c', '#222636'], tall: ['#5e6682', '#0e1426'] },
  pure: { sky: ['#546e86', '#081a2a'], ground: ['#586874', '#1c2c34'], tall: ['#586a78', '#081a24'] },
  redo: { sky: ['#5e6290', '#0a0c24'], ground: ['#5e5c80', '#202036'], tall: ['#64628e', '#0e0e28'] },
  top: { sky: ['#7c5c76', '#1e1228'], ground: ['#6e586e', '#2c2438'], tall: ['#725c74', '#1a1228'] },
  end: { ground: ['#485e96', '#142252'], tall: ['#485e96', '#142252'] },
};
/** The color around the large photos of a place. */
export const groundOf = id => {
  const [light, dark] = (LIGHT[id] ?? LIGHT.top).tall.map(partsOf);
  return hexOf(dark.map((part, i) => part + (light[i] - part) * .22));
};
/** The same as a layer of `color` in front of the picture, `deep` thick. */
const layer = (color, deep) => {
  const dark = partsOf(color).map(part => part * deep);
  return { light: hexOf(dark.map(part => part + 255 * (1 - deep))), dark: hexOf(dark) };
};

/** page: the words from the air. words(): where the words of a place stand, { x, y, w, h, left }, or null. hinted(), noted(): does a hint stand above the line of time (never at a place), or a note? */
export function makeShade(hud, { page, words, hinted, noted, tell }) {
  const upright = matchMedia(UPRIGHT), side = matchMedia(SIDE), look = getComputedStyle(hud), tale = page.querySelector('.ending .tale'), skip = hud.querySelector('.skip'), sound = hud.querySelector('.tools [data-tell="sound"]');
  let last = '';

  /** The lengths are those of the design, where 1em is 16 pixels. */
  function shadeOf(state, s) {
    const { clientWidth: width, clientHeight: height } = hud, unit = parseFloat(look.fontSize) / 16, tall = upright.matches, kind = tall ? 'tall' : 'ground';
    const band = (full, soft, [light, dark]) => ({ height: full * unit, soft: soft * unit, light, dark });
    if (state === 'end') return { band: band((height - page.offsetTop - tale.offsetTop) / unit, tall ? 70 : 140, LIGHT.end[kind]) };          // the sentence begins where the shade is full
    if (state === 'fly') {
      if ('lands' in hud.dataset && !skip.matches(':focus-visible')) return {};
      const [light, dark] = LIGHT.fly.sky, [across, down] = tall ? [150, 120] : side.matches ? [160, 60] : [300, 170];
      return { box: { x: sound.getBoundingClientRect().left - hud.getBoundingClientRect().left - 20 * unit, y: skip.offsetTop + skip.firstElementChild.offsetTop - 4 * unit, w: width, h: height, soft: [across * unit, down * unit], light, dark } };
    }
    if (state !== 'drive') {
      const { above, soft } = side.matches ? AIR.side : { above: AIR.above, soft: tall ? AIR.softTall : AIR.soft };
      return { band: { height: page.offsetHeight + (above - soft) * 16 * unit, soft: soft * 16 * unit, ...layer(AIR.color, AIR.deep) } };
    }
    const colors = LIGHT[chapterAt(s).id], at = words(), high = at ? noted() : hinted() || noted(), edge = side.matches ? [high ? 104 : 64, 40] : [high ? 150 : 96, at ? 64 : 72];
    if (tall) return { band: at ? band((height - at.y) / unit + (high ? 56 : -40), 96, colors.tall) : band(high ? 172 : 118, 90, colors.tall) };          // a note stands just above the words
    if (!at) return { band: band(...edge, colors.ground) };
    // beside the car it is the upper right corner of the window. The large ages and numbers may already stand where it is not full yet
    const [light, dark] = colors.sky ?? colors.ground, [inside, across, down] = side.matches ? [30, 160, 60] : [56, 290, 140];
    return { box: { x: at.left + inside * unit, y: 0, w: width, h: at.y + at.h, soft: [across * unit, down * unit], light, dark }, band: band(...edge, colors.ground) };
  }
  return {
    /** state: see hud.js. s: where the car is on the road, in meters. atOnce: nobody may see it change. */
    update(state, s, atOnce) {
      const shade = shadeOf(state, s), now = JSON.stringify(shade);
      if (now === last && !atOnce) return;
      last = now;
      tell('shade', { ...shade, atOnce });
    },
  };
}
