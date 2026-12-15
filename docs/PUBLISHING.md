# COWLY — دليل النشر (Publishing Guide)

> الحالة: تجهيز للنشر. لم يُبنَ التطبيق بعد على EAS ولم يُنشر في أي متجر.
> الأسعار والرسوم أدناه **غير مذكورة عمداً** — راجع صفحات Expo وGoogle وApple
> الرسمية وقت التنفيذ لأنها تتغير.

## 1) الحسابات المطلوبة

| الحساب | الغرض | ملاحظات |
|---|---|---|
| Expo (expo.dev) | بناء التطبيق عبر EAS Build وإرساله | خطة مجانية للبدء؛ حدود البناء حسب الخطة |
| Google Play Console | نشر Android | حساب مطوّر برسوم تسجيل لمرة واحدة + تحقق هوية |
| Apple Developer Program | نشر iOS | اشتراك سنوي + تحقق هوية؛ يلزم جهاز/حساب Apple |
| Supabase | قاعدة البيانات والمصادقة والتخزين | المشروع الحي `cowly` موجود (خطة مجانية) |

## 2) إعداد EAS لأول مرة

```bash
npm install -g eas-cli        # أو استخدم npx eas-cli
cd apps/mobile
eas login                     # بحساب Expo الخاص بالمالك
eas init                      # يربط المشروع ويضيف extra.eas.projectId إلى app.json
eas credentials               # إدارة مفاتيح توقيع Android وشهادات iOS
```

- معرّف الحزمة الحالي: `com.cowly.app` (Android package + iOS bundle ID).
  تأكد منه قبل أول نشر؛ تغييره بعد النشر يعني تطبيقاً جديداً في المتجر.
- متغيرات البيئة للبناء: أضف في EAS (Environment variables) قيم
  `EXPO_PUBLIC_SUPABASE_URL` و`EXPO_PUBLIC_SUPABASE_ANON_KEY` نفسها الموجودة
  في `apps/mobile/.env` محلياً. لا تضع أي مفتاح service-role في التطبيق.
- الإشعارات عن بُعد: بعد `eas init` فعّل Push credentials من
  `eas credentials` (FCM لـAndroid وAPNs لـiOS). التذكيرات المحلية تعمل دونها.

## 3) البناء

ملفات التعريف جاهزة في `apps/mobile/eas.json`:

```bash
cd apps/mobile
eas build --profile preview --platform android     # APK للتجربة الداخلية
eas build --profile production --platform android  # AAB لمتجر Google Play
eas build --profile production --platform ios      # بناء iOS للمتجر
```

- جرّب APK الـpreview على جهاز Android فعلي أولاً (تسجيل، مزرعة، بقرة،
  حليب، سوق، دفع شام كاش تجريبي، دون إنترنت ثم مزامنة).
- iOS: يلزم حساب Apple Developer فعّال قبل بناء الإنتاج؛ بناء المحاكي
  (simulator) في ملف preview لا يُنشر في المتجر.

## 4) الإرسال إلى المتاجر

```bash
eas submit --profile production --platform android   # يحتاج مفتاح حساب خدمة Google Play
eas submit --profile production --platform ios       # يحتاج بيانات App Store Connect
```

أو ارفع الملفات يدوياً من لوحتي Play Console وApp Store Connect.

### Google Play
1. أنشئ التطبيق في Play Console (الاسم COWLY، اللغة الافتراضية العربية).
2. أكمل: وصف المتجر (مسودة أدناه)، لقطات شاشة هاتف، أيقونة 512×512
   (من `apps/mobile/assets/icon.png`)، صورة مميزة، تصنيف المحتوى،
   نموذج أمان البيانات Data safety، سياسة الخصوصية (رابط عام من
   `docs/PRIVACY_POLICY.md` بعد استضافتها)، الفئة: أعمال/إنتاجية.
3. ارفع AAB إلى مسار اختبار داخلي أولاً، اختبر، ثم روّج للإنتاج.
4. ملاحظة الدفع: الاشتراكات تُدفع يدوياً خارج التطبيق (شام كاش بمراجعة
   بشرية). راجع سياسة Google Play للدفعات قبل الإطلاق وصرّح بدقة في
   نموذج البيانات؛ قد تتطلب المتاجر نظام دفعها للخدمات الرقمية داخل
   التطبيق بحسب السوق — تحقق من السياسة الحالية قبل الاعتماد على الدفع
   اليدوي وحده.

### Apple App Store
1. أنشئ سجل التطبيق في App Store Connect بنفس bundle ID.
2. أكمل: الوصف والكلمات المفتاحية (مسودة أدناه)، لقطات شاشة بالمقاسات
   المطلوبة، أيقونة 1024×1024 (`assets/icon.png`)، تسميات الخصوصية
   App Privacy، سياسة الخصوصية، الفئة: أعمال.
3. ارفع البناء عبر EAS Submit أو Transporter، اختبر عبر TestFlight،
   ثم قدّم للمراجعة. ملاحظة الدفع اليدوي أعلاه تنطبق على Apple أيضاً
   (إرشادات المراجعة 3.1.1) — راجعها قبل التقديم.

## 5) مسودة صفحة المتجر (من المزايا الحقيقية فقط)

**الاسم:** COWLY — إدارة مزارع الأبقار
**العنوان الفرعي:** نظام تشغيل تربية الأبقار

**الوصف (عربي):**
COWLY منصة متكاملة لإدارة مزارع الأبقار: سجلات القطيع وصور الأبقار،
إنتاج الحليب صباحاً ومساءً مع رسوم بيانية وتقارير، الرعاية البيطرية
والتطعيمات والمتابعات، التلقيح والولادات، الأعلاف والمخزون، المالية
والفواتير، سوق للمنتجات والخدمات الزراعية مع الطلبات والمفضلة،
بوابات للطبيب البيطري وشركات الألبان بموافقة صاحب المزرعة، مساعد
Cow AI يلخص بيانات مزرعتك، إشعارات وتذكيرات، وعمل دون إنترنت مع
مزامنة عند عودة الاتصال. الاشتراكات المدفوعة تُفعَّل بعد مراجعة
إدارة المنصة لعملية التحويل اليدوية.

**الكلمات المفتاحية:** أبقار، مزرعة، حليب، ألبان، بيطري، أعلاف، قطيع،
cattle, dairy, farm, milk, herd, livestock

**Name:** COWLY — Cattle Farm Management
**Subtitle:** The Operating System for Cattle Farming

**Description (English):**
COWLY is an integrated platform for cattle farms: herd records and cow
photos, morning/evening milk production with charts and reports,
veterinary care, vaccinations and follow-ups, insemination and calving,
feed and inventory, finance and invoices, a marketplace for agricultural
products and services with orders and favorites, veterinarian and dairy
company portals gated by farm-owner approval, a Cow AI assistant that
summarizes your own farm data, notifications and reminders, and offline
work with sync when connectivity returns. Paid subscriptions activate
after the platform team reviews your manual transfer.

## 6) قائمة ما قبل الإطلاق

- [ ] اختبار فعلي كامل على Android وiOS ضد مشروع Supabase الحي.
- [ ] المالك يعدّل من لوحة `/admin` (تبقى فارغة حتى يفعل):
      أسعار الباقات وعملتها وحدودها، رمز Sham Cash الرسمي واسم
      المستفيد وتعليمات التحويل، صفحة المؤسس أحمد الحرك بصورته
      ونبذته الحقيقية ونشرها.
- [ ] ترقية حساب المالك إلى `platform_admin` (انظر `docs/SETUP.md`)
      والتحقق من دخول `/admin` ومراجعة دفعة تجريبية كاملة.
- [ ] استضافة سياسة الخصوصية على رابط عام وإضافتها للمتجرين.
- [ ] لقطات شاشة حقيقية من التطبيق لصفحتي المتجر.
- [ ] تفعيل Push credentials في EAS واختبار إشعار فعلي.
- [ ] نسخ احتياطي لقاعدة البيانات ومراجعة حدود خطة Supabase.
- [ ] مراجعة سياسات الدفع في المتجرين بخصوص الدفع اليدوي.
- [ ] حسابا Google Play وApple Developer والتحقق من الهوية.
