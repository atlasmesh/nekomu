// A pair of 21 mm grooves separated by 17 mm gives 33 mm leaves 5 mm
// clearance. Measure from the room side with the lattice facing the cat.
function buildShoji(run, span, count, size) {
  const sill = 0.024, head = 2.06, back = 0.025;
  const pitch = 0.038, thickness = 0.033, stile = 0.03;
  const rails = [], pull = mat(0x583522);
  const block = (parts, x, y, z, w, h, d) => parts.push(new T.BoxGeometry(w, h, d).translate(x, y, z));
  const middle = back + pitch / 2;
  for (const lower of [true, false]) {
    const y = lower ? sill : head, sign = lower ? -1 : 1;
    const depth = lower ? 0.003 : 0.015;
    const height = lower ? sill : 0.1;
    block(rails, 0, y + sign * (height + depth) / 2, middle, span, height - depth, 0.105);
    block(rails, 0, y + sign * depth / 2, middle, span, depth, 0.017);
    for (const s of [-1, 1])
      block(rails, 0, y + sign * depth / 2, middle + s * 0.041, span, depth, 0.023);
  }
  mesh(run, mergeGeometries(rails), cedar);
  const width = (span + stile * count / 2) / count, clearWidth = width - 2 * stile;
  const bottom = 0.343, top = head - 0.037;
  for (let i = 0; i < count; i++) {
    // Two leaves overlap in the middle. With four, the centre pair meets
    // on one track and slides over the two outer leaves on the other.
    const side = i < count / 2 ? -1 : 1;
    const front = count === 2 ? i === 1 : i === 1 || i === 2;
    const pullSide = count === 4 && front ? -side : side;
    const x = side * (count === 4 && front ? width / 2 : (span - width) / 2);
    const z = back + (front ? pitch : 0);
    const leaf = group(run, x, 0, z);
    const frame = [], pulls = [];
    const half = (width - stile) / 2, face = thickness / 2;
    // Cut a short pocket in the closing stile, with a recessed wooden
    // lining. Nothing projects into the path of the other leaf.
    const handle = 0.87;
    const slot = 0.016, length = 0.104, hx = pullSide * half;
    const low = handle - length / 2, high = handle + length / 2;
    block(frame, -hx, (head + sill) / 2, 0, stile, head - sill, thickness);
    block(frame, hx, (low + sill) / 2, 0, stile, low - sill, thickness);
    block(frame, hx, (high + head) / 2, 0, stile, head - high, thickness);
    for (const s of [-1, 1]) {
      block(frame, hx + s * (stile + slot) / 4, handle, 0, (stile - slot) / 2, length, thickness);
      block(pulls, hx + s * (slot / 2 - 0.001), handle, face - 0.005, 0.002, length, 0.01);
    }
    block(pulls, hx, handle, -0.005, slot, length, thickness - 0.01);
    // Show the fine joint where the centre stiles butt together.
    if (count === 4 && front) block(pulls, pullSide * (width / 2 - 0.001), (head + sill) / 2,
      face, 0.002, head - sill, 0.0006);
    mesh(leaf, mergeGeometries(pulls), pull);
    // The tongues run in the shallow sill and the deeper head groove.
    block(frame, 0, sill - 0.001, 0, width, 0.002, 0.02);
    block(frame, 0, head + 0.005, 0, width, 0.01, 0.02);
    block(frame, 0, (head + top) / 2, 0, clearWidth, head - top, thickness);
    block(frame, 0, sill + 0.029, 0, clearWidth, 0.058, thickness);
    block(frame, 0, bottom - 0.021, 0, clearWidth, 0.042, thickness);
    const kick = bottom - 0.042 - sill - 0.058;
    box(leaf, wood, 0, sill + 0.058 + kick / 2, 0, clearWidth, kick, 0.012);
    const height = top - bottom;
    for (let j = 1; j < 4; j++)
      block(frame, (j / 4 - 0.5) * clearWidth, (bottom + top) / 2, -0.003, 0.009, height, 0.017);
    for (let j = 1; j < 8; j++)
      block(frame, 0, bottom + j * height / 8, -0.004, clearWidth, 0.01, 0.015);
    mesh(leaf, mergeGeometries(frame), screenRail);
    const sheet = mesh(leaf, new T.PlaneGeometry(clearWidth, height), hallPaper.clone(),
      0, (bottom + top) / 2, -0.012);
    shojiPanels.push({ sheet, width: clearWidth, height, size, front, pullSide, holes: [], mendAt: null });
  }
}

function drawShoji(panel) {
  const { sheet, width, height, holes } = panel;
  const material = sheet.material;
  if (!material.alphaMap) {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = Math.round(canvas.width * height / width);
    material.alphaMap = new T.CanvasTexture(canvas);
    material.alphaTest = 0.46;
    material.needsUpdate = true;
  }
  const canvas = material.alphaMap.image, g = canvas.getContext('2d');
  g.setTransform(canvas.width / width, 0, 0, -canvas.height / height, canvas.width / 2, canvas.height / 2);
  g.fillStyle = '#fff';
  g.fillRect(-width / 2, -height / 2, width, height);
  g.fillStyle = '#000';
  for (const { cuts, rim } of holes) {
    g.save();
    g.translate(rim.position.x, rim.position.y);
    g.rotate(rim.rotation.z);
    g.scale(rim.scale.x, rim.scale.y);
    for (const edge of cuts) {
      g.beginPath();
      for (const p of edge) g.lineTo(p.x, p.y);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  material.alphaMap.needsUpdate = true;
}

const tornPaper = mat(0xfff4dc, { side: T.DoubleSide, roughness: 1 });
const shojiTears = {
  climb: ['claws', 'gash', 'flap'],
  jump: ['burst', 'flap', 'gash'],
  punch: ['poke', 'burst', 'claws', 'flap', 'gash'],
};

// A snag leaves several narrow cuts, a hooked paw tears diagonally and
// a landing can split the sheet into long radial points. Coordinates are
// relative to a single cell, including a margin for the wooden lattice.
function tearContours(kind, rx, ry, random) {
  const side = random() < 0.5 ? -1 : 1;
  const point = (x, y) => V(x * rx * side, y * ry, 0);
  if (kind === 'claws') {
    return [-1, 0, 1].map(finger => {
      const edge = [], height = finger ? 0.55 + 0.32 * random() : 1;
      for (let i = 0; i < 13; i++) {
        const u = i / 12, y = 2 * u - 1;
        const x = 0.285 * finger + 0.2 * y + 0.09 * y * y;
        const width = (0.064 + 0.061 * random()) * hump(u);
        edge.push(point(x + width, y * height));
        if (i && i < 12) edge.unshift(point(x - width, y * height));
      }
      return edge;
    });
  }
  if (kind === 'burst' || kind === 'poke') {
    const edge = [], burst = kind === 'burst';
    const tilt = random(), wide = burst ? 1 : 0.44 + 0.22 * random();
    for (let i = 0; i < 32; i++) {
      const a = TAU * (i + 0.5 * random()) / 32 + tilt;
      const r = burst ? (i % 4 ? 0.34 : 0.77) + 0.22 * random() : 0.7 + 0.28 * random();
      edge.push(point(wide * r * cos(a) + 0.055, (burst ? 1 : 0.51) * r * sin(a)));
    }
    return [edge];
  }
  const path = kind === 'gash'
    ? [[-0.79, -0.97], [-0.41, -0.18], [-0.65, -0.23], [0.06, 0.49], [0.74, 0.99],
       [0.32, 0.24], [0.53, 0.29], [0.26, -0.14], [-0.17, -0.35]]
    : [[-0.66, -0.31], [-0.91, 0.45], [-0.68, 0.92], [-0.18, 0.6], [0.72, 0.86],
       [0.91, 0.35], [0.62, -0.31]];
  const edge = [];
  for (const [i, [x, y]] of path.entries()) {
    const [u, v] = path[(i + 1) % path.length];
    edge.push(point(x, y));
    if (kind === 'flap' && i === path.length - 1) break;
    for (let j = 1; j < 6; j++) edge.push(point(mix(x, u, j / 6) + 0.13 * (random() - 0.5),
      mix(y, v, j / 6) + 0.13 * (random() - 0.5)));
  }
  return [edge];
}

function paperFragment(parent, triangles, x, y, z) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(triangles, 3));
  geo.computeVertexNormals();
  return mesh(parent, geo, tornPaper, x, y, z, false);
}

// Leave a strip attached at the bottom. Its crease rolls out towards
// the room and the free edge swings down under its own weight.
function paperFlap(rim, rx, ry, random) {
  const triangles = [];
  let previous;
  for (let i = 0; i <= 12; i++) {
    const x = i / 6 - 1;
    const strip = [
      [0.61 * x * rx, 0, 0],
      [0.66 * x * rx, -0.14 * ry, 0.041 - 0.01 * x * x],
      [(0.52 * x + 0.08) * rx, -(0.37 + 0.24 * random()) * ry, 0.047 + 0.016 * cos(x * 4)],
    ];
    if (previous) for (let k = 0; k < 2; k++)
      triangles.push(...previous[k], ...strip[k], ...strip[k + 1], ...previous[k], ...strip[k + 1], ...previous[k + 1]);
    previous = strip;
  }
  return paperFragment(rim, triangles, 0, -0.31 * ry, 0);
}

function ripShoji(c) {
  const site = c.clawSite;
  const { panel, col, row, action, center } = site;
  const { sheet, width, height } = panel;
  const random = finishRandom(Math.round(t * 1000) + 7919 * col + 101 * row);
  // Work through different profiles on a single run along the sill.
  const choices = shojiTears[action].filter(kind => !site.usedTears?.includes(kind));
  const kind = choices[Math.floor(random() * choices.length)];
  site.usedTears = [...(site.usedTears || []).slice(-3), kind];
  const rx = (width / 8 - 0.019) * (0.78 + random() * 0.22);
  const ry = (height / 16 - 0.017) * (0.8 + random() * 0.2);
  const cuts = tearContours(kind, rx, ry, random);
  const triangles = [];
  for (const edge of cuts) for (let i = 0; i < edge.length; i++) {
    const a = edge[i], b = edge[(i + 1) % edge.length];
    const lift = (kind === 'claws' ? 0.009 : 0.029) * (0.3 + random());
    const fold = kind === 'claws' ? 1 : 0.74 + 0.32 * random();
    triangles.push(a.x, a.y, 0, b.x, b.y, 0, a.x * fold, b.y * fold - 0.006, lift);
  }
  const local = sheet.worldToLocal(center.clone());
  const rim = paperFragment(sheet, triangles, local.x, local.y, 0.002);
  rim.rotation.z = (random() - 0.5) * (kind === 'poke' ? PI : 0.2);
  const flap = kind === 'flap' ? paperFlap(rim, rx, ry, random) : null;
  const scraps = group(sheet, local.x, local.y, 0.012);
  const count = kind === 'claws' ? 2 : kind === 'burst' ? 10 : 5;
  for (let i = 0; i < count; i++) mesh(scraps, paperChip, tornPaper, 0, 0, 0, false);
  const hole = { kind, cuts, rim, flap, scraps, col, row, at: t };
  panel.holes.push(hole);
  panel.mendAt ??= t + rn(120, 180);
  c.clawSite.torn = true;
  if (soundOn && !paused && !review && audioCtx?.state === 'running')
    addBreath(audioCtx, audioMaster, audioCtx.currentTime, 0.21, voiceGainFor(c) * 0.48, 3200);
}

const paperChip = new T.TetrahedronGeometry(0.018).scale(1, 0.68, 0.1);
function flutterPaper(panel, hole) {
  const age = t - hole.at;
  if (hole.flap) {
    const settle = sm(0.032, 0.36, age);
    hole.flap.rotation.x = -2.34 * (1 - settle) - 0.35 * sin(age * 18) * settle * sm(1.42, 0.3, age);
  }
  if (age >= 1.52) {
    panel.sheet.remove(hole.scraps);
    hole.scraps = null;
    return;
  }
  const floor = -panel.sheet.position.y - hole.rim.position.y + 0.018;
  hole.scraps.children.forEach((bit, i) => {
    const u = age * (1 + 0.06 * i), turn = i * 2.4;
    bit.position.set((0.02 + 0.18 * sm(0, 0.81, u)) * sin(turn) + 0.028 * sin(9 * u),
      max(floor, 0.035 * sin(turn) + 0.55 * u - 1.63 * u * u), (0.12 + 0.11 * cos(turn)) * sm(0, 0.68, u));
    bit.rotation.set(bit.position.y === floor ? PI / 2 : 11 * u, 0.7 * sin(12 * u), turn + 6 * u);
    bit.scale.setScalar((0.88 + 0.3 * sin(turn)) * sm(1.5, 1.12, age));
  });
}
function mendShoji() {
  for (const panel of shojiPanels) {
    if (!panel.holes.length) continue;
    let age = t - panel.mendAt;
    if (age >= 0 && cats.some(c => atShoji(c) && c.clawSite.panel === panel)) {
      panel.mendAt = t;
      age = -1;
    }
    const close = sm(0.35, 2.1, age);
    let redraw = false;
    for (const hole of panel.holes) {
      if (hole.scraps) flutterPaper(panel, hole);
      const open = sm(-0.045, 0.16, t - hole.at);
      if (hole.open === open && age < 0) continue;
      hole.open = open;
      hole.rim.scale.set(open * (1 - close), sqrt(open) * (1 - close * close), open * (1 - close));
      redraw = true;
    }
    if (age >= 0) {
      panel.magic ||= magicGlints(panel.sheet, 22);
      panel.magic.visible = true;
      panel.magic.children.forEach((spark, i) => {
        const hole = panel.holes[i % panel.holes.length];
        const u = cl((age - i % 5 * 0.1) / 2), a = i * 2.4 + u * 7;
        spark.position.copy(hole.rim.position).add(V(0.12 * cos(a), 0.11 * sin(a) + 0.11 * u, 0.06));
        spark.scale.setScalar(0.105 * hump(u));
        spark.material.rotation = a;
      });
      if (age >= 2.5) {
        panel.magic.visible = false;
        for (const { rim, flap } of panel.holes) {
          panel.sheet.remove(rim);
          rim.geometry.dispose();
          flap?.geometry.dispose();
        }
        panel.holes.length = 0;
        panel.mendAt = null;
      }
    }
    if (redraw) drawShoji(panel);
  }
}

function atShoji(c) {
  return (c.mode === 'clawWalk' || c.mode === 'claw') && c.clawSite?.kind === 'shoji';
}
function stopShoji() {
  for (const c of cats) if (atShoji(c)) act(c, 'wait', 0.7);
}
function shojiCell(panel, col, row) {
  return panel.sheet.localToWorld(V((col - 1.5) * panel.width / 4, (row - 3.5) * panel.height / 8, 0));
}

function seekShoji(c, action, target = null, continuing = false) {
  if (roomFinish !== 'tatami') return false;
  const previous = c.clawSite;
  let best = null, cost = Infinity;
  for (const panel of shojiPanels) {
    if (panel.size !== roomSize) continue;
    if (panel.mendAt !== null && t >= panel.mendAt) continue;
    if (target?.panel && target.panel !== panel) continue;
    const height = action === 'jump' ? 1.13 : action === 'climb' ? 0.65 : 0.43;
    const row = cl(Math.round((height - panel.sheet.position.y) * 8 / panel.height + 3.5), 0, 7);
    for (let col = 0; col < 4; col++) {
      if (panel.holes.some(h => h.col === col && h.row === row)) continue;
      const center = shojiCell(panel, col, row);
      const facing = -PI / 2;
      // Keep even a large cat in the narrow strip between cushion and
      // sill from the first poke, so the next side step stays on the floor.
      const stand = ahead(center, facing, -0.32 * min(1, c.size));
      stand.y = 0;
      within(stand);
      const gap = range(center, stand) / c.size;
      if (gap < 0.25 || gap > 0.394 || abs(ang(yaw(stand, center) - facing)) > 0.17) continue;
      if (!clear(stand, 0.34, c) || cats.some(o => o !== c && atShoji(o) && range(o.clawSite.center, center) < 0.34)) continue;
      const d = range(c.p, stand);
      if (continuing && (d > 0.77 || !straightWalk(c.p, stand))) continue;
      const score = target ? range(target.point, center) : d;
      if (score >= cost) continue;
      cost = score;
      best = { kind: 'shoji', title: '障子', panel, col, row, center, stand, action, torn: false };
    }
  }
  if (!best) return false;
  if (continuing) best.usedTears = previous.usedTears;
  c.clawSite = best;
  if (continuing && c === selected && !overview && previous.follow) {
    camAngle += shojiAngle(best) - shojiAngle(previous);
    best.follow = true;
  }
  if (continuing && range(c.p, best.stand) < 0.3) {
    // Shuffle along the sill rather than turning around between two
    // neighbouring cells. The same four footfalls drive pose and travel.
    best.from = c.p.clone();
    best.shift = localFoot(c, best.stand);
    c.clawFirst *= -1;
    startShoji(c);
  } else go(c, best.stand, 'clawWalk');
  return true;
}

function shojiAngle(site) {
  return Math.acos(cl((roomSize.z + 1.65 - site.center.z) / 1.54, -0.51, 0.57));
}
function startShoji(c) {
  const site = c.clawSite;
  const jumping = site.action === 'jump', climbing = site.action === 'climb';
  site.rise = jumping || climbing ? max(0.08, site.center.y - 0.432 * c.size) : 0;
  const flight = sqrt(2 * site.rise / 9.81);
  site.hit = jumping ? 0.51 + flight : climbing ? 1.37 : 0.54;
  site.land = site.hit + (jumping ? flight : climbing ? 0.09 + flight : 0.32);
  c.nextClaw = t + rn(85, 145);
  site.shuffle = site.from ? 0.72 : 0;
  c.clawRip = false;
  act(c, 'claw', site.shuffle + site.land + (jumping || climbing ? 0.92 : 0.19));
}

function tapShoji(ray) {
  let nearest = null;
  for (const panel of shojiPanels) {
    if (panel.size !== roomSize) continue;
    let visible = true;
    for (let node = panel.sheet; node; node = node.parent) if (!node.visible) visible = false;
    if (!visible) continue;
    const hit = ray.intersectObject(panel.sheet, false)[0];
    if (hit && (!nearest || hit.distance < nearest.distance))
      nearest = { panel, point: hit.point, distance: hit.distance };
  }
  if (!nearest) return false;
  const action = nearest.point.y > 0.86 ? 'jump' : nearest.point.y > 0.53 ? 'climb' : 'punch';
  doAction('shoji', { action, target: nearest });
  return true;
}

function shojiTick(c, age) {
  const site = c.clawSite;
  if (site.from) {
    c.p.lerpVectors(site.from, site.stand, sm(0, site.shuffle, age));
    if (age < site.shuffle) return;
    site.from = null;
  }
  age -= site.shuffle;
  const since = age - site.hit;
  if (site.action === 'jump') c.p.y = max(0, site.rise - 4.905 * since * since);
  if (site.action === 'climb') {
    // Two pulls on the paper, then the upper paw tears through and the
    // hind legs drop free. The cat falls from the height actually reached.
    const pull = 0.47 * sm(0.58, 0.9, age) + 0.53 * sm(0.97, 1.35, age);
    c.p.y = max(0, site.rise * pull - 4.905 * max(0, since - 0.09) ** 2);
  }
  if (!site.torn && since >= 0) ripShoji(c);
  if (site.afterLanding && age >= site.land + 0.1) {
    const resume = site.afterLanding;
    site.afterLanding = null;
    act(c, 'wait', 0.1);
    return resume();
  }
  if (age + site.shuffle >= c.timer) {
    if (site.action === 'punch' && seekShoji(c, 'punch', null, true)) return;
    act(c, 'wait', 1.45);
  }
}

function shojiFrame(c, age) {
  const site = c.clawSite;
  age -= site.shuffle;
  const jump = site.action === 'jump', climb = site.action === 'climb';
  const after = age - site.hit, down = age - site.land;
  const weight = restPulse(age, jump ? 0.35 : 0.12, jump ? 0.68 : 0.49, site.hit + 0.04, site.land);
  const crouch = jump ? restPulse(age, 0.09, 0.31, 0.35, 0.51) : 0;
  const rock = climb ? sin((age - 0.43) * TAU / 0.78) * weight * c.clawFirst : 0;
  const startle = restPulse(after, 0.02, 0.12, 0.19, 0.4);
  const land = jump || climb ? restPulse(down, -0.038, 0.066, 0.095, 0.33) : 0;
  return { site, jump, climb, weight, age, after, down, rock, crouch, land, startle, upright: true, beat: 0 };
}

function shojiBody(c, f, rear, chest) {
  const { weight, rock, startle, crouch, land, climb } = f;
  const reach = localFoot(c, f.site.center).z;
  // Bring the hips under the spine while rising. The first landing load
  // is on the rear legs, followed by a dip of the shoulders.
  const hanging = climb ? sm(0, 0.11, c.p.y) : 0;
  rear.y += 0.016 * weight - 0.063 * hanging - 0.086 * crouch - 0.066 * land;
  rear.z += 0.072 * weight + (reach - 0.203) * hanging - 0.035 * crouch;
  rear.x -= 0.009 * rock;
  chest.x += 0.018 * rock;
  chest.y += 0.155 * weight + 0.022 * hanging - 0.097 * crouch - 0.057 * land - 0.012 * abs(rock);
  chest.z += (reach - 0.32) * weight - 0.029 * startle - 0.041 * crouch;
}

function shojiPaw(c, f, s, root, mid, ankle, toe, pawQ) {
  const first = c.clawFirst === s;
  const { jump, climb, age, after, site } = f;
  const lift = jump ? 0.36 : first ? 0.13 : 0.21;
  const touch = jump ? site.hit - (first ? 0.036 : 0) : climb ? (first ? 0.48 : 0.6) : first ? 0.54 : 0.46;
  const reach = restPulse(age, lift, touch, site.hit + (first ? 0.08 : 0.13), site.land + (first ? 0.08 : 0.025));
  const pad = localFoot(c, site.center);
  // The leading paw strikes the centre while the other braces beside it.
  const hook = climb ? hump((age - (first ? 0.92 : 0.57)) / 0.38) : 0;
  pad.x += s * (first ? 0.024 : 0.067);
  pad.y = (site.center.y - c.p.y) / c.size;
  if (jump) pad.y = min(0.47, pad.y);
  if (climb) {
    const grip = first ? sm(0.88, 1.27, age) : sm(0.53, 0.89, age) * 0.6;
    pad.y = 0.432 + (site.rise * grip - c.p.y) / c.size + 0.032 * hook;
  }
  pad.y -= (first ? 0 : 0.064) + 0.085 * sm(0, 0.15, after);
  pad.z += (first ? -0.014 + 0.043 * sm(-0.03, 0.05, after) : -0.022) - 0.044 * hook;
  const fold = hump(reach);
  root.z += 0.028 * reach;
  root.y += 0.018 * reach;
  ankle.sub(toe);
  toe.lerp(pad, reach);
  toe.y += 0.043 * fold;
  toe.z -= 0.042 * fold;
  ankle.lerp(V(0, -0.014, -0.036), reach).add(toe);
  mid.lerp(joint(root, ankle, 0.102, 0.091, -1, s, 1.3), sm(0, 0.23, reach));
  pawQ.slerp(rot(-PI / 2 - 0.38 * fold), reach);
}

function shojiHind(c, f, s, toe, pawQ) {
  if (c.p.y <= 0) return;
  const airborne = sm(0, 0.105, c.p.y);
  const pedal = f.climb ? 0.5 + 0.5 * s * sin(15 * f.age) : 0.36;
  const brace = f.climb ? localFoot(c, f.site.center).z - 0.041 - 0.089 * (1 - pedal) : -0.168;
  toe.lerp(V(s * 0.053, 0.04 + 0.087 * pedal, brace), airborne);
  pawQ.slerp(rot(f.climb ? -0.77 : 0.92), airborne);
}

function shojiStep(f, front, s, foot) {
  const { shift, shuffle } = f.site;
  const u = 1 + f.age / shuffle;
  const start = (s * shift.x > 0 ? 0 : 0.22) + (front ? 0 : 0.065);
  const stride = sm(start, start + 0.215, u) + sm(start + 0.5, start + 0.715, u);
  foot.addScaledVector(shift, stride * 0.5 - sm(0, 1, u));
  foot.y += 0.039 * abs(sin(stride * PI));
}
