// Deterministic playback of the very same stepGroup() used in the room.
// The temporary pair has its own rig and state. The room clock and seed
// are restored immediately after recording, including when changing clips.
let review = null,
  actors = null;
const jumpNames = { up: '飛び乗り', down: '飛び降り', hop: '幅跳び' };
const soloNames = {
  turn: '振り向く',
  corner: '角を曲がる',
  gait: '歩く・走る',
  wash: '前足をなめる',
  scratch: '背中をかく',
};
const isCare = (kind) => kind === 'wash' || kind === 'scratch';
const isTurn = (kind) => kind === 'turn' || kind === 'corner';
function soloPhase(c, kind, frame) {
  if (kind === 'gait') return frame < 136 ? '歩く' : c.actual < 1.55 ? '加速する' : '走る';
  if (isCare(kind)) {
    if (t < 0.36) return '腰を下ろす';
    if (t < 0.67) return kind === 'wash' ? '前足を上げる' : '後ろ足を上げる';
    if (t > c.timer - 0.37) return '足を下ろす';
    if (kind === 'wash') return t < 2.13 ? '手首をなめる' : '足先をなめる';
    return t > 1.68 && t < 1.86 ? 'ひと休み' : '肩の後ろをかく';
  }
  return frame < 93
    ? '歩く'
    : frame < 104
      ? '顔を向ける'
      : abs(c.turnError) > 0.47
        ? '前足を運ぶ'
        : abs(c.bendYaw) > 0.05
          ? '腰が追いつく'
          : '歩く';
}
const jumpFloor = floor.clone();
jumpFloor.material = floor.material.clone();
jumpFloor.material.map = planks.clone();
jumpFloor.material.map.repeat.multiplyScalar(4);
jumpFloor.scale.set(4, 4, 1);
jumpFloor.visible = false;
scene.add(jumpFloor);
const jumpBench = group();
jumpBench.visible = false;
box(jumpBench, jade, 0, 0.438, 0, 0.96, 0.094, 0.55, 0.026);
box(jumpBench, wood, 0, 0.367, 0, 0.943, 0.048, 0.54, 0.011);
for (let dx of [-0.411, 0.411])
  for (let dz of [-0.217, 0.217]) {
    box(jumpBench, wood, dx, 0.1725, dz, 0.056, 0.345, 0.052, 0.009);
    ao(jumpBench, dx, dz, 0.18, 0.15);
  }
ao(jumpBench, 0, 0, 1.35, 0.81, 0.38);
function jumpPhase(c) {
  let j = c.flight;
  if (!j?.ready) return j ? '着地点を見る' : '姿勢を戻す';
  let age = t - c.since;
  if (c.mode === 'coil') {
    if (j.down) return age < 0.24 ? '縁をのぞく' : '前足を下ろす';
    return age < j.crouch - j.lead ? '腰を落とす' : age < j.crouch ? '前足を浮かせる' : '後ろ足で蹴る';
  }
  if (c.mode === 'air') return j.progress < 0.59 ? '前足を伸ばす' : '着地に備える';
  return age < (j.down ? 0.119 : 0.103) ? '前足で着地' : age < 0.18 ? '後ろ足が着く' : '姿勢を戻す';
}
function recordPass(kind) {
  const live = cats,
    clock = t,
    random = seed;
  seed = 2739;
  t = 0;
  try {
    if (!actors) actors = [newCat(0, profiles[0]), newCat(1, profiles[1])];
    const jump = !!jumpNames[kind],
      solo = !!soloNames[kind],
      hz = jump ? 120 : 60;
    cats = jump || solo ? [actors[0]] : actors;
    actors[1].root.visible = cats.length === 2;
    function walker(c, x, z, dir, mode = 'walk') {
      resetSlip(c);
      c.flight = c.place = c.reserved = c.queue = null;
      c.root.visible = true;
      c.model.geometry = modelHigh;
      c.hair.visible = true;
      c.p.set(0.64 + x, 0, 0.45 + z);
      c.dir = c.heading = c.lastDir = c.root.rotation.y = dir;
      c.ground = null;
      c.goal.copy(ahead(c.p, dir, 2.68));
      c.size = c.id ? 0.96 : 1;
      c.root.scale.setScalar(c.size);
      c.nature = 0.46 / 0.466;
      c.blink = 2.25 + c.id * 1.6;
      c.offset = c.id * 1.3;
      c.phase = 0;
      c.careSide = null;
      c.wash = c.scratch = c.careTime = c.gait = c.initialStride = 0;
      for (let name of [
        'actual',
        'speed',
        'angular',
        'curl',
        'sit',
        'tor',
        'turn',
        'motion',
        'look',
        'pitch',
        'trail',
        'avoidTail',
        'tailLift',
        'stretch',
        'bend',
      ])
        c[name] = 0;
      act(c, mode, 12);
      pose(c, 1);
    }
    if (solo) {
      const c = cats[0];
      if (isCare(kind)) {
        walker(c, -0.64, -0.45, 0, 'wait');
        act(c, kind, kind === 'wash' ? 4.7 : 3.65);
        // Keep the demonstration on the side facing the camera and its wrist trace.
        c.careSide = 1;
      } else if (kind === 'gait') {
        walker(c, -2.36, -0.45, PI / 2);
        c.nature = 0.54 / 0.466;
        go(c, V(2.1, 0, 0));
      } else {
        walker(c, -1.27, -0.45, PI / 2);
      }
    } else if (jump) {
      let c = cats[0];
      walker(c, -0.64, -0.45, PI / 2, 'wait');
      if (kind === 'down') {
        c.p.y = 0.485;
        c.place = { top: c.p.clone(), base: V(0.941, 0, 0) };
      }
      if (kind === 'up') c.reserved = { base: c.p.clone(), top: V(0.941, 0.485, 0) };
      launch(c, V(0.941, kind === 'up' ? 0.485 : 0, 0), kind);
    } else {
      walker(cats[0], -1.105, 0, PI / 2);
      if (kind === 'cross') walker(cats[1], 0, -1.105, 0);
      else if (kind === 'slant') walker(cats[1], 0.704, -0.852, -0.691);
      else if (kind === 'park') walker(cats[1], 0, 0.06, 1.49, 'wait');
      else walker(cats[1], 1.105, kind === 'offset' ? 0.081 : 0, -PI / 2);
    }
    const frames = [];
    const end = jump
      ? 160
      : isCare(kind)
        ? Math.floor(cats[0].timer * hz) - 1
        : solo
          ? kind === 'corner'
            ? 178
            : 216
          : 259;
    for (let i = 0; i <= end; i++) {
      if (i === 136 && kind === 'gait') act(cats[0], 'sprint');
      if (i === 93 && kind === 'turn') go(cats[0], V(-1.85, 0, 0.048));
      if (i === 93 && kind === 'corner') go(cats[0], V(cats[0].p.x, 0, -1.65));
      t += 1 / hz;
      stepGroup(1 / hz);
      for (let c of cats) pose(c, 1 / hz);
      if (!jump && !isCare(kind) && i < 48) continue;
      frames.push(
        cats.map((c) => {
          let bones = new Float32Array(16 * c.m.length);
          c.m.forEach((m, j) => m.toArray(bones, 16 * j));
          let j = c.flight;
          let shadowY = j?.ready ? ((c.mode === 'land' ? j.to.y : j.from.y) - c.p.y) / c.size : 0;
          return {
            p: c.p.clone(),
            yaw: c.dir,
            bones,
            phase: jump ? jumpPhase(c) : solo ? soloPhase(c, kind, i) : 'すれ違い',
            shadowY,
            air: c.mode === 'air',
            feet: isTurn(kind)
              ? c.ground.map((g) => {
                  const pos = worldFoot(c, g.p.x, g.p.z);
                  pos.y = g.p.y + 0.016;
                  return { pos, air: !!g.air };
                })
              : null,
            pads: c.paws.map((o) => [o.position.x, o.position.z, o.material.opacity]),
          };
        }),
      );
    }
    return frames;
  } finally {
    cats = live;
    t = clock;
    seed = random;
  }
}
function beginReview(kind) {
  if (!review) {
    let saved = [
      ...cats.map((c) => c.root),
      ...shelfProps.map((p) => p.world),
      plushRoom,
      wandRig,
      handRig,
      furMesh,
      ball,
      mouseToy,
      ballAO,
      visitor,
      mark,
      food,
      milk,
      waterPuddle.group,
      markers,
      workArea.g,
    ].map((o) => [o, o.visible]);
    for (let [o] of saved) o.visible = false;
    review = {
      saved,
      bg: scene.background,
      room: room.visible,
      floor: floor.visible,
      speed: 0.5,
      angle: 0,
      elevation: PI / 2,
      zoom: 1,
    };
    $('demoRate').textContent = '0.5×';
    keys.clear();
    touches.clear();
    drag = null;
    document.body.classList.add('review');
  }
  let r = review,
    jump = !!jumpNames[kind],
    solo = !!soloNames[kind],
    care = isCare(kind);
  if (jump !== r.jump || solo !== r.solo || (solo && kind !== r.kind)) {
    r.angle = kind === 'wash' ? -0.98 : care ? 1.86 : 0;
    r.elevation = jump || kind === 'gait' ? 0.079 : care ? 0.18 : PI / 2;
    r.zoom = 1;
    r.speed = jump ? 0.25 : 0.5;
    $('demoRate').textContent = r.speed + '×';
  }
  r.jump = jump;
  r.solo = solo;
  r.care = care;
  r.hz = jump ? 120 : 60;
  floor.visible = jump || solo ? false : r.floor;
  jumpFloor.visible = jump || solo;
  room.visible = jump || solo ? false : r.room;
  scene.background = jump || solo ? C(0xf7f1e6) : r.bg;
  jumpBench.visible = kind === 'up' || kind === 'down';
  jumpBench.position.x = kind === 'up' ? 1.125 : -0.226;
  $('passModes').hidden = jump || solo;
  $('soloModes').hidden = !solo;
  $('stepsOption').hidden = !isTurn(kind);
  $('soloTab').setAttribute('aria-pressed', solo);
  $('passTab').setAttribute('aria-pressed', !jump && !solo);
  $('overhead').textContent = jump || kind === 'gait' ? tr('真横に戻す') : care ? tr('斜めに戻す') : tr('真上に戻す');
  $('legend').innerHTML = jump
    ? tr('<i></i>前足　<i></i>後ろ足')
    : kind === 'wash'
      ? tr('<i></i>前足　<i></i>口元')
      : kind === 'scratch'
        ? tr('<i></i>肩　<i></i>後ろ足')
        : tr('<i></i>肩　<i></i>腰');
  r.kind = kind;
  r.frames = recordPass(kind);
  r.at = 0;
  r.running = true;
  for (let b of document.querySelectorAll('[data-pass]'))
    b.setAttribute('aria-pressed', b.dataset.pass === kind);
  $('scrub').max = r.frames.length - 1;
  reviewPlay(true);
  showReview(0);
}
function endReview() {
  if (!review) return;
  for (let c of actors) c.root.visible = false;
  for (let [o, v] of review.saved) o.visible = v;
  jumpFloor.visible = false;
  floor.visible = review.floor;
  jumpBench.visible = false;
  room.visible = review.room;
  scene.background = review.bg;
  review = null;
  document.body.classList.remove('review');
  resetView = true;
  still = 0;
  keys.clear();
  touches.clear();
  drag = null;
  view(1);
  status();
  $('demo').focus({ preventScroll: true });
}
function reviewPlay(running) {
  review.running = running;
  $('demoPlay').textContent = running ? tr('一時停止') : tr('再生');
}
function seekReview(frame) {
  reviewPlay(false);
  review.at = cl(frame, 0, review.frames.length - 1);
}
function showReview(dt) {
  let r = review,
    N = r.frames.length;
  if (r.running) {
    r.at += dt * r.hz * r.speed;
    if (r.at >= N + 7) r.at = 0;
  }
  let idx = min(N - 1, Math.floor(r.at)),
    pair = r.frames[idx];
  let a = r.angle,
    e = r.elevation,
    center,
    dist;
  if (r.kind === 'gait') {
    center = pair[0].p.clone();
    center.y = 0.205;
    dist = max(1.14, 1.55 / camera.aspect) * r.zoom;
  } else if (r.solo) {
    center = r.care
      ? V(0, 0.2, 0.01)
      : V().lerpVectors(V(-0.025, 0, -0.025), pair[0].p, r.kind === 'corner' ? 0.86 : 0.74);
    if (!r.care) center.y = 0.158;
    dist =
      (r.care ? max(1.05, 1.14 / camera.aspect) : max(1.91, 1.875 / camera.aspect)) *
      max(1, min(1.38, 578 / innerHeight)) *
      r.zoom;
  } else if (r.jump) {
    let horizontal = r.kind === 'hop';
    center = V(0.409, horizontal ? 0.295 : 0.416, 0);
    dist =
      max((horizontal ? 1.62 : 2.26) * max(1, min(1.43, 580 / innerHeight)), 3.12 / camera.aspect) * r.zoom;
  } else {
    center = V().lerpVectors(pair[0].p, pair[1].p, 0.5);
    center.y = 0.158;
    let x = pair[0].p.x - pair[1].p.x,
      z = pair[0].p.z - pair[1].p.z;
    let span = Math.abs(x * cos(a) - z * sin(a)),
      depth = Math.abs(x * sin(a) + z * cos(a));
    dist = max(1.38 + 0.34 * depth, ((span + 0.954) * 1.56) / camera.aspect, (depth + 0.58) * 2.16) * r.zoom;
  }
  camera.up.set(-sin(a) * sin(e), cos(e), -cos(a) * sin(e));
  camera.position
    .set(sin(a) * cos(e), sin(e), cos(a) * cos(e))
    .multiplyScalar(dist)
    .add(center);
  camera.lookAt(center);
  camera.updateMatrixWorld();
  camera.up.set(0, 1, 0);
  for (let k = 0; k < pair.length; k++) {
    let c = actors[k],
      p = pair[k];
    c.p.copy(p.p);
    c.root.rotation.y = p.yaw;
    c.shadow.visible = !p.air;
    c.shadow.position.y = 0.004 + p.shadowY;
    for (let pad of c.paws) {
      pad.visible = !p.air;
      pad.position.y = 0.004 + p.shadowY;
    }
    for (let j = 0; j < c.m.length; j++) c.m[j].fromArray(p.bones, j * 16);
    for (let j = 0; j < 4; j++) {
      let pad = c.paws[j],
        v = p.pads[j];
      pad.position.x = v[0];
      pad.position.z = v[1];
      pad.material.opacity = v[2];
    }
  }
  $('scrub').value = idx;
  $('demoTime').textContent = (idx / r.hz).toFixed(2) + tr(' 秒');
  $('demoPhase').textContent = tr(pair[0].phase);
  renderer.render(scene, camera);
  let overlay = $('track'),
    dots = $('dots').checked;
  const skeleton = $('hindBones').checked;
  $('hindReadout').hidden = !skeleton || pair.length !== 1;
  const steps = isTurn(r.kind) && $('showSteps').checked;
  $('contacts').hidden = !steps;
  overlay.hidden = !dots && !skeleton && !steps;
  if (overlay.hidden) return;
  if (overlay.width !== innerWidth * 2 || overlay.height !== innerHeight * 2) {
    overlay.width = innerWidth * 2;
    overlay.height = innerHeight * 2;
  }
  let ctx = overlay.getContext('2d');
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  if (steps) drawFootfalls(ctx, r.frames, idx);
  if (skeleton) {
    for (let k = 0; k < pair.length; k++) {
      const cat = actors[k];
      const side = r.kind === 'scratch' || (r.kind !== 'wash' && sin(a - pair[k].yaw) >= 0) ? 1 : -1;
      drawHind(ctx, cat, side, pair.length === 1, r.kind === 'gait');
    }
  }
  if (!dots) return;
  if (steps) ctx.globalAlpha = 0.56;
  const traces = r.jump ? [17, 9] : r.kind === 'wash' ? [39, 13] : r.kind === 'scratch' ? [21, 2] : [0, 2];
  for (let k = 0; k < pair.length; k++) {
    let c = actors[k];
    for (let bone of traces) {
      let col = bone === traces[1] ? '#177467' : '#b44323',
        u,
        v;
      let pos = V(),
        m = new T.Matrix4();
      ctx.beginPath();
      for (let j = max(0, idx - 26); j <= idx; j++) {
        let snap = r.frames[j][k];
        m.fromArray(snap.bones, 16 * bone);
        if (bone === 39) pos.set(0, -0.04, 0.072);
        else if (bone === 13 || bone === 21) pos.copy(joints[bone === 13 ? 0 : 1][3]);
        else if (r.jump) pos.set(bone === 9 ? -0.044 : -0.047, 0.019, bone === 9 ? 0.127 : -0.118);
        else pos.set(0, bone === 2 ? 0.214 : 0.221, bone === 2 ? 0.115 : -0.129);
        pos.applyMatrix4(m).multiplyScalar(c.size);
        let px = pos.x,
          pz = pos.z;
        pos.x = px * cos(snap.yaw) + pz * sin(snap.yaw);
        pos.z = pz * cos(snap.yaw) - px * sin(snap.yaw);
        pos.add(snap.p).project(camera);
        u = (pos.x + 1) * innerWidth * 0.5;
        v = (1 - pos.y) * innerHeight * 0.5;
        ctx.lineTo(u, v);
      }
      ctx.strokeStyle = '#fff8';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u, v, 5.4, 0, TAU);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
}
// Project recorded world positions again on every seek or camera move.
// A ring follows the swinging paw. A solid mark stays at the support.
function drawFootfalls(ctx, frames, idx) {
  const labels = $('contacts').children;
  const p = V();
  ctx.save();
  for (const [i, foot] of frames[idx][0].feet.entries()) {
    const color = i < 2 ? '#177467' : '#b44323';
    const label = labels[i ^ 1]; // rig order is right, left for each pair
    label.dataset.air = foot.air;
    label.setAttribute('aria-label', label.textContent + (foot.air ? tr(' 空中') : tr(' 接地')));
    let trail = false;
    for (let j = max(0, idx - 36); j <= idx; j++) {
      const step = frames[j][0].feet[i];
      const here = j === idx;
      const lifted = j < idx && !step.air && frames[j + 1][0].feet[i].air;
      if (!here && !lifted && !step.air) continue;
      p.copy(step.pos).project(camera);
      const x = ((p.x + 1) * innerWidth) / 2,
        y = ((1 - p.y) * innerHeight) / 2;
      if (step.air && trail) {
        ctx.lineTo(x, y);
        ctx.strokeStyle = color;
        ctx.globalAlpha = 0.55 * (1 - (idx - j) / 37);
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      if (lifted || here) {
        ctx.beginPath();
        ctx.arc(x, y, here ? 6 : 4, 0, TAU);
        ctx.globalAlpha = here ? 1 : 0.5 * (1 - (idx - j) / 37);
        ctx.fillStyle = here && step.air ? '#fffbf1' : color;
        ctx.fill();
        ctx.lineWidth = here && step.air ? 3 : 1.7;
        ctx.strokeStyle = here && step.air ? color : '#fffbf1';
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(x, y);
      trail = lifted || step.air;
    }
  }
  ctx.restore();
}
// Use the rendered transforms, so scrubbing shows the actual joint centres.
function drawHind(ctx, cat, side, readout, gait) {
  const base = side > 0 ? 18 : 14;
  const centers = joints[1].map((p, i) => V(side * p.x, p.y, p.z).applyMatrix4(cat.m[base + i]));
  if (readout) {
    // Measure before projection, including when the viewer orbits the rig.
    const angle = (a, b, c) => Math.round((a.clone().sub(b).angleTo(c.clone().sub(b)) * 180) / PI) + '°';
    const [hip, knee, hock, paw] = centers;
    $('kneeAngle').textContent = angle(hip, knee, hock);
    $('hockAngle').textContent = angle(knee, hock, paw);
    $('footState').textContent = gait ? (paw.y <= 0.0191 ? tr('接地中') : tr('空中')) : '';
  }
  const points = centers.map((v) => {
    v.applyMatrix4(cat.root.matrixWorld).project(camera);
    return [((v.x + 1) * innerWidth) / 2, ((1 - v.y) * innerHeight) / 2];
  });
  ctx.save();
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.strokeStyle = '#213f4b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#fffcf6';
  ctx.stroke();
  points.forEach(([x, y], i) => {
    ctx.beginPath();
    ctx.arc(x, y, i === 1 || i === 2 ? 5.6 : 3.6, 0, TAU);
    ctx.fillStyle = ['white', '#ffd25e', '#60ddf7', 'white'][i];
    ctx.fill();
    ctx.strokeStyle = '#203d42';
    ctx.stroke();
  });
  ctx.restore();
}
$('demo').onclick = () => beginReview('up');
$('passTab').onclick = () => beginReview('head');
$('soloTab').onclick = () => beginReview('turn');
$('leaveReview').onclick = endReview;
for (let b of document.querySelectorAll('[data-pass]')) b.onclick = () => beginReview(b.dataset.pass);
$('scrub').oninput = (e) => seekReview(+e.target.value);
$('demoPlay').onclick = () => {
  if (!review.running && review.at >= review.frames.length - 1) review.at = 0;
  reviewPlay(!review.running);
};
$('demoRate').onclick = () => {
  review.speed = review.speed === 0.5 ? 0.25 : review.speed === 0.25 ? 1 : 0.5;
  $('demoRate').textContent = review.speed + '×';
};
$('overhead').onclick = () => {
  review.angle = review.kind === 'wash' ? -0.98 : review.care ? 1.86 : 0;
  review.elevation = review.jump || review.kind === 'gait' ? 0.079 : review.care ? 0.18 : PI / 2;
  review.zoom = 1;
};
