import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  Check,
  CircleHelp,
  FileText,
  LayoutDashboard,
  Link2,
  PanelsTopLeft,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";

const features = [
  {
    icon: PanelsTopLeft,
    title: "Projects that stay clear",
    description:
      "Organize issues, priorities, sprints, and backlogs in a board your whole team can follow.",
    label: "PLAN",
  },
  {
    icon: BookOpen,
    title: "Knowledge beside the work",
    description:
      "Write and organize team docs, keep page history, and connect references back to issues.",
    label: "DOCUMENT",
  },
  {
    icon: Zap,
    title: "Less repetitive follow-up",
    description:
      "Create rules for common project events and keep a record of what each rule did.",
    label: "AUTOMATE",
  },
];

const issueRows = [
  { key: "WEB-142", title: "Prepare onboarding flow", status: "In progress", tone: "amber" },
  { key: "WEB-139", title: "Review billing settings", status: "In review", tone: "violet" },
  { key: "WEB-134", title: "Update workspace guide", status: "To do", tone: "slate" },
];

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[650px]">
      <div className="absolute -inset-5 rounded-[2rem] bg-emerald-900/[0.04] blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-[#e4e8e2] bg-white shadow-[0_28px_90px_-40px_rgba(27,48,36,0.28)]">
        <div className="flex h-12 items-center justify-between border-b border-[#edf0eb] px-4 sm:px-5">
          <div className="flex items-center gap-2">
            <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#e8f1e9] text-[#315d3d]">
              <PanelsTopLeft size={13} strokeWidth={2} />
            </div>
            <span className="text-xs font-semibold text-[#28342b]">Acme Studio</span>
            <span className="text-xs text-[#a2aaa1]">/</span>
            <span className="text-xs text-[#7b857b]">Website refresh</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-6 w-6 rounded-full border-2 border-white bg-[#d7e8d8]" />
            <span className="-ml-2 h-6 w-6 rounded-full border-2 border-white bg-[#f0dfc8]" />
            <span className="-ml-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#f0f2ed] text-[9px] font-medium text-[#687369]">+2</span>
          </div>
        </div>
        <div className="grid min-h-[330px] grid-cols-[116px_minmax(0,1fr)] sm:grid-cols-[150px_minmax(0,1fr)]">
          <aside className="border-r border-[#edf0eb] bg-[#fbfcfa] p-3 sm:p-4">
            <p className="mb-3 px-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#a0a9a0]">Workspace</p>
            <div className="space-y-1 text-[11px]">
              <div className="flex items-center gap-2 rounded-md bg-[#eaf2eb] px-2 py-2 font-medium text-[#315d3d]">
                <LayoutDashboard size={13} /> Board
              </div>
              <div className="flex items-center gap-2 px-2 py-2 text-[#7d887d]">
                <BookOpen size={13} /> Documents
              </div>
              <div className="flex items-center gap-2 px-2 py-2 text-[#7d887d]">
                <Users size={13} /> Team
              </div>
            </div>
            <div className="mt-7 border-t border-[#edf0eb] pt-4">
              <p className="mb-2 px-2 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#a0a9a0]">Your projects</p>
              <p className="truncate px-2 py-2 text-[11px] text-[#59665b]">Website refresh</p>
              <p className="truncate px-2 py-2 text-[11px] text-[#879087]">Mobile app</p>
            </div>
          </aside>
          <div className="min-w-0 p-4 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] text-[#8b958b]">PROJECT / WEB</p>
                <h2 className="mt-1 text-base font-semibold tracking-tight text-[#253128] sm:text-lg">Website refresh</h2>
              </div>
              <span className="rounded-md border border-[#e7ebe5] px-2.5 py-1.5 text-[10px] font-medium text-[#647064]">Board view</span>
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
              {[
                { label: "TO DO", color: "bg-[#aab2aa]", rows: issueRows.slice(2) },
                { label: "IN PROGRESS", color: "bg-[#d19b54]", rows: issueRows.slice(0, 1) },
                { label: "IN REVIEW", color: "bg-[#9585c1]", rows: issueRows.slice(1, 2) },
              ].map((column) => (
                <div key={column.label} className="min-w-0">
                  <div className="mb-2 flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${column.color}`} />
                    <span className="truncate text-[8px] font-semibold tracking-wide text-[#778177] sm:text-[9px]">{column.label}</span>
                  </div>
                  {column.rows.map((issue) => (
                    <div key={issue.key} className="mb-2 rounded-lg border border-[#e9ede7] bg-white p-2.5 shadow-[0_2px_8px_rgba(24,38,27,0.03)] sm:p-3">
                      <p className="text-[8px] font-medium text-[#9aa39a]">{issue.key}</p>
                      <p className="mt-1.5 min-h-8 text-[9px] font-medium leading-snug text-[#38443a] sm:text-[10px]">{issue.title}</p>
                      <span className={`mt-2 inline-flex rounded px-1.5 py-1 text-[8px] ${
                        issue.tone === "amber"
                          ? "bg-[#f8f0e2] text-[#9a6d2e]"
                          : issue.tone === "violet"
                            ? "bg-[#f0edf7] text-[#716297]"
                            : "bg-[#f0f2ef] text-[#7a857a]"
                      }`}>{issue.status}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#edf0eb] pt-3">
              <span className="text-[9px] text-[#8c968c]">Sprint 04 · 8 issues</span>
              <span className="flex items-center gap-1 text-[9px] font-medium text-[#52745a]"><Check size={11} /> Up to date</span>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-[#e7ebe5] bg-white px-3 py-2.5 shadow-lg sm:flex">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#edf4ed] text-[#52745a]"><FileText size={14} /></span>
        <span className="text-[10px] font-medium text-[#445046]">Project notes linked</span>
        <Check size={13} className="text-[#63826a]" />
      </div>
    </div>
  );
}

export function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#fbfcf9] text-[#253128]">
      <header className="relative z-10 border-b border-[#e9ede7] bg-[#fbfcf9]/95">
        <nav aria-label="Main navigation" className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2.5 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#52745a]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#315d3d] text-white">
              <Sparkles size={16} strokeWidth={1.8} />
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.03em]">Bloomcraft</span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            <a href="#product" className="text-[13px] text-[#657066] transition-colors hover:text-[#253128]">Product</a>
            <a href="#features" className="text-[13px] text-[#657066] transition-colors hover:text-[#253128]">Features</a>
            <a href="#how-it-works" className="text-[13px] text-[#657066] transition-colors hover:text-[#253128]">How it works</a>
          </div>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link to="/login" className="text-[13px] font-medium text-[#58645a] transition-colors hover:text-[#253128]">Sign in</Link>
            <Link to="/register" className="inline-flex h-9 items-center gap-2 rounded-md bg-[#315d3d] px-3.5 text-[12px] font-medium text-white transition-colors hover:bg-[#244b30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315d3d] focus-visible:ring-offset-2">
              Get started <ArrowRight size={14} />
            </Link>
          </div>
        </nav>
      </header>

      <section id="product" className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-24 pt-16 sm:px-8 sm:pt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12 lg:px-12 lg:pb-32 lg:pt-24">
        <div className="relative z-[1] max-w-xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#dfe8df] bg-white px-3 py-1.5 text-[11px] font-medium text-[#52745a]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#688c6e]" />
            Projects and knowledge, together
          </div>
          <h1 className="max-w-[620px] text-[clamp(2.75rem,6vw,5.25rem)] font-medium leading-[1.03] tracking-[-0.065em] text-[#243128]">
            Make good work
            <span className="block font-serif italic tracking-[-0.06em] text-[#54765b]">flow together.</span>
          </h1>
          <p className="mt-6 max-w-[440px] text-[15px] leading-7 text-[#69746a] sm:text-base">
            Plan projects, keep team knowledge close, and make progress easier to see — all in one shared workspace.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/register" className="inline-flex h-11 items-center gap-2 rounded-md bg-[#315d3d] px-5 text-[13px] font-medium text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#244b30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#315d3d] focus-visible:ring-offset-2">
              Create your workspace <ArrowRight size={15} />
            </Link>
            <a href="#features" className="inline-flex h-11 items-center gap-2 rounded-md px-4 text-[13px] font-medium text-[#556257] transition-colors hover:bg-[#f0f3ee]">
              Explore the product <ArrowDownRight size={15} />
            </a>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#e8ece6] pt-5 text-[11px] text-[#7a857b]">
            <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-[#64806a]" /> Projects and issues</span>
            <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-[#64806a]" /> Team docs</span>
            <span className="inline-flex items-center gap-1.5"><Check size={13} className="text-[#64806a]" /> Workflow automation</span>
          </div>
        </div>
        <ProductPreview />
      </section>

      <section id="features" className="border-y border-[#e9ede7] bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-end">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#68816c]">A calmer way to collaborate</p>
              <h2 className="mt-3 max-w-md text-3xl font-medium leading-tight tracking-[-0.045em] text-[#29352b] sm:text-4xl">The pieces of team work, connected.</h2>
            </div>
            <p className="max-w-lg text-sm leading-6 text-[#737e74] md:justify-self-end">
              Keep plans, decisions, and day-to-day execution in context. Bloomcraft brings practical tools together without getting in the way.
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description, label }, index) => (
              <article key={title} className="group rounded-xl border border-[#e8ece6] bg-[#fbfcf9] p-6 transition-colors hover:border-[#cbd9cc] hover:bg-[#f8faf6] sm:p-7">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e2e9e1] bg-white text-[#54765b]">
                    <Icon size={18} strokeWidth={1.7} />
                  </span>
                  <span className="text-[10px] font-semibold tracking-[0.14em] text-[#a1aaa0]">0{index + 1} / {label}</span>
                </div>
                <h3 className="mt-7 text-[16px] font-semibold tracking-[-0.02em] text-[#2c382e]">{title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-[#778177]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="mx-auto grid max-w-7xl gap-10 px-5 py-20 sm:px-8 sm:py-24 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:px-12">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#68816c]">Designed around the work</p>
          <h2 className="mt-3 max-w-md text-3xl font-medium leading-tight tracking-[-0.045em] text-[#29352b] sm:text-4xl">From first plan to shared progress.</h2>
          <p className="mt-4 max-w-md text-sm leading-6 text-[#737e74]">
            Bring the project board and the supporting context into the same workspace, so your team can find what it needs and keep moving.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-[#e8ece6] bg-white p-5">
            <span className="text-[11px] font-medium text-[#79907b]">01 — ORGANIZE</span>
            <h3 className="mt-3 text-sm font-semibold text-[#344136]">Make priorities visible</h3>
            <p className="mt-1.5 text-xs leading-5 text-[#7b857c]">Use issues, backlogs, boards, and sprints to structure project work.</p>
          </div>
          <div className="rounded-xl border border-[#e8ece6] bg-white p-5">
            <span className="text-[11px] font-medium text-[#79907b]">02 — DOCUMENT</span>
            <h3 className="mt-3 text-sm font-semibold text-[#344136]">Keep the why nearby</h3>
            <p className="mt-1.5 text-xs leading-5 text-[#7b857c]">Create pages for team knowledge and connect references to project issues.</p>
          </div>
          <div className="rounded-xl border border-[#e8ece6] bg-white p-5">
            <span className="text-[11px] font-medium text-[#79907b]">03 — AUTOMATE</span>
            <h3 className="mt-3 text-sm font-semibold text-[#344136]">Reduce routine handoffs</h3>
            <p className="mt-1.5 text-xs leading-5 text-[#7b857c]">Set up rules for supported project events and actions.</p>
          </div>
          <div className="flex flex-col justify-between rounded-xl bg-[#315d3d] p-5 text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10"><Link2 size={17} /></div>
            <div className="mt-6">
              <p className="text-sm font-medium">One workspace for the full picture.</p>
              <p className="mt-1 text-xs text-white/65">Projects · Docs · Team workflows</p>
            </div>
          </div>
        </div>
      </section>

      <section className="px-5 pb-20 sm:px-8 sm:pb-24 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-2xl bg-[#f0f4ee] px-6 py-10 sm:px-10 md:flex-row md:items-center md:justify-between md:py-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#68816c]">Start with your team</p>
            <h2 className="mt-2 text-2xl font-medium tracking-[-0.04em] text-[#29352b] sm:text-3xl">Bring your next project into focus.</h2>
            <p className="mt-2 text-sm text-[#737e74]">Create a workspace or sign in to pick up where you left off.</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link to="/register" className="inline-flex h-10 items-center gap-2 rounded-md bg-[#315d3d] px-4 text-[13px] font-medium text-white transition-colors hover:bg-[#244b30]">
              Get started <ArrowRight size={14} />
            </Link>
            <Link to="/login" className="inline-flex h-10 items-center gap-2 rounded-md border border-[#d8e1d6] bg-white px-4 text-[13px] font-medium text-[#526254] transition-colors hover:bg-[#fafcf9]">
              <CircleHelp size={14} /> Sign in
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e9ede7] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-6 text-xs text-[#899289] sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-2 font-semibold text-[#425146]">
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#315d3d] text-white"><Sparkles size={12} /></span>
            Bloomcraft
          </Link>
          <p>Project planning and team knowledge, in one place.</p>
          <Link to="/login" className="inline-flex items-center gap-1.5 transition-colors hover:text-[#315d3d]">Sign in <ArrowRight size={12} /></Link>
        </div>
      </footer>
    </main>
  );
}
