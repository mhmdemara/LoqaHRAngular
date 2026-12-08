/**
 * ============================================================================
 *  ملف الهوية الوحيد للتطبيق  |  THE single brand / identity file
 * ============================================================================
 *
 *  كل ما يخص الهوية يُعدَّل من هنا فقط:
 *    - الاسم والوصف وبيانات التواصل
 *    - مسارات اللوجو والأيقونات والـ favicon (الملفات نفسها في src/assets/brand/)
 *    - الألوان (الأساسية + درجاتها + ألوان الحالات + المحايدة)
 *    - الخطوط والزوايا وألوان الرسوم البيانية
 *
 *  بعد التعديل:
 *    npm start / npm run build   ← يطبّق التغيير تلقائيًا (prestart / prebuild)
 *    npm run brand               ← لتطبيقه يدويًا (مثلًا أثناء تشغيل ng serve)
 *
 *  الأمر يولّد تلقائيًا (لا تعدّلها يدويًا):
 *    src/brand/generated/_brand-tokens.scss   متغيرات Sass للثيم
 *    src/brand/generated/_brand-root.scss     متغيرات CSS  (--brand-*)
 *    src/brand/generated/brand.tokens.ts      القيم النهائية لاستخدامها في TS
 *    src/index.html                            العنوان، الوصف، theme-color، الأيقونات
 *
 *  الألوان: الحقل main إلزامي، والباقي (dark / darker / light / lighter / contrast)
 *  اختياري. إذا حذفته يُشتق تلقائيًا من main. لذلك عند تغيير الهوية يكفي غالبًا
 *  تغيير main وحذف الدرجات المكتوبة يدويًا، أو تعديلها إن أردت تحكمًا دقيقًا.
 *
 *  ملاحظة: هذا الملف بيانات فقط. لا تضف إليه أي import.
 * ============================================================================
 */

export const BRAND_CONFIG = {
  // ---------------------------------------------------------------- الاسم
  name: 'LoqaHR',
  nameAr: 'لُقى',
  /** عنوان تبويب المتصفح */
  appTitle: 'لُقى | LoqaHR',
  /** الوصف لمحركات البحث */
  description:
    'لُقى LoqaHR - منصة سحابية متكاملة لشؤون الموظفين والخدمات الذاتية: الإجازات، الحضور، الاعتمادات، التقييم 360، والتوظيف.',
  /** وصف قصير عند مشاركة الرابط (og:description) */
  shortDescription: 'منصة متكاملة لشؤون الموظفين والخدمات الذاتية',
  /** لغة الصفحة الافتراضية (وسم html lang) */
  defaultLang: 'ar',

  // ---------------------------------------------------------------- التواصل
  contact: {
    salesEmail: 'sales@Loqahr.com',
    salesPhone: '+966 50 000 0000',
  },

  // ------------------------------------------------- اللوجو وملفات الهوية
  // ضع الملفات في src/assets/brand/ واكتب أسماءها هنا.
  assets: {
    /** اللوجو الأفقي (للخلفيات الفاتحة) */
    logo: 'assets/brand/logo.svg',
    /** اللوجو الأفقي (للخلفيات الداكنة) */
    logoOnDark: 'assets/brand/logo-white.svg',
    /** اللوجو ثنائي اللغة (القائمة الجانبية، المدونة) */
    logoBilingual: 'assets/brand/logo-bilingual.svg',
    /** اللوجو ثنائي اللغة على خلفية داكنة (شاشة الدخول، الفوتر) */
    logoBilingualOnDark: 'assets/brand/logo-bilingual-white.svg',
    /** الرمز فقط (القائمة المصغرة + أيقونة SVG للمتصفح) */
    logoMark: 'assets/brand/logo-icon.svg',
    /** أيقونة PNG مربعة: apple-touch-icon وصورة المشاركة */
    appIcon: 'assets/brand/icon-256.png',
    /** favicon.ico */
    favicon: 'assets/brand/favicon.ico',
  },

  // ---------------------------------------------------------------- الألوان
  colors: {
    /** اللون الرئيسي: الأزرار، الروابط، الشريط الجانبي النشط، الثيم */
    primary: {
      main: '#105B5A',
      dark: '#0C4847',
      darker: '#0B3D3C',
      light: '#DDF1EC',
      lighter: '#EAF6F3',
      contrast: '#FFFFFF',
    },
    /** اللون الثانوي (accent في Material) */
    secondary: {
      main: '#80D4C1',
      dark: '#5FC2AC',
      light: '#D5F2EA',
      lighter: '#E6F7F3',
      contrast: '#0B3D3C',
    },
    /** لون إبراز للحظات الإيجابية والتركيز (focus) */
    accent: {
      main: '#F4B860',
      dark: '#B45309',
      light: '#FDE68A',
      lighter: '#FEF4E3',
    },

    // ------------------------------------------------ ألوان الحالات
    success: { main: '#2EAB67', dark: '#16803C', light: '#BBF7D0', lighter: '#ECFDF3' },
    warning: { main: '#F4B860', dark: '#B45309', light: '#FED7AA', lighter: '#FFFBEB' },
    danger: { main: '#E70028', dark: '#B91C1C', light: '#FECACA', lighter: '#FEF2F2' },
    info: { main: '#1A6FB5', light: '#BFDBFE', lighter: '#E5F3FF' },
  },

  /** الألوان المحايدة: النصوص والحدود والخلفيات */
  neutrals: {
    /** أغمق نص (العناوين) */
    ink: '#0B2E2D',
    /** النص الأساسي */
    text: '#1E2B2B',
    /** نص ثانوي */
    textMuted: '#4D6362',
    /** نص خافت / تلميحات */
    textSubtle: '#7F9594',
    /** حدود الحقول والبطاقات */
    border: '#DCE6E4',
    /** حدود خفيفة / فواصل */
    borderSoft: '#E3ECEA',
    /** خلفية الصفحة */
    background: '#F4F8F7',
    /** خلفية البطاقات */
    surface: '#FFFFFF',
    /** خلفية مظللة خفيفة (ترويسات، صفوف) */
    surfaceSoft: '#F3F8F6',
    /** خلفية عند المرور (hover) */
    hover: '#F1F7F6',
  },

  // ---------------------------------------------------------------- الخطوط
  // الخطوط الحالية مضمّنة من npm في angular.json ("styles").
  // لاستخدام خط آخر من Google Fonts مثلًا: ضع رابطه في stylesheetUrl واكتب اسمه هنا.
  fonts: {
    latin: ['Inter Variable', 'Inter'],
    arabic: ['IBM Plex Sans Arabic'],
    fallback: ['Helvetica Neue', 'system-ui', 'sans-serif'],
    stylesheetUrl: '',
  },

  // ---------------------------------------------------------------- الشكل
  shape: {
    /** زوايا الأزرار والحقول (px) */
    radius: 8,
    /** زوايا البطاقات والقوائم (px) */
    radiusLg: 12,
  },

  // ---------------------------------------------------------- الرسوم البيانية
  // ألوان السلاسل بترتيب ثابت. السلسلة السابعة وما بعدها تأخذ chartOther.
  charts: {
    palette: ['#008C7E', '#D98E1F', '#2F6FC0', '#E0664A', '#8A5CC9', '#4E9F2A'],
    other: '#9AA5A4',
  },
};

export type BrandConfig = typeof BRAND_CONFIG;
