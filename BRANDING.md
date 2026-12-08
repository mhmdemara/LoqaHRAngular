# تغيير هوية التطبيق

كل ما يخص الهوية يُعدَّل من ملف واحد:

```
src/brand/brand.config.ts
```

| ماذا تريد أن تغيّر؟ | أين؟ |
|---|---|
| الاسم (عربي / إنجليزي)، عنوان التبويب، الوصف | `name`, `nameAr`, `appTitle`, `description` |
| بريد وهاتف المبيعات | `contact` |
| اللوجو، الرمز، favicon، أيقونة التطبيق | ضع الملفات في `src/assets/brand/` واكتب أسماءها في `assets` |
| الألوان الأساسية والثانوية والإبراز | `colors.primary / secondary / accent` |
| ألوان الحالات (معتمد، معلّق، مرفوض، معلومات) | `colors.success / warning / danger / info` |
| النصوص والحدود والخلفيات | `neutrals` |
| الخطوط | `fonts` |
| زوايا الأزرار والبطاقات | `shape` |
| ألوان الرسوم البيانية | `charts` |

## خطوات تغيير الهوية

1. استبدل ملفات اللوجو في `src/assets/brand/`، أو أضف ملفات جديدة وحدّث مساراتها في `assets`.
2. عدّل الاسم والألوان في `brand.config.ts`.
   في كل لون الحقل `main` وحده إلزامي. إذا حذفت `dark` و `light` وبقية الدرجات تُشتق تلقائيًا من `main`، وإذا كتبتها تُستخدم كما هي.
3. شغّل `npm start`. يطبّق الهوية ثم يراقب ملف الهوية أثناء التشغيل، فأي تعديل تحفظه يظهر خلال ثوانٍ.
   - إذا شغّلت التطبيق بـ `ng serve` مباشرة أو من المحرر فلن تتحدث الألوان. شغّل `npm run brand` بعد كل تعديل، أو اترك `npm run brand:watch` يعمل في نافذة أخرى.
   - قبل النشر يكفي `npm run build`، فهو يطبّق الهوية تلقائيًا.
   - **تأكد سريعًا:** افتح `src/brand/generated/_brand-root.scss`. إذا كانت قيمة `--brand-primary` فيه لا تطابق `primary.main` فالهوية لم تُطبَّق بعد.

## كيف يعمل

يقرأ الأمر `npm run brand` (`scripts/brand-sync.mjs`) ملف الإعدادات ويولّد الملفات التالية. لا تعدّلها يدويًا:

- `src/brand/generated/_brand-tokens.scss`: متغيرات Sass لثيم Angular Material.
- `src/brand/generated/_brand-root.scss`: متغيرات CSS باسم `--brand-*`، مثل `--brand-primary` و `--brand-text-muted` و `--brand-danger-lighter` و `--brand-font`.
- `src/brand/generated/brand.tokens.ts`: القيم النهائية لاستخدامها في TypeScript.
- `src/index.html`: العنوان والوصف و `theme-color` والأيقونات وصورة المشاركة، في الجزء المحصور بين `brand:start` و `brand:end`.

أما اسم المنتج داخل ملفات الترجمة فيُكتب `%BRAND%` و `%BRAND_AR%`، ويُستبدل تلقائيًا عند تحميل الترجمة.

## قواعد للمطورين عند إضافة شاشات جديدة

- **في SCSS والقوالب:** استخدم متغيرات CSS ولا تكتب أي لون مباشرة.
  ```scss
  color: var(--brand-primary);
  background: var(--brand-surface-soft);
  border: 1px solid var(--brand-border);
  background: color-mix(in srgb, var(--brand-primary) 10%, transparent); // شفافية
  ```
- **في ملفات SCSS العامة** (`src/assets/scss`) متاحة متغيرات Sass مثل `$primary` و `$brand-primary` للدوال مثل `darken()`.
- **في TypeScript** (ApexCharts، نوافذ الطباعة) استورد القيم من `src/base/config/brand`:
  ```ts
  import { BRAND_COLORS, CHART_UI, chartColors, REQUEST_STATUS_COLORS } from 'src/base/config/brand';
  ```
- **اللوجو في القوالب:** أضف `readonly brand = BRAND_UI;` إلى المكوّن، ثم:
  ```html
  <img [src]="brand.logoBilingual" [alt]="brand.fullName" />
  ```

## ملاحظات

- ملفات اللوجو SVG تحمل ألوانها بداخلها، لذلك عند تغيير الهوية تُستبدل الملفات نفسها.
- لتغيير الخطوط المضمّنة من npm عدّل قائمة `styles` في `angular.json`، أو ضع رابط Google Fonts في `fonts.stylesheetUrl`.
