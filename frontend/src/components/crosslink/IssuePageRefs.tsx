/**
 * IssuePageRefs.tsx
 *
 * Two reusable components:
 *  1. IssuePageRefs  — shows pages referenced FROM an issue (add/remove)
 *  2. PageIssueRefs  — shows issues that reference a page (traceability)
 */

import { useEffect, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { FileText, Plus, Trash2, ExternalLink, GitMerge, AlertCircle } from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useToastStore } from "@/stores/toastStore";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface PageRef {
  ref_id: string;
  page_id: string;
  page_title: string;
  page_slug: string;
  space_id: string;
  space_key: string;
  space_name: string;
  relationship_type: string;
}

interface IssueRef {
  ref_id: string;
  issue_id: string;
  issue_key: string;
  issue_summary: string;
  project_key: string;
  project_name: string;
  relationship_type: string;
}

interface SpacePage {
  id: string;
  title: string;
  slug: string;
  space_id: string;
}

interface Space {
  id: string;
  key: string;
  name: string;
  icon: string | null;
}

const REL_TYPES = ["reference", "spec", "design", "retro", "decision", "test"] as const;
const REL_LABELS: Record<string, string> = {
  reference: "Reference",
  spec:       "Spec",
  design:     "Design",
  retro:      "Retro",
  decision:   "Decision",
  test:       "Test",
};
const REL_COLORS: Record<string, string> = {
  reference: "bg-slate-500/15 text-slate-300",
  spec:      "bg-blue-500/15 text-blue-300",
  design:    "bg-violet-500/15 text-violet-300",
  retro:     "bg-amber-500/15 text-amber-300",
  decision:  "bg-emerald-500/15 text-emerald-300",
  test:      "bg-rose-500/15 text-rose-300",
};

// ─────────────────────────────────────────────────────────────────────────────
// 1. IssuePageRefs — used on issue detail
// ─────────────────────────────────────────────────────────────────────────────

interface IssuePageRefsProps {
  issueId: string;
  issueKey: string;
}

export function IssuePageRefs({ issueId, issueKey }: IssuePageRefsProps) {
  const { selectedWorkspaceId } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);

  const [refs, setRefs] = useState<PageRef[]>([]);
  const [allSpaces, setAllSpaces] = useState<Space[]>([]);
  const [allPages, setAllPages] = useState<SpacePage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedSpace, setSelectedSpace] = useState<string>("");
  const [selectedPage, setSelectedPage] = useState<string>("");
  const [selectedRel, setSelectedRel] = useState<string>("reference");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [refsRes, spacesRes] = await Promise.all([
        api.get(`/api/v1/issues/${issueId}/page-refs`),
        api.get(`/api/v1/workspaces/${selectedWorkspaceId}/spaces`),
      ]);
      setRefs(refsRes.data as PageRef[]);
      setAllSpaces(spacesRes.data as Space[]);
    } catch {
      addToast("Failed to load page references", "error");
    } finally {
      setLoading(false);
    }
  }, [issueId, selectedWorkspaceId]);

  useEffect(() => { load(); }, [load]);

  // Load pages when space is selected
  useEffect(() => {
    if (!selectedSpace) { setAllPages([]); setSelectedPage(""); return; }
    const space = allSpaces.find((s) => s.id === selectedSpace);
    if (!space) return;
    api.get(`/api/v1/spaces/${selectedSpace}/pages`).then((res) => {
      setAllPages(res.data as SpacePage[]);
      setSelectedPage("");
    });
  }, [selectedSpace, allSpaces]);

  const handleAdd = async () => {
    if (!selectedPage) return;
    setSaving(true);
    try {
      await api.post(`/api/v1/issues/${issueId}/page-refs`, {
        page_id: selectedPage,
        relationship_type: selectedRel,
      });
      addToast("Page linked", "success");
      setShowModal(false);
      setSelectedSpace(""); setSelectedPage(""); setSelectedRel("reference");
      load();
    } catch (err: any) {
      addToast(err?.response?.data?.detail || "Failed to link page", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async (ref: PageRef) => {
    if (!window.confirm(`Remove link to "${ref.page_title}"?`)) return;
    try {
      await api.delete(`/api/v1/issues/${issueId}/page-refs/${ref.ref_id}`);
      addToast("Link removed", "success");
      load();
    } catch {
      addToast("Failed to remove link", "error");
    }
  };

  if (loading) return <div className="flex justify-center py-4"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold flex items-center gap-2">
          <FileText className="h-4 w-4 text-muted-foreground" />
          Linked Pages
          {refs.length > 0 && (
            <span className="ml-1 text-xs rounded-full bg-muted px-1.5 py-0.5 text-muted-foreground font-normal">
              {refs.length}
            </span>
          )}
        </p>
        <button
          onClick={() => setShowModal(true)}
          className="text-xs text-primary hover:underline flex items-center gap-0.5"
        >
          <Plus className="h-3 w-3" /> Add
        </button>
      </div>

      {refs.length === 0 ? (
        <p className="text-xs text-muted-foreground italic">No pages linked to this issue.</p>
      ) : (
        <div className="space-y-1.5">
          {refs.map((ref) => (
            <div key={ref.ref_id} className="group flex items-center gap-2 rounded-lg border border-border bg-card/40 px-3 py-2 hover:border-primary/20 transition-colors">
              <FileText className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs text-muted-foreground/60 font-mono shrink-0">{ref.space_key}</span>
                  <span className="text-sm font-medium truncate">{ref.page_title}</span>
                </div>
              </div>
              <span className={`text-[10px] font-semibold uppercase tracking-wide rounded px-1.5 py-0.5 shrink-0 ${REL_COLORS[ref.relationship_type] ?? REL_COLORS.reference}`}>
                {REL_LABELS[ref.relationship_type] ?? ref.relationship_type}
              </span>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                <Link
                  to="/app/spaces/$spaceKey/page/$pageId"
                  params={{ spaceKey: ref.space_key, pageId: ref.page_id }}
                  className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  title="Open page"
                >
                  <ExternalLink className="h-3 w-3" />
                </Link>
                <button
                  onClick={() => handleRemove(ref)}
                  className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground hover:text-red-400 hover:bg-red-500/5 transition-colors"
                  title="Remove link"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <Modal open={showModal} onOpenChange={setShowModal} title="Link a Page to this Issue">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold mb-1.5">Space</label>
            <select
              value={selectedSpace}
              onChange={(e) => setSelectedSpace(e.target.value)}
              className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none"
            >
              <option value="">Select a space…</option>
              {allSpaces.map((s) => (
                <option key={s.id} value={s.id}>{s.icon ?? "📚"} {s.name} ({s.key})</option>
              ))}
            </select>
          </div>

          {selectedSpace && (
            <div>
              <label className="block text-sm font-semibold mb-1.5">Page</label>
              <select
                value={selectedPage}
                onChange={(e) => setSelectedPage(e.target.value)}
                className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none"
              >
                <option value="">Select a page…</option>
                {allPages.map((p) => (
                  <option key={p.id} value={p.id}>{p.title}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-semibold mb-1.5">Relationship</label>
            <div className="flex flex-wrap gap-2">
              {REL_TYPES.map((rel) => (
                <button
                  key={rel}
                  onClick={() => setSelectedRel(rel)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${
                    selectedRel === rel
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:border-primary/30"
                  }`}
                >
                  {REL_LABELS[rel]}
                </button>
              ))}
            </div>
          </div>

          <Button
            onClick={handleAdd}
            disabled={saving || !selectedPage}
            className="w-full"
          >
            {saving ? "Linking…" : "Link Page"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. PageIssueRefs — used on PageDetailPage (traceability)
// ─────────────────────────────────────────────────────────────────────────────

interface PageIssueRefsProps {
  pageId: string;
}

export function PageIssueRefs({ pageId }: PageIssueRefsProps) {
  const addToast = useToastStore((s) => s.addToast);
  const [refs, setRefs] = useState<IssueRef[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get(`/api/v1/pages/${pageId}/issue-refs`)
      .then((res) => setRefs(res.data as IssueRef[]))
      .catch(() => addToast("Failed to load issue references", "error"))
      .finally(() => setLoading(false));
  }, [pageId]);

  if (loading) return <div className="flex justify-center py-4"><Spinner /></div>;

  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold flex items-center gap-2">
        <GitMerge className="h-4 w-4 text-muted-foreground" />
        Referenced by Issues
        {refs.length > 0 && (
          <span className="ml-1 text-xs rounded-full bg-muted px-1.5 py-0.5 text-muted-foreground font-normal">
            {refs.length}
          </span>
        )}
      </p>

      {refs.length === 0 ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground italic">
          <AlertCircle className="h-3.5 w-3.5 text-muted-foreground/40" />
          No issues reference this page yet.
        </div>
      ) : (
        <div className="space-y-1.5">
          {refs.map((ref) => (
            <div key={ref.ref_id} className="group flex items-center gap-2 rounded-lg border border-border bg-card/40 px-3 py-2 hover:border-primary/20 transition-colors">
              <GitMerge className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono text-muted-foreground shrink-0">{ref.issue_key}</span>
                  <span className="text-sm font-medium truncate">{ref.issue_summary}</span>
                </div>
                <p className="text-xs text-muted-foreground/60">{ref.project_name}</p>
              </div>
              <span className={`text-[10px] font-semibold uppercase tracking-wide rounded px-1.5 py-0.5 shrink-0 ${REL_COLORS[ref.relationship_type] ?? REL_COLORS.reference}`}>
                {REL_LABELS[ref.relationship_type] ?? ref.relationship_type}
              </span>
              <Link
                to="/app/projects/$projectKey"
                params={{ projectKey: ref.project_key }}
                className="h-6 w-6 rounded flex items-center justify-center text-muted-foreground opacity-0 group-hover:opacity-100 hover:text-foreground hover:bg-muted transition-all shrink-0"
                title="Open project"
              >
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
