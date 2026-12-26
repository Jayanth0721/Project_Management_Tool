import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { useAuth } from "@/hooks/useAuth";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import {
  useProjects, useIssuesForProjects, useActivityFeed,
  useStatusDistribution, useStatusMap, useCounts, useVelocity,
} from "@/hooks/useDashboard";
import { Link } from "@tanstack/react-router";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  XAxis, YAxis, CartesianGrid, AreaChart, Area,
} from "recharts";
import {
  Briefcase, Bug, FileText, Users, ArrowRight, Activity,
  TrendingUp, Zap, Clock, CheckCircle2, Circle, Timer,
  Sparkles, ChevronRight,
} from "lucide-react";

// ── Helpers ──────────────────────────────────────────────────────────────────
function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

type VerbConfig = { color: string; icon: React.ComponentType<{className?: string}>; label: string };
const VERB_CONFIG: Record<string, VerbConfig> & { updated: VerbConfig } = {
  created:   { color: "text-emerald-500", icon: Sparkles,     label: "Created"   },
  updated:   { color: "text-blue-500",    icon: Activity,     label: "Updated"   },
  closed:    { color: "text-violet-500",  icon: CheckCircle2, label: "Closed"    },
  commented: { color: "text-amber-500",   icon: Timer,        label: "Commented" },
  deleted:   { color: "text-red-500",     icon: Circle,       label: "Deleted"   },
};

const STATUS_PALETTE = ["#6366f1", "#f59e0b", "#22c55e", "#ec4899", "#6b7280", "#14b8a6"];

// ── Skeleton loader ──────────────────────────────────────────────────────────
function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-muted/60 ${className}`} />;
}

// ── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  gradient: string;
  ring: string;
  trend?: string;
  link?: string;
  loading?: boolean;
}

function StatCard({ label, value, icon: Icon, gradient, ring, trend, link, loading }: StatCardProps) {
  return (
    <div className={`group relative overflow-hidden rounded-2xl border bg-card p-5 transition-all duration-300 hover:shadow-lg hover:shadow-${ring}/10 hover:-translate-y-0.5`}>
      {/* Gradient accent top bar */}
      <div className={`absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r ${gradient}`} />

      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <p className="mt-1 text-3xl font-bold tracking-tight text-foreground">{value}</p>
          )}
          {trend && !loading && (
            <p className="mt-1 text-xs text-muted-foreground">{trend}</p>
          )}
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${gradient} shadow-sm`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>

      {link && !loading && (
        <Link to={link as any} className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary">
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      )}
    </div>
  );
}

// ── Project row ──────────────────────────────────────────────────────────────
function ProjectRow({ project, issueCount }: { project: { id: string; key: string; name: string; type: string }; issueCount: number }) {
  const colors = ["from-blue-500 to-cyan-500", "from-violet-500 to-purple-500", "from-emerald-500 to-teal-500", "from-amber-500 to-orange-500"];
  const colorIdx = project.key.charCodeAt(0) % colors.length;

  return (
    <Link
      to="/app/projects/$projectKey"
      params={{ projectKey: project.key }}
      className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-all duration-200 hover:border-border hover:bg-muted/30"
    >
      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${colors[colorIdx]} text-xs font-bold text-white shadow-sm`}>
        {project.key.slice(0, 2)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground truncate">{project.name}</p>
        <p className="text-xs text-muted-foreground capitalize">{project.key} · {project.type}</p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
          {issueCount} issue{issueCount !== 1 ? "s" : ""}
        </span>
        <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
    </Link>
  );
}

// ── Activity item ────────────────────────────────────────────────────────────
function ActivityRow({ item }: { item: { id: string; verb: string; target_type: string; target_id: string; created_at: string } }) {
  const cfg = VERB_CONFIG[item.verb.toLowerCase()] ?? {
    color: "text-blue-500",
    icon: Activity,
    label: "Updated",
  };
  const VerbIcon = cfg.icon;

  return (
    <div className="flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-muted/30">
      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted ${cfg.color}`}>
        <VerbIcon className="h-3.5 w-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm text-foreground">
          <span className={`font-semibold ${cfg.color}`}>{cfg.label}</span>
          <span className="text-muted-foreground"> · {item.target_type}</span>
        </p>
        <p className="text-xs text-muted-foreground truncate">{item.target_id}</p>
      </div>
      <span className="shrink-0 text-[11px] text-muted-foreground/70">{timeAgo(item.created_at)}</span>
    </div>
  );
}

// ── Donut center label ───────────────────────────────────────────────────────
function DonutCenter({ total }: { total: number }) {
  return (
    <text x="50%" y="50%" textAnchor="middle" dominantBaseline="middle">
      <tspan x="50%" dy="-0.3em" fontSize="22" fontWeight="700" fill="currentColor">{total}</tspan>
      <tspan x="50%" dy="1.4em" fontSize="11" fill="#94a3b8">issues</tspan>
    </text>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export function DashboardPage() {
  const { fullName } = useAuth();
  const { selectedWorkspaceName } = useWorkspaceStore();
  const { data: projects, isLoading: loadingProjects } = useProjects();
  const { data: issues, isLoading: loadingIssues } = useIssuesForProjects(projects);
  const { data: statusMap } = useStatusMap(projects);
  const { spacesCount, membersCount } = useCounts();
  const { data: activity, isLoading: loadingActivity } = useActivityFeed();
  const { data: velocity } = useVelocity();
  const statusData = useStatusDistribution(issues, statusMap);

  const activeProjects = projects?.filter((p) => !p.is_archived) ?? [];
  const issueCount = issues?.length ?? 0;

  // Issue count per project
  const issuesByProject = (issues ?? []).reduce<Record<string, number>>((acc, iss) => {
    acc[iss.project_id] = (acc[iss.project_id] || 0) + 1;
    return acc;
  }, {});

  // Greeting
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  // Priority breakdown from issues
  const priorityMap: Record<string, number> = {};
  (issues ?? []).forEach((iss) => {
    const p = iss.priority_id ?? "none";
    priorityMap[p] = (priorityMap[p] || 0) + 1;
  });

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {greeting}, {fullName?.split(" ")[0] || "there"} 👋
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
            {selectedWorkspaceName ?? "No workspace"} · {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          </p>
        </div>
        <Link
          to="/app/projects"
          className="hidden sm:flex items-center gap-1.5 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-muted"
        >
          <Zap className="h-3.5 w-3.5 text-primary" />
          New issue
        </Link>
      </div>

      {/* ── Stat Cards ── */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label="Projects"   value={activeProjects.length} icon={Briefcase} gradient="from-blue-500 to-cyan-400"    ring="blue"    loading={loadingProjects} link="/app/projects" trend={`${activeProjects.length} active`} />
        <StatCard label="Issues"     value={issueCount}            icon={Bug}       gradient="from-violet-500 to-purple-400" ring="violet"  loading={loadingIssues}  trend={`across all projects`} />
        <StatCard label="Spaces"     value={spacesCount}           icon={FileText}  gradient="from-emerald-500 to-teal-400"  ring="emerald" link="/app/spaces"   trend="documentation spaces" />
        <StatCard label="Members"    value={membersCount}          icon={Users}     gradient="from-amber-500 to-orange-400"  ring="amber"   link="/app/settings/workspace" trend="in this workspace" />
      </div>

      {/* ── Main content grid ── */}
      <div className="grid gap-4 lg:grid-cols-3">

        {/* Projects (2/3 wide) */}
        <Card className="lg:col-span-2 border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-blue-500" />
              Projects
            </CardTitle>
            <Link to="/app/projects" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors">
              All projects <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent>
            {loadingProjects ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14" />)}
              </div>
            ) : activeProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Briefcase className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No projects yet</p>
                <Link to="/app/projects" className="mt-2 text-xs text-primary hover:underline">Create your first project →</Link>
              </div>
            ) : (
              <div className="space-y-1">
                {activeProjects.slice(0, 5).map((p) => (
                  <ProjectRow key={p.id} project={p} issueCount={issuesByProject[p.id] ?? 0} />
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Issue Status Donut (1/3) */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Bug className="h-4 w-4 text-violet-500" />
              Issue Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingIssues ? (
              <div className="flex items-center justify-center py-8"><Skeleton className="h-36 w-36 rounded-full" /></div>
            ) : statusData.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No issues yet</p>
              </div>
            ) : (
              <div className="flex flex-col items-center">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {statusData.map((_, i) => (
                        <Cell key={i} fill={STATUS_PALETTE[i % STATUS_PALETTE.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: "var(--tw-bg-opacity, hsl(var(--card)))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <DonutCenter total={issueCount} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="w-full space-y-1.5 mt-2">
                  {statusData.map((s, i) => (
                    <div key={s.name} className="flex items-center gap-2 text-xs">
                      <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_PALETTE[i % STATUS_PALETTE.length] }} />
                      <span className="flex-1 text-muted-foreground truncate">{s.name}</span>
                      <span className="font-semibold tabular-nums">{s.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ── Activity + Velocity row ── */}
      <div className="grid gap-4 lg:grid-cols-3">

        {/* Activity feed (1/3) */}
        <Card className="border shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="h-4 w-4 text-emerald-500" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loadingActivity ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : !activity || activity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <Clock className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm text-muted-foreground">No activity yet</p>
              </div>
            ) : (
              <div className="space-y-0.5">
                {activity.slice(0, 7).map((a) => <ActivityRow key={a.id} item={a} />)}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sprint Velocity (2/3 wide) */}
        <Card className="lg:col-span-2 border shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-blue-500" />
              Sprint Velocity
            </CardTitle>
            <span className="text-xs text-muted-foreground">Story points per sprint</span>
          </CardHeader>
          <CardContent>
            {!velocity || velocity.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <TrendingUp className="h-10 w-10 text-muted-foreground/30 mb-3" />
                <p className="text-sm font-medium text-muted-foreground">No completed sprints</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Complete a sprint to see velocity data</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={velocity.slice().reverse()} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="velocityGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#94a3b8" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "10px",
                      fontSize: "12px",
                      color: "hsl(var(--foreground))",
                    }}
                    cursor={{ stroke: "#6366f1", strokeWidth: 1, strokeDasharray: "4 2" }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total_points"
                    stroke="#6366f1"
                    strokeWidth={2.5}
                    fill="url(#velocityGrad)"
                    name="Story Points"
                    dot={{ fill: "#6366f1", r: 4, strokeWidth: 2, stroke: "white" }}
                    activeDot={{ r: 6, fill: "#6366f1", stroke: "white", strokeWidth: 2 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
