// Metres in the original room's coordinate system. The hall and window
// stay put, so changing size never moves a cat partway through the flap.
const hallX = -3.3, backZ = -2.8;
const pane = { left: -2.58, right: 0.58, bottom: 0.134, top: 2.46, z: backZ - 0.04 };
const paneX = (pane.left + pane.right) / 2, paneW = pane.right - pane.left, paneH = pane.top - pane.bottom;
const windowStand = V(-0.95, 0, -1.27);
const doorZ = -1.94, flapW = 0.21, flapH = 0.48;
const hallEntry = { z: 1.28, half: 0.438 };
const landing = V(-2.26, 0, -1.50);
const queueSpots = [landing, V(-1.62, 0, -1.21), V(-1.08, 0, -0.78)];
const stepPositions = [
  V(-3.11, 0.45, 0.36), V(-3.12, 0.9, -0.07),
  V(-3.11, 1.36, -0.53), V(-3.105, 1.51, -1.0),
];
const fixedSpace = [
  { name: '猫ドア', left: hallX, right: -2.12, back: doorZ - 0.29, front: -1.32 },
  { name: '玄関', left: hallX, right: -2.72, back: 0.81, front: 1.77 },
  { name: '壁の階段', left: hallX, right: -2.91, back: -1.19, front: 0.54 },
];
const stepBlock = { left: hallX, right: -2.66, back: -0.07, front: 0.77, id: 'wall' };
const wallClawZ = 1.35;
function roomBounds(id, name, right, front) {
  return {
    id, name, left: hallX, back: backZ, right, front,
    width: right - hallX, depth: front - backZ,
    get travelScale() { return this.width / roomSizes.standard.width; },
    x: (right + hallX) / 2, z: (front + backZ) / 2,
    walk: { left: hallX + 0.315, right: right - 0.36, back: backZ + 0.42, front: front - 0.37 },
  };
}
const roomSizes = {
  standard: roomBounds('standard', '標準', 3.3, 2.8),
  wide: roomBounds('wide', '広め', 6.3, 5.2),
};
let roomSize = roomSizes.standard;
