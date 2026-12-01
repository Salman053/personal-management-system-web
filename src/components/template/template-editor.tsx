"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Save, Eye, Copy, Trash2, Plus, X, FileText, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { EmailTemplate, TemplateCategory, TemplateFormData, TemplateType } from "@/types";
import { useAuth } from "@/contexts/auth-context";
import { TemplateValidator } from "@/lib/validation";
import { TemplateService } from "@/services/templates";
import { TemplateUtils } from "@/lib/template-utils";
import { CATEGORY_METADATA, COMMON_PLACEHOLDERS, TEMPLATE_TYPES } from "@/constants/email-const";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface TemplateEditorProps {
  template?: EmailTemplate;
  onSave?: (template: EmailTemplate) => void;
  onCancel?: () => void;
  onPreview?: (template: EmailTemplate) => void;
}

export function TemplateEditor({ template, onSave, onCancel, onPreview }: TemplateEditorProps) {
  const { user } = useAuth();
  const [formData, setFormData] = useState<TemplateFormData>({
    title: template?.title || "",
    category: template?.category || "Professional",
    subject: template?.subject || "",
    body: template?.body || "",
    type: template?.type || "standard",
    tags: template?.tags || [],
  });
  const [newTag, setNewTag] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPlaceholderHelper, setShowPlaceholderHelper] = useState(false);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const formRef = useRef(formData);
  formRef.current = formData;

  const handleSave = useCallback(async (silent = false) => {
    const current = formRef.current;
    if (!user) { if (!silent) toast.error("Please sign in to save templates."); return; }

    const validationErrors = TemplateValidator.validateTemplate(current);
    if (validationErrors.length > 0) {
      const errorMap: Record<string, string> = {};
      validationErrors.forEach((error) => { errorMap[error.field] = error.message; });
      setErrors(errorMap);
      if (!silent) toast.error("Please fix the errors before saving.");
      return;
    }

    setIsLoading(true);
    try {
      const sanitizedData = TemplateValidator.sanitizeTemplateData(current);
      if (template?.id) {
        await TemplateService.updateTemplate(user.uid, template.id, sanitizedData);
        const updatedTemplate = await TemplateService.getTemplate(user.uid, template.id);
        if (updatedTemplate && onSave) onSave(updatedTemplate);
        if (!silent) toast.success("Template updated");
      } else {
        const templateId = await TemplateService.createTemplate(user.uid, sanitizedData);
        const newTemplate = await TemplateService.getTemplate(user.uid, templateId);
        if (newTemplate && onSave) onSave(newTemplate);
        if (!silent) toast.success("Template created");
      }
      setHasUnsavedChanges(false);
      setErrors({});
    } catch (error) {
      console.error("Error saving template:", error);
      if (!silent) toast.error("Failed to save template");
    } finally {
      setIsLoading(false);
    }
  }, [user, template?.id, onSave]);

  useEffect(() => {
    if (!autoSaveEnabled || !hasUnsavedChanges || !user || !template?.id) return;
    const timer = setTimeout(() => { void handleSave(true); }, 2000);
    return () => clearTimeout(timer);
  }, [formData, autoSaveEnabled, hasUnsavedChanges, user, template?.id, handleSave]);

  useEffect(() => {
    if (template) {
      setHasUnsavedChanges(
        formData.title !== template.title ||
        formData.category !== template.category ||
        formData.subject !== template.subject ||
        formData.body !== template.body ||
        formData.type !== template.type ||
        JSON.stringify(formData.tags) !== JSON.stringify(template.tags)
      );
    } else {
      setHasUnsavedChanges(formData.title.trim() !== "" || formData.subject.trim() !== "" || formData.body.trim() !== "");
    }
  }, [formData, template]);

  const handleInputChange = (field: keyof TemplateFormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: "" }));
  };

  const handleDelete = async () => {
    if (!user || !template?.id) return;
    if (!confirm("Delete this template? This cannot be undone.")) return;
    setIsLoading(true);
    try {
      await TemplateService.deleteTemplate(user.uid, template.id);
      toast.success("Template deleted");
      onCancel?.();
    } catch (error) {
      console.error("Error deleting template:", error);
      toast.error("Failed to delete template");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicate = async () => {
    if (!user || !template?.id) return;
    setIsLoading(true);
    try {
      const duplicatedId = await TemplateService.duplicateTemplate(user.uid, template.id);
      const duplicatedTemplate = await TemplateService.getTemplate(user.uid, duplicatedId);
      if (duplicatedTemplate && onSave) onSave(duplicatedTemplate);
      toast.success("Template duplicated");
    } catch (error) {
      console.error("Error duplicating template:", error);
      toast.error("Failed to duplicate template");
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreview = () => {
    if (!onPreview) return;
    onPreview({
      id: template?.id || "preview",
      ...formData,
      placeholders: TemplateUtils.extractPlaceholders(formData.subject, formData.body),
      createdAt: template?.createdAt || new Date(),
      updatedAt: new Date(),
      userId: user?.uid || "",
    } as EmailTemplate);
  };

  const insertPlaceholder = (placeholder: string) => {
    setFormData((prev) => ({ ...prev, body: prev.body + `{{${placeholder}}}` }));
  };

  const addTag = () => {
    const tag = newTag.trim().toLowerCase();
    if (tag && !formData.tags?.includes(tag)) {
      handleInputChange("tags", [...(formData.tags || []), tag]);
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    handleInputChange("tags", (formData.tags || []).filter((tag) => tag !== tagToRemove));
  };

  const categoryMetadata = CATEGORY_METADATA[formData.category];
  const detectedPlaceholders = TemplateUtils.extractPlaceholders(formData.subject, formData.body);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{template ? "Edit template" : "Create template"}</h2>
          <p className="text-sm text-muted-foreground">{template ? "Update your email template." : "Create a reusable email template with placeholders."}</p>
        </div>
        <div className="flex items-center gap-2">
          {hasUnsavedChanges && <Badge variant="outline" className="text-chart-4">Unsaved changes</Badge>}
          <Button variant="outline" size="sm" onClick={() => setAutoSaveEnabled(!autoSaveEnabled)}>Auto-save: {autoSaveEnabled ? "On" : "Off"}</Button>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_320px]">
        <Card className="border-border/70 shadow-none">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold"><FileText className="h-4 w-4 text-muted-foreground" />Template details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input id="title" value={formData.title} onChange={(e) => handleInputChange("title", e.target.value)} placeholder="Template title" aria-invalid={!!errors.title} />
              {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={formData.category} onValueChange={(value: TemplateCategory) => handleInputChange("category", value)}>
                  <SelectTrigger className="w-full" aria-invalid={!!errors.category}><SelectValue placeholder="Select category" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(CATEGORY_METADATA).map(([key, metadata]) => (
                      <SelectItem key={key} value={key}>{metadata.icon} {metadata.category}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
              </div>
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={formData.type} onValueChange={(value: TemplateType) => handleInputChange("type", value)}>
                  <SelectTrigger className="w-full" aria-invalid={!!errors.type}><SelectValue placeholder="Select type" /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TEMPLATE_TYPES).map(([key, typeInfo]) => (
                      <SelectItem key={key} value={key}>{typeInfo.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.type && <p className="text-sm text-destructive">{errors.type}</p>}
              </div>
            </div>

            {categoryMetadata?.description && (
              <div className="rounded-lg border border-border/60 bg-muted/20 p-3 text-sm text-muted-foreground">{categoryMetadata.description}</div>
            )}

            <div className="space-y-2">
              <Label htmlFor="subject">Subject line</Label>
              <Input id="subject" value={formData.subject} onChange={(e) => handleInputChange("subject", e.target.value)} placeholder="Email subject" aria-invalid={!!errors.subject} />
              {errors.subject && <p className="text-sm text-destructive">{errors.subject}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="body">Email body</Label>
              <Textarea id="body" value={formData.body} onChange={(e) => handleInputChange("body", e.target.value)} placeholder="Write your email body. Use {{name}} for placeholders." className="min-h-[280px]" aria-invalid={!!errors.body} />
              {errors.body && <p className="text-sm text-destructive">{errors.body}</p>}
            </div>

            <div className="space-y-2">
              <Label>Tags</Label>
              <div className="flex flex-wrap gap-2">
                {formData.tags?.map((tag) => (
                  <Badge key={tag} variant="secondary" className="gap-1">
                    {tag}
                    <button type="button" onClick={() => removeTag(tag)} aria-label={`Remove tag ${tag}`}><X className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
              <div className="flex gap-2">
                <Input value={newTag} onChange={(e) => setNewTag(e.target.value)} placeholder="Add a tag" onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addTag(); } }} />
                <Button type="button" variant="outline" onClick={addTag}><Plus className="h-4 w-4" /></Button>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3"><CardTitle className="text-base font-semibold">Actions</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              <Button onClick={() => handleSave()} disabled={isLoading} className="w-full"><Save className="h-4 w-4" />{template ? "Update template" : "Save template"}</Button>
              <Button variant="outline" onClick={handlePreview} className="w-full"><Eye className="h-4 w-4" />Preview</Button>
              {template && (
                <>
                  <Button variant="outline" onClick={handleDuplicate} disabled={isLoading} className="w-full"><Copy className="h-4 w-4" />Duplicate</Button>
                  <Separator />
                  <Button variant="outline" onClick={handleDelete} disabled={isLoading} className="w-full text-destructive hover:text-destructive"><Trash2 className="h-4 w-4" />Delete</Button>
                </>
              )}
              {onCancel && <Button variant="ghost" onClick={onCancel} className="w-full">Cancel</Button>}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base font-semibold">Placeholders</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setShowPlaceholderHelper(!showPlaceholderHelper)}><Sparkles className="h-4 w-4" /></Button>
              </div>
              <CardDescription>Insert placeholders into the email body.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {detectedPlaceholders.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Detected ({detectedPlaceholders.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {detectedPlaceholders.map((placeholder) => <Badge key={placeholder} variant="outline" className="text-xs">{placeholder}</Badge>)}
                  </div>
                </div>
              )}

              {showPlaceholderHelper && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Common placeholders</p>
                  <div className="grid gap-1">
                    {COMMON_PLACEHOLDERS.map((placeholder) => (
                      <Button key={placeholder.key} variant="ghost" size="sm" className="h-auto justify-start px-2 py-1.5 text-left" onClick={() => insertPlaceholder(placeholder.key)}>
                        <div>
                          <div className="text-xs font-medium">{placeholder.label}</div>
                          <div className="text-[11px] text-muted-foreground">{`{{${placeholder.key}}}`}</div>
                        </div>
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {categoryMetadata?.defaultPlaceholders?.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Suggested for {formData.category}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {categoryMetadata.defaultPlaceholders.map((placeholder) => (
                      <Button key={placeholder} variant="outline" size="sm" className="h-7 px-2 text-xs" onClick={() => insertPlaceholder(placeholder)}>{placeholder}</Button>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}