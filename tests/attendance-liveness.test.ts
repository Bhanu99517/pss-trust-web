// No camera, student data or network access. Simulate a 120 ms frame cadence.
import assert from 'node:assert/strict';
import {createFaceLivenessSession, type LivenessChallenge} from '../src/lib/faceLiveness';

function session(challenges: LivenessChallenge[], attendance = false) {
  const live = createFaceLivenessSession({challenges, attendance});
  let timestampMs = 0;
  function frames(count: number, pose = 'straight', interval = 120) {
    const point = (x: number, y: number) => ({x: 320 + x, y: 240 + y});
    const points = Array.from({length: 68}, (_, i) =>
      point(100 * Math.cos(i * Math.PI / 34), 100 * Math.sin(i * Math.PI / 34)));
    for (const offset of [-55, 55]) {
      const h = pose === 'blink' || (pose === 'wink' && offset < 0) ? 2.6 : 6;
      points.splice(offset < 0 ? 36 : 42, 6,
        point(offset-20, -45), point(offset-10, -45-h), point(offset+10, -45-h),
        point(offset+20, -45), point(offset+10, -45+h), point(offset-10, -45+h));
    }
    points[30] = point(pose === 'turn-left' ? 22 : pose === 'turn-right' ? -22 : 0, 5);
    const detection = {score: 0.95, box: {x:185, y:90, width:270, height:300}};
    for (let i = 0; i < count; i++) {
      live.update({timestampMs, mediaTimeMs: timestampMs, width:640, height:480,
        faces: [{detection, landmarks: {positions: points}}],
        captureQuality: {meanLuminance: 120, contrast: 25, edgeDetail: 8}});
      timestampMs += interval;
    }
    return live.getProgress();
  }
  return frames;
}

for (const turn of ['turn-left', 'turn-right'] as const) {
  for (const plan of [['blink',turn], [turn,'blink']] as LivenessChallenge[][]) {
    const frames = session(plan);
    assert.equal(frames(4).currentChallenge, plan[0]);
    for (const step of plan) {
      assert.equal(frames(step === 'blink' ? 2 : 3, step).phase, 'return');
      const result = frames(3);
      if (step === plan[0]) assert.equal(result.currentChallenge, plan[1]);
      else assert.equal(result.status, 'complete');
    }
  }
}
const quick = session(['blink','turn-left']);
assert.equal(quick(15).completedSteps, 0);
assert.equal(quick(4, 'wink').phase, 'action');
assert.equal(quick(2, 'blink').phase, 'return');
assert.equal(quick(2).completedSteps, 0);
assert.equal(quick(1).currentChallenge, 'turn-left');
assert.equal(quick(4, 'turn-right').completedSteps, 1);
assert.equal(quick(2, 'turn-left').phase, 'action');
assert.equal(quick(1, 'turn-left').phase, 'return');
assert.equal(quick(3).status, 'complete');
assert.equal(session(['blink','turn-left','move-closer'])(4).phase, 'prepare');
assert.throws(() => session(['blink'])); // Enrollment still needs its full plan.
assert.throws(() => session([], true));
assert.throws(() => session(['turn-left'], true));
assert.throws(() => session(['blink','blink'], true));
const single = session(['blink'], true);
assert.equal(single(4).currentChallenge, 'blink');
assert.equal(single(10).completedSteps, 0);
assert.equal(single(4,'wink').phase, 'action');
assert.equal(single(1,'blink').phase, 'action');
assert.equal(single(1).completedSteps, 0);
assert.equal(single(2,'blink').phase, 'return');
assert.equal(single(2).completedSteps, 0);
assert.equal(single(1).status, 'complete');
const closed = session(['blink'], true);
closed(4);
assert.equal(closed(25,'blink').completedSteps, 0);
assert.equal(closed(4).completedSteps, 0);
console.log('PASS attendance requires a bilateral blink and reopening, enrollment still rejects one-step plans.');
console.log('PASS quick liveness in both orders, both directions, required return holds, static, wink and wrong-turn rejection.');
