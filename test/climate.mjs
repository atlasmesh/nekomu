// Runs inside the simulator bundle: cats and the weather outside (R20-R22).
// The outside is pinned to a fixed winter day so the result never depends
// on the date or time the tests run.
export function checkClimate() {
  seed = 11;
  climate.off = false;
  const check = (value, message) => {
    if (!value) throw Error(message + ' at ' + t.toFixed(2));
  };
  function advance(seconds) {
    for (let i = 0; i < seconds * 60; i++) {
      skyTick(1 / 60);
      update(1 / 60);
      for (const c of cats) pose(c, 1 / 60);
    }
  }
  function until(predicate, seconds, message) {
    for (let i = 0; i < seconds * 60 && !predicate(); i++) advance(1 / 60);
    check(predicate(), message);
  }
  function weather(hour, name) {
    Object.assign(outside, { clockMode: 'manual', fixedHour: hour, fixedDay: 350, weatherMode: name });
    setWeather(name, true);
    if (name === 'clear') outside.cloud = weathers.clear.cloud = 0.1;
    skyTick(0);
  }
  const loose = () => cats.find((c) => c.id > 0 && !c.place && !c.flight && !tucked(c) && !c.partner);

  // A winter morning: a cat walks into the sun and lies down there.
  weather(11, 'clear');
  check(sunAppeal() > 0.5 && findSunSpot(cats[0]), 'no patch of winter sun');
  latest = -1e9;
  const basker = loose();
  disconnect(basker);
  // Another cat already occupies the tower at startup. Keep its invitation
  // from replacing the walk to the sunny spot under test.
  basker.contagionUntil = t + 30;
  act(basker, 'wait', 0.1);
  check(seekSun(basker, 10), 'did not head for the sun');
  until(() => basker.basking, 30, 'never basked');
  check(sunny(basker.p), 'basking in the shade');

  // A close clap of thunder sends a timid cat running for cover.
  weather(14, 'storm');
  const timid = loose();
  timid.boldness = 0.1;
  timid.thunderSense = 1.4;
  disconnect(timid);
  act(timid, 'wait', 5);
  hearThunder(1);
  check(timid.mode === 'startle' && timid.fear === 1, 'no startle');
  until(() => timid.mode === 'hide' || tucked(timid), 20, 'did not take cover');
  check(range(timid.p, windowPoint) > 2 || tucked(timid), 'hid by the window');

  // On a cold rainy night, nobody settles down right by the glass.
  weather(22, 'rain');
  const chilly = loose();
  disconnect(chilly);
  chilly.p.set(-1, 0, -2.05);
  act(chilly, 'wait', 0.1);
  check(windowChill(chilly.p) > 0.3, 'the glass is not cold');
  settleDown(chilly);
  check(!['napCircle', 'nap', 'roll', 'loaf'].includes(chilly.mode), 'lay down by the cold glass');
}
