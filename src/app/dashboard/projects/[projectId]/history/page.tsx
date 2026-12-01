"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useMainContext } from "@/contexts/app-context";
import { Project, ProjectPayment } from "@/types";
import { projectsService } from "@/services/projects";
import { useModalState } from "@/hooks/use-modal-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import PaymentTimelineChart from "@/components/payment/PaymentTimeChart";
import { ProjectPaymentDialog } from "@/components/payment/project-payment-dialog";
import { PaymentTable } from "@/components/payment/payment-table";
import ConfirmDialog from "@/components/system/confirm-dialog";

export default function PaymentHistory() {
  const router = useRouter();
  const { projectPayments, projects, loading } = useMainContext();
  const [project, setProject] = useState<Project | null>(null);
  const [selectedPayment, setSelectedPayment] = useState<ProjectPayment | null>(null);
  const { modalState, toggleModal } = useModalState({
    isPaymentDialogOpen: false,
    isDeletionDialogOpen: false,
  });
  const params = useParams();

  const projectTxns = projectPayments?.filter((t: ProjectPayment) => t.projectId === params.projectId) || [];

  useEffect(() => {
    if (projects) {
      setProject(projects.find((p: Project) => p.id === (params.projectId as string)) || null);
    }
  }, [projects, params.projectId]);

  const handlePaymentDelete = async () => {
    try {
      await projectsService.deleteProjectPayment(selectedPayment?.id as string);
      toast.success("Payment deleted");
      toggleModal("isDeletionDialogOpen");
      setSelectedPayment(null);
    } catch (error: any) {
      toast.error(error?.message || "Failed to delete payment");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border-b border-border/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Button variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground" onClick={() => router.push(`/dashboard/projects/${params.projectId}`)}>
            <ArrowLeft className="h-4 w-4" />
            Back to project
          </Button>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Payment history</h1>
            <p className="mt-1 text-sm text-muted-foreground">{project?.title ? `Payments for ${project.title}.` : "Project payment records."}</p>
          </div>
        </div>
        <Button onClick={() => { setSelectedPayment(null); toggleModal("isPaymentDialogOpen"); }}>
          <Plus className="h-4 w-4" />
          Add payment
        </Button>
      </div>

      <Card className="border-border/70 shadow-none">
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-semibold">Timeline overview</CardTitle>
          <CardDescription>Payment activity over time.</CardDescription>
        </CardHeader>
        <CardContent className="pr-4 pl-0 sm:pr-6">
          <PaymentTimelineChart payments={projectTxns} />
        </CardContent>
      </Card>

      <PaymentTable
        loading={loading}
        onDelete={(payment) => {
          setSelectedPayment(payment);
          toggleModal("isDeletionDialogOpen");
        }}
        onEdit={(payment) => {
          setSelectedPayment(payment);
          toggleModal("isPaymentDialogOpen");
        }}
        payments={projectTxns}
      />

      <ProjectPaymentDialog
        project={project as any}
        payment={selectedPayment}
        onSave={() => {
          toggleModal("isPaymentDialogOpen");
          setSelectedPayment(null);
        }}
        open={modalState.isPaymentDialogOpen}
        onOpenChange={() => toggleModal("isPaymentDialogOpen")}
      />
      <ConfirmDialog
        requireText="Delete"
        open={modalState.isDeletionDialogOpen}
        onCancel={() => toggleModal("isDeletionDialogOpen")}
        destructive
        lockWhilePending
        onConfirm={handlePaymentDelete}
      />
    </div>
  );
}
