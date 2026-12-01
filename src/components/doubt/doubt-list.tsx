"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Doubt } from "@/types";
import { doubtService } from "@/services/doubt";
import { useMainContext } from "@/contexts/app-context";
import { useModalState } from "@/hooks/use-modal-state";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import DoubtDialog from "./doubt-dialog";
import DoubtRow from "./doubt-row";
import { ResolveDoubtDialog } from "./reolve-dailog";
import { DoubtView } from "./view-doubt";
import ConfirmDialog from "../system/confirm-dialog";

export default function DoubtList() {
  const { doubts } = useMainContext();
  const [editingDoubt, setEditingDoubt] = useState<Doubt | null>(null);
  const [selectedDoubtId, setSelectedDoubtId] = useState<string>("");
  const [filteredDoubts, setFilteredDoubts] = useState<Doubt[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const { modalState, closeModal, openModal, toggleModal } = useModalState({
    createEditOpen: false,
    deleteOpen: false,
    resolveOpen: false,
    viewOpen: false,
  });

  useEffect(() => {
    setFilteredDoubts(doubts ?? []);
  }, [doubts]);

  const total = doubts.length;
  const open = doubts.filter((d) => d.status === "open").length;
  const inReview = doubts.filter((d) => d.status === "in_review").length;
  const resolved = doubts.filter((d) => d.status === "resolved").length;

  const visibleDoubts = useMemo(() => {
    return filteredDoubts.filter((doubt) => {
      const matchesText = !search || doubt.title.toLowerCase().includes(search.toLowerCase()) || (doubt.details ?? "").toLowerCase().includes(search.toLowerCase());
      const matchesStatus = status === "all" || doubt.status === status;
      const matchesCategory = category === "all" || doubt.category === category;
      return matchesText && matchesStatus && matchesCategory;
    });
  }, [filteredDoubts, search, status, category]);

  const handleDelete = async () => {
    try {
      await doubtService.deleteDoubt(selectedDoubtId);
      toast.success("Doubt deleted");
      setSelectedDoubtId("");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to delete");
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total doubts" value={total} />
        <StatCard label="Open" value={open} tone="bg-chart-4/10 text-chart-4" />
        <StatCard label="In review" value={inReview} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Resolved" value={resolved} tone="bg-chart-3/10 text-chart-3" />
      </div>

      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
          <div className="relative w-full flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Search doubts..." value={search} className="w-full pl-9" onChange={(e) => setSearch(e.target.value)} />
          </div>
          <div className="grid w-full gap-3 sm:grid-cols-2 md:w-[280px]">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in_review">In review</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
              </SelectContent>
            </Select>
            <Select value={category} onValueChange={setCategory}>
              <SelectTrigger className="w-full"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                <SelectItem value="General">General</SelectItem>
                <SelectItem value="React">React</SelectItem>
                <SelectItem value="Next.js">Next.js</SelectItem>
                <SelectItem value="Firebase">Firebase</SelectItem>
                <SelectItem value="Algorithms">Algorithms</SelectItem>
                <SelectItem value="UI/UX">UI/UX</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button className="shrink-0" onClick={() => { setEditingDoubt(null); toggleModal("createEditOpen"); }}>
            <Plus className="h-4 w-4" /> Add doubt
          </Button>
        </CardContent>
      </Card>

      {visibleDoubts.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {visibleDoubts.map((doubt) => (
            <DoubtRow
              key={doubt.id}
              doubt={doubt}
              onEdit={() => { setEditingDoubt(doubt); openModal("createEditOpen"); }}
              onDelete={(id: string) => { setSelectedDoubtId(id); openModal("deleteOpen"); }}
              onResolve={() => { setEditingDoubt(doubt); openModal("resolveOpen"); }}
              onView={() => { setEditingDoubt(doubt); openModal("viewOpen"); }}
            />
          ))}
        </div>
      ) : (
        <EmptyState title="No doubts found" description={search || status !== "all" || category !== "all" ? "Try adjusting your search or filters." : "Capture your first doubt to track and resolve it."} />
      )}

      <DoubtDialog open={modalState.createEditOpen} onOpenChange={() => { closeModal("createEditOpen"); setEditingDoubt(null); }} editingDoubt={editingDoubt} onSave={() => setEditingDoubt(null)} />
      <ConfirmDialog open={modalState.deleteOpen} lockWhilePending onOpenChange={() => closeModal("deleteOpen")} destructive onConfirm={handleDelete} onCancel={() => { setSelectedDoubtId(""); closeModal("deleteOpen"); setEditingDoubt(null); }} />
      <ResolveDoubtDialog doubt={editingDoubt as any} open={modalState.resolveOpen} currentResolution={editingDoubt?.resolutionExplanation} onOpenChange={() => { closeModal("resolveOpen"); setEditingDoubt(null); }} />
      <DoubtView doubt={editingDoubt as any} open={modalState.viewOpen} onOpenChange={() => { closeModal("viewOpen"); setEditingDoubt(null); }} onResolve={setEditingDoubt} />
    </div>
  );
}