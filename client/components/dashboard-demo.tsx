"use client"

import { useEffect, useRef, useState } from "react"
import { Settings as SettingsIcon, UtensilsCrossed } from "lucide-react"
import { cn } from "@/lib/utils"
import { DemoAuthProvider } from "@/lib/demo-auth"
import DashboardShell from "@/components/dashboard/dashboard-shell"
import MenuManager from "@/components/client/menu-manager"
import SettingsForm from "@/components/client/settings-form"

function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T>(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          obs.disconnect()
        }
      },
      { threshold },
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [threshold])

  return { ref, inView }
}

type NavId = "menu" | "settings"

export default function DashboardDemo() {
  const { ref, inView } = useInView<HTMLDivElement>(0.1)
  const [active, setActive] = useState<NavId>("menu")

  return (
    <div ref={ref} className="relative mt-16 w-full max-w-6xl">
      <div
        aria-hidden
        className="absolute -inset-x-8 top-8 bottom-0 rounded-[2rem] bg-green-500/10 blur-3xl animate-glow"
      />
      <div className="group/window relative overflow-hidden rounded-2xl border border-border bg-background shadow-2xl shadow-black/20 transition-all duration-700 ease-out hover:shadow-black/25 animate-float [mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_100%)]">
        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-border bg-muted/30 px-4 py-3">
          <span className="size-3 rounded-full bg-[#ff5f57] transition-transform duration-300 hover:scale-110" />
          <span className="size-3 rounded-full bg-[#febc2e] transition-transform duration-300 hover:scale-110" />
          <span className="size-3 rounded-full bg-[#28c840] transition-transform duration-300 hover:scale-110" />
          <div className="pointer-events-none mx-auto flex h-7 w-64 items-center gap-2 rounded-lg bg-background/80 px-3 text-xs text-muted-foreground ring-1 ring-border">
            <span className="size-1.5 rounded-full bg-primary/60" />
            app.vyntrasaas.com/client
          </div>
        </div>

        <div
          className={cn(
            "pointer-events-none relative h-[32rem] overflow-hidden sm:h-[38rem] select-none",
            inView ? "animate-rise" : "opacity-0"
          )}
        >
          <DemoAuthProvider>
            <DashboardShell
              embedded
              role="CLIENT"
              navItems={[
                { id: "menu", label: "Menu", icon: UtensilsCrossed },
                { id: "settings", label: "Settings", icon: SettingsIcon },
              ]}
              activeId={active}
              onNavigate={(id) => setActive(id as NavId)}
            >
              {active === "menu" ? <MenuManager /> : <SettingsForm />}
            </DashboardShell>
          </DemoAuthProvider>
        </div>
      </div>
    </div>
  )
}