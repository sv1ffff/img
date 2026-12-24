export type Lang = 'en' | 'ar'
export type Theme = 'light' | 'dark'

type Dict = Record<string, string>

const en: Dict = {
  tagline: 'smaller pictures, same look',
  hero: 'Ship the photo,\nnot the megapixels.',
  hero_sub: 'Compress and resize store photos, thumbnails and screenshots right in the browser. Nothing is uploaded, nothing is stored.',
  drop: 'Drop images here',
  drop_sub: 'or click to pick files',
  add: 'Add images',
  clear: 'Clear',
  controls: 'Settings',
  quality: 'Quality',
  format: 'Format',
  keep: 'Keep format',
  max: 'Longest side',
  original: 'Original',
  compressed: 'Compressed',
  saved: 'saved',
  download: 'Download',
  download_all: 'Download all',
  total_saved: 'Total saved',
  working: 'Compressing',
  empty: 'Your compressed images will show up here.',
  how: 'How it works',
  step1_t: 'Decode',
  step1_b: 'The browser reads the pixels of the file you picked. It never leaves the tab.',
  step2_t: 'Re-encode',
  step3_b: 'The picture is drawn again at the size and quality you chose, then handed back to you as a new file.',
  step2_b: 'Smoothing keeps the photo clean at a smaller pixel count, which is where most of the weight goes.',
  step3_t: 'Save',
  note: 'Runs on this device. No account, no upload, no limits.',
  no_result: 'Nothing to compress yet.',
  error: 'That file could not be decoded in this browser.',
  files: 'images',
  theme: 'Theme',
  light: 'Light',
  dark: 'Dark',
  hero_stat: 'average saving on a phone photo'
}

const ar: Dict = {
  tagline: 'صور أصغر، نفس الشكل',
  hero: 'ارفع الصورة،\nمش الميجابكسل.',
  hero_sub: 'اضغط وصغّر صور المنتجات والثامبنيلز والسكرين شوتس جوه المتصفح. مفيش رفع ولا تخزين على أي سيرفر.',
  drop: 'ارمي الصور هنا',
  drop_sub: 'أو دوس تختار ملفات',
  add: 'ضيف صور',
  clear: 'امسح',
  controls: 'الإعدادات',
  quality: 'الجودة',
  format: 'الصيغة',
  keep: 'نفس الصيغة',
  max: 'أطول ضلع',
  original: 'الأصل',
  compressed: 'بعد الضغط',
  saved: 'توفير',
  download: 'نزّل',
  download_all: 'نزّل الكل',
  total_saved: 'إجمالي التوفير',
  working: 'بيضغط',
  empty: 'الصور المضغوطة هتظهر هنا.',
  how: 'بيشتغل إزاي',
  step1_t: 'قراءة',
  step1_b: 'المتصفح بيقرا بكسلات الملف اللي اخترته. الملف نفسه مش بيطلع من التاب.',
  step2_t: 'إعادة ترميز',
  step2_b: 'الصورة بتترسم تاني بالمقاس والجودة اللي اخترتها، والتنعيم بيحافظ على الشكل مع بكسلات أقل.',
  step3_t: 'حفظ',
  step3_b: 'بتاخد الملف الجديد على جهازك مباشرة.',
  note: 'بيشتغل على الجهاز ده. مفيش حساب ولا رفع ولا حدود.',
  no_result: 'مفيش حاجة تتحول لسه.',
  error: 'الملف ده مش بيتقرا في المتصفح ده.',
  files: 'صور',
  theme: 'الوضع',
  light: 'فاتح',
  dark: 'غامق',
  hero_stat: 'متوسط التوفير في صورة موبايل'
}

export const strings: Record<Lang, Dict> = { en, ar }
export type T = (key: string) => string
export const fmtInt = (_lang: Lang, n: number) => new Intl.NumberFormat('en-US').format(n)
export const fmtSize = (bytes: number) => {
  if (bytes < 1024) return `${fmtInt('en', bytes)} B`
  if (bytes < 1024 * 1024) return `${fmtInt('en', Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
