import { useEffect, useState, useCallback } from "react";
import { useParams, Link } from "@tanstack/react-router";
import {
  Zap, Plus, ChevronRight, Trash2, Power, PowerOff,
  CheckCircle2, XCircle, SkipForward, Clock, Pencil, ChevronDown, ChevronUp,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useToastStore } from "@/stores/toastStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface AutomationRule {
  id: string;
  name: string;
  description: string | null;
  trigger: string;
  trigger_config: Record<string, unknown>;
  action: string;
  action_config: Record<string, unknown>;
  is_enabled: boolean;
  created_at: string;
}

interface Execution {
  id: string;
  issue_id: string | null;
  status: "success" | "failed" | "skipped";
  detail: string | null;
  executed_at: string;
}

interface Member {
  user_id: string;
  user_name: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Constants / Labels
// ─────────────────────────────────────────────────────────────────────────────

const TRIGGER_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  issue_created:        { label: "Issue Created",           icon: "⚡", color: "text-sky-400" },
  subtasks_completed:   { label: "All Sub-tasks Done",      icon: "✅", color: "text-emerald-400" },
  due_date_approaching: { label: "Due Date Approaching",    icon: "⏰", color: "text-amber-400" },
};

const ACTION_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  auto_assign:       { label: "Auto-assign",        icon: "👤", color: "text-violet-400" },
  close_parent:      { label: "Close Parent",        icon: "🔒", color: "text-rose-400" },
  notify_assignee:   { label: "Notify Assignee",     icon: "🔔", color: "text-amber-400" },
  transition_status: { label: "Transition Status",   icon: "🔄", color: "text-indigo-400" },
};

const EXEC_ICON = {
  success: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />,
  failed:  <XCircle      className="h-3.5 w-3.5 text-red-400 shrink-0" />,
  skipped: <SkipForward  className="h-3.5 w-3.5 text-muted-foreground shrink-0" />,
};

// ─────────────────────────────────────────────────────────────────────────────
// Rule Card
// ─────────────────────────────────────────────────────────────────────────────

function RuleCard({
  rule,
  members,
  onToggle,
  onDelete,
}: {
  rule: AutomationRule;
  members: Member[];
  onToggle: (rule: AutomationRule) => void;
  onDelete: (rule: AutomationRule) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [loadingExec, setLoadingExec] = useState(false);
  const { projectKey } = useParams({ from: "/app/projects/$projectKey/automation" }) as { projectKey: string };

  const loadExecutions = async () => {
    if (executions.length > 0) { setExpanded((v) => !v); return; }
    setLoadingExec(true);
    setExpanded(true);
    try {
      const r = await api.get(`/api/v1/projects/${projectKey}/automation/rules/${rule.id}/executions`);
      setExecutions(r.data as Execution[]);
    } finally {
      setLoadingExec(false);
    }
  };

  const trig = TRIGGER_LABELS[rule.trigger] ?? { label: rule.trigger, icon: "⚡", color: "" };
  const act  = ACTION_LABELS[rule.action]   ?? { label: rule.action,   icon: "🔄", color: "" };

  // Describe config in human-readable form
  const trigDesc = () => {
    const c = rule.trigger_config;
    if (rule.trigger === "issue_created" && c.issue_type_name) return `type = "${c.issue_type_name}"`;
    if (rule.trigger === "due_date_approaching") return `${c.days_before ?? 2} days before`;
    return null;
  };
  const actDesc = () => {
    const c = rule.action_config;
    if (rule.action === "auto_assign" && c.assignee_id) {
      const m = members.find((m) => m.user_id === c.assignee_id);
      return m ? `→ ${m.user_name}` : `→ ${c.assignee_id}`;
    }
    if (rule.action === "close_parent") return `→ ${c.done_status_name ?? "Closed"}`;
    if (rule.action === "notify_assignee" && c.message) return `"${c.message}"`;
    if (rule.action === "transition_status" && c.status_name) return `→ ${c.status_name}`;
    return null;
  };

  return (
    <div className={`rounded-xl border transition-all duration-200 ${
      rule.is_enabled
        ? "border-border bg-card/60"
        : "border-border/40 bg-card/20 opacity-60"
    }`}>
      <div className="flex items-center gap-4 px-5 py-4">
        {/* Status indicator */}
        <div className={`h-2 w-2 rounded-full shrink-0 ${rule.is_enabled ? "bg-emerald-400" : "bg-muted-foreground/30"}`} />

        {/* Rule content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm">{rule.name}</span>
            {!rule.is_enabled && (
              <span className="text-[10px] rounded-full border border-border px-2 py-0.5 text-muted-foreground">DISABLED</span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1 flex-wrap">
            {/* Trigger pill */}
            <div className="flex items-center gap-1 text-xs">
              <span>{trig.icon}</span>
              <span className={`font-medium ${trig.color}`}>{trig.label}</span>
              {trigDesc() && <span className="text-muted-foreground">({trigDesc()})</span>}
            </div>
            <span className="text-muted-foreground/40 text-xs">→</span>
            {/* Action pill */}
            <div className="flex items-center gap-1 text-xs">
              <span>{act.icon}</span>
              <span className={`font-medium ${act.color}`}>{act.label}</span>
              {actDesc() && <span className="text-muted-foreground">{actDesc()}</span>}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={loadExecutions}
            className="h-8 px-2 rounded-lg text-xs text-muted-foreground hover:text-foreground hover:bg-muted/40 flex items-center gap-1 transition-colors"
            title="View run history"
          >
            <Clock className="h-3.5 w-3.5" />
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
          <button
            onClick={() => onToggle(rule)}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/40 transition-colors"
            title={rule.is_enabled ? "Disable rule" : "Enable rule"}
          >
            {rule.is_enabled ? <Power className="h-4 w-4 text-emerald-400" /> : <PowerOff className="h-4 w-4" />}
          </button>
          <button
            onClick={() => onDelete(rule)}
            className="h-8 w-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
            title="Delete rule"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Execution history */}
      {expanded && (
        <div className="border-t border-border/50 px-5 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">Recent Runs</p>
          {loadingExec ? (
            <div className="flex justify-center py-3"><Spinner /></div>
          ) : executions.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No executions yet</p>
          ) : (
            <div className="space-y-1.5">
              {executions.map((ex) => (
                <div key={ex.id} className="flex items-center gap-2 text-xs">
                  {EXEC_ICON[ex.status] ?? EXEC_ICON.skipped}
                  <span className={
                    ex.status === "success" ? "text-emerald-400" :
                    ex.status === "failed" ? "text-red-400" : "text-muted-foreground"
                  }>
                    {ex.status}
                  </span>
                  {ex.detail && <span className="text-muted-foreground truncate">{ex.detail}</span>}
                  <span className="ml-auto text-muted-foreground/50 shrink-0">
                    {new Date(ex.executed_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Create Rule Modal
// ─────────────────────────────────────────────────────────────────────────────

const DEFAULT_FORM = {
  name: "",
  description: "",
  trigger: "issue_created" as string,
  trigger_config: {} as Record<string, string | number>,
  action: "auto_assign" as string,
  action_config: {} as Record<string, string | number>,
};

function CreateRuleModal({
  open,
  onClose,
  members,
  onCreated,
  projectKey,
}: {
  open: boolean;
  onClose: () => void;
  members: Member[];
  onCreated: () => void;
  projectKey: string;
}) {
  const addToast = useToastStore((s) => s.addToast);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof DEFAULT_FORM, val: unknown) =>
    setForm((f) => ({ ...f, [key]: val }));

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.trigger || !form.action) {
      addToast("Fill in all required fields", "error"); return;
    }
    setSaving(true);
    try {
      await api.post(`/api/v1/projects/${projectKey}/automation/rules`, {
        name: form.name.trim(),
        description: form.description || null,
        trigger: form.trigger,
        trigger_config: form.trigger_config,
        action: form.action,
        action_config: form.action_config,
      });
      addToast("Automation rule created", "success");
      setForm(DEFAULT_FORM);
      onClose();
      onCreated();
    } catch {
      addToast("Failed to create rule", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onOpenChange={onClose} title="Create Automation Rule" size="lg">
      <div className="space-y-5">
        {/* Name */}
        <div>
          <label className="block text-sm font-semibold mb-1.5">Rule Name <span className="text-red-400">*</span></label>
          <Input value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Auto-assign Bugs to Alice" />
        </div>

        {/* Trigger */}
        <div>
          <label className="block text-sm font-semibold mb-1.5">Trigger <span className="text-red-400">*</span></label>
          <select
            value={form.trigger}
            onChange={(e) => { set("trigger", e.target.value); set("trigger_config", {}); }}
            className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="issue_created">⚡ Issue Created</option>
            <option value="subtasks_completed">✅ All Sub-tasks Completed</option>
            <option value="due_date_approaching">⏰ Due Date Approaching</option>
          </select>
          {/* Trigger config */}
          {form.trigger === "issue_created" && (
            <div className="mt-2">
              <label className="text-xs text-muted-foreground">Filter by issue type (optional)</label>
              <Input
                className="mt-1"
                placeholder="Bug, Epic, Story…"
                value={(form.trigger_config.issue_type_name as string) ?? ""}
                onChange={(e) => set("trigger_config", { issue_type_name: e.target.value })}
              />
            </div>
          )}
          {form.trigger === "due_date_approaching" && (
            <div className="mt-2">
              <label className="text-xs text-muted-foreground">Days before due date</label>
              <Input
                className="mt-1"
                type="number"
                min={1}
                max={30}
                value={(form.trigger_config.days_before as number) ?? 2}
                onChange={(e) => set("trigger_config", { days_before: parseInt(e.target.value) || 2 })}
              />
            </div>
          )}
        </div>

        {/* Arrow */}
        <div className="flex items-center gap-3">
          <div className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground font-mono">THEN</span>
          <div className="h-px flex-1 bg-border" />
        </div>

        {/* Action */}
        <div>
          <label className="block text-sm font-semibold mb-1.5">Action <span className="text-red-400">*</span></label>
          <select
            value={form.action}
            onChange={(e) => { set("action", e.target.value); set("action_config", {}); }}
            className="w-full h-10 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="auto_assign">👤 Auto-assign to Member</option>
            <option value="close_parent">🔒 Close Parent Issue</option>
            <option value="notify_assignee">🔔 Notify Assignee</option>
            <option value="transition_status">🔄 Transition Status</option>
          </select>

          {/* Action config */}
          {form.action === "auto_assign" && (
            <div className="mt-2">
              <label className="text-xs text-muted-foreground">Assign to</label>
              <select
                value={(form.action_config.assignee_id as string) ?? ""}
                onChange={(e) => set("action_config", { assignee_id: e.target.value })}
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm mt-1 outline-none"
              >
                <option value="">Select member…</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>{m.user_name}</option>
                ))}
              </select>
            </div>
          )}
          {form.action === "close_parent" && (
            <div className="mt-2">
              <label className="text-xs text-muted-foreground">Done status name</label>
              <Input
                className="mt-1"
                placeholder="Closed"
                value={(form.action_config.done_status_name as string) ?? ""}
                onChange={(e) => set("action_config", { done_status_name: e.target.value })}
              />
            </div>
          )}
          {form.action === "notify_assignee" && (
            <div className="mt-2">
              <label className="text-xs text-muted-foreground">Notification message</label>
              <Input
                className="mt-1"
                placeholder="Your issue needs attention"
                value={(form.action_config.message as string) ?? ""}
                onChange={(e) => set("action_config", { message: e.target.value })}
              />
            </div>
          )}
          {form.action === "transition_status" && (
            <div className="mt-2">
              <label className="text-xs text-muted-foreground">Target status name</label>
              <Input
                className="mt-1"
                placeholder="In Review, Resolved…"
                value={(form.action_config.status_name as string) ?? ""}
                onChange={(e) => set("action_config", { status_name: e.target.value })}
              />
            </div>
          )}
        </div>

        <Button onClick={handleSubmit} disabled={saving} className="w-full">
          {saving ? "Creating…" : "Create Rule"}
        </Button>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export function AutomationPage() {
  const { projectKey } = useParams({ from: "/app/projects/$projectKey/automation" }) as { projectKey: string };
  const { selectedWorkspaceId } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);

  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const load = useCallback(async () => {
    if (!projectKey) return;
    setLoading(true);
    try {
      const [rulesRes, membersRes] = await Promise.all([
        api.get(`/api/v1/projects/${projectKey}/automation/rules`),
        selectedWorkspaceId
          ? api.get(`/api/v1/workspaces/${selectedWorkspaceId}/members`)
          : Promise.resolve({ data: [] }),
      ]);
      setRules(rulesRes.data as AutomationRule[]);
      setMembers(membersRes.data as Member[]);
    } catch {
      addToast("Failed to load automation rules", "error");
    } finally {
      setLoading(false);
    }
  }, [projectKey, selectedWorkspaceId]);

  useEffect(() => { load(); }, [load]);

  const handleToggle = async (rule: AutomationRule) => {
    try {
      await api.patch(`/api/v1/projects/${projectKey}/automation/rules/${rule.id}`, {
        is_enabled: !rule.is_enabled,
      });
      setRules((prev) =>
        prev.map((r) => (r.id === rule.id ? { ...r, is_enabled: !r.is_enabled } : r))
      );
    } catch {
      addToast("Failed to update rule", "error");
    }
  };

  const handleDelete = async (rule: AutomationRule) => {
    if (!window.confirm(`Delete rule "${rule.name}"?`)) return;
    try {
      await api.delete(`/api/v1/projects/${projectKey}/automation/rules/${rule.id}`);
      setRules((prev) => prev.filter((r) => r.id !== rule.id));
      addToast("Rule deleted", "success");
    } catch {
      addToast("Failed to delete rule", "error");
    }
  };

  if (loading) return <div className="flex justify-center py-24"><Spinner /></div>;

  const active = rules.filter((r) => r.is_enabled).length;

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
            <Link to="/app/projects" className="hover:text-foreground transition-colors">Projects</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <Link to="/app/projects/$projectKey" params={{ projectKey }} className="hover:text-foreground transition-colors">{projectKey}</Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-medium">Automation</span>
          </div>
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-400" />
            Automation Rules
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {rules.length} rule{rules.length !== 1 ? "s" : ""} · {active} active
          </p>
        </div>
        <Button onClick={() => setShowCreate(true)} className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          New Rule
        </Button>
      </div>

      {/* How it works callout */}
      <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-5 py-4">
        <p className="text-sm font-semibold text-amber-400 mb-1">How Automation Works</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-muted-foreground">
          <div className="flex items-start gap-2">
            <span className="text-base">⚡</span>
            <div><span className="font-medium text-foreground">Issue Created</span> — auto-assign or transition new issues to the right person or status instantly.</div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-base">✅</span>
            <div><span className="font-medium text-foreground">Sub-tasks Done</span> — automatically close a parent issue when all its child tasks reach a done status.</div>
          </div>
          <div className="flex items-start gap-2">
            <span className="text-base">⏰</span>
            <div><span className="font-medium text-foreground">Due Date Approaching</span> — notify assignees N days before deadline (checked every 6 hours).</div>
          </div>
        </div>
      </div>

      {/* Rules list */}
      {rules.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <Zap className="h-12 w-12 text-muted-foreground/20 mb-4" />
          <p className="text-lg font-semibold text-muted-foreground">No automation rules yet</p>
          <p className="text-sm text-muted-foreground/60 mt-1 max-w-xs">
            Create your first rule to automatically assign issues, close parents, or notify teammates.
          </p>
          <Button onClick={() => setShowCreate(true)} className="mt-5">
            <Plus className="h-4 w-4 mr-2" /> Create First Rule
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {rules.map((rule) => (
            <RuleCard
              key={rule.id}
              rule={rule}
              members={members}
              onToggle={handleToggle}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      <CreateRuleModal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        members={members}
        onCreated={load}
        projectKey={projectKey}
      />
    </div>
  );
}
