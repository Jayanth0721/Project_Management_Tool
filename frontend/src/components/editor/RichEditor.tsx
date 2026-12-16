/**
 * RichEditor.tsx
 *
 * Fully-featured Bloomcraft-style TipTap editor with:
 *  - Slash command palette  (/table, /code, /h1, /quote, /status, /embed, /divider …)
 *  - Table support (insert, add/remove rows+cols, delete)
 *  - Status badge node  (TODO · IN PROGRESS · DONE · BLOCKED · REVIEW)
 *  - URL embed node  (renders as a link-preview card)
 *  - Page export  (copy Markdown or open print dialog for PDF)
 *  - Full formatting toolbar
 */

import { useCallback, useEffect, useState } from "react";
import { useEditor, EditorContent, Node, mergeAttributes, ReactNodeViewRenderer, NodeViewWrapper } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import TableRow from "@tiptap/extension-table-row";
import TableHeader from "@tiptap/extension-table-header";
import TableCell from "@tiptap/extension-table-cell";
import Link from "@tiptap/extension-link";
import {
  Bold, Italic, Strikethrough, Code, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code2, Minus, Link2, Table2, FileDown, Download,
} from "lucide-react";

// ─────────────────────────────────────────────────────────────────────────────
// Status Badge — custom inline node
// ─────────────────────────────────────────────────────────────────────────────

const STATUS_STYLES: Record<string, string> = {
  "TODO":        "bg-slate-500/20 text-slate-300 border-slate-500/30",
  "IN PROGRESS": "bg-blue-500/20 text-blue-300 border-blue-500/30",
  "DONE":        "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  "BLOCKED":     "bg-red-500/20 text-red-300 border-red-500/30",
  "REVIEW":      "bg-violet-500/20 text-violet-300 border-violet-500/30",
};

function StatusBadgeView({ node }: { node: any }) {
  const label = node.attrs.label as string;
  return (
    <NodeViewWrapper as="span" className="inline">
      <span
        contentEditable={false}
        className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide select-none cursor-default mx-0.5 ${
          STATUS_STYLES[label] ?? "bg-muted text-muted-foreground border-border"
        }`}
      >
        {label}
      </span>
    </NodeViewWrapper>
  );
}

const StatusBadgeNode = Node.create({
  name: "statusBadge",
  group: "inline",
  inline: true,
  atom: true,
  addAttributes() {
    return { label: { default: "TODO" } };
  },
  parseHTML() {
    return [{ tag: "span[data-status-badge]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { "data-status-badge": "" }), HTMLAttributes.label];
  },
  addNodeView() {
    return ReactNodeViewRenderer(StatusBadgeView);
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Embed node — URL preview card
// ─────────────────────────────────────────────────────────────────────────────

function EmbedView({ node }: { node: any }) {
  const url = node.attrs.url as string;
  let hostname = "";
  try { hostname = new URL(url).hostname; } catch { /* ignore */ }
  return (
    <NodeViewWrapper>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        contentEditable={false}
        className="my-2 flex items-center gap-3 rounded-xl border border-border bg-card/60 px-4 py-3 no-underline hover:border-primary/30 hover:bg-primary/5 transition-colors"
      >
        <Link2 className="h-4 w-4 text-muted-foreground shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{hostname || url}</p>
          <p className="text-xs text-muted-foreground truncate">{url}</p>
        </div>
      </a>
    </NodeViewWrapper>
  );
}

const EmbedNode = Node.create({
  name: "embed",
  group: "block",
  atom: true,
  addAttributes() {
    return { url: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "div[data-embed]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["div", mergeAttributes(HTMLAttributes, { "data-embed": "" })];
  },
  addNodeView() {
    return ReactNodeViewRenderer(EmbedView);
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Slash command palette
// ─────────────────────────────────────────────────────────────────────────────

interface SlashCommand {
  id: string;
  icon: string;
  label: string;
  description: string;
  keywords: string[];
  action: (editor: any) => void;
}

function buildSlashCommands(onEmbed: () => void): SlashCommand[] {
  return [
    { id: "h1", icon: "H1", label: "Heading 1", description: "Large section heading", keywords: ["heading", "h1", "title"], action: (e) => e.chain().focus().toggleHeading({ level: 1 }).run() },
    { id: "h2", icon: "H2", label: "Heading 2", description: "Medium section heading", keywords: ["heading", "h2", "subtitle"], action: (e) => e.chain().focus().toggleHeading({ level: 2 }).run() },
    { id: "h3", icon: "H3", label: "Heading 3", description: "Small section heading", keywords: ["heading", "h3"], action: (e) => e.chain().focus().toggleHeading({ level: 3 }).run() },
    { id: "bullet", icon: "•", label: "Bullet List", description: "Unordered list", keywords: ["bullet", "list", "ul"], action: (e) => e.chain().focus().toggleBulletList().run() },
    { id: "numbered", icon: "1.", label: "Numbered List", description: "Ordered list", keywords: ["numbered", "ordered", "ol"], action: (e) => e.chain().focus().toggleOrderedList().run() },
    { id: "quote", icon: "❝", label: "Blockquote", description: "Pull quote or callout", keywords: ["quote", "blockquote", "callout"], action: (e) => e.chain().focus().toggleBlockquote().run() },
    { id: "code", icon: "<>", label: "Code Block", description: "Monospace code block", keywords: ["code", "block", "pre"], action: (e) => e.chain().focus().toggleCodeBlock().run() },
    { id: "table", icon: "▦", label: "Table", description: "3×3 table — add rows/cols freely", keywords: ["table", "grid"], action: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { id: "divider", icon: "—", label: "Divider", description: "Horizontal rule", keywords: ["divider", "hr", "rule", "line"], action: (e) => e.chain().focus().setHorizontalRule().run() },
    { id: "status_todo", icon: "🔵", label: "Status: TODO", description: "Insert a TODO status badge", keywords: ["status", "todo", "badge"], action: (e) => e.chain().focus().insertContent({ type: "statusBadge", attrs: { label: "TODO" } }).run() },
    { id: "status_inprogress", icon: "🟡", label: "Status: IN PROGRESS", description: "In progress badge", keywords: ["status", "progress", "badge"], action: (e) => e.chain().focus().insertContent({ type: "statusBadge", attrs: { label: "IN PROGRESS" } }).run() },
    { id: "status_done", icon: "🟢", label: "Status: DONE", description: "Done badge", keywords: ["status", "done", "complete", "badge"], action: (e) => e.chain().focus().insertContent({ type: "statusBadge", attrs: { label: "DONE" } }).run() },
    { id: "status_blocked", icon: "🔴", label: "Status: BLOCKED", description: "Blocked badge", keywords: ["status", "blocked", "badge"], action: (e) => e.chain().focus().insertContent({ type: "statusBadge", attrs: { label: "BLOCKED" } }).run() },
    { id: "status_review", icon: "🟣", label: "Status: REVIEW", description: "In review badge", keywords: ["status", "review", "badge"], action: (e) => e.chain().focus().insertContent({ type: "statusBadge", attrs: { label: "REVIEW" } }).run() },
    { id: "embed", icon: "🔗", label: "Embed URL", description: "Embed a link as a card", keywords: ["embed", "link", "url", "card"], action: () => onEmbed() },
  ];
}

function SlashPalette({
  query, commands, onSelect, onClose,
}: { query: string; commands: SlashCommand[]; onSelect: (cmd: SlashCommand) => void; onClose: () => void }) {
  const [active, setActive] = useState(0);
  const q = query.toLowerCase();
  const filtered = commands.filter((c) =>
    c.label.toLowerCase().includes(q) || c.keywords.some((k) => k.includes(q))
  );

  useEffect(() => { setActive(0); }, [query]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setActive((v) => Math.min(v + 1, filtered.length - 1)); }
      if (e.key === "ArrowUp")   { e.preventDefault(); setActive((v) => Math.max(v - 1, 0)); }
      if (e.key === "Enter")     { e.preventDefault(); if (filtered[active]) onSelect(filtered[active]); }
      if (e.key === "Escape")    { e.preventDefault(); onClose(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [active, filtered, onSelect, onClose]);

  if (filtered.length === 0) return null;

  return (
    <div className="absolute z-50 mt-1 w-72 rounded-xl border border-border bg-popover shadow-xl overflow-hidden">
      <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground border-b border-border">Commands</p>
      <div className="max-h-64 overflow-y-auto py-1">
        {filtered.map((cmd, i) => (
          <button
            key={cmd.id}
            onMouseDown={(e) => { e.preventDefault(); onSelect(cmd); }}
            className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${i === active ? "bg-primary/10 text-foreground" : "hover:bg-muted/50"}`}
          >
            <span className="h-7 w-7 rounded-lg border border-border flex items-center justify-center text-xs font-mono shrink-0 bg-background">{cmd.icon}</span>
            <div className="min-w-0">
              <p className="text-sm font-medium">{cmd.label}</p>
              <p className="text-xs text-muted-foreground">{cmd.description}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Toolbar button
// ─────────────────────────────────────────────────────────────────────────────

function TB({ active, onClick, title, children, danger }: { active?: boolean; onClick: () => void; title?: string; children: React.ReactNode; danger?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => { e.preventDefault(); onClick(); }}
      title={title}
      className={`h-7 min-w-[28px] px-1.5 rounded flex items-center justify-center text-xs font-medium transition-colors ${
        active ? "bg-primary text-primary-foreground" :
        danger ? "hover:bg-red-500/10 hover:text-red-400 text-muted-foreground" :
        "hover:bg-muted text-foreground/70 hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Editor Toolbar
// ─────────────────────────────────────────────────────────────────────────────

function EditorToolbar({ editor, onExportMd, onExportPdf }: {
  editor: ReturnType<typeof useEditor> | null;
  onExportMd: () => void;
  onExportPdf: () => void;
}) {
  const [showExport, setShowExport] = useState(false);
  if (!editor) return null;

  const addLink = () => {
    const url = window.prompt("Enter URL:");
    if (url) editor.chain().focus().setLink({ href: url }).run();
  };

  return (
    <div className="flex flex-wrap items-center gap-0.5 border-b border-border px-3 py-1.5 bg-muted/30">
      <TB active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()} title="Bold"><Bold className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()} title="Italic"><Italic className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()} title="Strikethrough"><Strikethrough className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("code")} onClick={() => editor.chain().focus().toggleCode().run()} title="Inline code"><Code className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("link")} onClick={addLink} title="Add link"><Link2 className="h-3.5 w-3.5" /></TB>
      <span className="w-px h-5 bg-border mx-1" />
      <TB active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} title="H1"><Heading1 className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} title="H2"><Heading2 className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} title="H3"><Heading3 className="h-3.5 w-3.5" /></TB>
      <span className="w-px h-5 bg-border mx-1" />
      <TB active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bullet list"><List className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list"><ListOrdered className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote"><Quote className="h-3.5 w-3.5" /></TB>
      <TB active={editor.isActive("codeBlock")} onClick={() => editor.chain().focus().toggleCodeBlock().run()} title="Code block"><Code2 className="h-3.5 w-3.5" /></TB>
      <TB onClick={() => editor.chain().focus().setHorizontalRule().run()} title="Divider"><Minus className="h-3.5 w-3.5" /></TB>
      <span className="w-px h-5 bg-border mx-1" />
      <TB onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert table"><Table2 className="h-3.5 w-3.5" /></TB>

      {/* Table controls — visible when cursor is inside a table */}
      {editor.isActive("table") && (
        <>
          <span className="w-px h-5 bg-border mx-1" />
          <TB onClick={() => editor.chain().focus().addRowAfter().run()} title="Add row">+Row</TB>
          <TB onClick={() => editor.chain().focus().addColumnAfter().run()} title="Add col">+Col</TB>
          <TB onClick={() => editor.chain().focus().deleteRow().run()} title="Delete row" danger>-Row</TB>
          <TB onClick={() => editor.chain().focus().deleteColumn().run()} title="Delete col" danger>-Col</TB>
          <TB onClick={() => editor.chain().focus().deleteTable().run()} title="Delete table" danger>Del</TB>
          <TB onClick={() => editor.chain().focus().toggleHeaderRow().run()} title="Toggle header">Hdr</TB>
        </>
      )}

      <div className="flex-1" />

      {/* Export menu */}
      <div className="relative">
        <TB onClick={() => setShowExport((v) => !v)} title="Export page"><FileDown className="h-3.5 w-3.5" /></TB>
        {showExport && (
          <div className="absolute right-0 top-8 z-50 w-48 rounded-xl border border-border bg-popover shadow-lg overflow-hidden">
            <button onMouseDown={(e) => { e.preventDefault(); onExportMd(); setShowExport(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted/60">
              <Download className="h-3.5 w-3.5" /> Copy as Markdown
            </button>
            <button onMouseDown={(e) => { e.preventDefault(); onExportPdf(); setShowExport(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted/60">
              <FileDown className="h-3.5 w-3.5" /> Export to PDF
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Public component
// ─────────────────────────────────────────────────────────────────────────────

export interface RichEditorProps {
  content: string;
  editable?: boolean;
  placeholder?: string;
  onChange?: (html: string) => void;
  className?: string;
}

export function RichEditor({ content, editable = true, placeholder, onChange, className }: RichEditorProps) {
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashQuery, setSlashQuery] = useState("");
  const [showEmbedInput, setShowEmbedInput] = useState(false);
  const [embedUrl, setEmbedUrl] = useState("");

  const openEmbed = useCallback(() => { setSlashOpen(false); setShowEmbedInput(true); }, []);
  const slashCommands = buildSlashCommands(openEmbed);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: placeholder ?? "Write something… type / for commands" }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
      Link.configure({ openOnClick: false, HTMLAttributes: { class: "text-primary underline underline-offset-2" } }),
      StatusBadgeNode,
      EmbedNode,
    ],
    content,
    editable,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getHTML());
      // Slash command detection
      const { $from } = editor.state.selection;
      const lineText = $from.parent.textContent.slice(0, $from.parentOffset);
      const slashIdx = lineText.lastIndexOf("/");
      if (slashIdx !== -1) {
        const query = lineText.slice(slashIdx + 1);
        if (!query.includes(" ")) { setSlashQuery(query); setSlashOpen(true); return; }
      }
      setSlashOpen(false);
    },
  });

  useEffect(() => {
    if (editor && content !== undefined) editor.commands.setContent(content || "<p></p>", { emitUpdate: false });
  }, [content]);

  useEffect(() => { if (editor) editor.setEditable(editable); }, [editable, editor]);

  const handleSlashSelect = useCallback((cmd: SlashCommand) => {
    if (!editor) return;
    setSlashOpen(false);
    const { from } = editor.state.selection;
    const parentOffset = editor.state.selection.$from.parentOffset;
    const lineText = editor.state.selection.$from.parent.textContent;
    const slashIdx = lineText.lastIndexOf("/");
    const deleteFrom = from - parentOffset + slashIdx;
    editor.chain().focus().deleteRange({ from: deleteFrom, to: from }).run();
    cmd.action(editor);
    setSlashQuery("");
  }, [editor]);

  const handleInsertEmbed = () => {
    if (!editor || !embedUrl.trim()) return;
    editor.chain().focus().insertContent({ type: "embed", attrs: { url: embedUrl.trim() } }).run();
    setShowEmbedInput(false);
    setEmbedUrl("");
  };

  const handleExportMd = () => {
    if (!editor) return;
    const html = editor.getHTML();
    const md = html
      .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n")
      .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n")
      .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n")
      .replace(/<strong>(.*?)<\/strong>/gi, "**$1**")
      .replace(/<em>(.*?)<\/em>/gi, "_$1_")
      .replace(/<code[^>]*>(.*?)<\/code>/gi, "`$1`")
      .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
      .replace(/<p[^>]*>(.*?)<\/p>/gi, "$1\n\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ");
    navigator.clipboard.writeText(md.trim());
  };

  const handleExportPdf = () => {
    if (!editor) return;
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><title>Export</title><style>
      body{font-family:Georgia,serif;max-width:800px;margin:40px auto;color:#111;line-height:1.7}
      table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px 10px}
      th{background:#f5f5f5;font-weight:600}code{background:#f3f4f6;padding:2px 4px;border-radius:3px;font-family:monospace}
      pre{background:#f3f4f6;padding:12px;border-radius:6px;overflow:auto}
      blockquote{border-left:3px solid #6366f1;margin:0;padding-left:16px;color:#555}
      h1,h2,h3{font-weight:700}a{color:#6366f1}
    </style></head><body>${editor.getHTML()}</body></html>`);
    win.document.close();
    win.print();
  };

  return (
    <div className={`relative ${className ?? ""}`}>
      {editable && <EditorToolbar editor={editor} onExportMd={handleExportMd} onExportPdf={handleExportPdf} />}

      {/* Embed URL bar */}
      {showEmbedInput && (
        <div className="flex items-center gap-2 border-b border-border px-3 py-2 bg-muted/20">
          <Link2 className="h-4 w-4 text-muted-foreground shrink-0" />
          <input autoFocus value={embedUrl} onChange={(e) => setEmbedUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleInsertEmbed(); if (e.key === "Escape") { setShowEmbedInput(false); setEmbedUrl(""); } }}
            placeholder="Paste a URL and press Enter…"
            className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
          <button onClick={handleInsertEmbed} className="text-xs text-primary font-medium hover:underline">Embed</button>
          <button onClick={() => { setShowEmbedInput(false); setEmbedUrl(""); }} className="text-xs text-muted-foreground hover:text-foreground">Cancel</button>
        </div>
      )}

      {/* Editor */}
      <div className="relative px-6 py-5">
        <EditorContent
          editor={editor}
          className="prose prose-sm max-w-none dark:prose-invert [&_.ProseMirror]:min-h-[200px] [&_.ProseMirror]:outline-none [&_table]:w-full [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-1.5 [&_th]:border [&_th]:border-border [&_th]:px-3 [&_th]:py-1.5 [&_th]:bg-muted/40 [&_th]:font-semibold [&_.selectedCell]:bg-primary/10"
        />
        {editable && slashOpen && (
          <SlashPalette
            query={slashQuery}
            commands={slashCommands}
            onSelect={handleSlashSelect}
            onClose={() => setSlashOpen(false)}
          />
        )}
      </div>

      {editable && (
        <p className="px-6 pb-2 text-[10px] text-muted-foreground/40">
          Type <kbd className="font-mono bg-muted px-1 py-0.5 rounded text-[9px]">/</kbd> to open commands
        </p>
      )}
    </div>
  );
}
