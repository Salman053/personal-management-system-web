"use client";

import type React from "react";
import { useRef, useState } from "react";
import { Upload, FileText, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { TemplateValidator } from "@/lib/validation";
import { EmailTemplate, TemplateFormData } from "@/types";
import { useAuth } from "@/contexts/auth-context";
import { TemplateService } from "@/services/templates";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface TemplateImportProps {
  isOpen: boolean;
  onClose: () => void;
  onImportSuccess?: (templates: EmailTemplate[]) => void;
}

export function TemplateImport({ isOpen, onClose, onImportSuccess }: TemplateImportProps) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importText, setImportText] = useState("");
  const [parsedTemplates, setParsedTemplates] = useState<TemplateFormData[]>([]);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  const parseTextTemplate = (text: string) => {
    const lines = text.split("\n");
    let title = "";
    let subject = "";
    let body = "";
    let inBody = false;
    for (const line of lines) {
      if (line.startsWith("Title:")) title = line.replace("Title:", "").trim();
      else if (line.startsWith("Subject:")) subject = line.replace("Subject:", "").trim();
      else if (line.startsWith("Body:")) inBody = true;
      else if (inBody) body += line + "\n";
    }
    return { title: title || "Imported Template", subject, body: body.trim(), category: "Custom", type: "standard" };
  };

  const parseImportText = (text: string) => {
    try {
      setValidationErrors([]);
      let templates: any[];
      try { const parsed = JSON.parse(text); templates = Array.isArray(parsed) ? parsed : [parsed]; }
      catch { templates = [parseTextTemplate(text)]; }

      const validTemplates: TemplateFormData[] = [];
      const errors: string[] = [];
      templates.forEach((template, index) => {
        try {
          const templateData: TemplateFormData = {
            title: template.title || `Imported Template ${index + 1}`,
            category: template.category || "Custom",
            subject: template.subject || "",
            body: template.body || "",
            type: template.type || "standard",
            tags: template.tags || [],
          };
          const errs = TemplateValidator.validateTemplate(templateData);
          if (errs.length > 0) errors.push(`Template ${index + 1}: ${errs.map((e) => e.message).join(", ")}`);
          else validTemplates.push(templateData);
        } catch { errors.push(`Template ${index + 1}: Invalid format`); }
      });
      setParsedTemplates(validTemplates);
      setValidationErrors(errors);
    } catch {
      setValidationErrors(["Invalid format. Provide valid JSON or a plain text template."]);
      setParsedTemplates([]);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => { const content = e.target?.result as string; setImportText(content); parseImportText(content); };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (!user || parsedTemplates.length === 0) return;
    setIsImporting(true);
    try {
      const importedTemplates: EmailTemplate[] = [];
      for (const templateData of parsedTemplates) {
        const templateId = await TemplateService.createTemplate(user.uid, templateData);
        const template = await TemplateService.getTemplate(user.uid, templateId);
        if (template) importedTemplates.push(template);
      }
      toast.success(`Imported ${importedTemplates.length} templates`);
      onImportSuccess?.(importedTemplates);
      onClose();
      setImportText(""); setParsedTemplates([]); setValidationErrors([]);
    } catch (error) {
      console.error("Error importing templates:", error);
      toast.error("Failed to import templates");
    } finally { setIsImporting(false); }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import templates</DialogTitle>
          <DialogDescription>Upload a JSON/text file or paste template data.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <div className="space-y-2">
            <Label>Upload file</Label>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => fileInputRef.current?.click()}><FileText className="h-4 w-4" />Choose file</Button>
              <input ref={fileInputRef} type="file" accept=".json,.txt" onChange={handleFileUpload} className="hidden" />
            </div>
            <p className="text-xs text-muted-foreground">Supports JSON or plain text templates.</p>
          </div>

          <div className="space-y-2">
            <Label>Or paste template data</Label>
            <Textarea value={importText} onChange={(e) => { setImportText(e.target.value); if (e.target.value.trim()) parseImportText(e.target.value); else { setParsedTemplates([]); setValidationErrors([]); } }} placeholder="Paste JSON or plain text template..." className="min-h-[180px] font-mono text-sm" />
          </div>

          {validationErrors.length > 0 && (
            <Card className="border-destructive/30 bg-destructive/5 shadow-none">
              <CardContent className="p-4">
                <div className="mb-2 flex items-center gap-2 font-medium text-destructive"><AlertCircle className="h-4 w-4" />Validation errors</div>
                <ul className="space-y-1 text-sm text-destructive">{validationErrors.map((error, i) => <li key={i}>{error}</li>)}</ul>
              </CardContent>
            </Card>
          )}

          {parsedTemplates.length > 0 && (
            <Card className="border-chart-3/30 bg-chart-3/5 shadow-none">
              <CardContent className="p-4 space-y-3">
                <div className="flex items-center gap-2 font-medium text-chart-3"><CheckCircle className="h-4 w-4" />Ready to import ({parsedTemplates.length})</div>
                {parsedTemplates.map((template, index) => (
                  <div key={index} className="rounded-lg border border-border/60 bg-card p-3">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium">{template.title}</p>
                      <div className="flex gap-1"><Badge variant="outline">{template.category}</Badge><Badge variant="secondary">{template.type}</Badge></div>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground"><span className="font-medium text-foreground">Subject:</span> {template.subject}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleImport} disabled={parsedTemplates.length === 0 || validationErrors.length > 0 || isImporting}>
              {isImporting ? "Importing..." : `Import ${parsedTemplates.length} templates`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}