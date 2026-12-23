// What can be known about a device before it has drawn anything: what it is, and how fast its graphics card may be, by its name.
//
// Browsers say less and less about the card. Safari calls every one "Apple GPU", Firefox names another card of the same kind and adds
// "or similar", and some tell nothing. All those are taken for middle ones. That is only where the island begins, see quality.js.

const finger = () => matchMedia('(pointer: coarse)').matches;

/** A small screen that is used with a finger. */
export const isPhone = () => finger() && Math.min(screen.width, screen.height) < 820;

export const deviceNow = () => (isPhone() ? 'phone' : finger() ? 'tablet' : 'computer');

/** The name of the graphics card, as far as the browser tells. */
export function cardOf(gl) {
  const more = gl.getExtension('WEBGL_debug_renderer_info');
  return String(gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
}

/** The first line that fits a name counts. */
const KNOWN = [
  // the processor draws
  ['none', /swiftshader|llvmpipe|softpipe|basic render|software/i],
  // everything by Apple since 2017
  ['fast', /apple (gpu|m\d|a\d)/i],
  // Firefox says this for every Mali of the last ten years
  ['middle', /mali-g51, or similar/i],
  // cheap or old phones and tablets
  ['slow', /powervr(?!.*dxt)|mali-(\d|t|g[35][12]?\d?\b(?!\d)|g7[12]\b)|adreno\W*(tm)?\W*([2-5]\d\d|6[01]\d|702)\b/i],
  // Intel before 2020, and what the cheapest laptops still have
  ['slow', /intel.*(gma|\bhd graphics (\d{3,4}|p\d{3})|uhd graphics 6\d\d|hd graphics family)/i],
  ['slow', /radeon.*(\bhd\b|\br[2-5]\b|vega 3\b)|geforce (8|9)\d{3}|geforce (gt|gts|gtx)? ?[2-8]\d{2}m?\b|geforce 9[1-4]0m|quadro (fx|k)|nvs/i],
  // the name of another card
  ['middle', /or similar/i],
  // phones and tablets from the upper half
  ['fast', /adreno\W*(tm)?\W*(640|6[56]\d|7[2-9]\d|8[2-9]\d)\b|mali-g(7[78]|7[12]\d|9)|immortalis|xclipse 9|powervr.*dxt/i],
  // computers whose card has a memory of its own
  ['fast', /\brtx\b|geforce gtx (9[78]0|1[06]\d0)|titan|radeon (rx(?! vega (\d|1\d)\b)|vii|pro (5[356]|6|vega|w))|\barc(\(tm\))? [ab]\d|adreno\D*x\d/i],
];

/** How fast the card seems to be: 'none' if there is none, or 'slow', 'middle', 'fast'. */
export function speedOf(gl, card = cardOf(gl)) {
  const speed = KNOWN.find(([, names]) => names.test(card))?.[0] ?? 'middle';
  // Safari says "Apple GPU" for the cards of older computers too. Only chips by Apple know this kind of compressed picture
  if (speed === 'fast' && /apple gpu/i.test(card) && !gl.getSupportedExtensions()?.includes('WEBGL_compressed_texture_etc')) return 'middle';
  // little memory: a cheap device, whatever its name
  return speed === 'none' || !(navigator.deviceMemory < 4) ? speed : 'slow';
}
