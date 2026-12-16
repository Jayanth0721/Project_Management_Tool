import { useEffect, useState } from "react";
import { ExternalLink, ChevronDown, ChevronRight, Search, Zap, BookOpen, RefreshCw } from "lucide-react";

// ── Types ────────────────────────────────────────────────────────────────────
interface OpenAPIPath {
  summary?: string;
  description?: string;
  operationId?: string;
  tags?: string[];
  parameters?: { name: string; in: string; required?: boolean; schema?: { type: string } }[];
  requestBody?: { content?: Record<string, { schema?: unknown }> };
  responses?: Record<string, { description: string }>;
}

interface OpenAPISpec {
  info: { title: string; version: string; description?: string };
  paths: Record<string, Record<string, OpenAPIPath>>;
  tags?: { name: string; description?: string }[];
}

const METHOD_COLORS: Record<string, string> = {
  get:    "bg-blue-100    text-blue-700    dark:bg-blue-900/30    dark:text-blue-400",
  post:   "bg-green-100   text-green-700   dark:bg-green-900/30   dark:text-green-400",
  put:    "bg-amber-100   text-amber-700   dark:bg-amber-900/30   dark:text-amber-400",
  patch:  "bg-orange-100  text-orange-700  dark:bg-orange-900/30  dark:text-orange-400",
  delete: "bg-red-100     text-red-700     dark:bg-red-900/30     dark:text-red-400",
};

// ── Endpoint row ─────────────────────────────────────────────────────────────
function EndpointRow({
  method, path, op,
}: { method: string; path: string; op: OpenAPIPath }) {
  const [open, setOpen] = useState(false);
  const params = op.parameters ?? [];
  const responses = op.responses ?? {};

  return (
    <div className="border border-border rounded-xl overflow-hidden transition-all">
      {/* Summary row */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted/40 transition-colors"
      >
        <span className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${METHOD_COLORS[method] ?? "bg-muted text-foreground"}`}>
          {method}
        </span>
        <code className="flex-1 text-sm font-mono text-foreground truncate">{path}</code>
        {op.summary && <span className="hidden text-xs text-muted-foreground md:block truncate max-w-xs">{op.summary}</span>}
        {open ? <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
      </button>

      {/* Expanded detail */}
      {open && (
        <div className="border-t border-border bg-muted/20 px-4 py-4 space-y-4 text-sm">
          {op.description && (
            <p className="text-muted-foreground">{op.description}</p>
          )}

          {params.length > 0 && (
            <div>
              <p className="mb-2 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Parameters</p>
              <div className="space-y-1">
                {params.map((p) => (
                  <div key={p.name} className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2">
                    <code className="text-xs font-mono font-semibold text-primary">{p.name}</code>
                    <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{p.in}</span>
                    {p.schema?.type && <span className="text-[10px] text-muted-foreground font-mono">{p.schema.type}</span>}
                    {p.required && <span className="ml-auto text-[10px] font-semibold text-destructive">required</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {Object.keys(responses).length > 0 && (
            <div>
              <p className="mb-2 font-semibold text-xs uppercase tracking-wider text-muted-foreground">Responses</p>
              <div className="space-y-1">
                {Object.entries(responses).map(([code, res]) => (
                  <div key={code} className="flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-2">
                    <span className={`rounded px-1.5 py-0.5 text-xs font-bold font-mono ${
                      code.startsWith("2") ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                      code.startsWith("4") ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                      "bg-muted text-muted-foreground"
                    }`}>{code}</span>
                    <span className="text-xs text-muted-foreground">{res.description}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {op.operationId && (
            <p className="text-[11px] text-muted-foreground/60 font-mono">operationId: {op.operationId}</p>
          )}
        </div>
      )}
    </div>
  );
}

// ── Tag section ──────────────────────────────────────────────────────────────
function TagSection({
  tag, endpoints,
}: { tag: string; endpoints: { method: string; path: string; op: OpenAPIPath }[] }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 px-5 py-4 hover:bg-muted/40 transition-colors"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
          <Zap className="h-3.5 w-3.5 text-primary" />
        </div>
        <span className="flex-1 text-left font-semibold capitalize">{tag}</span>
        <span className="text-xs text-muted-foreground">{endpoints.length} endpoints</span>
        {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
      </button>
      {open && (
        <div className="border-t border-border px-4 py-3 space-y-2">
          {endpoints.map(({ method, path, op }) => (
            <EndpointRow key={`${method}:${path}`} method={method} path={path} op={op} />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export function ApiDocsPage() {
  const [spec, setSpec] = useState<OpenAPISpec | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const fetchSpec = () => {
    setLoading(true);
    setError("");
    fetch("/api/openapi.json")
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => setSpec(data))
      .catch(() => setError("Could not load OpenAPI spec. Make sure the backend is running on port 8000."))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchSpec(); }, []);

  // Group endpoints by tag
  const grouped: Record<string, { method: string; path: string; op: OpenAPIPath }[]> = {};
  if (spec) {
    for (const [path, methods] of Object.entries(spec.paths)) {
      for (const [method, op] of Object.entries(methods)) {
        const tag = op.tags?.[0] ?? "general";
        if (!grouped[tag]) grouped[tag] = [];
        // Filter by search
        const matchesSearch =
          !search ||
          path.toLowerCase().includes(search.toLowerCase()) ||
          op.summary?.toLowerCase().includes(search.toLowerCase()) ||
          method.toLowerCase().includes(search.toLowerCase());
        if (matchesSearch) {
          grouped[tag].push({ method, path, op });
        }
      }
    }
  }

  const tagCount = Object.values(grouped).flat().length;

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-primary" />
            API Reference
          </h1>
          {spec && (
            <p className="text-sm text-muted-foreground mt-1">
              {spec.info.title} · v{spec.info.version}
              {spec.info.description && ` · ${spec.info.description}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={fetchSpec}
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
          <a
            href="/api/openapi.json"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Raw JSON
          </a>
          <a
            href="/docs"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Swagger UI
          </a>
        </div>
      </div>

      {/* Search */}
      {spec && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search endpoints, paths, or methods…"
            className="h-10 w-full rounded-xl border border-border bg-card pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          {search && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
              {tagCount} result{tagCount !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      )}

      {/* Loading / Error / Spec */}
      {loading && (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <RefreshCw className="h-5 w-5 animate-spin mr-2" /> Loading OpenAPI spec…
        </div>
      )}
      {error && (
        <div className="rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-5">
          <p className="text-sm font-medium text-destructive">{error}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            The FastAPI backend exposes its spec at <code className="font-mono">/openapi.json</code>. Make sure the backend dev server is running.
          </p>
        </div>
      )}

      {spec && !loading && (
        <div className="space-y-4">
          {Object.entries(grouped)
            .filter(([, endpoints]) => endpoints.length > 0)
            .map(([tag, endpoints]) => (
              <TagSection key={tag} tag={tag} endpoints={endpoints} />
            ))}
          {tagCount === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No endpoints match your search.</p>
          )}
        </div>
      )}
    </div>
  );
}
