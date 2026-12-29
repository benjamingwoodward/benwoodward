// The wide shot compresses 52 laps into three revolutions. For the closer
// view take one whole revolution out, preserving both marks at the cuts.
// The model keys in mountains.py run from .9 to 5.3 seconds. makeClock
// stretches seconds 1–5.4 onto seconds 1–18 in the full and guided stories.
import { full, moments, smooth, mix } from '../voyage/storyboard.js';

const { from, end, cue } = moments.find(m => m.id === 'gate');
const start = full.parts[cue.index].ring;
const wide = t => Math.PI / 9 + Math.PI * 6 * smooth(.9, 5.3, 1 + (t - start - 1) * 4.4 / 17);
const first = wide(from), last = wide(end) - Math.PI * 2;
export const gateAngle = t => mix(first, last, (t - from) / (end - from));
export const gateTurn = t => t >= from && t < end ? wide(t) - gateAngle(t) : 0;
