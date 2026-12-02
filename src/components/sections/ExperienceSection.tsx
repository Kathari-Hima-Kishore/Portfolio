'use client'

import { motion } from 'framer-motion'
import { memo } from 'react'

interface ExperienceSectionProps {
  isMobile?: boolean
  isTabletLandscape?: boolean
  isTabletPortrait?: boolean
}

/** Roles rendered by the tablet timelines. */
const EXPERIENCE_ROLES = [
  {
    role: 'Microsoft AI Azure Intern',
    org: 'AICTE · Microsoft Initiative',
    period: 'May – Jun 2025',
    active: true,
    points: [
      'Led engineering of 5+ cloud-native microservices on Microsoft Azure, integrating Azure AI Foundry APIs.',
      'Architected scalable Python middleware on Azure App Service with Azure SQL Database.',
    ],
  },
  {
    role: 'Python Development Intern',
    org: 'SpaceZee Technologies',
    period: 'Jul – Aug 2023',
    active: false,
    points: [
      'Streamlined data collection with pipelines and scrapers aggregating 10+ real-time sources.',
      'Improved data quality to 98% by validating 5,000+ records daily.',
    ],
  },
] as const

type ExperienceRole = (typeof EXPERIENCE_ROLES)[number]

export const ExperienceSection = memo(function ExperienceSection({ isMobile = false, isTabletLandscape = false, isTabletPortrait = false }: ExperienceSectionProps) {
    const sectionVariants = {
        hidden: { opacity: 0, y: isMobile ? 30 : 50 },
        visible: { opacity: 1, y: 0, transition: { duration: isMobile ? 0.5 : 0.8, ease: "easeOut" as const } }
    }

    // Tablet landscape: a centred, alternating timeline — same identity as the
    // desktop version, but with tighter, cleaner cards and a refined spine.
    if (isTabletLandscape) {
        return (
            <section id="phase-4" className="min-h-screen flex items-center justify-center p-8">
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                    variants={sectionVariants}
                    className="max-w-6xl w-full pointer-events-auto"
                >
                    <h2 className="font-black text-white mb-12 text-5xl">Experience</h2>

                    <div className="relative">
                        {/* Timeline spine */}
                        <div className="absolute left-1/2 top-2 bottom-2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-white/20 to-transparent" />

                        <div className="flex flex-col gap-12">
                            {EXPERIENCE_ROLES.map((job, i) => {
                                const onLeft = i % 2 === 0
                                return (
                                    <div key={job.role} className="relative flex items-center">
                                        {/* Node on the spine */}
                                        <span
                                            className={`absolute left-1/2 top-1/2 z-10 flex h-4 w-4 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 ${
                                                job.active
                                                    ? 'border-accent bg-accent/20'
                                                    : 'border-white/30 bg-surface'
                                            }`}
                                        >
                                            <span
                                                className={`h-1.5 w-1.5 rounded-full ${
                                                    job.active ? 'bg-accent animate-pulse' : 'bg-white/40'
                                                }`}
                                            />
                                        </span>

                                        <div className={`w-[calc(50%-2.75rem)] ${onLeft ? 'mr-auto' : 'ml-auto'}`}>
                                            <div className="brutal-card rounded-2xl p-6">
                                                <div className="flex items-start justify-between gap-4 mb-2">
                                                    <h3 className="font-bold text-white text-xl leading-tight">{job.role}</h3>
                                                    <span className="shrink-0 text-xs border border-white/25 px-2.5 py-1 rounded-full text-white/70 whitespace-nowrap">
                                                        {job.period}
                                                    </span>
                                                </div>
                                                <div className={`text-sm mb-4 ${job.active ? 'text-accent/80' : 'text-white/45'}`}>
                                                    {job.org}
                                                </div>
                                                <ul className="text-white/65 text-sm list-disc list-inside space-y-2">
                                                    {job.points.map((point) => (
                                                        <li key={point}>{point}</li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </motion.div>
            </section>
        )
    }

    // Tablet portrait: editorial numbered cards — each role in its own bordered
    // card with a big index, role + period header, company, and bullets.
    if (isTabletPortrait) {
        const renderBullets = (job: ExperienceRole) => (
            <ul className="space-y-2.5 text-white/65 text-sm">
                {job.points.map((point) => (
                    <li key={point} className="flex gap-3 items-start">
                        <span
                            className={`mt-2 w-1.5 h-1.5 shrink-0 rounded-full ${job.active ? 'bg-accent' : 'bg-white/40'}`}
                        />
                        <span>{point}</span>
                    </li>
                ))}
            </ul>
        )

        return (
            <section id="phase-4" className="min-h-screen flex flex-col items-center justify-start p-8 pt-24">
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.3 }}
                    variants={sectionVariants}
                    className="max-w-5xl w-full pointer-events-auto"
                >
                    <h2 className="font-black text-white mb-56 text-5xl">Experience</h2>

                    <div className="flex flex-col gap-16">
                        {EXPERIENCE_ROLES.map((job, i) => (
                            <div key={job.role} className="brutal-card rounded-2xl p-7">
                                <div className="grid grid-cols-[3rem_1fr] sm:grid-cols-[4rem_1fr] gap-5">
                                    <div className={`font-black leading-none text-3xl sm:text-4xl ${job.active ? 'text-accent' : 'text-white/15'}`}>
                                        {String(i + 1).padStart(2, '0')}
                                    </div>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mb-1">
                                            <h3 className="font-black text-white text-2xl sm:text-3xl leading-tight">{job.role}</h3>
                                            <span className="text-xs border border-white/25 px-2.5 py-1 rounded-full text-white/70 whitespace-nowrap">
                                                {job.period}
                                            </span>
                                        </div>
                                        <div className={`text-sm mb-4 ${job.active ? 'text-accent/80' : 'text-white/45'}`}>
                                            {job.org}
                                        </div>
                                        {renderBullets(job)}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </motion.div>
            </section>
        )
    }

    return (
        <section id="phase-4" className={`min-h-screen flex items-center justify-center ${isMobile ? 'p-4' : 'p-8'}`}>
            <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.3 }}
                variants={sectionVariants}
                className="max-w-6xl w-full pointer-events-auto"
            >
                <h2 className={`font-black text-white mb-12 ${isMobile ? 'text-3xl' : 'text-5xl'}`}>Experience</h2>
                <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-white/20 before:to-transparent">

                    {/* Experience 1 */}
                    <div className={`relative flex items-center group is-active ${isMobile ? 'flex-col gap-4' : 'justify-between md:justify-normal md:odd:flex-row-reverse'}`}>
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border border-white/20 bg-surface shadow shrink-0 ${isMobile ? '' : 'md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2'}`}>
                            <div className="w-3 h-3 bg-accent rounded-full animate-pulse"></div>
                        </div>
                        <div className={`brutal-card p-6 rounded-2xl ${isMobile ? 'w-full' : 'w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)]'}`}>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-white text-xl">Microsoft AI Azure Intern</h3>
                                <span className="text-xs border border-white/30 px-2 py-1 rounded text-white">May - Jun 2025</span>
                            </div>
                            <div className="text-sm text-gray-400 mb-4">AICTE (Microsoft Initiative)</div>
                            <ul className="text-white/70 text-sm list-disc list-inside space-y-2">
                                {isMobile ? (
                                    <>
                                        <li>Led engineering of 5+ cloud-native microservices on Azure, integrating Azure AI Foundry APIs.</li>
                                        <li>Architected scalable Python middleware on Azure App Service with Azure SQL Database.</li>
                                    </>
                                ) : (
                                    <>
                                        <li>Led the engineering of 5+ cloud-native microservices on Microsoft Azure, orchestrating the integration of Azure AI Foundry APIs into full-stack applications.</li>
                                        <li>Architected scalable Python middleware deployed on Azure App Service, integrating Azure SQL Database with optimized connection pooling.</li>
                                    </>
                                )}
                            </ul>
                        </div>
                    </div>

                    {/* Experience 2 */}
                    <div className={`relative flex items-center group is-active ${isMobile ? 'flex-col gap-4' : 'justify-between md:justify-normal md:odd:flex-row-reverse'}`}>
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border border-white/20 bg-surface shadow shrink-0 ${isMobile ? '' : 'md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2'}`}>
                            <div className="w-2 h-2 bg-gray-500 rounded-full"></div>
                        </div>
                        <div className={`brutal-card p-6 rounded-2xl ${isMobile ? 'w-full' : 'w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)]'}`}>
                            <div className="flex justify-between items-start mb-2">
                                <h3 className="font-bold text-white text-xl">Python Development Intern</h3>
                                <span className={`text-xs border border-white/30 px-2 py-1 rounded ${isMobile ? 'text-white' : 'text-white/60'}`}>Jul - Aug 2023</span>
                            </div>
                            <div className="text-sm text-gray-400 mb-4">SpaceZee Technologies</div>
                            <ul className="text-white/70 text-sm list-disc list-inside space-y-2">
                                <li>Streamlined data collection by architecting data pipelines and web scraping tools, aggregating real-time data from 10+ sources.</li>
                                <li>Improved data quality to 98% accuracy by processing 5,000+ records daily through validation pipelines.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            </motion.div>
        </section>
    )
})