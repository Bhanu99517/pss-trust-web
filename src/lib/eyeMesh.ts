/** MediaPipe Face Mesh for the daily-attendance blink only. The face-api 68-point
 * network barely moves its eye points when the eyes close; this mesh does.
 * Runs on the device from /mediapipe (self-hosted). Recognition is unchanged. */
type Point = { x: number; y: number };
type Landmark = { x: number; y: number };
interface Mesh {
  setOptions(options: Record<string, unknown>): void;
  onResults(listener: (results: { multiFaceLandmarks?: Landmark[][] }) => void): void;
  initialize(): Promise<void>;
  send(input: { image: HTMLCanvasElement }): Promise<void>;
  reset(): void;
}
declare global {
  interface Window { FaceMesh?: new (config: { locateFile: (file: string) => string }) => Mesh }
}

const BASE = '/mediapipe/face_mesh/';
// Mesh vertices in the order of 68-point landmarks 36–41 and 42–47.
const EYES = [33, 160, 158, 133, 153, 144, 362, 385, 387, 263, 373, 380];
const NOSE_TIP = 1;

let pending: Promise<Mesh> | null = null;
let latest: Landmark[][] = [];

function loadScript(): Promise<void> {
  if (window.FaceMesh) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = BASE + 'face_mesh.js';
    script.onload = () => resolve();
    script.onerror = () => { script.remove(); reject(new Error('Could not load the blink model.')); };
    document.head.append(script);
  });
}

async function create(): Promise<Mesh> {
  await loadScript();
  const mesh = new window.FaceMesh!({ locateFile: file => BASE + file });
  // Two faces so that a second person can be rejected.
  mesh.setOptions({ maxNumFaces: 2, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
  mesh.onResults(results => { latest = results.multiFaceLandmarks ?? []; });
  await mesh.initialize();
  // The first frame compiles GPU shaders; spend that time on a blank image.
  const blank = document.createElement('canvas');
  blank.width = 640;
  blank.height = 480;
  blank.getContext('2d')?.fillRect(0, 0, 640, 480);
  await mesh.send({ image: blank });
  return mesh;
}

export function loadEyeMesh(): Promise<Mesh> {
  pending ??= create().catch(cause => { pending = null; throw cause; });
  return pending;
}

/** Forget tracking from an earlier attempt. */
export async function resetEyeMesh(): Promise<void> {
  (await loadEyeMesh()).reset();
}

/** Faces in canvas pixels, in the 68-point layout the liveness engine reads.
 * Only the eyes (36–47) and nose tip (30) are meaningful; the rest repeat the nose. */
export async function meshFaces(canvas: HTMLCanvasElement) {
  const mesh = await loadEyeMesh();
  latest = [];
  await mesh.send({ image: canvas });
  return latest.map(face => {
    const at = (i: number): Point => ({ x: face[i].x * canvas.width, y: face[i].y * canvas.height });
    const xs = face.map(p => p.x * canvas.width);
    const ys = face.map(p => p.y * canvas.height);
    const x = Math.min(...xs), y = Math.min(...ys);
    const points = Array.from({ length: 68 }, () => at(NOSE_TIP));
    EYES.forEach((vertex, i) => { points[36 + i] = at(vertex); });
    return {
      // The mesh reports no score; it only returns faces above its own 0.5 confidence.
      detection: { score: 0.99, box: { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y } },
      landmarks: { positions: points },
    };
  });
}
