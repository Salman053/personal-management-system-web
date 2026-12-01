"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Wrench, Car, CalendarClock, AlertTriangle, Trash2, Edit } from "lucide-react";
import { format, differenceInCalendarDays } from "date-fns";
import { toast } from "sonner";
import type { MaintenanceAsset, MaintenanceServiceRecord } from "@/types";
import { maintenanceService } from "@/services/maintenance";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { AssetDialog } from "@/components/maintenance/asset-dialog";
import { ServiceRecordDialog } from "@/components/maintenance/service-dialog";

const statusTone: Record<MaintenanceServiceRecord["status"], string> = {
  upcoming: "text-chart-2 border-chart-2/30 bg-chart-2/10",
  due: "text-chart-4 border-chart-4/30 bg-chart-4/10",
  overdue: "text-destructive border-destructive/30 bg-destructive/10",
  completed: "text-chart-3 border-chart-3/30 bg-chart-3/10",
};

export default function MaintenancePage() {
  const { user } = useAuth();
  const [assets, setAssets] = useState<MaintenanceAsset[]>([]);
  const [records, setRecords] = useState<MaintenanceServiceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [editingAsset, setEditingAsset] = useState<MaintenanceAsset | null>(null);
  const [editingRecord, setEditingRecord] = useState<MaintenanceServiceRecord | null>(null);
  const [deletingAsset, setDeletingAsset] = useState<MaintenanceAsset | null>(null);
  const [deletingRecord, setDeletingRecord] = useState<MaintenanceServiceRecord | null>(null);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [a, r] = await Promise.all([maintenanceService.getAssets(), maintenanceService.getServiceRecords()]);
      setAssets(a);
      setRecords(r);
    } catch (e) { console.error(e); toast.error("Failed to load maintenance data"); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const stats = useMemo(() => {
    const now = new Date();
    const open = records.filter((r) => r.status !== "completed");
    return {
      assets: assets.length,
      upcoming: open.filter((r) => r.status === "upcoming").length,
      due: open.filter((r) => r.status === "due" || (r.dueDate && differenceInCalendarDays(new Date(r.dueDate), now) <= 7 && differenceInCalendarDays(new Date(r.dueDate), now) >= 0)).length,
      overdue: open.filter((r) => r.status === "overdue" || (r.dueDate && differenceInCalendarDays(new Date(r.dueDate), now) < 0)).length,
    };
  }, [assets, records]);

  const handleDeleteAsset = async () => {
    if (!deletingAsset) return;
    try { await maintenanceService.deleteAsset(deletingAsset.id); toast.success("Asset moved to trash"); setDeletingAsset(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to delete asset"); }
  };

  const handleDeleteRecord = async () => {
    if (!deletingRecord) return;
    try { await maintenanceService.deleteServiceRecord(deletingRecord.id); toast.success("Service record moved to trash"); setDeletingRecord(null); await load(); }
    catch (e) { console.error(e); toast.error("Failed to delete service record"); }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance"
        description="Track service schedules for vehicles, bikes, appliances, and any equipment."
        icon={<Wrench className="h-5 w-5" />}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => { setEditingAsset(null); setAssetDialogOpen(true); }}><Car className="h-4 w-4" />Add asset</Button>
            <Button onClick={() => { setEditingRecord(null); setServiceDialogOpen(true); }} disabled={assets.length === 0}><Plus className="h-4 w-4" />Add service</Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Assets" value={stats.assets} icon={<Car className="h-4 w-4" />} />
        <StatCard label="Upcoming" value={stats.upcoming} icon={<CalendarClock className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Due soon" value={stats.due} icon={<AlertTriangle className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="Overdue" value={stats.overdue} icon={<AlertTriangle className="h-4 w-4" />} tone="bg-destructive/10 text-destructive" />
      </div>

      <Tabs defaultValue="schedule" className="space-y-4">
        <TabsList>
          <TabsTrigger value="schedule">Service schedule</TabsTrigger>
          <TabsTrigger value="assets">Assets</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="space-y-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
          ) : records.length === 0 ? (
            <EmptyState icon={<Wrench className="h-6 w-6" />} title="No service records" description={assets.length === 0 ? "Add an asset first, then schedule services like oil changes or inspections." : "Add a service record to track maintenance."} action={assets.length > 0 ? <Button onClick={() => { setEditingRecord(null); setServiceDialogOpen(true); }}><Plus className="h-4 w-4" />Add service</Button> : <Button onClick={() => { setEditingAsset(null); setAssetDialogOpen(true); }}><Car className="h-4 w-4" />Add asset</Button>} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {records.map((r) => (
                <Card key={r.id} className="border-border/70 shadow-none">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-2">
                        <CardTitle className="text-base font-semibold">{r.serviceType}</CardTitle>
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant="outline">{r.assetName}</Badge>
                          <Badge variant="outline" className={`capitalize ${statusTone[r.status]}`}>{r.status}</Badge>
                        </div>
                      </div>
                      <div className="flex shrink-0 gap-0.5">
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditingRecord(r); setServiceDialogOpen(true); }} aria-label="Edit service record"><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingRecord(r)} aria-label="Delete service record"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm">
                    {r.dueDate && <div className="flex justify-between"><span className="text-muted-foreground">Due date</span><span>{format(new Date(r.dueDate), "MMM d, yyyy")}</span></div>}
                    {r.completedDate && <div className="flex justify-between"><span className="text-muted-foreground">Completed</span><span>{format(new Date(r.completedDate), "MMM d, yyyy")}</span></div>}
                    {r.dueMileage != null && <div className="flex justify-between"><span className="text-muted-foreground">Mileage/km</span><span>{r.dueMileage.toLocaleString()}</span></div>}
                    {r.cost != null && <div className="flex justify-between"><span className="text-muted-foreground">Cost</span><span>Rs. {r.cost.toLocaleString()}</span></div>}
                    {r.intervalDays != null && <div className="flex justify-between"><span className="text-muted-foreground">Repeats every</span><span>{r.intervalDays} days</span></div>}
                    {r.notes && <p className="pt-1 text-xs text-muted-foreground line-clamp-2">{r.notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="assets" className="space-y-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>
          ) : assets.length === 0 ? (
            <EmptyState icon={<Car className="h-6 w-6" />} title="No assets yet" description="Add a car, bike, appliance, or any equipment you want to maintain." action={<Button onClick={() => { setEditingAsset(null); setAssetDialogOpen(true); }}><Car className="h-4 w-4" />Add asset</Button>} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
              {assets.map((a) => (
                <Card key={a.id} className="border-border/70 shadow-none">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <CardTitle className="text-base font-semibold">{a.name}</CardTitle>
                        <div className="flex flex-wrap gap-1.5"><Badge variant="outline">{a.type}</Badge>{a.identifier && <Badge variant="secondary">{a.identifier}</Badge>}</div>
                      </div>
                      <div className="flex shrink-0 gap-0.5">
                        <Button variant="ghost" size="icon" className="size-8" onClick={() => { setEditingAsset(a); setAssetDialogOpen(true); }} aria-label="Edit asset"><Edit className="h-4 w-4" /></Button>
                        <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-destructive" onClick={() => setDeletingAsset(a)} aria-label="Delete asset"><Trash2 className="h-4 w-4" /></Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-1 text-sm text-muted-foreground">
                    {a.makeModel && <p><span className="font-medium text-foreground">Model:</span> {a.makeModel}</p>}
                    {a.notes && <p className="line-clamp-2">{a.notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      <AssetDialog open={assetDialogOpen} onOpenChange={setAssetDialogOpen} asset={editingAsset} onSaved={load} />
      <ServiceRecordDialog open={serviceDialogOpen} onOpenChange={setServiceDialogOpen} record={editingRecord} assets={assets} onSaved={load} />
      <ConfirmDialog open={!!deletingAsset} destructive lockWhilePending onCancel={() => setDeletingAsset(null)} onOpenChange={(o) => !o && setDeletingAsset(null)} onConfirm={handleDeleteAsset} />
      <ConfirmDialog open={!!deletingRecord} destructive lockWhilePending onCancel={() => setDeletingRecord(null)} onOpenChange={(o) => !o && setDeletingRecord(null)} onConfirm={handleDeleteRecord} />
    </div>
  );
}