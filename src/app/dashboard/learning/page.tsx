"use client";

import { useState } from "react";
import { Plus, Search, BookOpen, Target, Award, TrendingUp } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";
import { useMainContext } from "@/contexts/app-context";
import { learningService } from "@/services/learning";
import { useModalState } from "@/hooks/use-modal-state";
import { LearningItem } from "@/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CustomSelect } from "@/components/shared/custom-select";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { LearningDialog } from "@/components/learning/learning-dialog";
import { LearningTree } from "@/components/learning/learning-tree";
import { LearningProgress } from "@/components/learning/learning-progress";
import { TemplateDialog } from "@/components/learning/template-dialog";

export default function LearningPage() {
  const { learning, loading } = useMainContext();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<"all" | "roadmap" | "topic" | "subtopic" | "note">("all");
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<LearningItem | null>(null);
  const [selectedParent, setSelectedParent] = useState<LearningItem | null>(null);
  const [deletingItem, setDeletingItem] = useState("");
  const [activeTab, setActiveTab] = useState("roadmaps");

  const { modalState, toggleModal } = useModalState({
    isDeleteModalOpen: false,
    isDialogModalOpen: false,
  });

  const handleCreateItem = (type: "roadmap" | "topic" | "subtopic" | "note", parent?: LearningItem) => {
    setEditingItem(null);
    setSelectedParent(parent || null);
    toggleModal("isDialogModalOpen");
  };

  const handleEditItem = (item: LearningItem) => {
    setEditingItem(item);
    setSelectedParent(null);
    toggleModal("isDialogModalOpen");
  };

  const handleDeleteItem = async () => {
    try {
      await learningService.deleteLearningItem(user?.uid as string, deletingItem);
      toast.success("Learning item deleted");
      toggleModal("isDeleteModalOpen");
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete item");
    } finally {
      setDeletingItem("");
    }
  };

  const handleItemSaved = () => {
    toggleModal("isDialogModalOpen");
    setEditingItem(null);
    setSelectedParent(null);
  };

  const handleToggleCompletion = async (itemId: string, completed: boolean) => {
    try {
      await learningService.updateLearningItem(itemId, { completed });
    } catch (error) {
      console.error("Error updating completion:", error);
    }
  };

  const handleUpdateProgress = async (itemId: string, progress: number) => {
    try {
      await learningService.updateLearningItem(itemId, { progress });
    } catch (error) {
      console.error("Error updating progress:", error);
    }
  };

  const handleTemplateSelected = () => {
    setIsTemplateDialogOpen(false);
  };

  const filteredItems = learning.filter((item: LearningItem) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = item.title.toLowerCase().includes(q) || item.description?.toLowerCase().includes(q);
    const matchesType = filterType === "all" || item.type === filterType;
    return matchesSearch && matchesType;
  });

  const roadmaps = filteredItems.filter((item: LearningItem) => item.type === "roadmap");
  const stats = {
    totalItems: learning.length,
    roadmaps: learning.filter((item: LearningItem) => item.type === "roadmap").length,
    completedItems: learning.filter((item: LearningItem) => item.completed).length,
    averageProgress:
      learning.length > 0
        ? Math.round(learning.reduce((sum: number, item: LearningItem) => sum + Number(item.progress || 0), 0) / learning.length)
        : 0,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Learning"
        description="Organize roadmaps, topics, and notes to track what you are learning."
        icon={<BookOpen className="h-5 w-5" />}
        actions={
          <>
            <Button variant="outline" onClick={() => setIsTemplateDialogOpen(true)}>
              <BookOpen className="h-4 w-4" />
              Use template
            </Button>
            <Button onClick={() => handleCreateItem("roadmap")}>
              <Plus className="h-4 w-4" />
              New roadmap
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Learning items" value={stats.totalItems} icon={<BookOpen className="h-4 w-4" />} />
        <StatCard label="Roadmaps" value={stats.roadmaps} icon={<Target className="h-4 w-4" />} tone="bg-chart-2/10 text-chart-2" />
        <StatCard label="Completed" value={stats.completedItems} icon={<Award className="h-4 w-4" />} tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="Average progress" value={`${stats.averageProgress}%`} icon={<TrendingUp className="h-4 w-4" />} tone="bg-primary/10 text-primary" />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="roadmaps">Roadmaps</TabsTrigger>
          <TabsTrigger value="progress">Progress overview</TabsTrigger>
        </TabsList>

        <TabsContent value="roadmaps" className="space-y-4">
          <Card className="border-border/70 shadow-none">
            <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search learning items..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
              <div className="md:w-52">
                <CustomSelect
                  onChange={(value) => setFilterType(value as any)}
                  options={[
                    { label: "All types", value: "all" },
                    { label: "Roadmaps", value: "roadmap" },
                    { label: "Topics", value: "topic" },
                    { label: "Subtopics", value: "subtopic" },
                    { label: "Notes", value: "note" },
                  ]}
                  value={filterType}
                />
              </div>
            </CardContent>
          </Card>

          <LearningTree
            loading={loading}
            items={learning}
            onDelete={(id) => {
              setDeletingItem(id);
              toggleModal("isDeleteModalOpen");
            }}
            roadmaps={roadmaps}
            onEdit={handleEditItem}
            onCreateChild={handleCreateItem}
            onToggleCompletion={handleToggleCompletion}
            onUpdateProgress={handleUpdateProgress}
          />
        </TabsContent>

        <TabsContent value="progress" className="space-y-4">
          <LearningProgress items={learning} />
        </TabsContent>
      </Tabs>

      <LearningDialog
        open={modalState.isDialogModalOpen}
        onOpenChange={() => toggleModal("isDialogModalOpen")}
        item={editingItem as any}
        parent={selectedParent}
        onSave={handleItemSaved}
      />
      <ConfirmDialog
        open={modalState.isDeleteModalOpen}
        onCancel={() => toggleModal("isDeleteModalOpen")}
        onConfirm={handleDeleteItem}
        lockWhilePending
        description="This will delete the item and its related topics, subtopics, and notes."
        requireText="Delete"
        destructive
      />

      <TemplateDialog
        open={isTemplateDialogOpen}
        onOpenChange={setIsTemplateDialogOpen}
        onTemplateSelected={handleTemplateSelected}
      />
    </div>
  );
}
