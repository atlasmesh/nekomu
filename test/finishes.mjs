// Run against the live room, rig, weather clock and route planner.
export function checkFinishes() {
  const check = (value, message) => { if (!value) throw Error(message); };
  const c = selected;
  cats = [c];
  requested = 1;
  function advance(done, label) {
    for (let frame = 0; frame < 1800 && !done(); frame++) {
      update(1 / 60);
      pose(c, 1 / 60);
      check(c.m.every(bone => bone.elements.every(Number.isFinite)), 'invalid rig in ' + label);
    }
    check(done(), label + ' in ' + c.mode);
  }
  outside.fixedDay = 80;
  outside.fixedHour = 12;
  outside.clockMode = 'fixed';
  outside.weatherMode = 'manual';
  const site = clawSites.find(s => s.kind === 'floor');
  const invalidLook = readLook({ sofa: 'red', wood: 'unknown', gardenShelf: null });
  check(JSON.stringify(invalidLook) === JSON.stringify(defaultLook), 'invalid finish settings');
  scoreSurface(site, 1, false);
  const track = site.tracks.get(1);
  for (const size of Object.values(roomSizes)) {
    const data = defaultLayouts[size.id];
    const plan = inspectLayout(data, size);
    installLayout(data, plan, 'wood');
    const marks = new Set(), maps = new Set();
    const points = [c.p, ...roomPieces.map(p => p.group.position)];
    const positions = points.map(p => p.clone());
    const random = seed;
    for (const finish of ['carpet', 'garden', 'wood', 'tatami']) {
      applyFinish(finish);
      refreshShade();
      focusMode(false);
      wideAngle = 0;
      resetView = true;
      view(0);
      check(points.every((p, i) => p.equals(positions[i])), 'moved an occupant in ' + finish);
      check(floor.position.y === 0 && floor.material.map === floor.material.bumpMap, 'changed floor plane');
      const japanese = finish === 'tatami';
      check(roundBed.visible !== zabuton.visible && zabuton.visible === japanese, 'wrong bedding');
      check(hingedDoor.visible !== japanese && glassRail.visible &&
        !!roomTrim.get(size)?.sliding.visible === japanese, 'wrong hall door in ' + finish);
      check(catFlap.visible !== japanese && flapPaw.visible !== japanese && noren.visible === japanese,
        'wrong cat door in ' + finish);
      check(sidePanel.visible === (finish !== 'garden'), 'wrong wall in ' + finish);
      check(bookcaseGroup.getObjectByName('herbs').visible === (finish === 'garden') &&
        workArea.g.getObjectByName('picnic').visible === (finish === 'garden') &&
        workArea.g.getObjectByName('laptop').visible === (finish !== 'garden'), 'wrong furniture');
      check(hallEnd.every(o => o.visible !== japanese), 'hall wall behind the sliding doors in ' + finish);
      check(seed === random, 'decor consumed simulation randomness');
      marks.add(track.material.color.getHex());
      maps.add(floor.material.map);
    }
    check(marks.size === 4 && maps.size === 4, 'finishes or scratch colours collapsed');
    const sampleGarden = garden => {
      fitFloor(planFloor, size, 'garden', { ...defaultLook, garden });
      const { map, color } = planFloor.material;
      const ctx = map.image.getContext('2d');
      const sample = v => [...ctx.getImageData(map.image.width / 2, map.image.height * v, 1, 1).data];
      return [color.getHex(), sample(0.08).join(), sample(0.7).join()];
    };
    const spring = sampleGarden('spring'), summer = sampleGarden('summer');
    check(spring[0] === summer[0] && spring[1] === summer[1] && spring[2] !== summer[2], 'grass tinted deck');
    climate.off = true;
    disconnect(c);
    c.p.copy(landing);
    act(c, 'wait', 1);
    doAction('bed');
    advance(() => c.mode === 'bedrest', 'approach the zabuton');
    check(c.place === bedSpot && range(c.p, bedSpot.top) < 0.01, 'missed the cushion');
    doAction('walk', landing.clone());
    advance(() => !c.place && !c.flight && range(c.p, landing) < 0.08, 'leave the zabuton');
    climate.off = false;
    latest = -1e9;
    disconnect(c);
    c.p.copy(landing);
    c.dir = c.heading = 0;
    c.speed = c.actual = 0;
    act(c, 'wait', 1);
    applyFinish('garden');
    refreshShade();
    setWeather('clear', true);
    outside.cloud = 0.1;
    skyTick(0);
    seed = 24;
    check(!sunny(landing) && sunny(V(0, 0, 0.85)), 'sun and shelter not separated');
    check(seekSun(c, 10) && onLawn(c.goal), 'no sun on lawn');
    advance(() => c.basking && onLawn(c.p) && c.mode !== 'napCircle', 'bask in garden');
    setWeather('rain', true);
    skyTick(0);
    check(gardenRain.visible && !sunny(c.p), 'rain did not cover the lawn');
    const drops = rainGeometry.drawRange.count;
    check(drops > 0 && drops <= rainLines.count, 'invalid rain count');
    for (let i = 0; i < drops; i++) check(rainLines.getZ(i) >= deckEdge - 1e-5, 'rain on veranda');
    advance(() => c.toCover, 'leave rain');
    check(c.goal.z < deckEdge && valid(c.goal), 'no walkable shelter');
    advance(() => !onLawn(c.p) && c.mode === 'loaf', 'shelter on veranda');
    doAction('walk', V(0, 0, 0.8));
    advance(() => range(c.p, V(0, 0, 0.8)) < 0.08, 'player command during rain');
    applyFinish('wood');
    refreshShade();
    skyTick(0);
    check(!gardenRain.visible && !seekCover(c), 'rain indoors');
  }
  // Follow an actual arrival and departure. Switching finishes partway
  // through must leave the passenger in place and the cloth clear of it.
  climate.off = true;
  setWeather('clear', true);
  applyFinish('tatami');
  const rest = curtainLeaves.map(({ geo }) => geo.attributes.position.array.slice());
  function checkCurtain(direction) {
    for (const [index, leaf] of curtainLeaves.entries()) {
      const pos = leaf.geo.attributes.position;
      const seam = curtainRows * (curtainCols + 1) + (leaf.side < 0 ? curtainCols : 0);
      check(pos.getZ(seam) * direction > 0.06 && pos.getX(seam) * leaf.side > 0.055,
        'curtain did not part around passenger');
      check(pos.array.every(Number.isFinite) && pos.array.slice(0, 3 * (curtainCols + 1))
        .every((v, i) => v === rest[index][i]), 'curtain came off its pole');
    }
  }
  count(2, false);
  advance(() => passenger?.mode === 'enter' && passenger.p.x >= hallX + 0.08, 'enter through noren');
  checkCurtain(1);
  const visitor = passenger, point = visitor.p.clone();
  applyFinish('wood');
  check(catFlap.visible && !noren.visible, 'flap did not return');
  applyFinish('tatami');
  check(passenger === visitor && passenger.p.equals(point), 'changed passenger during crossing');
  checkCurtain(1);
  advance(() => !passenger, 'finish entering');
  count(1, false);
  advance(() => passenger?.mode === 'leave' && passenger.p.x <= hallX + 0.08, 'leave through noren');
  checkCurtain(-1);
  advance(() => cats.length === 1 && curtainLeaves.every((leaf, index) =>
    leaf.geo.attributes.position.array.every((v, i) => v === rest[index][i])), 'noren did not settle');
}
