'use client'

import SmoothScroll from '@/components/SmoothScroll'
import { Loader } from '@/components/ui/Loader'
import { SceneLoader } from '@/components/ui/SceneLoader'
import { PerfHud } from '@/components/ui/PerfHud'
import { PhaseIndicator } from '@/components/ui/PhaseIndicator'
import { ProgressBar } from '@/components/ui/ProgressBar'
import { useState, useEffect, useRef, useCallback, memo, startTransition } from 'react'
import { useDeviceType } from '@/lib/device'

import dynamic from 'next/dynamic'

const SplineBackground = dynamic(
  () => import('@/components/SplineBackground').then((m) => m.SplineBackground),
  { ssr: false }
)

// Lazy Load Section Components
const HeroSection = dynamic(() => import('@/components/sections/HeroSection').then(mod => mod.HeroSection))
const SkillsSection = dynamic(() => import('@/components/sections/SkillsSection').then(mod => mod.SkillsSection))
const ExperienceSection = dynamic(() => import('@/components/sections/ExperienceSection').then(mod => mod.ExperienceSection))
const ProjectsSection = dynamic(() => import('@/components/sections/ProjectsSection').then(mod => mod.ProjectsSection))
const ProjectsMoreSection = dynamic(() => import('@/components/sections/ProjectsMoreSection').then(mod => mod.ProjectsMoreSection))
const EducationSection = dynamic(() => import('@/components/sections/EducationSection').then(mod => mod.EducationSection))
const CertificationSection = dynamic(() => import('@/components/sections/CertificationSection').then(mod => mod.CertificationSection))
const ContactSection = dynamic(() => import('@/components/sections/ContactSection').then(mod => mod.ContactSection))
const StarryBackground = dynamic(() => import('@/components/StarryBackground').then(mod => mod.StarryBackground), { ssr: false })

const PHASES = [
  { id: 1, name: 'Introduction', title: 'Welcome' },
  { id: 2, name: 'Skills', title: 'Technical Arsenal' },
  { id: 3, name: 'Certification', title: 'Microsoft Certified' },
  { id: 4, name: 'Experience', title: 'Professional Journey' },
  { id: 5, name: 'Featured Project', title: 'Event Management System' },
  { id: 6, name: 'More Projects', title: 'Additional Work' },
  { id: 7, name: 'Education', title: 'Academic Background' },
  { id: 8, name: 'Contact', title: 'Let\'s Connect' },
] as const

interface SectionsProps {
  isMobileLayout: boolean
  isTabletLandscape: boolean
  isTabletPortrait: boolean
}

/**
 * The whole section deck behind a memo boundary.
 *
 * `activePhase` is state in Home, so without this every scroll past a section
 * boundary re-rendered all eight sections. All props below are stable booleans,
 * so React now bails out here and only the tiny indicator + 3D layer update.
 */
const PortfolioSections = memo(function PortfolioSections({
  isMobileLayout,
  isTabletLandscape,
  isTabletPortrait,
}: SectionsProps) {
  return (
    <main className={`relative z-10 canvas-overlay-mode flex flex-col ${isMobileLayout ? 'pb-24' : 'pb-48'} ${isTabletLandscape ? 'gap-48 px-4' : isMobileLayout ? 'gap-0 px-4' : 'gap-48 md:gap-72'}`}>
      <HeroSection isMobile={isMobileLayout} />
      <SkillsSection isMobile={isMobileLayout} isTabletLandscape={isTabletLandscape} isTabletPortrait={isTabletPortrait} />
      <CertificationSection isMobile={isMobileLayout} isTabletLandscape={isTabletLandscape} isTabletPortrait={isTabletPortrait} />
      <ExperienceSection isMobile={isMobileLayout} isTabletLandscape={isTabletLandscape} isTabletPortrait={isTabletPortrait} />
      <ProjectsSection isMobile={isMobileLayout} isTabletLandscape={isTabletLandscape} isTabletPortrait={isTabletPortrait} />
      <ProjectsMoreSection isMobile={isMobileLayout} isTabletLandscape={isTabletLandscape} />
      <EducationSection isMobile={isMobileLayout} />
      <ContactSection isMobile={isMobileLayout} />
    </main>
  )
})

export default function Home() {
  const [isLoading, setIsLoading] = useState(true)
  const [activePhase, setActivePhase] = useState(1)
  // True once the 3D layer has either rendered its first frame or given up.
  const [sceneSettled, setSceneSettled] = useState(false)
  // Real download progress of the scene file (0..1), shown on the boot screen.
  const [sceneProgress, setSceneProgress] = useState(0)
  const { isReady, isMobile, isTablet, hasGPUAcceleration, orientation, viewportWidth, viewportHeight } = useDeviceType()

  const handleSceneSettled = useCallback(() => setSceneSettled(true), [])

  // Progress bookkeeping for the watchdog below: `performance.now()` stamps
  // so "nothing has happened for a while" can be measured precisely.
  const lastProgressAt = useRef(0)
  const parseStartedAt = useRef(0)
  const loaderShownAt = useRef(0)
  const handleSceneProgress = useCallback((progress: number) => {
    setSceneProgress(progress)
    lastProgressAt.current = performance.now()
    if (progress >= 1 && parseStartedAt.current === 0) {
      parseStartedAt.current = performance.now()
    }
  }, [])

  // Initial load timer - shorter for mobile/tablet
  useEffect(() => {
    if (!isReady) return
    const loadTime = isMobile ? 500 : isTablet ? 600 : 1000
    const timer = setTimeout(() => setIsLoading(false), loadTime)
    return () => clearTimeout(timer)
  }, [isMobile, isReady, isTablet])

  // Optimize: Use IntersectionObserver instead of scroll listener
  useEffect(() => {
    if (isLoading) return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const phaseId = parseInt(entry.target.id.replace('phase-', ''), 10)
            if (!isNaN(phaseId)) {
              // Low priority: the indicator and 3D layer are not worth blocking
              // a frame of scrolling for.
              startTransition(() => setActivePhase(phaseId))
            }
          }
        })
      },
      {
        root: null, // viewport
        rootMargin: '-20% 0px -20% 0px', // Shrink the detection area to avoid early triggers
        threshold: 0.4, // Trigger when 40% visible within the rootMargin
      }
    )

    // Observe all phase sections
    PHASES.forEach((phase) => {
      const element = document.getElementById(`phase-${phase.id}`)
      if (element) observer.observe(element)
    })

    return () => {
      observer.disconnect()
    }
  }, [isLoading])

  // Determine if we should use mobile layout - both mobile AND tablet always use simplified view
  const isMobileLayout = isMobile || isTablet

  // Tablets in landscape get roomier gaps between sections (they have the
  // horizontal canvas for it) while portrait tablets keep the tight mobile flow.
  // Detected by orientation + the viewport's SHORT side (>= 600px), so it works
  // even when a large touch device is mis-classified as "mobile" by UA sniffing,
  // while phones in landscape (short side ~360-430px) are excluded.
  const isTabletSized = isMobileLayout && Math.min(viewportWidth, viewportHeight) >= 600
  const isTabletLandscape = isTabletSized && orientation === 'landscape'
  const isTabletPortrait = isTabletSized && orientation === 'portrait'

  // The 3D scene stays mounted for the whole desktop session after it fades in.
  // `?nospline` disables it, which isolates whether a stutter comes from the
  // 3D layer or from the page itself. Read after hydration so the first client
  // render still matches the server HTML.
  const [noScene, setNoScene] = useState(false)
  useEffect(() => {
    setNoScene(new URLSearchParams(window.location.search).has('nospline'))
  }, [])
  const showSpline = !isMobileLayout && !noScene

  // Desktop-only boot screen: up from the first paint until the scene has
  // downloaded, parsed *and drawn its first frame* (see the first-frame wait
  // in SplineBackground). Software-rendered PCs never mount the scene (they
  // get the GPU notice instead), so they are excluded here.
  // `isLoading` doubles as the minimum on-screen time (1s on desktop): a
  // cached load finishes in milliseconds, and the veil must not flash.
  const showSceneLoader =
    isReady &&
    showSpline &&
    hasGPUAcceleration &&
    (isLoading || !sceneSettled)

  // Never trap the page behind the veil — but never reveal it mid-load either.
  // The old fixed 20s timer lifted the veil while the scene was still
  // downloading or parsing, so a slow first visit could be scrolled straight
  // into a blocked main thread. This watchdog only fires when nothing is
  // progressing: no bytes for 20s, nothing at all after 45s, or parsing still
  // running past 90s.
  useEffect(() => {
    if (!showSceneLoader) return
    loaderShownAt.current = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      const parsing = parseStartedAt.current > 0
      const stalled =
        !parsing && lastProgressAt.current > 0 && now - lastProgressAt.current > 20000
      const neverStarted =
        lastProgressAt.current === 0 && now - loaderShownAt.current > 45000
      const parsingTooLong = parsing && now - parseStartedAt.current > 90000
      if (stalled || neverStarted || parsingTooLong) setSceneSettled(true)
    }, 2000)
    return () => window.clearInterval(id)
  }, [showSceneLoader])

  // Hold scrolling while the veil is up, so the user does not drift away from
  // the scene they are waiting for.
  useEffect(() => {
    if (!showSceneLoader) return
    const root = document.documentElement
    const previous = root.style.overflow
    root.style.overflow = 'hidden'
    return () => {
      root.style.overflow = previous
    }
  }, [showSceneLoader])

  return (
    <SmoothScroll>
      {isLoading && isMobileLayout && <Loader isMobile={true} />}
      <SceneLoader visible={showSceneLoader} progress={sceneProgress} />
      {showSpline && (
        <SplineBackground
          activePhase={activePhase}
          onProgress={handleSceneProgress}
          onSettled={handleSceneSettled}
        />
      )}

      {/* Mobile layout: a purple top bar shows how far through the deck the
          user is. Desktop keeps the clickable phase dots on the right. */}
      {isReady && isMobileLayout && <ProgressBar />}

      {isReady && !isMobileLayout && (
        <PhaseIndicator phases={PHASES as any} activePhase={activePhase} />
      )}

      <StarryBackground paused={showSceneLoader} active={!isMobileLayout && activePhase === 2} />
      <PerfHud sceneActive={!isMobileLayout && activePhase === 2} />

      {/* Scrolling is left completely native to Lenis everywhere: no wheel
          capture, no section-boundary stops and no swipe snapping. */}

      <PortfolioSections
        isMobileLayout={isMobileLayout}
        isTabletLandscape={isTabletLandscape}
        isTabletPortrait={isTabletPortrait}
      />
    </SmoothScroll>
  )
}