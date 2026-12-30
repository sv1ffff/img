import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { Lang, Theme } from './store-types'
import { fmtInt, fmtSize, strings, type T } from './i18n'

gsap.registerPlugin(ScrollTrigger)

type Options = { quality: number; format: 'keep' | 'image/jpeg' | 'image/webp'; maxDim: number }

type Item = {
  id: string
  name: string
  before: number
  preview: string
  w: number
  h: number
  out?: { url: string; size: number; w: number; h: number; ext: string }
  busy?: boolean
  failed?: boolean
}

const extOf = (mime: string) => (mime === 'image/webp' ? 'webp' : mime === 'image/png' ? 'png' : 'jpg')

async function compress(file: File, o: Options) {
  const bitmap = await createImageBitmap(file)
  let width = bitmap.width
  let height = bitmap.height
  const longest = Math.max(width, height)
  if (o.maxDim > 0 && longest > o.maxDim) {
    const scale = o.maxDim / longest
    width = Math.round(width * scale)
    height = Math.round(height * scale)
  }
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const mime =
    o.format === 'keep'
      ? file.type === 'image/png'
        ? 'image/png'
        : file.type === 'image/webp'
          ? 'image/webp'
          : 'image/jpeg'
      : o.format
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, o.quality))
  if (!blob) throw new Error('encode failed')
  return { url: URL.createObjectURL(blob), size: blob.size, w: width, h: height, ext: extOf(mime) }
}

export default function App() {
  const [lang, setLang] = useState<Lang>('en')
  const [theme, setTheme] = useState<Theme>(() =>
    window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  )
  const [items, setItems] = useState<Item[]>([])
  const [quality, setQuality] = useState(0.75)
  const [format, setFormat] = useState<Options['format']>('keep')
  const [maxDim, setMaxDim] = useState(1600)
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const statRef = useRef<HTMLSpanElement>(null)
  const rootRef = useRef<HTMLDivElement>(null)

  const t: T = (k) => strings[lang][k] ?? k
  const options: Options = useMemo(() => ({ quality, format, maxDim }), [quality, format, maxDim])

  useEffect(() => {
    const el = document.documentElement
    el.dataset.theme = theme
    el.lang = lang
    el.dir = lang === 'ar' ? 'rtl' : 'ltr'
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0b0e13' : '#EFF1F4')
  }, [theme, lang])

  useEffect(() => {
    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.reveal', { y: 16, opacity: 0, duration: 0.55, ease: 'power2.out', stagger: 0.06 })
      gsap.utils.toArray<HTMLElement>('.scroll-reveal').forEach((el) => {
        gsap.from(el, {
          y: 24,
          opacity: 0,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: { trigger: el, start: 'top 88%', once: true }
        })
      })
    })
    return () => {
      mm.revert()
      ScrollTrigger.getAll().forEach((s) => s.kill())
    }
  }, [lang])

  const totals = useMemo(() => {
    const done = items.filter((i) => i.out)
    const before = done.reduce((a, i) => a + i.before, 0)
    const after = done.reduce((a, i) => a + (i.out?.size ?? 0), 0)
    const pct = before > 0 ? Math.max(0, Math.round((1 - after / before) * 100)) : 0
    return { before, after, pct }
  }, [items])

  useEffect(() => {
    if (!statRef.current) return
    const obj = { v: Number(statRef.current.dataset.v ?? 0) }
    const tween = gsap.to(obj, {
      v: totals.pct,
      duration: 0.7,
      ease: 'power2.out',
      onUpdate: () => {
        if (statRef.current) statRef.current.textContent = `${Math.round(obj.v)}%`
      }
    })
    if (statRef.current) statRef.current.dataset.v = String(totals.pct)
    return () => {
      tween.kill()
    }
  }, [totals.pct])

  async function run(list: Item[], o: Options) {
    for (const item of list) {
      try {
        const file = (item as Item & { file?: File }).file
        if (!file) continue
        const out = await compress(file, o)
        setItems((cur) =>
          cur.map((x) => (x.id === item.id ? { ...x, out, busy: false, failed: false } : x))
        )
      } catch {
        setItems((cur) => cur.map((x) => (x.id === item.id ? { ...x, busy: false, failed: true } : x)))
      }
    }
  }

  async function addFiles(files: FileList | File[]) {
    const fresh: Item[] = []
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue
      const id = Math.random().toString(36).slice(2, 9)
      fresh.push({
        id,
        name: file.name,
        before: file.size,
        preview: URL.createObjectURL(file),
        w: 0,
        h: 0,
        busy: true
      })
      ;(fresh[fresh.length - 1] as Item & { file?: File }).file = file
    }
    if (!fresh.length) return
    setItems((cur) => [...cur, ...fresh])
    await run(fresh, options)
  }

  useEffect(() => {
    if (!items.length) return
    const timer = window.setTimeout(() => {
      const withFiles = items.filter((i) => (i as Item & { file?: File }).file)
      if (withFiles.length) void run(withFiles, options)
    }, 220)
    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quality, format, maxDim])

  const downloadAll = () => {
    items
      .filter((i) => i.out)
      .forEach((item, index) => {
        window.setTimeout(() => {
          const a = document.createElement('a')
          a.href = item.out!.url
          a.download = `${item.name.replace(/\.[^.]+$/, '')}-small.${item.out!.ext}`
          a.click()
        }, index * 220)
      })
  }

  const field = 'rounded-xl border bg-[var(--canvas)] px-3 py-2 text-[13px] outline-none'

  return (
    <div ref={rootRef} className="relative min-h-full">
      <div className="mx-auto w-full max-w-[1080px] px-5 pb-16 pt-6 md:px-10 md:pt-8">
        <header className="flex items-center justify-between">
          <div className="flex items-baseline gap-2">
            <span className="display text-[26px] md:text-[30px]">img</span>
            <span
              className="pill px-2 py-0.5 text-[9.5px] uppercase tracking-[0.14em]"
              style={{ background: 'var(--brand-soft)', color: 'var(--brand)' }}
            >
              local
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="tap pill border px-3 py-1.5 text-[11px]"
              style={{ borderColor: 'var(--line)' }}
              aria-label={lang === 'en' ? 'التبديل للعربية' : 'Switch to English'}
            >
              {lang === 'en' ? 'ع' : 'EN'}
            </button>
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="tap pill border px-3 py-1.5 text-[11px]"
              style={{ borderColor: 'var(--line)' }}
              aria-label={theme === 'dark' ? t('light') : t('dark')}
            >
              {theme === 'dark' ? t('light') : t('dark')}
            </button>
          </div>
        </header>

        <section className="mt-12 grid gap-8 md:mt-16 md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:items-end">
          <div>
            <h1 className="reveal display whitespace-pre-line text-[40px] sm:text-[54px] md:text-[64px]">{t('hero')}</h1>
            <p className="reveal mt-5 max-w-[46ch] text-[14px] leading-relaxed" style={{ color: 'var(--muted)' }}>
              {t('hero_sub')}
            </p>
          </div>
          <div className="reveal card p-5">
            <div className="flex items-end gap-3">
              <span ref={statRef} className="display text-[46px] leading-none" style={{ color: 'var(--brand)' }} data-v={totals.pct}>
                {totals.pct}%
              </span>
              <span className="pb-1 text-[12px]" style={{ color: 'var(--muted)' }}>
                {t('total_saved')}
              </span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--canvas)' }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${totals.pct}%`, background: 'var(--brand)', transition: 'width .5s ease' }}
              />
            </div>
            <p className="mt-3 text-[11px]" style={{ color: 'var(--muted)' }}>
              <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                {totals.before > 0
                  ? `${fmtSize(totals.before)} → ${fmtSize(totals.after)}`
                  : `${fmtInt(lang, items.length)} ${t('files')}`}
              </span>
            </p>
          </div>
        </section>

        <section
          className="reveal mt-8"
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            void addFiles(e.dataTransfer.files)
          }}
        >
          <button
            onClick={() => inputRef.current?.click()}
            className="tap flex w-full flex-col items-center justify-center gap-2 rounded-[22px] border-2 border-dashed px-6 py-10 text-center"
            style={{
              borderColor: dragging ? 'var(--brand)' : 'var(--line)',
              background: dragging ? 'var(--brand-soft)' : 'var(--surface)'
            }}
          >
            <span className="text-[16px] font-medium">{t('drop')}</span>
            <span className="text-[12px]" style={{ color: 'var(--muted)' }}>
              {t('drop_sub')}
            </span>
          </button>
        </section>

        <section className="reveal card mt-4 p-4 md:p-5">
          <div className="grid gap-4 md:grid-cols-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                {t('quality')} · {fmtInt(lang, Math.round(quality * 100))}%
              </span>
              <input
                type="range"
                min={30}
                max={95}
                value={Math.round(quality * 100)}
                onChange={(e) => setQuality(Number(e.target.value) / 100)}
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                {t('format')}
              </span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as Options['format'])}
                className={field}
                style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
              >
                <option value="keep">{t('keep')}</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/webp">WebP</option>
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-[11px] uppercase tracking-[0.12em]" style={{ color: 'var(--muted)' }}>
                {t('max')} · {maxDim === 0 ? '—' : `${fmtInt(lang, maxDim)} px`}
              </span>
              <select
                value={maxDim}
                onChange={(e) => setMaxDim(Number(e.target.value))}
                className={field}
                style={{ borderColor: 'var(--line)', color: 'var(--ink)' }}
              >
                {[0, 800, 1200, 1600, 2400].map((v) => (
                  <option key={v} value={v}>
                    {v === 0 ? '—' : `${v} px`}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="mt-8">
          {items.length === 0 ? (
            <p className="text-[13px]" style={{ color: 'var(--muted)' }}>
              {t('empty')}
            </p>
          ) : (
            <>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
                  {fmtInt(lang, items.length)} {t('files')}
                </h2>
                <div className="flex items-center gap-4">
                  <button onClick={downloadAll} className="tap pill px-4 py-1.5 text-[11px]" style={{ background: 'var(--brand)', color: 'var(--canvas)' }}>
                    {t('download_all')}
                  </button>
                  <button
                    onClick={() => setItems([])}
                    className="tap text-[11px]"
                    style={{ color: 'var(--muted)' }}
                  >
                    {t('clear')}
                  </button>
                </div>
              </div>

              <ul className="grid gap-3 sm:grid-cols-2">
                {items.map((item) => {
                  const pct = item.out ? Math.max(0, Math.round((1 - item.out.size / item.before) * 100)) : 0
                  return (
                    <li key={item.id} className="card flex gap-3 p-3">
                      <img
                        src={item.out?.url ?? item.preview}
                        alt=""
                        className="h-[76px] w-[76px] shrink-0 rounded-xl object-cover"
                        style={{ background: 'var(--canvas)' }}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium" title={item.name}>
                          {item.name}
                        </p>
                        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px]" style={{ color: 'var(--muted)' }}>
                          {item.busy ? (
                            t('working')
                          ) : item.failed ? (
                            <span style={{ color: 'var(--brand)' }}>{t('error')}</span>
                          ) : (
                            <>
                              <span dir="ltr">
                                {fmtSize(item.before)} → {fmtSize(item.out?.size ?? item.before)}
                              </span>
                              {item.out && (
                                <span className="font-medium" style={{ color: 'var(--ok)' }}>
                                  −{fmtInt(lang, pct)}%
                                </span>
                              )}
                            </>
                          )}
                        </p>
                        <div className="mt-2 flex items-center gap-3">
                          {item.out && (
                            <a
                              href={item.out.url}
                              download={`${item.name.replace(/\.[^.]+$/, '')}-small.${item.out.ext}`}
                              className="tap pill px-3 py-1 text-[10.5px]"
                              style={{ background: 'var(--brand)', color: 'var(--canvas)' }}
                            >
                              {t('download')}
                            </a>
                          )}
                          {item.out && (
                            <span className="text-[10.5px]" style={{ color: 'var(--muted)' }} dir="ltr">
                              {fmtInt(lang, item.out.w)} × {fmtInt(lang, item.out.h)}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </section>

        <section className="mt-16">
          <h2 className="scroll-reveal text-[11px] uppercase tracking-[0.14em]" style={{ color: 'var(--muted)' }}>
            {t('how')}
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="scroll-reveal card p-5">
                <span className="display text-[26px]" style={{ color: 'var(--brand)' }}>
                  {String(n).padStart(2, '0')}
                </span>
                <h3 className="mt-2 text-[14px] font-medium">{t(`step${n}_t`)}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed" style={{ color: 'var(--muted)' }}>
                  {t(`step${n}_b`)}
                </p>
              </div>
            ))}
          </div>
        </section>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t pt-5 text-[11px]" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>
          <span>{t('note')}</span>
          <span>img · saiff.cyou</span>
        </footer>
        <div
          dir="ltr"
          className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[9.5px] uppercase tracking-[0.16em] text-[var(--muted)]"
        >
          <a href="https://saiff.cyou" target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
            Developed by Saif Fikry
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="https://instagram.com/ostrevon"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by Ostrevon"
            className="inline-flex items-center gap-1.5 hover:opacity-80"
          >
            <span>Powered by</span>
            <span
              aria-hidden="true"
              className="inline-block h-[11px] w-[70px]"
              style={{
                backgroundColor: 'currentColor',
                WebkitMaskImage: 'url(/ostrevon-wordmark.svg)',
                maskImage: 'url(/ostrevon-wordmark.svg)',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskSize: 'contain'
              }}
            />
          </a>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files) void addFiles(e.target.files)
          e.target.value = ''
        }}
      />
    </div>
  )
}
