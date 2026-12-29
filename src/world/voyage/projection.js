// The same island for the person at the wheel and the person watching.
// There is one time source. Captions, steering, chapters, ambience, the
// traveller and even the counter in the stadium all seek to that time.
import { chapters, detour } from '../../data/chapters.ts';
import { full, short, clock as time, number, clamp } from './storyboard.js';
import { reader } from './reader.js';
import { direct } from './shots.js';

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
    range = $('input'),
    select = $('select'),
    caption = $('.subtitle'),
    line = $('.timeline');
  const stamp = $('.current small'),
    title = $('.current span'),
    counter = $('.elapsed'),
    toast = $('.announcement');
  const speech = reader(notify),
    ears = new AbortController();
  const on = (el, event, fn, capture = false) => el.addEventListener(event, fn, { signal: ears.signal, capture });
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
  const frozen = () => paused || seeking || covered || !screen.visible;
  const sounds = () => button('sound').setAttribute('aria-pressed', String(sound.playing));
  button('voice').hidden = !speech.available;
  function notify(text) {
    clearTimeout(notice);
    toast.hidden = false;
    label(toast, text);
    notice = setTimeout(() => (toast.hidden = true), 2600);
    button('voice').setAttribute('aria-pressed', String(speech.enabled));
  }
  function save() {
    if (!mode || elapsed < 2) return;
    try {
      if (elapsed >= film.duration - 1) localStorage.removeItem(savedKey);
      else localStorage.setItem(savedKey, JSON.stringify({ mode, elapsed }));
    } catch {}
  }
  function saved() {
    try {
      const p = JSON.parse(localStorage.getItem(savedKey));
      if (['full', 'short'].includes(p?.mode) && Number.isFinite(p.elapsed) && p.elapsed > 0 && p.elapsed < pick(p.mode).duration)
        return p;
    } catch {}
    return null;
  }
  function uiState() {
    menu.hidden = !choosing;
    root.toggleAttribute('data-select', choosing);
    root.toggleAttribute('data-film', !!mode);
    $('.playing').hidden = !mode;
    watch.hidden = !!mode || choosing;
    ui.hidden = !active || covered;
    if (choosing) {
      const p = saved();
      button('resume').hidden = !p;
      if (p) label(button('resume').querySelector('span'), 'Resume · ' + time(p.elapsed));
    }
  }
  function pause(yes) {
    paused = yes;
    reveal();
    if (yes) {
      save();
      speech.stop();
    }
    play.title = yes ? 'Play' : 'Pause';
    play.setAttribute('aria-label', play.title);
    play.querySelector('use').setAttribute('href', yes ? '#screen-play' : '#screen-pause');
  }
  function seek(t) {
    reveal();
    elapsed = clamp(t, 0, film.duration);
    speech.stop();
    jump = true;
    current = null;
    lastShot = null;
    caption.textContent = '';
  }
  function start(next, t = 0) {
    if (!island || !active) return;
    begin();
    island.auto.stop();
    island.chase.cut();
    hud.beats.clear();
    hud.hint(null);
    camera = 0;
    choosing = false;
    mode = clock.cinema = next;
    film = pick(mode);
    range.max = film.duration;
    line.querySelector('span').innerHTML = film.parts
      .slice(1)
      .map((p) => '<i style="left:' + (p.start * 100) / film.duration + '%"></i>')
      .join('');
    for (const p of film.parts) label(select.options[p.index], number(p.index) + '   ' + p.title + '   ' + time(p.duration));
    pause(false);
    seek(t);
    uiState();
    root.focus({ preventScroll: true });
  }
  function leave(byHand = true) {
    save();
    speech.stop();
    if (mode) {
      island.hold(null);
      island.chase.cut();
      hud.beats.clear();
      clock.cinema = mode = null;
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
    full: () => start('full'),
    short: () => start('short'),
    explore: () => leave(),
    resume: () => {
      const p = saved();
      if (p) start(p.mode, p.elapsed);
    },
    play: () => pause(!paused),
    prev: () => chapter(film.sample(elapsed).index - 1),
    next: () => {
      const p = film.sample(elapsed).part;
      if (p.index === 9) seek(film.duration - 7);
      else chapter(p.index + 1);
    },
    sound: () => listen(!sound.playing),
    map: () => hud.map(true),
    voice() {
      speech.toggle(!speech.enabled);
      notify(speech.enabled ? 'Reading aloud with your device’s voice' : 'Device narration off');
    },
    speed() {
      const rates = [1, 1.25, 1.5, 2, 0.75];
      rate = rates[(rates.indexOf(rate) + 1) % rates.length];
      label(button('speed'), rate + '×');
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
  on(range, 'pointerdown', () => {
    seeking = true;
    speech.stop();
  });
  on(range, 'input', () => seek(Number(range.value)));
  for (const key of ['change', 'pointerup', 'pointercancel', 'lostpointercapture', 'blur'])
    on(range, key, () => {
      seeking = false;
    });
  on(
    window,
    'keydown',
    (e) => {
      if (!mode || !screen.visible || covered || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
      reveal();
      if (e.target === select || e.target === range || e.target.closest?.('dialog,textarea')) return;
      if (e.code === 'Space' && e.target.closest?.('button,a') && e.target.matches(':focus-visible')) return;
      if (e.code === 'KeyK' || e.code === 'Space') {
        if (!e.repeat) actions.play();
      } else if (e.code === 'Escape') leave();
      else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') seek(elapsed + (e.code === 'ArrowRight' ? 10 : -10));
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
      reveal();
    }
    if (!calm && !frozen() && performance.now() > awakeUntil && !ui.hasAttribute('data-quiet') && !ui.querySelector(':focus-visible'))
      ui.setAttribute('data-quiet', '');
    if (current !== cue) {
      current = cue;
      label(caption, cue?.text ?? '');
      if (cue && !seeking && !calm)
        caption.animate(
          [
            { opacity: 0.1, transform: 'translateY(4px)' },
            { opacity: 1, transform: 'none' },
          ],
          { duration: 350 },
        );
    }
    label(stamp, number(index) + ' / 10   ·   ' + part.stamp);
    label(title, part.title);
    if (select.selectedIndex !== index) select.selectedIndex = index;
    if (!seeking) range.value = elapsed;
    line.style.setProperty('--at', (100 * elapsed) / film.duration + '%');
    label(counter, time(elapsed) + ' / ' + time(film.duration));
    if (button('sound').getAttribute('aria-pressed') !== String(sound.playing)) {
      sounds();
      button('sound')
        .querySelector('use')
        .setAttribute('href', sound.playing ? '#screen-sound' : '#screen-mute');
    }
    speech.update(cue, frozen(), rate);
  }
  function advance(dt) {
    if (!mode) return null;
    const before = elapsed;
    if (!frozen() && !jump && !speech.waiting(elapsed + dt * rate)) elapsed = Math.min(film.duration, elapsed + dt * rate);
    const passed = elapsed - before;
    const sample = film.sample(elapsed),
      { part, index, s } = sample;
    sample.speed = passed > 0 ? (film.sample(elapsed + 0.05).position - sample.position) * 20 : 0;
    // The existing articulated models skip zero-length steps. A single
    // pose evaluation after a seek places them even when paused.
    sample.dt = jump ? 0.001 : passed;
    clock.elapsed = elapsed;
    if (jump) {
      island.goTo(chapters[index], s);
      clock.seek(film.parts, elapsed);
      // Seeking can also cross the watershed. Finish painting both banks
      // before changing viewpoint, even when the film is paused.
      island.look.arrive('all');
      island.look.arrive('done');
      island.chase.cut();
      island.cut();
      jump = false;
    } else {
      if (elapsed >= part.ring && before < part.ring) clock.begin(part.id);
      if (atRing < detour.at && s >= detour.at && !clock.missed) clock.miss();
    }
    atRing = s;
    const shot = direct({ sample, elapsed, mode, road: island.road, aspect: island.camera.aspect, calm, camera });
    sample.cut = lastShot !== shot.id;
    lastShot = shot.id;
    sample.pose = shot.pose;

    words(sample);
    if (Math.abs(elapsed - lastSave) > 2) {
      save();
      lastSave = elapsed;
    }
    return sample;
  }
  return {
    advance,
    start,
    seek,
    pause,
    leave,
    chapter,
    choose: selectMode,
    get playing() {
      return !!mode;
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
        speech.stop();
        save();
      } else reveal();
      uiState();
    },
    toggle: actions.play,
    stop() {
      save();
      speech.stop();
      clearTimeout(notice);
      ears.abort();
      ui.hidden = true;
    },
  };
}
