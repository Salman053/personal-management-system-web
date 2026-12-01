"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, StickyNote, Pin, PinOff, Trash2, Edit, Search } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import type { Note } from "@/types";
import { notesService } from "@/services/notes";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { NoteDialog } from "@/components/notes/note-dialog";

export default function NotesPage() {
  const { user } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [deletingNote, setDeletingNote] = useState<Note | null>(null);

  const loadNotes = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setNotes(await notesService.getNotes());
    } catch (error) {
      console.error(error);
      toast.error("Failed to load notes");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void loadNotes(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    const list = notes.filter((n) => !q || n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q) || n.tags.some((t) => t.toLowerCase().includes(q)));
    return [...list].sort((a, b) => (Number(b.pinned) - Number(a.pinned)) || (b.updatedAt.getTime() - a.updatedAt.getTime()));
  }, [notes, search]);

  const handleDelete = async () => {
    if (!deletingNote) return;
    try {
      await notesService.deleteNote(deletingNote.id);
      toast.success("Note moved to trash");
      setDeletingNote(null);
      await loadNotes();
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete note");
    }
  };

  const togglePin = async (note: Note) => {
    try {
      await notesService.updateNote(note.id, { pinned: !note.pinned });
      await loadNotes();
    } catch (error) {
      console.error(error);
      toast.error("Failed to update note");
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notes"
        description="Quick personal notes, ideas, and reminders."
        icon={<StickyNote className="h-5 w-5" />}
        actions={<Button onClick={() => { setEditingNote(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />New note</Button>}
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search notes..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<StickyNote className="h-6 w-6" />} title="No notes found" description={notes.length === 0 ? "Create a note to capture ideas and reminders." : "Try a different search."} action={notes.length === 0 ? <Button onClick={() => { setEditingNote(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Create note</Button> : undefined} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {filtered.map((note) => (
            <Card key={note.id} className="border-border/70 shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      {note.pinned && <Pin className="h-3.5 w-3.5 text-primary" />}
                      <CardTitle className="truncate text-base font-semibold">{note.title}</CardTitle>
                    </div>
                    <p className="text-xs text-muted-foreground">Updated {formatDistanceToNow(note.updatedAt, { addSuffix: true })}</p>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => togglePin(note)} aria-label={note.pinned ? "Unpin note" : "Pin note"}>
                      {note.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
                    </Button>
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditingNote(note); setDialogOpen(true); }} aria-label="Edit note"><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingNote(note)} aria-label="Delete note"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="line-clamp-4 whitespace-pre-wrap text-sm text-muted-foreground">{note.content || "No content."}</p>
                {note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {note.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-[11px]">{tag}</Badge>)}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <NoteDialog open={dialogOpen} onOpenChange={setDialogOpen} note={editingNote} onSaved={loadNotes} />
      <ConfirmDialog open={!!deletingNote} destructive lockWhilePending onCancel={() => setDeletingNote(null)} onOpenChange={(o) => !o && setDeletingNote(null)} onConfirm={handleDelete} />
    </div>
  );
}