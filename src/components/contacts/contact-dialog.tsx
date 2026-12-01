"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { format } from "date-fns";
import type { Contact } from "@/types";
import { contactsService } from "@/services/contacts";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import DateInput from "@/components/ui/date-input";

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email").or(z.literal("")).optional(),
  phone: z.string().optional(),
  relationship: z.string().optional(),
  birthday: z.string().optional(),
  tags: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  contact?: Contact | null;
  onSaved: () => void;
}

export function ContactDialog({ open, onOpenChange, contact, onSaved }: Props) {
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema) as any,
    defaultValues: { name: "", email: "", phone: "", relationship: "", birthday: "", tags: "", notes: "" },
  });

  useEffect(() => {
    if (contact) {
      reset({
        name: contact.name,
        email: contact.email || "",
        phone: contact.phone || "",
        relationship: contact.relationship || "",
        birthday: contact.birthday ? format(new Date(contact.birthday), "yyyy-MM-dd") : "",
        tags: (contact.tags || []).join(", "),
        notes: contact.notes || "",
      });
    } else {
      reset({ name: "", email: "", phone: "", relationship: "", birthday: "", tags: "", notes: "" });
    }
  }, [contact, open, reset]);

  const onSubmit = async (values: FormValues) => {
    setSaving(true);
    try {
      const payload = {
        name: values.name.trim(),
        email: values.email?.trim() || "",
        phone: values.phone?.trim() || "",
        relationship: values.relationship?.trim() || "",
        birthday: values.birthday ? new Date(values.birthday) : undefined,
        tags: values.tags ? values.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
        notes: values.notes?.trim() || "",
      };
      if (contact) { await contactsService.updateContact(contact.id, payload as any); toast.success("Contact updated"); }
      else { await contactsService.createContact(payload as any); toast.success("Contact added"); }
      onSaved();
      onOpenChange(false);
    } catch (e) { console.error(e); toast.error("Failed to save contact"); }
    finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{contact ? "Edit contact" : "Add contact"}</DialogTitle>
          <DialogDescription>Keep important people and details in one place.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="c-name">Name</Label>
            <Input id="c-name" placeholder="Full name" aria-invalid={!!errors.name} {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="c-email">Email</Label>
              <Input id="c-email" type="email" placeholder="email@example.com" {...register("email")} />
              {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-phone">Phone</Label>
              <Input id="c-phone" placeholder="+92..." {...register("phone")} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="c-rel">Relationship</Label>
              <Input id="c-rel" placeholder="Friend, family, client..." {...register("relationship")} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="c-bday">Birthday</Label>
              <DateInput id="c-bday" name="birthday" value={watch("birthday") || ""} onChange={(e: any) => setValue("birthday", e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-tags">Tags (comma separated)</Label>
            <Input id="c-tags" placeholder="family, work" {...register("tags")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="c-notes">Notes</Label>
            <Textarea id="c-notes" rows={3} placeholder="Important notes..." {...register("notes")} />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : contact ? "Update contact" : "Add contact"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}