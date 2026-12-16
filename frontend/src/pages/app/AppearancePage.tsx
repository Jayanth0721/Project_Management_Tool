import { useThemeStore, type Theme } from "@/stores/themeStore";
import { Sun, Moon, Calendar, Layout, Columns } from "lucide-react";
import { create } from "zustand";

// ── Local store for appearance prefs (persisted) ────────────────────────────
interface AppearanceState {
  dateFormat: "relative" | "absolute" | "iso";
  language: "en" | "es" | "fr" | "de" | "ja";
  defaultView: "board" | "backlog" | "gantt";
  sidebarCollapsed: boolean;
  setDateFormat: (f: AppearanceState["dateFormat"]) => void;
  setLanguage: (l: AppearanceState["language"]) => void;
  setDefaultView: (v: AppearanceState["defaultView"]) => void;
  setSidebarCollapsed: (c: boolean) => void;
}

const getStored = <T,>(key: string, fallback: T): T => {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch { return fallback; }
};

export const useAppearanceStore = create<AppearanceState>((set) => ({
  dateFormat: getStored("Bloomcraft_date_format", "relative"),
  language: getStored("Bloomcraft_language", "en"),
  defaultView: getStored("Bloomcraft_default_view", "board"),
  sidebarCollapsed: getStored("Bloomcraft_sidebar_collapsed", false),
  setDateFormat: (dateFormat) => { localStorage.setItem("Bloomcraft_date_format", JSON.stringify(dateFormat)); set({ dateFormat }); },
  setLanguage: (language) => { localStorage.setItem("Bloomcraft_language", JSON.stringify(language)); set({ language }); },
  setDefaultView: (defaultView) => { localStorage.setItem("Bloomcraft_default_view", JSON.stringify(defaultView)); set({ defaultView }); },
  setSidebarCollapsed: (sidebarCollapsed) => { localStorage.setItem("Bloomcraft_sidebar_collapsed", JSON.stringify(sidebarCollapsed)); set({ sidebarCollapsed }); },
}));

// ── Helpers ─────────────────────────────────────────────────────────────────
const themes: { key: Theme; label: string; icon: typeof Sun; desc: string }[] = [
  { key: "light", label: "Light",  icon: Sun,     desc: "Clean white interface" },
  { key: "dark",  label: "Dark",   icon: Moon,    desc: "Easy on the eyes"      },
];

const DATE_FORMATS = [
  { key: "relative", label: "Relative",  example: "2 hours ago" },
  { key: "absolute", label: "Absolute",  example: "Aug 2, 2026, 3:30 PM" },
  { key: "iso",      label: "ISO 8601",  example: "2026-08-02T15:30:00" },
] as const;

const LANGUAGES = [
  { key: "en", label: "English",  flag: "🇺🇸" },
  { key: "es", label: "Español",  flag: "🇪🇸" },
  { key: "fr", label: "Français", flag: "🇫🇷" },
  { key: "de", label: "Deutsch",  flag: "🇩🇪" },
  { key: "ja", label: "日本語",    flag: "🇯🇵" },
] as const;

const PROJECT_VIEWS = [
  { key: "board",   label: "Board",   icon: Columns, desc: "Kanban columns"    },
  { key: "backlog", label: "Backlog", icon: Layout,  desc: "Prioritised list"  },
  { key: "gantt",   label: "Gantt",   icon: Calendar, desc: "Timeline chart"   },
] as const;

// ── Section wrapper ──────────────────────────────────────────────────────────
function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card shadow-sm">
      <div className="border-b border-border px-6 py-4">
        <h2 className="font-semibold text-foreground">{title}</h2>
        {desc && <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>}
      </div>
      <div className="px-6 py-5 space-y-5">{children}</div>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export function AppearancePage() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const { dateFormat, language, defaultView, setDateFormat, setLanguage, setDefaultView } = useAppearanceStore();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Appearance</h1>
        <p className="text-sm text-muted-foreground mt-1">Customise how Bloomcraft looks and behaves for you.</p>
      </div>

      {/* ── Theme ── */}
      <Section title="Theme" desc="Choose between light and dark mode.">
        <div className="grid grid-cols-2 gap-3">
          {themes.map(({ key, label, icon: Icon, desc }) => {
            const active = theme === key;
            return (
              <button
                key={key}
                onClick={() => setTheme(key)}
                className={`relative flex flex-col items-start gap-3 rounded-xl border-2 p-4 text-left transition-all duration-200 ${
                  active
                    ? "border-primary bg-primary/8 shadow ring-1 ring-primary/20"
                    : "border-border hover:border-primary/40 hover:bg-muted/40"
                }`}
              >
                {active && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">✓</span>
                )}
                <Icon className={`h-6 w-6 ${active ? "text-primary" : "text-muted-foreground"}`} />
                <div>
                  <p className={`text-sm font-semibold ${active ? "text-primary" : "text-foreground"}`}>{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </Section>

      {/* ── Date format ── */}
      <Section title="Date & Time Format" desc="Controls how dates appear across the app.">
        <div className="space-y-2">
          {DATE_FORMATS.map(({ key, label, example }) => (
            <button
              key={key}
              onClick={() => setDateFormat(key)}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 transition-all ${
                dateFormat === key
                  ? "border-primary bg-primary/8 text-primary"
                  : "border-border hover:border-primary/30 hover:bg-muted/40"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`h-4 w-4 rounded-full border-2 transition-all ${
                  dateFormat === key ? "border-primary bg-primary" : "border-muted-foreground"
                }`} />
                <span className="text-sm font-medium">{label}</span>
              </div>
              <span className="text-xs text-muted-foreground font-mono">{example}</span>
            </button>
          ))}
        </div>
      </Section>

      {/* ── Language ── */}
      <Section title="Language" desc="Interface language. Translations are community-contributed.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {LANGUAGES.map(({ key, label, flag }) => (
            <button
              key={key}
              onClick={() => setLanguage(key)}
              className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm transition-all ${
                language === key
                  ? "border-primary bg-primary/8 font-semibold text-primary"
                  : "border-border hover:border-primary/30 hover:bg-muted/40"
              }`}
            >
              <span className="text-base">{flag}</span>
              <span>{label}</span>
            </button>
          ))}
        </div>
        {language !== "en" && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-2">
            ⚠️ Non-English translations are in progress — some strings may still appear in English.
          </p>
        )}
      </Section>

      {/* ── Default project view ── */}
      <Section title="Default Project View" desc="Which view opens first when you navigate to a project.">
        <div className="grid grid-cols-3 gap-3">
          {PROJECT_VIEWS.map(({ key, label, icon: Icon, desc }) => (
            <button
              key={key}
              onClick={() => setDefaultView(key)}
              className={`flex flex-col items-center gap-2 rounded-xl border-2 py-4 px-3 text-center transition-all ${
                defaultView === key
                  ? "border-primary bg-primary/8 text-primary"
                  : "border-border hover:border-primary/30 hover:bg-muted/40"
              }`}
            >
              <Icon className={`h-5 w-5 ${defaultView === key ? "text-primary" : "text-muted-foreground"}`} />
              <div>
                <p className={`text-xs font-semibold ${defaultView === key ? "text-primary" : "text-foreground"}`}>{label}</p>
                <p className="text-[10px] text-muted-foreground">{desc}</p>
              </div>
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
