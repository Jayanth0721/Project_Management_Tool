import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import api from "@/lib/api";
import { useAuthStore } from "@/stores/authStore";
import { useAuth } from "@/hooks/useAuth";
import { useSessionStore } from "@/stores/sessionStore";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useToastStore } from "@/stores/toastStore";
import { Timer, UserCircle2 } from "lucide-react";

const DURATIONS = [
  { label: "30 min",  value: 30  },
  { label: "45 min",  value: 45  },
  { label: "1 hour",  value: 60  },
  { label: "2 hours", value: 120 },
  { label: "4 hours", value: 240 },
  { label: "8 hours", value: 480 },
  { label: "1 day",   value: 1440 },
];

export function ProfilePage() {
  const { email, setUser } = useAuth();
  const userId = useAuthStore((s) => s.userId);
  const fullNameStore = useAuthStore((s) => s.fullName);
  const selectedWorkspaceId = useWorkspaceStore((s) => s.selectedWorkspaceId);
  const addToast = useToastStore((s) => s.addToast);
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(false);

  // derive initials for avatar
  const initials = (fullNameStore || email || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  useEffect(() => {
    if (!userId) return;
    api.get("/api/v1/auth/me").then((r) => {
      setFullName(r.data.full_name);
      setUser(r.data.id, r.data.email, r.data.full_name);
    });
  }, [userId]);

  useEffect(() => {
    if (!userId || !selectedWorkspaceId) return;
    api.get(`/api/v1/workspaces/${selectedWorkspaceId}/members`).then((r) => {
      const me = (r.data as { user_id: string; role: string }[]).find((m) => m.user_id === userId);
      if (me) setRole(me.role);
    }).catch(() => setRole("member"));
  }, [userId, selectedWorkspaceId]);

  const handleSave = async () => {
    setLoading(true);
    try {
      const r = await api.patch("/api/v1/users/me", { full_name: fullName });
      setUser(r.data.id, r.data.email, r.data.full_name);
      addToast("Profile updated", "success");
    } catch {
      addToast("Failed to update profile", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your personal information and session settings.</p>
      </div>

      {/* ── Avatar + Account ── */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><UserCircle2 className="h-4 w-4" /> Account</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-violet-600 text-2xl font-bold text-primary-foreground shadow-md select-none">
              {initials}
            </div>
            <div>
              <p className="text-sm font-medium">{fullNameStore || "—"}</p>
              <p className="text-xs text-muted-foreground">{email}</p>
              <p className="mt-1 text-[11px] text-muted-foreground capitalize bg-muted rounded-full px-2 py-0.5 inline-block">{role || "member"}</p>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium">Email</label>
            <Input value={email ?? ""} disabled />
            <p className="mt-1 text-xs text-muted-foreground">Email cannot be changed.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Full name</label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <Button onClick={handleSave} disabled={loading}>
            {loading ? <Spinner /> : "Save changes"}
          </Button>
        </CardContent>
      </Card>

      {/* ── Auto-logout ── */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Timer className="h-4 w-4" /> Auto Logout</CardTitle></CardHeader>
        <CardContent className="space-y-4"><SessionSettings /></CardContent>
      </Card>
    </div>
  );
}

function SessionSettings() {
  const autoLogout = useSessionStore((s) => s.autoLogout);
  const autoLogoutMinutes = useSessionStore((s) => s.autoLogoutMinutes);
  const setAutoLogout = useSessionStore((s) => s.setAutoLogout);

  return (
    <>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">Automatic logout</p>
          <p className="text-xs text-muted-foreground">Log out after a set time since login</p>
        </div>
        <button
          onClick={() => setAutoLogout(!autoLogout, autoLogoutMinutes)}
          className={`relative h-7 w-12 rounded-full transition-all duration-300 shadow-inner ${
            autoLogout
              ? "bg-gradient-to-r from-emerald-500 to-green-500 shadow-emerald-500/30"
              : "bg-gradient-to-r from-neutral-300 to-neutral-400 dark:from-neutral-600 dark:to-neutral-700"
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow-md transition-all duration-300 ${
              autoLogout ? "left-[22px] shadow-emerald-500/30" : "left-0.5"
            } ${autoLogout ? "ring-2 ring-emerald-500/20" : ""}`}
          />
        </button>
      </div>
      {autoLogout && (
        <div>
          <label className="mb-1.5 block text-sm font-medium">Timeout</label>
          <select
            value={autoLogoutMinutes}
            onChange={(e) => setAutoLogout(true, Number(e.target.value))}
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          >
            {DURATIONS.map((d) => (
              <option key={d.value} value={d.value}>{d.label}</option>
            ))}
          </select>
        </div>
      )}
    </>
  );
}