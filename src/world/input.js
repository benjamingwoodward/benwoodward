// What the visitor wants: keys, a finger, the mouse or a gamepad, all turned into the same few numbers.
//
// A finger or the mouse can go down anywhere on the picture and pull. The direction steers, the distance is the gas, and pulling back brakes
// and then reverses. The point where it went down follows a finger that goes far, so turning around never takes a long way.

// Keys for driving count by their place on the keyboard, the others by their letter, or by their place where that letter means nothing here.
const DRIVE = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
const ACTIONS = { ' ': 'hop', h: 'horn', r: 'rescue', m: 'map', n: 'sound', e: 'enter', enter: 'enter', escape: 'back' };
const PRESSES = ['hop', 'enter'];                      // the keys for these also press buttons

// Pixels a pull needs to count, to be full gas, and before the anchor follows.
const DEAD = 9, FULL = 68, LEASH = 84;
// Pixels at the edge of the screen: a finger does not get closer to it than this, less room is not made up for, and a swipe that begins
// here belongs to the phone.
const RIM = 8, TIGHT = 16, SWIPE = 20;
// Degrees away from straight up: no steering yet, full steering, it brakes from here, and gas again from here.
const STRAIGHT = 9, SHARP = 62, BACK = 122, FORTH = 108;
const TAP_TIME = 260, DOUBLE_TIME = 320, TOGETHER = 140;                                                  // milliseconds
const WAIT = 220;                                      // milliseconds after a tap until it honks, because a second one may turn it into a hop
const LOOK = .0052;                                    // radians per pixel
const STICK_DEAD = .16;

/** Where the keys belong to the page. */
const READING = [
  'textarea', 'select', 'dialog', '[contenteditable=""]', '[contenteditable="true"]',
  '[role="dialog"]', '[role="slider"]', '[role="listbox"]', '[role="menu"]', '[role="tablist"]',
].join();

const clamp = (v, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);
const beyond = (v, dead) => Math.sign(v) * clamp((Math.abs(v) - dead) / (1 - dead));

/** Is somebody typing, choosing or reading here? Then the keys are not ours. */
function belongsToPage(target) {
  if (!target?.closest) return false;
  if (target.closest(READING)) return true;
  return target.matches('input') && !['button', 'submit', 'reset', 'checkbox', 'image'].includes(target.type);
}

/** What a key is for. The keys of remote controls and some others do not tell their place. */
const wayOf = ({ code, key }) => DRIVE[code || key];
const actionOf = ({ code = '', key = '' }) => ACTIONS[key.toLowerCase()] ?? ACTIONS[code.replace('Key', '').toLowerCase()];

/** Close to the edge of the screen a finger has little room to pull. There a short way counts as much as a long one elsewhere. */
const stretch = (way, room) => way * FULL / clamp(room - RIM, TIGHT, FULL);

/** What a pull of (dx, dy) pixels means. back: it was already braking. Fills and returns out: { steer, gas, brake, back }. */
export function readPull(dx, dy, back, out) {
  const far = clamp((Math.hypot(dx, dy) - DEAD) / (FULL - DEAD));
  const angle = Math.abs(Math.atan2(dx, -dy)) * 180 / Math.PI;                                            // 0 is up, 180 is down
  out.back = angle > (back ? FORTH : BACK);
  const aside = out.back ? 180 - angle : angle;
  out.steer = far ? Math.sign(dx) * clamp((aside - STRAIGHT) / (SHARP - STRAIGHT)) : 0;
  out.gas = out.back ? 0 : far;
  out.brake = out.back ? far : 0;
  return out;
}

/** A quiet ring under the finger, so that it feels where the middle is. */
function makeRing() {
  const ring = document.createElement('div'), dot = ring.appendChild(document.createElement('div'));
  const round = size => `position:absolute;left:${-size / 2}px;top:${-size / 2}px;width:${size}px;height:${size}px;border-radius:50%;`;
  ring.setAttribute('aria-hidden', 'true');
  ring.style.cssText = `${round(FULL * 2)}position:fixed;z-index:1;pointer-events:none;opacity:0;transition:opacity .18s;`
    + 'border:1.5px solid rgb(255 255 255/.5);background:rgb(20 24 40/.10);box-sizing:border-box;will-change:transform,opacity';
  dot.style.cssText = `${round(44)}left:calc(50% - 22px);top:calc(50% - 22px);background:rgb(255 255 255/.55);will-change:transform`;
  document.body.append(ring);
  return {
    show({ x, y, dx, dy }) {
      const far = Math.max(Math.hypot(dx, dy) / FULL, 1);
      ring.style.transform = `translate(${x}px,${y}px)`;
      dot.style.transform = `translate(${dx / far}px,${dy / far}px)`;
      ring.style.opacity = 1;
    },
    hide() { ring.style.opacity = 0; },
    remove() { ring.remove(); },
  };
}

/**
 * element: the picture. The keys work everywhere on the page as long as most of the picture can be seen.
 * ring: false if something else draws `stick`.
 *
 * Actions for on(): go (the visitor begins to drive), hop, horn, rescue, map, sound, enter, back, kind (kind),
 * look (yaw, up: radians to turn the camera), point (x, y: the mouse is here now; without a place it has left the picture, or it steers),
 * interrupt (a tap in a guided close view), held (a finger has rested on the picture, and is gone again), tap (x, y: a click or a short touch on the picture). Whoever hears a tap may answer what it was, see touch.js. A finger on nothing in particular honks,
 * because a phone has no key for that.
 */
export function makeInput(element, { ring = true } = {}) {
  const wishes = { steer: 0, gas: 0, brake: 0, hop: false, horn: false, nudge: false }, listeners = {}, ears = new AbortController();
  const usual = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';                               // what most people use on a device like this one
  const pressed = new Map(), brief = new Set(), waiting = new Set(), fingers = new Map(), pull = { steer: 0, gas: 0, brake: 0, back: false }, pad = { steer: 0, gas: 0, brake: 0, horn: false };
  let presses = 0, seen = 0, horn = false, honk = false, hop = false, paused = false, busy = false, kind = usual;
  let stick = null, circle = null, clicked = null, lastTap = -Infinity, hasPad = false, padButtons = 0, padTime = 0;
  let honkAt = Infinity, pulled = -Infinity;           // when a tap is going to honk, and when the last pull has ended

  const listen = (where, event, fn, passive = false) => where.addEventListener(event, fn, { signal: ears.signal, passive });
  const on = (action, fn) => { (listeners[action] ??= new Set()).add(fn); return () => listeners[action].delete(fn); };
  /** Returns what the listeners answer, if they do. */
  const tell = (action, ...facts) => { let answer; listeners[action]?.forEach(fn => { answer = fn(...facts) ?? answer; }); return answer; };
  const use = next => { if (next !== kind) { kind = next; tell('kind', kind); } };

  function act(action) {
    if (action === 'hop' && !paused) hop = true;
    tell(action);
  }

  function releaseAll() {
    pressed.clear(); brief.clear(); fingers.clear();
    horn = honk = hop = busy = false; honkAt = Infinity;
    dropStick();
  }

  /** From here on nobody tells the page any more which keys go up. */
  function loseSight() {
    releaseAll();
    waiting.clear();
  }

  // ---------- keys ----------
  /** Below the picture there is a page to read. When the picture is mostly scrolled away, the arrow keys scroll again. */
  function isInView() {
    const { top, bottom, height } = element.getBoundingClientRect();
    return Math.min(bottom, innerHeight) - Math.max(top, 0) > Math.min(height, innerHeight) * .5;
  }

  /** The space bar presses the button that has the focus, unless it only has it because of a click a moment ago. */
  function pressesButton(target) {
    const button = target?.closest?.('button, a, summary, input, [role="button"], [tabindex]');
    return !!button && button !== element && !button.contains(element) && !button.contains(clicked);
  }

  listen(window, 'keydown', event => {
    const { code, key, target, repeat } = event;
    if (event.metaKey || event.ctrlKey || event.altKey) {                                                 // a shortcut of the browser
      if (key === 'Meta') loseSight();                 // while this key is down, others are never reported as released
      return;
    }
    if (event.defaultPrevented || event.isComposing || belongsToPage(target) || !isInView()) return;
    if (wayOf(event)) {
      if (paused) {
        if (!repeat) waiting.add(code || key);         // see carryOn
        return;
      }
      event.preventDefault();                          // or the page would scroll
      if (!repeat) { pressed.set(code || key, ++presses); brief.delete(code || key); }
      use('keys');
      return;
    }
    const action = actionOf(event);
    if (!action || (PRESSES.includes(action) && pressesButton(target))) return;
    if (action === 'hop' && !paused) event.preventDefault();
    if (repeat) return;
    if (action === 'horn') horn = honk = !paused;
    use('keys');
    act(action);
  });
  listen(window, 'keyup', event => {
    const { code, key } = event, id = code || key;
    waiting.delete(id);
    if (pressed.get(id) > seen) brief.add(id); else pressed.delete(id);                                   // on a slow device a tap can fall between two pictures. It still counts for one
    if (key === 'Meta') loseSight();
    if (actionOf(event) === 'horn') horn = false;
  });

  /** Of two opposite keys the one that was pressed last counts. That feels quicker than when they cancel each other. */
  function lastOf(way) {
    let last = 0;
    for (const [id, order] of pressed) if (DRIVE[id] === way) last = Math.max(last, order);
    return last;
  }
  const between = (a, b) => { const x = lastOf(a), y = lastOf(b); return x === y ? 0 : x > y ? -1 : 1; };

  // ---------- finger and mouse ----------
  function dropStick() {
    stick = null;
    pull.steer = pull.gas = pull.brake = 0; pull.back = false;
    circle?.hide();
  }

  /** This finger drives. The pull begins where it came down. */
  function takeWheel(finger) {
    for (const other of fingers.values()) other.drives = false;
    finger.drives = true; finger.looks = finger.moved = false;
    stick = { ...finger.from, dx: 0, dy: 0 };
  }

  /** The finger is not there any more. If nobody drives now and another one is waiting, that one does, from where it is: this is how people change hands. */
  function forget(id) {
    if (fingers.get(id)?.drives) dropStick();
    fingers.delete(id);
    const others = [...fingers.values()], next = others.find(({ moved }) => !moved);
    if (!next || others.some(({ drives }) => drives)) return;
    next.from = { x: next.x, y: next.y };
    takeWheel(next);
  }

  /** Does the finger that drives only lie there, like a palm or the thumb that holds the tablet? Then another one may take over. */
  const wheelRests = () => [...fingers.values()].some(({ drives, moved }) => drives && !moved);

  function moveStick(finger) {
    const dx = finger.x - stick.x, dy = finger.y - stick.y;
    finger.moved ||= Math.hypot(dx, dy) > DEAD;
    if (!finger.moved) return;
    const aside = stretch(dx, dx < 0 ? stick.x : innerWidth - stick.x), back = stretch(dy, dy < 0 ? stick.y : innerHeight - stick.y);
    const part = Math.min(LEASH / Math.hypot(aside, back), 1);
    stick.x += dx * (1 - part); stick.y += dy * (1 - part);
    stick.dx = dx * part; stick.dy = dy * part;
    readPull(aside * part, back * part, pull.back, pull);
    if (!ring || paused) return;
    circle ??= makeRing();
    circle.show(stick);
  }

  listen(element, 'pointerdown', event => {
    const { pointerId, pointerType: type, button, clientX: x, clientY: y, timeStamp } = event, mouse = type === 'mouse';
    if (mouse && button !== 0 && button !== 2) return;
    honkAt = Infinity;
    try { element.setPointerCapture(pointerId); } catch { /* it is already gone */ }
    if (mouse) event.preventDefault();                 // no selecting of text while pulling
    // There is only one mouse and one pen. If it is already down here, nobody has told us that it went up.
    if (type !== 'touch') for (const [id, old] of [...fingers]) if (old.type === type) forget(id);
    const other = [...fingers.values()][0];
    const finger = { x, y, from: { x, y }, since: timeStamp, type, mouse, moved: false, looks: !!other || button === 2, drives: false };
    finger.again = timeStamp - pulled < DOUBLE_TIME;   // the thumb only takes a new grip
    fingers.set(pointerId, finger);
    if (!finger.looks) takeWheel(finger);
    if (other?.drives && !other.moved && timeStamp - other.since < TOGETHER) {                            // two fingers at once only want to look around
      other.drives = false; other.looks = true;
      dropStick();
    }
    use(mouse ? 'mouse' : 'touch');
  });

  listen(element, 'pointermove', event => {
    if (event.pointerType === 'mouse' && !event.buttons) forget(event.pointerId);                         // it was let go where nobody could see it
    const finger = fingers.get(event.pointerId);
    if (!finger) { if (event.pointerType === 'mouse') tell('point', event.clientX, event.clientY); return; }
    if (finger.mouse && finger.moved) tell('point');                                                      // it pulls, so it points at nothing
    const dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    finger.x = event.clientX; finger.y = event.clientY;
    if (finger.looks && wheelRests() && Math.hypot(finger.x - finger.from.x, finger.y - finger.from.y) > DEAD) takeWheel(finger);
    if (finger.drives) moveStick(finger);
    if (!finger.looks) return;
    finger.way = (finger.way ?? 0) + Math.hypot(dx, dy);
    finger.moved ||= finger.way > DEAD;
    if (!finger.moved || paused) return;
    const together = [...fingers.values()].filter(({ looks }) => looks).length;
    tell('look', -dx * LOOK / together, dy * LOOK / together);
  });

  function tapped({ mouse }, x, y) {
    const free = !paused, hit = tell('tap', x, y);
    if (hit === 'thing') lastTap = -Infinity;          // it has answered, so the next tap begins something new
    if (free && (hit === 'car' || !hit && !mouse)) honkAt = mouse ? 0 : performance.now() + WAIT;
  }

  /** A finger that rests on the road sees the ring too, and so where to pull. */
  function offerRing() {
    const finger = [...fingers.values()].find(({ drives }) => drives);
    if (!ring || paused || !finger || finger.moved || performance.now() - finger.since < TAP_TIME) return;
    circle ??= makeRing();
    circle.show(stick);
  }

  const lift = event => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    forget(event.pointerId);
    if (finger.drives && finger.moved) pulled = event.timeStamp;
    if (event.type === 'pointercancel' || finger.moved || (finger.mouse && finger.looks)) return;
    if (!paused && event.timeStamp - finger.since > TAP_TIME) { if (finger.drives) tell('held'); return; }          // on the island from the air a finger that rests can only mean a tap
    // Even the second thumb of somebody holding the accelerator must get
    // the road back on this tap, before a double tap becomes a hop.
    if (!paused && tell('interrupt')) { lastTap = -Infinity; return; }
    const again = event.timeStamp - lastTap < DOUBLE_TIME;
    lastTap = again ? -Infinity : event.timeStamp;
    if (again || (finger.looks && fingers.size)) act('hop');                                              // a double tap, or a tap with the other hand while driving
    else if (!finger.again) tapped(finger, event.clientX, event.clientY);
  };
  listen(element, 'pointerup', lift);
  listen(element, 'pointercancel', lift);
  // The screen knows how many fingers there are. If the one that has just come is alone, the others have left without a word.
  listen(element, 'touchstart', ({ touches }) => {
    const newest = [...fingers.keys()].at(-1);
    if (touches.length === 1) for (const [id, { type }] of [...fingers]) if (type === 'touch' && id !== newest) forget(id);
  }, true);
  listen(element, 'pointerleave', ({ pointerType }) => { if (pointerType === 'mouse') tell('point'); });
  listen(element, 'lostpointercapture', ({ pointerId }) => forget(pointerId));
  listen(element, 'contextmenu', event => event.preventDefault());                                        // the right button looks around
  listen(window, 'pointerdown', event => { clicked = event.target; });

  // An iPhone shows its magnifying glass when a finger comes down twice, unless the page takes the touch for itself. That is only done
  // while somebody drives: at other times a swipe scrolls the page, and it should not have to wait for this. At the sides of the screen the
  // touch stays with the phone, because there a swipe leads back to the page before.
  const takeTouch = event => { const { clientX: x } = event.changedTouches[0]; if (x > SWIPE && x < innerWidth - SWIPE) event.preventDefault(); };
  listen(element, 'touchstart', takeTouch);

  listen(window, 'blur', loseSight);
  listen(window, 'pagehide', loseSight);
  listen(document, 'visibilitychange', () => { if (document.hidden) loseSight(); });

  const before = element.style.cssText;
  Object.assign(element.style, {
    touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', webkitTapHighlightColor: 'transparent',
  });

  // ---------- gamepad ----------
  listen(window, 'gamepadconnected', () => { hasPad = true; });
  listen(window, 'gamepaddisconnected', () => { if (kind === 'pad') use(usual); });

  const PAD = { 0: 'hop', 1: 'horn', 2: 'enter', 3: 'rescue', 8: 'sound', 9: 'map' };                     // A, B, X, Y, and the two small ones in the middle

  function readPad() {
    pad.steer = pad.gas = pad.brake = 0; pad.horn = false;
    if (!hasPad) return;
    const found = [...navigator.getGamepads()].find(p => p?.connected && p.mapping === 'standard');
    const now = performance.now(), dt = clamp((now - padTime) / 1000, 0, .05);
    padTime = now;
    if (!found) { padButtons = 0; return; }
    const { axes: [x = 0, y = 0, lookX = 0, lookY = 0], buttons } = found, value = i => buttons[i]?.value ?? 0;
    pad.steer = clamp(beyond(x, STICK_DEAD) + value(15) - value(14), -1, 1);
    pad.gas = Math.max(value(7), value(12), beyond(-y, .3), 0);
    pad.brake = Math.max(value(6), value(13), beyond(y, .3), 0);
    pad.horn = buttons[1]?.pressed ?? false;
    const down = Object.keys(PAD).reduce((bits, i) => bits | (buttons[i]?.pressed ? 1 << i : 0), 0);
    if (pad.steer || pad.gas > .05 || pad.brake > .05 || down) use('pad');
    for (const i in PAD) if (down & ~padButtons & 1 << i) act(PAD[i]);
    padButtons = down;
    const turn = beyond(lookX, STICK_DEAD), up = beyond(lookY, STICK_DEAD);
    if ((turn || up) && !paused) tell('look', -turn * 2.4 * dt, up * 1.4 * dt);
  }

  return {
    on,
    /**
     * What the car should do now: { steer: -1 (left) to 1, gas: 0 to 1, brake: 0 to 1, hop, horn }. hop is true only once per press.
     * It is always the same object. Call it once per frame.
     */
    read() {
      readPad();
      offerRing();
      const idle = paused;
      wishes.steer = idle ? 0 : clamp(between('left', 'right') + pull.steer + pad.steer, -1, 1);
      const ahead = between('down', 'up');
      wishes.gas = idle ? 0 : Math.max(ahead, pull.gas, pad.gas, 0);
      wishes.brake = idle ? 0 : Math.max(-ahead, pull.brake, pad.brake, 0);
      // A sideways drag includes gas. Distinguish a small steering gesture
      // from a deliberate pedal press for Drive for me.
      wishes.nudge = !idle && !ahead && pad.gas <= .1 && pull.gas > 0 && pull.gas < .6 &&
        Math.abs(stick.dx) > 2 * Math.abs(stick.dy);
      const late = performance.now() >= honkAt;
      if (late) { honkAt = Infinity; tell('horn'); }
      wishes.hop = !idle && hop; wishes.horn = !idle && (horn || honk || late || pad.horn);
      hop = honk = false;
      for (const id of brief) pressed.delete(id);
      brief.clear();
      seen = presses;
      const drives = wishes.gas > .05 || wishes.brake > .05 || Math.abs(wishes.steer) > .05;
      if (drives && !busy) tell('go');
      busy = drives;
      return wishes;
    },
    /** A finger, or the mouse, that is already down somewhere else on the page drives from here on without being lifted. x, y: where it went down, on: the element there. */
    grab({ pointerId, x, y, on, mouse = false }) {
      if (paused || (fingers.size && !wheelRests())) return;                                              // another finger drives already
      try { element.setPointerCapture(pointerId); } catch { return; }                                     // it is already gone
      const type = mouse ? 'mouse' : 'touch', finger = { x, y, from: { x, y }, since: 0, type, mouse };
      fingers.set(pointerId, finger);
      takeWheel(finger);
      finger.moved = true; honkAt = Infinity;
      use(type);
      // Touches are always reported to the element where they began, even when it has left the page. So this finger is never missed when it goes up.
      if (!mouse) for (const end of ['touchend', 'touchcancel']) on.addEventListener(end, ({ timeStamp }) => lift({ type: 'pointercancel', pointerId, timeStamp }), { once: true });
    },
    /** While something else needs the visitor: the car gets nothing, the arrow keys scroll. Map, sound, enter and back still work. */
    pause(yes) {
      if (yes === paused) return;
      paused = yes;
      releaseAll();
      if (yes) element.removeEventListener('touchstart', takeTouch); else listen(element, 'touchstart', takeTouch);
    },
    /** The car is ready. Who has called it with a key and still holds that key drives on with it, and need not press it again. */
    carryOn() {
      for (const id of waiting) { pressed.set(id, ++presses); use('keys'); }
      waiting.clear();
    },
    /** What was used last: 'keys', 'mouse', 'touch' or 'pad'. */
    get kind() { return kind; },
    /** The pull that is going on, for drawing it: { x, y (where it began), dx, dy }, in pixels of the window. Or null. */
    get stick() { return stick; },
    stop() { ears.abort(); circle?.remove(); element.style.cssText = before; },
  };
}
