"use client"

import { motion } from "framer-motion"
import { Binary, Cpu, Database, Cloud, Wifi, Code } from "lucide-react"

const elements = [
  { Icon: Binary, x: "10%", y: "15%", delay: 0, size: 24 },
  { Icon: Cpu, x: "85%", y: "20%", delay: 0.5, size: 28 },
  { Icon: Database, x: "15%", y: "75%", delay: 1, size: 22 },
  { Icon: Cloud, x: "80%", y: "70%", delay: 1.5, size: 26 },
  { Icon: Wifi, x: "5%", y: "45%", delay: 2, size: 20 },
  { Icon: Code, x: "92%", y: "50%", delay: 2.5, size: 24 },
]

export function FloatingElements() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {elements.map(({ Icon, x, y, delay, size }, index) => (
        <motion.div
          key={index}
          className="absolute text-primary/20"
          style={{ left: x, top: y }}
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0.2, 0.4, 0.2],
            scale: 1,
            y: [0, -10, 0],
          }}
          transition={{
            opacity: { duration: 3, repeat: Infinity, delay },
            scale: { duration: 0.5, delay },
            y: { duration: 4, repeat: Infinity, delay, ease: "easeInOut" },
          }}
        >
          <Icon size={size} />
        </motion.div>
      ))}
    </div>
  )
}
