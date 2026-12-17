// The motion viewer uses the same seven attempts on every replay.
const sparDuration = 2.65;
const foldedGuard = { reach: 0, curl: 1, lift: 1, sweep: 0.16 };
const sparBeats = [
  { at: 1.20, lead: true,  hand: 1, kind: 'bat' },
  { at: 1.35, lead: false, hand: 1, kind: 'bat', dodge: 'duck' },
  { at: 1.50, lead: true,  hand: 1, kind: 'poke' },
  { at: 1.95, lead: false, hand: -1, kind: 'poke' },
  { at: 2.08, lead: true,  hand: -1, kind: 'bat', late: true },
  { at: 2.20, lead: false, hand: -1, kind: 'bat', dodge: 'lean' },
  { at: 2.35, lead: true,  hand: -1, kind: 'bat' },
];

// The first warning needn't come from the cat that throws the first punch.
// In the viewer, keep the same high arch and delayed, lower reply on replay.
const reviewWarnings = [
  { start: 0.02, rise: 0.31, release: 0.75, flank: 1, low: 0 },
  { start: 0.34, rise: 0.25, release: 0.9, flank: -0.31, low: 0.92 },
];
function sparWarning(c) {
  return (c.sparPlan?.warnings ?? reviewWarnings)[c.lead ? 0 : 1];
}

function planWarnings(pair, energy, edge, firstHit, draw) {
  const first = draw() < 0.71 + 0.3 * edge ? 0 : 1;
  const high = draw() < 0.5 + 0.31 * edge + (first ? -0.2 : 0.2) ? 0 : 1;
  const onset = draw(0.01, 0.07);
  return pair.map((c, i) => {
    const reply = i !== first;
    const start = onset + (reply ? draw(0.24, 0.35) + 0.06 * (1 - energy[i]) : 0);
    const side = draw() < 0.68 ? c.sparPaw : -c.sparPaw;
    return {
      start,
      rise: draw(0.25, 0.32) - 0.045 * energy[i],
      release: firstHit - (reply ? draw(0.29, 0.34) : draw(0.45, 0.54)),
      flank: side * (i === high ? draw(0.81, 1.04) : draw(0.11, 0.43)),
      low: i === high ? 0 : draw(0.75, 1),
    };
  });
}

function swatPreference(c, energy) {
  return cl(0.46 + 0.32 * energy + 0.19 * sin((c.id + 1) * 3.71), 0.22, 0.86);
}

function planSpar(lead, other) {
  const draw = motionRandom(lead);
  const pair = [lead, other], energy = pair.map(gestureEnergy);
  const edge = energy[0] - energy[1] + 0.55 * (lead.size - other.size);
  const affinity = catAffinity(lead, other);
  const intensity = lead.retaliating ? 1 : cl((energy[0] + energy[1]) / 2 - 0.16 * affinity);
  // Keep each cat's preferred stroke and paw recognizable across encounters.
  const style = pair.map((c, i) => ({
    swat: swatPreference(c, energy[i]),
    secondHand: draw() < 0.24 + 0.38 * max(0, -c.sparPaw * c.pawBias) ? 1 : -1,
  }));
  const beats = [];
  let at = 1.2 + (1 - intensity) * draw(0, 0.17);
  let actor = 0, restart;
  for (let round = 0; round < 2; round++) {
    const count = 2 + Math.round(cl(intensity + draw(-0.4, 0.4)) * (2 + round));
    if (round) {
      at += draw(0.39, 0.55) + 0.14 * (1 - intensity);
      // A keen cat may take the initiative again after the pause.
      actor = draw() < 0.5 + 0.4 * (energy[0] - energy[1]) ? 0 : 1;
      restart = { at, lead: !actor };
    }
    for (let i = 0; i < count; i++) {
      const { swat, secondHand } = style[actor];
      if (i) at += cl(0.177 - 0.048 * energy[actor] + draw(-0.013, 0.013), 0.13, 0.18);
      beats.push({ at, lead: !actor, hand: round ? secondHand : 1, kind: draw() < swat ? 'bat' : 'poke' });
      actor = 1 - actor;
    }
  }
  const warnings = planWarnings(pair, energy, edge, beats[0].at, draw);
  const bout = planWrestle(lead.retaliating ? [1, 1] : energy, edge, intensity, draw);
  const rise = draw() < 0.14 + 0.5 * intensity ? restart : null;
  // Commit the response at planning time. Rapid replies leave less time to
  // get clear. A clean hit remains the most common result, even for agile cats.
  let contacts = 0;
  for (const [i, beat] of beats.entries()) {
    const defender = beat.lead ? 1 : 0;
    const rushed = i && beat.at - beats[i - 1].at < 0.15;
    const chance = 0.19 + 0.19 * energy[defender] - (rushed ? 0.09 : 0);
    const roll = draw(), last = i === beats.length - 1;
    if (roll < chance && (!last || contacts)) {
      beat.dodge = draw() < (beat.kind === 'bat' ? 0.55 : 0.24) ? 'duck' : 'lean';
      if (last && draw() < 0.32 + 0.36 * intensity) {
        beat.stumble = true;
        bout.counter = !beat.lead;
        bout.pounce = true;
      }
    } else {
      beat.late = roll < chance + 0.15;
      contacts++;
    }
  }
  return { beats, duration: at + 0.3, intensity, warnings, bout, rise };
}

// Step under the hips during the pause. The answering cat follows a
// fraction later. Both are back on all fours before a possible grapple.
function sparStance(c, age, duration) {
  const first = c.sparPlan ? c.sparPlan.rise : review?.kind === 'spar' && sparBeats[3];
  if (!first) return null;
  const lead = first.lead === !!c.lead;
  const u = age - first.at + (lead ? 0.37 : 0.282);
  const left = duration - age;
  if (u <= 0) return null;
  const lift = sm(0.079, 0.295, u) * sm(0.072, 0.25, left);
  const height = cl((lead ? 1 : 0.74) + 0.86 * (c.partner.size / c.size - 1), 0.68, 1.09);
  const brace = restPulse(u, 0, 0.09, 0.108, 0.22);
  return { lift, rise: lift * height, brace, u, left };
}

function startSpar(a, b) {
  const plan = a.lead ? planSpar(a, b) : planSpar(b, a);
  for (const c of [a, b]) {
    act(c, 'spar', plan.duration);
    c.sparPlan = plan;
  }
}

function sparAction(c, age, dt) {
  // Even on a slow render frame, show the instant of contact for both
  // cats once before the head recoils. Never stretch the simulation clock.
  const { beats = sparBeats, duration = sparDuration } = c.sparPlan ?? {};
  const crossed = beats.find(({ at }) => age >= at && age - min(dt, 0.091) < at);
  if (crossed) age = crossed.at;
  const warning = sparWarning(c);
  const warn = restPulse(age, warning.start, warning.start + warning.rise, duration - 0.25, duration);
  const action = { warning, warn, stance: sparStance(c, age, duration), lift: 0, reach: 0, flinch: 0 };
  for (const [i, beat] of beats.entries()) {
    const a = age - beat.at;
    if (a < -0.20 || a > 0.39) continue;
    if (beat.lead !== !!c.lead) {
      if (beat.dodge) {
        const side = c.partner.sparPaw * beat.hand;
        const evade = restPulse(a, -0.094, -0.008, 0.025, 0.127);
        const stumble = beat.stumble ? restPulse(a, 0.014, 0.133, 0.264, 0.39) : 0;
        if (evade || stumble) {
          action.evade = evade;
          action.dip = beat.dodge === 'duck' ? evade : 0;
          action.sway = side * ((beat.dodge === 'lean' ? evade : 0.36 * evade) + stumble);
          action.stumble = stumble;
        }
        continue;
      }
      if (beat.late) action.late = max(action.late || 0, restPulse(a, -0.045, 0.042, 0.064, 0.13));
      if (a <= 0 || a >= 0.136) continue;
      action.flinch = restPulse(a, beat.late ? 0.028 : 0.012, 0.055, 0.064, 0.13);
      action.deflect = beat.kind === 'bat' && c.partner ? c.partner.sparPaw * beat.hand * action.flinch : 0;
      continue;
    }
    let lift = restPulse(a, -0.20, -0.066, 0.068, 0.18);
    // Keep the paw up between quick strokes, but lower it in the pause
    // even if this cat will use the same paw again.
    const adjacent = beats[i + (a < 0 ? -2 : 2)];
    if (adjacent?.lead === beat.lead && adjacent.hand === beat.hand && abs(adjacent.at - beat.at) < 0.38)
      lift = max(lift, 0.84 * sm(0.20, 0.15, abs(a)));
    if (lift <= action.lift) continue;
    const swing = sm(beat.kind === 'bat' ? -0.035 : -0.041, 0, a);
    const follow = sm(0.013, 0.044, a);
    Object.assign(action, {
      paw: c.sparPaw * beat.hand, kind: beat.kind, lift, follow,
      wind: restPulse(a, -0.117, -0.045, 0, 0.061),
      reach: swing * sm(0.108, 0.013, a),
      drive: restPulse(a, -0.092, 0, 0.021, 0.115),
      curl: lift * (1 - swing) + 0.6 * lift * follow,
    });
  }
  return action;
}

// A short continuation of a completed exchange. Both cats use the same
// clock and centre line, even when the second cat is ticked first.
const wrestleDuration = 2.34;
const reviewBout = {
  counter: false, pounce: true, lastKick: 1.19, duration: wrestleDuration,
  kicks: [
    [0.695, 0.76, 0.779, 0.89], [0.82, 0.89, 0.907, 1.01],
    [0.964, 1.035, 1.06, 1.15], [1.105, 1.18, 1.215, 1.34],
  ],
};

function planWrestle(energies, edge, intensity, draw) {
  const counter = draw() < cl(0.31 - 0.45 * edge, 0.09, 0.72);
  const energy = energies[counter ? 0 : 1];
  const count = 2 + Math.round(3 * cl(energy + draw(-0.35, 0.35)));
  const kicks = [];
  let lastKick = 0.77;
  for (let i = 0; i < count; i++) {
    if (i) lastKick += draw(0.158, 0.193) - 0.038 * energy;
    kicks.push([lastKick - 0.075, lastKick - 0.01, lastKick + 0.01, lastKick + 0.115]);
  }
  const pause = draw(-0.14, 0.23) + 0.16 * (0.5 - intensity);
  return { counter, kicks, lastKick, duration: wrestleDuration + lastKick - reviewBout.lastKick + pause };
}

function tryWrestle(a, b) {
  const pounce = a.sparPlan?.bout.pounce;
  if (b.mode !== 'spar' || b.partner !== a || (!pounce && !a.retaliating && !isRival(a, b)) ||
      [a, b].some((c) => c.foodFight || c.place || c.exit || c.flight || c.den || c.thunder)) return;
  if (!pounce && !a.retaliating && !a.manualSpar && rand() >= 0.12 + 0.2 * (a.sparPlan?.intensity ?? 0.5)) return;
  const bout = a.sparPlan?.bout ?? reviewBout;
  const lead = a.lead !== bout.counter ? a : b;
  const other = lead.partner;
  const center = lead.p.clone().lerp(other.p, lead.size / (lead.size + other.size));
  const axis = yaw(lead.p, other.p);
  const path = (c, side) => {
    const dir = c === lead ? axis : axis + PI;
    const at = (x, z) => ahead(ahead(center, dir, -z * c.size), dir - side * PI / 2, x * c.size);
    const points = [c.p.clone(), c === lead ? at(0.046, 0.15) : at(0.062, 0.174),
      c === lead ? at(0.078, 0.143) : at(0.076, 0.048), at(0, 0.37)];
    const [start, lock, down, away] = points;
    if (!points.every((p) => valid(p) && clear(p, 0.39, a, b)) ||
        !straightWalk(start, lock) || !straightWalk(lock, down) || !straightWalk(down, away)) return null;
    return { start, lock, down, away, dir };
  };
  for (const side of [lead.sparPaw, -lead.sparPaw]) {
    const first = path(lead, side), second = path(other, side);
    if (!first || !second) continue;
    a.wrestle = b.wrestle = { start: t, first, second, side, ...bout };
    for (const c of [a, b]) {
      c.lead = c === lead;
      c.timer = t - c.since + bout.duration;
      c.heading = c.dir;
      c.speed = 0;
    }
    return;
  }
}

function moveWrestlers(lead, other) {
  const { first, second, side, start, kicks, lastKick } = lead.wrestle;
  const age = t - start;
  // Only stretch the hold. The pounce and the escape keep their original
  // speeds, with the first hop just after the last hind paw makes contact.
  const u = age + (reviewBout.lastKick - lastKick) * cl((age - 0.77) / (lastKick - 0.77));
  // The front quarters go over first. The last kick launches the top cat
  // backwards while the lower cat is still getting its feet underneath.
  const close = sm(0.065, 0.255, u), fall = sm(0.32, 0.63, u);
  const roll = restPulse(u, 0.405, 0.705, 1.21, 1.57);
  const kick = (s, lag = 0) => {
    let amount = 0;
    for (let i = s === side ? 0 : 1; i < kicks.length; i += 2)
      amount = max(amount, restPulse(age - lag, ...kicks[i]));
    return amount;
  };
  const impact = max(kick(side, 0.033), kick(-side, 0.033));
  const heave = restPulse(u, 0.43, 0.63, 0.69, 0.84) + restPulse(u, 0.89, 0.98, 1, 1.18);
  const p = first.start.clone().lerp(first.lock, close).lerp(first.down, fall);
  const q = second.start.clone().lerp(second.lock, sm(0.125, 0.285, u)).lerp(second.down, fall);
  p.lerp(first.away, 0.072 * impact).lerp(first.away, sm(1.218, 1.51, u));
  q.lerp(second.away, sm(1.35, 1.705, u));
  // A third cat may have walked into the landing area during the hold.
  if (!clear(p, 0.29, lead, other) || !clear(q, 0.29, lead, other) ||
      !clear(first.away, 0.29, lead, other) || !clear(second.away, 0.29, lead, other)) {
    cancelPair(lead);
    act(lead, 'wait', 0.64);
    return;
  }
  lead.p.copy(p);
  other.p.copy(q);
  for (const c of [lead, other]) {
    const top = c === lead, path = top ? first : second;
    const down = top ? restPulse(u, 0.34, 0.63, 1.18, 1.415) : restPulse(u, 0.32, 0.61, 1.275, 1.58);
    const fold = top ? restPulse(u, 0.045, 0.215, 1.21, 1.49) : restPulse(u, 0.11, 0.27, 1.25, 1.61);
    const vault = top && lead.wrestle.pounce ? restPulse(u, 0.065, 0.15, 0.16, 0.26) : 0;
    const hop = top ? restPulse(u, 1.22, 1.34, 1.365, 1.50) + vault : restPulse(u, 1.37, 1.565, 1.58, 1.7);
    const land = top ? restPulse(u, 1.43, 1.535, 1.56, 1.735) : restPulse(u, 1.61, 1.72, 1.75, 1.92);
    const brace = restPulse(u, 0, 0.068, 0.082, 0.19);
    const weight = restPulse(u, 0, 0.105, 1.74, 1.99);
    // Swing the haunches around the hold. Each cat turns through a different
    // angle, and the heavy push comes back out of the planted hind feet.
    const yawOffset = top ? down * (0.31 + 0.18 * heave - 0.16 * impact) : -roll * (0.43 - 0.15 * impact);
    c.root.rotation.y = c.heading = c.dir = path.dir + side * yawOffset;
    const recoil = top ? impact : 0;
    const jump = 0.039 * hop + 0.029 * vault - 0.032 * brace - 0.04 * land;
    const hip = V(side * (top ? 0.003 * down : 0.021 * roll),
      mix(0.196 - 0.018 * fold, top ? 0.182 : 0.092 + 0.017 * c.plump, top ? down : roll) + jump,
      -0.126 + (top ? -0.015 * fold : 0.04 * roll));
    const chest = V(side * (top ? 0.009 : 0.021) * down,
      mix(0.215 + (top ? 0.091 : 0.064) * fold,
        top ? 0.163 - 0.024 * heave + 0.033 * recoil : 0.084 + 0.015 * c.plump, down) + jump,
      0.102 - 0.019 * recoil - 0.025 * hop);
    const waist = hip.clone().lerp(chest, 0.5);
    waist.x -= side * (top ? 0.019 : 0.037) * down;
    // The broadest part of the flank settles between kicks. Allow for the
    // extra girth there, easing the correction as the chest rolls back.
    waist.y += 0.021 - (0.051 - (0.005 + 0.0085 * (1 - impact) ** 2) * c.plump) * (top ? 0 : roll);
    c.grip = { u, top, path, side, weight, fold, down, roll: top ? 0 : roll, hop, impact, kick, heave,
      hip, chest, spine: [hip, waist, chest], plump: c.plump };
  }
  // Resolve both shoulders in the same tick before either skeleton is posed.
  for (const c of [lead, other]) {
    const o = c.partner;
    const local = (p) => p.sub(c.p).applyQuaternion(c.root.quaternion.clone().invert()).divideScalar(c.size);
    c.grip.target = local(o.grip.chest.clone().multiplyScalar(o.size).applyQuaternion(o.root.quaternion).add(o.p));
    c.grip.ratio = o.size / c.size;
    c.grip.coat = o.plump;
    const dir = c.grip.path.dir;
    c.grip.anchor = (point, x, z) => local(V(x, 0, z).multiplyScalar(c.size)
      .applyAxisAngle(V(0, 1, 0), dir).add(point));
  }
}

function wrestlingPose(c, dt) {
  const g = c.grip;
  if (!g) return null;
  // On recall, let go at once and unfold from the last supported pose.
  if (!c.wrestle) {
    g.weight = max(0, g.weight - 4.6 * dt);
    if (!g.weight) return (c.grip = null);
  }
  return g;
}

function wrestlingSpine(g, i, p, pitch, yaw, roll) {
  const { weight, side, down, u, top, hip, chest } = g;
  p.lerp(g.spine[i], weight);
  const angle = atan2(hip.y - chest.y, chest.z - hip.z);
  const turn = top ? (0.13 + 0.20 * g.heave - 0.11 * g.impact) * down :
    restPulse(u, 0.415 - 0.05 * i, 0.705 - 0.049 * i, 1.21 + 0.027 * i, 1.58 - i * 0.038) *
    (1.48 + 0.43 * g.impact + 0.15 * sin(21 * u - i));
  return {
    pitch: mix(pitch, angle + 0.13 * (i - 1) * (1 - down), weight),
    yaw: mix(yaw, side * (i - 1) * (top ? 0.21 : 0.4) * down, weight),
    roll: mix(roll, side * turn, weight),
  };
}

function wrestlingHead(g, hp, q) {
  const { weight, chest, top, side, roll, down, impact, fold, heave } = g;
  const tuck = top ? 0.014 + 0.009 * heave - 0.009 * impact : 0.026;
  const part = restPulse(g.u, 0.04, 0.145, 0.165, 0.27);
  hp.lerp(chest.clone().add(V(side * (tuck * down - 0.029 * fold - 0.019 * part),
    0.052 + (top ? 0.012 - 0.009 * heave + 0.013 * impact : -0.045) * down,
    0.099 - 0.019 * fold - 0.011 * part - 0.019 * g.hop + (top ? -0.008 : 0.021) * down)), weight);
  q.slerp(rot(0.18 + (top ? 0.54 + 0.21 * heave - 0.28 * impact : -0.51) * down,
    side * (0.84 * fold + (top ? 0.56 : 0.69) * down),
    side * (roll * 1.01 - 0.19 * impact)), weight);
}

function wrestlingLeg(g, front, s, root, mid, ankle, toe, pawQ) {
  const { weight, u, top, side, roll, down, target, ratio, hop, path, anchor } = g;
  const inside = s === side;
  const lift = hop * (front ? 0.048 : 0.036);
  if (front) {
    // The inside wrist hooks first. The standing cat then plants the
    // outside paw as a brace when the weight comes down.
    const hold = inside ? restPulse(u, 0.04, 0.24, 1.17, 1.387)
      : restPulse(u, 0.13, 0.31, top ? 0.375 : 1.12, top ? 0.64 : 1.37);
    const hook = V(-side * (0.058 + 0.009 * g.coat), inside ? 0.068 : -0.044, 0.022);
    if (inside) hook.lerp(top ? V(side * 0.018, 0.048, 0.014) : V(-side * 0.032, 0.054, 0.051), down);
    hook.multiplyScalar(ratio).add(target);
    const pad = anchor(path.start, s * 0.061, 0.133)
      .lerp(anchor(path.down, s * 0.038, 0.142), sm(0.17, 0.52, u))
      .lerp(V(s * 0.069, 0, 0.136), top ? sm(1.2, 1.42, u) : sm(1.401, 1.55, u));
    pad.y = 0.019 + lift;
    pad.lerp(hook, hold);
    pad.y += 0.056 * sin(PI * hold);
    const wrist = pad.clone().add(V(-side * 0.023 * hold, 0.035 - 0.028 * hold, -0.018));
    const reach = wrist.clone().sub(root);
    if (reach.length() > 0.198) {
      const shift = reach.clone().setLength(0.198).sub(reach);
      wrist.add(shift);
      pad.add(shift);
    }
    // Route the elbows outside the space between the two faces, including
    // during the turn when one shoulder is above the other.
    const bend = V(s * 0.54, -0.48, -1);
    if (inside && top) bend.set(-s * 0.12, -1, -0.54 + 0.72 * down);
    if (inside && !top) {
      bend.set(s * (0.36 - 1.2 * down), -0.96 + 1.3 * down * down, -0.47 + 0.53 * down);
      bend.z -= restPulse(u, 0.33, 0.425, 0.50, 0.64) + restPulse(u, 1.21, 1.30, 1.42, 1.60);
    }
    const elbow = limbPoint(root, wrist, 0.1, 0.099, bend);
    elbow.y = max(0.029, elbow.y);
    mid.lerp(elbow, weight);
    ankle.lerp(wrist, weight);
    toe.lerp(pad, weight);
    pawQ.slerp(rot(0.5 * hold, side * 0.88 * hold, side * 0.48 * roll), weight);
  } else {
    const kick = g.kick(s);
    // Push off the floor one foot at a time. Preserve the world-space
    // foothold as the upper cat pivots and takes the impacts.
    const step = inside ? sm(0.215, 0.41, u) : sm(0.103, 0.245, u);
    const plant = top ? anchor(path.down, s * 0.071 - side * 0.033, -0.126)
      : anchor(path.lock, s * 0.071, -0.081);
    const pad = anchor(path.start, s * 0.065, -0.118)
      .lerp(plant, step)
      .lerp(V(s * 0.065, 0, -0.118), top ? sm(1.216, 1.37, u) : sm(1.28, 1.4, u));
    pad.y = 0.019 + lift + 0.029 * sin(PI * step);
    const heel = pad.clone().add(V(0, 0.059, -0.046));
    if (!top) {
      const tucked = g.hip.clone().add(V(side * 0.073, inside ? 0.047 : -0.028, 0.021));
      const hit = target.clone().add(V(-side * ((inside ? 0.056 : 0.064) + 0.01 * g.coat),
        inside ? -0.011 : -0.037, inside ? -0.004 : -0.021).multiplyScalar(ratio));
      tucked.lerp(hit, kick);
      const leg = tucked.sub(root);
      leg.clampLength(0.086, 0.244);
      tucked.add(root);
      // Keep the lower foot loaded until the cat rolls onto its flank.
      const free = sm(inside ? 0.04 : 0.42, 1, roll);
      pad.lerp(tucked, free);
      const axis = V(0, -0.79, 0.61).lerp(V(side * 0.73, 0.18, 0.69), free);
      heel.copy(pad).sub(axis.setLength(hindLengths.metatarsus));
    }
    // Fold the raised knee across a wider belly, clear of the other face.
    const bend = 0.25 - (inside ? 0.6 * roll * g.plump : 0);
    const knee = limbPoint(root, heel, hindLengths.femur, hindLengths.shank, V(s * bend, 0.24 - 0.85 * roll, 1));
    knee.y = max(0.036, knee.y);
    mid.lerp(knee, weight);
    ankle.lerp(heel, weight);
    toe.lerp(pad, weight);
    pawQ.slerp(rot(-0.2 * roll, side * 0.86 * roll, side * 1.3 * roll), weight);
  }
}
