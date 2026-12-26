// No camera, student data or network access. Simulate fresh and interrupted camera observations.
import assert from 'node:assert/strict';
import {createFaceLivenessSession, ATTENDANCE_LIVENESS_CONFIG, type LivenessChallenge} from '../src/lib/faceLiveness';

function session(challenges: LivenessChallenge[], attendance = false, config = {}) {
  const live = createFaceLivenessSession({challenges, attendance, config});
  let timestampMs = 0;
  function frames(count: number, pose = 'straight', interval = 120) {
    const point = (x: number, y: number) => ({x: 320 + x, y: 240 + y});
    const points = Array.from({length: 68}, (_, i) =>
      point(100 * Math.cos(i * Math.PI / 34), 100 * Math.sin(i * Math.PI / 34)));
    for (const offset of [-55, 55]) {
      const h = pose === 'blink' || (pose === 'wink' && offset < 0) ? 2.6 :
        pose === 'partial' ? 4.3 : pose === 'noise' ? 5.1 : 6;
      points.splice(offset < 0 ? 36 : 42, 6,
        point(offset-20, -45), point(offset-10, -45-h), point(offset+10, -45-h),
        point(offset+20, -45), point(offset+10, -45+h), point(offset-10, -45+h));
    }
    points[30] = point(pose === 'turn-left' ? 22 : pose === 'turn-right' ? -22 : 0, 5);
    const detection = {score: 0.95, box: {x:185, y:90, width:270, height:300}};
    for (let i = 0; i < count; i++) {
      live.update({timestampMs, mediaTimeMs: pose === 'frozen' ? timestampMs - interval : timestampMs, width:640, height:480,
        faces: pose === 'lost' ? [] : [{detection, landmarks: {positions: points}}],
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

// A short bilateral blink can be visible in only one evaluated camera frame.
// Align the start to a captured frame and exercise three closure profiles.
for (const interval of [33, 50, 80, 100, 120, 160, 200, 300]) {
  for (const [pose, duration] of [['blink', 115], ['partial', 325], ['blink', 550]] as const) {
    const feed = session(['blink'], true);
    assert.equal(feed(Math.ceil(1200 / interval), 'straight', interval).phase, 'action');
    assert.equal(feed(Math.ceil(duration / interval), pose, interval).completedSteps, 0);
    assert.equal(feed(2, 'straight', interval).completedSteps, 0);
    assert.equal(feed(Math.ceil(300 / interval), 'straight', interval).status, 'complete',
      `${pose} for ${duration}ms at ${interval}ms intervals`);
  }
}

for (const interruption of ['wink', 'turn-right', 'lost', 'frozen']) {
  const feed = session(['blink'], true);
  feed(6);
  feed(1, 'blink');
  feed(1, interruption);
  assert.equal(feed(7).completedSteps, 0, interruption);
  feed(1, 'blink');
  assert.equal(feed(3).status, 'complete', 'fresh blink after ' + interruption);
}
const noise = session(['blink'], true);
noise(6);
noise(6, 'noise');
noise(4);
noise(1, 'partial');
assert.equal(noise(5).completedSteps, 0);
assert.match(noise(12).prompt, /1 second/);
const rapid = session(['blink'], true);
rapid(22, 'straight', 33);
rapid(1, 'blink', 33);
assert.equal(rapid(12, 'straight', 33).completedSteps, 0);
const pause = session(['blink'], true);
pause(6);
pause(1, 'blink', 500);
assert.equal(pause(7).completedSteps, 0);
const enroll = session(['blink', 'turn-right']);
enroll(6);
enroll(1, 'blink');
assert.equal(enroll(5).completedSteps, 0);
console.log('PASS blink timing at 8 frame rates, delayed coaching, interruptions, noise and enrollment isolation.');

// Same blink rules with the shorter attendance timings and faster frame rates.
for (const interval of [33, 40, 50, 66, 80, 100, 160, 300]) {
  for (const [pose, duration] of [['blink', 115], ['partial', 325], ['blink', 550]] as const) {
    const feed = session(['blink'], true, ATTENDANCE_LIVENESS_CONFIG);
    assert.equal(feed(Math.ceil(1000 / interval), 'straight', interval).phase, 'action');
    assert.equal(feed(Math.ceil(duration / interval), pose, interval).completedSteps, 0);
    assert.equal(feed(Math.ceil(300 / interval) + 2, 'straight', interval).status, 'complete',
      `${pose} for ${duration}ms at ${interval}ms intervals`);
  }
  const still = session(['blink'], true, ATTENDANCE_LIVENESS_CONFIG);
  assert.equal(still(60, 'straight', interval).completedSteps, 0);
  assert.equal(still(10, 'wink', interval).completedSteps, 0);
}
console.log('PASS attendance timings accept a blink and reject a still face or wink.');
