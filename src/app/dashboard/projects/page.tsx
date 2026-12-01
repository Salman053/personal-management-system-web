"use client";

import { useState } from "react";
import { Plus, Search, FolderKanban } from "lucide-react";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { projectsService } from "@/services/projects";
import { Project } from "@/types";
import { useModalState } from "@/hooks/use-modal-state";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { ProjectsTable } from "@/components/projects/projects-table";
import ConfirmDialog from "@/components/system/confirm-dialog";
import { CustomSelect } from "@/components/shared/custom-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

const statusOptions = [
  { label: "All status", value: "all" },
  { label: "Active", value: "active" },
  { label: "Completed", value: "completed" },
  { label: "Paused", value: "paused" },
];

const typeOptions = [
  { label: "All types", value: "all" },
  { label: "Client", value: "client" },
  { label: "Personal", value: "personal" },
];

export default function ProjectsPage() {
  const { projects } = useMainContext();
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "active" | "completed" | "paused">("all");
  const [filterType, setFilterType] = useState<"all" | "client" | "personal">("all");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { modalState, toggleModal } = useModalState({ isDeletingDialog: false });
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const handleCreateProject = () => {
    setSelectedProject(null);
    setIsDialogOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setSelectedProject(project);
    setIsDialogOpen(true);
  };

  const handleDeleteProject = async () => {
    if (!selectedProject) return;
    try {
      await projectsService.deleteProject(selectedProject.id);
      toast.success("Project deleted");
      toggleModal("isDeletingDialog");
      setSelectedProject(null);
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete project");
      console.error("Error deleting project:", error);
    }
  };

  const handleProjectSaved = () => {
    setIsDialogOpen(false);
    setSelectedProject(null);
  };

  const filteredProjects = projects.filter((project: any) => {
    const query = searchTerm.toLowerCase();
    const matchesSearch =
      project.title?.toLowerCase().includes(query) ||
      project.description?.toLowerCase().includes(query) ||
      project.clientName?.toLowerCase().includes(query);
    const matchesStatus = filterStatus === "all" || project.status === filterStatus;
    const matchesType = filterType === "all" || project.type === filterType;
    return matchesSearch && matchesStatus && matchesType;
  });

  const stats = {
    total: projects.length,
    active: projects.filter((p: any) => p.status === "active").length,
    completed: projects.filter((p: any) => p.status === "completed").length,
    client: projects.filter((p: any) => p.type === "client").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Projects"
        description="Track client and personal projects, status, and payment progress."
        icon={<FolderKanban className="h-5 w-5" />}
        actions={
          <Button onClick={handleCreateProject}>
            <Plus className="h-4 w-4" />
            New project
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total projects" value={stats.total} />
        <StatCard label="Active" value={stats.active} tone="bg-chart-3/10 text-chart-3" />
        <StatCard label="Completed" value={stats.completed} tone="bg-chart-1/10 text-chart-1" />
        <StatCard label="Client projects" value={stats.client} tone="bg-chart-2/10 text-chart-2" />
      </div>

      <Card className="border-border/70 shadow-none">
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search by title, description, or client..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
                aria-label="Search projects"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:w-[360px]">
              <CustomSelect
                value={filterStatus}
                options={statusOptions}
                onChange={(value) => setFilterStatus(value as any)}
                placeholder="Status"
              />
              <CustomSelect
                value={filterType}
                options={typeOptions}
                onChange={(value) => setFilterType(value as any)}
                placeholder="Type"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <ProjectsTable
        projects={filteredProjects}
        loading={false}
        onEdit={handleEditProject}
        onDelete={(projectId) => {
          const project = projects.find((p: any) => p.id === projectId || p.docId === projectId);
          setSelectedProject(project || ({ id: projectId } as Project));
          toggleModal("isDeletingDialog");
        }}
      />

      <ConfirmDialog
        requireText="Delete"
        onCancel={() => toggleModal("isDeletingDialog")}
        onConfirm={handleDeleteProject}
        open={modalState.isDeletingDialog}
        onOpenChange={() => toggleModal("isDeletingDialog")}
        destructive
        lockWhilePending
      />

      <ProjectDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        project={selectedProject}
        onSave={handleProjectSaved}
      />
    </div>
  );
}
