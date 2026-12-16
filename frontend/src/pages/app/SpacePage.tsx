import { useEffect, useState, useCallback } from "react";
import { Link, useParams, useNavigate } from "@tanstack/react-router";
import {
  ChevronRight, ChevronDown, FilePlus, FileText, Search,
  Folder, FolderOpen, Plus, MoreHorizontal, Trash2, Edit3,
  BookOpen, Zap, LayoutTemplate,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useToastStore } from "@/stores/toastStore";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface SpaceDetail {
  id: string;
  key: string;
  name: string;
  description?: string;
  icon?: string;
}

interface PageNode {
  id: string;
  parent_page_id: string | null;
  title: string;
  slug: string;
  version: number;
  status: string;
  position: number;
  created_at: string;
  updated_at: string;
  children?: PageNode[];
}

interface Template {
  id: string;
  name: string;
  description: string | null;
  icon: string;
  category: string;
  body: string | null;
  is_builtin: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Tree builder
// ─────────────────────────────────────────────────────────────────────────────

function buildTree(flat: PageNode[]): PageNode[] {
  const map = new Map<string, PageNode>();
  const roots: PageNode[] = [];
  flat.forEach((p) => map.set(p.id, { ...p, children: [] }));
  map.forEach((node) => {
    if (node.parent_page_id && map.has(node.parent_page_id)) {
      map.get(node.parent_page_id)!.children!.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

// ─────────────────────────────────────────────────────────────────────────────
// Tree Node Component
// ─────────────────────────────────────────────────────────────────────────────

function TreeNode({
  node,
  spaceKey,
  activePageId,
  depth = 0,
}: {
  node: PageNode;
  spaceKey: string;
  activePageId?: string;
  depth?: number;
}) {
  const [expanded, setExpanded] = useState(depth === 0);
  const hasChildren = (node.children?.length ?? 0) > 0;
  const isActive = node.id === activePageId;

  return (
    <div>
      <div
        className={`group flex items-center gap-1 rounded-md px-2 py-1.5 text-sm transition-colors cursor-pointer ${
          isActive
            ? "bg-primary/10 text-primary font-medium"
            : "hover:bg-muted/50 text-foreground/80 hover:text-foreground"
        }`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="h-4 w-4 shrink-0 flex items-center justify-center opacity-60 hover:opacity-100"
        >
          {hasChildren ? (
            expanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />
          ) : (
            <span className="h-3 w-3" />
          )}
        </button>

        {/* Page icon + link */}
        {hasChildren ? (
          expanded ? <FolderOpen className="h-3.5 w-3.5 shrink-0 text-amber-400" /> : <Folder className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        ) : (
          <FileText className="h-3.5 w-3.5 shrink-0 text-muted-foreground/60" />
        )}

        <Link
          to="/app/spaces/$spaceKey/page/$pageId"
          params={{ spaceKey, pageId: node.id }}
          className="flex-1 truncate"
          onClick={() => { /* navigation */ }}
        >
          {node.title}
        </Link>

        {node.status === "draft" && (
          <span className="ml-auto text-[9px] font-semibold uppercase tracking-wider text-muted-foreground/50 shrink-0">
            Draft
          </span>
        )}
      </div>

      {expanded && hasChildren && (
        <div>
          {node.children!.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              spaceKey={spaceKey}
              activePageId={activePageId}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Template Card
// ─────────────────────────────────────────────────────────────────────────────

function TemplateCard({ template, onUse }: { template: Template; onUse: (t: Template) => void }) {
  return (
    <button
      onClick={() => onUse(template)}
      className="group text-left rounded-xl border border-border bg-card/50 p-4 hover:border-primary/40 hover:bg-primary/5 hover:shadow-md transition-all duration-150 w-full"
    >
      <div className="text-2xl mb-2">{template.icon}</div>
      <p className="font-semibold text-sm">{template.name}</p>
      {template.description && (
        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{template.description}</p>
      )}
      <div className="mt-3 text-xs text-primary opacity-0 group-hover:opacity-100 transition-opacity font-medium">
        Use template →
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export function SpacePage() {
  const { spaceKey } = useParams({ from: "/app/spaces/$spaceKey" }) as { spaceKey: string };
  const { selectedWorkspaceId } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const [space, setSpace] = useState<SpaceDetail | null>(null);
  const [pages, setPages] = useState<PageNode[]>([]);
  const [tree, setTree] = useState<PageNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Templates
  const [templates, setTemplates] = useState<Template[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);

  // New page from template
  const [showNewPage, setShowNewPage] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!selectedWorkspaceId || !spaceKey) return;
    setLoading(true);
    try {
      const spaceRes = await api.get(
        `/api/v1/workspaces/${selectedWorkspaceId}/spaces/${encodeURIComponent(spaceKey)}`
      );
      const sp = spaceRes.data as SpaceDetail;
      setSpace(sp);

      const [pagesRes, tplRes] = await Promise.all([
        api.get(`/api/v1/spaces/${sp.id}/pages`),
        api.get(`/api/v1/workspaces/${selectedWorkspaceId}/page-templates`),
      ]);
      const flat = pagesRes.data as PageNode[];
      setPages(flat);
      setTree(buildTree(flat));
      setTemplates(tplRes.data as Template[]);
    } catch (err: any) {
      addToast(err?.response?.data?.detail || "Failed to load space", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedWorkspaceId, spaceKey]);

  useEffect(() => { load(); }, [load]);

  const handleUseTemplate = (tpl: Template) => {
    setSelectedTemplate(tpl);
    setNewTitle(tpl.name === "Blank Page" ? "" : tpl.name);
    setShowTemplates(false);
    setShowNewPage(true);
  };

  const handleCreate = async () => {
    if (!newTitle.trim() || !space) return;
    setCreating(true);
    try {
      const slug = newTitle.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
      const res = await api.post(`/api/v1/spaces/${space.id}/pages`, {
        title: newTitle.trim(),
        slug: `${slug}-${Date.now()}`,
        body: selectedTemplate?.body ?? "<p></p>",
        parent_page_id: parentId || null,
        status: "draft",
      });
      const page = res.data as { id: string };
      addToast("Page created", "success");
      setShowNewPage(false);
      setNewTitle("");
      setSelectedTemplate(null);
      setParentId(null);
      navigate({ to: "/app/spaces/$spaceKey/page/$pageId", params: { spaceKey, pageId: page.id } });
    } catch {
      addToast("Failed to create page", "error");
    } finally {
      setCreating(false);
    }
  };

  // Filtered flat pages for search
  const filtered = search
    ? pages.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()))
    : [];

  const templatesByCategory = templates.reduce<Record<string, Template[]>>((acc, t) => {
    (acc[t.category] = acc[t.category] ?? []).push(t);
    return acc;
  }, {});

  if (loading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (!space) return <p className="text-center text-muted-foreground py-20">Space not found</p>;

  return (
    <div className="flex gap-6 min-h-[calc(100vh-120px)]">
      {/* ── Sidebar ── */}
      <aside className="w-64 shrink-0 flex flex-col gap-3">
        <div className="sticky top-6">
          {/* Space header */}
          <div className="rounded-xl border border-border bg-card/60 p-4 mb-3">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xl">{space.icon ?? "📚"}</span>
              <span className="font-bold text-sm truncate">{space.name}</span>
            </div>
            {space.description && (
              <p className="text-xs text-muted-foreground line-clamp-2">{space.description}</p>
            )}
            <p className="text-[10px] font-mono text-muted-foreground/50 mt-1">{space.key}</p>
          </div>

          {/* Actions */}
          <div className="flex gap-2 mb-3">
            <Button
              size="sm"
              className="flex-1 gap-1.5"
              onClick={() => setShowTemplates(true)}
            >
              <Plus className="h-3.5 w-3.5" />
              New Page
            </Button>
          </div>

          {/* Search */}
          <div className="relative mb-3">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search pages…"
              className="pl-8 h-8 text-xs"
            />
          </div>

          {/* Search results */}
          {search && (
            <div className="rounded-xl border border-border bg-card/60 p-2 mb-3 max-h-48 overflow-y-auto">
              {filtered.length === 0 ? (
                <p className="text-xs text-muted-foreground p-2">No results</p>
              ) : (
                filtered.map((p) => (
                  <Link
                    key={p.id}
                    to="/app/spaces/$spaceKey/page/$pageId"
                    params={{ spaceKey, pageId: p.id }}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-muted/50 transition-colors"
                    onClick={() => setSearch("")}
                  >
                    <FileText className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
                    <span className="truncate">{p.title}</span>
                  </Link>
                ))
              )}
            </div>
          )}

          {/* Page tree */}
          <div className="rounded-xl border border-border bg-card/60 p-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground px-2 mb-2">
              Pages
            </p>
            {tree.length === 0 ? (
              <div className="text-center py-6">
                <BookOpen className="h-8 w-8 text-muted-foreground/20 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">No pages yet</p>
                <button
                  onClick={() => setShowTemplates(true)}
                  className="text-xs text-primary mt-1 hover:underline"
                >
                  Create first page →
                </button>
              </div>
            ) : (
              <div className="space-y-0.5">
                {tree.map((node) => (
                  <TreeNode key={node.id} node={node} spaceKey={spaceKey} />
                ))}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <div className="flex-1 min-w-0 space-y-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Link to="/app/spaces" className="hover:text-foreground transition-colors">Spaces</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-medium">{space.name}</span>
        </div>

        {/* Hero */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-card/50 p-8">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-4xl mb-3">{space.icon ?? "📚"}</div>
              <h1 className="text-2xl font-bold">{space.name}</h1>
              {space.description && (
                <p className="text-muted-foreground mt-1 max-w-lg">{space.description}</p>
              )}
            </div>
            <Button onClick={() => setShowTemplates(true)} className="gap-2 shrink-0">
              <FilePlus className="h-4 w-4" />
              Create Page
            </Button>
          </div>

          {/* Quick stats */}
          <div className="flex items-center gap-6 mt-6 pt-6 border-t border-border">
            <div className="text-center">
              <p className="text-2xl font-bold">{pages.length}</p>
              <p className="text-xs text-muted-foreground">Pages</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{pages.filter((p) => p.status === "published").length}</p>
              <p className="text-xs text-muted-foreground">Published</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{pages.filter((p) => p.status === "draft").length}</p>
              <p className="text-xs text-muted-foreground">Drafts</p>
            </div>
          </div>
        </div>

        {/* Recent pages */}
        {pages.length > 0 && (
          <div>
            <h2 className="font-semibold mb-3 flex items-center gap-2">
              <FileText className="h-4 w-4 text-muted-foreground" />
              Recent Pages
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[...pages]
                .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
                .slice(0, 6)
                .map((p) => (
                  <Link
                    key={p.id}
                    to="/app/spaces/$spaceKey/page/$pageId"
                    params={{ spaceKey, pageId: p.id }}
                    className="group rounded-xl border border-border bg-card/60 p-4 hover:border-primary/30 hover:bg-primary/5 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground/60 shrink-0 mt-0.5 group-hover:text-primary transition-colors" />
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{p.title}</p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className={`text-[10px] rounded-full px-1.5 py-0.5 font-medium ${
                            p.status === "published"
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-muted text-muted-foreground"
                          }`}>
                            {p.status}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            v{p.version} · {new Date(p.updated_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
            </div>
          </div>
        )}

        {/* Templates showcase */}
        <div>
          <h2 className="font-semibold mb-3 flex items-center gap-2">
            <LayoutTemplate className="h-4 w-4 text-muted-foreground" />
            Start with a Template
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {templates.slice(0, 8).map((t) => (
              <TemplateCard key={t.id} template={t} onUse={handleUseTemplate} />
            ))}
          </div>
        </div>
      </div>

      {/* ── Template Picker Modal ── */}
      <Modal open={showTemplates} onOpenChange={setShowTemplates} title="Choose a Template" size="lg">
        <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-1">
          {Object.entries(templatesByCategory).map(([cat, catTemplates]) => (
            <div key={cat}>
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">{cat}</p>
              <div className="grid grid-cols-2 gap-3">
                {catTemplates.map((t) => (
                  <TemplateCard key={t.id} template={t} onUse={handleUseTemplate} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      {/* ── New Page Modal ── */}
      <Modal open={showNewPage} onOpenChange={setShowNewPage} title={selectedTemplate ? `New Page: ${selectedTemplate.name}` : "New Page"}>
        <div className="space-y-4">
          {selectedTemplate && (
            <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2">
              <span className="text-xl">{selectedTemplate.icon}</span>
              <div>
                <p className="text-sm font-medium">{selectedTemplate.name}</p>
                {selectedTemplate.description && (
                  <p className="text-xs text-muted-foreground">{selectedTemplate.description}</p>
                )}
              </div>
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold mb-1.5">Page Title <span className="text-red-400">*</span></label>
            <Input
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Untitled"
              onKeyDown={(e) => { if (e.key === "Enter") handleCreate(); }}
            />
          </div>
          <div>
            <label className="block text-sm font-semibold mb-1.5">Parent Page (optional)</label>
            <select
              value={parentId ?? ""}
              onChange={(e) => setParentId(e.target.value || null)}
              className="w-full h-9 rounded-lg border border-border bg-background px-3 text-sm outline-none"
            >
              <option value="">None (top level)</option>
              {pages.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
          </div>
          <Button onClick={handleCreate} disabled={creating || !newTitle.trim()} className="w-full">
            {creating ? "Creating…" : "Create Page"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}