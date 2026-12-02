# System Design — Low Level (Code Map)

> Companion to [`SYSTEM_DESIGN.md`](./SYSTEM_DESIGN.md). This is the file-by-file map:
> what each module owns, its exact contracts, and **"to change X → edit Y"**.
>
> Legend: `🆕` current work · `⚠️` known issue · `🗑️` dead code to remove · `🔐` do-not-break invariant

---

## 0. Directory layout

```
src/
├─ app/
│  ├─ layout.tsx              Root shell: metadata, JSON-LD, overlay mount order
│  ├─ page.tsx                Home: device preds, phase observer, render matrix
│  ├─ globals.css             ALL global styling, design tokens, responsive rules
│  ├─ sitemap.ts              SEO
│  └─ opengraph-image.tsx     OG card (Edge runtime)
├─ lib/
│  ├─ device.ts               🔐 single source of truth for device/GPU/orientation
│  └─ performance.ts          perf tier → star density + target FPS
└─ components/
   ├─ SmoothScroll.tsx        🔐 Lenis + GSAP/ScrollTrigger sync (no scroll capture)
   ├─ SplineBackground.tsx    🔐 3D lifecycle + GPU gate + preventScroll neutralisation
   ├─ StarryBackground.tsx    fixed canvas particle field
   ├─ sections/               the 8 phases (+ TabletContactSection variant)
   └─ ui/                     overlays, indicators, modals, buttons
```

---

## 1. `src/app/layout.tsx` — root shell (94 lines)

**Mount order (paint order = later on top):**

```
<Analytics/>
<PhoneLandscapeNotice/>   z=10000
<MobileNotice/>           z=9998
<DeviceHandler>           z=9999   ← wraps children
  <ScaleWrapper>                  ← wraps children
    {children}                    ← page.tsx
```

| Owns | Contract |
|---|---|
| SEO metadata, canonical, OG, JSON-LD `Person` | `SITE_URL = https://kathari-hima-kishore.tech` |
| Inter via `next/font/google` **and** a Google Fonts `@import` in `globals.css` | ⚠️ duplicated font loading — `layout.tsx` `inter.className` is what actually applies |
| Overlay/gate ordering | 🔐 do not reorder: rotate gate must out-rank everything |

**To change:** overlay stacking → this file's JSX order *and* the `z-[…]` in each component.

---

## 2. `src/app/page.tsx` — home controller (159 lines)

### Derived predicates (the render matrix — 🔐)

```ts
isMobileLayout   = isMobile || isTablet            // master switch
isTabletSized    = isMobileLayout && min(w,h) >= 600
isTabletLandscape= isTabletSized && orientation === 'landscape'
isTabletPortrait = isTabletSized && orientation === 'portrait'
showSpline       = !isMobileLayout                 // 3D allowed?
```

### Render tree

| Node | Condition |
|---|---|
| `Loader` | `isLoading && isMobileLayout` (desktop never sees it) |
| `SplineBackground` | `showSpline` (further gated inside the component) |
| `ProgressBar` | `isReady && isMobileLayout` ← 🆕 restored |
| `PhaseIndicator` | `isReady && !isMobileLayout` |
| `StarryBackground` | always |
| `PortfolioSections` (memo) | always |

### Other state

- `isLoading` — timer `isMobile?500 : isTablet?600 : 1000` ms after `isReady`
- `activePhase` — `IntersectionObserver` on `#phase-1..8`, `rootMargin '-20% 0px -20% 0px'`,
  `threshold 0.4`, wrapped in `startTransition`

### `PHASES` const
8 entries `{id,name,title}` — feeds both indicators. 🔐 Adding a section requires adding
an entry here **and** a `<section id="phase-N">` **and** an observer target.

### `<main>` classes
```
isTabletLandscape → 'gap-48 px-4'
isMobileLayout    → 'gap-0 px-4'      ⚠️ defeated by globals.css `gap:6rem!important`
else              → 'gap-48 md:gap-72'
+ always: relative z-10 canvas-overlay-mode flex flex-col pb-48
```

---

## 3. `src/lib/device.ts` — device truth (174 lines) 🔐

| Export | Signature | Notes |
|---|---|---|
| `getDeviceType()` | `→ 'mobile'\|'tablet'\|'pc'\|null` | UA regex → touch+coarse → width fallback `<768`/`<1280` |
| `getDeviceOrientation()` | `→ 'portrait'\|'landscape'` | `matchMedia('(orientation:portrait)')` |
| `detectGPUAcceleration()` | `→ 'hardware'\|'software'\|'none'` | scans WebGL unmasked renderer |
| `hasGPUAcceleration()` | `→ boolean` | `=== 'hardware'` |
| `useDeviceType()` | hook → `DeviceInfo` | state + `resize` + `orientationchange` |

**Software keywords** (both here *and* duplicated in `performance.ts` ⚠️):
`swiftshader · llvmpipe · softpipe · software · "microsoft basic"`

> 🔐 `getDeviceType()` must stay pixel-independent for real touch devices; the width
> branch is a *fallback for zero-touch browsers only*. Changing the `<1280` threshold
> reclassifies every tablet-landscape size.

---

## 4. `src/lib/performance.ts` — perf tier (96 lines)

```
getPerformanceTier()  (module-cached via _cachedTier)
  webgl!=hardware || reducedMotion || cores<=2 || mem<=1 → 'low'
  cores<=6 || mem<=3                                      → 'medium'
  else                                                     → 'high'

STAR_DENSITY (px²/star)  high 14000 · medium 22000 · low 40000
TARGET_FPS               high 60    · medium 45    · low 30
```
⚠️ `detectWebGL()` is a near-copy of `device.ts` — consolidation candidate.

---

## 5. `src/components/SmoothScroll.tsx` — scroll engine (58 lines) 🔐

| Owns | Detail |
|---|---|
| Lenis root | `options={{ duration: 2, prevent: node => isInsideModal \|\| node.classList.contains('modall') }}` |
| GSAP sync | `lenis.on('scroll', ScrollTrigger.update)` |
| RAF source | `gsap.ticker.add(t => lenis.raf(t*1000))`, `lagSmoothing(0)` |

> 🔐 **Never** add wheel/touch listeners, `preventDefault`, or section-stop logic here.
> The `prevent` predicate is the *only* permitted scroll interception (open modals).

---

## 6. `src/components/SplineBackground.tsx` — 3D layer 🔐

**Mount gate:**
```tsx
isMobile || isTablet || failed || (!hasGPUAcceleration && !noticeDismissed)
   → do NOT render <Spline>
```

| Signal | Writer | Reader |
|---|---|---|
| `window.__gpuNoticeDismissed` (page-load scoped) | `DeviceHandler.handleDismiss` | read once on mount |
| `window` event `gpu-notice-dismissed` | `DeviceHandler.handleDismiss` | listener → `setNoticeDismissed(true)` |

**Other responsibilities:**
- `SCENE = '/mething_copy.spline'` (4.6 MB, local, no Spline branding overlay)
- `onLoad` → **clears runtime `_eventManager.preventScroll` / `preventTouchScroll`**
  so the canvas can never `preventDefault()` a wheel event 🔐
- collects runtime `AudioContext`s → `enforceMute()` (scene starts muted, toggle flips)
- fade / sound / ScrollTrigger choreography against `activePhase`
- scene stays mounted for the whole session (only `stop()`s rendering when faded)

---

## 7. `src/components/StarryBackground.tsx` — background (202 lines)

- single `<canvas>` `fixed inset-0 zIndex:-1 pointer-events-none`, `getContext('2d',{alpha:false})`
- `count = (w*h) / STAR_DENSITY[tier]`, throttled to `TARGET_FPS[tier]`
- optimisations: 64-step rgba lookup table (no per-frame string alloc), plain-object
  stars, single `fillRect` clear, **skips draw while `body.lightbox-open`**,
  debounced 150ms resize, `visibilitychange` cancels RAF

---

## 8. Sections — `src/components/sections/`

### Props contract
Every section takes device booleans computed in `page.tsx`:

| Component | Props | Mobile-portrait branch size |
|---|---|---|
| `HeroSection` | `isMobile` | single tree, inline ternaries; **the only `clamp()` in repo** 🆕 |
| `SkillsSection` | `isMobile, isTabletLandscape, isTabletPortrait` | big ternary: 7 lines (Orbital) vs 60 lines (desktop list) |
| `CertificationSection` | `isMobile, isTabletLandscape, isTabletPortrait` | fragments only; `isPhone` derived inline |
| `ExperienceSection` | `isMobile, isTabletLandscape, isTabletPortrait` | **3 full early-return trees** (~60 lines each) |
| `ProjectsSection` | `isMobile, isTabletLandscape, isTabletPortrait` | shared markup, `displaySize` + class ternaries ⚠️ `mb-24` |
| `ProjectsMoreSection` | `isMobile, isTabletLandscape` | ⚠️ ~120 lines (45%) of 4×-repeated card forks |
| `EducationSection` | `isMobile` | 2 explicit branches (21 vs 22 lines) 🗑️ unreachable `isMobile?` in desktop branch |
| `ContactSection` | `isMobile` | early-returns `<TabletContactSection>` when `deviceType==='tablet'` |
| `TabletContactSection` | `isPortrait` | ⚠️ ~45 lines of form state + submit **duplicated verbatim** from ContactSection |

### 🔑 The props-vs-hook inconsistency
`SkillsSection`, `ContactSection`, `ProjectsMoreSection` **also call `useDeviceType()`
themselves** while receiving device props. This is a latent bug source: two independent
readings of the same fact can disagree mid-resize.

> **Rule going forward:** device facts come from `page.tsx` props only. If a section needs
> a new predicate, derive it in `page.tsx` and pass it down.

---

## 9. `src/components/ui/` — overlays, indicators, modals

| File | z | Owns | Trigger / lifetime |
|---|---|---|---|
| `PhoneLandscapeNotice.tsx` | 10000 | rotate gate; `body.overflow=hidden` while up | `isPhone(min side<600) && landscape` |
| `DeviceHandler.tsx` | 9999 | GPU-off disclaimer (**every load**), GPU-on power tip | PC only; disclaimer 🔐 never persisted |
| `MobileNotice.tsx` | 9998 | "visit on desktop" modal | `sessionStorage['mobile-notice-dismissed']` |
| `ProgressBar.tsx` | 100 | purple top scroll-progress bar 🆕 | mobile layout; reads `window.scrollY`, rAF-throttled |
| `PhaseIndicator.tsx` | 100 | right-side dots; `lenis.scrollTo` | PC only |
| `CertLightbox.tsx` | 999 | cert modal → `PdfViewer`; sets `body.lightbox-open` | portal to `<body>` |
| `ResumeModal.tsx` | — | resume open/download; same Escape/scroll-lock pattern | in-place |
| `PdfViewer.tsx` | — | pdfjs canvas render, DPR-aware, fit = `min(w-fit, h*0.62)` | — |
| `OrbitalSkills.tsx` | — | touch skills constellation; 360×400 stage scaled 0.55–3.0× | mobile/tablet only |
| `ScaleWrapper.tsx` | — | CSS `zoom = floor(w/1440*1000)/1000` for PC 1024–1439 | 🔐 passthrough for mobile/tablet |
| `Loader.tsx` | 50 | spinner; label only differs by `isMobile` | mobile layout, first 500–600ms |
| `CubeButton.tsx` | — | shared `ghost-sweep` button | — |
| `SkillIcons.tsx` | — | SVG stroke-draw hook + icon sets | — |

### `DeviceHandler` exact logic 🔐
```ts
useEffect(() => {
  if (!isPC) return
  if (hasGPUAcceleration()) {
    if (!sessionStorage.getItem('power-tip-dismissed')) setGpuNotice('on')
  } else {
    setGpuNotice('off')            // ← deliberately NOT remembered
  }
}, [isPC])

handleDismiss:
  'off' → window.__gpuNoticeDismissed = true
          window.dispatchEvent(new Event('gpu-notice-dismissed'))
  'on'  → sessionStorage.setItem('power-tip-dismissed','true')
```
> 🔐 Moving `'off'` into `sessionStorage` would silently skip the disclaimer on reload
> and start the 4.6 MB parse before the user opts in. This was a real bug.

---

## 10. `src/app/globals.css` — tokens & responsive rules (479 lines)

### Design tokens (`:root`)
```
--bg #000  --surface #111115  --text #f0f0f2  --text-muted #77777a
--accent #6c5ce7  --accent-light #a29bfe  --accent-glow rgba(108,92,231,.35)
--brutal-yellow #FFE53B --brutal-pink #FF006E --brutal-cyan #00F5FF --brutal-lime #39FF14
--brutal-border 3px  --brutal-shadow 4px 4px 0
```

### Key global behaviours
| Rule | Effect |
|---|---|
| `section { contain: layout style }` | off-screen sections skip repaint |
| `body::after` static base64 grain, `z-index:50`, `opacity:.03` | zero-cost texture |
| `.canvas-overlay-mode` + explicit `pointer-events:auto` list | `main` passes clicks through to the 3D canvas except on text/controls 🔐 |
| `.ghost-sweep(-classic)` | site-wide button hover sweep |
| `@media (prefers-reduced-motion:reduce)` | collapses all animation to 0.01ms |

### ⚠️ Responsive rules that fight the JSX
```css
@media (max-width:1023px) {
  main { gap: 6rem !important; }     /* ⚠️ defeats page.tsx `gap-0` → 84–96px gaps */
  h1..h6 { word-break: break-word; }
  a, button { min-height:44px; min-width:44px; }
}
@media (max-width:1023px) and (orientation:landscape) {
  .min-h-screen { min-height:auto; padding-block:2rem; }
}
@media (max-width:480px) { html { font-size:14px; } }   /* shrinks every rem size */
```

---

## 11. Dead code / cleanup inventory 🗑️

| Where | What | Action |
|---|---|---|
| `HeroSection.tsx` | `HeroDiag` TEMP overlay (dev-only) | remove after name fix verified |
| `EducationSection.tsx` | `isMobile?` ternaries inside the desktop branch | unreachable → simplify |
| `ProjectsMoreSection.tsx` | local `IconLink` helper, never used | delete |
| `ProjectsMoreSection.tsx` | 4× repeated icon-pill / description forks | extract (largest win, ~120 lines) |
| `ContactSection` ↔ `TabletContactSection` | ~45 lines form state+submit duplicated (incl. access_key) | extract shared hook |
| `device.ts` ↔ `performance.ts` | `detectGPUAcceleration` / `detectWebGL` duplicated | share one function |
| 7 sections | `sectionVariants` copy-pasted | extract to `lib/` |
| `Cert`/`Projects`/`ProjectsMore` | `isPhone` derived 3 different ways | one shared helper |

---

## 12. Hardcoded sizes affecting mobile portrait

| Location | Value | Note |
|---|---|---|
| `HeroSection` h1 | `clamp(2rem,12.5vw,5.5rem)` | 🆕 being fixed — must fit "Hima Kishore" on one line |
| `CertificationSection` logo | `w-[40vw] h-[40vw] max-w-52` (SVG `32vw`) | only other `vw` use |
| `CertificationSection` tablet-landscape logo | `w-80 h-80` fixed px | |
| `OrbitalSkills` | stage 360×400, rings 280/300px, popup `w-[200px] ml-[-100px]` | scaled by ResizeObserver |
| `ProjectsMoreSection` pills | `w-9 h-9` | |
| `ExperienceSection` tablet-portrait | `mb-56` heading spacer | |
| `globals.css` | `html{font-size:14px}` ≤480px | changes every `rem` on small phones |
| `ProgressBar` | `h-[3px]` | |

---

## 13. Change cookbook

| I want to… | Edit |
|---|---|
| Change which devices get the 3D scene | `page.tsx` `showSpline` + `SplineBackground` gate |
| Change GPU disclaimer behaviour | `DeviceHandler.tsx` (see §9 🔐) |
| Change scroll feel | `SmoothScroll.tsx` `duration` |
| Add/reorder a section | `page.tsx` (`PHASES`, JSX order, observer) + new file in `sections/` |
| Fix mobile spacing/gaps | `globals.css` §mobile **and** `page.tsx` `<main>` classes |
| Change hero name sizing | `HeroSection.tsx` h1 `clamp` |
| Change progress indicator | `ProgressBar.tsx` (mobile) / `PhaseIndicator.tsx` (PC), mounted in `page.tsx` |
| Change responsive breakpoints for *layout* | derived preds in `page.tsx` — not Tailwind breakpoints |
| Change star density / FPS | `performance.ts` |
| Change modal stacking | `layout.tsx` order + component `z-[…]` |
