// The recording is the clock, even after a seek, a speed change or time
// on the lock screen. No second timer has to keep up with the voice.
import times from "../data/spoken-words.json";

type Line = { button: HTMLButtonElement; words: HTMLSpanElement[]; timing: number[]; from: number };

export function subtitles(book: HTMLElement, jump: (time: number) => void) {
  const pane = book.querySelector<HTMLElement>(".transcript")!;
  const back = book.querySelector<HTMLButtonElement>(".return")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const lines: Line[] = [];
  const fragment = document.createDocumentFragment();

  // Each row is one breath of the full edit, in start/end millisecond
  // pairs. Keep the text itself in story.ts, including its punctuation.
  const chapters = document.querySelectorAll<HTMLElement>("#story .chapter");
  let end = 0;
  for (const [index, section] of times.entries()) {
    const text = [...chapters[index].querySelectorAll(".told p")].flatMap(p => p.textContent!.trim().split(/\s+/));
    let offset = 0;
    for (const [line, timing] of section.entries()) {
      const button = document.createElement("button");
      button.className = "phrase";
      button.type = "button";
      button.tabIndex = -1;
      const words: HTMLSpanElement[] = [];
      for (let i = 0; i < timing.length; i += 2) {
        const word = document.createElement("span");
        word.textContent = text[offset++];
        if (i) button.append(" ");
        button.append(word);
        words.push(word);
      }
      // The chapter opens in a breath. Show its own first line immediately,
      // but only start the sweep when the voice comes in.
      const from = line === 0 ? Number(chapters[index].dataset.start) * 1000
        : timing[0] - Math.min(200, (timing[0] - end) / 2);
      end = timing[timing.length - 1];
      lines.push({ button, timing, words, from });
      fragment.append(button);
    }
  }
  pane.replaceChildren(fragment);

  let active = -1, word = -1, browsing = false, timeout = 0, sweep = -1;
  function center(smooth: boolean) {
    if (browsing || active < 0 || !book.hasAttribute("data-full")) return;
    const { button, words } = lines[active];
    const height = pane.clientHeight;
    // On a phone held sideways even one line may fill most of the view.
    const target = button.offsetHeight > height * .64 && word >= 0 ? words[word] : button;
    const top = pane.scrollTop + target.getBoundingClientRect().top - pane.getBoundingClientRect().top
      + target.offsetHeight / 2 - height * .45;
    pane.scrollTo({ top, behavior: smooth && !calm.matches ? "smooth" : "instant" });
  }

  // Browse older lines without fighting the automatic movement.
  function follow(smooth: boolean) {
    clearTimeout(timeout);
    browsing = false;
    back.hidden = true;
    pane.removeAttribute("data-browsing");
    center(smooth);
  }
  function browse() {
    browsing = true;
    back.hidden = false;
    pane.setAttribute("data-browsing", "");
    clearTimeout(timeout);
    timeout = window.setTimeout(() => follow(true), 5500);
  }
  pane.addEventListener("wheel", browse, { passive: true });
  pane.addEventListener("touchmove", browse, { passive: true });
  back.addEventListener("click", () => follow(true));
  new ResizeObserver(() => center(false)).observe(pane);
  pane.addEventListener("click", event => {
    const element = event.target as HTMLElement;
    const target = element.closest(".phrase");
    const line = lines.find(row => row.button === target);
    if (!line) return;
    const index = Math.max(0, line.words.indexOf(element as HTMLSpanElement));
    jump(line.timing[index * 2] / 1000);
  });
  pane.addEventListener("keydown", event => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const next = lines[active + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;
    event.preventDefault();
    jump(next.timing[0] / 1000);
    next.button.focus({ preventScroll: true });
  });

  function show(seconds: number, seek = false) {
    const ms = seconds * 1000;
    let index = Math.max(active, 0);
    while (index > 0 && ms < lines[index].from) index--;
    while (index + 1 < lines.length && ms >= lines[index + 1].from) index++;
    const { button, words, timing } = lines[index];
    const moved = index !== active;
    if (moved) {
      const old = lines[active];
      if (old) {
        old.button.removeAttribute("aria-current");
        old.button.tabIndex = -1;
        old.words[word]?.removeAttribute("data-voice");
      }
      active = index;
      button.tabIndex = 0;
      button.setAttribute("aria-current", "true");
      word = -1;
    }
    let next = words.length - 1;
    while (next >= 0 && timing[next * 2] > ms + 1) next--;
    const changed = word !== next;
    if (moved || changed) {
      if (word >= 0) words[word].removeAttribute("data-voice");
      word = next;
      words.forEach((span, i) => span.toggleAttribute("data-past", i < word));
      if (word >= 0) words[word].setAttribute("data-voice", "");
    }
    if (word >= 0) {
      const start = timing[2 * word], finish = timing[2 * word + 1];
      const fill = calm.matches ? 1 : Math.min(1, (ms - start) / (finish - start));
      const amount = Math.round(fill * 124 - 24);
      if (changed || moved || amount !== sweep) {
        sweep = amount;
        words[word].style.setProperty("--sweep", amount + "%");
      }
    }
    if (seek) follow(false);
    else if (moved || (changed && button.offsetHeight > pane.clientHeight * .64)) center(true);
  }
  return { show };
}
