import { chromium } from 'playwright'
const b = await chromium.launch()
const variants = [
  { name: 'desktop-en', w: 1440, h: 900, scale: 2, lang: 'en', theme: 'light' },
  { name: 'desktop-ar', w: 1440, h: 900, scale: 2, lang: 'ar', theme: 'dark' },
  { name: 'mobile-en', w: 390, h: 844, scale: 3, lang: 'en', theme: 'light' },
  { name: 'mobile-ar', w: 390, h: 844, scale: 3, lang: 'ar', theme: 'dark' }
]
for (const v of variants) {
  const ctx = await b.newContext({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: v.scale, isMobile: v.w < 500, hasTouch: v.w < 500 })
  const p = await ctx.newPage()
  await p.goto('https://img-2xf.pages.dev/', { waitUntil: 'networkidle' })
  if (v.theme === 'dark') await p.getByRole('button', { name: 'Dark' }).click({ timeout: 1200 }).catch(() => {})
  if (v.lang === 'ar') await p.getByRole('button', { name: 'التبديل للعربية' }).click({ timeout: 1200 }).catch(() => {})
  await p.setInputFiles('input[type=file]', ['/tmp/photo-1.jpg', '/tmp/photo-2.jpg', '/tmp/photo-3.jpg'])
  await p.waitForTimeout(2600)
  await p.screenshot({ path: `/downloads/img-${v.name}.png`, fullPage: v.w < 500 })
  console.log('saved', v.name)
  await ctx.close()
}
await b.close()
