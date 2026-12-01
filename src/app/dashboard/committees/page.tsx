"use client";

import { useState } from "react";
import { Plus, Users, User, Search, PiggyBank, Wallet } from "lucide-react";
import { useMainContext } from "@/contexts/app-context";
import { useAuth } from "@/contexts/auth-context";
import { Committee } from "@/types/committee";
import { createCommittee, updateCommittee, deleteCommittee } from "@/services/committee";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { CommitteeCard } from "@/components/committee/committee-card";
import { CommitteeDialog } from "@/components/committee/committee-dialog";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { EmptyState } from "@/components/shared/empty-state";

export default function CommitteesPage() {
  const { committees = [], committeeMembers = [] } = useMainContext();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "group" | "solo">("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingCommittee, setEditingCommittee] = useState<Committee | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleOpenCreate = () => {
    setEditingCommittee(null);
    setIsDialogOpen(true);
  };

  const handleOpenEdit = (committee: Committee) => {
    setEditingCommittee(committee);
    setIsDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingId) return;
    try {
      await deleteCommittee(deletingId);
      setDeletingId(null);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveCommittee = async (data: Partial<Committee>) => {
    if (!user?.uid) return;
    if (editingCommittee) {
      await updateCommittee(editingCommittee.id, data);
    } else {
      await createCommittee({
        userId: user.uid,
        name: data.name || "New Committee",
        description: data.description || "",
        mode: data.mode || "group",
        monthlyContribution: data.monthlyContribution || 10000,
        currency: data.currency || "PKR",
        totalDurationMonths: data.totalDurationMonths || 12,
        startMonth: data.startMonth || new Date().toISOString().substring(0, 7),
        drawMechanism: data.drawMechanism || "lucky_draw",
        gracePeriodDays: data.gracePeriodDays || 5,
        lateFeeAmount: data.lateFeeAmount || 0,
        status: "active",
      });
    }
  };

  const filteredCommittees = committees.filter((c: Committee) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch = c.name.toLowerCase().includes(q) || c.description?.toLowerCase().includes(q);
    const matchesTab = activeTab === "all" ? true : c.mode === activeTab;
    return matchesSearch && matchesTab;
  });

  const totalGroupCommittees = committees.filter((c: Committee) => c.mode === "group").length;
  const totalSoloSavings = committees.filter((c: Committee) => c.mode === "solo").length;
  const totalMonthlyVolume = committees.reduce((sum: number, c: Committee) => sum + (c.monthlyContribution || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Committees & Savings"
        description="Manage rotating group committees or disciplined solo savings plans."
        icon={<PiggyBank className="h-5 w-5" />}
        actions={
          <Button onClick={handleOpenCreate}>
            <Plus className="h-4 w-4" />
            New plan
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 sm:grid-cols-3">
        <StatCard label="Group committees" value={totalGroupCommittees} icon={<Users className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Solo savings plans" value={totalSoloSavings} icon={<User className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="Monthly pool volume" value={`PKR ${totalMonthlyVolume.toLocaleString()}`} icon={<Wallet className="h-4 w-4" />} tone="bg-chart-4/10 text-chart-4" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Search plans..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
        </div>
        <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as any)}>
          <TabsList>
            <TabsTrigger value="all">All ({committees.length})</TabsTrigger>
            <TabsTrigger value="group">Group ({totalGroupCommittees})</TabsTrigger>
            <TabsTrigger value="solo">Solo ({totalSoloSavings})</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {filteredCommittees.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-6 w-6" />}
          title="No plans found"
          description={searchQuery ? "Try a different search term." : "Create your first committee or solo savings plan to start tracking payments."}
          action={!searchQuery ? <Button onClick={handleOpenCreate}><Plus className="h-4 w-4" />Create plan</Button> : undefined}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {filteredCommittees.map((committee: Committee) => {
            const membersCount = committeeMembers.filter((m: any) => m.committeeId === committee.id).length;
            return (
              <CommitteeCard
                key={committee.id}
                committee={committee}
                memberCount={membersCount}
                onEdit={handleOpenEdit}
                onDelete={(id) => setDeletingId(id)}
              />
            );
          })}
        </div>
      )}

      <CommitteeDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} committee={editingCommittee} onSave={handleSaveCommittee} />
      <ConfirmDialog open={!!deletingId} onCancel={() => setDeletingId(null)} onConfirm={handleDelete} destructive requireText="Delete" />
    </div>
  );
}
