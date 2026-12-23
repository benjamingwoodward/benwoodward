// The market square. The clock on the town hall shows the real time in Finland.

const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Helsinki', hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23' });

/** Hours since midnight in Finland, as a number like 13.25. */
function finnishTime() {
  const { hour, minute, second } = Object.fromEntries(clock.formatToParts(new Date()).map(({ type, value }) => [type, +value]));
  return hour + minute / 60 + second / 3600;
}

export function create({ part }) {
  const hours = part('hand_h'), minutes = part('hand_m');
  if (!hours || !minutes) return {};
  let wait = 0;
  return {
    tick(dt) {
      wait -= dt;
      if (wait > 0) return;
      wait = 5;
      const time = finnishTime();
      hours.turn('y', time / 12 * 2 * Math.PI);
      minutes.turn('y', time * 2 * Math.PI);
    },
  };
}
