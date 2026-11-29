# إيماء · EMAA

تطبيق ترجمة لغة الإشارة (العربية ArSL والأمريكية ASL) مع أفاتار سعودي ثلاثي الأبعاد ومساعد ذكي.

## التشغيل (أمر واحد)

يحتاج Node 20 أو أحدث بس (البايثون صار اختياري).

```
git clone https://github.com/manaralnuqaydan/version-2-emaa.git
cd version-2-emaa
npm install
npm run dev
```

ثم افتح `http://localhost:8080`.

- الموديلات وتتبع اليد يشتغلون داخل المتصفح نفسه: ما يحتاج خادم ولا إنترنت، والفيديو ما يطلع من الجهاز.
- `npm run dev` ينسخ الموديلات وملفات تتبع اليد لـ `public/` (scripts/copy-assets.mjs) ويشغّل الواجهة.
- ملفات كلمات ASL المرخصة (`model/asl_words.onnx`، `model/asl_words_classes.json`، `public/data/asl_word_motions.json`) تنحط يدويًا وما تنرفع على GitHub أبدًا.
- خادم البايثون القديم اختياري: `EMAA_SERVER=1 npm run dev` مع `VITE_SIGN_API_URL=http://localhost:8000`.

## النشر أونلاين (رابط + باركود)

```
npm run build
```

يطلع موقع ثابت كامل في `dist/client` (فيه الموديلات من جهازك). ارفعوا المجلد هذا على Cloudflare Pages
(Workers & Pages ← Create ← Pages ← Upload assets). ما يحتاج خادم.

## ترتيب الملفات

```
src/                 الواجهة (React + TanStack + Vite)
  routes/            الصفحات: /home  /modes  /chat (نص ← إشارة)  /camera (إشارة ← نص)
  components/screens/  الشاشات (ChatScreen = نص ← إشارة، CameraScreen = إشارة ← نص)
  i18n/              نصوص العربي والإنجليزي
public/              الأفاتار avatar.fbx وأشكال اليد
model/               خادم البايثون (FastAPI)
  api.py             الخادم
  model.onnx classes.json phrases_model.pkl   الموديلات المدربة
  tests/             اختبارات الخادم
  training/          سكربتات التدريب وتجهيز الداتا (ما يحتاجها التشغيل)
scripts/dev.mjs      تشغيل الواجهة والخادم بأمر واحد
docs/                التوثيق، والملخص النهائي في docs/08-final-report.md
tests/               اختبارات الواجهة
```

## الاختبارات

```
npm test
cd model && .venv/Scripts/python -m pip install pytest httpx && .venv/Scripts/python -m pytest tests
```
(على ماك ولينكس: `.venv/bin/python` بدل `.venv/Scripts/python`)
