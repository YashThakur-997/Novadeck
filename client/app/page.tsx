import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "../components/ui/button"
import DashboardDemo from "../components/dashboard-demo"

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-[#f5f6f8] px-6 py-24 text-zinc-900">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(to_right,rgba(0,0,0,0.05)_0px,rgba(0,0,0,0.015)_2px,rgba(0,0,0,0.03)_2px,rgba(0,0,0,0.012)_46px,rgba(0,0,0,0.012)_48px,rgba(0,0,0,0.035)_48px,rgba(0,0,0,0.015)_94px,rgba(0,0,0,0.05)_96px)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_65%_55%_at_50%_36%,rgba(255,255,255,0.9),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_130%_110%_at_50%_50%,transparent_60%,rgba(255,255,255,0.9)_100%)]"
      />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-noise opacity-[0.03]" />

      <section className="relative z-10 mx-auto flex w-full max-w-6xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-zinc-900/10 bg-white/80 px-4 py-1.5 text-sm font-medium text-zinc-600 shadow-sm backdrop-blur-sm">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-green-500 opacity-75" />
            <span className="relative inline-flex size-1.5 rounded-full bg-green-500" />
          </span>
          Digital menus for restaurants
        </span>

        <h1 className="mt-8 text-balance text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
          Your menu,
          <br />
          one <span className="text-zinc-400">QR scan</span> away.
        </h1>

        <p className="mt-6 max-w-xl text-pretty text-base leading-relaxed text-zinc-500 sm:text-lg">
          VyntraSaaS turns your table QR codes into a beautiful digital menu.
          Guests browse dishes, leave Google reviews, and follow your socials —
          no app download needed.
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Button
            render={<Link href="/login" />}
            nativeButton={false}
            className="group relative h-12 gap-2 overflow-hidden rounded-full bg-green-700 px-7 text-sm font-semibold text-white transition-colors duration-300 hover:bg-green-800"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 group-hover:translate-x-full"
            />
            Get started
            <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-0.5" />
          </Button>
        </div>

        <DashboardDemo />
      </section>
    </main>
  )
}