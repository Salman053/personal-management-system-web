"use client";

import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMainContext } from "@/contexts/app-context";
import { Project, ProjectPayment } from "@/types";
import { ActionMenu } from "../ui/action-menu";

interface ProjectsTableProps {
  projects: Project[];
  loading: boolean;
  onEdit: (project: Project) => void;
  onDelete: (projectId: string) => void;
}

function statusVariant(status: string): "default" | "secondary" | "outline" {
  if (status === "active") return "default";
  if (status === "completed") return "secondary";
  return "outline";
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatAmount(value?: number) {
  if (!value) return "—";
  return `Rs. ${Number(value).toLocaleString()}`;
}

export function ProjectsTable({ projects, loading, onEdit, onDelete }: ProjectsTableProps) {
  const router = useRouter();
  const { projectPayments } = useMainContext();

  const handleViewDetails = (project: Project) => {
    router.push(`/dashboard/projects/${project.id}`);
  };

  if (loading) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex h-40 items-center justify-center p-6">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" />
        </CardContent>
      </Card>
    );
  }

  if (projects.length === 0) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="py-12 text-center">
          <h3 className="text-base font-medium text-foreground">No projects found</h3>
          <p className="mt-1 text-sm text-muted-foreground">Create a project or adjust your filters.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 gap-3 md:hidden">
        {projects.map((project) => {
          const paidAmount =
            Number(project.advanceAmount || 0) +
            projectPayments
              .filter((p: ProjectPayment) => p.projectId === project.id)
              .reduce((sum: number, p: ProjectPayment) => sum + Number(p.amount || 0), 0);
          return (
            <Card key={project.id} className="border-border/70 shadow-none">
              <CardContent className="space-y-2 p-3">
                <div className="flex items-start justify-between gap-2">
                  <button type="button" onClick={() => handleViewDetails(project)} className="min-w-0 text-left">
                    <p className="truncate text-sm font-medium text-foreground">{project.title}</p>
                    <p className="truncate text-[11px] text-muted-foreground">{project.clientName || project.type}</p>
                  </button>
                  <ActionMenu item={project} onView={() => handleViewDetails(project)} onEdit={() => onEdit(project)} onDelete={() => onDelete(project.id as string)} />
                </div>
                <div className="flex flex-wrap gap-1">
                  <Badge variant={statusVariant(project.status)} className="capitalize text-[10px]">{project.status}</Badge>
                  <Badge variant="outline" className="capitalize text-[10px]">{project.type}</Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {project.totalAmount ? <span className="font-medium text-foreground">{formatAmount(project.totalAmount)}</span> : "No budget"}
                  {project.totalAmount ? <span> � Paid {formatAmount(paidAmount)}</span> : null}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Card className="hidden border-border/70 shadow-none md:block">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="min-w-[240px] pl-6">Project</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Start</TableHead>
                  <TableHead>End</TableHead>
                  <TableHead>Budget</TableHead>
                  <TableHead className="w-[56px] pr-6"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => {
                  const paidAmount =
                    Number(project.advanceAmount || 0) +
                    projectPayments
                      .filter((p: ProjectPayment) => p.projectId === project.id)
                      .reduce((sum: number, p: ProjectPayment) => sum + Number(p.amount || 0), 0);
                  return (
                    <TableRow key={project.id} className="group">
                      <TableCell className="pl-6">
                        <button type="button" onClick={() => handleViewDetails(project)} className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm">
                          <div className="font-medium text-foreground hover:text-primary">{project.title}</div>
                          <div className="mt-0.5 max-w-[320px] truncate text-sm text-muted-foreground">{project.description || project.clientName || "No description"}</div>
                        </button>
                      </TableCell>
                      <TableCell><Badge variant="outline" className="capitalize">{project.type}</Badge></TableCell>
                      <TableCell><Badge variant={statusVariant(project.status)} className="capitalize">{project.status}</Badge></TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(project.startDate)}</TableCell>
                      <TableCell className="text-muted-foreground">{formatDate(project.endDate)}</TableCell>
                      <TableCell>
                        {project.totalAmount ? (
                          <div className="space-y-0.5">
                            <div className="font-medium tabular-nums">{formatAmount(project.totalAmount)}</div>
                            <div className="text-xs text-muted-foreground tabular-nums">Paid {formatAmount(paidAmount)}</div>
                          </div>
                        ) : <span className="text-muted-foreground">�</span>}
                      </TableCell>
                      <TableCell className="pr-6"><ActionMenu item={project} onView={() => handleViewDetails(project)} onEdit={() => onEdit(project)} onDelete={() => onDelete(project.id as string)} /></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </>
  );
}
