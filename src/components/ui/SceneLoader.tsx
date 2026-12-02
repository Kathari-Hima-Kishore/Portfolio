'use client'

import { useEffect, useState } from 'react'

/**
 * Desktop-only boot screen for the 3D layer.
 *
 * The page is already painted underneath (name, sections, stars), so instead
 * of a blank splash the whole page stays visible but out of focus behind a
 * dark veil. On top sits a wireframe cube — the same visual language as the
 * Spline scene — plus a hairline progress bar fed by the real download
 * progress of the scene file, and a three-step status line.
 *
 * It lifts once the runtime has finished parsing the scene — the percentage
 * is the real download of the scene file, which always completes well before
 * that point. It then unmounts itself after the fade-out, so the blur layer
 * never lingers in the compositor.
 */

const STAGES = ['linking runtime', 'streaming geometry', 'compiling shaders']

interface SceneLoaderProps {
  visible: boolean
  /** Real scene download progress, 0..1. */
  progress?: number
}

export function SceneLoader({ visible, progress = 0 }: SceneLoaderProps) {
  const [mounted, setMounted] = useState(visible)
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (visible) {
      setMounted(true)
      return
    }
    const timer = setTimeout(() => setMounted(false), 800)
    return () => clearTimeout(timer)
  }, [visible])

  useEffect(() => {
    if (!visible) return
    const timer = setInterval(() => setStage((s) => (s + 1) % STAGES.length), 1600)
    return () => clearInterval(timer)
  }, [visible])

  if (!mounted) return null

  const percent = Math.round(progress * 100)
  // Once the bytes are in, the runtime spends its time parsing them; the
  // download bar is full, so stop cycling and name that phase.
  const stageLabel = percent >= 99 ? 'compiling shaders' : STAGES[stage]

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy={visible}
      className={`fixed inset-0 z-[9990] flex items-center justify-center transition-opacity duration-700 ease-out ${
        visible ? 'opacity-100' : 'pointer-events-none opacity-0'
      }`}
    >
      {/* The live page stays readable, just defocused. Kept to a small radius
          (and a still backdrop) so the veil stays cheap on a cold download. */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-[6px]" />

      {/* Technical framing, matching the site's thin-bordered panels. */}
      <div className="pointer-events-none absolute inset-6 border border-white/[0.06]" />

      <div className="relative flex flex-col items-center gap-7 px-6">
        <p className="font-mono text-[10px] uppercase tracking-[0.45em] text-white/30">
          Kathari Hima Kishore
        </p>

        <div className="scene-loader-stage" aria-hidden="true">
          <div className="scene-loader-cube">
            <span className="face front" />
            <span className="face back" />
            <span className="face right" />
            <span className="face left" />
            <span className="face top" />
            <span className="face bottom" />
          </div>
        </div>

        <div className="text-center">
          <p className="text-[13px] font-semibold uppercase tracking-[0.32em] text-white/85">
            Preparing 3D Scene
          </p>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.25em] text-accent-light/60">
            {stageLabel}
          </p>
        </div>

        <div className="w-[190px]">
          <div className="mb-2 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.22em]">
            <span className="text-white/30">Scene file</span>
            <span className="text-accent-light/80">{percent}%</span>
          </div>
          <div className="scene-loader-track" aria-hidden="true">
            <span
              className="scene-loader-fill"
              style={{ width: `${Math.max(3, percent)}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}