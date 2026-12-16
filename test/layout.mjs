import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { bundle } from '../scripts/bundle.mjs';

export async function checkLayout(browser) {
  const page = await browser.newPage({ offline: true, locale: 'ja-JP', hasTouch: true, viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const css = (await readFile(new URL('../src/style.css', import.meta.url), 'utf8')).replace(/^@import.*$/m, '');
  const script = await bundle('(' + setup.toString() + ')()');
  async function openRoom() {
    await page.goto(new URL('../src/index.html', import.meta.url).href);
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: script });
  }
  async function at(x, z) {
    const b = await page.locator('#planInput').boundingBox();
    return [b.x + b.width * (0.5 + x / 6.6), b.y + b.height * (0.5 + z / 5.6)];
  }
  async function save() {
    assert.equal(await page.isDisabled('#saveRoom'), false, await page.innerText('#layoutMessage'));
    await page.click('#saveRoom');
    await page.waitForSelector('body > #world');
  }
  try {
    await openRoom();
    await page.click('#decorate');
    await page.mouse.move(...await at(-2.28, 1.62));
    await page.mouse.down();
    await page.mouse.move(...await at(-0.4, 0.6), { steps: 5 });
    await page.mouse.up();
    await page.click('#turnPiece');
    await save();
    const result = await page.evaluate(() => window.layoutState());
    assert.ok(Math.abs(result.bed[0] + 0.4) < 0.025 && Math.abs(result.bed[1] - 0.6) < 0.025);
    assert.equal(result.bed[2], 1);
    assert.ok(result.attached && result.clear);
    await openRoom();
    assert.deepEqual(await page.evaluate(() => window.layoutState()), result);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap('#decorate');
    await page.selectOption('#pieceSelect', 'bed');
    await page.touchscreen.tap(...await at(-2.51, -1.92));
    assert.ok(await page.isDisabled('#saveRoom'));
    assert.match(await page.innerText('#layoutMessage'), /猫ドア/);
    await page.tap('#undoMove');
    assert.ok(await page.isEnabled('#saveRoom'));
    await page.touchscreen.tap(...await at(0.33, -0.5));
    await page.tap('#cancelRoom');
    await page.waitForSelector('body > #world');
    assert.deepEqual(await page.evaluate(() => window.layoutState()), result);
    await page.tap('#decorate');
    await page.tap('#resetRoom');
    await page.selectOption('#pieceSelect', 'tower');
    await page.touchscreen.tap(...await at(0.2, 0.6));
    await page.tap('#turnPiece');
    await save();
    const moved = await page.evaluate(() => window.layoutState());
    assert.ok(moved.attached && moved.clear);
    assert.equal(moved.tower[2], 1);
    await page.tap('#decorate');
    await page.tap('#resetRoom');
    await save();
    assert.deepEqual((await page.evaluate(() => window.layoutState())).bed, [-2.28, 1.62, 0]);
    await page.evaluate(() => window.checkRoutes());
    assert.deepEqual(errors, []);
    console.log('checkLayout passed.');
  } finally {
    await page.close();
  }
}

function setup() {
  paused = true;
  climate.off = true;
  window.layoutState = () => ({
    bed: homeLayout.bed, tower: homeLayout.tower,
    attached: cats[4].place === lookout && range(cats[4].p, lookout.top) < 0.001,
    clear: cats.every((c) => c.place || valid(c.p)),
  });
  window.checkRoutes = () => {
    const c = selected;
    cats = [c];
    requested = 1;
    function move(id, item) {
      disconnect(c);
      c.place = c.flight = null;
      c.p.copy(landing);
      c.speed = c.actual = 0;
      c.ground = null;
      act(c, 'wait', 1);
      const data = { ...initialLayout, [id]: item };
      const plan = inspectLayout(data);
      if (plan.error) throw Error(plan.error);
      installLayout(data, plan);
      if (bendDistances.some((row) => row.includes(Infinity))) throw Error('disconnected bends for ' + id);
    }
    function until(done, name) {
      paused = true;
      for (let frame = 0; frame < 1800 && !done(); frame++) {
        update(1 / 60);
        pose(c, 1 / 60);
        if (!c.m.every((m) => m.elements.every(Number.isFinite))) throw Error('invalid rig at ' + name);
      }
      if (!done()) throw Error('missed ' + name + ' in ' + c.mode);
    }
    function back() {
      doAction('walk', landing.clone());
      until(() => !c.place && !c.flight && range(c.p, landing) < 0.08, 'door');
    }
    move('bed', [-0.4, 0.6, 1]);
    doAction('bed');
    until(() => c.mode === 'bedrest' && range(c.p, bed.position) < 0.01, 'bed');
    back();
    move('tower', [0.2, 0.6, 1]);
    doAction('tower', lookout);
    until(() => c.mode === 'highNap' && c.place === lookout, 'top');
    back();
    doAction('claw', 'post');
    until(() => c.mode === 'claw', 'post');
    move('sofa', [0.8, -0.2, 1]);
    doAction('sofa', spots[1]);
    until(() => c.mode === 'perch' && c.place === spots[1], 'sofa');
    back();
    move('shelf', [1, 1.4, 1]);
    doAction('knock', shelfProps[0]);
    until(() => shelfProps[0].state !== 'ready', 'pot');
    move('box0', [0, -1.8, 1]);
    doAction('box', dens[0]);
    until(() => c.mode === 'boxsleep', 'carton');
    back();
    move('tray', [-0.4, -0.2, 1]);
    c.litterCooldown = 0;
    seekLitter(c);
    until(() => c.mode === 'litter', 'tray');
    until(() => !c.litter, 'leave tray');
  };
}
