# Clinic Space

منصة التدريب السريري والمحاكاة النفسية (React + Vite PWA، Supabase، Capacitor Android).

- `npm run dev`: تشغيل محلي على http://localhost:5180
- `npm test`: اختبارات المحتوى والتقييم
- `npm run build`: بناء نسخة الويب في `dist/`
- الأندرويد: وسم `v*` على GitHub يبني `clinic-space.apk` ويضعه في Releases.
- الأيقونات: `python scripts/make-icons.py`

المحتوى السريري في `src/data/` (حالات التشخيص، سيناريوهات المقابلة، المكتبة). كل المرضى افتراضيون.
قاعدة البيانات: `supabase/migrations/`.
