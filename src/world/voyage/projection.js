// The same island for the person at the wheel and the person watching.
// There is one time source. Captions, steering, chapters, ambience, the
// traveller and even the counter in the stadium all seek to that time.
import { chapters, detour } from '../../data/chapters.ts';
import { linkChapter } from '../ui/line.js';
import { full, short, clock as time, number, clamp } from './playback.js';
import { reader } from './reader.js';
import { direct, momentKey, momentPose } from './shots.js';
import { guidedDrive, progress, timeAt } from './driven.js';
import { captionCarousel } from './captions.js';

const savedKey = 'island-biography-v1';
const label = (el, text) => {
  if (el.textContent !== text) el.textContent = text;
};
const pick = (mode) => (mode === 'short' ? short : full);

export function projection({ canvas, clock, hud, screen, sound, listen, calm, begin, end, drive }) {
  const root = canvas.parentNode,
    ui = root.querySelector('.projection'),
    $ = (q) => ui.querySelector(q);
  const button = (action) => $('[data-show=' + action + ']'),
    menu = $('.choose'),
    watch = button('choose');
  const play = button('play'),
    forward = button('next'),
    book = $('[data-chapter-link]'),
    range = $('input'),
    preview = $('.seek-preview'),
    select = $('select'),
    caption = $('.subtitle'),
    line = $('.timeline');
  const stamp = $('.current small'),
    title = $('.current span'),
    counter = $('.elapsed'),
    toast = $('.announcement');
  const guide = guidedDrive(), speech = reader(sound, notify),
    ears = new AbortController();
  const on = (el, event, fn, capture = false) => el.addEventListener(event, fn, { signal: ears.signal, capture });
  const captions = captionCarousel({ root, hud, on, calm, reviewChanged: syncPause });
  let view = null;
  let island,
    mode = null,
    choosing = false,
    film = full,
    elapsed = 0,
    paused = false,
    rate = 1,
    seeking = false,
    covered = false;
  let camera = 0,
    jump = true,
    atRing = null,
    lastShot = null,
    current,
    notice,
    lastSave = 0,
    active = false;
  let awakeUntil = 0,
    chapterShown = -1;
  function reveal() {
    if (!mode) return;
    awakeUntil = performance.now() + 4100;
    ui.removeAttribute('data-quiet');
  }
  const frozen = () => paused || captions.reviewing() || seeking || covered || !screen.visible;
  const sounds = () => button('sound').setAttribute('aria-pressed', String(sound.playing));
  button('voice').hidden = !speech.available;
  function syncAudio(held = false) {
    if (!mode) return;
    const pressed = String(speech.enabled && sound.playing);
    if (button('voice').getAttribute('aria-pressed') !== pressed) button('voice').setAttribute('aria-pressed', pressed);
    speech.update(mode, elapsed, rate, held || frozen() || elapsed >= film.duration);
  }
  function notify(text) {
    clearTimeout(notice);
    toast.hidden = false;
    label(toast, text);
    notice = setTimeout(() => (toast.hidden = true), 2600);
    button('voice').setAttribute('aria-pressed', String(speech.enabled && sound.playing));
  }
  function save() {
    if (!mode || elapsed < 2) return;
    try {
      if (elapsed >= film.duration - 1) localStorage.removeItem(savedKey);
      else {
        // A guided drive and the long film share a clock. Keep the wheel
        // and the road position, even when the reader is waiting for us.
        let metre;
        if (clock.reading) {
          const { at, car, road, returnGuide } = island;
          metre = returnGuide.target ?? (at.on && car.line === road ? at.s : progress(elapsed));
        }
        localStorage.setItem(savedKey, JSON.stringify({ mode, elapsed, metre, duration: film.duration }));
      }
    } catch {}
  }
  function saved() {
    try {
      const p = JSON.parse(localStorage.getItem(savedKey));
      // Earlier bookmarks stored animation time. Resume at the same bend.
      if (p?.mode === 'full' && p.duration == null && Number.isFinite(p.elapsed) && p.elapsed > 0 && p.elapsed < full.score.duration) {
        p.elapsed = full.seconds(p.elapsed);
      }
      if (['full', 'short'].includes(p?.mode) && Number.isFinite(p.elapsed) && p.elapsed > 0 && p.elapsed < pick(p.mode).duration) {
        if (p.mode !== 'full' || !Number.isFinite(p.metre) || p.metre < 0 || p.metre > island.road.length) delete p.metre;
        return p;
      }
    } catch {}
    return null;
  }
  function uiState() {
    preview.hidden = true;
    menu.hidden = !choosing;
    root.toggleAttribute('data-select', choosing);
    root.toggleAttribute('data-film', !!mode && !clock.reading);
    root.toggleAttribute('data-reading', clock.reading);
    $('.playing').hidden = !mode;
    watch.hidden = (!!mode && !clock.reading) || choosing;
    ui.hidden = !active || covered;
    if (choosing) {
      const p = saved();
      button('resume').hidden = !p;
      if (p) label(button('resume').querySelector('span'), (p.metre === undefined ? 'Resume film · ' : 'Resume drive · ') + time(p.elapsed));
    }
  }
  function pause(yes) {
    paused = yes;
    if (!yes && captions.reviewing()) captions.resume();
    else syncPause();
  }
  function syncPause() {
    const yes = paused || captions.reviewing();
    reveal();
    if (yes) save();
    syncAudio();
    const action = yes ? 'Play' : 'Pause';
    play.title = action + ' (K)';
    play.setAttribute('aria-label', action);
    play.querySelector('use').setAttribute('href', yes ? '#screen-play' : '#screen-pause');
  }
  function seek(t) {
    captions.reset();
    reveal();
    elapsed = clamp(t, 0, film.duration);
    speech.stop();
    jump = true;
    current = null;
    lastShot = null;
    caption.textContent = '';
    syncAudio();
  }
  // Hand the frame to the physical wheels without changing the screenplay.
  // From the menu, start at the current road position. A takeover during
  // the full film keeps its exact caption and any speech already in flight.
  function takeWheel(bookmark) {
    if (!island || !active || clock.reading) return;
    const fromFilm = mode === 'full';
    captions.reset();
    if (bookmark) {
      elapsed = bookmark.elapsed;
      island.auto.stop();
      island.goTo(chapters[full.sample(elapsed).index], bookmark.metre);
      island.cut();
    } else if (!fromFilm) {
      elapsed = timeAt(island.at.s);
      speech.stop();
      current = null;
    }
    begin();
    drive();
    mode = clock.cinema = 'full';
    clock.reading = true;
    film = full;
    choosing = seeking = jump = false;
    view = null;
    lastShot = null;
    rate = 1;
    label(button('speed'), '1×');
    guide.reset(elapsed);
    pause(false);
    clock.seek(full.score.parts, full.frame(elapsed));
    hud.beats.clear();
    if (fromFilm && current) captions.show(full.cues, current, true, false);
    island.chase.cut();
    island.hold(null);
    island.look.shade({}, true);
    uiState();
    root.focus({ preventScroll: true });
  }
  function start(next, t = 0) {
    if (!island || !active) return;
    captions.reset();
    begin();
    clock.reading = false;
    island.returnGuide.reset();
    island.drive.storySpeed = null;
    view = null;
    island.auto.stop();
    island.chase.cut();
    hud.beats.clear();
    hud.hint(null);
    camera = 0;
    choosing = false;
    mode = clock.cinema = next;
    film = pick(mode);
    range.max = film.duration;
    const rail = line.querySelector('div');
    rail.replaceChildren(...film.parts.map(part => {
      const segment = document.createElement('i');
      segment.style.setProperty('--start', (100 * part.start / film.duration) + '%');
      segment.style.setProperty('--length', part.duration / film.duration);
      return segment;
    }));
    for (const p of film.parts) label(select.options[p.index], number(p.index) + '   ' + p.title + '   ' + time(p.duration));
    paused = false;
    seek(t);
    syncPause();
    // Clearing the driving caption also updates its background. The film
    // uses its own gradient immediately behind its subtitles.
    island.look.shade({}, true);
    uiState();
    root.focus({ preventScroll: true });
  }
  function leave(byHand = true) {
    captions.reset();
    save();
    speech.stop();
    if (mode) {
      island.hold(null);
      island.chase.cut();
      hud.beats.clear();
      clock.cinema = mode = null;
      clock.reading = false;
      island.returnGuide.reset();
      island.drive.storySpeed = null;
      guide.interrupt();
      view = null;
      current = null;
      clock.elapsed = 0;
      end();
    }
    choosing = seeking = false;
    uiState();
    if (byHand) drive();
  }
  function selectMode() {
    if (mode) leave(false);
    choosing = true;
    island.auto.stop();
    hud.hint(null);
    uiState();
  }
  function chapter(i) {
    if (!mode) return;
    seek(film.parts[clamp(i, 0, film.parts.length - 1)].start);
  }
  const actions = {
    choose: selectMode,
    drive: takeWheel,
    full: () => start('full'),
    short: () => start('short'),
    explore: () => leave(),
    resume: () => {
      const p = saved();
      if (!p) return;
      if (p.metre !== undefined) takeWheel(p);
      else start(p.mode, p.elapsed);
    },
    play: () => pause(!paused && !captions.reviewing()),
    prev: () => chapter(film.sample(elapsed).index - 1),
    next: () => {
      const next = film.parts[film.sample(elapsed).index + 1];
      const target = next?.start ?? film.cues.at(-1).from;
      if (target > elapsed) seek(target);
    },
    sound: () => listen(!sound.playing),
    map: () => hud.map(true),
    voice() {
      const on = !speech.enabled || !sound.playing;
      speech.toggle(on);
      if (on && !sound.playing) listen(true);
      syncAudio();
      notify(on ? 'Ben’s narration on' : 'Narration off');
    },
    speed() {
      const rates = [1, 1.25, 1.5, 2, 0.75];
      rate = rates[(rates.indexOf(rate) + 1) % rates.length];
      label(button('speed'), rate + '×');
      syncAudio();
    },
    view() {
      camera = (camera + 1) % 3;
      lastShot = null;
      notify(['Cinematic camera', 'Follow the car', 'View from above'][camera]);
    },
  };
  on(ui, 'click', (e) => {
    const el = e.target.closest('[data-show]');
    if (el) actions[el.dataset.show]();
  });
  on(select, 'change', () => chapter(Number(select.value)));
  on(root, 'pointermove', reveal);
  on(root, 'pointerdown', reveal);
  on(ui, 'focusin', reveal);
  // Looking down the timeline must leave the scene, narration and bookmark
  // alone. Only the native slider seeks, including while dragging on touch.
  on(range, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse' || seeking) return;
    const { left, width } = range.getBoundingClientRect();
    if (!width) return;
    const fraction = clamp((e.clientX - left) / width), t = fraction * film.duration;
    const part = film.parts.findLast(p => p.start <= t);
    label(preview, part.title + '  ·  ' + time(t));
    preview.style.setProperty('--point', 100 * fraction + '%');
    preview.hidden = false;
  });
  on(range, 'pointerleave', () => { preview.hidden = true; });
  on(range, 'pointerdown', () => {
    preview.hidden = true;
    seeking = true;
    speech.stop();
  });
  on(range, 'input', () => seek(Number(range.value)));
  for (const key of ['change', 'pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
    on(range, key, () => {
      seeking = false;
      syncAudio();
    });
  on(
    window,
    'keydown',
    (e) => {
      if (!mode || !screen.visible || covered || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      reveal();
      if (e.target === select || e.target === range || e.target.closest?.('dialog,textarea')) return;
      if (e.code === 'Space' && e.target.closest?.('button,a') && e.target.matches(':focus-visible')) return;
      if (e.code === 'BracketLeft' || e.code === 'BracketRight') {
        if (!seeking) captions.step(e.code === 'BracketLeft' ? -1 : 1);
      } else if (e.code === 'KeyK' || e.code === 'Space') {
        if (!e.repeat) actions.play();
      } else if (e.code === 'Escape') {
        if (captions.reviewing()) captions.resume();
        else if (!interrupt()) leave();
      } else if (clock.reading) return;
      else if (e.code === 'KeyL' || e.code === 'KeyJ') seek(elapsed + (e.code === 'KeyL' ? 10 : -10));
      else if (e.code === 'KeyC') {
        if (!e.repeat) actions.view();
      } else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  on(document, 'visibilitychange', () => {
    if (document.hidden) {
      save();
      speech.stop();
    }
  });
  on(window, 'pagehide', () => {
    save();
    speech.stop();
  });
  on(window, 'hashchange', () => {
    save();
    speech.stop();
  });

  function words(sample) {
    const { cue, part, index } = sample;
    if (chapterShown !== index) {
      chapterShown = index;
      linkChapter(book, part);
      forward.title = film.parts[index + 1] ? 'Next chapter' : 'Skip to final line';
      forward.setAttribute('aria-label', forward.title);
      reveal();
    }
    if (!clock.reading && !calm && !frozen() && performance.now() > awakeUntil && !ui.hasAttribute('data-quiet') && !ui.querySelector(':focus-visible')) {
      preview.hidden = true;
      ui.setAttribute('data-quiet', '');
    }
    if (current !== cue) {
      current = cue;
      captions.show(film.cues, cue, clock.reading, !seeking);
    }
    if (clock.reading) return;
    label(stamp, number(index) + ' / 10   ·   ' + part.stamp);
    label(title, part.title);
    const closing = elapsed >= film.cues.at(-1).from;
    if (forward.disabled !== closing) forward.disabled = closing;
    if (select.selectedIndex !== index) select.selectedIndex = index;
    if (!seeking) range.value = elapsed;
    line.style.setProperty('--at', (100 * elapsed) / film.duration + '%');
    const timestamp = time(elapsed);
    if (range.getAttribute('aria-valuetext') !== part.title + ', ' + timestamp)
      range.setAttribute('aria-valuetext', part.title + ', ' + timestamp);
    label(counter, timestamp + ' / ' + time(film.duration));
    if (button('sound').getAttribute('aria-pressed') !== String(sound.playing)) {
      sounds();
      button('sound')
        .querySelector('use')
        .setAttribute('href', sound.playing ? '#screen-sound' : '#screen-mute');
    }
  }
  function interrupt() {
    if (!guide.interrupt()) return false;
    view = { cut: true };
    return true;
  }
  function advanceDrive(dt, hands) {
    const { car, at, auto, road, camera } = island;
    const before = elapsed;
    const { time, limit, shot } = guide.step(elapsed, frozen() ? 0 : dt, {
      s: at.s, on: at.on && car.line === road && !car.carried,
      velocity: car.speed * Math.cos(car.yaw - road.at(at.s).yaw),
      detour: !!auto.detour, brake: hands.brake, steer: hands.steer, calm,
    });
    elapsed = time;
    island.drive.storySpeed = frozen() ? 0 : limit;
    const sample = full.sample(time);
    clock.elapsed = sample.sceneTime;
    if (time >= sample.part.ring && before < sample.part.ring) clock.begin(sample.part.id);
    const shotId = shot ? momentKey(shot.scene, sample.sceneTime) : null;
    view = {
      pose: shot ? momentPose(shot.scene, sample.sceneTime, road, camera.aspect) : null,
      cut: lastShot !== shotId,
    };
    lastShot = shotId;
    words(sample);
    syncAudio(time === before);
    if (Math.abs(elapsed - lastSave) > 2) { save(); lastSave = elapsed; }
  }
  function advance(dt, hands) {
    if (!mode) return null;
    if (clock.reading) { advanceDrive(dt, hands); return null; }
    const before = elapsed;
    if (!frozen() && !jump && dt > 0) {
      elapsed = Math.min(film.duration, speech.follow(elapsed, dt, rate));
    }
    const passed = elapsed - before;
    const splice = film.cuts.some(t => before < t && elapsed >= t);
    if (splice) jump = true;
    const sample = film.sample(elapsed),
      { part, index, s } = sample;
    sample.speed = passed > 0 && !film.cuts.some(t => elapsed < t && elapsed + .05 >= t) ? (film.sample(elapsed + 0.05).position - sample.position) * 20 : 0;
    // The existing articulated models skip zero-length steps. A single
    // pose evaluation after a seek places them even when paused.
    sample.dt = jump ? 0.001 : passed;
    clock.elapsed = sample.sceneTime ?? elapsed;
    if (jump) {
      island.goTo(chapters[index], s);
      clock.seek((film.score ?? film).parts, clock.elapsed);
      island.chase.cut();
      island.cut();
      jump = false;
    } else {
      if (elapsed >= part.actionAt && before < part.actionAt) clock.begin(part.id);
      if (atRing < detour.at && s >= detour.at && !clock.missed) clock.miss();
    }
    atRing = s;
    const shot = direct({ sample, elapsed, mode, road: island.road, aspect: island.camera.aspect, calm, camera });
    sample.cut = splice || lastShot !== shot.id;
    lastShot = shot.id;
    sample.pose = shot.pose;

    words(sample);
    syncAudio();
    if (Math.abs(elapsed - lastSave) > 2) {
      save();
      lastSave = elapsed;
    }
    return sample;
  }
  return {
    advance,
    syncAudio,
    prepare: speech.prepare,
    suspend: speech.stop,
    takeWheel,
    interrupt,
    get view() { return view; },
    get guided() { return clock.reading; },
    get moment() { return guide.current?.id ?? null; },
    start,
    seek,
    pause,
    leave,
    chapter,
    choose: selectMode,
    get playing() {
      return !!mode && !clock.reading;
    },
    get choosing() {
      return choosing;
    },
    get hasProgress() {
      return !!saved();
    },
    get paused() {
      return !!mode && frozen();
    },
    get time() {
      return elapsed;
    },
    get over() {
      return mode && elapsed >= film.duration && !frozen();
    },
    attach(next) {
      island = next;
      jump = true;
    },
    show(on) {
      active = on;
      if (!active && (mode || choosing)) leave(false);
      uiState();
    },
    cover(on) {
      covered = on;
      if (on) {
        island?.returnGuide.hide();
        speech.stop();
        save();
      } else reveal();
      uiState();
    },
    toggle: actions.play,
    stop() {
      captions.reset();
      save();
      speech.dispose();
      clearTimeout(notice);
      ears.abort();
      ui.hidden = true;
    },
  };
}
