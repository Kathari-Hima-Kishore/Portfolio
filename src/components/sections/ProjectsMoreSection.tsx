'use client'

import { motion } from 'framer-motion'
import { memo, useState } from 'react'
import { FaExternalLinkAlt, FaCloud, FaCode, FaCalendarAlt, FaChrome, FaFolderOpen, FaEdge } from 'react-icons/fa'
import { useDeviceType } from '@/lib/device'

interface ProjectsMoreSectionProps {
  isMobile?: boolean
  isTabletLandscape?: boolean
}

function IconLink({ 
  href, 
  children, 
  label, 
  showLabel 
}: { 
  href: string, 
  children: React.ReactNode, 
  label: string,
  showLabel: boolean
}) {
  return (
    <div className="relative flex flex-col items-center gap-1">
      <a 
        href={href} 
        target="_blank" 
        rel="noopener noreferrer" 
        className="p-2 text-white/40 hover:text-white transition-colors rounded-full hover:bg-white/10"
      >
        {children}
      </a>
      {showLabel && (
        <span className="absolute -bottom-5 text-[10px] text-white/60 font-mono whitespace-nowrap">
          {label}
        </span>
      )}
    </div>
  )
}

export const ProjectsMoreSection = memo(function ProjectsMoreSection({ isMobile = false, isTabletLandscape = false }: ProjectsMoreSectionProps) {
    const { orientation } = useDeviceType()
    const isPortrait = orientation === 'portrait'
    // Tablet landscape adopts the roomy PC tile treatment (brutal cards, hover
    // pill icons, full copy); phone and portrait tablet keep the compact cards.
    const isPhone = isMobile && !isTabletLandscape
    const [hoveredIcon, setHoveredIcon] = useState<string | null>(null)
    
    const sectionVariants = {
        hidden: { opacity: 0, y: isPhone ? 30 : 50 },
        visible: { opacity: 1, y: 0, transition: { duration: isPhone ? 0.5 : 0.8, ease: "easeOut" as const } }
    }

    return (
        <section id="phase-6" className={`min-h-screen flex items-center justify-center ${isPhone ? 'p-3 pt-16 pb-24' : 'p-8'}`}>
            <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.3 }}
                variants={sectionVariants}
                className="max-w-6xl w-full pointer-events-auto"
            >
                <h2 className={`font-black text-white mb-8 ${isPhone ? 'text-3xl' : 'text-5xl'}`}>More Projects</h2>
                <div className={`grid gap-6 ${isPortrait ? 'grid-cols-1' : 'grid-cols-2'}`}>

                    {/* Tab Wrapper */}
                    <div className={`group p-6 rounded-2xl ${isPhone ? 'bg-white/5 border-2 border-white shadow-[4px_4px_0px_#f0f0f2]' : 'brutal-card'}`}>
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-3 bg-blue-500/20 rounded-lg text-blue-400 text-xl ${isPhone ? '' : 'brutal-border'}`}><FaFolderOpen /></div>
                            {!isPhone ? (
                                <div className="flex items-center gap-1 rounded-full px-1.5 py-1 transition-all duration-300 ease-out group-hover:bg-white/5 group-hover:border group-hover:border-white/10 group-hover:px-2 group-hover:py-1.5 border border-transparent">
                                    {[
                                        { href: "https://github.com/Kathari-Hima-Kishore/Tab-Wrapper", label: "Source", icon: FaCode, id: "tab-github" },
                                        { href: "https://chromewebstore.google.com/detail/tab-wrapper/lgcmacienpoehfkmmdlagdoobgkajnmn", label: "Chrome", icon: FaChrome, id: "tab-chrome" },
                                        { href: "https://microsoftedge.microsoft.com/addons/detail/tab-wrapper/knmghfobfanphniiidkcoaklddipiajj", label: "Edge", icon: FaEdge, id: "tab-edge" },
                                    ].map((item, idx, arr) => (
                                        <div key={item.id} className="flex items-center">
                                            <div
                                                className="relative"
                                                onMouseEnter={() => setHoveredIcon(item.id)}
                                                onMouseLeave={() => setHoveredIcon(null)}
                                            >
                                                <a
                                                    href={item.href}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="flex items-center justify-center w-9 h-9 rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-all duration-300 ease-out"
                                                >
                                                    <item.icon size={18} />
                                                </a>
                                                <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-white/60 font-mono whitespace-nowrap transition-all duration-200 ${hoveredIcon === item.id ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'}`}>
                                                    {item.label}
                                                </span>
                                            </div>
                                            {idx < arr.length - 1 && <div className="w-px h-4 bg-white/0 group-hover:bg-white/10 transition-colors duration-300 mx-0.5" />}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex gap-5">
                                    <a href="https://github.com/Kathari-Hima-Kishore/Tab-Wrapper" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaCode size={18} />
                                    </a>
                                    <a href="https://chromewebstore.google.com/detail/tab-wrapper/lgcmacienpoehfkmmdlagdoobgkajnmn" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaChrome size={18} />
                                    </a>
                                    <a href="https://microsoftedge.microsoft.com/addons/detail/tab-wrapper/knmghfobfanphniiidkcoaklddipiajj" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaEdge size={18} />
                                    </a>
                                </div>
                            )}
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Tab Wrapper</h3>
                        <p className="text-white/60 mb-4 text-sm leading-relaxed">
                            {isPhone 
                                ? "AI-powered browser extension that automatically organizes tabs into relevant groups based on content and purpose."
                                : "An intelligent browser extension that uses AI to automatically organize your tabs into relevant, similar, or identical groups based on their content and purpose. Keep your workspace clutter-free and boost productivity."
                            }
                        </p>
                        <div className="flex gap-2 flex-wrap">
                            <span className="text-xs text-white/40 font-mono">JavaScript </span>
                            <span className="text-xs text-white/40 font-mono"> Gen AI </span>
                            <span className="text-xs text-white/40 font-mono"> Browser APIs </span>
                            {!isPhone && <span className="text-xs text-white/40 font-mono"> Chrome Extension</span>}
                        </div>
                    </div>

                    {/* CodeForge */}
                    <div className={`group p-6 rounded-2xl ${isPhone ? 'bg-white/5 border-2 border-white shadow-[4px_4px_0px_#f0f0f2]' : 'brutal-card'}`}>
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-3 bg-yellow-500/20 rounded-lg text-yellow-400 text-xl ${isPhone ? '' : 'brutal-border'}`}><FaCode /></div>
                            {!isPhone ? (
                                <div className="flex items-center gap-1 rounded-full px-1.5 py-1 transition-all duration-300 ease-out group-hover:bg-white/5 group-hover:border group-hover:border-white/10 group-hover:px-2 group-hover:py-1.5 border border-transparent">
                                    {[
                                        { href: "https://github.com/Kathari-Hima-kishore/CodeForge", label: "Source", icon: FaCode, id: "cf-github" },
                                    ].map((item, idx, arr) => (
                                        <div key={item.id} className="flex items-center">
                                            <div className="relative" onMouseEnter={() => setHoveredIcon(item.id)} onMouseLeave={() => setHoveredIcon(null)}>
                                                <a href={item.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-9 h-9 rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-all duration-300 ease-out">
                                                    <item.icon size={18} />
                                                </a>
                                                <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-white/60 font-mono whitespace-nowrap transition-all duration-200 ${hoveredIcon === item.id ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'}`}>
                                                    {item.label}
                                                </span>
                                            </div>
                                            {idx < arr.length - 1 && <div className="w-px h-4 bg-white/0 group-hover:bg-white/10 transition-colors duration-300 mx-0.5" />}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex gap-5">
                                    <a href="https://github.com/Kathari-Hima-kishore/CodeForge" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaCode size={18} />
                                    </a>
                                </div>
                            )}
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">CodeForge</h3>
                        <p className="text-white/60 mb-4 text-sm leading-relaxed">
                            {isPhone
                                ? "Browser-based collaborative IDE with real-time sync, multi-language execution, and Docker deploys."
                                : "A browser-based collaborative IDE with real-time file sync, integrated chat, multi-language execution, and Docker deploys — zero setup from your browser."
                            }
                        </p>
                        <div className="flex gap-2 flex-wrap">
                            <span className="text-xs text-white/40 font-mono">Next.js</span>
                            <span className="text-xs text-white/40 font-mono">TypeScript</span>
                            <span className="text-xs text-white/40 font-mono">Socket.IO</span>
                            {!isPhone && <span className="text-xs text-white/40 font-mono">Docker</span>}
                        </div>
                    </div>

                    {/* Event Manager */}
                    <div className={`group p-6 rounded-2xl ${isPhone ? 'bg-white/5 border-2 border-white shadow-[4px_4px_0px_#f0f0f2]' : 'brutal-card'}`}>
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-3 bg-accent/20 rounded-lg text-accent text-xl ${isPhone ? '' : 'brutal-border-accent'}`}><FaCalendarAlt /></div>
                            {!isPhone ? (
                                <div className="flex items-center gap-1 rounded-full px-1.5 py-1 transition-all duration-300 ease-out group-hover:bg-white/5 group-hover:border group-hover:border-white/10 group-hover:px-2 group-hover:py-1.5 border border-transparent">
                                    {[
                                        { href: "https://github.com/Kathari-Hima-kishore/event-management-system-with-firebase", label: "Source", icon: FaCode, id: "ems-github" },
                                        { href: "https://event-management-system-with-fireba.vercel.app/", label: "Live", icon: FaExternalLinkAlt, id: "ems-live" },
                                    ].map((item, idx, arr) => (
                                        <div key={item.id} className="flex items-center">
                                            <div className="relative" onMouseEnter={() => setHoveredIcon(item.id)} onMouseLeave={() => setHoveredIcon(null)}>
                                                <a href={item.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-9 h-9 rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-all duration-300 ease-out">
                                                    <item.icon size={18} />
                                                </a>
                                                <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-white/60 font-mono whitespace-nowrap transition-all duration-200 ${hoveredIcon === item.id ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'}`}>
                                                    {item.label}
                                                </span>
                                            </div>
                                            {idx < arr.length - 1 && <div className="w-px h-4 bg-white/0 group-hover:bg-white/10 transition-colors duration-300 mx-0.5" />}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex gap-5">
                                    <a href="https://github.com/Kathari-Hima-kishore/event-management-system-with-firebase" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaCode size={18} />
                                    </a>
                                    <a href="https://event-management-system-with-fireba.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaExternalLinkAlt size={18} />
                                    </a>
                                </div>
                            )}
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Event Manager</h3>
                        <p className="text-white/60 mb-4 text-sm leading-relaxed">
                            {isPhone 
                                ? "Modern platform with real-time sync and 3-tier RBAC system. Built with Flask and Firebase."
                                : "A modern event management platform featuring real-time data synchronization and a robust 3-tier Role-Based Access Control (RBAC) system. Built with Flask and Firebase for seamless performance."
                            }
                        </p>
                        <div className="flex gap-2 flex-wrap">
                            <span className="text-xs text-white/40 font-mono">Python</span>
                            <span className="text-xs text-white/40 font-mono">Flask</span>
                            <span className="text-xs text-white/40 font-mono">Firebase</span>
                            {!isPhone && <span className="text-xs text-white/40 font-mono">RBAC</span>}
                        </div>
                    </div>

                    {/* AR Object Visualizer */}
                    <div className={`group p-6 rounded-2xl ${isPhone ? 'bg-white/5 border-2 border-white shadow-[4px_4px_0px_#f0f0f2]' : 'brutal-card'}`}>
                        <div className="flex justify-between items-start mb-4">
                            <div className={`p-3 bg-purple-500/20 rounded-lg text-purple-400 text-xl ${isPhone ? '' : 'brutal-border'}`}><FaCloud /></div>
                            {!isPhone ? (
                                <div className="flex items-center gap-1 rounded-full px-1.5 py-1 transition-all duration-300 ease-out group-hover:bg-white/5 group-hover:border group-hover:border-white/10 group-hover:px-2 group-hover:py-1.5 border border-transparent">
                                    {[
                                        { href: "https://github.com/Kathari-Hima-kishore/AR-3D-Visualizer", label: "Source", icon: FaCode, id: "ar-github" },
                                        { href: "https://arobjectvisualizer.vercel.app/", label: "Live", icon: FaExternalLinkAlt, id: "ar-live" },
                                    ].map((item, idx, arr) => (
                                        <div key={item.id} className="flex items-center">
                                            <div className="relative" onMouseEnter={() => setHoveredIcon(item.id)} onMouseLeave={() => setHoveredIcon(null)}>
                                                <a href={item.href} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center w-9 h-9 rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-all duration-300 ease-out">
                                                    <item.icon size={18} />
                                                </a>
                                                <span className={`absolute -bottom-5 left-1/2 -translate-x-1/2 text-[10px] text-white/60 font-mono whitespace-nowrap transition-all duration-200 ${hoveredIcon === item.id ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-1 pointer-events-none'}`}>
                                                    {item.label}
                                                </span>
                                            </div>
                                            {idx < arr.length - 1 && <div className="w-px h-4 bg-white/0 group-hover:bg-white/10 transition-colors duration-300 mx-0.5" />}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="flex gap-5">
                                    <a href="https://github.com/Kathari-Hima-kishore/AR-3D-Visualizer" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaCode size={18} />
                                    </a>
                                    <a href="https://arobjectvisualizer.vercel.app/" target="_blank" rel="noopener noreferrer" className="text-white/40 hover:text-white transition-colors">
                                        <FaExternalLinkAlt size={18} />
                                    </a>
                                </div>
                            )}
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">AR Object Visualizer</h3>
                        <p className="text-white/60 mb-4 text-sm leading-relaxed">
                            {isPhone 
                                ? "Web-based AR experience for visualizing 3D models in real-time directly in your browser."
                                : "A seamless web-based Augmented Reality experience. Visualize and interact with complex 3D models in real-time directly in your browser. Features interactive object manipulation (scale, rotate, place) without native app installation."
                            }
                        </p>
                        <div className="flex gap-2 flex-wrap">
                            <span className="text-xs text-white/40 font-mono">React</span>
                            <span className="text-xs text-white/40 font-mono">Node.js</span>
                            <span className="text-xs text-white/40 font-mono">WebGL</span>
                            {!isPhone && <span className="text-xs text-white/40 font-mono">WebAR</span>}
                        </div>
                    </div>


                </div>
            </motion.div>
        </section>
    )
})
