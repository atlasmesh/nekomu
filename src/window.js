// One clear spot between the houseplant and the carton. The bird, the
// drop on the glass and the cat's gaze all use room coordinates.
function makeSparrow(parent = room) {
  // A narrow outer lip on the crossbar keeps the feet and folded wings
  // on the garden side of the glass.
  box(parent, trim, paneX, 1.175, pane.z - 0.10, paneW, 0.03, 0.16, 0.004);
  const bird = group(group(parent)), body = group(bird), skull = group(body, 0.04, 0.033, 0);
  const wing = [], feet = group(bird);
  const chestnut = mat(0x9d5934), sable = mat(0x49352d), buff = mat(0xffe4b6), black = mat(0x211b19);
  oval(body, chestnut, 0, 0, 0, 0.074, 0.044, 0.042, false).rotation.z = 0.28;
  oval(body, buff, 0.012, -0.013, 0, 0.06, 0.037, 0.04, false);
  oval(body, sable, -0.084, -0.008, 0, 0.066, 0.008, 0.022, false).rotation.z = -0.08;
  oval(skull, chestnut, 0, 0, 0, 0.04, 0.039, 0.038, false);
  oval(skull, black, 0.024, -0.025, 0, 0.017, 0.02, 0.019, false);
  mesh(skull, new T.ConeGeometry(0.011, 0.032, 7), black, 0.048, -0.003, 0, false).rotation.z = -PI / 2;
  for (const s of [-1, 1]) {
    oval(skull, buff, 0, -0.01, 0.022 * s, 0.03, 0.023, 0.017, false);
    oval(skull, sable, -0.008, -0.01, 0.038 * s, 0.009, 0.009, 0.002, false);
    oval(skull, black, 0.017, 0.004, 0.033 * s, 0.006, 0.006, 0.004, false);
    oval(skull, shine, 0.019, 0.006, 0.036 * s, 0.0014, 0.0014, 0.0014, false);
    line(feet, sable, [V(-0.009, -0.027, s * 0.015), V(0, -0.063, s * 0.015), V(0.017, -0.063, s * 0.015)], 0.002);
    const w = group(body, 0.009, 0.012, 0.03 * s);
    wing.push(w);
    oval(w, sable, -0.003, 0, 0.048 * s, 0.038, 0.014, 0.063, false);
    for (let i = 0; i < 5; i++) {
      const feather = oval(w, i % 2 ? chestnut : sable, 0.005 - i * 0.012, 0, (0.098 - i * 0.01) * s, 0.01, 0.005, 0.067, false);
      feather.rotation.y = -s * (0.18 + 0.12 * i);
    }
    oval(w, buff, 0, 0.012, 0.042 * s, 0.031, 0.003, 0.005, false);
  }
  bird.visible = false;
  return { bird, body, skull, wing, feet };
}
const sparrow = makeSparrow();
let windowNext = 12;
function windowSubject() {
  if (outside.weather === 'rain' || outside.weather === 'storm') return 'rain';
  return outside.daylight > 0.45 ? 'bird' : 'sky';
}
function considerWindow(c) {
  if (!canChoose(c) || t < windowNext || c.exit || c.reserved || c.creep || c.thunder || c.fear > 0.1 ||
      c.needs.sleep > 0.7 || c.needs.hunger > 0.8 || outside.storm > 0.2 || windowSubject() === 'sky') return false;
  if (rand() > 0.12 + 0.32 * c.needs.curiosity) return false;
  return visitWindow(c);
}
function visitWindow(c) {
  if (cats.some((o) => o !== c && (o.mode === 'windowWalk' || o.mode === 'windowWatch'))) return false;
  const close = windowSubject() === 'rain';
  const dest = windowStand.clone();
  if (close) dest.z = pane.z + 0.354 * c.size;
  if (!clear(dest, 0.4, c)) return false;
  windowNext = t + rn(36, 65);
  go(c, dest, 'windowWalk');
  return true;
}
function arriveWindow(c) {
  const kind = windowSubject();
  if ((kind === 'rain') !== (c.p.z < -2.075)) {
    if (!visitWindow(c)) act(c, 'wait', 0.7);
    return;
  }
  c.windowKind = kind;
  c.windowPaw = choosePaw(c, 0);
  c.chatterAt = 2.15;
  c.speed = 0;
  gazeState(c).starePoint = windowPoint.clone();
  act(c, 'windowWatch', kind === 'sky' ? 5 : 7);
}
function windowLabel(c) {
  if (c.windowKind === 'rain') return dropReach(c) > 0.5 ? '雨粒にちょん' : '雨粒を目で追っています';
  if (c.windowKind === 'sky') return '夜空を眺めています';
  return c.voiceKind === 'chirp' && c.voiceUntil > t ? 'カカカッ' : '小鳥にくぎづけ';
}

// Glide onto the outside of the crossbar, hop sideways, then take off.
function birdFrame(age, dir, model = sparrow) {
  const { bird, body, skull, wing, feet } = model;
  const incoming = 1 - sm(0, 1.7, age), outgoing = sm(5.15, 6.9, age),
    hop = sm(3.1, 3.4, age), jump = sin(PI * hop),
    flying = 1 - sm(1.28, 1.75, age) + sm(4.94, 5.31, age),
    beat = sin(52 * age);
  bird.visible = true;
  bird.position.set(
    paneX + dir * (-2.24 * incoming + 2.24 * outgoing + 0.31 * (hop - 0.5)),
    1.253 + 0.51 * incoming + 0.9 * outgoing + 0.086 * jump + 0.018 * flying * (1 - beat),
    pane.z - 0.11 - 0.13 * flying - 0.09 * (incoming + outgoing),
  );
  bird.rotation.y = dir === 1 ? 0 : PI;
  body.rotation.z = 0.22 * outgoing - 0.16 * incoming + 0.1 * jump + 0.03 * sin(age * 6);
  skull.rotation.y = -(0.7 + 0.52 * Math.tanh(6 * sin(age * 4))) * dir * (1 - flying);
  skull.rotation.z = -0.4 * sm(2.5, 2.7, age) * sm(3, 2.8, age);
  feet.rotation.z = -0.98 * flying;
  for (const [i, w] of wing.entries()) {
    const s = i ? 1 : -1;
    w.rotation.set(-s * beat * 1.07 * flying, -s * 1.27 * (1 - flying), 0.19 * (1 - flying), 'ZYX');
    w.scale.x = mix(0.56, 1, flying);
    w.scale.z = mix(0.67, 1, flying);
  }
}
function dropReach(c) {
  const age = t - c.since;
  return sm(3.15, 3.68, age) * sm(4.65, 4.15, age);
}
function dropFrame(c, target, age) {
  const fall = sm(0.45, 3.82, age), slip = sm(4.06, 4.82, age);
  target.set(
    c.p.x - c.windowPaw * 0.06 * c.size + 0.004 * sin(19 * fall),
    mix(0.81, max(0.23, 0.245 * c.size), fall) - 0.12 * slip,
    pane.z,
  );
  if (!inReplay(c) && target.y > pane.bottom)
    glassUniforms.watchedDrop.value.set(target.x - pane.left, target.y - pane.bottom);
  target.y = max(target.y, pane.bottom);
}
// The pad turns toward the pane. Solve the elbow from a bent wrist and
// withdraw before following the last part of the drip below the sill.
function windowPaw(c, root, mid, ankle, toe, pawQ) {
  const reach = dropReach(c);
  if (!reach) return;
  const target = gazeState(c).starePoint, pad = localFoot(c, target);
  pad.y = max(0.206, target.y / c.size);
  pad.z -= 0.019;
  const wrist = pad.clone().add(V(0, -0.012, -0.037));
  const elbow = joint(root, wrist, 0.102, 0.091, -1, c.windowPaw);
  toe.lerp(pad, reach);
  ankle.lerp(wrist, reach);
  mid.lerp(elbow, reach);
  pawQ.slerp(rot(-PI / 2), reach);
}
function windowStep() {
  sparrow.bird.visible = false;
  glassUniforms.watchedDrop.value.set(-1, -1);
  const c = cats.find((cat) => cat.mode === 'windowWatch');
  if (!c || climate.off || review) return;
  if (c.windowKind !== windowSubject()) {
    go(c, V(-0.95, 0, -1.48));
    return;
  }
  const age = t - c.since, target = gazeState(c).starePoint;
  if (c.windowKind === 'bird') {
    birdFrame(age, c.windowPaw);
    target.copy(sparrow.bird.position);
    if (age >= c.chatterAt) {
      speak(c, 'chirp', false, 3);
      c.chatterAt = age < 3 && rand() < 0.5 ? 3.85 : Infinity;
    }
  } else if (c.windowKind === 'rain') dropFrame(c, target, age);
  else target.set(-1 + 0.4 * sin(age * 0.65), 2.02, pane.z);
}
