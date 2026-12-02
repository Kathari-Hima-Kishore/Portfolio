'use client'

import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Application } from '@splinetool/runtime'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { FaVolumeMute, FaVolumeUp } from 'react-icons/fa'
import { useDeviceType } from '@/lib/device'

gsap.registerPlugin(ScrollTrigger)

// Local scene file (no Spline branding overlay).
const SCENE = '/mething_copy.spline'
// Pre-gzipped copy written by scripts/compress-scene.js — ~1.95 MB instead of
// 4.8 MB on the wire. The app inflates it before handing it to the runtime.
const SCENE_GZ = '/mething_copy.spline.gz'

/**
 * The runtime creates its own AudioContexts (via Howler), so collect them as
 * they are constructed — that is what the sound toggle suspends/resumes.
 */
type AudioWindow = Window & { _audioContexts?: AudioContext[] }

/** Scene audio starts muted; the toggle flips this. */
let audioMuted = true

/** Re-suspend a context that something else resumed while we are muted. */
function enforceMute(ctx: AudioContext) {
  if (audioMuted && ctx.state === 'running') ctx.suspend().catch(() => {})
}

if (typeof window !== 'undefined' && !(window as AudioWindow)._audioContexts) {
  const registry: AudioContext[] = []
  ;(window as AudioWindow)._audioContexts = registry

  const Native = (window.AudioContext || (window as any).webkitAudioContext) as
    | (new (options?: AudioContextOptions) => AudioContext)
    | undefined

  if (Native) {
    const Wrapped = function (this: unknown, options?: AudioContextOptions) {
      const ctx = new Native(options)
      ctx.addEventListener('statechange', () => enforceMute(ctx))
      enforceMute(ctx)
      registry.push(ctx)
      return ctx
    } as unknown as typeof AudioContext
    ;(Wrapped as any).prototype = Native.prototype
    window.AudioContext = Wrapped
  }
}

/** Live contexts only — closed ones are dropped so the list cannot grow. */
const audioContexts = (): AudioContext[] => {
  if (typeof window === 'undefined') return []
  const win = window as AudioWindow
  const list = win._audioContexts ?? []
  if (list.some((ctx) => ctx.state === 'closed')) {
    win._audioContexts = list.filter((ctx) => ctx.state !== 'closed')
  }
  return win._audioContexts ?? []
}

interface SplineBackgroundProps {
  activePhase: number
  /** Real load progress of the scene file, 0..1. */
  onProgress?: (progress: number) => void
  /** Fired once the scene is parsed and ready (or failed) — lifts the boot screen. */
  onSettled?: () => void
}

export const SplineBackground = memo(function SplineBackground({ activePhase, onProgress, onSettled }: SplineBackgroundProps) {
  const { isMobile, isTablet, hasGPUAcceleration } = useDeviceType()
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  // Blob URL of the downloaded scene. The runtime has no progress API, so we
  // stream the file ourselves once and hand it the finished blob: the boot
  // screen gets a real percentage and the runtime never fetches it twice.
  const [sceneUrl, setSceneUrl] = useState<string | null>(null)
  // PC without hardware acceleration shows the disclaimer first; the scene
  // mounts only after the user continues. DeviceHandler broadcasts that moment
  // (and sessionStorage lets a fresh mount agree).
  const [noticeDismissed, setNoticeDismissed] = useState(false)
  const [soundOn, setSoundOn] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const wrapperRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const appRef = useRef<Application | null>(null)
  const triggersRef = useRef<ScrollTrigger[]>([])

  // Latest callbacks, so the download effect never needs them as dependencies.
  const callbacksRef = useRef({ onProgress, onSettled })
  useEffect(() => {
    callbacksRef.current = { onProgress, onSettled }
  }, [onProgress, onSettled])

  // Render cadence: full rate only while the scene is actually on screen
  // (phases 1-2). Everywhere else it asks for one frame every 400ms, which is
  // enough to keep the pipeline hot without shading a full screen nobody can
  // see — the deep sections were measuring 18-19 FPS when the scene rendered
  // invisibly at full rate.
  const visibleRef = useRef(true)
  useEffect(() => {
    visibleRef.current = activePhase <= 2
  }, [activePhase])

  // Only the section where the scene sits centred and fully faded-in is
  // interactive / shows the sound toggle.
  const sceneActive = activePhase === 2

  // Download the scene once, reporting real progress to the boot screen. The
  // runtime picks the bytes up from the finished blob, so nothing is fetched
  // twice. The boot screen is only released by the first-frame wait below —
  // parsing alone is not the end of the work.
  useEffect(() => {
    if (isMobile || isTablet || (!hasGPUAcceleration && !noticeDismissed)) return

    const controller = new AbortController()
    let objectUrl: string | null = null
    let settled = false
    let cancelled = false

    const settle = () => {
      if (settled) return
      settled = true
      callbacksRef.current.onSettled?.()
    }

    // Fetch one scene URL, reporting real transfer progress, and return the
    // inflated bytes as a Blob the runtime can load directly.
    const loadScene = async (url: string, gzipped: boolean): Promise<void> => {
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok || !res.body) throw new Error(`scene fetch failed: ${res.status}`)

      const total = Number(res.headers.get('content-length') || 0)
      const reader = res.body.getReader()
      const chunks: Uint8Array[] = []
      let received = 0
      let reported = 0

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) {
          chunks.push(value)
          received += value.length
        }
        if (total) {
          const p = Math.min(1, received / total)
          if (p - reported >= 0.01) {
            reported = p
            callbacksRef.current.onProgress?.(p)
          }
        }
      }
      if (cancelled) throw new Error('cancelled')

      let blob: Blob
      if (gzipped) {
        if (typeof DecompressionStream === 'undefined') {
          throw new Error('DecompressionStream unavailable')
        }
        const stream = new Blob(chunks as BlobPart[])
          .stream()
          .pipeThrough(new DecompressionStream('gzip'))
        const buf = await new Response(stream).arrayBuffer()
        if (cancelled) throw new Error('cancelled')
        blob = new Blob([buf], { type: 'application/octet-stream' })
      } else {
        blob = new Blob(chunks as BlobPart[], { type: 'application/octet-stream' })
      }

      objectUrl = URL.createObjectURL(blob)
      setSceneUrl(objectUrl)
      callbacksRef.current.onProgress?.(1)
    }

    const run = async () => {
      // The pre-gzipped copy is ~40% of the bytes, which matters most on a
      // cold visit to the domain (locally the file is on disk anyway). If
      // anything about it is unavailable — missing file, no DecompressionStream,
      // network error — fall back to the raw scene so the 3D layer can never
      // be lost to the optimisation.
      try {
        await loadScene(SCENE_GZ, true)
        return
      } catch (err) {
        if (cancelled) return
        if (err instanceof Error && err.message === 'cancelled') return
      }
      try {
        await loadScene(SCENE, false)
      } catch {
        if (cancelled) return
        // Give the runtime the URL and let it try on its own; never hold the
        // page hostage to a download.
        setSceneUrl(SCENE)
        settle()
      }
    }

    run()

    return () => {
      cancelled = true
      controller.abort()
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [isMobile, isTablet, hasGPUAcceleration, noticeDismissed])

  // Mount the runtime against the canvas. The scene is driven in `manual`
  // render mode: the render loop, event handling and animation clock stay
  // alive permanently, and we decide how often a frame is actually shaded.
  //
  // Why not stop() the scene while it is faded out? Because both stop() and
  // resizing the canvas make the renderer tear its pipeline down, and
  // re-warming it takes seconds — measured on this machine as 9-23 FPS for
  // ~6s after scrolling back to Skills, versus a steady 60 FPS when nothing
  // changes. And simply never stopping costs the deep sections ~40 FPS,
  // because a full-size invisible scene is still shaded every frame.
  //
  // Manual mode splits the difference: a couple of frames a second keep the
  // pipeline hot while the scene is off screen (cheap), and every frame while
  // it is on screen (smooth).

  useEffect(() => {
    if (!sceneUrl) return
    const canvas = canvasRef.current
    if (!canvas) return

    let disposed = false
    let app: Application | null = null
    let raf = 0
    let lastRender = 0

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (!app || document.visibilityState === 'hidden') return
      // Faded out: one frame every 400ms is enough to keep the pipeline warm.
      const interval = visibleRef.current ? 0 : 400
      if (now - lastRender < interval) return
      lastRender = now
      app.requestRender()
    }

    const start = async () => {
      try {
        const instance = new Application(canvas, {
          renderMode: 'manual',
          htmlContentMode: 'inline',
        })
        app = instance
        appRef.current = instance
        // Exposed only for the `?perf` meter, which counts the runtime's own
        // `rendered` events — the only honest measure of scene FPS.
        if (new URLSearchParams(window.location.search).has('perf')) {
          ;(window as unknown as { __sceneApp?: Application }).__sceneApp = instance
        }

        // The runtime's event manager calls preventDefault() on every wheel
        // event over the canvas when the scene asks for it, which kills
        // trackpad scrolling while the section tile is under the cursor. This
        // scene is a background, not a scroll-jacker, so clear the flag —
        // drag/click interaction is unaffected.
        const manager = (instance as unknown as {
          _eventManager?: { preventScroll?: boolean; preventTouchScroll?: boolean }
        })._eventManager
        if (manager) {
          manager.preventScroll = false
          manager.preventTouchScroll = false
        }

        await instance.load(sceneUrl)
        if (disposed) return
        instance.play()
        raf = requestAnimationFrame(loop)

        // Hold the boot screen until the scene has actually produced a frame.
        // load() resolves once parsing finishes, but shader compilation and
        // texture upload happen on the *first render* and can block the main
        // thread for seconds on a cold cache. Locally Chrome's GPU program
        // cache is already warm, so that cost is invisible; on a first visit
        // to the domain it lands right after the veil lifts — which is why the
        // deployed site felt frozen at the 3D section while localhost did not.
        await new Promise<void>((resolve) => {
          let done = false
          let guard: number | undefined
          const finish = () => {
            if (done) return
            done = true
            if (guard !== undefined) window.clearTimeout(guard)
            instance.removeEventListener('rendered', finish)
            resolve()
          }
          guard = window.setTimeout(finish, 5000)
          instance.addEventListener('rendered', finish)
          instance.requestRender()
        })

        if (disposed) return
        setReady(true)
        callbacksRef.current.onSettled?.()
      } catch {
        if (disposed) return
        setFailed(true)
        callbacksRef.current.onSettled?.()
      }
    }

    start()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      appRef.current = null
      app?.dispose()
      app = null
    }
  }, [sceneUrl])

  // Track the disclaimer dismissal so the scene can mount after it on a PC
  // without hardware acceleration. The flag is page-load scoped: it survives
  // React remounts but resets on reload, matching the disclaimer itself.
  useEffect(() => {
    const read = () => {
      if ((window as Window & { __gpuNoticeDismissed?: boolean }).__gpuNoticeDismissed) {
        setNoticeDismissed(true)
      }
    }
    read()
    window.addEventListener('gpu-notice-dismissed', read)
    return () => window.removeEventListener('gpu-notice-dismissed', read)
  }, [])

  // Sound starts muted, and each new AudioContext is suspended as it is created
  // (no polling loop). The toggle flips the flag and resumes/suspends the list.
  const toggleSound = useCallback(async () => {
    const next = !soundOn
    audioMuted = !next
    setSoundOn(next)
    await Promise.all(audioContexts().map((ctx) => (next ? ctx.resume() : ctx.suspend()).catch(() => {})))
  }, [soundOn])

  // Scroll choreography: intro on the right, centre by Skills, fade after it.
  useEffect(() => {
    if (!ready) return
    const container = containerRef.current
    const wrapper = wrapperRef.current
    if (!container || !wrapper) return

    triggersRef.current.forEach((t) => t.kill())
    triggersRef.current = []

    const phase1 = document.getElementById('phase-1')
    const pastHero = phase1 ? phase1.getBoundingClientRect().bottom <= 0 : false

    const entrance = pastHero
      ? null
      : gsap.fromTo(
          wrapper,
          { opacity: 0, scale: 0.1, x: '25%' },
          { opacity: 1, scale: 0.6, x: '25%', duration: 1.2, ease: 'power1.out', delay: 0.2 }
        )

    // Phase 1 -> 2: scrub from right/small to centre/full.
    const phase1To2 = gsap.fromTo(wrapper, { scale: 0.6, x: '25%' }, { scale: 1, x: '0%', ease: 'none' })
    triggersRef.current.push(
      ScrollTrigger.create({
        trigger: '#phase-2',
        start: 'top bottom',
        end: 'top center',
        scrub: 1,
        animation: phase1To2,
        onEnter: () => entrance?.kill(),
        onEnterBack: () => entrance?.kill(),
      })
    )

    // Fade the scene away once the Skills section has been scrolled past.
    triggersRef.current.push(
      ScrollTrigger.create({
        trigger: '#phase-3',
        start: 'top 90%',
        end: 'top 40%',
        scrub: 1,
        animation: gsap.to(container, { opacity: 0, ease: 'power2.out' }),
      })
    )

    if (pastHero) {
      gsap.set(wrapper, { opacity: 1, scale: 1, x: '0%' })
    }

    return () => {
      entrance?.kill()
      triggersRef.current.forEach((t) => t.kill())
      triggersRef.current = []
    }
  }, [ready])

  // PC only. With hardware acceleration the scene shows immediately; without
  // it the disclaimer is shown first and the scene mounts once the user
  // continues. Mobile/tablet and failed loads keep the simplified DOM.
  if (isMobile || isTablet || failed || (!hasGPUAcceleration && !noticeDismissed)) return null

  return (
    <>
      <div
        ref={containerRef}
        className="fixed inset-0 z-0"
        style={{
          pointerEvents: sceneActive ? 'auto' : 'none',
          willChange: 'opacity',
        }}
      >
        <div
          ref={wrapperRef}
          className="w-full h-full flex items-center justify-center"
          style={{
            opacity: 0,
            transform: 'scale(0.6) translateX(25%)',
            transformOrigin: 'center center',
            willChange: 'transform, opacity',
          }}
        >
          {/* The runtime is mounted onto this canvas by the effect above:
              `renderMode: 'manual'` plus our own requestRender cadence is what
              keeps the scene warm while off screen without shading it. */}
          <canvas
            ref={canvasRef}
            style={{ width: '100%', height: '100%', display: 'block' }}
          />
        </div>
      </div>

      {sceneActive && (
        <button
          type="button"
          onClick={toggleSound}
          className="ghost-sweep ghost-sweep-classic fixed bottom-8 left-8 z-[9999] px-5 py-3 text-sm"
          style={{ position: 'fixed' }}
          aria-pressed={soundOn}
        >
          {soundOn ? <FaVolumeUp size={14} /> : <FaVolumeMute size={14} />}
          <span className="txt">{soundOn ? 'Sound On' : 'Sound Off'}</span>
        </button>
      )}
    </>
  )
})
