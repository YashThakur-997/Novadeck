"use client";

import { useEffect, type ComponentType, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  CreditCard,
  FileBarChart,
  Grid,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Receipt,
  Settings as SettingsIcon,
  ShoppingBag,
  Sparkles,
  User,
  Utensils,
  UtensilsCrossed,
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { LanguageSwitcher, useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export interface ShellNavItem {
  id: string;
  label: string;
  icon: ComponentType<{ size?: number; className?: string }>;
  badge?: number | string;
}

interface DashboardShellProps {
  role: "ADMIN" | "CLIENT";
  navItems?: ShellNavItem[];
  activeId: string;
  onNavigate: (id: string) => void;
  embedded?: boolean;
  children: ReactNode;
}

const DEFAULT_RECEPTION_NAV: ShellNavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "tables", label: "Tables", icon: Grid },
  { id: "orders", label: "Orders", icon: ShoppingBag },
  { id: "menu", label: "Menu", icon: UtensilsCrossed },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "reports", label: "Reports", icon: FileBarChart },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

export default function DashboardShell({
  role,
  navItems,
  activeId,
  onNavigate,
  embedded,
  children,
}: DashboardShellProps) {
  const router = useRouter();
  const { user, loading, logout } = useAuth();
  const { t } = useI18n();

  const items = navItems || DEFAULT_RECEPTION_NAV;

  useEffect(() => {
    if (loading || !user) return;
    if (user.role !== role) {
      router.replace(user.role === "ADMIN" ? "/admin" : "/client");
    }
  }, [loading, user, role, router]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center text-sm text-muted-foreground">
        <Loader2 size={24} className="mr-2 animate-spin text-emerald-600" />
        {t("Loading MenuFlow…")}
      </div>
    );
  }

  if (!user || user.role !== role) return null;

  const handleLogout = () => {
    logout();
    if (!embedded) router.replace("/login");
  };

  return (
    <div
      className={cn(
        "relative bg-[#f8faf9] dark:bg-background text-foreground font-sans",
        embedded ? "h-full" : "min-h-dvh"
      )}
    >
      {/* Sidebar: Light for CLIENT role, Dark for ADMIN role */}
      <aside
        className={cn(
          "inset-y-0 left-0 z-40 hidden w-64 flex-col shadow-sm md:flex",
          embedded ? "absolute" : "fixed",
          role === "CLIENT"
            ? "bg-white dark:bg-card border-r border-slate-200/90 dark:border-border text-slate-800 dark:text-foreground"
            : "bg-[#111827] text-white shadow-xl"
        )}
      >
        {/* Brand Header */}
        <div
          className={cn(
            "flex items-center gap-2.5 px-6 py-5 border-b",
            role === "CLIENT"
              ? "border-slate-100 dark:border-border"
              : "border-white/10"
          )}
        >
          <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
            <Utensils size={18} />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span
                className={cn(
                  "font-extrabold text-base tracking-tight",
                  role === "CLIENT"
                    ? "text-slate-900 dark:text-white"
                    : "text-white"
                )}
              >
                Menu<span className="text-emerald-600 dark:text-emerald-400">Flow</span>
              </span>
            </div>
            <p
              className={cn(
                "text-[10px] font-semibold tracking-wide uppercase",
                role === "CLIENT"
                  ? "text-emerald-600 dark:text-emerald-400 font-bold"
                  : "text-emerald-400/90"
              )}
            >
              {t("Digital Dining")}
            </p>
          </div>
        </div>

        {/* Nav links matching desktop mockup */}
        <nav className="flex-1 space-y-1.5 px-3 py-4">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all",
                  isActive
                    ? "bg-emerald-600 text-white shadow-sm font-bold"
                    : role === "CLIENT"
                    ? "text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-muted hover:text-slate-900 dark:hover:text-foreground"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                )}
              >
                <div className="flex items-center gap-3">
                  <Icon size={17} />
                  <span>{t(item.label)}</span>
                </div>
                {item.badge && (
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full text-[10px] font-bold",
                      isActive
                        ? "bg-white/20 text-white"
                        : role === "CLIENT"
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-emerald-500/20 text-emerald-300"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Profile & Logout */}
        <div
          className={cn(
            "border-t p-4",
            role === "CLIENT"
              ? "border-slate-100 dark:border-border"
              : "border-white/10"
          )}
        >
          <div
            className={cn(
              "flex items-center gap-3 rounded-xl p-3 border",
              role === "CLIENT"
                ? "bg-slate-50 dark:bg-muted/50 border-slate-200/70 dark:border-border"
                : "bg-white/5 border-transparent"
            )}
          >
            <div className="flex size-9 items-center justify-center rounded-full bg-emerald-700 text-white font-bold text-xs shadow-xs">
              R
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={cn(
                  "truncate text-xs font-bold",
                  role === "CLIENT"
                    ? "text-slate-900 dark:text-foreground"
                    : "text-white"
                )}
              >
                {t("Reception")}
              </p>
              <p
                className={cn(
                  "truncate text-[10px]",
                  role === "CLIENT"
                    ? "text-slate-500 dark:text-muted-foreground"
                    : "text-slate-400"
                )}
              >
                {user.email}
              </p>
            </div>
            <button
              onClick={handleLogout}
              title={t("Logout")}
              className={cn(
                "p-1.5 rounded-lg transition-colors",
                role === "CLIENT"
                  ? "text-slate-400 hover:text-slate-800 dark:hover:text-foreground hover:bg-slate-200/60 dark:hover:bg-muted"
                  : "text-slate-400 hover:text-white hover:bg-white/10"
              )}
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Container */}
      <div className="md:pl-64">
        {/* Top bar with Reception badge matching Screen 1 */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/80 bg-background/95 backdrop-blur-md px-6 py-3.5">
          <div className="flex items-center gap-3">
            <span className="md:hidden font-extrabold text-base tracking-tight text-foreground">
              Menu<span className="text-emerald-600">Flow</span>
            </span>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <span>{t("Management Portal")}</span>
              <span>•</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                {t("Live Console")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {role === "CLIENT" && (
              <LanguageSwitcher />
            )}
            <button
              onClick={() => alert("All kitchen orders and table sessions are syncing live.")}
              className="flex size-9 items-center justify-center rounded-xl border border-border bg-muted/30 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Bell size={16} />
            </button>

            {/* Reception Pill Badge matching Screen 1 */}
            <div className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 shadow-xs">
              <div className="flex size-6 items-center justify-center rounded-full bg-slate-800 text-white font-bold text-[10px]">
                R
              </div>
              <span className="text-xs font-bold text-foreground">
                {t("Reception")}
              </span>
            </div>

            <button
              onClick={handleLogout}
              className="md:hidden text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              {t("Logout")}
            </button>
          </div>
        </header>

        {/* Mobile Horizontal Navigation */}
        <nav className="flex gap-2 overflow-x-auto border-b border-border bg-background px-4 py-2 md:hidden no-scrollbar">
          {items.map((item) => {
            const Icon = item.icon;
            const isActive = activeId === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id)}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold transition-all",
                  isActive
                    ? "bg-emerald-600 text-white"
                    : "text-muted-foreground hover:bg-muted"
                )}
              >
                <Icon size={14} />
                {t(item.label)}
              </button>
            );
          })}
        </nav>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}