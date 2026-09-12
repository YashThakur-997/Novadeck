"use client"

import { useState } from "react"
import { ReceiptText, Settings as SettingsIcon, UtensilsCrossed } from "lucide-react"
import DashboardShell from "@/components/dashboard/dashboard-shell"
import MenuManager from "./menu-manager"
import SettingsForm from "./settings-form"
import LiveTables from "./live-tables"

type Tab = "menu" | "orders" | "settings"

export default function ClientDashboard() {
  const [active, setActive] = useState<Tab>("menu")

  return (
    <DashboardShell
      role="CLIENT"
      navItems={[
        { id: "menu", label: "Menu", icon: UtensilsCrossed },
        { id: "orders", label: "Live Tables", icon: ReceiptText },
        { id: "settings", label: "Settings", icon: SettingsIcon },
      ]}
      activeId={active}
      onNavigate={(id) => setActive(id as Tab)}
    >
      {active === "menu" ? (
        <MenuManager />
      ) : active === "orders" ? (
        <LiveTables />
      ) : (
        <SettingsForm />
      )}
    </DashboardShell>
  )
}