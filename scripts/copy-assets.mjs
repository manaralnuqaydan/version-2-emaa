// ينسخ ملفات الموديلات وتتبع اليد إلى public/ عشان تشتغل داخل المتصفح نفسه (بدون خادم وبدون إنترنت).
// يشتغل تلقائيًا مع npm run dev و npm run build. المجلدات الناتجة ما تنرفع على GitHub (.gitignore).
import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const log = (msg) => console.log(`\x1b[35m[emaa]\x1b[0m ${msg}`);

function copyInto(destDir, srcDir, files) {
  rmSync(destDir, { recursive: true, force: true });
  mkdirSync(destDir, { recursive: true });
  const copied = [];
  for (const f of files) {
    const src = join(srcDir, f);
    if (!existsSync(src)) continue;
    copyFileSync(src, join(destDir, f));
    copied.push(f);
  }
  return copied;
}

// 1) الموديلات المدربة. ملفات كلمات ASL مرخصة وموجودة على جهازكم فقط: إذا ما لقيناها نكمل بدونها.
const models = copyInto(join(root, "public", "models"), join(root, "model"), [
  "model.onnx",
  "classes.json",
  "asl_letters_camera.onnx",
  "asl_letters_camera_classes.json",
  "asl_words.onnx",
  "asl_words_classes.json",
]);
log(`الموديلات: ${models.filter((f) => f.endsWith(".onnx")).join("، ")}`);
if (!models.includes("asl_words.onnx"))
  log("ملاحظة: model/asl_words.onnx مو موجود، كلمات ASL بالكاميرا بتكون متوقفة");

// 2) MediaPipe Holistic (تتبع اليد والجسم). نترك pose_landmark_heavy لأنه كبير وما نستخدمه.
const holisticDir = join(root, "node_modules", "@mediapipe", "holistic");
copyInto(
  join(root, "public", "mediapipe", "holistic"),
  holisticDir,
  readdirSync(holisticDir).filter((f) => !/heavy|\.d\.ts$|\.md$|package\.json$/.test(f)),
);

// 3) محرك onnxruntime-web (ملف wasm واحد يكفي، بدون threads عشان يشتغل على أي جوال)
const ortDir = join(root, "node_modules", "onnxruntime-web", "dist");
copyInto(join(root, "public", "ort"), ortDir, ["ort-wasm-simd-threaded.wasm"]);
