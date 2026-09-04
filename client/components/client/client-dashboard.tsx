"use client"

import { useState } from "react"
import { Settings as SettingsIcon, UtensilsCrossed } from "lucide-react"
import DashboardShell from "@/components/dashboard/dashboard-shell"
import MenuManager from "./menu-manager"
import SettingsForm from "./settings-form"

type Tab = "menu" | "settings"

export default function ClientDashboard() {
  const [active, setActive] = useState<Tab>("menu")

  return (
    <DashboardShell
      role="CLIENT"
      navItems={[
        { id: "menu", label: "Menu", icon: UtensilsCrossed },
        { id: "settings", label: "Settings", icon: SettingsIcon },
      ]}
      activeId={active}
      onNavigate={(id) => setActive(id as Tab)}
    >
      {active === "menu" ? <MenuManager /> : <SettingsForm />}
    </DashboardShell>
  )
}