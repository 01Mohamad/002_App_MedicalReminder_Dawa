# دواء — تطبيق تذكير الأدوية (Firebase/Firestore)

التطبيق أصبح متصل بقاعدة بيانات Firestore بدل التخزين المؤقت بالذاكرة. بيانات الأدوية وحالة الجرعات (أخذت/تخطّيت) بتنحفظ بشكل دائم لكل جهاز.

## 1. أنشئ مشروع Firebase
1. روح على https://console.firebase.google.com وسوّي مشروع جديد.
2. من **Build → Authentication → Sign-in method** فعّل **Anonymous**.
3. من **Build → Firestore Database** أنشئ قاعدة بيانات (Production mode كويس).
4. من **Project settings → General → Your apps** ضيف تطبيق ويب (</> Web) واحصل على `firebaseConfig`.

## 2. اربط المفاتيح بالمشروع
انسخ `.env.example` باسم `.env` وعبّي القيم من `firebaseConfig`:

```
cp .env.example .env
```

```
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## 3. قواعد الأمان (Firestore Rules)
حط محتوى ملف `firestore.rules` بتبويب **Firestore Database → Rules** بالكونسول وانشرها. هاي القواعد بتضمن إنه كل جهاز/مستخدم يوصل بس لبياناته (`users/{uid}/...`).

## 4. شغّل المشروع محلياً
```
npm install
npm run dev
```

## بنية البيانات
- `users/{uid}/meds/{medId}` — كل دواء وجدوله.
- `users/{uid}/statusLog/{YYYY-MM-DD}` — حالة جرعات كل يوم (`entries: { doseId: 'taken' | 'skipped' }`).

أول ما تفتح التطبيق وما في أدوية مسجّلة، بينزرع 3 أدوية تجريبية تلقائياً بقاعدة البيانات. سجل التقويم (شاشة "السجل") بيعرض بيانات حقيقية للأيام يلي فيها استخدام فعلي، وبيانات تجريبية ثابتة للأيام يلي قبل هيك (للعرض بس).

## ملاحظة أمان
رمز الـ PIN (`1234` بشاشة القفل) لسا تجريبي محلي بالواجهة فقط — مش مربوط بأي تحقق فعلي عبر الباكند.
