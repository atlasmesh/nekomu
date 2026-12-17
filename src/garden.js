// An enclosed courtyard. The hall and window belong to the house. The
// engawa and lawn meet flush, so every saved approach and step still fits.
const deckEdge = backZ + 1.77;
function onLawn(p) {
  return roomFinish === 'garden' && p.z > deckEdge;
}
function drawLawn(g, n, size, random, colors) {
  const edge = Math.round(n * (deckEdge - size.back) / size.depth);
  const unit = n / size.width;
  const grass = g.createLinearGradient(0, edge, 0, n);
  grass.addColorStop(0, colors[0]);
  grass.addColorStop(0.18, colors[1]);
  grass.addColorStop(1, colors[2]);
  g.fillStyle = grass;
  g.fillRect(0, 0, n, n);
  for (let i = 0; i < 210; i++) {
    const x = random() * n, y = random() * n, r = unit * (0.2 + random() * 0.73);
    const patch = g.createRadialGradient(x, y, 0, x, y, r);
    patch.addColorStop(0, i % 2 ? '#405b2744' : '#ffe57c51');
    patch.addColorStop(1, '#949f3d00');
    g.fillStyle = patch;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (const color of ['#325e2e5c', '#618a3a91', '#cadd7182', '#efe7908c']) {
    g.strokeStyle = color;
    g.lineWidth = 1.6;
    for (let batch = 0; batch < 38; batch++) {
      g.beginPath();
      for (let i = 0; i < 950; i++) {
        const x = n * random(), y = edge + (n - edge) * random();
        g.moveTo(x, y);
        g.lineTo(x + random() * 7 - 3.5, y - 2 - random() * 5);
      }
      g.stroke();
    }
  }
  // Flat stepping stones curve away from the veranda.
  const count = Math.round((size.front - deckEdge) / 0.52);
  for (let i = 0; i < count; i++) {
    g.save();
    g.translate(unit * (1.35 + 0.66 * sin(i * 0.52) + 0.11 * (i % 2)), edge + (i + 0.54) / count * (n - edge));
    g.rotate(random() * 0.8 - 0.4);
    g.beginPath();
    for (let j = 0; j < 9; j++) {
      const radius = unit * (0.19 + random() * 0.078);
      g.lineTo(radius * cos(TAU * j / 9), radius * sin(TAU * j / 9) * 0.72);
    }
    g.closePath();
    g.strokeStyle = '#546135';
    g.lineWidth = 6;
    g.stroke();
    g.fillStyle = i % 2 ? '#b6ae94' : '#a59d8a';
    g.fill();
    g.strokeStyle = '#d1cbb5';
    g.lineWidth = 2;
    g.stroke();
    g.restore();
  }
  g.fillStyle = '#613f29';
  g.fillRect(0, 0, n, edge);
  const boards = Math.round(size.width / 0.15);
  for (let i = 0; i < boards; i++) {
    const x = i * n / boards, w = n / boards - 2;
    g.fillStyle = ['#aa7249','#b5784a','#bd8657','#b87f51'][Math.floor(random() * 4)];
    g.fillRect(x, 0, w, edge - 8);
    for (let j = 0; j < 36; j++) {
      g.fillStyle = j % 2 ? '#5428051a' : '#fff0ac22';
      g.fillRect(x + random() * w, random() * edge, random() * 2, edge * random() * 0.58);
    }
    g.fillStyle = '#523a2c';
    g.fillRect(x + w / 2, edge - 20, 3, 3);
  }
  const shade = g.createLinearGradient(0, 0, 0, edge);
  shade.addColorStop(0, '#2f1b1970');
  shade.addColorStop(0.78, '#5034282e');
  shade.addColorStop(1, '#50342800');
  g.fillStyle = shade;
  g.fillRect(0, 0, n, edge);
  grain(g, n, random, 30);
}

// A low stone border stays visible when the near fence is cut away.
// Batch all the leaves and flower heads, keeping them outside the walk area.
function gardenBorder(base, length, random) {
  box(base, 0x827969, 0, 0.055, 0, length, 0.11, 0.18, 0.025);
  const bunches = Math.floor(length / 0.30);
  const leaves = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5),
    mat(0xffffff), bunches * 32);
  leaves.receiveShadow = true;
  const sprig = new T.Object3D();
  let count = 0;
  function plantPart(x, y, z, w, h, d, angle, tilt, color) {
    sprig.position.set(x, y, z);
    sprig.rotation.set(tilt, angle, 0, 'YXZ');
    sprig.scale.set(w, h, d);
    sprig.updateMatrix();
    leaves.setMatrixAt(count, sprig.matrix);
    leaves.setColorAt(count++, C(color));
  }
  for (let i = 0; i < bunches; i++) {
    const x = (i + 0.5) * length / bunches - length / 2;
    const height = 0.12 + random() * 0.18;
    for (let j = 0; j < 14; j++) {
      const a = j * 2.40, d = random() * 0.1;
      plantPart(x + d * sin(a), 0.08 + height * random() * 0.73, d * cos(a),
        0.054, 0.018, 0.13, a, -random() * 1.2, [0x4c733d,0x738f3d,0x92ae51,0x315e39][j % 4]);
    }
    if (i % 3 === 0) continue;
    const color = [0xf2b2aa, 0xf5d59b, 0xa7afe4, 0xf4e8ce][i % 4];
    for (let j = 0; j < 16; j++) {
      const a = j * 2.4, d = sqrt(j / 16) * 0.08;
      plantPart(x + d * sin(a), height + 0.116 - d * 0.72, d * cos(a),
        0.032, 0.026, 0.032, a, 0, color);
    }
  }
  leaves.count = count;
  base.add(leaves);
}
function makeGarden(size) {
  const random = finishRandom();
  const veranda = group(room, size.x, 0, backZ);
  // Show the leading edge of the roof, leaving the view down onto the deck open.
  box(veranda, walnut, 0, 2.76, 0.24, size.width + 0.12, 0.16, 0.56);
  const tiles = mat(0x485455);
  box(veranda, tiles, 0, 2.91, 0.27, size.width + 0.16, 0.11, 0.71).rotation.x = 0.16;
  for (let x = -size.width / 2; x < size.width / 2; x += 0.29) {
    const tile = cyl(veranda, tiles, x, 2.94, 0.27, 0.056, 0.056, 0.73, 10);
    tile.rotation.x = PI / 2 + 0.16;
  }
  const rail = mat(0x8e6344, { map: oakTex });
  const borderGroup = group(room, size.x, 0, size.z);
  const panels = [veranda, borderGroup];
  for (const side of [true, false]) {
    const length = side ? size.depth : size.width;
    const x = side ? size.right : size.x, z = side ? size.z : size.front;
    const fence = group(room, x, 0, z);
    const base = group(borderGroup, x - size.x, 0, z - size.z);
    if (side) fence.rotation.y = base.rotation.y = -PI / 2;
    panels.push(fence);
    const bays = Math.ceil(length / 1.55);
    for (let i = 0; i <= bays; i++) {
      box(fence, walnut, (i / bays - 0.5) * length, 0.63, side ? 0.045 : -0.045, 0.107, 1.26, 0.11, 0.013);
    }
    for (let i = 0; i < 8; i++)
      box(fence, rail, 0, 0.14 + i * 0.14, side ? -0.024 : 0.024, length, 0.131, 0.048, 0.004);
    box(fence, walnut, 0, 1.22, 0, length + 0.12, 0.073, 0.153, 0.015);
    gardenBorder(base, length, random);
  }
  return panels;
}
const gardens = new Map();
function showGarden(active) {
  if (active && !gardens.has(roomSize)) gardens.set(roomSize, makeGarden(roomSize));
  for (const [size, parts] of gardens)
    for (const o of parts) setDecor(o, active && size === roomSize);
  gardenRain.visible = false;
}

// Rain is drawn only over open grass. Every drop uses the weather clock,
// so pausing the simulation also freezes the shower.
const rainGeometry = new T.BufferGeometry();
const rainScatter = Float32Array.from({ length: 4000 }, finishRandom());
const rainLines = new T.BufferAttribute(new Float32Array(1000 * 6), 3).setUsage(T.DynamicDrawUsage);
rainGeometry.setAttribute('position', rainLines);
const gardenRain = new T.LineSegments(rainGeometry,
  new T.LineBasicMaterial({ color: 0xd4ebf7, transparent: true, depthWrite: false }));
gardenRain.frustumCulled = false;
gardenRain.visible = false;
gardenRain.userData.skip = true;
room.add(gardenRain);
function drawGardenRain(o) {
  gardenRain.visible = o.rain > 0.02;
  if (!gardenRain.visible) return;
  const size = roomSize, count = Math.floor(size.width * (size.front - deckEdge) * 15 * o.rain);
  gardenRain.material.opacity = (0.15 + 0.22 * o.rain) * (1 - 0.86 * o.darkLevel);
  for (let i = 0; i < count; i++) {
    const k = i * 4;
    const y = 3 * (1 - (rainScatter[k] + o.time * (1.6 + 0.8 * rainScatter[k + 1])) % 1);
    const x = size.left + rainScatter[k + 2] * (size.width - 0.25) + (3 - y) * 0.08;
    const z = deckEdge + rainScatter[k + 3] * (size.front - deckEdge);
    rainLines.setXYZ(i * 2, x, y, z);
    rainLines.setXYZ(i * 2 + 1, x + 0.012, max(0, y - 0.15), z);
  }
  rainGeometry.setDrawRange(0, count * 2);
  rainLines.needsUpdate = true;
}


// Compare open lawn spots to bask on, or covered spots on the engawa.
// Use the current floor plan so a moved sofa never becomes a refuge.
function gardenSpot(c, shelter) {
  const area = roomSize.walk;
  const start = shelter ? area.back + 0.06 : deckEdge + 0.32;
  const end = shelter ? deckEdge - 0.28 : area.front;
  let best = null, distance = Infinity;
  for (let z = end; z >= start; z -= shelter ? 0.32 : 0.55) {
    for (let x = area.left + 0.15; x < area.right; x += 0.44) {
      const q = V(x, 0, z), d = range(c.p, q);
      if (d >= distance || !valid(q) || !clear(q, 0.46, c)) continue;
      if (!shelter && !sunny(q)) continue;
      if (shelter && cats.some(o => o !== c && o.toCover && range(q, o.goal) < 0.48)) continue;
      best = q;
      distance = d;
    }
  }
  return best;
}
function seekCover(c) {
  if (!onLawn(c.p) || outside.rain < 0.13 || c.toCover || c.thunder || c.exit || !canChoose(c)) return false;
  if (!free(c) && c.mode !== 'roll') return false;
  if (t < (c.checkRainAt ?? 0)) return false;
  c.checkRainAt = t + 2;
  const q = gardenSpot(c, true);
  if (!q) return false;
  c.basking = c.followSun = c.toSun = c.warmSeek = c.prowl = false;
  go(c, q);
  c.toCover = true;
  return true;
}
