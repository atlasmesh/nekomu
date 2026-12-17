// Walkable patches overlap at the mouths of the passages. The limits describe
// the cat's centre, including room to turn, not the edges of the floor mesh.
let walkAreas = [], bends = [];
function mapFloor() {
  // Only the original, unedited room uses these hand-tuned passages.
  // layoutFloor builds the other floor plans from the furniture footprints.
  const { walk } = roomSizes.standard;
  const patch = (left, right, back, front, reach) => walkAreas.push({ left, right, back, front, reach });
  const turn = (x, z) => bends.push(V(x, 0, z));
  const [windowBox, sideBox, frontBox] = dens.map((d) => d.center);
  const sofaLeft = sofaGroup.position.x - 1.081 - 0.28;
  const sofaFront = sofaGroup.position.z + 0.459 + 0.23;
  const stepEdge = wallSteps[0].top.x + 0.19 + 0.28;
  const bedBack = bed.position.z - 0.364 - 0.245;
  const bedRight = bed.position.x + 0.433 + 0.25;
  const towerEdge = tower.position.x - 0.305 - 0.255;
  const towerFront = tower.position.z + 0.735 + 0.22;
  const plantEdge = towerPlant.position.x - 0.162 * towerPlant.scale.x - 0.245;
  const sideEdge = sideBox.x - 0.238 - 0.25;
  const boxFront = frontBox.z - 0.238 - 0.24;

  patch(stepEdge, sideEdge, sofaFront, bedBack);
  patch(bedRight, towerEdge, sideBox.z + 0.30 + 0.21, boxFront);
  patch(bedRight, frontBox.x - 0.53, boxFront, shelfSpots[0].shelf.position.z - shelfDepth / 2 - 0.27);
  turn(bedRight + 0.12, bedBack - 0.12);

  // Cat flap, pot, and the two strips of open floor beside the window carton.
  const pot = windowPlant.position, potRadius = 0.162 * windowPlant.scale.x + 0.24;
  const sill = pot.z + potRadius;
  patch(stepEdge, sofaLeft, sill, 0);
  patch(-2.94, sofaLeft, sill, -0.10);
  patch(-2.94, pot.x - potRadius, -2.41, -0.10);
  patch(pot.x + potRadius, windowBox.x - 0.49, walk.back, sill);
  patch(pot.x + potRadius, windowBox.x - 0.49, pane.z + 0.29, walk.back, 'glass');
  patch(windowBox.x + 0.53, sofaLeft, walk.back, sill);
  turn(stepEdge + 0.11, -0.23);
  turn(pot.x - potRadius - 0.12, sill + 0.12);
  turn(windowStand.x, sill + 0.15);
  turn(sofaLeft - 0.14, sill + 0.15);
  turn(sofaLeft - 0.12, sofaFront + 0.12);

  // The wall side of the bed has a narrow entrance below the lowest step.
  const bedLeft = bed.position.x - 0.433 - 0.20;
  const bedFront = bed.position.z + 0.364 + 0.22;
  patch(-2.99, bedRight, 0.78, bedBack);
  patch(-2.99, bedLeft, 0.78, walk.front);
  patch(-2.99, litterBox.center.x - 0.49, bedFront, walk.front);
  turn(stepEdge + 0.11, 0.90);
  turn(-2.95, 0.90);
  turn(-2.95, bedFront + 0.11);

  // Walk along the front of the sofa past the rotated carton. The other
  // wall passage is between the cat tree and the pot, by the scratching site.
  const slot = sideBox.z - 0.30 - 0.18;
  patch(sideEdge, walk.right, sofaFront, slot);
  turn(sideEdge - 0.14, (sofaFront + slot) / 2);
  turn(sideEdge - 0.11, -0.16);
  const plantBack = towerPlant.position.z - 0.162 * towerPlant.scale.x - 0.24;
  patch(towerEdge, walk.right, towerFront, plantBack);
  patch(walk.right, walk.right + 0.1, towerFront, plantBack, 'wall');
  patch(frontBox.x + 0.51, plantEdge, towerFront, walk.front);
  turn(towerEdge - 0.13, towerFront + 0.13);
  turn(2.39, towerFront + 0.13);
  patch(towerEdge, 2.51, -0.08, 0.4, 'post');
  turn(towerEdge - 0.12, 0.16);
}
mapFloor();

const inWallGap = (p) => p.x > tower.position.x - 0.305 && p.z > tower.position.z + 0.735;
function insidePatch(p, a) {
  return p.x >= a.left && p.x <= a.right && p.z >= a.back && p.z <= a.front;
}
function within(p, c) {
  const reach = c?.mode === 'windowWalk' ? 'glass' : c?.mode === 'clawWalk' ? c.clawSite.kind : null;
  let best = Infinity, x, z;
  for (const a of walkAreas) {
    // The last few centimetres are for reaching the glass, wall or post.
    // Allow the way back out even if that action was interrupted.
    if (a.reach && a.reach !== reach) {
      // A pivot or a neighbour can already have moved c.p this frame.
      if (!c) continue;
      const leaving = a.reach === 'glass'
        ? c.pz < a.front && c.px >= a.left && c.px <= a.right
        : c.px > a.left && c.pz >= a.back && c.pz <= a.front;
      if (!leaving) continue;
    }
    const u = cl(p.x, a.left, a.right), v = cl(p.z, a.back, a.front);
    const d = (u - p.x) ** 2 + (v - p.z) ** 2;
    if (d === 0) return p;
    if (d < best) {
      best = d;
      x = u;
      z = v;
    }
  }
  p.x = x;
  p.z = z;
  return p;
}
function valid(p) {
  return p.distanceToSquared(within(p.clone())) < 0.00001;
}

// Clip the line to each floor patch. Only connected intervals count,
// so a short diagonal cannot cut through a piece of furniture.
function straightWalk(p, q) {
  const dx = q.x - p.x, dz = q.z - p.z;
  if (insidePatch(p, walkAreas[0]) && insidePatch(q, walkAreas[0])) return true;
  let end = 0;
  while (end < 1 - 1e-8) {
    const last = end;
    for (const a of walkAreas) {
      if (!dx && (p.x < a.left || p.x > a.right)) continue;
      if (!dz && (p.z < a.back || p.z > a.front)) continue;
      const from = max(dx ? ((dx > 0 ? a.left : a.right) - p.x) / dx : 0,
                       dz ? ((dz > 0 ? a.back : a.front) - p.z) / dz : 0);
      if (from > end + 1e-8) continue;
      const to = min(dx ? ((dx > 0 ? a.right : a.left) - p.x) / dx : 1,
                     dz ? ((dz > 0 ? a.front : a.back) - p.z) / dz : 1);
      if (to >= from) end = max(end, to);
      if (end >= 1) return true;
    }
    if (last === end) return false;
  }
  return true;
}

// Only the two end points move. Precompute the shortest distances between
// turns once, then skip the remaining turns as soon as the goal is visible.
function measureBends() {
  const distances = bends.map((p) => bends.map((q) => straightWalk(p, q) ? range(p, q) : Infinity));
  for (let i = 0; i < bends.length; i++)
    for (const row of distances) {
      for (let j = 0; j < row.length; j++) row[j] = min(row[j], row[i] + distances[i][j]);
    }
  return distances;
}
let bendDistances = measureBends();
const originalFloor = { areas: walkAreas, turns: bends, distances: bendDistances };
function floorRoute(p, q) {
  if (straightWalk(p, q)) return { next: q, distance: range(p, q) };
  let distance = Infinity, next = q;
  const finish = bends.map((b) => straightWalk(b, q) ? range(b, q) : Infinity);
  for (let i = 0; i < bends.length; i++) {
    const a = bends[i];
    if (!straightWalk(p, a)) continue;
    const start = range(p, a);
    if (start < 1e-6) continue;
    for (let j = 0; j < bends.length; j++) {
      const d = start + bendDistances[i][j] + finish[j];
      if (d < distance) {
        next = a;
        distance = d;
      }
    }
  }
  return { next, distance: Number.isFinite(distance) ? distance : range(p, q) };
}
function steer(p, q) {
  return floorRoute(p, q).next;
}
