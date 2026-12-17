// A split indigo curtain for the existing passage. Its pole sits on the
// room side of the jamb, slightly forward of the usual flap hinge.
function norenFabric() {
  const dye = texture(384, (g, n) => {
    g.fillStyle = '#253d62';
    g.fillRect(0, 0, n, n);
    g.fillStyle = g.strokeStyle = '#fff0cd';
    for (const y of [19, 336, 347]) g.fillRect(0, y, n, y === 336 ? 6 : 2);
    g.translate(n / 2, 188);
    g.scale(1, 0.49);
    g.beginPath();
    g.arc(0, 0, 112, 0, TAU);
    g.lineWidth = 7;
    g.stroke();
    function print(x, y, w, h, angle) {
      g.beginPath();
      g.ellipse(x, y, w, h, angle, 0, TAU);
      g.fill();
    }
    for (const s of [-1, 1]) {
      print(s * 22, 39, 35, 29, 0.3 * s);
      print(s * 62, -19, 17, 25, 0.46 * s);
      print(s * 23, -52, 17, 25, 0.15 * s);
    }
    print(0, 23, 35, 31, 0);
    grain(g, n, finishRandom(), 24);
  });
  return mat(0xffffff, { map: dye, side: T.DoubleSide, bumpMap: linen, bumpScale: 0.001 });
}

const noren = group(flapFrame, 0, flapH + 0.016, 0.121);
const curtainLeaves = [];
const curtainCols = 16, curtainRows = 16;
function hangNoren() {
  const fabric = norenFabric(), loops = cloth(0x253d62);
  cyl(noren, cedar, 0, 0.042, 0, 0.012, 0.012, 0.61, 16).rotation.z = PI / 2;
  for (const side of [-1, 1]) {
    box(noren, cedar, side * 0.253, 0.042, -0.024, 0.034, 0.048, 0.066, 0.006);
    for (const x of [0.035, 0.114, 0.193])
      box(noren, loops, x * side, 0.025, 0, 0.039, 0.062, 0.026, 0.009);
    const geo = new T.PlaneGeometry(1, 1, curtainCols, curtainRows);
    geo.attributes.position.setUsage(T.DynamicDrawUsage);
    geo.attributes.normal.setUsage(T.DynamicDrawUsage);
    const leaf = mesh(noren, geo, fabric, 0, 0, 0);
    curtainLeaves.push({ side, geo, sway: 0, velocity: 0, part: 0 });
    leaf.frustumCulled = false;
  }
}

// The pole pins the top edge. Fold the free edges to either side of the
// cat's shoulders, lifting the hem as the cloth travels out of plane.
function drapeNoren({ side, geo, sway, part }) {
  const pos = geo.attributes.position;
  for (let row = 0; row <= curtainRows; row++) {
    const v = row / curtainRows;
    for (let col = 0; col <= curtainCols; col++) {
      const u = side > 0 ? col / curtainCols : 1 - col / curtainCols;
      const fold = sin(TAU * (2.5 * u + 0.08 * side * v)) * (0.007 + part * 0.013 * v);
      const dx = 0.085 * part * (1 - u) * sm(0, 0.46, v);
      const dz = 0.105 * sway * (1 - u * u) * sm(0, 0.85, v);
      const drop = sqrt(max(0, (0.445 * v) ** 2 - dx * dx - dz * dz));
      pos.setXYZ(row * (curtainCols + 1) + col, side * (0.004 + 0.232 * u + dx), -drop, dz + fold);
    }
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

function moveNoren(dt) {
  let push = 0, spread = 0;
  if (passenger) {
    const direction = passenger.mode === 'enter' ? 1 : -1;
    const distance = (passenger.p.x - flapFrame.position.x - noren.position.z) * direction / passenger.size;
    push = direction * sm(-0.33, -0.14, distance) * sm(0.48, 0.16, distance);
    // Let the panels fall back against the flanks, leaving a narrow slit
    // for the tail until its tip has followed the cat through.
    const width = 0.7 * sm(0.4, 0.16, distance) + 0.3 * sm(0.61, 0.44, distance);
    spread = passenger.size * sm(-0.28, -0.08, distance) * width;
  }
  for (const leaf of curtainLeaves) {
    if (dt && !push && !spread && !leaf.sway && !leaf.part && !leaf.velocity) continue;
    // Slightly different settling rates let the two hems swing independently.
    if (!dt || (push && abs(push) >= abs(leaf.sway))) {
      leaf.sway = push;
      leaf.velocity = 0;
    } else {
      leaf.velocity -= ((85 + leaf.side * 9) * leaf.sway + 7 * leaf.velocity) * dt;
      leaf.sway += leaf.velocity * dt;
      if (abs(leaf.sway) + abs(leaf.velocity) < 0.004) leaf.sway = leaf.velocity = 0;
    }
    leaf.part = dt ? max(spread, damp(leaf.part, spread, 12 + leaf.side, dt)) : spread;
    if (leaf.part < 0.001) leaf.part = 0;
    drapeNoren(leaf);
  }
}

function dressCatDoor(japanese) {
  if (noren.visible === japanese) return;
  setDecor(catFlap, !japanese);
  setDecor(flapPaw, !japanese);
  setDecor(noren, japanese);
  if (!japanese) return;
  if (!curtainLeaves.length) hangNoren();
  moveNoren(0);
}
setDecor(noren, false);
