import { useEffect, useState, useMemo } from "react";
import { useParams, Link } from "@tanstack/react-router";
import { Map, Target, ChevronRight, BarChart2, Layers, Clock } from "lucide-react";
import api from "@/lib/api";
import { Spinner } from "@/components/ui/Spinner";
import { useToastStore } from "@/stores/toastStore";

interface EpicRow {
  id: string;
  key: string;
  summary: string;
  sprint_id: string | null;
  sprint_name: string | null;
  sprint_start: string | null;
  sprint_end: string | null;
  sprint_state: string | null;
  child_count: number;
  story_points: number | null;
  due_date: string | null;
}

interface SprintCol {
  id: string;
  name: string;
  goal: string | null;
  state: string;
  start_date: string | null;
  end_date: string | null;
}

const STATE_COLOR: Record<string, string> = {
  active: "bg-emerald-500/20 border-emerald-500/40 text-emerald-300",
  completed: "bg-violet-500/15 border-violet-500/30 text-violet-300",
  future: "bg-white/5 border-white/10 text-white/40",
};
const STATE_DOT: Record<string, string> = {
  active: "bg-emerald-400",
  completed: "bg-violet-400",
  future: "bg-white/20",
};

function SprintStateBadge({ state }: { state: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${STATE_COLOR[state] ?? STATE_COLOR.future}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${STATE_DOT[state] ?? STATE_DOT.future}`} />
      {state}
    </span>
  );
}

export function EpicsRoadmapPage() {
  const { projectKey } = useParams({ from: "/app/projects/$projectKey/roadmap" }) as { projectKey: string };
  const addToast = useToastStore((s) => s.addToast);
  const [loading, setLoading] = useState(true);
  const [epics, setEpics] = useState<EpicRow[]>([]);
  const [sprints, setSprints] = useState<SprintCol[]>([]);

  useEffect(() => {
    if (!projectKey) return;
    setLoading(true);
    api.get(`/api/v1/projects/${projectKey}/epics-roadmap`)
      .then((r) => {
        const data = r.data as { epics: EpicRow[]; sprints: SprintCol[] };
        setEpics(data.epics);
        const sorted = [...data.sprints].sort((a, b) => {
          const order: Record<string, number> = { active: 0, future: 1, completed: 2 };
          return (order[a.state] ?? 3) - (order[b.state] ?? 3);
        });
        setSprints(sorted);
      })
      .catch(() => addToast("Failed to load roadmap", "error"))
      .finally(() => setLoading(false));
  }, [projectKey]);

  const epicsBySprint = useMemo(() => {
    const map: Record<string, EpicRow[]> = { __backlog__: [] };
    for (const s of sprints) map[s.id] = [];
    for (const e of epics) {
      const key = e.sprint_id ?? "__backlog__";
      if (!map[key]) map[key] = [];
      map[key].push(e);
    }
    return map;
  }, [epics, sprints]);
  const backlogEpics = epicsBySprint["__backlog__"] ?? [];

  if (loading) return <div className="flex justify-center py-24"><Spinner /></div>;

  const backlogEpics = epicsBySprint["__backlog__"] ?? [];

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/app/projects" className="hover:text-foreground transition-colors">Projects</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/app/projects/$projectKey" params={{ projectKey }} className="hover:text-foreground transition-colors">{projectKey}</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-medium">Roadmap</span>
          </div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Map className="h-5 w-5 text-violet-400" />
            Epics Roadmap
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-2 border border-border">
          <BarChart2 className="h-3.5 w-3.5" />
          {epics.length} epic{epics.length !== 1 ? "s" : ""} · {sprints.length} sprint{sprints.length !== 1 ? "s" : ""}
        </div>
      </div>

      {/* Empty state */}
      {epics.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Layers className="h-12 w-12 text-muted-foreground/30 mb-4" />
          <p className="text-lg font-semibold text-muted-foreground">No epics yet</p>
          <p className="text-sm text-muted-foreground/60 mt-1 max-w-xs">
            Create issues with the "Epic" type, or parent issues under an epic to see them here.
          </p>
          <Link to="/app/projects/$projectKey/backlog" params={{ projectKey }}
            className="mt-4 text-sm font-medium text-violet-400 hover:text-violet-300 transition-colors">
            Go to Backlog →
          </Link>
        </div>
      )}

      {/* Sprint columns */}
      {epics.length > 0 && (
        <div className="space-y-4">
          {sprints.map((sprint) => {
            const sprintEpics = epicsBySprint[sprint.id] ?? [];
            return (
              <div key={sprint.id} className="rounded-xl border border-border bg-card/50 overflow-hidden">
                {/* Sprint header */}
                <div className={`px-5 py-3.5 border-b border-border flex items-center justify-between gap-4 ${
                  sprint.state === "active" ? "bg-emerald-500/5" :
                  sprint.state === "completed" ? "bg-violet-500/5" : "bg-muted/20"
                }`}>
                  <div className="flex items-center gap-3 min-w-0">
                    <SprintStateBadge state={sprint.state} />
                    <span className="font-semibold text-sm truncate">{sprint.name}</span>
                    {sprint.goal && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground truncate">
                        <Target className="h-3 w-3 shrink-0" />
                        {sprint.goal}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                    {sprint.start_date && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {new Date(sprint.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                        {sprint.end_date && <> → {new Date(sprint.end_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</>}
                      </span>
                    )}
                    <span className="rounded-full bg-muted px-2 py-0.5 font-medium">
                      {sprintEpics.length} epic{sprintEpics.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                </div>

                {/* Epic rows */}
                {sprintEpics.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-muted-foreground italic">No epics in this sprint</p>
                ) : (
                  <div className="divide-y divide-border/50">
                    {sprintEpics.map((epic) => (
                      <div key={epic.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/20 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-mono text-violet-400 shrink-0">{epic.key}</span>
                            <Link
                              to="/app/projects/$projectKey/issues/$issueKey"
                              params={{ projectKey, issueKey: epic.key }}
                              className="text-sm font-medium truncate hover:text-violet-300 transition-colors"
                            >
                              {epic.summary}
                            </Link>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden max-w-xs">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all"
                                style={{ width: `${Math.min(100, (epic.child_count / Math.max(epic.child_count, 5)) * 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground shrink-0">
                              {epic.child_count} issue{epic.child_count !== 1 ? "s" : ""}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0 text-xs text-muted-foreground">
                          {epic.story_points != null && (
                            <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground">
                              {epic.story_points} pts
                            </span>
                          )}
                          {epic.due_date && (
                            <span className={`flex items-center gap-1 ${new Date(epic.due_date) < new Date() ? "text-red-400" : ""}`}>
                              <Clock className="h-3 w-3" />
                              {new Date(epic.due_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Backlog (no sprint) */}
          {backlogEpics.length > 0 && (
            <div className="rounded-xl border border-dashed border-border/50 bg-card/30 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-dashed border-border/50 flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Backlog</span>
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">{backlogEpics.length}</span>
              </div>
              <div className="divide-y divide-border/30">
                {backlogEpics.map((epic) => (
                  <div key={epic.id} className="flex items-center gap-3 px-5 py-3 hover:bg-muted/10 transition-colors">
                    <span className="text-xs font-mono text-muted-foreground">{epic.key}</span>
                    <Link
                      to="/app/projects/$projectKey/issues/$issueKey"
                      params={{ projectKey, issueKey: epic.key }}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors truncate"
                    >
                      {epic.summary}
                    </Link>
                    <span className="ml-auto text-xs text-muted-foreground shrink-0">
                      {epic.child_count} issue{epic.child_count !== 1 ? "s" : ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
