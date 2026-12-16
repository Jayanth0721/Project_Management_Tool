import { useEffect, useState, useCallback } from "react";
import { useParams, Link, useNavigate } from "@tanstack/react-router";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { RichEditor } from "@/components/editor/RichEditor";
import { PageIssueRefs } from "@/components/crosslink/IssuePageRefs";
import {
  ChevronRight, Clock, RotateCcw, Edit3, Check, X,
  FileText, History, MessageSquare, Paperclip,
  Eye, BookOpen,
} from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useToastStore } from "@/stores/toastStore";
import { CommentSection } from "@/components/comments/CommentSection";
import { AttachmentSection } from "@/components/attachments/AttachmentSection";

interface SpaceDetail { id: string; key: string; name: string; icon?: string; }
interface Member { user_id: string; user_name: string; }
interface PageVersion { id: string; version: number; body: string; author_id: string; message: string; created_at: string; }
interface PageData {
  id: string;
  parent_page_id: string | null;
  title: string;
  slug: string;
  version: number;
  status: string;
  space_id: string;
  body?: string;
  created_at: string;
  updated_at: string;
  versions: PageVersion[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Toolbar button
// ─────────────────────────────────────────────────────────────────────────────

function TB({ active, onClick, title, children }: {
  active?: boolean; onClick: () => void; title?: string; children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className={`h-7 min-w-[28px] px-1.5 rounded flex items-center justify-center text-sm font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "hover:bg-muted text-foreground/70 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Editor toolbar
// ─────────────────────────────────────────────────────────────────────────────

function EditorToolbar({ editor }: { editor: ReturnType<typeof useEditor> | null }) {
  if (!editor) return null;
  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-border px-3 py-1.5 bg-muted/30">
      <TB active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold"><strong>B</strong></TB>
      <TB active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><em>I</em></TB>
      <TB active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough"><s>S</s></TB>
      <TB active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()} title="Inline code"><code className="text-xs">{"<>"}</code></TB>
      <span className="w-px h-5 bg-border mx-1" />
      <TB active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="H1">H1</TB>
      <TB active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="H2">H2</TB>
      <TB active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="H3">H3</TB>
      <span className="w-px h-5 bg-border mx-1" />
      <TB active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list">• List</TB>
      <TB active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list">1. List</TB>
      <TB active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote">"</TB>
      <TB active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block">{"{ }"}</TB>
      <span className="w-px h-5 bg-border mx-1" />
      <TB onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Horizontal rule">—</TB>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Version History Panel
// ─────────────────────────────────────────────────────────────────────────────

function VersionHistory({
  versions,
  currentVersion,
  spaceId,
  pageId,
  onRestore,
}: {
  versions: PageVersion[];
  currentVersion: number;
  spaceId: string;
  pageId: string;
  onRestore: () => void;
}) {
  const addToast = useToastStore((s) => s.addToast);
  const [restoring, setRestoring] = useState<number | null>(null);
  const [preview, setPreview] = useState<PageVersion | null>(null);

  const handleRestore = async (v: PageVersion) => {
    if (!window.confirm(`Restore to version ${v.version}? This will create a new version.`)) return;
    setRestoring(v.version);
    try {
      await api.post(`/api/v1/spaces/${spaceId}/pages/${pageId}/versions/${v.version}/restore`);
      addToast(`Restored to version ${v.version}`, "success");
      onRestore();
    } catch {
      addToast("Restore failed", "error");
    } finally {
      setRestoring(null);
    }
  };

  return (
    <div className="space-y-2">
      {versions.sort((a, b) => b.version - a.version).map((v) => (
        <div key={v.id} className={`rounded-lg border p-3 transition-colors ${
          v.version === currentVersion ? "border-primary/40 bg-primary/5" : "border-border bg-card/40"
        }`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`text-xs font-mono font-bold shrink-0 ${
                v.version === currentVersion ? "text-primary" : "text-muted-foreground"
              }`}>
                v{v.version}
                {v.version === currentVersion && <span className="ml-1 text-[10px] font-semibold text-primary">(current)</span>}
              </span>
              {v.message && <span className="text-xs text-muted-foreground truncate">{v.message}</span>}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[10px] text-muted-foreground">
                {new Date(v.created_at).toLocaleDateString()}
              </span>
              <button
                onClick={() => setPreview(preview?.id === v.id ? null : v)}
                className="h-6 px-1.5 rounded text-xs hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                title="Preview"
              >
                <Eye className="h-3 w-3" />
              </button>
              {v.version !== currentVersion && (
                <button
                  onClick={() => handleRestore(v)}
                  disabled={restoring === v.version}
                  className="h-6 px-2 rounded text-xs bg-muted hover:bg-primary hover:text-primary-foreground transition-colors flex items-center gap-1"
                  title="Restore this version"
                >
                  <RotateCcw className="h-3 w-3" />
                  {restoring === v.version ? "…" : "Restore"}
                </button>
              )}
            </div>
          </div>
          {preview?.id === v.id && (
            <div
              className="mt-3 rounded-md border border-border/50 bg-background p-3 prose prose-sm max-w-none text-xs max-h-48 overflow-y-auto"
              dangerouslySetInnerHTML={{ __html: v.body ?? "<em>No content</em>" }}
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main PageDetailPage
// ─────────────────────────────────────────────────────────────────────────────

export function PageDetailPage() {
  const { spaceKey, pageId } = useParams({ from: "/app/spaces/$spaceKey/page/$pageId" }) as {
    spaceKey: string;
    pageId: string;
  };
  const { selectedWorkspaceId } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);
  const navigate = useNavigate();

  const [space, setSpace] = useState<SpaceDetail | null>(null);
  const [page, setPage] = useState<PageData | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [allPages, setAllPages] = useState<{ id: string; title: string; parent_page_id: string | null }[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [editMode, setEditMode] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [saving, setSaving] = useState(false);

  // UI panels
  const [showHistory, setShowHistory] = useState(false);
  const [activeTab, setActiveTab] = useState<"comments" | "attachments">("comments");

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Start writing… type / for commands, @ to mention someone" }),
    ],
    content: "",
    editable: false,
  });

  const fetchData = useCallback(async () => {
    if (!selectedWorkspaceId || !spaceKey || !pageId) return;
    setLoading(true);
    try {
      const spaceRes = await api.get(
        `/api/v1/workspaces/${selectedWorkspaceId}/spaces/${encodeURIComponent(spaceKey)}`
      );
      const sp = spaceRes.data as SpaceDetail;
      setSpace(sp);

      const [pageRes, membersRes, pagesRes] = await Promise.all([
        api.get(`/api/v1/spaces/${sp.id}/pages/${pageId}`),
        api.get(`/api/v1/workspaces/${selectedWorkspaceId}/members`),
        api.get(`/api/v1/spaces/${sp.id}/pages`),
      ]);

      const pageData = pageRes.data;
      // API returns flat page + versions list
      const p: PageData = {
        ...pageData,
        versions: pageData.versions ?? [],
      };
      setPage(p);
      setEditTitle(p.title);
      setMembers(membersRes.data as Member[]);
      setAllPages(pagesRes.data as { id: string; title: string; parent_page_id: string | null }[]);

      if (editor && p.body) {
        editor.commands.setContent(p.body);
      }
    } catch (err: any) {
      addToast(err?.response?.data?.detail || "Failed to load page", "error");
    } finally {
      setLoading(false);
    }
  }, [selectedWorkspaceId, spaceKey, pageId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (editor && page?.body) {
      editor.commands.setContent(page.body);
    }
  }, [page?.body, editor]);

  useEffect(() => {
    if (editor) editor.setEditable(editMode);
  }, [editMode, editor]);

  const handleSave = async () => {
    if (!page || !space || !editor) return;
    setSaving(true);
    try {
      await api.patch(`/api/v1/spaces/${space.id}/pages/${pageId}`, {
        title: editTitle,
        slug: page.slug,
        body: editor.getHTML(),
      });
      setEditMode(false);
      fetchData();
      addToast("Page saved", "success");
    } catch (err: any) {
      addToast(err?.response?.data?.detail || "Save failed", "error");
    } finally {
      setSaving(false);
    }
  };

  // Build breadcrumb ancestors
  const breadcrumbs = (() => {
    if (!page || !allPages.length) return [];
    const crumbs: { id: string; title: string }[] = [];
    let current = allPages.find((p) => p.id === page.parent_page_id);
    while (current) {
      crumbs.unshift({ id: current.id, title: current.title });
      current = allPages.find((p) => p.id === current?.parent_page_id);
    }
    return crumbs;
  })();

  if (loading) return <div className="flex justify-center py-24"><Spinner /></div>;
  if (!page || !space) return <p className="text-center text-muted-foreground py-20">Page not found</p>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground flex-wrap">
        <Link to="/app/spaces" className="hover:text-foreground transition-colors">Spaces</Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <Link to="/app/spaces/$spaceKey" params={{ spaceKey }} className="hover:text-foreground transition-colors">
          {space.icon ?? "📚"} {space.name}
        </Link>
        {breadcrumbs.map((bc) => (
          <>
            <ChevronRight key={`arrow-${bc.id}`} className="h-3.5 w-3.5 shrink-0" />
            <Link
              key={bc.id}
              to="/app/spaces/$spaceKey/page/$pageId"
              params={{ spaceKey, pageId: bc.id }}
              className="hover:text-foreground transition-colors truncate max-w-[140px]"
            >
              {bc.title}
            </Link>
          </>
        ))}
        <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        <span className="text-foreground font-medium truncate max-w-[200px]">{page.title}</span>
      </div>

      {/* Page header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {editMode ? (
            <Input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="text-2xl font-bold h-auto py-2 px-3 border-0 border-b-2 border-primary bg-transparent rounded-none focus:ring-0"
              placeholder="Page title"
            />
          ) : (
            <h1 className="text-2xl font-bold">{page.title}</h1>
          )}

          {/* Meta */}
          <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs text-muted-foreground">
            <span className={`rounded-full px-2 py-0.5 font-medium ${
              page.status === "published"
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-muted text-muted-foreground"
            }`}>
              {page.status}
            </span>
            <span className="flex items-center gap-1">
              <History className="h-3 w-3" />
              Version {page.version}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Updated {new Date(page.updated_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {editMode ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => { setEditMode(false); editor?.commands.setContent(page.body ?? ""); }}>
                <X className="h-4 w-4 mr-1" /> Discard
              </Button>
              <Button size="sm" onClick={handleSave} disabled={saving}>
                <Check className="h-4 w-4 mr-1" /> {saving ? "Saving…" : "Save"}
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory((v) => !v)}
                className={`gap-1.5 ${showHistory ? "bg-muted" : ""}`}
              >
                <History className="h-4 w-4" />
                History
              </Button>
              <Button size="sm" onClick={() => setEditMode(true)} className="gap-1.5">
                <Edit3 className="h-4 w-4" />
                Edit
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Version history panel */}
      {showHistory && (
        <div className="rounded-xl border border-border bg-card/50 p-5">
          <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
            <History className="h-4 w-4 text-muted-foreground" />
            Version History
            <span className="ml-auto text-xs text-muted-foreground font-normal">
              {page.versions.length} version{page.versions.length !== 1 ? "s" : ""}
            </span>
          </h3>
          {page.versions.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">No version history yet</p>
          ) : (
            <VersionHistory
              versions={page.versions}
              currentVersion={page.version}
              spaceId={space.id}
              pageId={page.id}
              onRestore={() => { setShowHistory(false); fetchData(); }}
            />
          )}
        </div>
      )}

      {/* Editor */}
      <div className={`rounded-xl border overflow-hidden transition-all ${
        editMode ? "border-primary/40 shadow-md shadow-primary/5" : "border-border bg-card/40"
      }`}>
        {editMode && <EditorToolbar editor={editor} />}
        <div className="px-6 py-5">
          {editMode ? (
            <EditorContent
              editor={editor}
              className="prose prose-sm max-w-none dark:prose-invert [&_.ProseMirror]:min-h-[400px] [&_.ProseMirror]:outline-none [&_.ProseMirror_p.is-editor-empty:first-child::before]:content-[attr(data-placeholder)] [&_.ProseMirror_p.is-editor-empty:first-child::before]:text-muted-foreground [&_.ProseMirror_p.is-editor-empty:first-child::before]:float-left [&_.ProseMirror_p.is-editor-empty:first-child::before]:pointer-events-none"
            />
          ) : (
            page.body ? (
              <div
                className="prose prose-sm max-w-none dark:prose-invert"
                dangerouslySetInnerHTML={{ __html: page.body }}
              />
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <BookOpen className="h-10 w-10 text-muted-foreground/20 mb-3" />
                <p className="text-muted-foreground">This page is empty.</p>
                <button
                  onClick={() => setEditMode(true)}
                  className="mt-2 text-sm text-primary hover:underline"
                >
                  Start writing →
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Comments + Attachments tabs */}
      <div className="rounded-xl border border-border overflow-hidden">
        <div className="flex border-b border-border bg-muted/20">
          <button
            onClick={() => setActiveTab("comments")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${
              activeTab === "comments"
                ? "border-b-2 border-primary text-primary bg-primary/5"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <MessageSquare className="h-4 w-4" /> Comments
          </button>
          <button
            onClick={() => setActiveTab("attachments")}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${
              activeTab === "attachments"
                ? "border-b-2 border-primary text-primary bg-primary/5"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Paperclip className="h-4 w-4" /> Attachments
          </button>
          <button
            onClick={() => setActiveTab("traceability" as any)}
            className={`flex items-center gap-2 px-5 py-3 text-sm font-medium transition-colors ${
              (activeTab as string) === "traceability"
                ? "border-b-2 border-primary text-primary bg-primary/5"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <FileText className="h-4 w-4" /> Traceability
          </button>
        </div>
        <div className="p-5">
          {activeTab === "comments" ? (
            <CommentSection targetType="pages" targetId={page.id} />
          ) : (activeTab as string) === "traceability" ? (
            <PageIssueRefs pageId={page.id} />
          ) : (
            <AttachmentSection targetType="pages" targetId={page.id} />
          )}
        </div>
      </div>
    </div>
  );
}
