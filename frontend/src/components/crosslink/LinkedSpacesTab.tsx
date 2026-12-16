/**
 * LinkedSpacesTab.tsx
 *
 * Projects ↔ Docs cross-linking panel for ProjectDetailPage.
 * Shows all Spaces linked to this project, lets admins link/unlink.
 */

import { useEffect, useState, useCallback } from "react";
import { Link } from "@tanstack/react-router";
import { BookOpen, Plus, Trash2, ExternalLink, FolderOpen } from "lucide-react";
import api from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useWorkspaceStore } from "@/stores/workspaceStore";
import { useToastStore } from "@/stores/toastStore";

interface LinkedSpace {
  link_id: string;
  space_id: string;
  space_key: string;
  space_name: string;
  space_icon: string | null;
  linked_at: string | null;
}

interface AvailableSpace {
  id: string;
  key: string;
  name: string;
  icon: string | null;
}

interface Props {
  projectKey: string;
}

export function LinkedSpacesTab({ projectKey }: Props) {
  const { selectedWorkspaceId } = useWorkspaceStore();
  const addToast = useToastStore((s) => s.addToast);

  const [links, setLinks] = useState<LinkedSpace[]>([]);
  const [allSpaces, setAllSpaces] = useState<AvailableSpace[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [linking, setLinking] = useState<string | null>(null);
  const [unlinking, setUnlinking] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [linksRes, spacesRes] = await Promise.all([
        api.get(`/api/v1/projects/${projectKey}/linked-spaces`),
        api.get(`/api/v1/workspaces/${selectedWorkspaceId}/spaces`),
      ]);
      setLinks(linksRes.data as LinkedSpace[]);
      setAllSpaces(spacesRes.data as AvailableSpace[]);
    } catch {
      addToast("Failed to load linked spaces", "error");
    } finally {
      setLoading(false);
    }
  }, [projectKey, selectedWorkspaceId]);

  useEffect(() => { load(); }, [load]);

  const handleLink = async (spaceId: string) => {
    setLinking(spaceId);
    try {
      await api.post(`/api/v1/projects/${projectKey}/linked-spaces`, { space_id: spaceId });
      addToast("Space linked", "success");
      setShowModal(false);
      load();
    } catch (err: any) {
      addToast(err?.response?.data?.detail || "Failed to link space", "error");
    } finally {
      setLinking(null);
    }
  };

  const handleUnlink = async (link: LinkedSpace) => {
    if (!window.confirm(`Unlink "${link.space_name}" from this project?`)) return;
    setUnlinking(link.link_id);
    try {
      await api.delete(`/api/v1/projects/${projectKey}/linked-spaces/${link.space_id}`);
      addToast("Space unlinked", "success");
      load();
    } catch {
      addToast("Failed to unlink space", "error");
    } finally {
      setUnlinking(null);
    }
  };

  // Spaces not yet linked
  const linkedIds = new Set(links.map((l) => l.space_id));
  const available = allSpaces.filter((s) => !linkedIds.has(s.id));

  if (loading) return <div className="flex justify-center py-12"><Spinner /></div>;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-base flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-muted-foreground" />
            Linked Spaces
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Attach Bloomcraft-style documentation spaces to this project.
          </p>
        </div>
        <Button size="sm" onClick={() => setShowModal(true)} className="gap-1.5" disabled={available.length === 0}>
          <Plus className="h-3.5 w-3.5" />
          Link Space
        </Button>
      </div>

      {/* Linked list */}
      {links.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-muted/10 flex flex-col items-center justify-center py-14 text-center gap-3">
          <FolderOpen className="h-10 w-10 text-muted-foreground/20" />
          <p className="text-sm text-muted-foreground">No spaces linked yet</p>
          <p className="text-xs text-muted-foreground/60 max-w-xs">
            Link a documentation space to keep specs, design docs, and retros alongside the board.
          </p>
          {available.length > 0 && (
            <Button variant="ghost" size="sm" onClick={() => setShowModal(true)} className="mt-1 gap-1.5">
              <Plus className="h-3.5 w-3.5" /> Link your first space
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {links.map((link) => (
            <div
              key={link.link_id}
              className="group flex items-center gap-4 rounded-xl border border-border bg-card/60 px-4 py-3 hover:border-primary/30 hover:bg-primary/5 hover:shadow-sm transition-all"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-xl shrink-0">
                {link.space_icon ?? "📚"}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{link.space_name}</p>
                <p className="text-xs text-muted-foreground font-mono">{link.space_key}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Link
                  to="/app/spaces/$spaceKey"
                  params={{ spaceKey: link.space_key }}
                  className="h-7 w-7 rounded-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  title="Open space"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <button
                  onClick={() => handleUnlink(link)}
                  disabled={unlinking === link.link_id}
                  className="h-7 w-7 rounded-md border border-border flex items-center justify-center text-muted-foreground hover:text-red-400 hover:border-red-400/30 hover:bg-red-500/5 transition-colors"
                  title="Unlink space"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Link Space Modal */}
      <Modal open={showModal} onOpenChange={setShowModal} title="Link a Space to this Project">
        {available.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            All available spaces are already linked, or no spaces exist in this workspace.
          </p>
        ) : (
          <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {available.map((space) => (
              <button
                key={space.id}
                onClick={() => handleLink(space.id)}
                disabled={linking === space.id}
                className="group w-full flex items-center gap-4 rounded-xl border border-border bg-card/60 px-4 py-3 text-left hover:border-primary/30 hover:bg-primary/5 transition-all"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/20 to-teal-500/10 text-lg shrink-0">
                  {space.icon ?? "📚"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-sm">{space.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{space.key}</p>
                </div>
                <span className="text-xs text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {linking === space.id ? "Linking…" : "Link →"}
                </span>
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
