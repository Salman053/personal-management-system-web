"use client";

import type React from "react";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/auth-context";
import { projectsService } from "@/services/projects";
import { Project } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DateInput from "../ui/date-input";

interface ProjectDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project?: Project | null;
  onSave: () => void;
}

const emptyForm = {
  title: "",
  description: "",
  clientName: "",
  clientPhone: "",
  clientEmail: "",
  clientAddress: "",
  type: "personal" as "client" | "personal",
  status: "active" as "active" | "completed" | "paused",
  startDate: "",
  endDate: "",
  totalAmount: "",
  advanceAmount: "",
};

export function ProjectDialog({ open, onOpenChange, project, onSave }: ProjectDialogProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState(emptyForm);

  useEffect(() => {
    if (project) {
      setFormData({
        title: project.title || "",
        clientName: project?.clientName || "",
        clientAddress: project?.clientAddress || "",
        clientPhone: project?.clientPhone || "",
        clientEmail: project?.clientEmail || "",
        description: project.description || "",
        type: project.type || "personal",
        status: project.status || "active",
        startDate: project.startDate || "",
        endDate: project.endDate || "",
        totalAmount: project.totalAmount?.toString() || "",
        advanceAmount: project.advanceAmount?.toString() || "",
      });
    } else {
      setFormData({
        ...emptyForm,
        startDate: new Date().toISOString().split("T")[0],
      });
    }
  }, [project, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (formData.type === "client" && formData.clientPhone.length < 11) {
      toast.error("Please enter a valid client phone number");
      return;
    }

    setLoading(true);
    try {
      const projectData: Project = {
        title: formData.title,
        description: formData.description,
        type: formData.type,
        status: formData.status,
        startDate: formData.startDate || "",
        clientAddress: formData.clientAddress || "",
        clientName: formData.clientName || "",
        clientPhone: formData.clientPhone || "",
        clientEmail: formData.clientEmail || "",
        endDate: formData.endDate || "",
        totalAmount: formData.totalAmount ? Number.parseFloat(formData.totalAmount) : 0,
        advanceAmount: formData.advanceAmount ? Number.parseFloat(formData.advanceAmount) : 0,
      };

      if (project) {
        await projectsService.updateProject(project.docId as string, projectData);
        toast.success("Project updated");
      } else {
        await projectsService.createProject(user.uid, {
          ...projectData,
          userId: user.uid,
          createdAt: new Date(),
          updatedAt: new Date(),
        } as any);
        toast.success("Project created");
      }
      onSave();
    } catch (error: any) {
      console.error("Error saving project:", error);
      toast.error(error?.message || "Failed to save project");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{project ? "Edit project" : "Create project"}</DialogTitle>
          <DialogDescription>
            {project ? "Update project details and client information." : "Add a project to track progress, dates, and payments."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="title">Project title</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleChange("title", e.target.value)}
                placeholder="Website redesign, mobile app, personal goal..."
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="type">Project type</Label>
              <Select value={formData.type} onValueChange={(value) => handleChange("type", value)}>
                <SelectTrigger id="type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="personal">Personal</SelectItem>
                  <SelectItem value="client">Client</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="paused">Paused</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {formData.type === "client" && (
            <div className="grid gap-4 rounded-lg border border-border/70 bg-muted/20 p-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="clientName">Client name</Label>
                <Input
                  id="clientName"
                  value={formData.clientName}
                  onChange={(e) => handleChange("clientName", e.target.value)}
                  placeholder="Client name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="clientPhone">Client phone</Label>
                <Input
                  id="clientPhone"
                  type="tel"
                  value={formData.clientPhone}
                  onChange={(e) => handleChange("clientPhone", e.target.value)}
                  placeholder="03XXXXXXXXX"
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="clientEmail">Client email</Label>
                <Input
                  id="clientEmail"
                  type="email"
                  value={formData.clientEmail}
                  onChange={(e) => handleChange("clientEmail", e.target.value)}
                  placeholder="client@example.com"
                  required
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="clientAddress">Client address</Label>
                <Textarea
                  id="clientAddress"
                  value={formData.clientAddress}
                  onChange={(e) => handleChange("clientAddress", e.target.value)}
                  placeholder="Optional address or notes"
                  rows={2}
                />
              </div>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="startDate">Start date</Label>
              <DateInput id="startDate" value={formData.startDate} onChange={(e) => handleChange("startDate", e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate">End date <span className="text-muted-foreground font-normal">(optional)</span></Label>
              <DateInput id="endDate" value={formData.endDate} onChange={(e) => handleChange("endDate", e.target.value)} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              placeholder="What is this project about?"
              rows={3}
            />
          </div>

          {formData.type === "client" && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="totalAmount">Total amount (Rs)</Label>
                <Input
                  id="totalAmount"
                  type="number"
                  min={0}
                  step="1"
                  value={formData.totalAmount}
                  onChange={(e) => handleChange("totalAmount", e.target.value)}
                  placeholder="0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="advanceAmount">Paid amount (Rs)</Label>
                <Input
                  id="advanceAmount"
                  type="number"
                  min={0}
                  step="1"
                  value={formData.advanceAmount}
                  onChange={(e) => handleChange("advanceAmount", e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {project ? "Update project" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
