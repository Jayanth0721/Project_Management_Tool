import { useEffect, useState } from "react";
import { Link, useMatchRoute, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard, Briefcase, FileText, Search,
  LogOut, BookOpen, Puzzle,
  ChevronDown, User, Lock, Palette, Building2, BellDot,
  Menu, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import api from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { useAuthStore } from "@/stores/authStore";

interface SidebarLinkProps {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  badge?: number;
  exact?: boolean;
  indent?: boolean;
  collapsed?: boolean;
}

function SidebarLink({ to, icon: Icon, label, badge, exact, indent, collapsed }: SidebarLinkProps) {
  const matchRoute = useMatchRoute();
  const isActive = matchRoute({ to, fuzzy: !exact });

  return (
    <Link
      to={to}
      title={collapsed ? label : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
        indent && !collapsed && "pl-8",
        collapsed && "justify-center px-2",
        isActive
          ? "bg-primary/10 text-primary shadow-sm"
          : "text-neutral-400 hover:bg-muted/60 hover:text-neutral-600 dark:hover:text-neutral-300",
      )}
    >
      {isActive && !collapsed && (
        <span className="absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
      )}
      {isActive && collapsed && (
        <span className="absolute left-0 top-1/2 h-4 w-1 -translate-y-1/2 rounded-r-full bg-primary" />
      )}
      <Icon className={cn("h-4 w-4 shrink-0 transition-all duration-200", isActive ? "text-primary" : "text-neutral-400 group-hover:text-neutral-600 dark:group-hover:text-neutral-300")} />
      {!collapsed && <span className="flex-1 truncate">{label}</span>}
      {!collapsed && badge != null && badge > 0 && (
        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">{badge}</span>
      )}
      {collapsed && badge != null && badge > 0 && (
        <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" />
      )}
    </Link>
  );
}

const mainLinks = [
  { to: "/app",          icon: LayoutDashboard, label: "Dashboard", exact: true },
  { to: "/app/projects", icon: Briefcase,       label: "Projects"               },
  { to: "/app/spaces",   icon: FileText,         label: "Spaces"                 },
  { to: "/app/search",   icon: Search,           label: "Search"                 },
];

const settingsLinks = [
  { to: "/app/settings/profile",       icon: User,      label: "Profile"       },
  { to: "/app/settings/security",      icon: Lock,      label: "Security"      },
  { to: "/app/settings/appearance",    icon: Palette,   label: "Appearance"    },
  { to: "/app/settings/notifications", icon: BellDot,   label: "Notifications" },
  { to: "/app/settings/workspace",     icon: Building2, label: "Workspace"     },
];

export function Sidebar() {
  const [unread, setUnread] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const { logout } = useAuth();
  const navigate = useNavigate();
  const matchRoute = useMatchRoute();
  const fullName = useAuthStore((s) => s.fullName);
  const email = useAuthStore((s) => s.email);

  const onSettings = settingsLinks.some(
    (l) => !!matchRoute({ to: l.to, fuzzy: false })
  );

  useEffect(() => {
    if (onSettings) setSettingsOpen(true);
  }, [onSettings]);

  useEffect(() => {
    api.get("/api/v1/notifications").then((r) => {
      setUnread(r.data?.unread_count ?? 0);
    }).catch(() => {});
  }, []);

  const initials = (fullName || email || "?")
    .split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <aside
      className={cn(
        "flex flex-col border-r bg-card transition-all duration-300 ease-in-out",
        collapsed ? "w-14" : "w-56"
      )}
    >
      {/* Logo + Hamburger */}
      <div className={cn(
        "flex h-14 items-center border-b",
        collapsed ? "justify-center px-2" : "gap-2.5 px-4"
      )}>
        {!collapsed && (
          <>
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 shadow-md shadow-emerald-500/25">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current text-white">
                <path d="M17 8C8 10 5.9 16.17 3.82 21.34L5.71 22l1-2.3A4.49 4.49 0 0 0 8 20C19 20 22 3 22 3c-1 2-8 2-8 2S9 5 6 9c-1 1.39-1.9 2.92-2.33 4.5" />
              </svg>
            </div>
            <span className="flex-1 font-bold text-base tracking-tight">Bloomcraft</span>
          </>
        )}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={cn(
            "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            collapsed && "mx-auto"
          )}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Main nav */}
      <nav className={cn("flex-1 space-y-0.5 overflow-y-auto overflow-x-hidden p-2")}>
        {mainLinks.map((link) => (
          <SidebarLink key={link.to} collapsed={collapsed} {...link} />
        ))}

        <div className="my-2 border-t border-dashed border-muted/60" />
        <SidebarLink collapsed={collapsed} to="/app/plugins" icon={Puzzle} label="Plugins" />
      </nav>

      {/* Bottom section */}
      <div className="border-t p-2 space-y-0.5">
        <SidebarLink collapsed={collapsed} to="/app/about" icon={BookOpen} label="About" />

        {/* Settings accordion — icon-only when collapsed */}
        {collapsed ? (
          // Collapsed: just show settings icon linking directly to profile
          <Link
            to="/app/settings/profile"
            title="Settings"
            className={cn(
              "flex justify-center items-center rounded-lg px-2 py-2 text-sm font-medium transition-colors",
              onSettings
                ? "bg-primary/10 text-primary"
                : "text-neutral-400 hover:bg-muted/60 hover:text-neutral-600"
            )}
          >
            <div className={cn(
              "flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold",
              onSettings ? "bg-primary text-primary-foreground" : "bg-muted-foreground/40 text-muted-foreground"
            )}>
              {initials}
            </div>
          </Link>
        ) : (
          <>
            <button
              onClick={() => setSettingsOpen((o) => !o)}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                onSettings
                  ? "bg-primary/10 text-primary"
                  : "text-neutral-400 hover:bg-muted/60 hover:text-neutral-600 dark:hover:text-neutral-300",
              )}
            >
              <div className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold leading-none",
                onSettings ? "bg-primary text-primary-foreground" : "bg-muted-foreground/40 text-muted-foreground",
              )}>
                {initials}
              </div>
              <span className="flex-1 text-left">Settings</span>
              <ChevronDown
                className={cn("h-3.5 w-3.5 transition-transform duration-200", settingsOpen && "rotate-180")}
              />
            </button>

            {settingsOpen && (
              <div className="mt-0.5 space-y-0.5">
                {settingsLinks.map((link) => (
                  <SidebarLink
                    key={link.to}
                    indent
                    collapsed={false}
                    {...link}
                    badge={link.label === "Notifications" ? unread : undefined}
                  />
                ))}
              </div>
            )}
          </>
        )}

        {/* Logout */}
        <button
          onClick={() => { logout(); navigate({ to: "/login" }); }}
          title={collapsed ? "Log out" : undefined}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-all duration-200 hover:bg-muted/60 hover:text-destructive",
            collapsed && "justify-center px-2"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Log out</span>}
        </button>
      </div>
    </aside>
  );
}
