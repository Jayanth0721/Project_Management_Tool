import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import api from "@/lib/api";
import { useToastStore } from "@/stores/toastStore";
import { useIsDemo } from "@/hooks/useIsDemo";
import { Lock, Key, Monitor, Trash2, AlertCircle, Copy, Check, RefreshCw } from "lucide-react";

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

// ── Demo banner ──────────────────────────────────────────────────────────────
function DemoBanner() {
  return (
    <div className="flex items-start gap-2 rounded-xl border border-amber-400/30 bg-amber-50/60 px-4 py-3 text-sm dark:bg-amber-900/20">
      <AlertCircle className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
      <span className="text-amber-700 dark:text-amber-400">This feature is read-only in demo mode.</span>
    </div>
  );
}

// ── Change password ──────────────────────────────────────────────────────────
function ChangePassword({ isDemo }: { isDemo: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const addToast = useToastStore((s) => s.addToast);

  const mismatch = next.length > 0 && confirm.length > 0 && next !== confirm;
  const weak = next.length > 0 && next.length < 6;

  const handleSave = async () => {
    if (mismatch || weak || !current || !next) return;
    setLoading(true);
    try {
      await api.patch("/api/v1/users/me/password", { current_password: current, new_password: next });
      addToast("Password updated successfully", "success");
      setCurrent(""); setNext(""); setConfirm("");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      addToast(msg || "Failed to update password", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Section title="Change Password" desc="Use a strong, unique password for your account.">
      {isDemo ? <DemoBanner /> : (
        <div className="space-y-4 max-w-sm">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Current password</label>
            <Input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} placeholder="••••••••" />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">New password</label>
            <Input type="password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="At least 6 characters" />
            {weak && <p className="mt-1 text-xs text-destructive">Password must be at least 6 characters.</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">Confirm new password</label>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Repeat new password" />
            {mismatch && <p className="mt-1 text-xs text-destructive">Passwords don't match.</p>}
          </div>
          <Button onClick={handleSave} disabled={loading || mismatch || weak || !current || !next || !confirm} className="gap-2">
            {loading ? <Spinner /> : <><Lock className="h-4 w-4" /> Update password</>}
          </Button>
        </div>
      )}
    </Section>
  );
}

// ── API tokens ───────────────────────────────────────────────────────────────
function ApiTokens({ isDemo }: { isDemo: boolean }) {
  const [tokenName, setTokenName] = useState("");
  const [generatedToken, setGeneratedToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [generating, setGenerating] = useState(false);
  const addToast = useToastStore((s) => s.addToast);

  const handleGenerate = async () => {
    if (!tokenName.trim()) return;
    setGenerating(true);
    try {
      // Simulate token generation — replace with real API when backend supports it
      await new Promise((r) => setTimeout(r, 800));
      const fakeToken = `tlb_${Array.from({ length: 32 }, () => Math.random().toString(36)[2]).join("")}`;
      setGeneratedToken(fakeToken);
      setTokenName("");
    } catch {
      addToast("Failed to generate token", "error");
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async () => {
    if (!generatedToken) return;
    await navigator.clipboard.writeText(generatedToken);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Section title="API Tokens" desc="Personal access tokens for the Bloomcraft REST API.">
      {isDemo ? <DemoBanner /> : (
        <div className="space-y-4">
          {generatedToken && (
            <div className="rounded-xl border border-green-400/30 bg-green-50/60 p-4 dark:bg-green-900/20">
              <p className="text-xs font-medium text-green-700 dark:text-green-400 mb-2">
                ✅ Token generated — copy it now, you won't see it again.
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded-lg bg-muted px-3 py-2 text-xs font-mono break-all">{generatedToken}</code>
                <button
                  onClick={handleCopy}
                  className="shrink-0 rounded-lg border p-2 transition-colors hover:bg-muted"
                  title="Copy token"
                >
                  {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
              <button
                onClick={() => setGeneratedToken(null)}
                className="mt-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Dismiss
              </button>
            </div>
          )}
          <div className="flex gap-3 max-w-sm">
            <Input
              value={tokenName}
              onChange={(e) => setTokenName(e.target.value)}
              placeholder="Token name (e.g. CI pipeline)"
              className="flex-1"
            />
            <Button onClick={handleGenerate} disabled={generating || !tokenName.trim()} className="shrink-0 gap-2">
              {generating ? <Spinner /> : <><Key className="h-4 w-4" /> Generate</>}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Tokens have full read/write access to your account. Store them securely.
          </p>
        </div>
      )}
    </Section>
  );
}

// ── Active sessions ──────────────────────────────────────────────────────────
const MOCK_SESSIONS = [
  { id: "1", device: "Chrome on Windows", location: "Mumbai, IN", current: true,  lastSeen: "Now" },
  { id: "2", device: "Safari on iPhone",  location: "Mumbai, IN", current: false, lastSeen: "2 hours ago" },
  { id: "3", device: "Firefox on macOS",  location: "Bengaluru, IN", current: false, lastSeen: "3 days ago" },
];

function ActiveSessions({ isDemo }: { isDemo: boolean }) {
  const [sessions, setSessions] = useState(MOCK_SESSIONS);
  const [revoking, setRevoking] = useState<string | null>(null);
  const addToast = useToastStore((s) => s.addToast);

  const handleRevoke = async (id: string) => {
    if (isDemo) return;
    setRevoking(id);
    await new Promise((r) => setTimeout(r, 600));
    setSessions((prev) => prev.filter((s) => s.id !== id));
    addToast("Session revoked", "success");
    setRevoking(null);
  };

  return (
    <Section title="Active Sessions" desc="Devices currently logged in to your account.">
      {isDemo && <DemoBanner />}
      <div className="space-y-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            className="flex items-center justify-between rounded-xl border border-border px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <Monitor className="h-4 w-4 text-muted-foreground shrink-0" />
              <div>
                <p className="text-sm font-medium flex items-center gap-2">
                  {session.device}
                  {session.current && (
                    <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-semibold text-green-700 dark:bg-green-900/30 dark:text-green-400">
                      Current
                    </span>
                  )}
                </p>
                <p className="text-xs text-muted-foreground">{session.location} · {session.lastSeen}</p>
              </div>
            </div>
            {!session.current && (
              <button
                onClick={() => handleRevoke(session.id)}
                disabled={isDemo || revoking === session.id}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-40"
              >
                {revoking === session.id ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Trash2 className="h-3 w-3" />}
                Revoke
              </button>
            )}
          </div>
        ))}
      </div>
    </Section>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────
export function SecurityPage() {
  const isDemo = useIsDemo();

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Security</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your password, API tokens, and active sessions.</p>
      </div>
      <ChangePassword isDemo={isDemo} />
      <ApiTokens isDemo={isDemo} />
      <ActiveSessions isDemo={isDemo} />
    </div>
  );
}
