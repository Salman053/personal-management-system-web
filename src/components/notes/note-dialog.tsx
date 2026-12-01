"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import type { Note } from "@/types";
import { notesService } from "@/services/notes";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().optional(),
  tags: z.string().optional(),
  pinned: z.boolean(),
});

type FormValues = z.infer<typeof schema>;

interface NoteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  note?: Note | null;
  onSaved: () => void;
}

export function NoteDialog({ open, onOpenChange, note, onSaved }: NoteDialogProps) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { title: "", content: "", tags: "", pinned: false },
  });

  useEffect(() => {
    if (note) {
      reset({ title: note.title, content: note.content || "", tags: (note.tags || []).join(", "), pinned: !!note.pinned });
    } else {
      reset({ title: "", content: "", tags: "", pinned: false });
    }
  }, [note, open, reset]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const payload = {
        title: values.title.trim(),
        content: values.content?.trim() || "",
        tags: values.tags ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        pinned: values.pinned,
      };
      if (note) {
        await notesService.updateNote(note.id, payload);
        toast.success("Note updated");
      } else {
        await notesService.createNote(payload as any);
        toast.success("Note created");
      }
      onSaved();
      onOpenChange(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to save note");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{note ? "Edit note" : "Create note"}</DialogTitle>
          <DialogDescription>Capture ideas, reminders, or personal notes.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="note-title">Title</Label>
            <Input id="note-title" placeholder="Note title" aria-invalid={!!errors.title} {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="note-content">Content</Label>
            <Textarea id="note-content" rows={6} placeholder="Write your note..." {...register("content")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note-tags">Tags (comma separated)</Label>
            <Input id="note-tags" placeholder="personal, ideas, todo" {...register("tags")} />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-border/70 p-3">
            <div>
              <Label htmlFor="note-pinned">Pin note</Label>
              <p className="text-xs text-muted-foreground">Pinned notes appear first.</p>
            </div>
            <Switch id="note-pinned" checked={watch("pinned")} onCheckedChange={(v) => setValue("pinned", v)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : note ? "Update note" : "Create note"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}