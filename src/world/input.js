// What the visitor wants: keys, a finger, the mouse or a gamepad, all turned into the same few numbers.
//
// A finger or the mouse can go down anywhere on the picture and pull. The direction steers, the distance is the gas, and pulling back brakes
// and then reverses. The point where it went down follows a finger that goes far, so turning around never takes a long way.

// Keys for driving count by their place on the keyboard, the others by their letter.
const DRIVE = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
const ACTIONS = { ' ': 'hop', h: 'horn', r: 'rescue', m: 'map', n: 'sound', e: 'enter', enter: 'enter', escape: 'back' };
const PRESSES = ['hop', 'enter'];                      // the keys for these also press buttons

// Pixels a pull needs to count, to be full gas, and before the anchor follows.
const DEAD = 9, FULL = 68, LEASH = 84;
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
 * tap (x, y: a click or a short touch on the picture). Whoever hears a tap may answer what it was, see touch.js. A finger on nothing in particular honks,
 * because a phone has no key for that.
 */
export function makeInput(element, { ring = true } = {}) {
  const wishes = { steer: 0, gas: 0, brake: 0, hop: false, horn: false }, listeners = {}, ears = new AbortController();
  const pressed = new Map(), fingers = new Map(), pull = { steer: 0, gas: 0, brake: 0, back: false }, pad = { steer: 0, gas: 0, brake: 0, horn: false };
  let presses = 0, horn = false, hop = false, paused = false, busy = false, kind = matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
  let stick = null, circle = null, clicked = null, lastTap = -Infinity, hasPad = false, padButtons = 0, padTime = 0;
  let honkAt = Infinity, pulled = -Infinity;           // when a tap is going to honk, and when the last pull has ended

  const listen = (where, event, fn) => where.addEventListener(event, fn, { signal: ears.signal, passive: false });
  const on = (action, fn) => { (listeners[action] ??= new Set()).add(fn); return () => listeners[action].delete(fn); };
  /** Returns what the listeners answer, if they do. */
  const tell = (action, ...facts) => { let answer; listeners[action]?.forEach(fn => { answer = fn(...facts) ?? answer; }); return answer; };
  const use = next => { if (next !== kind) { kind = next; tell('kind', kind); } };

  function act(action) {
    if (action === 'hop' && !paused) hop = true;
    tell(action);
  }

  function releaseAll() {
    pressed.clear(); fingers.clear();
    horn = hop = busy = false; honkAt = Infinity;
    dropStick();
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
      if (key === 'Meta') releaseAll();                // while this key is down, others are never reported as released
      return;
    }
    if (event.defaultPrevented || event.isComposing || belongsToPage(target) || !isInView()) return;
    const way = DRIVE[code];
    if (way) {
      if (paused) return;
      event.preventDefault();                          // or the page would scroll
      if (!repeat) pressed.set(code, ++presses);
      use('keys');
      return;
    }
    const latin = key.length > 1 || key.charCodeAt(0) < 128;                                              // in other alphabets the key in the same place counts
    const action = ACTIONS[(latin ? key : code.replace('Key', '')).toLowerCase()];
    if (!action || (PRESSES.includes(action) && pressesButton(target))) return;
    if (action === 'hop' && !paused) event.preventDefault();
    if (repeat) return;
    if (action === 'horn') horn = !paused;
    use('keys');
    act(action);
  });
  listen(window, 'keyup', ({ code, key }) => {
    pressed.delete(code);
    if (key === 'Meta') releaseAll();
    if (ACTIONS[key.toLowerCase()] === 'horn' || code === 'KeyH') horn = false;
  });

  /** Of two opposite keys the one that was pressed last counts. That feels quicker than when they cancel each other. */
  function lastOf(way) {
    let last = 0;
    for (const [code, order] of pressed) if (DRIVE[code] === way) last = Math.max(last, order);
    return last;
  }
  const between = (a, b) => { const x = lastOf(a), y = lastOf(b); return x === y ? 0 : x > y ? -1 : 1; };

  // ---------- finger and mouse ----------
  function dropStick() {
    stick = null;
    pull.steer = pull.gas = pull.brake = 0; pull.back = false;
    circle?.hide();
  }

  function moveStick(finger) {
    const dx = finger.x - stick.x, dy = finger.y - stick.y, far = Math.hypot(dx, dy);
    if (far > LEASH) { stick.x += dx * (1 - LEASH / far); stick.y += dy * (1 - LEASH / far); }
    stick.dx = finger.x - stick.x; stick.dy = finger.y - stick.y;
    readPull(stick.dx, stick.dy, pull.back, pull);
    if (far < DEAD) return;
    finger.moved = true;
    if (!ring || paused) return;
    circle ??= makeRing();
    circle.show(stick);
  }

  listen(element, 'pointerdown', event => {
    const { pointerId, pointerType, button, clientX: x, clientY: y, timeStamp } = event, mouse = pointerType === 'mouse';
    if (mouse && button !== 0 && button !== 2) return;
    honkAt = Infinity;
    try { element.setPointerCapture(pointerId); } catch { /* it is already gone */ }
    if (mouse) event.preventDefault();                 // no selecting of text while pulling
    const finger = { x, y, since: timeStamp, moved: false, looks: mouse && button === 2, drives: false, mouse, again: timeStamp - pulled < DOUBLE_TIME };       // again: the thumb only takes a new grip
    const other = [...fingers.values()][0];
    if (!finger.looks && !other) { finger.drives = true; stick = { x, y, dx: 0, dy: 0 }; } else finger.looks = true;
    if (other?.drives && !other.moved && timeStamp - other.since < TOGETHER) {                            // two fingers at once only want to look around
      other.drives = false; other.looks = true;
      dropStick();
    }
    fingers.set(pointerId, finger);
    use(mouse ? 'mouse' : 'touch');
  });

  listen(element, 'pointermove', event => {
    const finger = fingers.get(event.pointerId);
    if (!finger) { if (event.pointerType === 'mouse') tell('point', event.clientX, event.clientY); return; }
    if (finger.mouse && finger.moved) tell('point');                                                     // it pulls, so it points at nothing
    const dx = event.clientX - finger.x, dy = event.clientY - finger.y;
    finger.x = event.clientX; finger.y = event.clientY;
    if (finger.drives && stick) moveStick(finger);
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

  const lift = event => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    fingers.delete(event.pointerId);
    if (finger.drives) dropStick();
    if (finger.drives && finger.moved) pulled = event.timeStamp;
    if (event.type === 'pointercancel' || finger.moved || event.timeStamp - finger.since > TAP_TIME || (finger.mouse && finger.looks)) return;
    const again = event.timeStamp - lastTap < DOUBLE_TIME;
    lastTap = again ? -Infinity : event.timeStamp;
    if (again || (finger.looks && fingers.size)) act('hop');                                              // a double tap, or a tap with the other hand while driving
    else if (!finger.again) tapped(finger, event.clientX, event.clientY);
  };
  listen(element, 'pointerup', lift);
  listen(element, 'pointercancel', lift);
  listen(element, 'pointerleave', ({ pointerType }) => { if (pointerType === 'mouse') tell('point'); });
  listen(element, 'lostpointercapture', ({ pointerId }) => {
    const finger = fingers.get(pointerId);
    fingers.delete(pointerId);
    if (finger?.drives) dropStick();
  });
  listen(element, 'contextmenu', event => event.preventDefault());                                        // the right button looks around
  listen(window, 'pointerdown', event => { clicked = event.target; });

  // An iPhone shows its magnifying glass when a finger comes down twice, unless the page takes the touch for itself. That is only done
  // while somebody drives: at other times a swipe scrolls the page, and it should not have to wait for this.
  const takeTouch = event => event.preventDefault();
  listen(element, 'touchstart', takeTouch);

  listen(window, 'blur', releaseAll);
  listen(window, 'pagehide', releaseAll);
  listen(document, 'visibilitychange', () => { if (document.hidden) releaseAll(); });

  const before = element.style.cssText;
  Object.assign(element.style, {
    touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none', webkitTapHighlightColor: 'transparent',
  });

  // ---------- gamepad ----------
  listen(window, 'gamepadconnected', () => { hasPad = true; });

  const PAD = { 0: 'hop', 1: 'horn', 2: 'enter', 3: 'rescue', 8: 'sound', 9: 'map' };                     // A, B, X, Y, and the two small ones in the middle

  function readPad() {
    pad.steer = pad.gas = pad.brake = 0; pad.horn = false;
    if (!hasPad) return;
    const found = [...navigator.getGamepads()].find(p => p?.connected && p.mapping === 'standard');
    const now = performance.now(), dt = clamp((now - padTime) / 1000, 0, .05);
    padTime = now;
    if (!found) return;
    const { axes: [x, y, lookX = 0, lookY = 0], buttons } = found, value = i => buttons[i]?.value ?? 0;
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
      const idle = paused;
      wishes.steer = idle ? 0 : clamp(between('left', 'right') + pull.steer + pad.steer, -1, 1);
      const ahead = between('down', 'up');
      wishes.gas = idle ? 0 : Math.max(ahead, pull.gas, pad.gas, 0);
      wishes.brake = idle ? 0 : Math.max(-ahead, pull.brake, pad.brake, 0);
      const late = performance.now() >= honkAt;
      if (late) { honkAt = Infinity; tell('horn'); }
      wishes.hop = !idle && hop; wishes.horn = !idle && (horn || late || pad.horn);
      hop = false;
      const drives = wishes.gas > .05 || wishes.brake > .05 || Math.abs(wishes.steer) > .05;
      if (drives && !busy) tell('go');
      busy = drives;
      return wishes;
    },
    /** A finger that is already down somewhere else on the page drives from here on without being lifted. x, y: where it went down, on: the element there. */
    grab({ pointerId, x, y, on }) {
      if (paused || fingers.size) return;              // another finger drives already
      try { element.setPointerCapture(pointerId); } catch { return; }                                     // it is already gone
      fingers.set(pointerId, { x, y, since: 0, moved: true, looks: false, drives: true, mouse: false });
      stick = { x, y, dx: 0, dy: 0 }; honkAt = Infinity;
      use('touch');
      // Touches are always reported to the element where they began, even when it has left the page. So this finger is never missed when it goes up.
      for (const end of ['touchend', 'touchcancel']) on.addEventListener(end, ({ timeStamp }) => lift({ type: 'pointercancel', pointerId, timeStamp }), { once: true });
    },
    /** While something else needs the visitor: the car gets nothing, the arrow keys scroll. Map, sound, enter and back still work. */
    pause(yes) {
      if (yes === paused) return;
      paused = yes;
      releaseAll();
      if (yes) element.removeEventListener('touchstart', takeTouch); else listen(element, 'touchstart', takeTouch);
    },
    /** What was used last: 'keys', 'mouse', 'touch' or 'pad'. */
    get kind() { return kind; },
    /** The pull that is going on, for drawing it: { x, y (where it began), dx, dy }, in pixels of the window. Or null. */
    get stick() { return stick; },
    stop() { ears.abort(); circle?.remove(); element.style.cssText = before; },
  };
}
