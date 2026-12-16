import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import api from "@/lib/api";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { useIsDemo } from "@/hooks/useIsDemo";
import { Users, Mail, ShieldCheck, Trash2, PenLine, AlertCircle, RefreshCw, Clock, TriangleAlert } from "lucide-react";

interface Member {
  user_id: string;
  email: string;
  full_name: string;
  role: string;
  joined_at: string | null;
}

interface Invitation {
  id: string;
  email: string;
  role: string;
  created_at: string;
}

const ROLES = ["member", "admin", "guest"] as const;

function DemoBadge() {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-50/60 px-3 py-2 text-xs text-amber-700 dark:bg-amber-900/20 dark:text-amber-400">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" /> Read-only in demo mode
    </div>
  );
}

export function WorkspaceSettingsPage() {
  const { selectedWorkspaceId, selectedWorkspaceName, setWorkspace } = useWorkspaceStore();
  const currentUserId = useAuthStore((s) => s.userId);
  const addToast = useToastStore((s) => s.addToast);
  const isDemo = useIsDemo();

  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [loading, setLoading] = useState(true);

  // Delete workspace
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deleting, setDeleting] = useState(false);

  // Rename workspace
  const [wsName, setWsName] = useState(selectedWorkspaceName ?? "");
  const [renaming, setRenaming] = useState(false);

  // Invite modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<string>("member");
  const [inviting, setInviting] = useState(false);

  // Member actions
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  const fetchMembers = () => {
    if (!selectedWorkspaceId) return;
    api.get(`/api/v1/workspaces/${selectedWorkspaceId}/members`)
      .then((r) => setMembers(r.data))
      .finally(() => setLoading(false));
  };

  const fetchInvitations = () => {
    if (!selectedWorkspaceId) return;
    api.get(`/api/v1/workspaces/${selectedWorkspaceId}/invitations`)
      .then((r) => setInvitations(r.data))
      .catch(() => setInvitations([])); // endpoint may not exist yet
  };

  useEffect(() => {
    fetchMembers();
    fetchInvitations();
    setWsName(selectedWorkspaceName ?? "");
  }, [selectedWorkspaceId]);

  // ── Delete workspace ────────────────────────────────────────────────────
  const handleDelete = async () => {
    if (!selectedWorkspaceId || isDemo) return;
    setDeleting(true);
    try {
      await api.delete(`/api/v1/workspaces/${selectedWorkspaceId}`);
      addToast("Workspace deleted", "success");
      window.location.href = "/onboarding";
    } catch {
      addToast("Failed to delete workspace", "error");
      setDeleting(false);
    }
  };

  // ── Rename ──────────────────────────────────────────────────────────────
  const handleRename = async () => {
    if (!selectedWorkspaceId || !wsName.trim() || isDemo) return;
    setRenaming(true);
    try {
      await api.patch(`/api/v1/workspaces/${selectedWorkspaceId}`, { name: wsName.trim() });
      setWorkspace(selectedWorkspaceId, wsName.trim());
      addToast("Workspace renamed", "success");
    } catch {
      addToast("Failed to rename workspace", "error");
    } finally {
      setRenaming(false);
    }
  };

  // ── Invite ──────────────────────────────────────────────────────────────
  const handleInvite = async () => {
    if (!selectedWorkspaceId) return;
    setInviting(true);
    try {
      await api.post(`/api/v1/workspaces/${selectedWorkspaceId}/invitations`, {
        email: inviteEmail,
        role: inviteRole,
      });
      addToast(`Invitation sent to ${inviteEmail}`, "success");
      setInviteEmail("");
      setInviteOpen(false);
      fetchInvitations();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } }).response?.data?.detail;
      addToast(msg ?? "Failed to send invitation", "error");
    } finally {
      setInviting(false);
    }
  };

  // ── Change role ─────────────────────────────────────────────────────────
  const handleRoleChange = async (memberId: string, newRole: string) => {
    if (!selectedWorkspaceId || isDemo) return;
    setUpdatingRoleId(memberId);
    try {
      await api.patch(`/api/v1/workspaces/${selectedWorkspaceId}/members/${memberId}`, { role: newRole });
      setMembers((prev) => prev.map((m) => m.user_id === memberId ? { ...m, role: newRole } : m));
      addToast("Role updated", "success");
    } catch {
      addToast("Failed to update role", "error");
    } finally {
      setUpdatingRoleId(null);
    }
  };

  // ── Remove member ────────────────────────────────────────────────────────
  const handleRemove = async (memberId: string) => {
    if (!selectedWorkspaceId || isDemo) return;
    setRemovingId(memberId);
    try {
      await api.delete(`/api/v1/workspaces/${selectedWorkspaceId}/members/${memberId}`);
      setMembers((prev) => prev.filter((m) => m.user_id !== memberId));
      addToast("Member removed", "success");
    } catch {
      addToast("Failed to remove member", "error");
    } finally {
      setRemovingId(null);
    }
  };

  if (!selectedWorkspaceId) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Workspace Settings</h1>
        <p className="text-muted-foreground">Select a workspace first.</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{selectedWorkspaceName ?? "Workspace"}</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage workspace details, members, and invitations.</p>
      </div>

      {/* ── Rename workspace ── */}
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><PenLine className="h-4 w-4" /> General</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {isDemo && <DemoBadge />}
          <div>
            <label className="mb-1.5 block text-sm font-medium">Workspace name</label>
            <div className="flex gap-3">
              <Input
                value={wsName}
                onChange={(e) => setWsName(e.target.value)}
                disabled={isDemo}
                className="flex-1"
              />
              <Button onClick={handleRename} disabled={renaming || isDemo || wsName.trim() === selectedWorkspaceName}>
                {renaming ? <Spinner /> : "Rename"}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Members ── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2"><Users className="h-4 w-4" /> Members</CardTitle>
          <Button size="sm" onClick={() => setInviteOpen(true)} className="gap-1.5">
            <Mail className="h-3.5 w-3.5" /> Invite
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? <Spinner /> : (
            <div className="space-y-1">
              {members.map((m) => {
                const isMe = m.user_id === currentUserId;
                return (
                  <div
                    key={m.user_id}
                    className="flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 hover:bg-muted/40 transition-colors"
                  >
                    {/* Avatar */}
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-violet-600 text-xs font-bold text-primary-foreground select-none">
                      {(m.full_name || m.email).slice(0, 2).toUpperCase()}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {m.full_name || m.email}
                        {isMe && <span className="ml-2 text-[10px] text-muted-foreground">(you)</span>}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                    </div>
                    {/* Role select */}
                    <div className="flex items-center gap-2 shrink-0">
                      {updatingRoleId === m.user_id ? (
                        <Spinner />
                      ) : (
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.user_id, e.target.value)}
                          disabled={isMe || isDemo}
                          className="h-8 rounded-lg border border-input bg-background px-2 text-xs capitalize disabled:opacity-50"
                        >
                          {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                        </select>
                      )}
                      {!isMe && (
                        <button
                          onClick={() => handleRemove(m.user_id)}
                          disabled={isDemo || removingId === m.user_id}
                          className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive disabled:opacity-40"
                          title="Remove member"
                        >
                          {removingId === m.user_id ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
              {members.length === 0 && (
                <p className="py-4 text-center text-sm text-muted-foreground">No members yet.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* ── Pending invitations ── */}
      {invitations.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><Clock className="h-4 w-4" /> Pending Invitations</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-1">
              {invitations.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between rounded-xl border border-dashed border-border px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm">{inv.email}</p>
                      <p className="text-xs text-muted-foreground capitalize">{inv.role} · sent {new Date(inv.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
                    Pending
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Danger Zone ── */}
      <div className="rounded-2xl border-2 border-destructive/30 bg-destructive/5 overflow-hidden">
        <div className="flex items-center gap-2 border-b border-destructive/20 bg-destructive/10 px-6 py-4">
          <TriangleAlert className="h-4 w-4 text-destructive" />
          <h2 className="font-semibold text-destructive">Danger Zone</h2>
        </div>
        <div className="px-6 py-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium">Delete this workspace</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Permanently delete <strong>{selectedWorkspaceName}</strong> and all its projects, issues, spaces, and members. This cannot be undone.
            </p>
          </div>
          <button
            onClick={() => !isDemo && setDeleteOpen(true)}
            disabled={isDemo}
            className="shrink-0 rounded-xl border border-destructive px-4 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isDemo ? "Locked in demo" : "Delete workspace"}
          </button>
        </div>
      </div>

      {/* Invite modal */}
      <Modal open={inviteOpen} onOpenChange={setInviteOpen} title="Invite member">
        <div className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Email</label>
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@example.com"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-semibold">Role</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              {ROLES.map((r) => <option key={r} value={r} className="capitalize">{r}</option>)}
            </select>
          </div>
          <Button onClick={handleInvite} disabled={inviting || !inviteEmail} className="w-full">
            {inviting ? <Spinner /> : "Send invitation"}
          </Button>
        </div>
      </Modal>

      {/* Delete confirmation modal */}
      <Modal open={deleteOpen} onOpenChange={setDeleteOpen} title="Delete workspace">
        <div className="space-y-4">
          <div className="rounded-xl border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive">
            <strong>Warning:</strong> This will permanently delete the workspace and ALL its data. There is no recovery.
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Type <span className="font-bold">{selectedWorkspaceName}</span> to confirm
            </label>
            <input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder={selectedWorkspaceName ?? ""}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-destructive/50"
            />
          </div>
          <Button
            onClick={handleDelete}
            disabled={deleting || deleteConfirm !== selectedWorkspaceName}
            className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {deleting ? <Spinner /> : "Permanently delete"}
          </Button>
        </div>
      </Modal>
    </div>
  );
}