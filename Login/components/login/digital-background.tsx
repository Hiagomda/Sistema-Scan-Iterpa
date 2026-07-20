"use client"

import { useEffect, useRef } from "react"
import { motion } from "framer-motion"

function FloatingParticle({ delay, duration, x, size }: { delay: number; duration: number; x: number; size: number }) {
  return (
    <motion.div
      className="absolute rounded-full bg-primary/30"
      style={{ width: size, height: size, left: `${x}%` }}
      initial={{ y: "100vh", opacity: 0 }}
      animate={{
        y: "-100vh",
        opacity: [0, 1, 1, 0],
      }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: "linear",
      }}
    />
  )
}

function DataStream({ x, delay }: { x: number; delay: number }) {
  const chars = "01"
  const streamLength = 15
  
  return (
    <motion.div
      className="absolute text-primary/40 font-mono text-xs flex flex-col gap-1"
      style={{ left: `${x}%` }}
      initial={{ y: "-100%", opacity: 0 }}
      animate={{
        y: "100vh",
        opacity: [0, 0.8, 0.8, 0],
      }}
      transition={{
        duration: 8,
        delay,
        repeat: Infinity,
        ease: "linear",
      }}
    >
      {Array.from({ length: streamLength }).map((_, i) => (
        <span key={i} style={{ opacity: 1 - (i * 0.06) }}>
          {chars[Math.floor(Math.random() * chars.length)]}
        </span>
      ))}
    </motion.div>
  )
}

function GridLine({ direction, position, delay }: { direction: "horizontal" | "vertical"; position: number; delay: number }) {
  const isHorizontal = direction === "horizontal"
  
  return (
    <motion.div
      className="absolute bg-primary/10"
      style={{
        [isHorizontal ? "top" : "left"]: `${position}%`,
        [isHorizontal ? "left" : "top"]: 0,
        [isHorizontal ? "width" : "height"]: "100%",
        [isHorizontal ? "height" : "width"]: "1px",
      }}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, delay }}
    />
  )
}

export function DigitalBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    
    const particles: { x: number; y: number; vx: number; vy: number; size: number }[] = []
    const particleCount = 50
    
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        size: Math.random() * 2 + 1,
      })
    }
    
    function animate() {
      if (!ctx || !canvas) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      
      particles.forEach((particle, i) => {
        particle.x += particle.vx
        particle.y += particle.vy
        
        if (particle.x < 0 || particle.x > canvas.width) particle.vx *= -1
        if (particle.y < 0 || particle.y > canvas.height) particle.vy *= -1
        
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        ctx.fillStyle = "rgba(0, 200, 200, 0.5)"
        ctx.fill()
        
        // Draw connections
        particles.forEach((otherParticle, j) => {
          if (i === j) return
          const dx = particle.x - otherParticle.x
          const dy = particle.y - otherParticle.y
          const distance = Math.sqrt(dx * dx + dy * dy)
          
          if (distance < 150) {
            ctx.beginPath()
            ctx.moveTo(particle.x, particle.y)
            ctx.lineTo(otherParticle.x, otherParticle.y)
            ctx.strokeStyle = `rgba(0, 200, 200, ${0.15 * (1 - distance / 150)})`
            ctx.stroke()
          }
        })
      })
      
      requestAnimationFrame(animate)
    }
    
    animate()
    
    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])
  
  return (
    <div className="absolute inset-0 overflow-hidden">
      {/* Base gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-background via-background to-secondary" />
      
      {/* Animated canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 opacity-60" />
      
      {/* Grid lines */}
      <div className="absolute inset-0 opacity-50">
        {Array.from({ length: 10 }).map((_, i) => (
          <GridLine key={`h-${i}`} direction="horizontal" position={i * 10 + 5} delay={i * 0.1} />
        ))}
        {Array.from({ length: 10 }).map((_, i) => (
          <GridLine key={`v-${i}`} direction="vertical" position={i * 10 + 5} delay={i * 0.1} />
        ))}
      </div>
      
      {/* Data streams */}
      <div className="absolute inset-0 overflow-hidden opacity-60">
        {Array.from({ length: 8 }).map((_, i) => (
          <DataStream key={i} x={10 + i * 12} delay={i * 1.2} />
        ))}
      </div>
      
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden">
        {Array.from({ length: 20 }).map((_, i) => (
          <FloatingParticle
            key={i}
            delay={i * 0.5}
            duration={8 + Math.random() * 4}
            x={Math.random() * 100}
            size={2 + Math.random() * 4}
          />
        ))}
      </div>
      
      {/* Glowing orbs */}
      <motion.div
        className="absolute w-96 h-96 rounded-full bg-primary/5 blur-3xl"
        style={{ top: "10%", right: "10%" }}
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.3, 0.5, 0.3],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute w-64 h-64 rounded-full bg-accent/5 blur-3xl"
        style={{ bottom: "20%", left: "5%" }}
        animate={{
          scale: [1.2, 1, 1.2],
          opacity: [0.2, 0.4, 0.2],
        }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />

      {/* Background Text - Nome completo grande */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none select-none overflow-hidden">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          className="relative flex flex-col items-center"
        >
          {/* Texto principal grande */}
          <motion.h1
            className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-primary/15 via-primary/8 to-transparent leading-tight tracking-tight text-center uppercase"
            animate={{
              opacity: [0.5, 0.7, 0.5],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          >
            Núcleo de
          </motion.h1>
          <motion.h1
            className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-primary/15 via-primary/8 to-transparent leading-tight tracking-tight text-center uppercase"
            animate={{
              opacity: [0.5, 0.7, 0.5],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.2 }}
          >
            Tecnologia da
          </motion.h1>
          <motion.h1
            className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-black text-transparent bg-clip-text bg-gradient-to-b from-primary/15 via-primary/8 to-transparent leading-tight tracking-tight text-center uppercase"
            animate={{
              opacity: [0.5, 0.7, 0.5],
            }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          >
            Informação
          </motion.h1>
          
          {/* NTI em destaque */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="mt-4 md:mt-8"
          >
            <motion.span
              className="text-6xl sm:text-7xl md:text-8xl lg:text-9xl xl:text-[12rem] font-black text-transparent bg-clip-text bg-gradient-to-b from-primary/20 via-primary/10 to-transparent tracking-widest"
              animate={{
                opacity: [0.4, 0.6, 0.4],
              }}
              transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
            >
              NTI
            </motion.span>
          </motion.div>

          {/* Glow effect */}
          <div className="absolute inset-0 flex flex-col items-center justify-center blur-3xl opacity-30">
            <span className="text-4xl sm:text-5xl md:text-7xl lg:text-8xl xl:text-9xl font-black text-primary leading-tight text-center">
              NÚCLEO DE TECNOLOGIA DA INFORMAÇÃO
            </span>
          </div>
        </motion.div>

        {/* Linhas decorativas */}
        <motion.div
          className="absolute bottom-[15%] w-full flex items-center justify-center gap-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
        >
          <motion.div 
            className="h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
            initial={{ width: 0 }}
            animate={{ width: "25%" }}
            transition={{ duration: 2, delay: 1.2 }}
          />
          <motion.div
            className="w-2 h-2 rounded-full bg-primary/30"
            animate={{ scale: [1, 1.5, 1], opacity: [0.3, 0.6, 0.3] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <motion.div 
            className="h-px bg-gradient-to-r from-transparent via-primary/20 to-transparent"
            initial={{ width: 0 }}
            animate={{ width: "25%" }}
            transition={{ duration: 2, delay: 1.2 }}
          />
        </motion.div>
      </div>
    </div>
  )
}
