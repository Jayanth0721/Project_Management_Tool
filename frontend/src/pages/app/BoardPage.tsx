import { useEffect, useState, useMemo, useCallback } from "react";
import { useParams, Link } from "@tanstack/react-router";
import {
  DndContext, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors,
  type DragStartEvent, type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronRight, Target, AlertTriangle, Settings2, Layers, Users, Tag, Pencil, Check, X } from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useToastStore } from "@/stores/toastStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";

interface Issue {
  id: string;
  key: string;
  summary: string;
  status_id: string | null;
  assignee_id: string | null;
  priority_id: string | null;
  sprint_id: string | null;
}

interface Status {
  id: string;
  name: string;
  category: string;
}

interface Board {
  id: string;
  name: string;
  type: string;
  swimlane_by: string;
  wip_limits: Record<string, number>;
}

interface Sprint {
  id: string;
  name: string;
  goal: string | null;
  state: string;
}

interface Member {
  user_id: string;
  user_name: string;
}

const PRIORITY_COLOR: Record<string, string> = {
  highest: "bg-red-500",
  high: "bg-orange-500",
  medium: "bg-amber-400",
  low: "bg-sky-400",
  lowest: "bg-slate-400",
};

function PriorityDot({ name }: { name?: string }) {
  const cls = PRIORITY_COLOR[name?.toLowerCase() ?? ""] ?? "bg-slate-400";
  return <span className={`inline-block h-2 w-2 rounded-full shrink-0 ${cls}`} />;
}

function SortableCard({ issue, memberMap }: { issue: Issue; memberMap: Record<string, string> }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: issue.id });
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={`rounded-lg border bg-card p-3 shadow-sm transition-all hover:shadow-md cursor-grab active:cursor-grabbing ${
        isDragging ? "opacity-40 ring-2 ring-primary" : ""
      }`}
    >
      <div className="flex items-center gap-1.5 mb-1">
        <PriorityDot />
        <Link
          to="/app/projects/$projectKey/issues/$issueKey"
          params={{ projectKey: issue.key.split("-")[0], issueKey: issue.key }}
          className="text-xs font-mono text-primary hover:underline"
          onClick={(e) => e.stopPropagation()}
        >
          {issue.key}
        </Link>
      </div>
      <p className="text-sm line-clamp-2 leading-snug">{issue.summary}</p>
      {issue.assignee_id && memberMap[issue.assignee_id] && (
        <div className="mt-2 flex items-center gap-1">
          <div className="h-5 w-5 rounded-full bg-primary/20 text-primary flex items-center justify-center text-[10px] font-bold">
            {memberMap[issue.assignee_id][0]?.toUpperCase()}
          </div>
          <span className="text-[11px] text-muted-foreground truncate">{memberMap[issue.assignee_id]}</span>
        </div>
      )}
    </div>
  );
}

type SwimlaneKey = "none" | "assignee" | "epic" | "priority";

export function BoardPage() {
  const { projectKey } = useParams({ from: "/app/projects/$projectKey/board" }) as { projectKey: string };
  const { selectedWorkspaceId } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);

  const [issues, setIssues] = useState<Issue[]>([]);
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [board, setBoard] = useState<Board | null>(null);
  const [activeSprint, setActiveSprint] = useState<Sprint | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(null);

  // Filters
  const [filterAssigneeId, setFilterAssigneeId] = useState("");
  const [swimlane, setSwimlane] = useState<SwimlaneKey>("none");

  // Create issue
  const [showCreate, setShowCreate] = useState(false);
  const [newSummary, setNewSummary] = useState("");
  const [creating, setCreating] = useState(false);

  // Sprint goal inline edit
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  const memberMap = useMemo(() => {
    const m: Record<string, string> = {};
    for (const mem of members) m[mem.user_id] = mem.user_name;
    return m;
  }, [members]);

  const load = useCallback(async () => {
    if (!projectKey || !selectedWorkspaceId) return;
    setLoading(true);
    try {
      const [issuesRes, statusRes, membersRes, boardRes, sprintsRes] = await Promise.all([
        api.get(`/api/v1/projects/${projectKey}/issues`),
        api.get(`/api/v1/workspaces/${selectedWorkspaceId}/projects/${projectKey}/statuses`),
        api.get(`/api/v1/workspaces/${selectedWorkspaceId}/members`),
        api.get(`/api/v1/projects/${projectKey}/boards`).catch(() => ({ data: [] })),
        api.get(`/api/v1/projects/${projectKey}/sprints`).catch(() => ({ data: [] })),
      ]);
      setIssues(issuesRes.data as Issue[]);
      setStatuses(statusRes.data as Status[]);
      setMembers(membersRes.data as Member[]);

      const boards = boardRes.data as Board[];
      if (boards.length > 0) {
        const b = boards[0];
        setBoard(b);
        setSwimlane((b.swimlane_by as SwimlaneKey) ?? "none");
      }

      const sprintsData = sprintsRes.data as Sprint[];
      const active = sprintsData.find((s) => s.state === "active");
      setActiveSprint(active ?? null);
    } catch {
      addToast("Failed to load board", "error");
    } finally {
      setLoading(false);
    }
  }, [projectKey, selectedWorkspaceId]);

  useEffect(() => { load(); }, [load]);

  // Build column→issues map
  const columnMap = useMemo(() => {
    const filtered = filterAssigneeId
      ? issues.filter((i) => i.assignee_id === filterAssigneeId)
      : issues;
    const map: Record<string, Issue[]> = {};
    for (const s of statuses) map[s.name] = [];
    for (const i of filtered) {
      const status = statuses.find((s) => s.id === i.status_id);
      const col = status?.name ?? statuses[0]?.name ?? "To Do";
      if (!map[col]) map[col] = [];
      map[col].push(i);
    }
    return map;
  }, [issues, statuses, filterAssigneeId]);

  const columnNames = useMemo(() => statuses.map((s) => s.name), [statuses]);
  const wip = board?.wip_limits ?? {};

  // Swimlane groups
  const swimlaneGroups = useMemo(() => {
    if (swimlane === "none") return [{ label: null, filter: (_: Issue) => true }];
    if (swimlane === "assignee") {
      const assignees = [...new Set(issues.map((i) => i.assignee_id).filter(Boolean))] as string[];
      return [
        ...assignees.map((aid) => ({
          label: memberMap[aid] ?? aid,
          filter: (i: Issue) => i.assignee_id === aid,
        })),
        { label: "Unassigned", filter: (i: Issue) => !i.assignee_id },
      ];
    }
    return [{ label: null, filter: (_: Issue) => true }];
  }, [swimlane, issues, memberMap]);

  // Drag handlers
  const handleDragStart = ({ active }: DragStartEvent) => setActiveId(active.id as string);

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    setActiveId(null);
    if (!over || active.id === over.id) return;
    const activeIssue = issues.find((i) => i.id === active.id);
    if (!activeIssue) return;
    const overId = over.id as string;
    const targetCol = columnNames.find((col) =>
      columnMap[col]?.some((i) => i.id === overId)
    ) || (columnNames.includes(overId) ? overId : null);
    if (!targetCol) return;
    const targetStatus = statuses.find((s) => s.name === targetCol);
    if (!targetStatus || targetStatus.id === activeIssue.status_id) return;

    // WIP limit check
    const limit = wip[targetCol];
    if (limit && (columnMap[targetCol]?.length ?? 0) >= limit) {
      addToast(`WIP limit reached for "${targetCol}" (max ${limit})`, "error");
      return;
    }

    try {
      await api.post(`/api/v1/projects/${projectKey}/issues/${activeIssue.key}/transition`, {
        status_id: targetStatus.id,
      });
      setIssues((prev) =>
        prev.map((i) => (i.id === activeIssue.id ? { ...i, status_id: targetStatus.id } : i))
      );
    } catch {
      addToast("Failed to move issue", "error");
    }
  };

  const handleCreate = async () => {
    if (!newSummary.trim()) return;
    setCreating(true);
    try {
      await api.post(`/api/v1/projects/${projectKey}/issues`, { summary: newSummary.trim() });
      setShowCreate(false);
      setNewSummary("");
      await load();
    } catch {
      addToast("Failed to create issue", "error");
    } finally {
      setCreating(false);
    }
  };

  const saveGoal = async () => {
    if (!activeSprint) return;
    try {
      await api.patch(`/api/v1/projects/${projectKey}/sprints/${activeSprint.id}/goal`, { goal: goalDraft || null });
      setActiveSprint((s) => s ? { ...s, goal: goalDraft || null } : s);
      setEditingGoal(false);
      addToast("Sprint goal saved", "success");
    } catch {
      addToast("Failed to save sprint goal", "error");
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner /></div>;

  const draggedIssue = activeId ? issues.find((i) => i.id === activeId) : null;

  return (
    <div className="space-y-4">
      {/* Breadcrumb + controls */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/app/projects" className="hover:text-foreground transition-colors">Projects</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link to="/app/projects/$projectKey" params={{ projectKey }} className="hover:text-foreground transition-colors">{projectKey}</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="font-medium text-foreground">Board</span>
        </div>
        <div className="flex items-center gap-2">
          {/* Swimlane selector */}
          <div className="flex items-center gap-1.5 rounded-md border bg-background px-2 h-9 text-xs">
            <Layers className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={swimlane}
              onChange={(e) => setSwimlane(e.target.value as SwimlaneKey)}
              className="bg-transparent text-xs border-0 outline-none cursor-pointer"
            >
              <option value="none">No swimlane</option>
              <option value="assignee">By Assignee</option>
            </select>
          </div>
          {/* Assignee filter */}
          <div className="flex items-center gap-1.5 rounded-md border bg-background px-2 h-9 text-xs">
            <Users className="h-3.5 w-3.5 text-muted-foreground" />
            <select
              value={filterAssigneeId}
              onChange={(e) => setFilterAssigneeId(e.target.value)}
              className="bg-transparent text-xs border-0 outline-none cursor-pointer"
            >
              <option value="">All assignees</option>
              {members.map((m) => (
                <option key={m.user_id} value={m.user_id}>{m.user_name}</option>
              ))}
            </select>
          </div>
          <Button size="sm" onClick={() => setShowCreate(true)}>+ Add Issue</Button>
        </div>
      </div>

      {/* Active Sprint Goal Banner */}
      {activeSprint && (
        <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 flex items-center gap-3">
          <Target className="h-4 w-4 text-emerald-400 shrink-0" />
          <div className="flex-1 min-w-0">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider mr-2">
              {activeSprint.name} · Sprint Goal
            </span>
            {editingGoal ? (
              <div className="flex items-center gap-2 mt-1.5">
                <Input
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  placeholder="Set sprint goal..."
                  className="h-7 text-xs flex-1"
                  autoFocus
                  onKeyDown={(e) => { if (e.key === "Enter") saveGoal(); if (e.key === "Escape") setEditingGoal(false); }}
                />
                <button onClick={saveGoal} className="h-7 w-7 rounded-md bg-emerald-500 text-white flex items-center justify-center hover:bg-emerald-600 transition-colors">
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button onClick={() => setEditingGoal(false)} className="h-7 w-7 rounded-md border flex items-center justify-center hover:bg-muted transition-colors">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <span className="text-sm text-foreground/80">
                {activeSprint.goal || <span className="text-muted-foreground italic">No goal set</span>}
              </span>
            )}
          </div>
          {!editingGoal && (
            <button
              onClick={() => { setGoalDraft(activeSprint.goal ?? ""); setEditingGoal(true); }}
              className="p-1.5 rounded-md hover:bg-emerald-500/10 text-muted-foreground hover:text-foreground transition-colors"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Board */}
      <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="space-y-6">
          {swimlaneGroups.map((lane, laneIdx) => {
            const laneIssues = lane.filter ? issues.filter(lane.filter) : issues;
            const laneColumnMap: Record<string, Issue[]> = {};
            for (const col of columnNames) laneColumnMap[col] = [];
            for (const i of laneIssues) {
              const status = statuses.find((s) => s.id === i.status_id);
              const col = status?.name ?? columnNames[0] ?? "To Do";
              if (filterAssigneeId && i.assignee_id !== filterAssigneeId) continue;
              if (!laneColumnMap[col]) laneColumnMap[col] = [];
              laneColumnMap[col].push(i);
            }

            return (
              <div key={laneIdx}>
                {/* Swimlane header */}
                {lane.label && (
                  <div className="mb-2 flex items-center gap-2">
                    <div className="h-px flex-1 bg-border" />
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-2">
                      {lane.label}
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                )}

                <div className={`grid gap-3`} style={{ gridTemplateColumns: `repeat(${columnNames.length}, minmax(0, 1fr))` }}>
                  {columnNames.map((col) => {
                    const colIssues = laneColumnMap[col] ?? [];
                    const limit = wip[col];
                    const isOverLimit = limit != null && colIssues.length > limit;
                    const isAtLimit = limit != null && colIssues.length >= limit;

                    return (
                      <div
                        key={col}
                        className={`rounded-xl border p-3 transition-colors ${
                          isOverLimit ? "border-red-500/50 bg-red-500/5" :
                          isAtLimit ? "border-amber-500/30 bg-amber-500/5" :
                          "border-border bg-muted/20"
                        }`}
                      >
                        {/* Column header */}
                        <div className="mb-3 flex items-center justify-between">
                          <h3 className="font-semibold text-sm flex items-center gap-2">
                            <span className={`inline-block h-2.5 w-2.5 rounded-full ${
                              col === "To Do" ? "bg-blue-500" :
                              col === "In Progress" ? "bg-amber-500" :
                              col === "Resolved" ? "bg-violet-500" :
                              col === "Closed" ? "bg-emerald-500" : "bg-gray-500"
                            }`} />
                            {col}
                          </h3>
                          <div className="flex items-center gap-1.5">
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              isOverLimit ? "bg-red-500/20 text-red-400" :
                              isAtLimit ? "bg-amber-500/20 text-amber-400" :
                              "bg-muted"
                            }`}>
                              {colIssues.length}{limit != null ? `/${limit}` : ""}
                            </span>
                            {isOverLimit && <AlertTriangle className="h-3.5 w-3.5 text-red-400" />}
                          </div>
                        </div>

                        {/* Cards */}
                        <SortableContext items={colIssues.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                          <div className="space-y-2 min-h-[60px]" id={col}>
                            {colIssues.length === 0 ? (
                              <p className="text-xs text-muted-foreground italic py-4 text-center">Empty</p>
                            ) : (
                              colIssues.map((i) => <SortableCard key={i.id} issue={i} memberMap={memberMap} />)
                            )}
                          </div>
                        </SortableContext>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <DragOverlay>
          {draggedIssue && (
            <div className="rounded-lg border bg-card p-3 shadow-xl opacity-90 w-56">
              <p className="text-xs font-mono text-primary">{draggedIssue.key}</p>
              <p className="mt-1 text-sm line-clamp-2">{draggedIssue.summary}</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Create Issue Modal */}
      <Modal open={showCreate} onOpenChange={setShowCreate} title="Add Issue">
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Summary</label>
            <Input
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Describe the task..."
              onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
            />
          </div>
          <Button onClick={handleCreate} disabled={creating} className="w-full">
            {creating ? "Creating..." : "Create Issue"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}
