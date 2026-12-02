'use client'

import { useEffect, useRef, useState } from 'react'

/**
 * Tiny performance read-out, visible only with `?perf` in the URL
 * (e.g. https://kathari-hima-kishore.tech/?perf).
 *
 * It reports the numbers that actually decide whether the 3D scene feels
 * smooth — real FPS, the WebGL renderer string, and how often the main
 * thread blocks — so a local run and the Vercel deployment can be compared
 * instead of guessed at. Invisible otherwise: no timer, no DOM.
 */

interface PerfHudProps {
  /** True while the 3D scene is on screen — shown in the HUD, not acted on. */
  sceneActive?: boolean
}

export function PerfHud({ sceneActive = false }: PerfHudProps) {
  const [enabled, setEnabled] = useState(false)
  const [fps, setFps] = useState(0)
  const [worstFrame, setWorstFrame] = useState(0)
  const [longestTask, setLongestTask] = useState(0)
  const [sceneFps, setSceneFps] = useState(0)
  const [peak, setPeak] = useState({ task: 0, gap: 0 })
  const [focused, setFocused] = useState(true)
  // Session peaks survive between samples, so a single glance shows whether a
  // hang happened at all (samples are read only every second or so).
  const peakRef = useRef({ task: 0, gap: 0 })
  const [renderer, setRenderer] = useState('')
  const sceneActiveRef = useRef(sceneActive)
  sceneActiveRef.current = sceneActive

  // Opt in with ?perf only.
  useEffect(() => {
    setEnabled(new URLSearchParams(window.location.search).has('perf'))
  }, [])

  useEffect(() => {
    if (!enabled) return

    // Unmasked renderer string — tells us which GPU/ANGLE path is in use.
    try {
      const canvas = document.createElement('canvas')
      const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null
      const dbg = gl?.getExtension('WEBGL_debug_renderer_info')
      if (gl && dbg) setRenderer(String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)).slice(0, 46))
    } catch {
      setRenderer('unknown')
    }

    let frames = 0
    let last = performance.now()
    let prev = last
    let worstGap = 0
    let raf = 0
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      // Background/occluded windows get their rAF throttled by the browser;
      // counting that would poison every peak. Only measure focused time.
      if (!document.hasFocus()) {
        prev = now
        last = now
        frames = 0
        worstGap = 0
        return
      }
      frames++
      // Gap since the previous frame: a 33ms gap means a dropped frame, which
      // is what "hovering around 30 FPS" actually looks like.
      const gap = now - prev
      worstGap = Math.max(worstGap, gap)
      peakRef.current.gap = Math.max(peakRef.current.gap, gap)
      prev = now
      if (now - last >= 500) {
        setFps(Math.round((frames * 1000) / (now - last)))
        setWorstFrame(Math.round(worstGap))
        setPeak({ task: peakRef.current.task, gap: Math.round(peakRef.current.gap) })
        frames = 0
        worstGap = 0
        last = now
      }
    }
    raf = requestAnimationFrame(loop)

    let worst = 0
    let observer: PerformanceObserver | null = null
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          worst = Math.max(worst, entry.duration)
          peakRef.current.task = Math.max(peakRef.current.task, entry.duration)
        }
      })
      observer.observe({ entryTypes: ['longtask'] })
    } catch {
      observer = null
    }

    // Count the runtime's own `rendered` events: that is the scene's real
    // frame rate, which can differ from the page's rAF rate.
    type SceneApp = {
      addEventListener: (type: string, cb: () => void) => void
      removeEventListener: (type: string, cb: () => void) => void
    }
    let sceneApp: SceneApp | null = null
    let sceneFrames = 0
    const onRendered = () => {
      sceneFrames++
    }
    const attach = window.setInterval(() => {
      const app = (window as unknown as { __sceneApp?: SceneApp }).__sceneApp
      if (app && app !== sceneApp) {
        sceneApp?.removeEventListener('rendered', onRendered)
        sceneApp = app
        app.addEventListener('rendered', onRendered)
      }
    }, 500)

    const report = window.setInterval(() => {
      setLongestTask(Math.round(worst))
      worst = 0
      setFocused(document.hasFocus())
      setSceneFps(sceneFrames)
      sceneFrames = 0
    }, 1000)

    const onFocus = () => setFocused(true)
    const onBlur = () => setFocused(false)
    window.addEventListener('focus', onFocus)
    window.addEventListener('blur', onBlur)
    setFocused(document.hasFocus())

    return () => {
      cancelAnimationFrame(raf)
      observer?.disconnect()
      window.clearInterval(report)
      window.clearInterval(attach)
      sceneApp?.removeEventListener('rendered', onRendered)
      window.removeEventListener('focus', onFocus)
      window.removeEventListener('blur', onBlur)
    }
  }, [enabled])

  if (!enabled) return null

  return (
    <div
      style={{
        position: 'fixed',
        left: 8,
        bottom: 8,
        zIndex: 99999,
        padding: '6px 8px',
        background: 'rgba(0,0,0,0.85)',
        border: '1px solid #a29bfe',
        color: '#f0f0f2',
        font: '11px/1.5 ui-monospace, monospace',
        whiteSpace: 'nowrap',
        pointerEvents: 'none',
      }}
    >
      <div style={{ color: fps < 40 ? '#ff6b6b' : '#7CFC9A' }}>
        FPS {fps} · worst frame {worstFrame}ms
      </div>
      <div style={{ color: sceneActive && sceneFps < 40 ? '#ff6b6b' : '#f0f0f2' }}>
        scene renders {sceneFps}/s
      </div>
      <div>scene {sceneActive ? 'ON' : 'off'}</div>
      <div style={{ color: focused ? '#7CFC9A' : '#ff6b6b' }}>focus {focused ? 'yes' : 'NO'}</div>
      <div>worst task {longestTask}ms</div>
      <div style={{ color: peak.task > 250 || peak.gap > 250 ? '#ff6b6b' : '#f0f0f2' }}>
        peak: task {peak.task}ms · frame {peak.gap}ms
      </div>
      <div style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }}>{renderer}</div>
    </div>
  )
}