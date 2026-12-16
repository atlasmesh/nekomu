import { readFile } from 'node:fs/promises';
import { bundle } from '../scripts/bundle.mjs';
import { checkRoom, checkCrowdedPair, checkCrowdFlow, checkNeckStability, checkFullRoom } from './room.mjs';
import { checkStepJumps } from './jump-steps.mjs';
import { checkDescent, checkProfiles } from './cats.mjs';
import { checkWindow } from './window.mjs';
import { checkClimate } from './climate.mjs';
import { checkPetting, checkThunder } from './reactions.mjs';
import { checkSocialAffinity, checkSparContact } from './social.mjs';
import { checkPlush, checkPlushNap, checkSnugHug, checkFavoriteSearch, checkSkyDrops } from './plush.mjs';
import { checkSleep, checkSleepingPoses } from './sleep.mjs';
import { checkActivity } from './activity.mjs';
import { checkClaws } from './claws.mjs';
import { checkToyContact, checkLapping, checkSupport, checkTugFit } from './contact.mjs';

// Exercise the real geometry in a separate browser page without exposing the
// private rig, clock or these test functions in the downloadable simulator.
export async function checkRestRig(browser) {
  await runScenario(browser, checkStartup);
  await runScenario(browser, checkCrowdedPair);
  await runScenario(browser, checkCrowdFlow);
  await runScenario(browser, checkNeckStability);
  await runScenario(browser, checkFullRoom);
  await runScenario(browser, checkRest);
  await runScenario(browser, checkSleep);
  await runScenario(browser, checkSleepingPoses);
  await runScenario(browser, checkActivity);
  await runScenario(browser, checkRoom);
  await runScenario(browser, checkClaws);
  await runScenario(browser, checkPlush);
  await runScenario(browser, checkPlushNap);
  await runScenario(browser, checkSnugHug);
  await runScenario(browser, checkFavoriteSearch);
  await runScenario(browser, checkSkyDrops);
  await runScenario(browser, checkToyContact);
  await runScenario(browser, checkLapping);
  await runScenario(browser, checkSupport);
  await runScenario(browser, checkTugFit);
  await runScenario(browser, checkStepJumps);
  await runScenario(browser, checkDescent);
  await runScenario(browser, checkProfiles);
  await runScenario(browser, checkEyes);
  await runScenario(browser, checkWindow);
  await runScenario(browser, checkClimate);
  await runScenario(browser, checkPetting);
  await runScenario(browser, checkThunder);
  await runScenario(browser, checkSocialAffinity);
  await runScenario(browser, checkSparContact);
}

function checkStartup() {
  // The first roll sheds fur only during normal, unpaused playback.
  seed = 7;
  paused = false;
  for (let i = 0; i < 60; i++) {
    update(1 / 60);
    for (const c of cats) pose(c, 1 / 60);
  }
  if (!furMesh.visible || !furActive || !furMesh.instanceColor.array.every(Number.isFinite))
    throw Error('missing or invalid shed fur during startup');
}

async function runScenario(browser, scenario) {
  const page = await browser.newPage({ offline: true, locale: 'ja-JP', viewport: { width: 640, height: 420 } });
  try {
    await page.setContent(await readFile(new URL('../src/index.html', import.meta.url), 'utf8'));
    await page.addScriptTag({ content: await bundle(`paused = true; climate.off = true; window.runScenario = ${scenario.toString()};`) });
    await page.evaluate(() => window.runScenario());
    console.log(scenario.name + ' passed.');
  } finally {
    await page.close();
  }
}

function checkEyes() {
  // Check the whole iris as the inner corner lowers, including the junction
  // with the moving pupil when looking up and in at full dilation.
  const m = Array.from({ length: rigCount }, M);
  for (const g of [modelHigh, modelLow]) {
    const { position, skinIndex, skinWeight } = g.attributes;
    const seam = [];
    let joins = 0;
    for (let k = 0; k < g.index.count; k += 3) {
      const a = g.index.getX(k);
      const bone = skinIndex.getX(a);
      if (![42, 43, 48, 49].includes(bone)) continue;
      const tri = [a, g.index.getX(k + 1), g.index.getX(k + 2)];
      const joint = tri.some((j) => skinIndex.getX(j) !== bone);
      if (joint) joins++;
      if (joint || tri.some((j) => skinWeight.getW(j) > 0)) seam.push(tri);
    }
    if (!joins) throw Error('pupil is detached from iris');
    const point = (j) => {
      const bone = skinIndex.getX(j);
      const p = V().fromBufferAttribute(position, j);
      const out = p.clone().applyMatrix4(m[bone]);
      const w = skinWeight.getW(j);
      if (w) out.lerp(p.applyMatrix4(m[skinIndex.getW(j)]), w);
      return out.applyMatrix4(eyeInverse[bone % 2]);
    };
    for (const glare of [0, 0.5, 1]) for (const width of [0.32, 0.78, 1, 1.28, 1.58]) {
      for (const yaw of [-0.24, 0.24]) for (const pitch of [-0.2, 0.2]) {
        poseEyes(m, width, 0, yaw, pitch, 0, glare);
        for (const tri of seam) {
          const [a, b, c] = tri.map(point);
          if (!(b.sub(a).cross(c.sub(a)).z > 0)) throw Error('folded iris at pupil width ' + width);
        }
      }
    }
  }
}

function checkRest() {
  paused = true;
  seed = 57;
  const check = (ok, message) => {
    if (!ok) throw new Error(message + ' at ' + t.toFixed(3));
  };
  const fur = fuzz.attributes;
  for (const [i, ear] of ears.entries()) {
    let expected = 0,
      attached = 0;
    ear.traverse((o) => {
      if (o.material === strand) expected += o.geometry.attributes.position.count;
    });
    for (let j = 0; j < fur.position.count; j++) {
      if (fur.skinIndex.getX(j) !== 40 + i) continue;
      check(fur.skinWeight.getX(j) === 1 && fur.position.getX(j) > 0 === (i === 1), 'wrong pinna');
      attached++;
    }
    check(expected > 0 && attached === expected, 'detached ear strands');
  }

  // Exercise both directions of the roll, including the heavier body shape.
  for (const c of [cats[0], cats[3]]) {
    c.alertUntil = 0;
    c.blink = Infinity;
    const step = (frames) => {
      for (let f = 0; f < frames; f++) {
        t += 1 / 60;
        pose(c, 1 / 60);
        check(
          c.m.every((m) => m.elements.every(Number.isFinite)),
          'invalid transform',
        );
      }
    };
    act(c, 'wait', 1);
    step(60);
    act(c, 'listen', 7.4);
    step(33);
    check(
      V(0, 0.221, -0.129).applyMatrix4(c.m[0]).y < V(0, 0.214, 0.115).applyMatrix4(c.m[2]).y,
      'pelvis should settle first',
    );
    step(74);
    const cheek = c.head.y;
    check(cheek < 0.065 && max(abs(c.earFocus0), abs(c.earFocus1)) > 0.1, 'ear should move before head');
    step(33);
    check(c.head.y > cheek + 0.035, 'expected head lift');
    step(153);
    check(c.head.y < 0.065 && max(abs(c.earFocus0), abs(c.earFocus1)) > 0.05, 'ear-only response');
    step(44);
    const side = c.id % 2 ? -1 : 1;
    hear(c, c.p.clone().add(V(side, 0, 0).applyQuaternion(rot(0, c.dir))), 0.73);
    step(5);
    check(c.head.y < 0.065 && side * (c.earFocus0 + c.earFocus1) > 0.25, 'sound should turn ear first');
    step(23);
    check(c.head.y > 0.093 && side * c.listenYaw > 0.4, 'head should follow sound');

    act(c, 'roll');
    const plan = c.rollPlan;
    const until = (age) => step(Math.round((age - (t - c.since)) * 60));
    const turn = plan.find((m) => m.kind === 'turn');
    check(c.timer >= (c.habit.linger ? 48 : 18) && turn, 'missing extended roll');
    until(turn.start + 0.49 * turn.length);
    const chest = () => V(0, 1, 0).transformDirection(c.m[2]);
    check(chest().y < -0.95, 'belly should face up');
    const axis = chest();
    act(c, 'roll');
    step(1);
    check(c.rollPlan === plan && axis.dot(chest()) > 0.99, 'repeat command rewound the roll');
    until(turn.start + turn.length);
    check(abs(chest().y) < 0.32, 'expected return to the flank');
    until(c.timer - 0.8);
    check(c.head.y > 0.104, 'should lift head before standing');
    act(c, 'wait', 1);
    step(60);
    check(!c.recline && chest().y > 0.95, 'interrupted rest did not unwind');
    act(c, 'roll');
    const nextTurn = c.rollPlan.find((m) => m.kind === 'turn');
    check(nextTurn.length !== turn.length, 'identical timing across bouts');
    until(nextTurn.start + 0.49 * nextTurn.length);
    act(c, 'wait', 1);
    step(1);
    check(chest().y < -0.8, 'interruption snapped to standing');
    step(50);
    check(!c.recline && chest().y > 0.95, 'roll should unwind after interruption');

    act(c, 'tail', 5.6);
    step(60);
    const angles = [22, 38].map(() => []);
    for (let n = 0; n < 32; n++) {
      step(6);
      [22, 38].forEach((bone, i) => angles[i].push(V(0, 0, -1).transformDirection(c.m[bone]).x));
    }
    const [base, tip] = angles.map((a) => Math.max(...a) - Math.min(...a));
    check(tip > 0.2 && base < tip * 0.5, 'tail tip should move independently');
  }

  // The following pair exercise runs its own clock with only two actors.
  cats.length = 2;
  count(2);
  const [visitor, host] = cats;
  check(host.mode === 'roll' && host.rollPlan?.length >= 4, 'missing initial roll');
  const advance = (frames) => {
    for (let i = 0; i < frames; i++) {
      t += 1 / 60;
      stepGroup(1 / 60);
      for (const cat of cats) pose(cat, 1 / 60);
    }
  };
  for (const mode of ['roll', 'nap']) {
    const side = mode === 'roll' ? -1 : 1;
    for (const cat of cats) {
      resetSlip(cat);
      cat.ground = null;
      cat.speed = cat.actual = 0;
      cat.dir = cat.heading = cat.root.rotation.y = cat === host ? 0 : -side * PI / 2;
    }
    host.p.set(0, 0, 0);
    visitor.p.set(side, 0, 0);
    host.quietUntil = 0;
    act(host, mode);
    act(visitor, 'wait', 60);
    advance(150);
    const { since, timer, rollPlan } = host;
    check(timer >= (mode === 'nap' ? 65 : 48), 'short rest for a homebody');
    check(pair(visitor, 'spar'), 'visitor could not approach');
    for (let i = 0; i < 300 && visitor.mode === 'meet'; i++) advance(1);
    check(visitor.mode === 'tease', 'visitor did not reach the paws');
    advance(47);
    const paw = host.paws[side > 0 ? 1 : 0];
    check(side * paw.position.x > 0.16 && host.head.y > 0.096, 'no paw or head response');
    check((mode === 'nap' ? host.curl : host.recline) > 0.95, 'host stood up to swat');
    advance(44);
    check(!host.partner && !visitor.partner && visitor.mode === 'walk', 'pair did not separate');
    check(!pair(visitor, 'tease'), 'immediate repeat visit');
    advance(120);
    check(range(visitor.p, host.p) > 0.68, 'visitor did not retreat');
    check(host.mode === mode && host.since === since && host.timer === timer, 'rest restarted');
    check(!host.p.length() && host.dir === 0, 'host displaced');
    if (mode === 'roll') {
      check(host.rollPlan === rollPlan && host.rolling > 0.99, 'roll did not resume');
      const later = rollPlan.find((m) => m.start > t - since && m.kind === 'turn');
      check(later, 'no later turn');
      act(visitor, 'wait', 100);
      advance(Math.round((later.start + 0.49 * later.length - (t - since)) * 60));
      check(V(0, 1, 0).transformDirection(host.m[2]).y < -0.95, 'roll became motionless');
    }
    check(pair(visitor, 'pursue', true), 'manual invitation failed');
    disconnect(visitor);
    check(host.mode === mode && !host.partner && host.since === since, 'recall woke the host');
  }
  select(host);
  doAction('walk', V(0, 0, 1));
  advance(90);
  check(host.p.z > 0.2, 'manual command did not wake the cat');
}
