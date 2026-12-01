"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, LayoutDashboard, List, Upload } from "lucide-react";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { EmailTemplate } from "@/types";
import { TemplateDashboard } from "./template-dashboard";
import { TemplateList } from "./template-list";
import { TemplateEditor } from "./template-editor";
import { TemplatePreviewModal } from "./template-preview-modal";
import { TemplateSharing } from "./template-sharing";
import { TemplateImport } from "./template-import";

interface TemplateManagerProps {
  className?: string;
}

export function TemplateManager({ className = "" }: TemplateManagerProps) {
  const searchParams = useSearchParams();
  const shouldCreateNew = searchParams.get("create") === "true";
  const [activeTab, setActiveTab] = useState(shouldCreateNew ? "editor" : "dashboard");
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<EmailTemplate | null>(null);
  const [sharingTemplate, setSharingTemplate] = useState<EmailTemplate | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [showSharingModal, setShowSharingModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  useEffect(() => {
    if (shouldCreateNew) {
      const url = new URL(window.location.href);
      url.searchParams.delete("create");
      window.history.replaceState({}, "", url.toString());
    }
  }, [shouldCreateNew]);

  const handleCreateNew = () => { setEditingTemplate(null); setActiveTab("editor"); };
  const handleEditTemplate = (template: EmailTemplate) => { setEditingTemplate(template); setActiveTab("editor"); };
  const handlePreviewTemplate = (template: EmailTemplate) => { setPreviewTemplate(template); setShowPreviewModal(true); };
  const handleShareTemplate = (template: EmailTemplate) => { setSharingTemplate(template); setShowSharingModal(true); };
  const handleSaveTemplate = () => { setEditingTemplate(null); setActiveTab("list"); toast.success("Template saved"); };
  const handleCancelEdit = () => { setEditingTemplate(null); setActiveTab("list"); };
  const handleImportSuccess = (templates: EmailTemplate[]) => { setActiveTab("list"); toast.success(`${templates.length} templates imported`); };

  return (
    <div className={className}>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <TabsList>
            <TabsTrigger value="dashboard" className="gap-2"><LayoutDashboard className="h-4 w-4" />Dashboard</TabsTrigger>
            <TabsTrigger value="list" className="gap-2"><List className="h-4 w-4" />Templates</TabsTrigger>
            <TabsTrigger value="editor" className="gap-2"><Plus className="h-4 w-4" />{editingTemplate ? "Edit" : "Create"}</TabsTrigger>
          </TabsList>

          {activeTab !== "editor" && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowImportModal(true)} size="sm"><Upload className="h-4 w-4" />Import</Button>
              <Button onClick={handleCreateNew} size="sm"><Plus className="h-4 w-4" />New template</Button>
            </div>
          )}
        </div>

        <TabsContent value="dashboard" className="space-y-6">
          <TemplateDashboard onCreateNew={handleCreateNew} onEditTemplate={handleEditTemplate} onPreviewTemplate={handlePreviewTemplate} />
        </TabsContent>
        <TabsContent value="list" className="space-y-6">
          <TemplateList onCreateNew={handleCreateNew} onEditTemplate={handleEditTemplate} onPreviewTemplate={handlePreviewTemplate} onShareTemplate={handleShareTemplate} />
        </TabsContent>
        <TabsContent value="editor" className="space-y-6">
          <TemplateEditor template={editingTemplate || undefined} onSave={handleSaveTemplate} onCancel={handleCancelEdit} onPreview={handlePreviewTemplate} />
        </TabsContent>
      </Tabs>

      <TemplatePreviewModal template={previewTemplate} isOpen={showPreviewModal} onClose={() => { setShowPreviewModal(false); setPreviewTemplate(null); }} />
      <TemplateSharing template={sharingTemplate} isOpen={showSharingModal} onClose={() => { setShowSharingModal(false); setSharingTemplate(null); }} />
      <TemplateImport isOpen={showImportModal} onClose={() => setShowImportModal(false)} onImportSuccess={handleImportSuccess} />
    </div>
  );
}