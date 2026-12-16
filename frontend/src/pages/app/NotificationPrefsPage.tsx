import { useState } from "react";
import { Bell, AtSign, GitBranch, MessageSquare, UserPlus, Zap } from "lucide-react";
import { create } from "zustand";

// ── Local store ──────────────────────────────────────────────────────────────
interface NotifPref {
  inApp: boolean;
  email: boolean;
}

interface NotifPrefsState {
  mentions:      NotifPref;
  issueAssigned: NotifPref;
  issueUpdated:  NotifPref;
  comments:      NotifPref;
  memberJoined:  NotifPref;
  deployments:   NotifPref;
  setMentions:      (p: NotifPref) => void;
  setIssueAssigned: (p: NotifPref) => void;
  setIssueUpdated:  (p: NotifPref) => void;
  setComments:      (p: NotifPref) => void;
  setMemberJoined:  (p: NotifPref) => void;
  setDeployments:   (p: NotifPref) => void;
}

const loadPref = (key: string, def: NotifPref): NotifPref => {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch { return def; }
};

export const useNotifPrefsStore = create<NotifPrefsState>((set) => ({
  mentions:      loadPref("notif_mentions",       { inApp: true,  email: true  }),
  issueAssigned: loadPref("notif_issue_assigned", { inApp: true,  email: true  }),
  issueUpdated:  loadPref("notif_issue_updated",  { inApp: true,  email: false }),
  comments:      loadPref("notif_comments",       { inApp: true,  email: false }),
  memberJoined:  loadPref("notif_member_joined",  { inApp: true,  email: false }),
  deployments:   loadPref("notif_deployments",    { inApp: false, email: false }),
  setMentions:      (p) => { localStorage.setItem("notif_mentions",       JSON.stringify(p)); set({ mentions: p }); },
  setIssueAssigned: (p) => { localStorage.setItem("notif_issue_assigned", JSON.stringify(p)); set({ issueAssigned: p }); },
  setIssueUpdated:  (p) => { localStorage.setItem("notif_issue_updated",  JSON.stringify(p)); set({ issueUpdated: p }); },
  setComments:      (p) => { localStorage.setItem("notif_comments",       JSON.stringify(p)); set({ comments: p }); },
  setMemberJoined:  (p) => { localStorage.setItem("notif_member_joined",  JSON.stringify(p)); set({ memberJoined: p }); },
  setDeployments:   (p) => { localStorage.setItem("notif_deployments",    JSON.stringify(p)); set({ deployments: p }); },
}));

// ── Toggle ───────────────────────────────────────────────────────────────────
function Toggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={`relative h-6 w-10 rounded-full transition-all duration-300 ${
        on
          ? "bg-gradient-to-r from-primary to-primary/80 shadow-inner shadow-primary/30"
          : "bg-muted-foreground/30"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md transition-all duration-300 ${
          on ? "left-[18px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

// ── Row ──────────────────────────────────────────────────────────────────────
function PrefRow({
  icon: Icon,
  label,
  desc,
  pref,
  setPref,
  accent = "text-primary",
}: {
  icon: typeof Bell;
  label: string;
  desc: string;
  pref: NotifPref;
  setPref: (p: NotifPref) => void;
  accent?: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-border last:border-0">
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${accent}`} />
        <div className="min-w-0">
          <p className="text-sm font-medium truncate">{label}</p>
          <p className="text-xs text-muted-foreground">{desc}</p>
        </div>
      </div>
      <div className="flex items-center gap-6 shrink-0">
        <div className="flex flex-col items-center gap-1">
          <Toggle on={pref.inApp} onToggle={() => setPref({ ...pref, inApp: !pref.inApp })} />
          <span className="text-[10px] text-muted-foreground">In-app</span>
        </div>
        <div className="flex flex-col items-center gap-1">
          <Toggle on={pref.email} onToggle={() => setPref({ ...pref, email: !pref.email })} />
          <span className="text-[10px] text-muted-foreground">Email</span>
        </div>
      </div>
    </div>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export function NotificationPrefsPage() {
  const s = useNotifPrefsStore();
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const rows = [
    { icon: AtSign,      label: "@Mentions",         desc: "Someone mentions you in a comment or issue", pref: s.mentions,      setPref: s.setMentions,      accent: "text-blue-500" },
    { icon: GitBranch,   label: "Issue assigned",     desc: "An issue is assigned or reassigned to you",  pref: s.issueAssigned, setPref: s.setIssueAssigned, accent: "text-violet-500" },
    { icon: Zap,         label: "Issue status change",desc: "An issue you're watching changes status",    pref: s.issueUpdated,  setPref: s.setIssueUpdated,  accent: "text-amber-500" },
    { icon: MessageSquare, label: "Comments",          desc: "New comments on issues you're watching",    pref: s.comments,      setPref: s.setComments,      accent: "text-green-500" },
    { icon: UserPlus,    label: "Member joined",       desc: "A new member joins your workspace",         pref: s.memberJoined,  setPref: s.setMemberJoined,  accent: "text-teal-500" },
    { icon: GitBranch,   label: "Deployments",         desc: "CI / deployment status changes",            pref: s.deployments,   setPref: s.setDeployments,   accent: "text-rose-500" },
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Notifications</h1>
        <p className="text-sm text-muted-foreground mt-1">Choose when and how you want to be notified.</p>
      </div>

      <div className="rounded-2xl border border-border bg-card shadow-sm">
        <div className="border-b border-border px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold">Notification preferences</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Settings apply to all your workspaces.</p>
          </div>
          {/* Column headers */}
          <div className="flex gap-6 text-[11px] font-semibold text-muted-foreground pr-1">
            <span className="w-10 text-center">In-app</span>
            <span className="w-10 text-center">Email</span>
          </div>
        </div>
        <div className="px-6 py-2">
          {rows.map((r) => <PrefRow key={r.label} {...r} />)}
        </div>
        <div className="border-t border-border px-6 py-4 flex items-center justify-between">
          <p className="text-xs text-muted-foreground">Changes are auto-saved locally.</p>
          <button
            onClick={handleSave}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
              saved
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
            }`}
          >
            <Bell className="h-3.5 w-3.5" />
            {saved ? "Saved ✓" : "Save preferences"}
          </button>
        </div>
      </div>

      {/* Global mute */}
      <div className="rounded-2xl border border-border bg-card shadow-sm px-6 py-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Mute all notifications</p>
            <p className="text-xs text-muted-foreground mt-0.5">Temporarily silence all in-app and email notifications.</p>
          </div>
          <MuteToggle />
        </div>
      </div>
    </div>
  );
}

function MuteToggle() {
  const [muted, setMuted] = useState(false);
  return (
    <button
      onClick={() => setMuted(!muted)}
      className={`relative h-7 w-12 rounded-full transition-all duration-300 shadow-inner ${
        muted
          ? "bg-gradient-to-r from-rose-500 to-red-500 shadow-rose-500/30"
          : "bg-muted-foreground/30"
      }`}
    >
      <span
        className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-all duration-300 ${
          muted ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}
