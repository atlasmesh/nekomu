// One prank belongs to the pair, including the time between the two
// landings. The first cat down must not pick a new partner on its own.
function prankResponse(a, b, draw) {
  const fond = catAffinity(a, b), nerve = gestureEnergy(b);
  if (fond > 0 && draw() < 0.38 + 0.56 * fond) return 'play';
  if (draw() < 0.19 + 0.15 * gestureEnergy(a)) return 'bolt';
  if (draw() < 0.48 - 0.4 * nerve) return 'crouch';
  if (draw() < 0.36 - 0.25 * fond) return 'flee';
  return draw() < 0.47 - 0.5 * fond ? 'fight' : 'chase';
}

function prankSpace(point, a, b) {
  return valid(point) && clear(point, 0.42, a, b);
}

function readyForPrank(c, user) {
  return isResident(c) && !c.partner && !c.flight && !c.reserved && !c.exit && !c.den && !c.thunder &&
    !c.flock && !c.litter && !c.rim && !c.queue && c !== curious &&
    (user || (autonomousAllowed(c) && !isAloof(c) && t >= c.quietUntil && t >= c.socialCooldown));
}

function prankPerch(c) {
  return restingOnFurniture(c) && (spots.includes(c.place) || c.place.route === platforms);
}

function tryPrank(a, user = false) {
  if (!readyForPrank(a, user) || a.plush) return false;
  const above = prankPerch(a);
  if (a.place && !above) return false;
  if (!user && (above ? a.mode !== 'perch' : !free(a) || !FLOCK_IDLE_MODES.has(a.mode))) return false;
  const near = cats.filter(b => b !== a && readyForPrank(b, user) && (above
    ? free(b) && (b.mode === 'walk' || user && FLOCK_IDLE_MODES.has(b.mode))
    : prankPerch(b) || canSnatch(b))).sort((b, c) => range(a.p, b.p) - range(a.p, c.p));
  for (const b of near) {
    const base = (above ? a : b).place?.base;
    const distance = above ? range(base, b.p) : range(a.p, base ?? b.p);
    if (distance > (user ? 2.25 : 1.15)) continue;
    const draw = motionRandom(a);
    if (!user && draw() > (roomActivity === 'low' ? 0.012 : 0.04) + 0.05 * gestureEnergy(a)) return false;
    if (base ? beginAmbush(a, b, above, draw) : snatchPlush(a, b)) return true;
  }
  return false;
}

function beginAmbush(a, b, above, draw, demo) {
  const spot = (above ? a : b).place;
  const { base, top, route } = spot;
  const dir = yaw(top, base);
  const plan = { a, b, spot, start: t, phase: above ? 'swoop' : 'approach',
    response: demo?.response ?? prankResponse(a, b, draw) };
  if (above) {
    // Aim just ahead of the passer, on the open side of the furniture.
    const end = ahead(b.p, b.dir, b.mode === 'walk' ? 0.29 : 0);
    if (!prankSpace(end, a, b) || !straightWalk(b.p, end)) return false;
    const target = [0, 0.78, -0.78, 1.5, -1.5].map(offset =>
      ahead(end, yaw(end, top) + offset, 0.255 * (a.size + b.size))).find(q =>
        range(q, top) < 1.87 && abs(ang(yaw(top, q) - dir)) < 0.83 &&
        prankSpace(q, a, b) && straightWalk(q, end) && straightWalk(base, q));
    if (!target) return false;
    disconnect(b);
    if (b.mode === 'walk') go(b, end);
    else act(b, 'wait', 3);
    launch(a, target, 'down');
  } else {
    // The sofa has a second seat. At the lookout the penultimate pad
    // gives the visitor a foothold. Lower pads get a single airborne tap.
    const neighbor = route ? (spot === lookout ? route.at(-2) : null) : spots.find(s => s !== spot);
    if (route && route.some(s => s !== spot && !available(s))) return false;
    if (neighbor && !available(neighbor)) return false;
    const first = neighbor && (route ? route[0] : neighbor);
    if (!prankSpace(first?.base ?? base, a, b)) return false;
    const slip = draw();
    plan.fall = demo?.fall ?? (slip < 0.12 ? 'both' : slip < (b.mode === 'highNap' ? 0.43 : 0.28) ? 'host' : null);
    plan.neighbor = neighbor;
    plan.persistent = draw() < 0.2 + 0.38 * gestureEnergy(a);
    plan.lag = draw(0.061, 0.136);
    if (first) jumpUp(a, first);
    else go(a, base, 'meet');
    if (b.sleepPlan) b.sleepPlan.slipAt = Infinity;
  }
  a.partner = b;
  b.partner = a;
  a.prank = b.prank = plan;
  a.social = b.social = 'prank';
  a.sparPaw = choosePaw(a, 0);
  a.lead = true;
  b.lead = false;
  return true;
}

function prankLandings({ a, b, spot, neighbor }) {
  const dir = yaw(spot.top, spot.base);
  const start = neighbor?.base ?? spot.base;
  const sign = sin(yaw(spot.base, start) - dir) < 0 ? -1 : 1;
  for (const side of [sign, -sign]) {
    for (const d of [0.32, 0.46, 0.62]) {
      const p = ahead(start, dir + side * PI / 2, d);
      const q = ahead(spot.base, dir - side * PI / 2, d);
      if (range(p, q) > 0.61 && prankSpace(p, a, b) && prankSpace(q, a, b) &&
          straightWalk(start, p) && straightWalk(spot.base, q)) return [p, q];
    }
  }
}

function settlePrank(c) {
  if (c.flight) {
    // Finish a committed leap but don't resume climbing towards the host.
    if (c.reserved?.route) c.stepGoal = c.reserved;
    return;
  }
  if (c.mode === 'highNap') return;
  c.reserved = null;
  if (c.place) restAtGoal(c);
  else act(c, 'wait', 1.2);
}

function finishPrank({ a, b, response }) {
  a.prank = b.prank = null;
  if (!a.place && !b.place) {
    if (response === 'fight') {
      const points = meetingSpots(b, a, 'spar');
      if (points) {
        for (const [i, c] of [b, a].entries()) {
          c.lead = c === b;
          c.social = 'spar';
          c.sparPaw = choosePaw(c, 0);
          c.retaliating = true;
          go(c, points[i], 'meet');
        }
        return;
      }
    }
    if (response === 'play' || response === 'chase') {
      a.social = b.social = 'pursue';
      b.lead = true;
      a.lead = false;
      startPursuit(b, a);
      return;
    }
  }
  cancelPair(b);
  settlePrank(b);
  if (response === 'crouch') act(b, 'loaf', 3.4);
  if (response === 'flee' && !b.place) go(b, choose(b, 2, yaw(a.p, b.p)), 'flee');
  if (!a.place && (response === 'bolt' || response === 'play')) go(a, choose(a, 1.86, yaw(b.p, a.p)), 'flee');
}

function surpriseHost(plan) {
  const { a, b } = plan;
  plan.hit = t;
  b.flinchAt = t;
  hear(b, a.p, 1.1);
  if (b.mode !== 'highNap' || !plan.neighbor) act(b, b.place ? 'perch' : 'wait', 1.6);
}

function stepPrank(plan) {
  const { a, b, spot, phase, response, neighbor } = plan;
  if (t - plan.start > 14 || a.queue || b.queue || a.exit || b.exit) {
    cancelPair(a);
    settlePrank(a);
    return;
  }
  if (phase === 'swoop') {
    if (!plan.hit && (a.mode === 'land' || a.mode === 'air' && a.flight.progress > 0.81)) surpriseHost(plan);
    if (!a.flight) finishPrank(plan);
    return;
  }
  if (phase === 'approach') {
    if (a.flight || a.mode === 'climb') return;
    if (!neighbor) {
      if (range(a.p, spot.base) > 0.038 || a.speed > 0.08) return;
      const tip = ahead(spot.top, yaw(spot.top, spot.base), 0.465);
      tip.y -= 0.135;
      launch(a, tip, 'up');
      a.flight.into = -0.12;
      // The front paw brushes the rim at the apex. Even if the pair is
      // interrupted mid-jump the return flight still belongs to this rig.
      plan.land = prankLandings(plan);
      a.flight.rebound = plan.land?.[0] ?? a.p.clone();
      a.flight.time = a.flight.vy / 9.81;
      a.flight.brake = 0;
      plan.phase = 'spring';
    } else if (a.place !== neighbor) {
      const next = a.place && spot.route?.[a.place.level + 1];
      if (!next || !available(next)) {
        cancelPair(a);
        return settlePrank(a);
      }
      a.reserved = next;
      launch(a, next.top, 'up');
    } else {
      a.heading = yaw(a.p, b.p);
      if (abs(ang(a.heading - a.dir)) > 0.16) return;
      a.persistent = plan.persistent;
      act(a, 'reachBed', a.persistent ? 2.28 : 1.18);
      plan.phase = 'tap';
    }
    return;
  }
  if (phase === 'tap' || phase === 'spring') {
    if (!plan.hit) {
      if (neighbor ? t - a.since < 0.43 : a.flight?.up && (a.mode !== 'air' || a.flight.progress < 0.89)) return;
      surpriseHost(plan);
    }
    if (neighbor && t - a.since < (plan.fall ? 0.78 : a.timer)) return;
    const land = neighbor ? prankLandings(plan) : plan.land;
    if (neighbor && !land) {
      cancelPair(a);
      settlePrank(a);
      return;
    }
    const follow = ['chase', 'fight', 'flee'].includes(response);
    // The host goes over first. The visitor tries to brace on the pad
    // for a fraction of a second before losing its own footing.
    if (neighbor && plan.fall === 'both') {
      plan.tumble = land[0];
      act(a, 'offBalance', plan.lag);
    } else if (neighbor) launch(a, land[0], 'down');
    if (land && prankSpace(land[1], a, b) && (plan.fall || follow)) {
      act(b, 'offBalance');
      launch(b, land[1], plan.fall ? 'slip' : 'down');
    }
    plan.phase = 'return';
  }
  if (plan.tumble) {
    if (t - a.since < plan.lag) return;
    if (!prankSpace(plan.tumble, a, b)) {
      cancelPair(a);
      return settlePrank(a);
    }
    launch(a, plan.tumble, 'slip');
    plan.tumble = null;
  }
  if (!a.flight && !b.flight) finishPrank(plan);
}

// Keep one foreleg available for landing. The other bats at the near
// shoulder, or bats back across the seat a short time after the first tap.
function prankSwipe(c, s, root, mid, ankle, toe, pawQ) {
  const { a, b, phase, hit } = c.prank;
  const visitor = c === a;
  if (s !== (visitor ? a.sparPaw : -a.sparPaw)) return;
  let reach;
  if (visitor && phase === 'swoop') {
    reach = c.mode === 'air' ? sm(0.51, 0.91, c.flight.progress) : c.mode === 'land' ? sm(0.13, 0, t - c.since) : 0;
  } else if (visitor && c.flight?.rebound && c.mode === 'air') {
    reach = sm(0.48, 0.93, c.flight.progress);
  } else if (visitor && c.flight?.slip && !c.prank.neighbor && hit) {
    reach = sm(0.115, 0.042, t - hit);
  } else if (!visitor && phase === 'tap' && c.mode === 'perch' && hit) {
    reach = restPulse(t - hit, 0.09, 0.255, 0.29, 0.52);
  }
  if (!reach) return;
  const o = visitor ? b : a;
  const point = localFoot(c, o.p);
  point.z = cl(point.z - 0.183 * o.size / c.size, 0.15, 0.347);
  point.x = cl(point.x, -0.091, 0.091) + s * 0.032;
  point.y = (o.p.y - c.p.y + 0.175 * o.size) / c.size;
  point.sub(root).clampLength(0.09, 0.24).add(root);
  toe.lerp(point, reach);
  strikeArm(root, mid, ankle, toe, pawQ, s, { kind: 'bat', lift: reach, reach, curl: 1 - reach }, reach);
}
