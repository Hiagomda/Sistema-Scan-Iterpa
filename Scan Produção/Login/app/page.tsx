"use client"

import { DigitalBackground } from "@/components/login/digital-background"
import { LoginForm } from "@/components/login/login-form"
import { FloatingElements } from "@/components/login/floating-elements"
import { motion } from "framer-motion"

export default function LoginPage() {
  return (
    <main className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Background animado */}
      <DigitalBackground />
      
      {/* Elementos flutuantes decorativos */}
      <FloatingElements />
      
      {/* Conteúdo principal */}
      <div className="relative z-10 w-full px-4 py-8">
        <div className="max-w-6xl mx-auto flex items-center justify-center">
          
          {/* Formulário de login centralizado */}
          <LoginForm />
        </div>
      </div>
    </main>
  )
}
