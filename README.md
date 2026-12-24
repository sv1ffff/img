# img

Compress and resize images in the browser. Pick photos, choose a quality and a longest side, get smaller files back. Nothing is uploaded and nothing is kept.

Live: https://img.saiff.cyou

## What it does

- Drop any number of images; each one is re-encoded on the spot and shown with before → after size and the saving.
- Quality from 30 to 95, output format (keep, JPEG, WebP) and a longest-side cap of 800, 1200, 1600 or 2400 px.
- Change a setting and every image is re-compressed with it, so you can see the trade-off instead of guessing.
- Download files one by one or all at once. Filenames stay recognisable: `photo-1-small.jpg`.
- English by default with a full Arabic RTL interface, light and dark themes, installable PWA that works offline.

## Design plan

- **Type**: Space Grotesk for everything, weights 400–700. Arabic switches to IBM Plex Sans Arabic.
- **Palette**: canvas `#EFF1F4`, surface white, ink `#0C0F14`, muted `#5C6474`, brand indigo `#3B2BFF`, success green `#0F9D6E`. Dark theme inverts the neutrals and lifts the brand to `#8F82FF`.
- **Order**: one statement headline, the live saving panel beside it, the drop zone, the settings, the results, then how it works.
- **The moment**: the saving counter. It counts up to the real percentage and the bar underneath fills with it, so the product's promise is the first thing that moves.

Motion is GSAP: an entrance stagger on first paint, a counter tween on the saving, and scroll-triggered reveals for the explainer. Everything runs inside `gsap.matchMedia('(prefers-reduced-motion: no-preference)')`, so nothing moves for people who asked it not to.

## Stack

Vite, React, TypeScript, Tailwind CSS and GSAP. Static output on Cloudflare Pages. The work is `createImageBitmap` → canvas → `toBlob`, all local.

Type: Space Grotesk and IBM Plex Sans Arabic, self-hosted, SIL Open Font License.

## Run it

```bash
npm install
npm run dev
```

```bash
npm run build
npm run preview
```

Deploy (Cloudflare Pages project `img`):

```bash
npx wrangler pages deploy dist --project-name=img
```
