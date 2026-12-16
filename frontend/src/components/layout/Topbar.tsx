import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useThemeStore, type Theme } from "@/stores/themeStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useToastStore } from "@/stores/toastStore";
import { Avatar } from "@/components/ui/Avatar";
import { Modal } from "@/components/ui/Modal";
import { Link } from "@tanstack/react-router";
import { Sun, Moon, ChevronDown, Keyboard, Bell, UserPlus, Check, CheckCheck } from "lucide-react";
import api from "@/lib/api";

// ── Keyboard shortcut groups ─────────────────────────────────────────────────
const SHORTCUT_GROUPS = [
  {
    group: "Navigation",
    shortcuts: [
      { keys: ["G", "D"], label: "Go to Dashboard" },
      { keys: ["G", "P"], label: "Go to Projects" },
      { keys: ["G", "S"], label: "Go to Spaces" },
      { keys: ["G", "N"], label: "Go to Notifications" },
      { keys: ["G", ","], label: "Go to Settings" },
    ],
  },
  {
    group: "Search & Actions",
    shortcuts: [
      { keys: ["⌘", "K"], label: "Open search" },
      { keys: ["⌘", "N"], label: "Create new issue" },
      { keys: ["⌘", "/"], label: "Open keyboard shortcuts" },
      { keys: ["⌘", "B"], label: "Toggle sidebar" },
    ],
  },
  {
    group: "Issue Board",
    shortcuts: [
      { keys: ["F"], label: "Open filters" },
      { keys: ["E"], label: "Edit selected issue" },
      { keys: ["Delete"], label: "Delete selected issue" },
      { keys: ["Enter"], label: "Open issue detail" },
    ],
  },
  {
    group: "Page Editor",
    shortcuts: [
      { keys: ["⌘", "B"], label: "Bold" },
      { keys: ["⌘", "I"], label: "Italic" },
      { keys: ["⌘", "U"], label: "Underline" },
      { keys: ["⌘", "Z"], label: "Undo" },
      { keys: ["⌘", "S"], label: "Save page" },
    ],
  },
];

function Kbd({ children }: { children: string }) {
  return (
    <kbd className="inline-flex items-center justify-center rounded-md border border-border bg-muted px-2 py-0.5 text-xs font-mono font-semibold text-foreground shadow-sm min-w-[24px]">
      {children}
    </kbd>
  );
}

function ShortcutsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onOpenChange={onClose} title="Keyboard Shortcuts" size="lg">
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 pt-1">
        {SHORTCUT_GROUPS.map((group) => (
          <div key={group.group}>
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {group.group}
            </h3>
            <div className="space-y-2">
              {group.shortcuts.map((s) => (
                <div key={s.label} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{s.label}</span>
                  <div className="flex items-center gap-1">
                    {s.keys.map((k, i) => (
                      <span key={i} className="flex items-center gap-1">
                        <Kbd>{k}</Kbd>
                        {i < s.keys.length - 1 && (
                          <span className="text-xs text-muted-foreground">+</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  );
}

export function Topbar() {
  const { fullName } = useAuth();
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const { selectedWorkspaceId, selectedWorkspaceName, setWorkspace } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);
  const [workspaces, setWorkspaces] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  // ── Notifications state ────────────────────────────────────────────────────
  interface NotifItem { id: string; kind: string; payload: string | null; read_at: string | null; created_at: string; }
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState<{ items: NotifItem[]; unread_count: number }>({ items: [], unread_count: 0 });
  const notifRef = useRef<HTMLDivElement>(null);

  const fetchNotifs = () => {
    api.get("/api/v1/notifications").then((r) => setNotifs(r.data)).catch(() => {});
  };

  useEffect(fetchNotifs, [selectedWorkspaceId]);

  // Close notification popover on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const markRead = async (id: string) => {
    await api.post(`/api/v1/notifications/${id}/read`).catch(() => {});
    fetchNotifs();
  };

  const markAll = async () => {
    await api.post("/api/v1/notifications/read-all").catch(() => {});
    fetchNotifs();
  };

  function timeAgo(iso: string) {
    const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
    if (m < 1) return "just now";
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  useEffect(() => {
    if (selectedWorkspaceId) {
      setWorkspaces([]);
      return;
    }
    api.get("/api/v1/workspaces").then((r) => {
      const list = r.data as { id: string; name: string }[];
      setWorkspaces(list);
      const first = list[0];
      if (first) {
        setWorkspace(first.id, first.name);
      }
    }).catch(() => addToast("Could not load workspaces", "error"));
  }, []);

  // Global ⌘+/ shortcut to open shortcuts modal
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "/") {
        e.preventDefault();
        setShortcutsOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === "light" ? "dark" : "light";
    setTheme(next);
  };

  const iconMap = { light: Sun, dark: Moon };
  const ThemeIcon = iconMap[theme];

  return (
    <>
      <header className="flex h-14 items-center justify-between border-b bg-card/80 backdrop-blur-sm px-6">
        <div className="flex items-center gap-4">
          {selectedWorkspaceName && (
            <div className="relative">
              <button
                onClick={() => setOpen(!open)}
                className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
              >
                <span>{selectedWorkspaceName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              {open && workspaces.length > 1 && (
                <div className="absolute left-0 top-full mt-1 w-48 rounded-lg border bg-popover p-1 shadow-lg z-50">
                  {workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      onClick={() => { setWorkspace(ws.id, ws.name); setOpen(false); }}
                      className={`w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                        ws.id === selectedWorkspaceId
                          ? "bg-primary/10 text-primary font-medium"
                          : "text-popover-foreground hover:bg-muted"
                      }`}
                    >
                      {ws.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          <span className="text-sm text-muted-foreground">
            Welcome back, <span className="font-medium text-foreground">{fullName || "User"}</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* Keyboard shortcuts */}
          <button
            onClick={() => setShortcutsOpen(true)}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Keyboard shortcuts (⌘/)"
          >
            <Keyboard className="h-4 w-4" />
          </button>

          {/* Invite shortcut */}
          <Link
            to="/app/settings/workspace"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title="Invite members"
          >
            <UserPlus className="h-4 w-4" />
          </Link>

          {/* Notification bell */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => { setNotifOpen((o) => !o); if (!notifOpen) fetchNotifs(); }}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {notifs.unread_count > 0 && (
                <span className="absolute right-1 top-1 flex h-2 w-2 items-center justify-center rounded-full bg-red-500" />
              )}
            </button>

            {/* Dropdown */}
            {notifOpen && (
              <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border bg-popover shadow-xl z-50 overflow-hidden">
                <div className="flex items-center justify-between border-b px-4 py-3">
                  <span className="text-sm font-semibold">Notifications</span>
                  {notifs.unread_count > 0 && (
                    <button onClick={markAll} className="flex items-center gap-1 text-xs text-primary hover:underline">
                      <CheckCheck className="h-3 w-3" /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto">
                  {notifs.items.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-10 text-center">
                      <Bell className="h-8 w-8 text-muted-foreground/30 mb-2" />
                      <p className="text-sm text-muted-foreground">No notifications yet</p>
                    </div>
                  ) : (
                    notifs.items.slice(0, 10).map((n) => (
                      <div
                        key={n.id}
                        className={`flex items-start gap-3 px-4 py-3 border-b last:border-0 transition-colors ${
                          n.read_at ? "opacity-60" : "bg-primary/5"
                        }`}
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold capitalize text-foreground">{n.kind}</p>
                          <p className="text-xs text-muted-foreground truncate mt-0.5">{n.payload || "No details"}</p>
                          <p className="text-[11px] text-muted-foreground/60 mt-1">{timeAgo(n.created_at)}</p>
                        </div>
                        {!n.read_at && (
                          <button
                            onClick={() => markRead(n.id)}
                            className="shrink-0 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                            title="Mark as read"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            title={`Theme: ${theme}`}
          >
            <ThemeIcon className="h-4 w-4" />
          </button>

          <Avatar name={fullName || "User"} />
        </div>
      </header>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </>
  );
}
