'use client'

import { useLenis } from 'lenis/react'

interface Phase {
  id: number
  name: string
  title: string
}

interface PhaseIndicatorProps {
  phases: Phase[]
  activePhase: number
}

export function PhaseIndicator({ phases, activePhase }: PhaseIndicatorProps) {
  const lenis = useLenis()

  const scrollToPhase = (phaseId: number) => {
    const element = document.getElementById(`phase-${phaseId}`)
    if (element) {
      if (lenis) {
        lenis.scrollTo(element, { offset: 0, duration: 1.5 })
      } else {
        element.scrollIntoView({ behavior: 'smooth' })
      }
    }
  }

  return (
    <div className="fixed right-0 md:right-8 top-1/2 -translate-y-1/2 z-[100] flex flex-col gap-8 pointer-events-auto translate-x-4 md:translate-x-0">
      {phases.map((phase) => (
        <button
          key={phase.id}
          onClick={() => scrollToPhase(phase.id)}
          className="group relative flex items-center gap-3"
          aria-label={`Go to ${phase.name}`}
        >
          {/* Phase number indicator (with highlight ring around the active one) */}
          <span className="relative flex h-3 w-3 items-center justify-center">
            {/* Highlight ring — minimal: a thin accent ring with a faint accent glow */}
            <span
              aria-hidden="true"
              className={`
                pointer-events-none absolute left-1/2 top-1/2 h-[22px] w-[22px]
                -translate-x-1/2 -translate-y-1/2 rounded-full border
                transition-all duration-300 ease-out
                ${activePhase === phase.id
                  ? 'scale-100 opacity-100 border-accent-light/45 shadow-[0_0_10px_rgba(108,92,231,0.35)]'
                  : 'scale-50 opacity-0 border-transparent'
                }
              `}
            />

            <span
              className={`
                absolute inset-0 rounded-full border-2 transition-all duration-300
                ${activePhase === phase.id
                  ? 'bg-white border-white scale-125'
                  : 'bg-transparent border-white/40 group-hover:border-white/80'
                }
              `}
            />
          </span>

          {/* Phase label (appears on hover) */}
          <div
            className={`
              absolute right-full mr-4 px-3 py-1 rounded-md
              bg-white/10 backdrop-blur-sm border border-white/20
              text-white text-sm font-medium whitespace-nowrap
              opacity-0 group-hover:opacity-100 transition-opacity duration-200
              pointer-events-none
            `}
          >
            {phase.name}
          </div>
        </button>
      ))}
    </div>
  )
}
