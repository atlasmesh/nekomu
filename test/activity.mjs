// Run with the room paused and weather disabled by the rig.
export function checkActivity() {
  const check = (ok, message) => {
    if (!ok) throw Error(message);
  };
  const buttons = [...$('activity').querySelectorAll('button')];
  const pressed = () => buttons.filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.dataset.activity);
  const chooseActivity = (value) => {
    buttons.find((b) => b.dataset.activity === value).click();
    check(pressed().join() === value, 'incorrect activity selection');
  };
  check(pressed().join() === 'normal', 'room should start at normal activity');
  cats.length = 2;
  count(2);
  const [c, friend] = cats;
  c.p.set(0, 0, 0);
  friend.p.set(1, 0, 0);
  latest = -10;
  const pausedAt = t;

  // Compare identical opportunities, independent of food, weather or a
  // particular cat's current needs. Normal consumes no extra random draws.
  const sample = () => {
    seed = 42;
    let naps = 0, seconds = 0;
    for (let i = 0; i < 100; i++) {
      // A seated cat goes straight to sleep, so the timer is the nap itself.
      act(c, 'sit', 1);
      if (!tryQuietNap(c)) continue;
      check(c.mode === 'nap' && guardsRest(c), 'expected uninterrupted floor nap');
      naps++;
      seconds += c.timer;
    }
    return { naps, mean: seconds / max(1, naps) };
  };
  check(sample().naps === 0 && seed === 42, 'normal activity changed random sequence');
  chooseActivity('low');
  const low = sample();
  chooseActivity('quiet');
  const quiet = sample();
  check(low.naps > 0 && quiet.naps > low.naps && quiet.mean > low.mean, 'quieter settings need more and longer naps');
  check(paused && t === pausedAt && latest === -10, 'activity must not issue a command or advance the clock');

  // Both the selected cat and another resident can sleep at a natural break.
  act(friend, 'walk');
  seed = 2000;
  relax(friend);
  check(friend.mode === 'nap', 'activity did not apply after walking');
  act(friend, 'wait', 3);
  act(c, 'sit', 1);
  seed = 2000;
  next(c);
  check(c.mode === 'nap', 'activity did not apply after sitting');
  const until = c.since + c.timer;
  check(visitRestingCat(friend, c), 'friend could not approach sleeper');
  chooseActivity('normal');
  cancelPair(friend);
  act(friend, 'wait', 15);
  check(c.mode === 'nap' && c.since + c.timer === until && !c.partner, 'switching settings interrupted sleep');
  doAction('sleep');
  check(c.mode === 'nap' && guardsRest(c), 'repeat sleep lost the existing quiet nap');
  chooseActivity('quiet');
  doAction('walk', V(-1, 0, 0));
  check(c.mode === 'walk' && !guardsRest(c) && !tryQuietNap(c), 'manual movement should override sleep');

  // The extra sleep starts after circling, even if the room setting changes.
  latest = -10;
  seed = 2;
  relax(c);
  check(c.mode === 'napCircle' && !guardsRest(c), 'expected a turn before the long nap');
  chooseActivity('normal');
  for (let i = 0; i < 360 && c.mode === 'napCircle'; i++) {
    update(1 / 60);
    for (const cat of cats) pose(cat, 1 / 60);
  }
  check(c.mode === 'nap' && guardsRest(c) && c.timer >= 60 && c.timer <= 105, 'lost the planned long nap');
}
