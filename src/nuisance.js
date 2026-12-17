// R11 (figure-8 / circling body rub) and R12 (deliberate line-of-sight crossing
// and sitting/loafing on the work area).
// Loaded immediately after litter.js in the shared simulation bundle.

labels.rub = 'くるっとすりすり';
labels.rubwalk = 'すりすりしに行きます';
labels.interfere = '作業をじゃましています';
labels.interferewalk = '作業エリアへ向かっています';
labels.cutwalk = '目の前を横切っています';

// Local deterministic PRNG so R11/R12 visuals and autonomous rolls never
// perturb the shared simulation seed.
let nuisanceSeed = 48271;
function nrand() {
  nuisanceSeed = (Math.imul(nuisanceSeed, 1664525) + 1013904223) >>> 0;
  return nuisanceSeed / 4294967296;
}
function nrn(a, b) {
  return a + (b - a) * nrand();
}

function buildWorkArea() {
  let s = 918273;
  const lrand = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };

  // Warm code/notes screen texture for the open laptop.
  const screenTex = texture(256, (ctx, n) => {
    ctx.fillStyle = '#202731';
    ctx.fillRect(0, 0, n, n);
    // Title bar & sidebar
    ctx.fillStyle = '#2a3340';
    ctx.fillRect(0, 0, n, 22);
    ctx.fillStyle = '#252e3a';
    ctx.fillRect(0, 22, 46, n - 22);
    const dotColors = ['#e06c65', '#e5c07b', '#7ec699'];
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = dotColors[i];
      ctx.beginPath();
      ctx.arc(14 + i * 11, 11, 3.2, 0, TAU);
      ctx.fill();
    }
    const lineColors = ['#d8dee9', '#88c0d0', '#ebcb8b', '#a3be8c', '#b48ead'];
    for (let row = 0; row < 15; row++) {
      const y = 34 + row * 13;
      const indent = (row % 4 === 1 || row % 4 === 2 ? 14 : 0) + 56;
      let x = indent;
      const segs = 2 + Math.floor(lrand() * 3);
      for (let k = 0; k < segs; k++) {
        const w = 18 + lrand() * 44;
        if (x + w > n - 14) break;
        ctx.fillStyle = lineColors[Math.floor(lrand() * lineColors.length)];
        ctx.fillRect(x, y, w, 5);
        x += w + 8;
      }
    }
  });

  // Subtle keyboard grid texture.
  const keyTex = texture(256, (ctx, n) => {
    ctx.fillStyle = '#31363d';
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = '#1f2328';
    const cols = 13;
    const rows = 5;
    const padX = 12;
    const padY = 18;
    const kw = (n - padX * 2) / cols;
    const kh = (n - padY * 2) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (r === rows - 1 && c >= 4 && c <= 8) continue;
        ctx.fillRect(padX + c * kw + 2, padY + r * kh + 3, kw - 4, kh - 6);
      }
    }
    // Space bar
    ctx.fillRect(padX + 4 * kw + 2, padY + (rows - 1) * kh + 3, kw * 5 - 4, kh - 6);
  });

  // Open notebook page texture with faint ruled lines & doodles.
  const pageTex = texture(256, (ctx, n) => {
    ctx.fillStyle = '#f6eedc';
    ctx.fillRect(0, 0, n, n);
    ctx.fillStyle = '#d5cab4';
    for (let y = 26; y < n - 18; y += 16) ctx.fillRect(16, y, n - 32, 1.5);
    ctx.fillStyle = '#6c685f';
    for (let i = 0; i < 10; i++) {
      const y = 22 + i * 16;
      const w = 48 + lrand() * 145;
      ctx.fillRect(20, y, w, 3);
    }
  });

  // Place on the open area of the circular rug (-0.85, -0.84), well clear of
  // the sofa, bookcase, bed, cartons, cat tower, and litter box.
  const root = group(room, -0.92, 0, -0.86);
  root.rotation.y = 0.28;
  const g = group(root);
  g.name = 'laptop';
  g.userData.skip = true;
  ao(g, 0, 0, 0.78, 0.58, 0.42);

  const deskMat = cloth(0x6e7f78);
  const alu = mat(0xc7cbd1, { metalness: 0.32, roughness: 0.44 });
  const trackpad = mat(0xb2b7be, { metalness: 0.2, roughness: 0.55 });
  const bezel = mat(0x252930, { roughness: 0.52 });
  const keyMat = mat(0x3a4048, { map: keyTex, roughness: 0.72 });
  const screenMat = new T.MeshBasicMaterial({ map: screenTex });
  const coverMat = mat(0x566f66, { roughness: 0.72 });
  const pageMat = mat(0xf6eedc, { map: pageTex, roughness: 0.88 });
  const noteMat = mat(0xf3dc82, { roughness: 0.84 });
  const penMat = mat(0x3a4954, { roughness: 0.42 });

  // Low floor work mat
  box(g, deskMat, 0, 0.003, 0, 0.62, 0.006, 0.44, 0.003);

  // Open laptop (left-center)
  const laptop = group(g, -0.09, 0.006, 0.02);
  laptop.rotation.y = 0.08;
  box(laptop, alu, 0, 0.006, 0, 0.305, 0.012, 0.215, 0.003);
  mesh(laptop, new T.PlaneGeometry(0.268, 0.105), keyMat, 0, 0.0126, -0.022, false).rotation.x = -PI / 2;
  box(laptop, trackpad, 0, 0.0124, 0.064, 0.092, 0.001, 0.056, 0.001, false);

  // Hinged display tilted back slightly so the keyboard deck is open for sitting
  const lid = group(laptop, 0, 0.012, -0.104);
  lid.rotation.x = -0.34;
  box(lid, alu, 0, 0.098, -0.004, 0.305, 0.196, 0.008, 0.003);
  box(lid, bezel, 0, 0.098, 0.0005, 0.295, 0.186, 0.002, 0.001, false);
  mesh(lid, new T.PlaneGeometry(0.278, 0.166), screenMat, 0, 0.101, 0.0022, false);

  // Open book + sticky note + pen (right side of mat)
  const book = group(g, 0.175, 0.006, 0.045);
  book.rotation.y = -0.18;
  box(book, coverMat, 0, 0.004, 0, 0.205, 0.008, 0.155, 0.002);
  for (const side of [-1, 1]) {
    const leaf = box(book, pageMat, side * 0.048, 0.011, 0, 0.094, 0.007, 0.146, 0.002);
    leaf.rotation.z = -side * 0.045;
  }
  box(g, noteMat, 0.17, 0.008, -0.115, 0.078, 0.004, 0.078, 0.001, false).rotation.y = 0.24;
  const pen = cyl(g, penMat, 0.255, 0.011, -0.05, 0.0045, 0.0045, 0.135, 8);
  pen.rotation.set(PI / 2, 0, 0.35);

  root.updateMatrixWorld(true);
  const sitPoint = root.localToWorld(V(-0.04, 0, 0.035));
  sitPoint.y = 0;

  return {
    g: root,
    center: root.position.clone(),
    sitPoint,
    sitY: 0.019,
    yaw: root.rotation.y,
    owner: null,
  };
}

const workArea = buildWorkArea();

// Furniture corners / edges with clear floor space for autonomous figure-8 rubs.
const rubAnchors = [
  { id: 'sofaCorner', point: V(0.58, 0, -1.32), stand: V(0.32, 0, -0.96) },
  { id: 'bookcaseCorner', point: V(-0.48, 0, 2.08), stand: V(-0.32, 0, 1.56) },
  { id: 'towerPost', point: V(2.42, 0, 0.32), stand: V(1.88, 0, 0.32) },
  { id: 'doorFrame', point: V(-2.48, 0, 0.68), stand: V(-1.92, 0, 0.56) },
];

let nextNuisanceScan = 0;

function canNuisance(c, allowSelected = false) {
  if (!c || c.plush || inReplay(c)) return false;
  if (manual && c === selected) return false;
  if (c.exit || c === passenger || !isResident(c)) return false;
  if (c.flight || c.place || c.reserved || c.den || c.litter || c.partner || c.feather) return false;
  if (c.snuggleWith || c.flock) return false;
  if (c === curious || c === ballOwner || c === foodOwner) return false;
  if (c.mode === 'wait' && c.timer > 10) return false;
  if (guardsRest(c)) return false;
  if (!allowSelected && followingCommand(c)) return false;
  return true;
}

function resetNuisance(c) {
  if (workArea.owner === c) workArea.owner = null;
  c.rub = null;
  c.rubTarget = null;
  c.rubBlend = 0;
  c.rubSide = 1;
  c.rubWave = 0;
  c.rubCooldown = t + nrn(8, 18);
  c.interfere = null;
  c.interferePose = null;
  c.interfereCooldown = t + nrn(14, 28);
  c.cutTarget = null;
}

function releaseNuisance(c) {
  if (workArea.owner === c) workArea.owner = null;
  const wasOnWork = c.mode === 'interfere' && c.interfere?.kind === 'work';
  c.rub = null;
  c.rubTarget = null;
  c.interfere = null;
  c.interferePose = null;
  c.cutTarget = null;
  if (wasOnWork && !c.place && !c.flight) {
    c.p.y = 0;
    c.ground = null;
  }
}

// Check that a figure-8 path anchored at origin stays inside the walkable room.
function buildRubPlan(c, anchor, kind) {
  const rxOptions = [0.27, 0.21, 0.16];
  const rzOptions = [0.33, 0.25, 0.19];
  const initialSign = nrand() < 0.5 ? 1 : -1;

  for (let k = 0; k < rxOptions.length; k++) {
    const rx = rxOptions[k];
    const rz = rzOptions[k];
    for (const sign of [initialSign, -initialSign]) {
      const origin = c.p.clone();
      origin.y = 0;
      const startYaw = atan2(sign * rx, rz);
      const axis = c.dir - startYaw;
      const co = cos(axis);
      const si = sin(axis);
      let ok = true;
      for (let i = 1; i <= 12; i++) {
        const th = (i / 12) * TAU;
        const lx = sign * rx * sin(th);
        const lz = 0.5 * rz * sin(2 * th);
        const wx = origin.x + lx * co + lz * si;
        const wz = origin.z + lz * co - lx * si;
        if (!valid(V(wx, 0, wz))) {
          ok = false;
          break;
        }
      }
      if (ok) {
        const loopDur = nrn(3.1, 3.8);
        const duration = loopDur * nrn(1.35, 1.85);
        return {
          kind,
          anchor: anchor ? anchor.clone() : ahead(c.p, c.dir, 0.3),
          origin,
          axis,
          sign,
          rx,
          rz,
          loopDur,
          duration,
        };
      }
    }
  }
  return null;
}

function rubCurvePoint(plan, theta) {
  const lx = plan.sign * plan.rx * sin(theta);
  const lz = 0.5 * plan.rz * sin(2 * theta);
  const co = cos(plan.axis);
  const si = sin(plan.axis);
  return V(plan.origin.x + lx * co + lz * si, 0, plan.origin.z + lz * co - lx * si);
}

function startRub(c, anchor, kind = 'auto') {
  const plan = buildRubPlan(c, anchor, kind);
  if (!plan) return false;
  c.rub = plan;
  c.rubTarget = null;
  c.rubSide = plan.sign;
  c.rubWave = 0;
  c.rubCooldown = t + plan.duration + nrn(14, 28);
  act(c, 'rub', plan.duration);
  if (nrand() < 0.65 && t >= (c.voiceUntil || 0)) speak(c, 'trill');
  return true;
}

// Called when a 'call' walk finishes: perform R11 circling rub if room allows.
function arriveCall(c) {
  if (!inReplay(c)) {
    const camAnchor = ahead(c.p, overview ? wideAngle : camAngle, 0.34);
    if (startRub(c, camAnchor, 'call')) return;
  }
  act(c, 'greet', 2.85);
}

function seekRub(c, allowSelected = false) {
  if (!canNuisance(c, allowSelected) || t < (c.rubCooldown || 0)) return false;

  // 1) Close follow camera: rub right in front of the viewer.
  if (c === selected && !overview && camDist < 2.25) {
    const camAnchor = ahead(c.p, camAngle, 0.34);
    if (startRub(c, camAnchor, 'camera')) return true;
  }

  // 2) Nearby calm resident cat.
  const near = nearestResidentCat(c);
  if (
    near.cat &&
    near.dist > 0.42 &&
    near.dist < 1.65 &&
    !['spar', 'flee', 'pursue', 'litter', 'rub'].includes(near.cat.mode)
  ) {
    if (near.dist < 0.72) {
      if (startRub(c, near.cat.p, 'cat')) return true;
    } else {
      const approachDir = yaw(near.cat.p, c.p);
      const stand = within(ahead(near.cat.p, approachDir, 0.48));
      stand.y = 0;
      if (valid(stand) && clear(stand, 0.38, c, near.cat)) {
        c.rubTarget = { point: near.cat.p.clone(), kind: 'cat' };
        go(c, stand, 'rubwalk');
        return true;
      }
    }
  }

  // 3) Nearby furniture corner / post.
  const choices = rubAnchors.filter(
    (a) => valid(a.stand) && range(c.p, a.stand) < 2.2 && clear(a.stand, 0.44, c),
  );
  if (!choices.length) return false;
  const pick = choices[Math.floor(nrand() * choices.length)];
  if (range(c.p, pick.stand) < 0.36) {
    return startRub(c, pick.point, 'furniture');
  }
  c.rubTarget = { point: pick.point.clone(), kind: 'furniture' };
  go(c, pick.stand, 'rubwalk');
  return true;
}

function arriveRub(c) {
  const target = c.rubTarget;
  c.rubTarget = null;
  if (target && startRub(c, target.point, target.kind)) return;
  act(c, 'wait', nrn(0.9, 1.8));
}

function rubTick(c, dt) {
  const plan = c.rub;
  const age = t - c.since;
  if (!plan || age >= c.timer) {
    c.rub = null;
    c.speed = 0;
    act(c, plan?.kind === 'call' ? 'greet' : 'wait', plan?.kind === 'call' ? 1.8 : nrn(0.9, 1.8));
    return;
  }

  const omega = TAU / plan.loopDur;
  const theta = age * omega;
  const lookTheta = theta + 0.22;
  const target = within(rubCurvePoint(plan, lookTheta));
  const dx = target.x - c.p.x;
  const dz = target.z - c.p.z;
  const dist = hypot(dx, dz);

  // Tangent heading along the figure-8 arc.
  const desiredHeading = dist > 0.015 ? atan2(dx, dz) : c.dir;
  const turnDiff = ang(desiredHeading - c.dir);
  c.heading = desiredHeading;
  c.dir = ang(c.dir + cl(turnDiff, -3.4 * dt, 3.4 * dt));
  c.yawRate = turnDiff / max(dt, 0.016);
  c.turnError = turnDiff;

  // Smooth walking pace along the arc, easing in and out at the ends.
  const env = sm(0, 0.32, age) * sm(c.timer, c.timer - 0.38, age);
  const wantSpeed = cl(dist * 3.8, 0.24, 0.54) * env;
  c.speed = damp(c.speed, wantSpeed, 8, dt);

  const stepPos = within(ahead(c.p, c.dir, c.speed * dt));
  c.p.x = stepPos.x;
  c.p.z = stepPos.z;
  c.p.y = 0;
  c.root.rotation.y = c.dir;

  // Determine inside-of-turn rub side from figure-8 lobe curvature.
  // Curvature sign flips cleanly between the two lobes of the figure-8.
  const lobeSign = plan.sign * (cos(theta) >= 0 ? 1 : -1);
  c.rubSide = damp(c.rubSide || plan.sign, lobeSign, 5.2, dt);
  c.rubWave = (c.rubWave || 0) + dt * 3.2;
}

function rubFrame(c, age, dt) {
  const active = c.mode === 'rub' && !!c.rub;
  const weight = (c.rubBlend = damp(c.rubBlend || 0, +active, active ? 6.5 : 5.5, dt));
  if (weight < 0.002) {
    c.rubBlend = 0;
    return null;
  }
  const side = c.rubSide || 1;
  const phase = c.rubWave || age * 3.2;
  // Traveling body wave: head -> shoulder (2) -> waist/flank (1) -> pelvis (0) -> tail.
  const waveAt = (offset) => 0.52 + 0.48 * sin(phase - offset);
  const headW = waveAt(0.0);
  const segW = [waveAt(1.75), waveAt(1.12), waveAt(0.52)];
  const tailW = waveAt(2.35);

  return {
    weight,
    side,
    phase,
    headW,
    segW,
    tailW,
    closed: 0.82 * weight,
    earX: -0.16 * weight,
    earZ: 0.14 * weight,
  };
}

function rubSpine(rb, i, p, pitch, yaw, roll) {
  const w = rb.weight;
  const sw = rb.segW[i];
  const s = rb.side;
  // Lateral rib-cage arch and body lean into the rub surface.
  p.x += s * [0.011, 0.023, 0.017][i] * sw * w;
  p.y += [0.006, 0.016, 0.004][i] * w;
  yaw += s * [-0.24, 0.05, 0.26][i] * sw * w;
  roll += -s * [0.2, 0.29, 0.25][i] * sw * w;
  pitch += (i === 1 ? -0.04 : i === 2 ? 0.05 : -0.02) * w;
  return { pitch, yaw, roll };
}

function rubHead(rb, hp, headQ) {
  const w = rb.weight;
  const s = rb.side;
  const hw = rb.headW;
  hp.x += s * 0.024 * hw * w;
  hp.y -= 0.011 * w;
  const q = rot(-0.14 * w, s * 0.24 * hw * w, -s * 0.36 * hw * w);
  headQ.multiply(q);
}

function rubTail(rb, angle, yaw, tm, f) {
  const w = rb.weight;
  const s = rb.side;
  // High, affectionate upright tail with a soft question-mark curl at the tip
  // that follows the end of the head->shoulder->flank->tail rub wave.
  const tailWave = 0.5 + 0.5 * sin(rb.phase - (2.25 + f * 1.15));
  const highAngle = 1.24 + 0.3 * sin(f * PI) - 0.16 * f * f;
  const brushYaw = s * (0.34 * f + 0.42 * f * f * tailWave) + 0.12 * sin(tm * 3.1 - f * 3.2);
  return {
    angle: mix(angle, highAngle, w),
    yaw: mix(yaw, brushYaw, w),
  };
}

// R12: Seek the work area (sit/loaf right on top of the laptop/book) or
// deliberately cut across in front of the close camera's line of sight.
function visitMat(c) {
  workArea.owner = c;
  c.interfere = { kind: 'work' };
  go(c, workArea.sitPoint, 'interferewalk');
}
function seekInterfere(c, allowSelected = false) {
  if (!canNuisance(c, allowSelected) || t < (c.interfereCooldown || 0)) return false;

  // Option A: Take over the mat or the open laptop.
  if (!workArea.owner && clear(workArea.sitPoint, 0.44, c) && range(c.p, workArea.sitPoint) < 3.1) {
    visitMat(c);
    return true;
  }

  // Option B: Deliberately walk right across the viewer's line of sight.
  if (!overview && camDist < 2.65) {
    const camDir = camAngle;
    const base = c === selected ? c.p : follow;
    const crossPoint = within(ahead(base, camDir, cl(camDist * 0.42, 0.48, 0.95)));
    crossPoint.y = 0;
    const d = range(c.p, crossPoint);
    if (d > 0.42 && d < 2.1 && valid(crossPoint) && clear(crossPoint, 0.42, c)) {
      c.cutTarget = crossPoint;
      go(c, crossPoint, 'cutwalk');
      return true;
    }
  }

  return false;
}

function arriveInterfere(c) {
  const wantYaw = overview ? workArea.yaw + (nrand() < 0.5 ? 0.32 : -0.32) : camAngle;
  c.heading = wantYaw;
  if (abs(ang(c.dir - wantYaw)) < 0.24 || c.speed < 0.06) {
    c.ground = null;
    c.speed = c.actual = 0;
    c.interfere = { kind: 'work', pose: nrand() < 0.65 ? 'loaf' : 'sit' };
    c.interferePose = c.interfere.pose;
    act(c, 'interfere', nrn(7.5, 13.5));
  }
}

function arriveCut(c) {
  c.cutTarget = null;
  c.ground = null;
  c.speed = c.actual = 0;
  c.interfere = { kind: 'cut', pose: 'sit' };
  c.interferePose = 'sit';
  c.heading = overview ? wideAngle : camAngle;
  act(c, 'interfere', nrn(3.4, 5.8));
}

function interfereTick(c, dt) {
  const info = c.interfere;
  const age = t - c.since;
  c.speed = c.actual = 0;

  if (info?.kind === 'work') {
    const lift = sm(0, 0.45, age) * sm(c.timer, c.timer - 0.45, age);
    c.p.x = damp(c.p.x, workArea.sitPoint.x, 6, dt);
    c.p.z = damp(c.p.z, workArea.sitPoint.z, 6, dt);
    c.p.y = workArea.sitY * lift;
  } else {
    c.p.y = 0;
  }

  // Face smugly toward the viewer while sitting/loafing in the way.
  const targetDir = !overview ? camAngle : info?.kind === 'work' ? workArea.yaw : wideAngle;
  c.heading = targetDir;
  c.dir = ang(c.dir + cl(ang(targetDir - c.dir), -2.4 * dt, 2.4 * dt));
  c.root.rotation.y = c.dir;

  if (age >= c.timer) {
    if (workArea.owner === c) workArea.owner = null;
    c.interfere = null;
    c.interferePose = null;
    c.interfereCooldown = t + nrn(45, 85);
    c.p.y = 0;
    c.ground = null;
    act(c, 'wait', nrn(0.9, 1.8));
  }
}

// Periodic low-probability autonomous check for close-camera rub and work-area interference.
function nuisanceStep(dt) {
  if (typeof review !== 'undefined' && review) return;
  if (t < nextNuisanceScan) return;
  nextNuisanceScan = t + 1.8;

  for (let i = 0; i < cats.length; i++) {
    const c = cats[i];
    if (c.flock?.kind === 'snuggle' || !canNuisance(c)) continue;
    if (!['wait', 'sit', 'greet', 'walk'].includes(c.mode)) continue;

    // Close follow camera: higher chance of circling rub or crossing in front.
    const closeCam = c === selected && !overview && camDist < 2.25;
    if (closeCam && t >= (c.rubCooldown || 0) && nrand() < 0.22) {
      if (seekRub(c)) break;
    }
    if (closeCam && t >= (c.interfereCooldown || 0) && nrand() < 0.14) {
      if (seekInterfere(c)) break;
    }

    // Autonomous work-area takeover when passing near the rug.
    if (
      !workArea.owner &&
      t >= (c.interfereCooldown || 0) &&
      range(c.p, workArea.sitPoint) < 1.85 &&
      nrand() < 0.12
    ) {
      if (seekInterfere(c)) break;
    }
  }
}
