import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Link } from "@tanstack/react-router";
import {
  LayoutDashboard, Briefcase, Columns3, ListTodo, FileText, Search, Bell,
  MessageSquare, User, Sparkles, ArrowRight, Map, Zap, Bot, LayoutTemplate,
  BarChart3, Settings, Shield, Paperclip, GitMerge, Activity,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Feature catalogue — every feature we've built
// ─────────────────────────────────────────────────────────────────────────────

const SECTIONS = [
  // ── Bloomcraft core ───────────────────────────────────────────────────────────────
  {
    category: "🗂️ Project Management",
    color: "from-violet-500/10 to-violet-500/5",
    border: "border-violet-500/15",
    items: [
      {
        icon: LayoutDashboard,
        title: "Dashboard",
        desc: "Workspace overview with issue distribution pie chart, sprint velocity bar chart, recent activity feed, and open issue stats — all live.",
        link: "/app",
        linkLabel: "Go to Dashboard",
      },
      {
        icon: Briefcase,
        title: "Projects & Issues",
        desc: "Create projects with a unique key (e.g. PROJ). Each project auto-numbers issues like PROJ-1. Track summary, description, assignee, priority, story points, due dates, parent epics, and sub-tasks.",
        link: "/app/projects",
        linkLabel: "View Projects",
      },
      {
        icon: Columns3,
        title: "Kanban Board",
        desc: "Drag-and-drop issues between columns. Supports swimlanes (group by assignee / epic / priority), WIP limits with visual blocking, and inline sprint goal editing.",
        link: "/app/projects",
        linkLabel: "Open a project → Board",
      },
      {
        icon: ListTodo,
        title: "Backlog",
        desc: "Flat prioritised list of all un-started issues. Bulk edit priority, assignee, and status in one action. Drag to reorder. Filter by type, label, or assignee.",
        link: "/app/projects",
        linkLabel: "Open a project → Backlog",
      },
      {
        icon: GitMerge,
        title: "Sprints",
        desc: "Create sprints with a goal, start them to begin tracking, and complete them when done. Each sprint cycles through Future → Active → Completed.",
        link: "/app/projects",
        linkLabel: "Open a project → Sprints",
      },
      {
        icon: Map,
        title: "Epics Roadmap",
        desc: "Timeline view of epics grouped by sprint with child-issue progress bars. See the big picture at a glance — what's planned, in-flight, and shipped.",
        link: "/app/projects",
        linkLabel: "Open a project → Roadmap",
      },
      {
        icon: BarChart3,
        title: "Gantt Chart",
        desc: "Date-bar Gantt chart of all project issues grouped by sprint. Shows overdue issues in red and issue counts per sprint.",
        link: "/app/projects",
        linkLabel: "Open a project → Gantt",
      },
    ],
  },

  // ── Issue management ────────────────────────────────────────────────────────
  {
    category: "🔗 Issue Management",
    color: "from-indigo-500/10 to-indigo-500/5",
    border: "border-indigo-500/15",
    items: [
      {
        icon: Activity,
        title: "Issue Hierarchy",
        desc: "Full Epic → Story → Task → Sub-task hierarchy. Parent issues auto-close when all children reach Done. Link issues with Blocks / Is Blocked By / Relates To / Duplicates relationships.",
        link: "/app/projects",
        linkLabel: "Open any issue",
      },
      {
        icon: Settings,
        title: "Custom Fields",
        desc: "Add custom fields per project — Text, Number, Date, Select, Multi-select, User, URL. Fields appear on every issue form and detail view within that project.",
        link: "/app/projects",
        linkLabel: "Project → Settings",
      },
    ],
  },

  // ── Automation ──────────────────────────────────────────────────────────────
  {
    category: "⚡ Automation",
    color: "from-amber-500/10 to-amber-500/5",
    border: "border-amber-500/15",
    items: [
      {
        icon: Bot,
        title: "Automation Rules",
        desc: "Create no-code rules: choose a trigger (Issue Created / All Sub-tasks Done / Due Date Approaching) and an action (Auto-assign / Close Parent / Notify Assignee / Transition Status). Rules fire automatically — due-date scans run every 6 hours.",
        link: "/app/projects",
        linkLabel: "Open a project → Automation",
      },
    ],
  },

  // ── Bloomcraft Docs ──────────────────────────────────────────────────────────────
  {
    category: "📚 Spaces & Docs",
    color: "from-emerald-500/10 to-emerald-500/5",
    border: "border-emerald-500/15",
    items: [
      {
        icon: FileText,
        title: "Wiki Spaces",
        desc: "Bloomcraft-style documentation spaces. Collapsible page tree sidebar with folder hierarchy, search, recent pages, and quick stats.",
        link: "/app/spaces",
        linkLabel: "View Spaces",
      },
      {
        icon: LayoutTemplate,
        title: "Page Templates",
        desc: "6 built-in templates: Meeting Notes, Product Requirements Doc, Sprint Retrospective, Decision Log, Technical Design Doc, and Blank. Custom templates per workspace also supported.",
        link: "/app/spaces",
        linkLabel: "Create a page",
      },
      {
        icon: FileText,
        title: "Rich Text Editor",
        desc: "Tiptap-powered editor with formatting toolbar — Bold, Italic, Strike, Code, H1–H3, Bullet/Numbered lists, Blockquote, Code Block, Horizontal Rule, and Placeholder hints.",
        link: "/app/spaces",
        linkLabel: "Open any page → Edit",
      },
      {
        icon: Activity,
        title: "Page Versioning & Restore",
        desc: "Every save creates a versioned snapshot. View full history with inline body preview. One-click restore to any previous version (creates a new version with the restored body).",
        link: "/app/spaces",
        linkLabel: "Open any page → History",
      },
      {
        icon: Bell,
        title: "@Mention Notifications",
        desc: "Mention teammates by name in page body — they receive an in-app notification linking back to the page. Parsed automatically on every save.",
        link: "/app/spaces",
        linkLabel: "Edit a page and @mention",
      },
    ],
  },

  // ── Collaboration ───────────────────────────────────────────────────────────
  {
    category: "💬 Collaboration",
    color: "from-sky-500/10 to-sky-500/5",
    border: "border-sky-500/15",
    items: [
      {
        icon: MessageSquare,
        title: "Comments",
        desc: "Threaded comments on issues and pages. Inline discussion keeps context in one place without switching to Slack.",
        link: "/app/spaces",
        linkLabel: "Open any issue or page",
      },
      {
        icon: Paperclip,
        title: "Attachments",
        desc: "Upload files (images, PDFs, docs) to any issue or page. Preview inline, download on demand. Drag-and-drop supported.",
        link: "/app/spaces",
        linkLabel: "Open any issue or page",
      },
      {
        icon: Bell,
        title: "Notifications",
        desc: "In-app notification badge in the sidebar. Mark individual items as read, clear all at once, or configure per-event preferences (mentions, assignments, comments, status changes, member joins).",
        link: "/app/notifications",
        linkLabel: "View Notifications",
      },
      {
        icon: Search,
        title: "Cross-workspace Search",
        desc: "Full-text search across issues and pages simultaneously. Results grouped by type with direct deep-links.",
        link: "/app/search",
        linkLabel: "Try Search",
      },
    ],
  },

  // ── Cross-linking ────────────────────────────────────────────────────────────
  {
    category: "🔗 Projects ↔ Docs Cross-linking",
    color: "from-teal-500/10 to-teal-500/5",
    border: "border-teal-500/15",
    items: [
      {
        icon: FileText,
        title: "Link Spaces to Projects",
        desc: "Attach Bloomcraft-style documentation spaces to any project. The ‘📚 Spaces’ tab lets admins link/unlink spaces with a modal picker, and navigate directly to the space.",
        link: "/app/projects" as any,
        linkLabel: "Project → Spaces tab",
      },
      {
        icon: GitMerge,
        title: "Issue → Page References",
        desc: "Link any page to an issue with a typed relationship: Reference, Spec, Design, Retro, Decision, or Test. Space → page picker with colored badge per relationship type.",
        link: "/app/projects" as any,
        linkLabel: "Open any issue → Linked Pages",
      },
      {
        icon: Activity,
        title: "Requirements Traceability",
        desc: "Every page shows a ‘Traceability’ tab listing all issues that reference it — with issue key, summary, project name, and relationship badge. Closes the spec→implementation loop.",
        link: "/app/spaces" as any,
        linkLabel: "Open any page → Traceability",
      },
    ],
  },

  // ── Content & Rich Text ──────────────────────────────────────────────────────
  {
    category: "✍️ Content & Rich Text",
    color: "from-rose-500/10 to-rose-500/5",
    border: "border-rose-500/15",
    items: [
      {
        icon: Zap,
        title: "Slash Command Palette",
        desc: "Type ‘/’ anywhere in the editor to open a searchable command menu. 15 commands: H1–H3, Bullet/Numbered lists, Blockquote, Code Block, Table, Divider, 5 Status badges, Embed URL. Navigate with ↑↓, confirm with Enter.",
        link: "/app/spaces" as any,
        linkLabel: "Open any page → type /",
      },
      {
        icon: LayoutTemplate,
        title: "Tables in Editor",
        desc: "Insert full tables via toolbar or /table slash command. Context toolbar appears when cursor is inside a table: add/delete rows & columns, toggle header row, delete table.",
        link: "/app/spaces" as any,
        linkLabel: "Open any page → type /table",
      },
      {
        icon: Activity,
        title: "Status Badges",
        desc: "Inline colored chips inside any page body: TODO (slate), IN PROGRESS (blue), DONE (green), BLOCKED (red), REVIEW (violet). Insert via /status slash commands.",
        link: "/app/spaces" as any,
        linkLabel: "Open any page → type /status",
      },
      {
        icon: GitMerge,
        title: "URL Embeds",
        desc: "Paste any URL via the /embed command or toolbar button — renders as a link-preview card block with hostname and full URL. Click to open in a new tab.",
        link: "/app/spaces" as any,
        linkLabel: "Open any page → type /embed",
      },
      {
        icon: BarChart3,
        title: "Page Export",
        desc: "Export any page as Markdown (copied to clipboard) or PDF (opens browser print dialog) from the toolbar. Markdown conversion handles headings, bold, italic, code, lists, and paragraphs.",
        link: "/app/spaces" as any,
        linkLabel: "Open any page → toolbar → export icon",
      },
    ],
  },

  // ── Settings & Admin ────────────────────────────────────────────────────────
  {
    category: "⚙️ Settings & Admin",
    color: "from-slate-500/10 to-slate-500/5",
    border: "border-slate-500/15",
    items: [
      {
        icon: User,
        title: "Profile",
        desc: "Edit your display name. Avatar initials auto-generated from your name.",
        link: "/app/settings/profile",
        linkLabel: "Open Profile",
      },
      {
        icon: Shield,
        title: "Security",
        desc: "Change password, generate personal API access tokens, view and revoke active login sessions across all devices.",
        link: "/app/settings/security",
        linkLabel: "Open Security",
      },
      {
        icon: Settings,
        title: "Appearance",
        desc: "Switch Light / Dark themes, set date/time format, interface language, and default project view (Board, Backlog, or Gantt).",
        link: "/app/settings/appearance",
        linkLabel: "Open Appearance",
      },
      {
        icon: Settings,
        title: "Workspace Settings",
        desc: "Rename workspace, manage members with role controls (Owner / Admin / Member), remove members, invite by email, view pending invitations.",
        link: "/app/settings/workspace",
        linkLabel: "Manage Workspace",
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function AboutPage() {
  return (
    <div className="space-y-10 animate-[fadeIn_0.3s_ease-out] pb-10">
      {/* Hero */}
      <div className="text-center space-y-3">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg shadow-blue-500/25">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Welcome to Bloomcraft</h1>
        <p className="text-muted-foreground max-w-xl mx-auto">
          A full Bloomcraft replacement — manage projects, automate workflows, track issues, document knowledge, and collaborate with your team. Everything below is fully implemented.
        </p>
      </div>

      {/* Feature sections */}
      {SECTIONS.map((section) => (
        <div key={section.category}>
          <h2 className="text-base font-bold mb-4 flex items-center gap-2">
            {section.category}
          </h2>
          <div className="grid gap-3 md:grid-cols-2">
            {section.items.map((item, i) => (
              <Card
                key={i}
                className={`border bg-gradient-to-br ${section.color} ${section.border} shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}
              >
                <CardHeader className="flex flex-row items-start gap-3 pb-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background/60 border border-border/50">
                    <item.icon className="h-4 w-4 text-foreground/70" />
                  </div>
                  <CardTitle className="text-sm font-semibold leading-tight pt-1">{item.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                  <Link
                    to={item.link as any}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    {item.linkLabel} <ArrowRight className="h-3 w-3" />
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      ))}

      {/* Tech stack footer */}
      <Card className="border-0 shadow-md bg-gradient-to-br from-primary/5 to-violet-500/5">
        <CardContent className="py-6 text-center space-y-1">
          <p className="text-sm font-semibold">Tech Stack</p>
          <p className="text-sm text-muted-foreground">
            FastAPI · SQLAlchemy (async) · PostgreSQL / SQLite · Redis
          </p>
          <p className="text-sm text-muted-foreground">
            React 19 · TanStack Router · TipTap · Tailwind v4
          </p>
          <p className="mt-2 text-xs text-muted-foreground/50">Bloomcraft — All-in-one workspace · Bloomcraft reimagined</p>
        </CardContent>
      </Card>
    </div>
  );
}
