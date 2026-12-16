// The editor borrows the room's renderer while the simulation is paused.
// Only transforms in this preview change until the user saves the layout.
const layoutEditor = $('layoutEditor');
const planInput = $('planInput');
let draftLayout, draftPlan, chosenPiece, movingPiece, planPreview;
const moveHistory = [];
const pieceSymbols = {
  sofa: 'M4 12V8q0-3 3-3h10q3 0 3 3v4M5 20v-2m14 2v-2M2 11h4v3h12v-3h4v7H2Z',
  bed: 'M2 13a10 7 0 1 1 20 0 10 7 0 1 1-20 0M6 13a6 4 0 1 0 12 0 6 4 0 1 0-12 0',
  tower: 'M3 21h18M6 21v-7m6 7V9m6 12V4M3 14h6m0-5h6m0-5h6',
  shelf: 'M3 21V4h18v17M3 12h18M3 19h18M7 6v6m3-5v5m4-6 2 6m-3 2v5m4-4v4',
  box: 'M4 11v8l8 3 8-3v-8M4 8l8 3 8-3-8-4ZM12 11v11M4 8l-2 4 8 3 2-4 2 4 8-3-2-4',
  tray: 'M2 9h20l-2 10H4ZM5 13h14M7 5h.1M16 5h.1m-5-2h.1',
  plant: 'M6 13h12l-2 8H8ZM12 13C12 7 7 4 3 5q0 6 9 8Zm0 0Q11 3 21 3q-1 9-9 10Z',
  work: 'M4 16V5h16v11M4 16h16l2 4H2ZM10 18h4',
  rug: 'M2 12a10 8 0 1 1 20 0 10 8 0 1 1-20 0M5 12a7 5 0 1 0 14 0 7 5 0 1 0-14 0',
};
for (const { id, name } of roomPieces) {
  const button = document.createElement('button');
  const symbol = id.startsWith('box') ? 'box' : id === 'fern' || id === 'tree' ? 'plant' : id;
  button.dataset.piece = id;
  button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + pieceSymbols[symbol] + '"/></svg>';
  button.append(name);
  button.onclick = () => pickPiece(id);
  $('pieceList').append(button);
  $('pieceSelect').add(new Option(name, id));
}
function buildPlanPreview() {
  const model = new T.Scene();
  const light = new T.DirectionalLight(0xfff5e8, 2.1);
  light.position.set(-3, 7, -2);
  model.add(light, new T.HemisphereLight(0xfffbf6, 0xffd8ae, 1.8));
  const overhead = new T.OrthographicCamera(-3.3, 3.3, 2.8, -2.8, 0.01, 12);
  overhead.position.set(0, 8, 0);
  overhead.up.set(0, 0, -1);
  overhead.lookAt(0, 0, 0);
  // Share buffers and materials, leaving owners, damage and animation data
  // on the live objects. A hidden cutaway wall doesn't hide a plan item.
  function copy(object) {
    const node = object.isMesh ? new T.Mesh(object.geometry, object.material) : new T.Group();
    node.position.copy(object.position);
    node.quaternion.copy(object.quaternion);
    node.scale.copy(object.scale);
    for (const child of object.children) if (child.visible) node.add(copy(child));
    return node;
  }
  model.add(copy(floor), copy(wallShelves));
  const pieces = roomPieces.map((piece) => {
    const node = copy(piece.group);
    model.add(node);
    return { piece, node };
  });
  return { model, overhead, pieces };
}
function setPlanPoint(el, x, z) {
  el.style.left = (x / 6.6 + 0.5) * 100 + '%';
  el.style.top = (z / 5.6 + 0.5) * 100 + '%';
}
function drawPlan() {
  if (!layoutEditor.open) return;
  const { model, overhead, pieces } = planPreview;
  for (const { piece, node } of pieces) {
    const [x, z, turns] = draftLayout[piece.id];
    node.position.x = x;
    node.position.z = z;
    node.rotation.y = piece.angle - turns * PI / 2;
  }
  renderer.render(model, overhead);
}
function sizePlan() {
  if (!layoutEditor.open) return;
  renderer.setPixelRatio(min(2, devicePixelRatio));
  renderer.setSize(planInput.clientWidth, planInput.clientHeight, false);
  drawPlan();
}
function refreshPlan() {
  draftPlan = inspectLayout(draftLayout);
  const { id, name } = chosenPiece;
  $('pieceTitle').textContent = name;
  $('pieceSelect').value = id;
  for (const b of $('pieceList').children) b.setAttribute('aria-pressed', b.dataset.piece === id);
  $('turnPiece').disabled = id === 'rug';
  $('undoMove').disabled = !moveHistory.length;
  $('resetRoom').disabled = draftPlan.stock === true;
  $('saveRoom').disabled = !!draftPlan.error;
  $('layoutMessage').textContent = draftPlan.error || layoutReadError || tr('このブラウザに配置を保存します。');
  $('layoutMessage').classList.toggle('invalid', !!draftPlan.error || !!layoutReadError);
  const [x, z] = draftLayout[id], rect = furnitureRect(chosenPiece, draftLayout[id]);
  const frame = $('pieceFrame');
  setPlanPoint(frame, x, z);
  frame.style.width = (rect.right - rect.left) / 6.6 * 100 + '%';
  frame.style.height = (rect.front - rect.back) / 5.6 * 100 + '%';
  frame.classList.toggle('invalid', !!draftPlan.error);
  frame.classList.toggle('round', ['bed', 'fern', 'tree', 'rug'].includes(id));
  const feet = $('planFeet');
  feet.replaceChildren();
  if (draftPlan.anchors) {
    const targets = { bed: [bedSpot], sofa: spots, tower: platforms, shelf: shelfSpots, tray: [litterBox],
      box0: [dens[0]], box1: [dens[1]], box2: [dens[2]] };
    for (const spot of targets[id] || []) {
      const base = draftPlan.anchors.get(spot.base);
      const circle = document.createElement('i');
      setPlanPoint(circle, base.x, base.z);
      feet.append(circle);
    }
  }
  if (!planPreview.pending) planPreview.pending = requestAnimationFrame(() => {
    if (planPreview) { planPreview.pending = 0; drawPlan(); }
  });
}
function pickPiece(id) {
  chosenPiece = roomPieces.find((f) => f.id === id);
  refreshPlan();
}
function rememberMove() {
  moveHistory.push({ data: draftLayout, id: chosenPiece.id });
  if (moveHistory.length > 80) moveHistory.shift();
}
function changePiece(x, z, turn) {
  const { id } = chosenPiece;
  const rect = furnitureRect(chosenPiece, [0, 0, turn]);
  const snap = (n, limit) => cl(Math.round(n * 100), -Math.floor(limit * 100), Math.floor(limit * 100)) / 100;
  const value = [snap(x, 3.29 - rect.right), snap(z, 2.79 - rect.front), turn];
  if (value.every((v, i) => v === draftLayout[id][i])) return;
  if (!movingPiece?.changed) rememberMove();
  if (movingPiece) movingPiece.changed = true;
  draftLayout = { ...draftLayout, [id]: value };
  refreshPlan();
}
function planPoint(e) {
  const b = planInput.getBoundingClientRect();
  return V(((e.clientX - b.left) / b.width - 0.5) * 6.6, 0, ((e.clientY - b.top) / b.height - 0.5) * 5.6);
}
planInput.onpointerdown = (e) => {
  if (movingPiece || e.button !== 0) return;
  planInput.focus({ preventScroll: true });
  const point = planPoint(e);
  const hits = roomPieces.filter((f) => f.id !== 'rug' && insidePatch(point, furnitureRect(f, draftLayout[f.id], 0.04)));
  const hit = hits.includes(chosenPiece) ? chosenPiece : hits[0];
  if (hit) pickPiece(hit.id);
  const [x, z] = draftLayout[chosenPiece.id];
  const grip = hit || (chosenPiece.id === 'rug' && hypot(point.x - x, point.z - z) < chosenPiece.w);
  movingPiece = { pointer: e.pointerId, grip, dx: grip ? point.x - x : 0, dz: grip ? point.z - z : 0,
    start: point, changed: false };
  planInput.setPointerCapture(e.pointerId);
};
function dragPiece(e, end) {
  const m = movingPiece;
  if (m?.pointer !== e.pointerId) return;
  const p = planPoint(e);
  if (m.changed || range(p, m.start) > 0.025 || (end && !m.grip))
    changePiece(p.x - m.dx, p.z - m.dz, draftLayout[chosenPiece.id][2]);
  if (end) movingPiece = null;
}
planInput.onpointermove = (e) => dragPiece(e, false);
planInput.onpointerup = (e) => dragPiece(e, true);
planInput.onlostpointercapture = (e) => {
  if (movingPiece?.pointer === e.pointerId) movingPiece = null;
};
$('pieceSelect').onchange = (e) => pickPiece(e.target.value);
$('turnPiece').onclick = () => {
  const [x, z, r] = draftLayout[chosenPiece.id];
  changePiece(x, z, (r + 1) % 4);
};
$('undoMove').onclick = () => {
  if (!moveHistory.length) return;
  const prior = moveHistory.pop();
  draftLayout = prior.data;
  pickPiece(prior.id);
};
$('resetRoom').onclick = () => {
  rememberMove();
  draftLayout = initialLayout;
  refreshPlan();
};
layoutEditor.onkeydown = (e) => {
  if (e.target === $('pieceSelect') || movingPiece) return;
  const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (v) {
    e.preventDefault();
    const [x, z, r] = draftLayout[chosenPiece.id], step = e.shiftKey ? 0.2 : 0.05;
    changePiece(x + v[0] * step, z + v[1] * step, r);
  } else if (e.code === 'KeyR' && !e.repeat) $('turnPiece').click();
  else if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
    e.preventDefault();
    $('undoMove').click();
  }
};
$('decorate').onclick = () => {
  if (planPreview) return;
  closeExtras();
  keys.clear();
  touches.clear();
  drag = null;
  movingPiece = null;
  moveHistory.length = 0;
  draftLayout = homeLayout;
  planPreview = buildPlanPreview();
  planInput.before(canvas);
  layoutEditor.showModal();
  pickPiece('bed');
  sizePlan();
};
$('cancelRoom').onclick = () => layoutEditor.close();
$('saveRoom').onclick = () => {
  if (draftPlan.error) return;
  if (JSON.stringify(draftLayout) !== JSON.stringify(homeLayout)) {
    const error = saveLayout(draftLayout, draftPlan);
    if (error) {
      $('layoutMessage').textContent = error;
      $('layoutMessage').classList.add('invalid');
      return;
    }
    notify(layoutReadError || tr('模様替えをしました'));
  }
  layoutEditor.close();
};
layoutEditor.onclose = () => {
  cancelAnimationFrame(planPreview.pending);
  planPreview = null;
  document.body.prepend(canvas);
  resize();
  view(1);
  status();
  renderer.render(scene, camera);
};
new ResizeObserver(sizePlan).observe(planInput);
