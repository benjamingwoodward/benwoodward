// npm run build && npm run test:return. The keyboard drives stage only the start.
// The real drive, reader, map and renderer run at the island test clock.
import assert from 'node:assert/strict';
import test from 'node:test';
import { chapters } from '../src/data/chapters.ts';
import { openSite } from './island.mjs';

function check(title, options, run) {
  test(title, async () => {
    const site = await openSite();
    try {
      const session = await site.open({ deviceScaleFactor: .3, ...options });
      await run(session);
      assert.deepEqual(session.problems, []);
    } finally {
      await site.close();
    }
  });
}

async function drive({ page, ask, pass }, bend) {
  // The verge at 896 opens onto a meadow. At 2603 the car can cross
  // over to 2667, a tempting shortcut for the chapter tracker.
  const s = bend ? 2603 : 896, side = bend ? -1 : 1;
  const { keyboard } = page;
  const run = seconds => pass(seconds, { blind: true });
  const state = () => ask(({ island: { at, car, returnGuide, road }, visit: { movie } }) => {
    const { target, visible, opacity, path } = returnGuide;
    return {
      target, visible, opacity, path, goal: target == null ? null : road.at(target),
      time: movie.time, reading: movie.guided, paused: movie.paused,
      on: at.on, heard: at.s, actual: car.s, steer: car.steer, cuts: car.cuts,
      x: car.x, z: car.z, yaw: car.yaw,
    };
  });
  await ask(({ visit, island }, [s, side]) => {
    visit.movie.leave();
    island.drive.place(s, 0, island.road.at(s).yaw - side * Math.PI / 2);
    island.cut();
  }, [s, side]);
  await run(.2);
  await ask(({ visit }) => visit.movie.takeWheel());
  const start = await state();
  assert.ok(start.reading && start.on && !start.visible && start.target === null);

  await keyboard.down('ArrowUp');
  await run(1.4);
  const early = await state();
  assert.ok(!early.on && Math.abs(early.target - s) < 1);
  assert.equal(early.visible, false, 'A brief swerve should not bring up the line');
  await run(bend ? 1.6 : .6);
  await keyboard.up('ArrowUp');
  await keyboard.down('ArrowDown');
  await run(1.15);
  await pass(.05); // Draw with the real shaders once the car has slowed down.

  const away = await state();
  assert.ok(away.visible && away.opacity > .9);
  assert.equal(away.target, early.target);
  assert.equal(away.heard, early.target);
  assert.equal(away.steer, 0, 'The guide must not take the wheel');
  const { path, goal } = away;
  assert.ok(path.length > 2 && path.every(p => [p.x, p.y, p.z].every(Number.isFinite)));
  const first = path[0], next = path[1], last = path.at(-1);
  assert.ok(Math.hypot(first.x - away.x, first.z - away.z) < .3);
  assert.ok((first.x - next.x) * Math.sin(away.yaw) + (first.z - next.z) * Math.cos(away.yaw) > 0,
    'Even with the road behind the car the first turn starts in front');
  assert.ok(Math.hypot(last.x - goal.x, last.z - goal.z, last.y - goal.y) < .6,
    'The return route should still target the original stretch of road');

  if (bend) {
    assert.ok(away.actual > s + 50 && !away.on, 'This crossing must put the wheels on a later bend');
    await run(1);
    const wrong = await state();
    assert.equal(wrong.target, early.target);
    assert.equal(wrong.time, away.time, 'Crossing the bend must not restart the narration');
    await keyboard.up('ArrowDown');
    await keyboard.press('m');
    await run(.3);
    const map = await state();
    assert.ok(map.paused && !map.visible);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('island-biography-v1')).metre), early.target);
    await keyboard.press('m');
    await keyboard.down('ArrowDown');
    await run(.5);
    const back = await state();
    assert.ok(back.visible && back.target === early.target);
  }
  await run(bend ? 3.7 : 3.2);
  await keyboard.up('ArrowDown');
  await run(.9);
  const home = await state();
  assert.ok(home.reading && home.on && Math.abs(home.actual - s) < 1);
  assert.equal(home.cuts, start.cuts, 'The car should drive there and back without being moved');
  assert.equal(home.target, null, 'The story should resume as soon as the car rejoins the road');
  if (bend) assert.ok(!home.visible, 'Reduced motion should clear the guide immediately');
  else {
    assert.ok(home.visible && home.opacity < 1, 'The last stroke should continue ahead after the merge');
    await run(.45);
    assert.ok(!(await state()).visible, 'The stroke should fade without waiting for the car to stop');
  }

  // Free exploration remains free, even in precisely the same spot.
  await ask(({ visit }) => visit.movie.leave());
  await keyboard.down('ArrowUp');
  await run(3);
  await keyboard.up('ArrowUp');
  const free = await state();
  assert.ok(!free.reading && !free.on && !free.visible && free.target === null);
}

check('Driving off the verge and reversing back', {}, session => drive(session, false));
check('Crossing the wrong bend and opening the map', { kind: 'phone', calm: true }, session => drive(session, true));

check('Drive for me shares the lane until a sustained turn or a pedal press', {}, async ({ page, ask, pass }) => {
  const run = seconds => pass(seconds, { dt: 1 / 60, blind: true });
  const active = () => ask(({ island }) => island.auto.active);
  const steer = async seconds => {
    await page.keyboard.down('ArrowLeft');
    await run(seconds);
    await page.keyboard.up('ArrowLeft');
  };
  await ask(({ visit, island }) => {
    visit.movie.takeWheel();
    island.auto.start();
  });
  await run(4);
  assert.ok(await active());
  const side = () => ask(({ island }) => island.car.side);
  const lane = await side();
  await steer(.15);
  await run(.65);
  assert.ok(await active(), 'A tap should leave Drive for me on');
  assert.ok(await side() < lane - .1, 'The tap should actually steer the car');
  await run(2);
  assert.ok(Math.abs(await side() - lane) < .25, 'The car should settle back into its lane');
  await steer(.3);
  assert.ok(!(await active()), 'Holding a turn should hand over the wheel');
  for (const pedal of ['ArrowDown', 'ArrowUp']) {
    await ask(({ island }) => island.auto.start());
    assert.ok(await active());
    await page.keyboard.down(pedal);
    await run(1 / 60);
    await page.keyboard.up(pedal);
    assert.ok(!(await active()), 'Either pedal should take over on the first frame');
  }
});

check('A short sideways swipe can steer without cancelling Drive for me', { kind: 'phone' }, async ({ page, ask, pass }) => {
  await ask(({ visit }) => visit.movie.takeWheel());
  await page.locator('[data-tell=wheel]').evaluate(el => el.click());
  const run = seconds => pass(seconds, { dt: 1 / 60, blind: true });
  await run(4);
  const active = () => ask(({ island }) => island.auto.active);
  const touch = await page.context().newCDPSession(page);
  const slide = async (dx, dy, duration) => {
    const send = (type, ...touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints });
    await send('touchStart', { x: 190, y: 400 });
    await send('touchMove', { x: 190 + dx, y: 400 + dy });
    await run(duration);
    await send('touchEnd');
    await run(.05);
  };
  assert.ok(await active());
  const lane = await ask(({ island }) => island.car.side);
  await slide(-30, -4, .15);
  await run(.6);
  assert.ok(await active());
  assert.ok(await ask(({ island }) => island.car.side) < lane - .1);
  await slide(0, -30, .05);
  assert.ok(!(await active()), 'A forward pull should take over immediately');
});

check('Bumping a tree outside the named places leaves a route back', { calm: true }, async ({ page, ask, pass }) => {
  await ask(({ island, visit }) => {
    visit.movie.leave();
    island.drive.place(350, 0, island.road.at(350).yaw + Math.PI / 2);
    island.cut();
  });
  await pass(.2, { blind: true });
  await ask(({ visit }) => visit.movie.takeWheel());
  await page.keyboard.down('ArrowUp');
  const hit = await ask(async hand => {
    let tree = false;
    hand.island.drive.on('hit', (speed, solid) => {
      if (speed > 1.2 && solid.crown && !solid.place) tree = true;
    });
    await hand.pass(2.35, { blind: true });
    return tree;
  });
  await page.keyboard.up('ArrowUp');
  await pass(.55, { blind: true });
  assert.ok(hit, 'This exit should hit a generated tree');
  assert.ok(await ask(({ island: { returnGuide: g } }) => g.visible && Math.abs(g.target - 350) < 1));
});

check('Drive for me, film playback and reaching the summit end the guide', {}, async ({ ask, pass }) => {
  const run = seconds => pass(seconds, { blind: true });
  const put = async (s, side = 0) => {
    await ask(({ island }, [s, side]) => {
      const p = island.road.at(s, side);
      island.drive.put(p.x, p.z, p.yaw, p.y);
      island.cut();
    }, [s, side]);
    await run(.2);
  };
  const reading = async s => {
    await ask(({ visit }) => visit.movie.leave());
    await put(s);
    await ask(({ visit }) => visit.movie.takeWheel());
    await run(.2);
  };
  const hidden = () => ask(({ island: { returnGuide: g } }) => !g.visible && g.target === null);

  await reading(2603);
  await put(2603, -13);
  await put(2666);
  await run(.8);
  assert.ok(await ask(({ island }) => island.returnGuide.visible));
  await ask(({ island }) => island.auto.start());
  await run(.3);
  assert.ok(await ask(({ island }) => !island.returnGuide.visible && Math.abs(island.at.s - 2603) < 2),
    'The story must stay at the departure while the car is being lifted');
  await run(1.4);
  assert.ok(await hidden());
  assert.ok(await ask(({ island }) => island.auto.active && Math.abs(island.car.s - 2603) < 2),
    'Drive for me should pick up at the departure, even if another road is closer');
  await ask(({ island }) => island.auto.stop());

  await put(2603, -13);
  await run(.9);
  assert.ok(await ask(({ island }) => island.returnGuide.visible));
  await ask(({ visit }) => visit.movie.start('full'));
  await run(.4);
  assert.ok(await hidden() && await ask(({ visit }) => visit.movie.playing));

  // Returning right at the summit must finish any fade in progress.
  const finish = chapters.at(-1).s;
  await reading(finish - 7);
  await put(finish - 7, -8);
  await run(.9);
  assert.ok(await ask(({ island }) => island.returnGuide.visible));
  await put(finish);
  await run(.6);
  assert.ok(await hidden(), 'Reaching the end must clear the visible line');
  await put(finish - 7, -8);
  await run(1);
  assert.ok(await hidden(), 'The line must stay gone while exploring after arrival');
});
