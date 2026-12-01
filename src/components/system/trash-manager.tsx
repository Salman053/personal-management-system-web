"use client";

import { useEffect, useState } from "react";
import { Trash2, RotateCcw, XCircle } from "lucide-react";
import { toast } from "sonner";
import { notesService } from "@/services/notes";
import { contactsService } from "@/services/contacts";
import { habitService } from "@/services/habits";
import { subscriptionsService } from "@/services/subscriptions";
import { budgetsService } from "@/services/budgets";
import { recurringTransactionsService } from "@/services/recurring-transactions";
import { maintenanceService } from "@/services/maintenance";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import ConfirmDialog from "@/components/system/confirm-dialog";

type TrashItem = {
  id: string;
  kind: string;
  label: string;
  deletedAt?: Date;
  restore: () => Promise<void>;
  remove: () => Promise<void>;
};

export function TrashManager() {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [perma, setPerma] = useState<TrashItem | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const safe = async <T,>(fn: any, fallback: T): Promise<T> => { try { return typeof fn === "function" ? await fn() : fallback; } catch { return fallback; } };
      const [notes, contacts, goals, subs, budgets, rules, assets, services] = await Promise.all([
        safe(() => (notesService as any).getDeletedNotes?.(), []),
        safe(() => (contactsService as any).getDeletedContacts?.(), []),
        safe(() => (habitService as any).getDeletedGoals?.(), []),
        safe(() => (subscriptionsService as any).getDeletedSubscriptions?.(), []),
        safe(() => (budgetsService as any).getDeletedBudgets?.(), []),
        safe(() => (recurringTransactionsService as any).getDeletedRules?.(), []),
        safe(() => (maintenanceService as any).getDeletedAssets?.(), []),
        safe(() => (maintenanceService as any).getDeletedServiceRecords?.(), []),
      ]);
      const mapped: TrashItem[] = [
        ...notes.map((n) => ({ id: n.id, kind: "Note", label: n.title || "Untitled note", deletedAt: n.deletedAt, restore: () => notesService.restoreNote(n.id), remove: () => notesService.permanentlyDeleteNote(n.id) })),
        ...contacts.map((c) => ({ id: c.id, kind: "Contact", label: c.name, deletedAt: c.deletedAt, restore: () => contactsService.restoreContact(c.id), remove: () => contactsService.permanentlyDeleteContact(c.id) })),
        ...goals.map((g) => ({ id: g.id, kind: "Goal", label: g.title, deletedAt: g.deletedAt, restore: () => habitService.restoreGoal(g.id), remove: () => habitService.permanentlyDeleteGoal(g.id) })),
        ...subs.map((s) => ({ id: s.id, kind: "Subscription", label: s.name, deletedAt: s.deletedAt, restore: () => subscriptionsService.restoreSubscription(s.id), remove: () => subscriptionsService.permanentlyDeleteSubscription(s.id) })),
        ...budgets.map((b) => ({ id: b.id, kind: "Budget", label: `${b.category} (${b.month}/${b.year})`, deletedAt: b.deletedAt, restore: () => budgetsService.restoreBudget(b.id), remove: () => budgetsService.permanentlyDeleteBudget(b.id) })),
        ...rules.map((r) => ({ id: r.id, kind: "Recurring rule", label: `${r.category} (${r.frequency})`, deletedAt: r.deletedAt, restore: () => recurringTransactionsService.restoreRule(r.id), remove: () => recurringTransactionsService.permanentlyDeleteRule(r.id) })),
        ...assets.map((a) => ({ id: a.id, kind: "Maintenance asset", label: a.name, deletedAt: a.deletedAt, restore: () => maintenanceService.restoreAsset(a.id), remove: () => maintenanceService.permanentlyDeleteAsset(a.id) })),
        ...services.map((s) => ({ id: s.id, kind: "Maintenance service", label: `${s.serviceType} - ${s.assetName}`, deletedAt: s.deletedAt, restore: () => maintenanceService.restoreServiceRecord(s.id), remove: () => maintenanceService.permanentlyDeleteServiceRecord(s.id) })),
      ].sort((a, b) => (b.deletedAt?.getTime() || 0) - (a.deletedAt?.getTime() || 0));
      setItems(mapped);
    } catch (e) {
      console.error(e);
      toast.error("Failed to load trash");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const restore = async (item: TrashItem) => {
    try { await item.restore(); toast.success("Item restored"); await load(); }
    catch (e) { console.error(e); toast.error("Failed to restore item"); }
  };

  const remove = async () => {
    if (!perma) return;
    try { await perma.remove(); toast.success("Item permanently deleted"); setPerma(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to permanently delete item"); }
  };

  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base font-semibold"><Trash2 className="h-4 w-4 text-muted-foreground" />Trash</CardTitle>
        <CardDescription>Restore accidentally deleted items, or remove them permanently.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex h-24 items-center justify-center"><div className="h-6 w-6 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Trash is empty.</p>
        ) : (
          <div className="space-y-2">
            {items.slice(0, 20).map((item) => (
              <div key={`${item.kind}-${item.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3 py-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium">{item.label}</p>
                    <Badge variant="outline" className="shrink-0">{item.kind}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{item.deletedAt ? `Deleted ${item.deletedAt.toLocaleDateString()}` : "Deleted"}</p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <Button variant="ghost" size="icon" className="size-8" onClick={() => restore(item)} aria-label="Restore item"><RotateCcw className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setPerma(item)} aria-label="Delete permanently"><XCircle className="h-4 w-4" /></Button>
                </div>
              </div>
            ))}
            {items.length > 20 && <p className="text-xs text-muted-foreground">Showing 20 of {items.length} deleted items.</p>}
          </div>
        )}
      </CardContent>
      <ConfirmDialog open={!!perma} destructive lockWhilePending onCancel={() => setPerma(null)} onOpenChange={(o) => !o && setPerma(null)} onConfirm={remove} />
    </Card>
  );
}