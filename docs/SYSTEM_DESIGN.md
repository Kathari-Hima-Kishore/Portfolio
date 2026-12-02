# System Design — High Level

> Scope: architecture, runtime layers, decision flows, and cross-cutting contracts.
> For file-by-file responsibilities and "change X → edit Y" see [`CODE_MAP.md`](./CODE_MAP.md).

---

## 1. What this is

A single-page Next.js portfolio. One route (`/`), eight stacked sections, a 3D Spline
scene behind the content on desktop, a canvas starfield behind everything, and a
device-adaptive layout that switches between a **PC experience** (3D + phase dots +
zoom scaling) and a **mobile/tablet experience** (no 3D, top progress bar, natural
viewport).

**Design tension that drives most of the code:** the 4.6 MB Spline scene is expensive.
On hardware-accelerated desktops it is the centerpiece; on phones and on PCs without
hardware acceleration it is a liability. Nearly every conditional in the codebase
exists to decide *whether the 3D layer is allowed to exist*.

---

## 2. Stack

| Concern | Choice | Notes |
|---|---|---|
| Framework | Next.js 16.4.6, App Router, Turbopack | single route, no API routes |
| UI | React 19.3.1 + TypeScript | `'use client'` on everything interactive |
| Styling | Tailwind CSS v4 (`@config tailwind.config.js`) + plain CSS vars | neo-brutalist utility classes in `globals.css` |
| Smooth scroll | Lenis 1.3.27 | driven by GSAP's ticker |
| Animation | GSAP 3.15 + ScrollTrigger, framer-motion 14 | GSAP for scene choreography, framer for section entrances |
| 3D | `@splinetool/react-spline` + runtime 2.0.213 | scene loaded by URL, not imported |
| PDF | `pdfjs-dist` 6.5 | resume/cert viewing, worker served from `/workers/` |
| Analytics | `@vercel/analytics` | |

**Build-time constraint:** `next.config.js` sets `Content-Type: application/octet-stream`
+ `X-Content-Type-Options: nosniff` on `/*.spline` so browsers don't try to parse the
scene file as a font (this is the fix for the `Unsupported OpenType signature PK` class
of error — see §9 Known Issues).

---

## 3. Runtime layer model

Everything renders from `layout.tsx` outward-in. **Order matters** — later siblings
paint on top, and each layer can gate or wrap the ones inside it.

```
<html lang="en" class="dark">
└─ body (Inter, bg #000, overflow-x hidden)
   │
   ├─ <Analytics/>                          Vercel beacons
   │
   ├─ <PhoneLandscapeNotice/>   z=10000     GATE: phone sideways → block all
   ├─ <MobileNotice/>           z=9998      NOTICE: "visit on desktop" (session-scoped)
   │
   └─ <DeviceHandler>           z=9999      GATE: GPU-off disclaimer / power tip
      └─ <ScaleWrapper>                     SCALE: CSS zoom on PC 1024–1439px
         └─ <Home/>  (page.tsx)             THE PAGE
            └─ <SmoothScroll>  (Lenis)      scroll engine for the whole tree
               ├─ <Loader/>                 only while isLoading && mobile layout
               ├─ <SplineBackground/>       only when showSpline (PC)
               ├─ <ProgressBar/>            z=100, mobile layout only
               ├─ <PhaseIndicator/>         z=100, PC only
               ├─ <StarryBackground/>       z=-1, fixed canvas, always
               └─ <PortfolioSections/>      memo'd <main> holding the 8 sections
```

### Layer responsibilities

| Layer | Owns | Never does |
|---|---|---|
| `PhoneLandscapeNotice` | rotate-to-portrait gate, `body.overflow=hidden` while up | layout of the page |
| `MobileNotice` | one-time "simplified version" modal | anything persistent |
| `DeviceHandler` | GPU-off disclaimer, GPU-on power tip | 3D mounting decisions (it only *signals*) |
| `ScaleWrapper` | CSS `zoom` for PC 1024–1439px | mobile/tablet (explicitly passthrough) |
| `SmoothScroll` | Lenis instance + GSAP/ScrollTrigger sync | scroll *intervention* (no wheel capture) |
| `StarryBackground` | background canvas particle field | pointer events (`pointer-events:none`, `z=-1`) |
| `SplineBackground` | 3D scene lifecycle, fade/sound/scroll choreography | rendering when gated off |
| `ProgressBar` / `PhaseIndicator` | scroll position feedback | navigation state |

---

## 4. Device classification pipeline

**Single source of truth:** `src/lib/device.ts` → `useDeviceType()`.

```
useDeviceType()  ── runs on mount + resize + orientationchange
   │
   ├─ getDeviceType()  → 'mobile' | 'tablet' | 'pc' | null
   │     1. UA regex (iphone|android mobile|…)        → mobile
   │     2. UA regex (ipad|tablet|…) or iPadOS trick  → tablet
   │     3. maxTouchPoints>0 AND (pointer:coarse)     → tablet   ← touch laptop ≠ tablet
   │     4. width fallback (zero-touch only):  <768 mobile, <1280 tablet, else pc
   │
   ├─ getDeviceOrientation() → 'portrait' | 'landscape'   (matchMedia)
   ├─ detectGPUAcceleration() → 'hardware' | 'software' | 'none'
   │     WebGL renderer string scanned for software keywords
   │     (swiftshader / llvmpipe / softpipe / software / "microsoft basic")
   └─ viewportWidth / viewportHeight
```

### Derived predicates (computed in `page.tsx`)

| Predicate | Definition | Purpose |
|---|---|---|
| `isMobileLayout` | `isMobile \|\| isTablet` | **the master switch** — mobile layout, no 3D, progress bar |
| `isTabletSized` | `isMobileLayout && min(w,h) >= 600` | short side ≥600 = tablet-class screen |
| `isTabletLandscape` | `isTabletSized && landscape` | roomier gaps (`gap-48`) |
| `isTabletPortrait` | `isTabletSized && portrait` | tight mobile flow, tablet-sized content |
| `isPhone` | `isMobile && min(w,h) < 600` | used by the rotate gate |
| `showSpline` | `!isMobileLayout` | **3D allowed?** (further gated by GPU, see §6) |

> ⚠️ **Rule:** `getDeviceType()` uses UA/touch first, pixels only as a *fallback* for
> zero-touch browsers. `ScaleWrapper` and `PhoneLandscapeNotice` independently
> re-derive "is this a real phone/tablet" from `min(w,h)` so that viewport-resizer
> preview tools and mis-classified UAs still behave.

---

## 5. Render-mode matrix

What actually renders, per device class:

| | PC (≥1280) | PC (1024–1439) | Tablet landscape | Tablet portrait | Phone portrait | Phone landscape |
|---|---|---|---|---|---|---|
| 3D Spline scene | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ (blocked) |
| Phase dots (right) | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Purple progress bar | ❌ | ❌ | ✅ | ✅ | ✅ | ❌ (blocked) |
| CSS `zoom` scaling | ❌ | ✅ (w/1440) | ❌ | ❌ | ❌ | ❌ |
| Section gaps | `gap-48 md:gap-72` | same | `gap-48` | `gap-0` ⚠️ | `gap-0` ⚠️ | n/a |
| Rotate gate | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ |

⚠️ `gap-0` is **overridden** by `globals.css` → `main { gap: 6rem !important }` at
`max-width:1023px`. See §9.

---

## 6. The 3D gating flow (most important flow)

The scene must not start parsing until it is *safe* AND the user has opted in.

```
                     ┌──────────────────────────────┐
                     │  isMobileLayout?             │
                     └──────┬──────────────┬────────┘
                        YES │              │ NO (PC)
                            ▼              ▼
                     never mount    detectGPUAcceleration()
                                          │
                          ┌───────────────┴───────────────┐
                     hardware                          software/none
                          │                                   │
                          ▼                                   ▼
                  DeviceHandler shows              DeviceHandler shows
                  POWER TIP (banner,               DISCLAIMER (full-screen,
                  session-scoped)                   EVERY load — not remembered)
                          │                                   │
                          ▼                                   ▼
                  SplineBackground                 SplineBackground waits on
                  mounts immediately               window.__gpuNoticeDismissed
                                                        │
                                              user clicks "Continue Anyway"
                                                        │
                                        DeviceHandler sets flag + dispatches
                                        window event 'gpu-notice-dismissed'
                                                        │
                                                        ▼
                                              SplineBackground mounts →
                                              parses 4.6MB (slow on CPU)
```

**Contract between the two components** (deliberately loose, no shared React state):

| Signal | Writer | Reader | Lifetime |
|---|---|---|---|
| `window.__gpuNoticeDismissed = true` | `DeviceHandler.handleDismiss` | `SplineBackground` (reads on mount) | **page load** (resets on reload → disclaimer reappears) |
| `window` event `gpu-notice-dismissed` | `DeviceHandler.handleDismiss` | `SplineBackground` (listener) | per-dispatch |
| `sessionStorage['power-tip-dismissed']` | `DeviceHandler.handleDismiss` | `DeviceHandler` effect | per-tab |
| `sessionStorage['mobile-notice-dismissed']` | `MobileNotice` | `MobileNotice` effect | per-tab |

> **Invariant:** the GPU-off disclaimer is *never* persisted to storage. If it were,
> the scene would silently start on the next reload — the exact bug that was fixed.

---

## 7. Scroll model

**One engine, no intervention.**

```
user wheel / touch
      │
      ▼
Lenis (ReactLenis root, duration: 2)
      │  options.prevent() → true only for nodes with class "modall" (open modals)
      │
      ├─► window native scroll position (Lenis writes it)
      │         │
      │         ├─► IntersectionObserver in page.tsx → activePhase
      │         ├─► ProgressBar (reads window.scrollY, mobile)
      │         └─► SplineBackground ScrollTrigger choreography
      │
      └─► lenis.on('scroll') → ScrollTrigger.update   (keeps GSAP in sync)
             gsap.ticker.add(t => lenis.raf(t*1000))  (Lenis driven by GSAP clock)
```

**Deliberate non-features** (removed after user reports of stuck scrolling):
- ❌ Desktop `SectionSnap` — deleted (`src/components/SectionSnap.tsx` gone)
- ❌ Mobile `MobileSnap` swipe/wheel snapping — deleted (`MobileSnap.tsx`, `snapTargets.ts` gone)
- ❌ Spline runtime `preventScroll` / `preventTouchScroll` — **neutralised at `onLoad`** by
  `SplineBackground` (it clears the runtime's `_eventManager` flags so the canvas can
  never `preventDefault()` a wheel event)

**Result:** scrolling is native-Lenis everywhere, forwards and backwards, no boundary stops.

---

## 8. Performance adaptation

Two independent mechanisms:

**A. Tier detection** — `src/lib/performance.ts` → `getPerformanceTier()` (module-cached)
```
webgl != hardware  OR  prefers-reduced-motion  OR  cores<=2  OR  mem<=1GB  → 'low'
cores<=6  OR  mem<=3GB                                                    → 'medium'
else                                                                       → 'high'
```
Feeds `STAR_DENSITY` (px²/star: 14000 / 22000 / 40000) and `TARGET_FPS` (60/45/30).

**B. Static optimisations already in `globals.css`:**
- `section { contain: layout style }` — off-screen sections skip repaint
- `body::after` grain = static base64 PNG (not an SVG filter re-evaluated per paint)
- `text-rendering: optimizeSpeed` on body
- `prefers-reduced-motion` → all transitions/animations collapse to 0.01ms
- `will-change` used sparingly (grain opacity, progress bar width)

**C. React perf:** `PortfolioSections` is `memo`'d on three stable booleans, so
`activePhase` changes only re-render the tiny indicator + 3D layer, not 8 sections.
`startTransition` wraps the `setActivePhase` call so scrolling stays responsive.

---

## 9. Known issues / open items

| # | Issue | Where | Status |
|---|---|---|---|
| 1 | Mobile inter-section gaps too large (84–96px) from `main{gap:6rem!important}` | `globals.css:434` | **open** — `gap-0` in `page.tsx` is defeated by `!important` |
| 2 | 168px dead space before phase-6 (Projects `mb-24` + gap) | `ProjectsSection` | **open** |
| 3 | Hero name wraps to 3 lines on phone | `HeroSection` h1 clamp | **in progress** |
| 4 | `Unsupported OpenType signature PK` in console | scene's embedded font | **won't-fix in code** — needs re-export from Spline; harmless |
| 5 | Software-WebGL PC takes ~55s to parse scene | runtime + 4.6MB asset | mitigated by §6 disclaimer gate |

---

## 10. Invariants to preserve when changing things

1. **Never persist the GPU-off disclaimer** to storage (§6).
2. **Never let the Spline runtime own scroll** — keep clearing `preventScroll` at `onLoad`.
3. **Never add wheel/touch capture** — scroll must stay native-Lenis.
4. **`isMobileLayout` is the master switch** for "no 3D, mobile chrome". Don't invent a
   second, competing mobile predicate.
5. **Mobile/tablet must not receive CSS `zoom`** — `min-h-screen` sections would leave
   dead space (documented in `ScaleWrapper`).
6. **Phone landscape must stay blocked** (`PhoneLandscapeNotice`, short side <600).
7. **z-index ladder:** `-1` stars → `10` main → `50` grain → `100` indicators →
   `9998` mobile notice → `9999` GPU notices → `10000` rotate gate.
8. Run `npx tsc --noEmit` **and** `npm run build` after every change.

---

## 11. Where to change what (quick index)

| I want to change… | Start here |
|---|---|
| Section content / layout | `src/components/sections/*` |
| Mobile vs PC decision | `src/lib/device.ts` + derived preds in `page.tsx` |
| 3D appearing / not appearing | `page.tsx` `showSpline` → `SplineBackground` gate (§6) |
| Scroll feel (speed, smoothing) | `SmoothScroll.tsx` (`duration`) |
| Progress indicator (bar or dots) | `ProgressBar.tsx` / `PhaseIndicator.tsx`, mounted in `page.tsx` |
| Global spacing / gaps | `globals.css` §mobile + `main` classes in `page.tsx` |
| Fonts, colors, buttons, grain | `globals.css` |
| Scaling on mid-size PC | `ScaleWrapper.tsx` |
| Star density / background feel | `StarryBackground.tsx` + `lib/performance.ts` |
| Overlays / modals / gates | `layout.tsx` mount order + the notice components |
