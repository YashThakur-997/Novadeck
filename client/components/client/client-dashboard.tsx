"use client";

import { useState } from "react";
import {
  BadgePercent,
  CreditCard,
  Grid,
  LayoutDashboard,
  Settings as SettingsIcon,
  ShoppingBag,
  UtensilsCrossed,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/dashboard-shell";
import AnalyticsDashboard from "./analytics-dashboard";
import OrdersPanel from "./orders-panel";
import PaymentsPanel from "./payments-panel";
import LiveTables from "./live-tables";
import MenuManager from "./menu-manager";
import SettingsForm from "./settings-form";
import OffersPanel from "./offers-panel";
import OrderNotificationToast from "./order-notification-toast";
import WaiterCallToast from "./waiter-call-toast";
import { LanguageProvider } from "@/lib/i18n";

type Tab =
  | "tables"
  | "dashboard"
  | "orders"
  | "menu"
  | "offers"
  | "payments"
  | "settings";

function ClientDashboard() {
  const [active, setActive] = useState<Tab>("tables");

  return (
    <>
      <DashboardShell
        role="CLIENT"
        navItems={[
          { id: "tables", label: "Tables", icon: Grid },
          { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
          { id: "orders", label: "Orders", icon: ShoppingBag },
          { id: "menu", label: "Menu", icon: UtensilsCrossed },
          { id: "offers", label: "Offers", icon: BadgePercent },
          { id: "payments", label: "Payments", icon: CreditCard },
          { id: "settings", label: "Settings", icon: SettingsIcon },
        ]}
        activeId={active}
        onNavigate={(id) => setActive(id as Tab)}
      >
        {active === "tables" ? (
          <LiveTables />
        ) : active === "dashboard" ? (
          <AnalyticsDashboard />
        ) : active === "orders" ? (
          <OrdersPanel />
        ) : active === "menu" ? (
          <MenuManager />
        ) : active === "offers" ? (
          <OffersPanel />
        ) : active === "payments" ? (
          <PaymentsPanel />
        ) : (
          <SettingsForm />
        )}
      </DashboardShell>

      {/* Real-time Order Audio Chime & Floating Toast Alert */}
      <OrderNotificationToast
        onViewOrder={() => {
          setActive("orders");
        }}
      />

      {/* Real-time Waiter Call ("ring the bell") Alerts */}
      <WaiterCallToast
        onViewTable={() => {
          setActive("tables");
        }}
      />
    </>
  );
}

export default function ClientDashboardWithI18n() {
  return (
    <LanguageProvider>
      <ClientDashboard />
    </LanguageProvider>
  );
}
