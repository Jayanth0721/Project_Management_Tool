import { Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import {
  ArrowRight, Briefcase, GitMerge, FileText,
  Zap, ShieldCheck, BarChart3, Users, Clock, CheckCircle,
  Map, LayoutTemplate, Bot, Sparkles, Link2, Bell, Search,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Aurora palette tokens
// ─────────────────────────────────────────────────────────────────────────────
// bg: #03030a  (true black)
// violet:  #7c3aed / #a78bfa
// cyan:    #06b6d4 / #67e8f9
// amber:   #d97706 / #fbbf24
// rose:    #e11d48 / #fb7185
// indigo:  #4f46e5 / #818cf8

// ─────────────────────────────────────────────────────────────────────────────
// Feature bento data
// ─────────────────────────────────────────────────────────────────────────────
const features = [
  {
    icon: Briefcase,
    title: "Project Boards",
    desc: "Kanban with WIP limits, swimlanes, sprint goals, and drag-and-drop — every agile workflow you need.",
    iconGrad: "from-violet-500 to-indigo-600",
    glowColor: "#7c3aed",
    wide: true,
  },
  {
    icon: FileText,
    title: "Docs & Wikis",
    desc: "Slash commands, tables, status badges, page hierarchy, versioning, and @mention notifications.",
    iconGrad: "from-cyan-400 to-blue-500",
    glowColor: "#06b6d4",
    wide: false,
  },
  {
    icon: Map,
    title: "Epics Roadmap",
    desc: "Timeline of epics across sprints — see what's planned, in-flight, and shipped at a glance.",
    iconGrad: "from-indigo-400 to-violet-500",
    glowColor: "#4f46e5",
    wide: false,
  },
  {
    icon: Bot,
    title: "Automation Engine",
    desc: "Auto-assign, close parents, send due-date reminders — all rule-driven, no-code.",
    iconGrad: "from-amber-400 to-orange-500",
    glowColor: "#d97706",
    wide: false,
  },
  {
    icon: Link2,
    title: "Projects ↔ Docs",
    desc: "Link Docs spaces to projects, reference pages from issues, trace requirements to code.",
    iconGrad: "from-rose-400 to-pink-600",
    glowColor: "#e11d48",
    wide: false,
  },
  {
    icon: LayoutTemplate,
    title: "Page Templates",
    desc: "Meeting Notes, PRD, Retrospective, Decision Log, Tech Design — start any doc in seconds.",
    iconGrad: "from-pink-400 to-rose-500",
    glowColor: "#f43f5e",
    wide: false,
  },
  {
    icon: BarChart3,
    title: "Live Dashboards",
    desc: "Sprint velocity, burn-down charts, Gantt timelines — all live, all in one place.",
    iconGrad: "from-cyan-400 to-teal-500",
    glowColor: "#06b6d4",
    wide: false,
  },
  {
    icon: ShieldCheck,
    title: "Role-based Access",
    desc: "Owner, Admin, Member — workspace isolation, API tokens, and session management built in.",
    iconGrad: "from-slate-400 to-slate-600",
    glowColor: "#475569",
    wide: true,
  },
];

const stats = [
  { value: "15+", label: "Core features",     icon: CheckCircle, color: "#a78bfa" },
  { value: "100%", label: "Team visibility",  icon: Users,       color: "#67e8f9" },
  { value: "∞",    label: "Docs & spaces",    icon: FileText,    color: "#fbbf24" },
  { value: "0",    label: "Context switching", icon: Clock,      color: "#fb7185" },
];

const highlights = [
  { icon: Zap,      label: "Automation rules",  desc: "No-code triggers & actions", color: "#fbbf24" },
  { icon: GitMerge, label: "Sprint planning",   desc: "Backlog → sprint in one drag", color: "#a78bfa" },
  { icon: Bell,     label: "@Mention alerts",   desc: "Instant in-app notifications", color: "#67e8f9" },
];

// ─────────────────────────────────────────────────────────────────────────────
// Roadmap steps
// ─────────────────────────────────────────────────────────────────────────────
const roadmapSteps = [
  {
    step: "01", icon: Briefcase, iconGrad: "from-violet-500 to-indigo-600", glowColor: "#7c3aed",
    title: "Create your workspace",
    desc: "Set up your team in seconds. Invite members, assign roles, configure your first project.",
  },
  {
    step: "02", icon: GitMerge, iconGrad: "from-cyan-400 to-blue-500", glowColor: "#06b6d4",
    title: "Plan sprints & backlogs",
    desc: "Break epics into stories, drag issues into sprints, set velocity goals.",
  },
  {
    step: "03", icon: FileText, iconGrad: "from-indigo-400 to-violet-500", glowColor: "#4f46e5",
    title: "Write & link docs",
    desc: "Rich pages with slash commands, tables, and status badges — linked to issues.",
  },
  {
    step: "04", icon: Bot, iconGrad: "from-amber-400 to-orange-500", glowColor: "#d97706",
    title: "Automate repetitive work",
    desc: "Rules: auto-assign, close parents when sub-tasks finish, send reminders.",
  },
  {
    step: "05", icon: BarChart3, iconGrad: "from-rose-400 to-pink-600", glowColor: "#e11d48",
    title: "Track progress live",
    desc: "Velocity charts, Gantt timelines, and burn-down views in real time.",
  },
  {
    step: "06", icon: Sparkles, iconGrad: "from-pink-400 to-violet-500", glowColor: "#a78bfa",
    title: "Ship with confidence",
    desc: "Full traceability from spec → issue → done. Whole team aligned, every release.",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Fake Kanban board preview
// ─────────────────────────────────────────────────────────────────────────────
const kanbanCols = [
  {
    label: "To Do", dot: "#7c3aed",
    cards: [
      { title: "Design system tokens", tag: "DESIGN", tagColor: "#a78bfa", tagBg: "rgba(167,139,250,0.12)" },
      { title: "User onboarding flow", tag: "UX", tagColor: "#67e8f9", tagBg: "rgba(103,232,249,0.10)" },
    ],
  },
  {
    label: "In Progress", dot: "#d97706",
    cards: [
      { title: "API rate limiting", tag: "BACKEND", tagColor: "#fbbf24", tagBg: "rgba(251,191,36,0.12)" },
      { title: "Kanban drag-drop", tag: "FEAT", tagColor: "#a78bfa", tagBg: "rgba(167,139,250,0.12)" },
    ],
  },
  {
    label: "Review", dot: "#06b6d4",
    cards: [
      { title: "Auth token refresh", tag: "SECURITY", tagColor: "#fb7185", tagBg: "rgba(251,113,133,0.12)" },
    ],
  },
  {
    label: "Done", dot: "#10b981",
    cards: [
      { title: "Sprint planning UI", tag: "FEAT", tagColor: "#a78bfa", tagBg: "rgba(167,139,250,0.12)" },
      { title: "Notification center", tag: "UX", tagColor: "#67e8f9", tagBg: "rgba(103,232,249,0.10)" },
    ],
  },
];

function AppPreview() {
  return (
    <div className="relative w-full max-w-3xl mx-auto rounded-2xl overflow-hidden"
      style={{
        border: "1px solid rgba(255,255,255,0.08)",
        background: "rgba(255,255,255,0.02)",
        boxShadow: "0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.05), 0 0 80px rgba(124,58,237,0.08), 0 0 60px rgba(6,182,212,0.05)",
        backdropFilter: "blur(24px)",
      }}>
      {/* Chrome */}
      <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.015)" }}>
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(251,113,133,0.6)" }} />
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(251,191,36,0.6)" }} />
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: "rgba(16,185,129,0.6)" }} />
        </div>
        <div className="flex-1 flex justify-center">
          <div className="flex items-center gap-2 rounded-md px-3 py-1 w-44" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.05)" }}>
            <Search className="h-3 w-3" style={{ color: "rgba(255,255,255,0.2)" }} />
            <span className="text-[11px]" style={{ color: "rgba(255,255,255,0.2)" }}>Search…</span>
          </div>
        </div>
      </div>
      {/* Body */}
      <div className="flex h-56">
        {/* Sidebar */}
        <div className="w-36 flex flex-col gap-0.5 p-2 shrink-0" style={{ borderRight: "1px solid rgba(255,255,255,0.05)", background: "rgba(255,255,255,0.01)" }}>
          {[
            { icon: "🏠", label: "Dashboard", active: false, ac: "#a78bfa" },
            { icon: "📋", label: "Board", active: true, ac: "#a78bfa" },
            { icon: "📚", label: "Docs", active: false, ac: "#67e8f9" },
            { icon: "⚡", label: "Automation", active: false, ac: "#fbbf24" },
          ].map((item) => (
            <div key={item.label}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[11px] cursor-default transition-colors"
              style={item.active ? { background: `${item.ac}18`, color: item.ac } : { color: "rgba(255,255,255,0.25)" }}
            >
              <span>{item.icon}</span>
              <span className="font-medium">{item.label}</span>
            </div>
          ))}
        </div>
        {/* Kanban */}
        <div className="flex-1 overflow-x-auto p-3">
          <div className="flex gap-3 h-full" style={{ minWidth: "500px" }}>
            {kanbanCols.map((col) => (
              <div key={col.label} className="flex flex-col gap-2 w-[124px] shrink-0">
                <div className="flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: col.dot }} />
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.35)" }}>{col.label}</span>
                </div>
                {col.cards.map((card) => (
                  <div key={card.title} className="rounded-lg p-2 cursor-default transition-all hover:-translate-y-0.5"
                    style={{ border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.035)" }}>
                    <p className="text-[10px] font-medium leading-tight mb-1.5" style={{ color: "rgba(255,255,255,0.7)" }}>{card.title}</p>
                    <span className="text-[9px] font-bold rounded px-1.5 py-0.5" style={{ color: card.tagColor, background: card.tagBg }}>{card.tag}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Animated Roadmap
// ─────────────────────────────────────────────────────────────────────────────
function RoadmapSection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const spineRef   = useRef<SVGRectElement>(null);
  const stepsRef   = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // Pre-hide cards with inline styles (avoids Tailwind JIT purge)
    stepsRef.current.forEach((el) => {
      if (!el) return;
      el.style.opacity   = "0";
      el.style.transform = "translateY(30px)";
      el.style.transition = "opacity 0.8s ease, transform 0.8s ease";
    });

    // Pre-hide spine
    const spine = spineRef.current;
    if (spine) {
      spine.style.transform   = "scaleY(0)";
      spine.style.transformOrigin = "top";
      spine.style.transition  = "transform 3s cubic-bezier(0.4,0,0.2,1)";
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          // Animate spine growing downward
          if (spine) spine.style.transform = "scaleY(1)";
          // Stagger-reveal each card
          stepsRef.current.forEach((el, i) => {
            if (!el) return;
            setTimeout(() => {
              el.style.opacity   = "1";
              el.style.transform = "translateY(0)";
            }, 100 + i * 260);
          });
          observer.disconnect();
        });
      },
      { threshold: 0.05 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="relative z-10 py-32 overflow-hidden">

      {/* ── Section header ── */}
      <div className="text-center mb-20 px-6">
        <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-5"
          style={{ border: "1px solid rgba(167,139,250,0.3)", background: "rgba(167,139,250,0.07)", color: "#c4b5fd" }}>
          <Map className="h-3 w-3" /> How it works
        </span>
        <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4">
          Your journey from{" "}
          <span style={{ background: "linear-gradient(135deg,#a78bfa,#67e8f9,#fbbf24)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            idea to shipped
          </span>
        </h2>
        <p className="text-sm leading-relaxed max-w-md mx-auto" style={{ color: "rgba(255,255,255,0.28)" }}>
          Six steps. One workspace. Zero context switching.
        </p>
      </div>

      {/* ── Timeline layout ── */}
      <div className="relative max-w-5xl mx-auto px-6 sm:px-10">

        {/* Vertical spine */}
        <div
          className="absolute hidden md:block pointer-events-none"
          style={{ left: "50%", top: 0, bottom: 0, width: "1px", transform: "translateX(-50%)", zIndex: 0 }}
        >
          {/* Glow blur layer */}
          <div className="absolute inset-0 w-[6px] -translate-x-[2.5px]"
            style={{ background: "linear-gradient(to bottom, #7c3aed, #06b6d4, #d97706, #e11d48, #a78bfa)", filter: "blur(6px)", opacity: 0.2 }} />
          {/* Crisp animated spine */}
          <svg className="absolute inset-0 w-full h-full" preserveAspectRatio="none" viewBox="0 0 1 100" fill="none">
            <defs>
              <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
                <stop offset="0%"   stopColor="#7c3aed" />
                <stop offset="22%"  stopColor="#06b6d4" />
                <stop offset="47%"  stopColor="#d97706" />
                <stop offset="72%"  stopColor="#e11d48" />
                <stop offset="100%" stopColor="#a78bfa" />
              </linearGradient>
            </defs>
            <rect ref={spineRef} x="0" y="0" width="1" height="100" fill="url(#sg)" />
          </svg>
        </div>

        {/* ── Step rows ── */}
        <div className="relative flex flex-col gap-10" style={{ zIndex: 1 }}>
          {roadmapSteps.map(({ step, icon: Icon, iconGrad, glowColor, title, desc }, idx) => {
            const isRight = idx % 2 !== 0;
            return (
              <div
                key={step}
                ref={(el) => { stepsRef.current[idx] = el; }}
                className={`flex items-stretch gap-0 ${isRight ? "flex-row-reverse" : "flex-row"}`}
              >
                {/* ══ Card ══ */}
                <div
                  className="relative w-full md:w-[46%] rounded-2xl overflow-hidden"
                  style={{ transition: "transform 0.3s ease, box-shadow 0.3s ease" }}
                  onMouseEnter={(e) => {
                    const t = e.currentTarget as HTMLElement;
                    t.style.transform = "translateY(-6px)";
                    t.style.boxShadow = `0 24px 80px ${glowColor}30, 0 0 0 1px ${glowColor}45`;
                  }}
                  onMouseLeave={(e) => {
                    const t = e.currentTarget as HTMLElement;
                    t.style.transform = "translateY(0)";
                    t.style.boxShadow = "none";
                  }}
                >
                  {/* Card background */}
                  <div className="absolute inset-0 rounded-2xl"
                    style={{
                      background: `linear-gradient(140deg, ${glowColor}12 0%, rgba(8,8,18,0.95) 55%)`,
                      border: `1px solid ${glowColor}28`,
                    }}
                  />
                  {/* Top edge spotlight */}
                  <div className="absolute top-0 left-0 right-0 h-28 pointer-events-none"
                    style={{ background: `radial-gradient(ellipse at ${isRight ? "75%" : "25%"} 0%, ${glowColor}22 0%, transparent 70%)` }}
                  />
                  {/* Giant watermark number */}
                  <div
                    className="absolute bottom-0 select-none pointer-events-none font-black"
                    style={{
                      [isRight ? "left" : "right"]: "8px",
                      fontSize: "130px",
                      lineHeight: 0.82,
                      background: `linear-gradient(180deg, ${glowColor} 0%, rgba(255,255,255,0.15) 100%)`,
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                      opacity: 0.22,
                    }}
                  >
                    {step}
                  </div>

                  {/* Card content */}
                  <div className="relative p-7">
                    {/* Icon + step pill */}
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${iconGrad}`}
                        style={{ boxShadow: `0 6px 24px ${glowColor}50` }}
                      >
                        <Icon className="h-5 w-5 text-white" />
                      </div>
                      <span
                        className="text-[11px] font-black tracking-widest uppercase rounded-full px-3 py-1.5"
                        style={{
                          color: "#fff",
                          background: `linear-gradient(135deg, ${glowColor}cc, ${glowColor}88)`,
                          border: `1px solid ${glowColor}`,
                          boxShadow: `0 2px 12px ${glowColor}50`,
                          textShadow: "0 1px 3px rgba(0,0,0,0.5)",
                        }}
                      >
                        {step}
                      </span>
                    </div>

                    <h3 className="text-[17px] font-bold text-white leading-snug mb-2.5">{title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: "rgba(255,255,255,0.36)" }}>{desc}</p>

                    {/* Bottom accent line */}
                    <div className="mt-6 h-px rounded-full"
                      style={{ background: `linear-gradient(${isRight ? "to left" : "to right"}, ${glowColor}60, transparent 80%)` }}
                    />
                  </div>
                </div>

                {/* ══ Centre connector ══ */}
                <div className="hidden md:flex w-[8%] shrink-0 items-center justify-center relative">
                  <div className="absolute inset-x-0 h-px"
                    style={{ background: `linear-gradient(${isRight ? "to right" : "to left"}, transparent, ${glowColor}55)` }}
                  />
                  <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full"
                    style={{ background: "#03030a", border: `2px solid ${glowColor}`, boxShadow: `0 0 0 5px ${glowColor}12, 0 0 22px ${glowColor}55` }}
                  >
                    <div className="h-3 w-3 rounded-full animate-pulse" style={{ background: glowColor }} />
                  </div>
                </div>

                {/* ══ Spacer ══ */}
                <div className="hidden md:block w-[46%]" />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}


// ─────────────────────────────────────────────────────────────────────────────
// Leaf logo
// ─────────────────────────────────────────────────────────────────────────────
function LeafLogo({ size = 15 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="fill-current text-white">
      <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20C19 20 22 3 22 3c-1 2-8 2-8 2S9 5 6 9c-1 1.39-1.9 2.92-2.33 4.5" />
    </svg>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main LandingPage
// ─────────────────────────────────────────────────────────────────────────────
export function LandingPage() {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden text-white flex flex-col" style={{ background: "#03030a" }}>

      {/* ── Aurora orb background ── */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none select-none">
        {/* Violet — top left */}
        <div className="absolute -top-40 -left-40 h-[700px] w-[700px] rounded-full opacity-[0.22]"
          style={{ background: "radial-gradient(circle, #7c3aed 0%, transparent 65%)", filter: "blur(1px)", animation: "pulse 11s ease-in-out infinite" }} />
        {/* Amber — top right */}
        <div className="absolute -top-20 -right-32 h-[600px] w-[600px] rounded-full opacity-[0.16]"
          style={{ background: "radial-gradient(circle, #d97706 0%, transparent 65%)", filter: "blur(1px)", animation: "pulse 14s ease-in-out infinite 2s" }} />
        {/* Cyan — center bottom */}
        <div className="absolute top-[55%] left-[30%] h-[500px] w-[500px] rounded-full opacity-[0.14]"
          style={{ background: "radial-gradient(circle, #06b6d4 0%, transparent 65%)", animation: "pulse 16s ease-in-out infinite 4s" }} />
        {/* Rose — bottom left */}
        <div className="absolute bottom-[5%] -left-20 h-[550px] w-[550px] rounded-full opacity-[0.14]"
          style={{ background: "radial-gradient(circle, #e11d48 0%, transparent 65%)", filter: "blur(1px)", animation: "pulse 12s ease-in-out infinite 1s" }} />
        {/* Indigo — bottom right */}
        <div className="absolute -bottom-20 -right-20 h-[500px] w-[500px] rounded-full opacity-[0.16]"
          style={{ background: "radial-gradient(circle, #4f46e5 0%, transparent 65%)", animation: "pulse 9s ease-in-out infinite 3s" }} />
        {/* Centre micro bloom */}
        <div className="absolute top-[38%] left-[48%] h-[250px] w-[250px] rounded-full opacity-[0.10]"
          style={{ background: "radial-gradient(circle, #a78bfa 0%, transparent 65%)", animation: "pulse 20s ease-in-out infinite 7s" }} />
        {/* Fine grain noise */}
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")" }} />
      </div>

      {/* ── Navbar ── */}
      <nav className="relative z-20 flex items-center justify-between px-8 py-5">
        {/* Logo */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl shadow-lg"
            style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)", boxShadow: "0 4px 20px rgba(124,58,237,0.4)" }}>
            <LeafLogo size={15} />
          </div>
          <span className="text-[17px] font-bold tracking-tight">Bloomcraft</span>
        </div>

        {/* Center nav pill */}
        <div className="hidden md:flex items-center gap-1 rounded-full px-2 py-1"
          style={{ border: "1px solid rgba(255,255,255,0.08)", background: "rgba(255,255,255,0.03)", backdropFilter: "blur(16px)" }}>
          {["Features", "Docs", "Roadmap", "Pricing"].map((l) => (
            <span key={l} className="px-3 py-1.5 text-sm rounded-full cursor-default transition-all hover:text-white/80"
              style={{ color: "rgba(255,255,255,0.42)" }}>
              {l}
            </span>
          ))}
        </div>

        {/* CTA */}
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-sm font-medium transition-colors" style={{ color: "rgba(255,255,255,0.45)" }}>
            Sign in
          </Link>
          <Link to="/register"
            className="flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)", boxShadow: "0 4px 24px rgba(124,58,237,0.4)" }}>
            Get started <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section className="relative z-10 flex flex-col items-center justify-center text-center px-6 pt-16 pb-12">
        {/* Eyebrow */}
        <div className="mb-8 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold"
          style={{ border: "1px solid rgba(167,139,250,0.3)", background: "rgba(167,139,250,0.08)", color: "#c4b5fd" }}>
          <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: "#a78bfa" }} />
          The all-in-one team workspace
        </div>

        {/* Headline */}
        <h1 className="font-black tracking-[-0.03em] leading-[0.94] max-w-5xl mb-7"
          style={{ fontSize: "clamp(52px, 8vw, 96px)", textShadow: "0 2px 60px rgba(0,0,0,0.5)" }}>
          <span className="text-white">Where great teams</span>
          <br />
          <span className="relative inline-block">
            {/* Multi-colour aurora glow behind word */}
            <span className="absolute inset-0 blur-3xl opacity-50 rounded-full"
              style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4, #d97706, #e11d48)" }} />
            <span className="relative" style={{
              background: "linear-gradient(135deg, #a78bfa 0%, #67e8f9 40%, #fbbf24 75%, #fb7185 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}>
              bloom.
            </span>
          </span>
        </h1>

        <p className="text-base sm:text-lg max-w-xl leading-relaxed mb-10" style={{ color: "rgba(255,255,255,0.38)" }}>
          Plan projects, ship sprints, write docs, and automate workflows — everything your team needs in one beautiful workspace.
        </p>

        {/* CTA buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 mb-12">
          <Link to="/register"
            className="group flex items-center gap-2 rounded-2xl px-8 py-3.5 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)", boxShadow: "0 8px 40px rgba(124,58,237,0.45)" }}>
            Start for free
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <Link to="/login"
            className="rounded-2xl px-8 py-3.5 text-sm font-semibold transition-all duration-200"
            style={{ border: "1px solid rgba(255,255,255,0.1)", background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.5)" }}>
            Sign in to workspace →
          </Link>
        </div>

        {/* Avatar strip */}
        <div className="flex items-center gap-2 text-xs" style={{ color: "rgba(255,255,255,0.22)" }}>
          <span className="flex -space-x-1.5">
            {["#7c3aed","#06b6d4","#d97706","#e11d48","#4f46e5"].map((c, i) => (
              <span key={i} className="h-6 w-6 rounded-full border-2 flex items-center justify-center text-[10px] font-bold text-white"
                style={{ background: c, borderColor: "#03030a" }}>
                {String.fromCharCode(65 + i)}
              </span>
            ))}
          </span>
          <span>Trusted by growing teams</span>
        </div>
      </section>

      {/* ── App Preview ── */}
      <div className="relative z-10 px-6 sm:px-10 pb-20">
        <AppPreview />
      </div>

      {/* ── Highlight strip ── */}
      <section className="relative z-10 px-6 sm:px-12 py-16" style={{ borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8">
          {highlights.map(({ icon: Icon, label, desc, color }) => (
            <div key={label} className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{ background: `${color}18`, border: `1px solid ${color}30` }}>
                <Icon className="h-4 w-4" style={{ color }} />
              </div>
              <div>
                <p className="text-sm font-semibold mb-0.5" style={{ color: "rgba(255,255,255,0.8)" }}>{label}</p>
                <p className="text-xs leading-relaxed" style={{ color: "rgba(255,255,255,0.3)" }}>{desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Roadmap ── */}
      <RoadmapSection />

      {/* ── Features bento ── */}
      <section className="relative z-10 px-6 sm:px-12 pt-10 pb-20">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="text-center mb-14">
            <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-5"
              style={{ border: "1px solid rgba(103,232,249,0.25)", background: "rgba(103,232,249,0.07)", color: "#67e8f9" }}>
              <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: "#67e8f9" }} />
              Built for every workflow
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-white mb-4">
              One workspace,{" "}
              <span style={{ background: "linear-gradient(135deg, #a78bfa, #67e8f9)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                endless possibilities
              </span>
            </h2>
            <p className="text-sm leading-relaxed max-w-md mx-auto" style={{ color: "rgba(255,255,255,0.3)" }}>
              From your first sprint to your hundredth release — Bloomcraft grows with your team.
            </p>
          </div>

          {/* Bento */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {features.map(({ icon: Icon, title, desc, iconGrad, glowColor, wide }) => (
              <div key={title}
                className={`group relative overflow-hidden rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1 ${wide ? "lg:col-span-2" : ""}`}
                style={{
                  background: `radial-gradient(ellipse at top left, ${glowColor}10 0%, rgba(255,255,255,0.015) 70%)`,
                  border: `1px solid ${glowColor}25`,
                  boxShadow: `0 4px 30px ${glowColor}0a`,
                }}>
                {/* Hover shine */}
                <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                  style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.04) 0%, transparent 60%)" }} />
                <div className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${iconGrad} shadow-lg`}>
                  <Icon className="h-5 w-5 text-white" />
                </div>
                <h3 className="text-base font-semibold text-white mb-2">{title}</h3>
                <p className="text-sm leading-relaxed group-hover:text-white/50 transition-colors" style={{ color: "rgba(255,255,255,0.32)" }}>{desc}</p>
                <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-all duration-300">
                  <ArrowRight className="h-4 w-4" style={{ color: "rgba(255,255,255,0.2)" }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Stats strip ── */}
      <section className="relative z-10 px-6 sm:px-12 py-10">
        <div className="max-w-5xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-2xl overflow-hidden"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.05)" }}>
            {stats.map(({ value, label, icon: Icon, color }) => (
              <div key={label}
                className="group flex flex-col items-center gap-3 px-6 py-10 text-center transition-all duration-300"
                style={{ background: "#03030a" }}
                onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.background = `${color}08`; }}
                onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.background = "#03030a"; }}>
                <Icon className="h-5 w-5 transition-colors duration-300" style={{ color: "rgba(255,255,255,0.12)" }} />
                <span className="text-[42px] font-black tracking-tight leading-none"
                  style={{ background: "linear-gradient(180deg, #fff 0%, rgba(255,255,255,0.5) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {value}
                </span>
                <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "rgba(255,255,255,0.22)" }}>{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className="relative z-10 px-6 sm:px-12 py-36">
        <div className="max-w-3xl mx-auto text-center relative">
          {/* Aurora behind CTA */}
          <div className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center">
            <div className="h-80 w-80 rounded-full opacity-20"
              style={{ background: "radial-gradient(circle, #7c3aed 0%, #06b6d4 50%, transparent 70%)", filter: "blur(40px)" }} />
          </div>
          <div className="pointer-events-none absolute left-1/2 -top-px -translate-x-1/2 h-px w-80"
            style={{ background: "linear-gradient(90deg, transparent, #a78bfa80, #67e8f980, transparent)" }} />

          <span className="inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold mb-7"
            style={{ border: "1px solid rgba(167,139,250,0.3)", background: "rgba(167,139,250,0.08)", color: "#c4b5fd" }}>
            <Sparkles className="h-3 w-3" /> Ready to grow?
          </span>

          <h2 className="text-4xl sm:text-5xl font-black tracking-tight text-white mb-5 leading-tight">
            Let your team{" "}
            <span style={{ background: "linear-gradient(135deg, #a78bfa, #67e8f9, #fbbf24)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              bloom
            </span>
          </h2>
          <p className="text-sm mb-10 max-w-sm mx-auto leading-relaxed" style={{ color: "rgba(255,255,255,0.3)" }}>
            Join teams already using Bloomcraft to plan, document, and ship — faster, together.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/register"
              className="group flex items-center gap-2 rounded-2xl px-9 py-4 text-sm font-bold text-white transition-all duration-200 hover:-translate-y-0.5"
              style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)", boxShadow: "0 8px 40px rgba(124,58,237,0.45)" }}>
              Create free workspace
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link to="/login"
              className="rounded-2xl px-9 py-4 text-sm font-semibold transition-all duration-200"
              style={{ border: "1px solid rgba(255,255,255,0.08)", color: "rgba(255,255,255,0.4)" }}>
              Already have an account?
            </Link>
          </div>
          <p className="mt-5 text-xs" style={{ color: "rgba(255,255,255,0.14)" }}>No credit card required · Free for up to 5 members</p>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="relative z-10" style={{ background: "#03030a", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
        <div className="max-w-5xl mx-auto px-8 pt-14 pb-10">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-10 mb-12">
            {/* Brand */}
            <div className="col-span-2 sm:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl shadow-lg"
                  style={{ background: "linear-gradient(135deg, #7c3aed, #06b6d4)", boxShadow: "0 4px 16px rgba(124,58,237,0.35)" }}>
                  <LeafLogo size={15} />
                </div>
                <span className="text-base font-bold tracking-tight">Bloomcraft</span>
              </div>
              <p className="text-xs leading-relaxed max-w-[170px]" style={{ color: "rgba(255,255,255,0.2)" }}>
                The workspace where ambitious teams plan, build, and bloom together.
              </p>
            </div>

            {[
              { title: "Product", items: ["Features", "Roadmap", "Changelog", "Pricing"] },
              { title: "Company", items: ["About", "Blog", "Careers", "Contact"] },
              { title: "Legal",   items: ["Privacy", "Terms", "Cookies", "Licenses"] },
            ].map(({ title, items }) => (
              <div key={title}>
                <p className="text-[11px] font-semibold uppercase tracking-widest mb-4" style={{ color: "rgba(255,255,255,0.18)" }}>{title}</p>
                <ul className="space-y-3">
                  {items.map((l) => (
                    <li key={l}><span className="text-sm cursor-default transition-colors" style={{ color: "rgba(255,255,255,0.28)" }}>{l}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8" style={{ borderTop: "1px solid rgba(255,255,255,0.05)" }}>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.15)" }}>
              © {new Date().getFullYear()} Bloomcraft, Inc. · Source code licensed under Apache-2.0
            </p>
            <p className="text-xs flex items-center gap-1" style={{ color: "rgba(255,255,255,0.1)" }}>
              Made with <span style={{ color: "#a78bfa" }}>✦</span> for growing teams
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}