"use client"

import { useEffect, useRef, useState } from "react"
import {
  BarChart3,
  Bell,
  CalendarDays,
  Check,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  Users,
} from "lucide-react"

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

function useCountUp(target: number, start: boolean, duration = 1100) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!start) return
    let raf: number
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setValue(Math.round(target * eased))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [start, target, duration])

  return value
}

function useNow(interval = 1000) {
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), interval)
    return () => clearInterval(id)
  }, [interval])

  return now
}

type NavItem = { label: string; icon: typeof LayoutDashboard }

const workspaceItems: NavItem[] = [
  { label: "Overview", icon: LayoutDashboard },
  { label: "Inbox", icon: Inbox },
  { label: "Projects", icon: FolderKanban },
  { label: "Calendar", icon: CalendarDays },
]

const manageItems: NavItem[] = [
  { label: "Team", icon: Users },
  { label: "Analytics", icon: BarChart3 },
  { label: "Settings", icon: Settings },
]

type Task = {
  title: string
  tag: string
  tagColor: string
  prio: string
  av: string
}

const initialTasks: Task[] = [
  { title: "Revise onboarding flow", tag: "Design", tagColor: "bg-violet-500/15 text-violet-300", prio: "bg-amber-400", av: "MK" },
  { title: "Ship pricing page v2", tag: "Frontend", tagColor: "bg-sky-500/15 text-sky-300", prio: "bg-emerald-400", av: "JT" },
  { title: "Migrate auth to new stack", tag: "Backend", tagColor: "bg-rose-500/15 text-rose-300", prio: "bg-rose-400", av: "SL" },
  { title: "Write Q3 launch notes", tag: "Content", tagColor: "bg-amber-500/15 text-amber-300", prio: "bg-zinc-500", av: "YK" },
  { title: "Investor dashboard demo", tag: "Product", tagColor: "bg-teal-500/15 text-teal-300", prio: "bg-emerald-400", av: "AS" },
]

const extraTasks: Task[] = [
  { title: "Polish login animations", tag: "Frontend", tagColor: "bg-sky-500/15 text-sky-300", prio: "bg-emerald-400", av: "MK" },
  { title: "Audit API error handling", tag: "Backend", tagColor: "bg-rose-500/15 text-rose-300", prio: "bg-amber-400", av: "SL" },
  { title: "Share Q3 roadmap", tag: "Product", tagColor: "bg-teal-500/15 text-teal-300", prio: "bg-zinc-500", av: "AS" },
  { title: "Update brand guidelines", tag: "Design", tagColor: "bg-violet-500/15 text-violet-300", prio: "bg-rose-400", av: "YK" },
]

export default function DashboardDemo() {
  const { ref, inView } = useInView<HTMLDivElement>(0.1)
  const [activeWorkspace, setActiveWorkspace] = useState("Overview")
  const [activeManage, setActiveManage] = useState<string | null>(null)
  const [tasks, setTasks] = useState(initialTasks)
  const [done, setDone] = useState<number[]>([])
  const [taskCount, setTaskCount] = useState(5)

  const toggleTask = (index: number) =>
    setDone((d) => (d.includes(index) ? d.filter((i) => i !== index) : [...d, index]))

  const addTask = () => {
    if (taskCount >= tasks.length + extraTasks.length) return
    setTasks((t) => [...t, extraTasks[taskCount - initialTasks.length]])
    setTaskCount((c) => c + 1)
  }

  const rise = (delay: number) =>
    inView
      ? `animate-rise [animation-delay:${delay}ms]`
      : "opacity-0"

  const lineRef = useRef<SVGPolylineElement>(null)
  const [lineDrawn, setLineDrawn] = useState(false)

  useEffect(() => {
    if (!inView || !lineRef.current || lineDrawn) return
    const el = lineRef.current
    const len = el.getTotalLength()
    el.style.strokeDasharray = `${len}`
    el.style.strokeDashoffset = `${len}`
    const raf = requestAnimationFrame(() => {
      el.style.transition = "stroke-dashoffset 1.6s cubic-bezier(0.22,1,0.36,1)"
      el.style.strokeDashoffset = "0"
    })
    setLineDrawn(true)
    return () => cancelAnimationFrame(raf)
  }, [inView, lineDrawn])

  const now = useNow()

  const stats = [
    { label: "Total Tasks", value: 284, delta: "+12%", up: true },
    { label: "In Progress", value: 47, delta: "+5", up: true },
    { label: "Due Today", value: 12, delta: "2 overdue", up: false },
  ]

  const velocity = [40, 65, 50, 80, 60, 95, 75]
  const teamLoad = [
    { n: "Alex", p: 80 },
    { n: "Maya", p: 55 },
    { n: "Sam", p: 90 },
    { n: "Jade", p: 35 },
  ]

  const chartY = [70, 60, 64, 44, 50, 30, 38, 22, 26]
  const chartPoints = chartY.map((y, i) => `${i * 40},${y}`).join(" ")
  const chartPath = chartY.map((y, i) => `${i === 0 ? "M" : "L"}${i * 40} ${y}`).join(" ")
  const [hover, setHover] = useState<number | null>(null)

  const handleChartMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 320
    const idx = Math.min(Math.max(Math.round(x / 40), 0), chartY.length - 1)
    setHover(idx)
  }

  return (
    <div ref={ref} className="relative mt-16 w-full max-w-7xl">
      <div
        aria-hidden
        className={`absolute -inset-x-8 top-8 bottom-0 rounded-[2rem] bg-green-500/10 blur-3xl animate-glow`}
      />
      <div className="group/window relative overflow-hidden rounded-2xl border border-white/10 bg-[#0d0f14] shadow-2xl shadow-black/60 transition-all duration-700 ease-out hover:border-white/20 animate-float [mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_100%)]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-gradient-to-t from-white/80 via-white/30 to-transparent"
        />

        {/* window chrome */}
        <div className="flex items-center gap-3 border-b border-white/10 bg-white/[0.03] px-4 py-3">
          <span className="size-3 rounded-full bg-[#ff5f57] transition-transform duration-300 hover:scale-110" />
          <span className="size-3 rounded-full bg-[#febc2e] transition-transform duration-300 hover:scale-110" />
          <span className="size-3 rounded-full bg-[#28c840] transition-transform duration-300 hover:scale-110" />
          <button
            type="button"
            className="group ml-auto flex h-7 w-72 items-center gap-2 rounded-md bg-white/5 px-3 text-[11px] text-zinc-500 transition-all duration-300 hover:bg-white/10 hover:text-zinc-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 active:scale-[0.98]"
          >
            <Search size={12} className="transition-transform duration-300 group-hover:scale-110" />
            Search projects, tasks, people...
            <kbd className="ml-auto rounded border border-white/10 bg-white/5 px-1.5 text-[10px] text-zinc-500">
              ⌘K
            </kbd>
          </button>
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            <button
              type="button"
              aria-label="Notifications"
              className="group flex size-7 items-center justify-center rounded-md text-zinc-500 transition-colors duration-300 hover:bg-white/10 hover:text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 active:scale-95"
            >
              <Bell size={14} className="transition-transform duration-300 group-hover:animate-wiggle" />
            </button>
            {/* <div className="relative flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-[10px] font-semibold text-white transition-transform duration-300 hover:scale-110">
              YK
              <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-emerald-400 ring-2 ring-[#0d0f14]" />
            </div> */}
          </div>
        </div>

        <div className="flex min-h-[28rem] sm:min-h-[42rem]">
          {/* sidebar */}
          <aside className="hidden w-52 shrink-0 flex-col gap-0.5 border-r border-white/10 bg-white/[0.02] p-3 sm:flex">
            <div
              className={`mb-3 flex items-center gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2 transition-colors duration-300 hover:bg-white/[0.06] ${rise(0)}`}
            >
              <div className="flex size-6 items-center justify-center rounded-md bg-gradient-to-br from-emerald-400 to-teal-600 text-[11px] font-bold text-white transition-transform duration-300 hover:rotate-[8deg]">
                N
              </div>
              <div className="text-xs font-semibold text-zinc-200">Novadeck</div>
            </div>

            <div className="px-2.5 pb-1 pt-2 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              Workspace
            </div>
            {workspaceItems.map(({ label, icon: Icon }, i) => {
              const active = activeWorkspace === label
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveWorkspace(label)}
                  className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-200 active:scale-[0.97] ${rise(60 + i * 40)} ${
                    active
                      ? "bg-emerald-500/15 font-semibold text-emerald-300"
                      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  }`}
                >
                  <Icon
                    size={14}
                    className={`transition-transform duration-200 group-hover:-translate-y-px group-hover:scale-110 ${
                      active ? "text-emerald-300" : ""
                    }`}
                  />
                  {label}
                  {active && (
                    <span className="ml-auto size-1.5 animate-pulse rounded-full bg-emerald-400" />
                  )}
                </button>
              )
            })}

            <div className="px-2.5 pb-1 pt-3 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
              Manage
            </div>
            {manageItems.map(({ label, icon: Icon }, i) => {
              const active = activeManage === label
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setActiveManage(active ? null : label)}
                  className={`group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-xs transition-all duration-200 active:scale-[0.97] ${rise(220 + i * 40)} ${
                    active
                      ? "bg-white/10 font-semibold text-zinc-100"
                      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  }`}
                >
                  <Icon size={14} className="transition-transform duration-200 group-hover:-translate-y-px group-hover:scale-110" />
                  {label}
                </button>
              )
            })}

            <div
              className={`mt-auto flex items-center gap-2.5 rounded-lg bg-white/[0.03] px-2.5 py-2 transition-all duration-300 hover:bg-white/[0.06] ${rise(380)}`}
            >
              <div className="flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-400 to-orange-600 text-[10px] font-semibold text-white transition-transform duration-300 hover:scale-110">
                AS
              </div>
              <div className="flex-1">
                <div className="text-xs font-medium text-zinc-200">Alex Stone</div>
                <div className="text-[10px] text-zinc-500">alex@novadeck.io</div>
              </div>
            </div>
          </aside>

          {/* main content */}
          <div className="flex-1 p-5">
            <div className="flex items-center justify-between">
              <div className={`${rise(0)}`}>
                <div className="text-base font-semibold text-zinc-100">
                  {now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening"}, Alex
                </div>
                <div className="text-xs text-zinc-500">
                  Here is what&apos;s happening with your projects today.
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs tabular-nums text-zinc-400 transition-colors duration-300 hover:border-white/20">
                  <CalendarDays size={12} />
                  {now.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </div>
                <button
                  type="button"
                  onClick={addTask}
                  disabled={taskCount >= tasks.length + extraTasks.length}
                  className="group flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 transition-all duration-200 hover:bg-emerald-500/25 hover:text-emerald-200 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus size={12} className="transition-transform duration-200 group-hover:rotate-90" />
                  New Task
                </button>
              </div>
            </div>

            {/* stat cards */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              {stats.map(({ label, value, delta, up }, i) => (
                <CountUpCard key={label} label={label} value={value} delta={delta} up={up} inView={inView} delay={60 + i * 80} />
              ))}
            </div>

            {/* weekly activity */}
            <div className={`mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.05] ${rise(340)}`}>
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-zinc-300">Weekly Activity</div>
                <div className="flex items-center gap-2 text-[10px] text-zinc-500">
                  <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-emerald-400" /> This week
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-white/20" /> Last week
                  </span>
                </div>
              </div>
              <svg
                viewBox="0 0 320 90"
                className="mt-3 w-full cursor-crosshair"
                aria-hidden
                onMouseMove={handleChartMove}
                onMouseLeave={() => setHover(null)}
              >
                <defs>
                  <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#34d399" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <polyline
                  points={chartPoints}
                  fill="none"
                  stroke="rgba(255,255,255,0.15)"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  className={inView ? "animate-rise [animation-delay:350ms]" : "opacity-0"}
                />
                <polygon
                  points={`${chartPoints} 320,90 0,90`}
                  fill="url(#area)"
                  className="transition-opacity duration-1000"
                  style={{ opacity: inView ? 1 : 0 }}
                />
                <polyline
                  ref={lineRef}
                  points={chartPoints}
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{ opacity: inView ? 1 : 0 }}
                />
                <path id="chart-line" d={chartPath} fill="none" stroke="none" />

                <g className="transition-opacity duration-700" style={{ opacity: inView ? 1 : 0 }}>
                  <circle r="5" fill="#34d399" opacity="0.25">
                    <animateMotion dur="7s" repeatCount="indefinite" rotate="auto">
                      <mpath href="#chart-line" />
                    </animateMotion>
                  </circle>
                  <circle r="2.5" fill="#34d399">
                    <animateMotion dur="7s" repeatCount="indefinite" rotate="auto">
                      <mpath href="#chart-line" />
                    </animateMotion>
                  </circle>
                </g>

                {hover !== null && (
                  <g>
                    <line
                      x1={hover * 40}
                      y1="4"
                      x2={hover * 40}
                      y2="86"
                      stroke="rgba(255,255,255,0.2)"
                      strokeWidth="1"
                      strokeDasharray="2 2"
                    />
                    <circle cx={hover * 40} cy={chartY[hover]} r="3.5" fill="#0d0f14" stroke="#34d399" strokeWidth="2" />
                    <g transform={`translate(${Math.min(hover * 40, 285)}, 8)`}>
                      <rect x="-22" y="-9" width="44" height="16" rx="5" fill="#34d399" />
                      <text x="0" y="1" textAnchor="middle" fontSize="9" fontWeight="700" fill="#07130e">
                        {chartY[hover]}
                      </text>
                    </g>
                  </g>
                )}
              </svg>
              <div className="mt-1 flex justify-between text-[9px] text-zinc-600">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
                  <span key={d} className={rise(420 + i * 30)}>
                    {d}
                  </span>
                ))}
              </div>
            </div>

            {/* active tasks */}
            <div className="mt-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="text-xs font-semibold text-zinc-300">
                  Active Tasks{" "}
                  <span className="ml-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 tabular-nums">
                    {tasks.length - done.length} left
                  </span>
                </div>
                <div className="group flex cursor-pointer items-center gap-1 text-[10px] text-emerald-400 transition-colors duration-200 hover:text-emerald-300">
                  View all
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5">→</span>
                </div>
              </div>
              <div className="space-y-2">
                {tasks.map(({ title, tag, tagColor, prio, av }, i) => {
                  const isDone = done.includes(i)
                  return (
                    <button
                      key={title}
                      type="button"
                      onClick={() => toggleTask(i)}
                      aria-pressed={isDone}
                      className={`group flex w-full cursor-pointer items-center gap-3 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5 text-left transition-all duration-300 hover:translate-x-0.5 hover:border-white/20 hover:bg-white/[0.06] active:scale-[0.99] ${rise(500 + i * 60)} ${
                        isDone ? "opacity-60" : ""
                      }`}
                    >
                      <span className={`relative flex size-2 transition-all duration-200 ${isDone ? "scale-110" : "group-hover:scale-125"} `}>
                        <span
                          className={`absolute inset-0 rounded-full ${isDone ? "bg-emerald-400" : `${prio} opacity-60 group-hover:opacity-100`}`}
                        />
                        <span className="relative inline-flex size-2 rounded-full overflow-visible">
                          <Check
                            size={9}
                            strokeWidth={3}
                            className={`absolute -inset-[3px] text-[#0d0f14] transition-all duration-200 ${
                              isDone ? "scale-100 opacity-100" : "scale-0 opacity-0"
                            }`}
                          />
                        </span>
                      </span>
                      <span
                        className={`flex-1 truncate text-xs transition-colors duration-200 ${
                          isDone ? "text-zinc-500 line-through decoration-zinc-600" : "text-zinc-300"
                        }`}
                      >
                        {title}
                      </span>
                      <span
                        className={`hidden rounded-full px-2 py-0.5 text-[10px] font-medium transition-transform duration-200 group-hover:scale-105 sm:inline ${tagColor}`}
                      >
                        {tag}
                      </span>
                      <span className="flex size-5 items-center justify-center rounded-full bg-gradient-to-br from-zinc-400 to-zinc-600 text-[9px] font-semibold text-white transition-transform duration-200 group-hover:scale-110">
                        {av}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* right sidebar */}
          <aside className="hidden w-44 shrink-0 flex-col gap-3 border-l border-white/10 bg-white/[0.02] p-3 md:flex">
            <div className={`transition-colors duration-300 hover:bg-white/[0.02] ${rise(0)}`}>
              <div className="text-[11px] font-semibold text-zinc-400">Sprint Progress</div>
              <div className="mt-2">
                <div className="flex justify-between text-[10px] text-zinc-500">
                  <span>Sprint 12</span>
                  <span className="text-emerald-400 tabular-nums">
                    <CountUpValue value={68} inView={inView} />%
                  </span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-[width] duration-[1.2s] ease-out"
                    style={{ width: inView ? "68%" : "0%" }}
                  />
                </div>
                <div className="mt-1.5 text-[9px] text-zinc-600">14 of 21 tasks done</div>
              </div>
            </div>

            <div className={`rounded-lg border border-white/10 bg-white/[0.03] p-3 transition-all duration-300 hover:border-white/20 ${rise(120)}`}>
              <div className="text-[11px] font-semibold text-zinc-400">Velocity</div>
              <div className="mt-2 flex items-end justify-between gap-1">
                {velocity.map((h, i) => (
                  <div
                    key={i}
                    className={`w-full rounded-sm transition-all duration-500 ease-out ${
                      i === 5 ? "bg-emerald-400" : "bg-white/15"
                    }`}
                    style={{
                      height: `${h * 0.35}px`,
                      transitionDelay: `${i * 60}ms`,
                      opacity: inView ? 1 : 0,
                      transform: inView ? "scaleY(1)" : "scaleY(0)",
                      transformOrigin: "bottom",
                    }}
                  />
                ))}
              </div>
            </div>

            <div className={`rounded-lg border border-white/10 bg-white/[0.03] p-3 transition-all duration-300 hover:border-white/20 ${rise(240)}`}>
              <div className="text-[11px] font-semibold text-zinc-400">Team Load</div>
              <div className="mt-2 space-y-2">
                {teamLoad.map(({ n, p }, i) => (
                  <div key={n}>
                    <div className="flex justify-between text-[9px] text-zinc-500">
                      <span>{n}</span>
                      <span className="tabular-nums">{p}%</span>
                    </div>
                    <div className="mt-0.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className={`h-full rounded-full transition-[width] duration-700 ease-out ${
                          p > 80 ? "bg-rose-400" : p > 60 ? "bg-amber-400" : "bg-emerald-400"
                        }`}
                        style={{ width: inView ? `${p}%` : "0%", transitionDelay: `${i * 80}ms` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  )
}

function CountUpValue({ value, inView }: { value: number; inView: boolean }) {
  return <>{useCountUp(value, inView)}</>
}

function CountUpCard({
  label,
  value,
  delta,
  up,
  inView,
  delay,
}: {
  label: string
  value: number
  delta: string
  up: boolean
  inView: boolean
  delay: number
}) {
  const count = useCountUp(value, inView)
  return (
    <div
      className={inView ? "animate-rise" : "opacity-0"}
      style={{ animationDelay: `${delay}ms` }}
    >
      <TiltCard className="group relative overflow-hidden rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-all duration-300 hover:border-white/20 hover:bg-white/[0.06] hover:shadow-lg hover:shadow-black/20">
        <span
          aria-hidden
          className="pointer-events-none absolute -right-6 -top-6 size-16 rounded-full bg-emerald-500/10 opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-100"
        />
        <div className="text-[11px] text-zinc-500">{label}</div>
        <div className="mt-1 flex items-baseline justify-between">
          <span className="text-2xl font-bold tracking-tight tabular-nums text-zinc-100">{count}</span>
          <span
            className={`text-[11px] font-medium transition-transform duration-300 ${
              up ? "text-emerald-400 group-hover:-translate-y-0.5" : "text-rose-400 group-hover:-translate-y-0.5"
            }`}
          >
            {delta}
          </span>
        </div>
      </TiltCard>
    </div>
  )
}

function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = (e.clientX - rect.left) / rect.width - 0.5
    const y = (e.clientY - rect.top) / rect.height - 0.5
    el.style.transform = `perspective(600px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px) scale(1.02)`
  }

  const handleLeave = () => {
    const el = ref.current
    if (!el) return
    el.style.transform = "perspective(600px) rotateX(0deg) rotateY(0deg) translateY(0) scale(1)"
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`[transform-style:preserve-3d] transition-transform duration-200 ease-out will-change-transform ${className ?? ""}`}
    >
      {children}
    </div>
  )
}