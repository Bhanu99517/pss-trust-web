import assert from 'node:assert/strict';
import { assessFaceFrame, type LivenessFrame } from '../src/lib/faceLiveness';
import { signupFrameReady } from '../src/lib/faceModels';

const points = Array.from({length:68}, () => ({x:320, y:240}));
for (const x of [265,375]) {
  points.splice(x === 265 ? 36 : 42, 6,
    {x:x-20,y:195},{x:x-10,y:189},{x:x+10,y:189},
    {x:x+20,y:195},{x:x+10,y:201},{x:x-10,y:201});
}
// A small natural head angle used to fail the attendance pose gate at signup.
points[30] = {x:339,y:245};
const face = {detection:{score:0.96,box:{x:185,y:90,width:270,height:300}},landmarks:{positions:points}};
const quality = {meanLuminance:120,contrast:25,edgeDetail:8};
function accepted(changes: Partial<LivenessFrame>) {
  const frame = {timestampMs:100,mediaTimeMs:100,width:640,height:480,faces:[face],captureQuality:quality,...changes};
  return signupFrameReady({...frame,assessment:assessFaceFrame(frame)});
}
assert.equal(accepted({}),true);
assert.equal(accepted({faces:[]}),false);
assert.equal(accepted({faces:[face,face]}),false);
assert.equal(accepted({captureQuality:undefined}),false);
assert.equal(accepted({captureQuality:{...quality,edgeDetail:0}}),false);
assert.equal(accepted({captureQuality:{...quality,meanLuminance:5}}),false);
console.log('PASS: single-frame enrollment accepts a clear face and rejects missing, multiple, dark and blurry frames.');
