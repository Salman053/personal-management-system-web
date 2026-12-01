"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Edit, Calendar, User, Phone, MapPin } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { useMainContext } from "@/contexts/app-context";
import { Project, ProjectPayment } from "@/types";
import { useModalState } from "@/hooks/use-modal-state";
import { sendNotification } from "@/lib/sending-notification";
import { formatDate } from "@/lib/date-utility";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PaymentStatusCard from "@/components/projects/project-payment-card";
import TaskBoard from "@/components/task/task-board";
import { ProjectDialog } from "@/components/projects/project-dialog";
import { ProjectPaymentDialog } from "@/components/payment/project-payment-dialog";
import { CooldownButton } from "@/components/system/useCoolDownButton";

export default function ProjectManagementScreen() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const { projects, projectPayments }: { projects: Project[]; projectPayments: ProjectPayment[] } = useMainContext();
  const [project, setProject] = useState<Project | null>(null);
  const [payments, setPayments] = useState<ProjectPayment[]>([]);

  const { modalState, toggleModal } = useModalState({
    isEditDialogOpen: false,
    isPaymentDialogOpen: false,
  });

  useEffect(() => {
    if (projects && params.projectId) {
      const foundProject = projects.find((p: Project) => p.docId === params.projectId || p.id === params.projectId);
      setProject(foundProject || null);
    }
  }, [projects, params.projectId]);

  useEffect(() => {
    if (project?.id) {
      setPayments(projectPayments.filter((p: ProjectPayment) => p.projectId === project.id));
    } else {
      setPayments([]);
    }
  }, [project, projectPayments]);

  const calculatePayments = useCallback(() => {
    return payments.reduce((sum, p) => sum + Number(p.amount || 0), 0) + Number(project?.advanceAmount || 0);
  }, [payments, project?.advanceAmount]);

  const sendEmail = async () => {
    if (!project) return;
    const totalPaid = calculatePayments();
    const totalRemaining = Number(project.totalAmount || 0) - totalPaid;
    const paymentList = payments.length
      ? payments.map(
          (p) => `${p.description || "Payment"} - Rs. ${p.amount} (${p.medium}) dated: ${new Date(p.date).toDateString()}`
        )
      : ["No payments yet."];

    await sendNotification({
      type: "email",
      contacts: [{ email: project.clientEmail }],
      subject: "Project Payments Reminder",
      title: "Payment",
      message: `Project ${project.title} is ${project.status}. You have paid Rs. ${totalPaid}, and remaining is Rs. ${totalRemaining}.`,
      list: [
        ...paymentList,
        `${project.clientName} - Rs. ${project.advanceAmount} dated: ${formatDate(project.createdAt)}`,
      ],
      note: "Please make the remaining payment at your convenience.",
    });
  };

  if (!project) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col items-center justify-center gap-3 py-14 text-center">
          <p className="font-medium">Project not found</p>
          <p className="text-sm text-muted-foreground">The project may have been deleted or the link is invalid.</p>
          <Button variant="outline" onClick={() => router.push("/dashboard/projects")}>
            <ArrowLeft className="h-4 w-4" />
            Back to projects
          </Button>
        </CardContent>
      </Card>
    );
  }

  const statusVariant = project.status === "active" ? "default" : project.status === "completed" ? "secondary" : "outline";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border/60 pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground" onClick={() => router.push("/dashboard/projects")}>
            <ArrowLeft className="h-4 w-4" />
            Back to projects
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{project.title}</h1>
            <Badge variant={statusVariant as any} className="capitalize">{project.status}</Badge>
            <Badge variant="outline" className="capitalize">{project.type}</Badge>
          </div>
          {project.description && <p className="max-w-3xl text-sm text-muted-foreground">{project.description}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => toggleModal("isEditDialogOpen")}>
            <Edit className="h-4 w-4" />
            Edit project
          </Button>
          {project.type === "client" && project.clientEmail && (
            <CooldownButton label="Send reminder" cooldownMs={3600000} storageKey={`emailCooldown-${project.id}`} onClick={sendEmail} />
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {project.type === "client" && (
          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Client</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-start gap-2">
                <User className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div><p className="text-muted-foreground">Name</p><p className="font-medium">{project.clientName || "—"}</p></div>
              </div>
              <div className="flex items-start gap-2">
                <Phone className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{project.clientPhone || "—"}</p></div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div><p className="text-muted-foreground">Address</p><p className="font-medium">{project.clientAddress || "—"}</p></div>
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium">Timeline</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
              <div className="flex-1 space-y-2">
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Start</span><span className="font-medium">{project.startDate || "—"}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">End</span><span className="font-medium">{project.endDate || "Not set"}</span></div>
                <div className="flex justify-between gap-3"><span className="text-muted-foreground">Status</span><Badge variant={statusVariant as any} className="capitalize">{project.status}</Badge></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {project.type === "client" && (
          <PaymentStatusCard
            projectPayments={payments}
            onHistoryClick={() => router.push(`/dashboard/projects/${project.id}/history`)}
            onAddPaymentClick={() => toggleModal("isPaymentDialogOpen")}
            paymentData={project}
          />
        )}
      </div>

      <TaskBoard projectId={project.id as string} userId={user?.uid as string} />

      <ProjectDialog
        onOpenChange={() => toggleModal("isEditDialogOpen")}
        onSave={() => toggleModal("isEditDialogOpen")}
        open={modalState.isEditDialogOpen}
        project={project}
      />
      <ProjectPaymentDialog
        project={project}
        onSave={() => toggleModal("isPaymentDialogOpen")}
        open={modalState.isPaymentDialogOpen}
        onOpenChange={() => toggleModal("isPaymentDialogOpen")}
      />
    </div>
  );
}
