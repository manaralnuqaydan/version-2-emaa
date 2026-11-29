// الموديلات تشتغل داخل المتصفح نفسه (onnxruntime-web): الفيديو ما يطلع من الجهاز، وما نحتاج خادم.
// نفس الحسابات اللي في model/api.py بالضبط. إذا انحدد VITE_SIGN_API_URL وقت البناء نستخدم خادم البايثون بدلها.
import type * as OrtNs from "onnxruntime-web";
import { SIGN_API_URL } from "@/lib/arasl";

export type ModelStatus = {
  arsl_letters: boolean;
  asl_letters_camera: boolean;
  asl_words: boolean;
};
export type Prediction = { prediction: string; confidence: number };
export type WordPrediction = Prediction & {
  motion: number;
  top: { word: string; confidence: number }[];
};

const USE_SERVER = !!SIGN_API_URL;

type Loaded = { session: OrtNs.InferenceSession; classes: string[] };
let ortPromise: Promise<typeof OrtNs> | null = null;
const CLASSES_FILE: Record<string, string> = { model: "classes.json" };
const loaded = new Map<string, Promise<Loaded | null>>();

function getOrt() {
  ortPromise ??= import("onnxruntime-web").then((ort) => {
    ort.env.wasm.wasmPaths = { wasm: "/ort/ort-wasm-simd-threaded.wasm" };
    ort.env.wasm.numThreads = 1; // الـ threads تحتاج إعدادات خاصة بالخادم، وواحد يكفي لموديلات صغيرة
    return ort as unknown as typeof OrtNs;
  });
  return ortPromise;
}

function loadModel(name: string): Promise<Loaded | null> {
  let p = loaded.get(name);
  if (!p) {
    p = (async () => {
      try {
        const classesRes = await fetch(`/models/${CLASSES_FILE[name] ?? `${name}_classes.json`}`);
        if (!classesRes.ok) return null;
        const classes: string[] = await classesRes.json();
        const ort = await getOrt();
        const session = await ort.InferenceSession.create(`/models/${name}.onnx`, {
          executionProviders: ["wasm"],
        });
        return { session, classes };
      } catch {
        loaded.delete(name);
        return null;
      }
    })();
    loaded.set(name, p);
  }
  return p;
}

async function run(m: Loaded, data: Float32Array, dims: number[]) {
  const ort = await getOrt();
  const input = new ort.Tensor("float32", data, dims);
  const out = await m.session.run({ [m.session.inputNames[0]]: input });
  return out[m.session.outputNames[0]].data as Float32Array;
}

// متوسط احتمالات عدة صفوف (الصورة ومرآتها)
function meanRows(p: Float32Array, rows: number) {
  const n = p.length / rows;
  const out = new Float32Array(n);
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) out[i] += p[r * n + i] / rows;
  return out;
}

function argmax(p: Float32Array) {
  let best = 0;
  for (let i = 1; i < p.length; i++) if (p[i] > p[best]) best = i;
  return best;
}

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${SIGN_API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return res.json();
}

/** وش الموديلات المتاحة فعلًا (عشان الواجهة ما تدّعي شي غير موجود) */
export async function modelStatus(): Promise<ModelStatus | null> {
  if (USE_SERVER) {
    const res = await fetch(`${SIGN_API_URL}/`);
    return (await res.json()).models ?? null;
  }
  const [ar, en, words] = await Promise.all([
    loadModel("model"),
    loadModel("asl_letters_camera"),
    loadModel("asl_words"),
  ]);
  if (!ar && !en) throw new Error("models");
  return { arsl_letters: !!ar, asl_letters_camera: !!en, asl_words: !!words };
}

/** حرف عربي من صورة اليد المقصوصة 64×64 (نفس /predict-image) */
export async function predictArabicLetter(crop: HTMLCanvasElement): Promise<Prediction> {
  if (USE_SERVER) return post("/predict-image", { image: crop.toDataURL("image/jpeg", 0.9) });
  const m = await loadModel("model");
  if (!m) throw new Error("model");
  const size = 64;
  const px = crop
    .getContext("2d", { willReadFrequently: true })!
    .getImageData(0, 0, size, size).data;
  const data = new Float32Array(2 * size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      // نفس تحويل OpenCV للرمادي، والصف الثاني مرآة الصورة
      const g = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
      data[y * size + x] = g;
      data[size * size + y * size + (size - 1 - x)] = g;
    }
  const prob = meanRows(await run(m, data, [2, size, size, 1]), 2);
  const best = argmax(prob);
  return { prediction: m.classes[best], confidence: prob[best] * 100 };
}

/** حرف ASL من نقاط اليد (نفس /predict-asl-letter) */
export async function predictAslLetter(
  landmarks: { x: number; y: number }[],
  aspect: number,
  hand: "right" | "left",
): Promise<Prediction> {
  if (USE_SERVER)
    return post("/predict-asl-letter", {
      landmarks: landmarks.map((p) => [p.x, p.y]),
      aspect,
      hand,
    });
  const m = await loadModel("asl_letters_camera");
  if (!m || landmarks.length !== 21) return { prediction: "", confidence: 0 };
  const pts = landmarks.map((p) => [p.x * aspect, p.y]);
  if (hand === "right") for (const p of pts) p[0] *= -1;
  const [ox, oy] = pts[0];
  for (const p of pts) {
    p[0] -= ox;
    p[1] -= oy;
  }
  const scale = Math.hypot(pts[9][0], pts[9][1]) + 1e-9;
  const data = Float32Array.from(pts.flat().map((v) => v / scale));
  const prob = await run(m, data, [1, 42]);
  const best = argmax(prob);
  return { prediction: m.classes[best], confidence: prob[best] * 100 };
}

// ---- كلمات ASL: نفس model/training/asl_words_features.py ----
const FRAMES = 32;
const N_POSE = 9;
const N_PTS = N_POSE + 42;
const FEATURES = N_PTS * 3;
const WORD_NAMES: Record<string, string> = {
  "W.H.A.T": "what",
  THANKYOU: "thank you",
  DONTKNOW: "don't know",
  WHATFOR1: "what for",
  ROCKINGCHAIR1: "rocking chair",
};
const wordName = (label: string) => WORD_NAMES[label] ?? label.replace(/[0-9]+$/, "").toLowerCase();

function normalizeSequence(seq: number[][]): Float32Array {
  const out = new Float32Array(FRAMES * FEATURES);
  const present = (f: number, k: number) => {
    const b = k * 3;
    return Math.abs(seq[f][b]) + Math.abs(seq[f][b + 1]) + Math.abs(seq[f][b + 2]) > 0;
  };
  let center = [0, 0, 0];
  let width = 0.3;
  const okFrames = seq.map((_, f) => present(f, 1) && present(f, 2));
  const nOk = okFrames.filter(Boolean).length;
  if (nOk) {
    const c = [0, 0, 0];
    let w = 0;
    seq.forEach((fr, f) => {
      if (!okFrames[f]) return;
      for (let d = 0; d < 3; d++) c[d] += (fr[3 + d] + fr[6 + d]) / (2 * nOk);
      w += Math.hypot(fr[3] - fr[6], fr[4] - fr[7]) / nOk;
    });
    center = c;
    width = w;
  } else {
    const c = [0, 0, 0];
    let n = 0;
    seq.forEach((fr, f) => {
      for (let k = 0; k < N_PTS; k++)
        if (present(f, k)) {
          for (let d = 0; d < 3; d++) c[d] += fr[k * 3 + d];
          n++;
        }
    });
    if (n) center = c.map((v) => v / n);
  }
  width = Math.max(width, 1e-3);
  seq.forEach((fr, f) => {
    for (let k = 0; k < N_PTS; k++) {
      if (!present(f, k)) continue;
      for (let d = 0; d < 3; d++)
        out[f * FEATURES + k * 3 + d] = (fr[k * 3 + d] - center[d]) / width;
    }
  });
  return out;
}

function mirrorSequence(norm: Float32Array): Float32Array {
  const out = new Float32Array(norm.length);
  const poseSwap = [0, 2, 1, 4, 3, 6, 5, 8, 7]; // كتف، مرفق، رسغ، ورك
  const src = (k: number) => (k < N_POSE ? poseSwap[k] : k < N_POSE + 21 ? k + 21 : k - 21); // اليمنى ↔ اليسرى
  for (let f = 0; f < FRAMES; f++)
    for (let k = 0; k < N_PTS; k++) {
      const s = f * FEATURES + src(k) * 3;
      const t = f * FEATURES + k * 3;
      out[t] = -norm[s];
      out[t + 1] = norm[s + 1];
      out[t + 2] = norm[s + 2];
    }
  return out;
}

// numpy.percentile (الافتراضي: linear)
function percentile(sorted: number[], q: number) {
  const pos = ((sorted.length - 1) * q) / 100;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function handMotion(norm: Float32Array) {
  let best = 0;
  for (const start of [N_POSE, N_POSE + 21]) {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let f = 0; f < FRAMES; f++) {
      const x = norm[f * FEATURES + start * 3];
      const y = norm[f * FEATURES + start * 3 + 1];
      if (Math.abs(x) + Math.abs(y) > 0) {
        xs.push(x);
        ys.push(y);
      }
    }
    if (xs.length < 4) continue;
    xs.sort((a, b) => a - b);
    ys.sort((a, b) => a - b);
    const dx = percentile(xs, 95) - percentile(xs, 5);
    const dy = percentile(ys, 95) - percentile(ys, 5);
    best = Math.max(best, Math.hypot(dx, dy));
  }
  return best;
}

/** كلمة ASL من حركة كاملة 32 لقطة (نفس /predict-asl-word) */
export async function predictAslWord(frames: number[][]): Promise<WordPrediction> {
  if (USE_SERVER) return post("/predict-asl-word", { frames });
  const empty = { prediction: "", confidence: 0, motion: 0, top: [] };
  const m = await loadModel("asl_words");
  if (!m || frames.length !== FRAMES || frames.some((f) => f.length !== FEATURES)) return empty;
  const norm = normalizeSequence(frames);
  const data = new Float32Array(2 * norm.length);
  data.set(norm);
  data.set(mirrorSequence(norm), norm.length);
  const prob = meanRows(await run(m, data, [2, FRAMES, FEATURES]), 2);
  const order = Array.from(prob.keys())
    .sort((a, b) => prob[b] - prob[a])
    .slice(0, 3);
  return {
    prediction: wordName(m.classes[order[0]]),
    confidence: prob[order[0]] * 100,
    motion: handMotion(norm),
    top: order.map((i) => ({ word: wordName(m.classes[i]), confidence: prob[i] * 100 })),
  };
}

// للاختبارات فقط
export const _internal = { normalizeSequence, mirrorSequence, handMotion, wordName };
