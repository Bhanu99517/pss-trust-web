/**
 * Optional on-device presentation scoring of the supplied Thumps TFJS graph.
 * This is a fixed, integrity-checked execution of that exact model's graph,
 * using the already-installed face-api.js TensorFlow.js core. The supplied
 * graph has no verified class polarity or operating threshold. Output is raw
 * and advisory only; it must not approve or reject identity or attendance.
 */
import { loadFaceModels } from './faceModels.ts';
import type { FaceBox } from './faceLiveness.ts';

type TF = typeof import('face-api.js').tf;
type T1 = ReturnType<TF['tensor1d']>;
type T2 = ReturnType<TF['tensor2d']>;
type T4 = ReturnType<TF['tensor4d']>;

export const PAD_OBSERVE = import.meta.env?.VITE_PSS_PAD_OBSERVE === 'true';
export const PAD_SIZE = 128;
const INPUT_VALUES = 2 * PAD_SIZE * PAD_SIZE * 3;
const MODEL_BYTES = 853098;
const MODEL_SHA = '4490fecb2becdb6869edc7e60f5e59962be013a8def8719b1373afb0f905c094';

export type PadObservation =
  | { readonly status: 'scored'; readonly values: readonly number[] }
  | { readonly status: 'unavailable' };

interface PadWeights {
  readonly k0: T4; readonly b0: T1;
  readonly k1: T4; readonly b1: T1;
  readonly k2: T4; readonly b2: T1;
  readonly d0: T2; readonly db0: T1;
  readonly d1: T2; readonly db1: T1;
}

let cached: { tf: TF; weights: PadWeights } | undefined;

// IEEE-754 binary16 decoding. The older runtime does not support the
// manifest's float16 quantization natively.
export function decodeHalf(value: number): number {
  const sign = value & 0x8000 ? -1 : 1;
  const exp = (value >>> 10) & 31;
  const frac = value & 1023;
  if (exp === 31) return frac ? NaN : sign * Infinity;
  if (exp === 0) return sign * frac * 2 ** -24;
  return sign * (1 + frac / 1024) * 2 ** (exp - 15);
}

/** Verify the exact artifact before decoding; do not load arbitrary graphs. */
export async function verifyPadBytes(buffer: ArrayBuffer): Promise<void> {
  if (buffer.byteLength !== MODEL_BYTES || typeof globalThis.crypto?.subtle === 'undefined')
    throw new Error('Presentation model cannot be verified.');
  const bytes = new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buffer));
  const digest = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  if (digest !== MODEL_SHA) throw new Error('Presentation model integrity mismatch.');
}

/** The order and shapes are fixed by the exact supplied graph manifest. */
export async function decodePadWeights(tf: TF, buffer: ArrayBuffer): Promise<PadWeights> {
  await verifyPadBytes(buffer);
  const data = new DataView(buffer);
  let offset = 0;
  const owned: Array<T1 | T2 | T4> = [];
  function read(count: number): Float32Array {
    const values = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const v = decodeHalf(data.getUint16(offset, true));
      offset += 2;
      if (!Number.isFinite(v)) throw new Error('Invalid presentation weight.');
      values[i] = v;
    }
    return values;
  }
  function t1(n: number): T1 {
    const values = read(n);
    const t = tf.tensor1d(values); owned.push(t); return t;
  }
  function t2(shape: [number, number]): T2 {
    const values = read(shape[0] * shape[1]);
    const t = tf.tensor2d(values, shape); owned.push(t); return t;
  }
  function t4(shape: [number, number, number, number]): T4 {
    const values = read(shape.reduce((a,b) => a*b, 1));
    const t = tf.tensor4d(values, shape); owned.push(t); return t;
  }
  try {
    const k0 = t4([3,3,3,64]), b0 = t1(64);
    const k1 = t4([3,3,64,32]), b1 = t1(32);
    const k2 = t4([3,3,32,16]), b2 = t1(16);
    // The graph's int32 Reshape constant: [-1, 3136].
    if (data.getInt32(offset, true) !== -1 || data.getInt32(offset + 4, true) !== 3136)
      throw new Error('Unexpected presentation graph reshape.');
    offset += 8;
    const d0 = t2([3136,128]), db0 = t1(128);
    const d1 = t2([128,1]), db1 = t1(1);
    if (offset !== buffer.byteLength) throw new Error('Unexpected presentation weights length.');
    return { k0,b0,k1,b1,k2,b2,d0,db0,d1,db1 };
  } catch (error) {
    owned.forEach(t => t.dispose()); throw error;
  }
}

export function disposePadWeights(w: PadWeights): void {
  Object.values(w).forEach(t => t.dispose());
}

/** Exact graph sequence: conv/bias -> valid maxpool -> relu x3,
 * reshape -> dense/bias/relu -> dense/bias/sigmoid. No recognition changes. */
export async function evaluatePadInput(tf: TF, w: PadWeights, values: Float32Array): Promise<number[]> {
  if (!(values instanceof Float32Array) || values.length !== INPUT_VALUES ||
      values.some(v => !Number.isFinite(v) || v < 0 || v > 1))
    throw new Error('Invalid presentation input.');
  const output = tf.tidy(() => {
    let x = tf.tensor4d(values, [2,128,128,3]);
    function block(input: T4, kernel: T4, bias: T1): T4 {
      const convolution = tf.add(tf.conv2d(input, kernel, 1, 'valid'), bias) as T4;
      return tf.relu(tf.maxPool(convolution, [2,2], [2,2], 'valid')) as T4;
    }
    x = block(x,w.k0,w.b0);
    x = block(x,w.k1,w.b1);
    x = block(x,w.k2,w.b2);
    const flat = tf.reshape(x, [2,3136]) as T2;
    const hidden = tf.relu(tf.add(tf.matMul(flat,w.d0),w.db0)) as T2;
    return tf.sigmoid(tf.add(tf.matMul(hidden,w.d1),w.db1));
  });
  try {
    const scores = Array.from(await output.data());
    if (scores.length !== 2 || scores.some(x => !Number.isFinite(x) || x < 0 || x > 1))
      throw new Error('Invalid presentation model output.');
    return scores;
  } finally { output.dispose(); }
}

function reflect(idx: number, length: number): number {
  if (length <= 1) return 0;
  const period = 2*(length-1);
  const n = ((idx % period) + period) % period;
  return n < length ? n : period-n;
}

/** Two square scales and bilinear BORDER_REFLECT_101 as supplied in Thumps.
 * Returns normalized RGB NHWC. Inputs stay in memory only. */
export function makePadInput(source: HTMLCanvasElement, box: FaceBox): Float32Array {
  const rawW=source.width, rawH=source.height;
  if (rawW < 32 || rawH < 32 || ![box.x,box.y,box.width,box.height].every(Number.isFinite) ||
      box.width <= 0 || box.height <= 0)
    throw new Error('Invalid presentation crop.');
  const scale=Math.min(1,384/Math.max(rawW,rawH));
  const sw=Math.max(32,Math.round(rawW*scale)), sh=Math.max(32,Math.round(rawH*scale));
  const scratch=document.createElement('canvas'); scratch.width=sw; scratch.height=sh;
  let pixels: Uint8ClampedArray | undefined;
  const result=new Float32Array(INPUT_VALUES);
  try {
    const ctx=scratch.getContext('2d',{willReadFrequently:true});
    if (!ctx) throw new Error('Presentation crop is unavailable.');
    ctx.drawImage(source,0,0,sw,sh);
    pixels=ctx.getImageData(0,0,sw,sh).data;
    const bx=box.x*scale, by=box.y*scale;
    const bw=Math.max(8,box.width*scale), bh=Math.max(8,box.height*scale);
    const cx=bx+bw*.5, cy=by+bh*.5, side=Math.max(bw,bh);
    const scales=[1.15,2.2];
    for (let b=0;b<2;b++) {
      const size=Math.max(16,side*scales[b]), step=size/PAD_SIZE;
      for (let y=0;y<PAD_SIZE;y++) {
        const fy=cy-size*.5+(y+.5)*step-.5, iy=Math.floor(fy), wy=fy-iy;
        const y0=reflect(iy,sh), y1=reflect(iy+1,sh);
        for (let x=0;x<PAD_SIZE;x++) {
          const fx=cx-size*.5+(x+.5)*step-.5, ix=Math.floor(fx), wx=fx-ix;
          const x0=reflect(ix,sw), x1=reflect(ix+1,sw);
          const o=((b*PAD_SIZE+y)*PAD_SIZE+x)*3;
          for (let c=0;c<3;c++) {
            const a=pixels[(y0*sw+x0)*4+c]*(1-wx)+pixels[(y0*sw+x1)*4+c]*wx;
            const d=pixels[(y1*sw+x0)*4+c]*(1-wx)+pixels[(y1*sw+x1)*4+c]*wx;
            result[o+c]=(a*(1-wy)+d*wy)/255;
          }
        }
      }
    }
    return result;
  } catch (e) { result.fill(0); throw e; }
  finally { pixels?.fill(0); scratch.width=scratch.height=0; }
}

async function loadWeights(signal: AbortSignal): Promise<{tf:TF; weights:PadWeights}> {
  const faceapi=await loadFaceModels();
  signal.throwIfAborted();
  const tf=faceapi.tf;
  if (cached?.tf === tf) return cached;
  const response=await fetch('/models/antispoof.bin',{signal,credentials:'same-origin'});
  if (!response.ok) throw new Error('Presentation model unavailable.');
  const bytes=await response.arrayBuffer();
  signal.throwIfAborted();
  const weights=await decodePadWeights(tf,bytes);
  if (signal.aborted) { disposePadWeights(weights); signal.throwIfAborted(); }
  cached={tf,weights};
  return cached;
}

/** Two predetermined distinct frames, not selected by their PAD scores.
 * Never uploads images, scores, or modifies the attendance decision. */
export async function observePresentation(
  frames: readonly Float32Array[], signal: AbortSignal,
): Promise<PadObservation> {
  if (frames.length !== 2) return {status:'unavailable'};
  try {
    const {tf,weights}=await loadWeights(signal);
    const values:number[]=[];
    for (const frame of frames) {
      signal.throwIfAborted();
      values.push(...await evaluatePadInput(tf,weights,frame));
      signal.throwIfAborted();
    }
    return {status:'scored',values};
  } catch {
    signal.throwIfAborted();
    return {status:'unavailable'};
  }
}
