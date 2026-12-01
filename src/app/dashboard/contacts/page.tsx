"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, BookUser, Search, Mail, Phone, Cake, Trash2, Edit } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type { Contact } from "@/types";
import { contactsService } from "@/services/contacts";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { ContactDialog } from "@/components/contacts/contact-dialog";

export default function ContactsPage() {
  const { user } = useAuth();
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Contact | null>(null);
  const [deleting, setDeleting] = useState<Contact | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try { setContacts(await contactsService.getContacts()); }
    catch (e) { console.error(e); toast.error("Failed to load contacts"); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return contacts;
    return contacts.filter((c) =>
      c.name.toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q) ||
      (c.relationship || "").toLowerCase().includes(q) ||
      c.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [contacts, search]);

  const handleDelete = async () => {
    if (!deleting) return;
    try { await contactsService.deleteContact(deleting.id); toast.success("Contact moved to trash"); setDeleting(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to delete contact"); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contacts"
        description="Keep important people, birthdays, and details in one place."
        icon={<BookUser className="h-5 w-5" />}
        actions={<Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add contact</Button>}
      />

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search contacts..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={<BookUser className="h-6 w-6" />} title="No contacts found" description={contacts.length === 0 ? "Add contacts to keep important people handy." : "Try a different search."} action={contacts.length === 0 ? <Button onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-4 w-4" />Add contact</Button> : undefined} />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {filtered.map((c) => (
            <Card key={c.id} className="border-border/70 shadow-none">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <CardTitle className="truncate text-base font-semibold">{c.name}</CardTitle>
                    {c.relationship && <p className="text-xs text-muted-foreground">{c.relationship}</p>}
                  </div>
                  <div className="flex shrink-0 gap-0.5">
                    <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditing(c); setDialogOpen(true); }} aria-label="Edit contact"><Edit className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeleting(c)} aria-label="Delete contact"><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {c.email && <div className="flex items-center gap-2 text-muted-foreground"><Mail className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{c.email}</span></div>}
                {c.phone && <div className="flex items-center gap-2 text-muted-foreground"><Phone className="h-3.5 w-3.5 shrink-0" /><span className="truncate">{c.phone}</span></div>}
                {c.birthday && <div className="flex items-center gap-2 text-muted-foreground"><Cake className="h-3.5 w-3.5 shrink-0" /><span>{format(new Date(c.birthday), "MMM d, yyyy")}</span></div>}
                {c.notes && <p className="line-clamp-2 pt-1 text-xs text-muted-foreground">{c.notes}</p>}
                {c.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {c.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-[11px]">{tag}</Badge>)}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ContactDialog open={dialogOpen} onOpenChange={setDialogOpen} contact={editing} onSaved={load} />
      <ConfirmDialog open={!!deleting} destructive lockWhilePending onCancel={() => setDeleting(null)} onOpenChange={(o) => !o && setDeleting(null)} onConfirm={handleDelete} />
    </div>
  );
}