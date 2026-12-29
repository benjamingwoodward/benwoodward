// Optional device voice. The on-screen story is the master clock. If the
// synthesizer is slower, let it finish rather than cutting off the last word.
export function reader(notify) {
  const synth = window.speechSynthesis;
  let enabled = false,
    last = null,
    current = null,
    until = 0;
  function stop() {
    if (current) {
      current = null;
      synth.cancel();
    }
    last = null;
  }
  function toggle(on) {
    enabled = on && !!synth;
    stop();
  }
  function update(cue, paused, rate) {
    if (!enabled || paused || !cue) {
      stop();
      return;
    }
    if (cue === last) return;
    stop();
    last = cue;
    const voice = new SpeechSynthesisUtterance(cue.text);
    voice.lang = 'en-US';
    const voices = synth.getVoices().filter((v) => v.lang.startsWith('en'));
    voice.voice = voices.find((v) => v.localService && v.default) ?? voices.find((v) => v.localService) ?? null;
    const wpm = (cue.text.split(' ').length * 60) / (cue.end - cue.from);
    voice.rate = Math.min(1.7, Math.max(0.84, (wpm / 158) * rate));
    until = performance.now() + Math.max(6000, 2000 * (cue.end - cue.from));
    current = voice;
    voice.onend = () => {
      if (current === voice) current = null;
    };
    voice.onerror = () => {
      if (current !== voice) return;
      current = null;
      enabled = false;
      notify('Device narration is unavailable in this browser.');
    };
    synth.speak(voice);
  }
  return {
    toggle,
    stop,
    update,
    get enabled() {
      return enabled;
    },
    available: !!synth && 'SpeechSynthesisUtterance' in window,
    waiting: (next) => current && next >= last.end && performance.now() < until,
  };
}
