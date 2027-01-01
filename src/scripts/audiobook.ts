import { closeWithBack } from "../lib/back";
import type { subtitles } from "./subtitles";

const root = document.documentElement;
const book = document.querySelector<HTMLDialogElement>("dialog.book")!;
const audio = book.querySelector("audio")!;
const playlist = document.querySelector<HTMLDialogElement>("#book-list")!;
const listen = [...document.querySelectorAll<HTMLButtonElement>("#story [data-listen]")];
const chapters = [...playlist.querySelectorAll<HTMLButtonElement>("[data-play]")].map(button => {
  const id = button.dataset.play!;
  const start = Number(document.getElementById(id)!.dataset.start);
  return { id, start, button, title: button.children[1].textContent!, art: button.style.getPropertyValue("--art") };
});
const storyTime = document.querySelector<HTMLElement>('[data-listen="book"] .time')!;
const choice = book.querySelector<HTMLButtonElement>(".current")!;
const toggle = book.querySelector<HTMLButtonElement>(".toggle")!;
const progress = book.querySelector("input")!;
const speed = book.querySelector("select")!;
const elapsed = book.querySelector<HTMLElement>("[data-elapsed]")!;
const status = book.querySelector<HTMLElement>(".notice")!;
const duration = Number(progress.max);
const clock = (s: number) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const storage = "ben-audiobook-v1";
let transcript: ReturnType<typeof subtitles> | undefined;
let position = 0, chapter = -1, frame = 0, saved = -1, loading = false;
let pending: number | null = null;
const large = () => book.hasAttribute("data-full");
// A chapter picker may sit over either player. One history owner
// dismisses only the topmost surface, including on an iOS back swipe.
const historyChange = closeWithBack(() => large() || playlist.open, () => {
  if (playlist.open) {
    playlist.close();
    historyChange();
  } else minimize();
});

// Listening has its own bookmark. Never overwrite the film or the car's
// last position, and never start downloading a recording on page load.
try {
  const memory = JSON.parse(localStorage.getItem(storage) ?? "null");
  if (memory?.time > 0 && memory.time < duration && Number.isFinite(memory.time)) position = memory.time;
  if ([...speed.options].some(o => o.value === memory?.speed)) speed.value = memory.speed;
} catch { /* Reading also works with storage turned off. */ }

function save() {
  saved = Math.floor(position);
  try { localStorage.setItem(storage, JSON.stringify({ time: position >= duration ? 0 : position, speed: speed.value })); } catch {}
}

function updateStoryTime() {
  storyTime.textContent = clock(position > 0 && position < duration ? position : duration);
}

function buttons() {
  const playing = !audio.paused;
  book.toggleAttribute("data-playing", playing);
  toggle.setAttribute("aria-label", playing ? "Pause" : position >= duration ? "Replay" : "Play");
  updateStoryTime();
  for (const button of listen) {
    const whole = button.dataset.listen === "book";
    const selected = whole || button.dataset.listen === chapters[chapter]?.id;
    let label = "Listen";
    if (selected && playing) label = "Now playing";
    else if (whole) label = position >= duration ? "Play again" : position > 0 ? "Resume story" : "Listen to my story";
    button.toggleAttribute("data-playing", selected && playing);
    button.querySelector("[data-label]")!.textContent = label;
  }
}

function labelChoice() {
  const action = large() ? "Choose a chapter" : "Show synced transcript";
  choice.title = action;
  choice.setAttribute("aria-label", action + ", " + chapters[chapter].title);
}

function cover(index: number) {
  const { art, title, button } = chapters[index];
  const count = "Chapter " + String(index + 1).padStart(2, "0") + " of " + chapters.length;
  chapters[chapter]?.button.removeAttribute("aria-current");
  button.setAttribute("aria-current", "true");
  chapter = index;
  book.querySelector("[data-count]")!.textContent = count;
  book.querySelector("[data-title]")!.textContent = title;
  labelChoice();
  book.style.setProperty("--focus", button.style.getPropertyValue("--focus"));
  book.style.setProperty("--art", art);
  const layers = book.querySelectorAll<HTMLElement>(".ambience > div");
  const next = layers[index % 2];
  next.style.backgroundImage = art;
  layers.forEach(layer => layer.toggleAttribute("data-visible", layer === next));
  if ("mediaSession" in navigator && typeof MediaMetadata !== "undefined") {
    navigator.mediaSession.metadata = new MediaMetadata({
      title, album: "How I got here", artist: "Ben Woodward",
      artwork: [{ src: "/photos/ben-woodward-640.jpg", sizes: "640x640", type: "image/jpeg" }],
    });
  }
  buttons();
}

function paint(seek = false) {
  if (!book.open) return;
  position = pending ?? (audio.ended ? duration : Math.min(duration, audio.currentTime));
  const index = chapters.reduce((last, item, i) => item.start <= position + .001 ? i : last, 0);
  if (index !== chapter) cover(index);
  progress.value = String(Math.floor(position));
  progress.parentElement!.style.setProperty("--at", position / duration * 100 + "%");
  elapsed.textContent = clock(position);
  if (!large()) updateStoryTime();
  progress.setAttribute("aria-valuetext", clock(position) + " of " + clock(duration));
  if (large()) transcript?.show(position, seek);
}

function sync() {
  cancelAnimationFrame(frame);
  if (audio.paused || !large() || document.hidden) return;
  const tick = () => {
    transcript?.show(pending ?? audio.currentTime);
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
}

function notice(message = "") {
  status.hidden = !message;
  status.textContent = message;
}

function applySpeed() {
  audio.defaultPlaybackRate = audio.playbackRate = Number(speed.value);
  speed.previousElementSibling!.textContent = speed.value + "×";
}
function seek(t: number) {
  const time = Math.max(0, Math.min(t, duration));
  const replay = position >= duration;
  if (!audio.readyState) pending = time;
  else { pending = null; audio.currentTime = time; }
  paint(true);
  if (replay !== (position >= duration)) buttons();
}
function play(t?: number) {
  notice();
  if (!audio.hasAttribute("src") || audio.error) {
    pending = t ?? position;
    audio.src = audio.dataset.file!;
  }
  if (t !== undefined) seek(t);
  else if (position >= duration) seek(0);
  applySpeed();
  // Start inside the gesture, before fetching or painting the transcript.
  audio.play().catch(error => {
    if (error.name !== "AbortError" && book.open) notice("Audio couldn’t start. Press play to try again.");
  });
}
function pause() {
  audio.pause();
  paint();
  save();
}
function skip(delta: number) { seek((pending ?? audio.currentTime) + delta); }

function mediaKeys(on: boolean) {
  if (!("mediaSession" in navigator)) return;
  const handlers: Partial<Record<MediaSessionAction, MediaSessionActionHandler>> = {
    play: () => play(), pause, seekto: event => seek(event.seekTime ?? position),
    seekbackward: event => skip(-(event.seekOffset ?? 15)), seekforward: event => skip(event.seekOffset ?? 15),
    previoustrack: () => play(chapters[Math.max(0, chapter - 1)].start),
    nexttrack: () => play(chapters[Math.min(chapter + 1, chapters.length - 1)].start),
  };
  for (const [key, handler] of Object.entries(handlers)) {
    try { navigator.mediaSession.setActionHandler(key as MediaSessionAction, on ? handler : null); } catch {}
  }
  if (!on) navigator.mediaSession.metadata = null;
}

function expand() {
  if (large()) return;
  if (book.open) book.close();
  book.setAttribute("data-full", "");
  root.dataset.book = "open";
  book.showModal();
  toggle.focus({ preventScroll: true });
  if (chapter >= 0) cover(chapter);
  historyChange();
  mediaKeys(true);
  if (transcript) transcript.show(position, true);
  else if (!loading) {
    loading = true;
    import("./subtitles").then(({ subtitles }) => {
      transcript = subtitles(book, time => play(time));
      if (large()) transcript.show(position, true);
    }).catch(() => notice("Couldn’t load the transcript. Reopen the player to retry."))
      .finally(() => { loading = false; });
  }
  sync();
}
function minimize() {
  if (!large()) return;
  book.close();
  book.removeAttribute("data-full");
  root.dataset.book = "small";
  book.show();
  labelChoice();
  updateStoryTime();
  historyChange();
  sync();
}
function close() {
  if (!book.open) return;
  pause();
  playlist.close();
  book.close();
  book.removeAttribute("data-full");
  delete root.dataset.book;
  historyChange();
  mediaKeys(false);
  buttons();
  sync();
}

listen.forEach(button => button.addEventListener("click", () => {
  if (button.hasAttribute("data-playing")) return pause();
  const part = chapters.find(item => item.id === button.dataset.listen);
  const resume = position >= duration ? 0 : position;
  const time = part && (!book.open || part !== chapters[chapter]) ? part.start : resume;
  expand();
  play(time);
}));
toggle.addEventListener("click", () => audio.paused ? play() : pause());
book.querySelector(".finish")!.addEventListener("click", close);
book.querySelector(".shrink")!.addEventListener("click", minimize);
book.addEventListener("cancel", e => { e.preventDefault(); minimize(); });
book.querySelectorAll<HTMLElement>("[data-skip]").forEach(button => button.addEventListener("click", () => skip(Number(button.dataset.skip))));
progress.addEventListener("input", () => seek(progress.valueAsNumber));
speed.addEventListener("change", () => { applySpeed(); save(); });
book.addEventListener("keydown", e => {
  if (e.target === speed || e.target === progress || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Space" && !(e.target as HTMLElement).closest("button")) { e.preventDefault(); toggle.click(); }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); skip(e.key === "ArrowRight" ? 15 : -15); }
});

function choose() {
  playlist.showModal();
  historyChange();
  const current = chapters[chapter].button;
  current.focus({ preventScroll: true });
  current.scrollIntoView({ block: "center" });
}
book.querySelector("[data-chapters]")!.addEventListener("click", choose);
choice.addEventListener("click", () => large() ? choose() : expand());
playlist.addEventListener("close", historyChange);
playlist.addEventListener("click", e => {
  if (e.target === playlist) playlist.close();
});
chapters.forEach(({ button, start }) => button.addEventListener("click", () => {
  playlist.close();
  play(start);
}));

audio.addEventListener("loadedmetadata", () => {
  if (pending !== null) seek(pending);
  applySpeed();
});
audio.addEventListener("seeking", () => paint(true));
audio.addEventListener("play", () => { buttons(); sync(); });
audio.addEventListener("pause", () => { paint(); buttons(); save(); sync(); });
audio.addEventListener("playing", () => notice());
audio.addEventListener("error", () => notice("Audio couldn’t load. Press play to retry."));
audio.addEventListener("timeupdate", () => {
  paint();
  if (Math.abs(position - saved) >= 3) save();
});
audio.addEventListener("ended", () => { paint(); buttons(); save(); });
document.addEventListener("visibilitychange", sync);
addEventListener("pagehide", () => { if (book.open) pause(); });
new MutationObserver(() => {
  if (root.dataset.view === "island") close();
}).observe(root, { attributes: true, attributeFilter: ["data-view"] });
applySpeed();
buttons();
