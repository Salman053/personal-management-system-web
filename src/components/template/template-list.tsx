"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Grid3X3, List, Plus, Trash2, Copy, Share, Edit, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import type { EmailTemplate, TemplateCategory } from "@/types";
import { useAuth } from "@/contexts/auth-context";
import { TemplateService } from "@/services/templates";
import { TemplateUtils } from "@/lib/template-utils";
import { CATEGORY_METADATA } from "@/constants/email-const";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import ConfirmDialog from "../system/confirm-dialog";
import { CustomActionMenuDropdown } from "../system/custom-action-dropdown";
import { TemplateQuickPreview } from "./template-quick-preview";

type ViewMode = "grid" | "list";
type SortField = "title" | "category" | "updatedAt" | "createdAt";
type SortOrder = "asc" | "desc";

interface TemplateListProps {
  onCreateNew?: () => void;
  onEditTemplate?: (template: EmailTemplate) => void;
  onPreviewTemplate?: (template: EmailTemplate) => void;
  onShareTemplate?: (template: EmailTemplate) => void;
  className?: string;
}

export function TemplateList({ onCreateNew, onEditTemplate, onPreviewTemplate, onShareTemplate, className = "" }: TemplateListProps) {
  const { user } = useAuth();
  const router = useRouter();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | "all">("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortField, setSortField] = useState<SortField>("updatedAt");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [selectedTemplates, setSelectedTemplates] = useState<Set<string>>(new Set());
  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null);
  const [isDeleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isBulkDeleteOpen, setBulkDeleteOpen] = useState(false);

  useEffect(() => { if (user) loadTemplates(); }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadTemplates = async () => {
    if (!user) return;
    setLoading(true);
    try {
      setTemplates(await TemplateService.getUserTemplates(user.uid));
    } catch (error) {
      console.error("Error loading templates:", error);
      toast.error("Failed to load templates");
    } finally {
      setLoading(false);
    }
  };

  const filteredAndSortedTemplates = useMemo(() => {
    let filtered = templates;
    if (searchQuery.trim()) filtered = TemplateUtils.searchTemplates(templates, searchQuery);
    if (selectedCategory !== "all") filtered = filtered.filter((t) => t.category === selectedCategory);
    filtered = [...filtered].sort((a, b) => {
      let aValue: any = a[sortField];
      let bValue: any = b[sortField];
      if (sortField === "updatedAt" || sortField === "createdAt") { aValue = aValue.getTime(); bValue = bValue.getTime(); }
      else { aValue = String(aValue).toLowerCase(); bValue = String(bValue).toLowerCase(); }
      if (sortOrder === "asc") return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
    });
    return filtered;
  }, [templates, searchQuery, selectedCategory, sortField, sortOrder]);

  const stats = useMemo(() => TemplateUtils.calculateStats(templates), [templates]);

  const handleSelectTemplate = (templateId: string, selected: boolean) => {
    setSelectedTemplates((prev) => {
      const next = new Set(prev);
      if (selected) next.add(templateId); else next.delete(templateId);
      return next;
    });
  };

  const handleSelectAll = (selected: boolean) => {
    setSelectedTemplates(selected ? new Set(filteredAndSortedTemplates.map((t) => t.id)) : new Set());
  };

  const handleDeleteTemplate = async () => {
    if (!user || !selectedTemplate) { setDeleteDialogOpen(false); return; }
    try {
      await TemplateService.deleteTemplate(user.uid, selectedTemplate.id);
      setTemplates((prev) => prev.filter((t) => t.id !== selectedTemplate.id));
      setSelectedTemplates((prev) => { const next = new Set(prev); next.delete(selectedTemplate.id); return next; });
      toast.success(`"${selectedTemplate.title}" deleted`);
    } catch (error) {
      console.error("Error deleting template:", error);
      toast.error("Failed to delete template");
    } finally {
      setSelectedTemplate(null);
      setDeleteDialogOpen(false);
    }
  };

  const handleDuplicateTemplate = async (template: EmailTemplate) => {
    if (!user) return;
    try {
      const duplicatedId = await TemplateService.duplicateTemplate(user.uid, template.id);
      const duplicatedTemplate = await TemplateService.getTemplate(user.uid, duplicatedId);
      if (duplicatedTemplate) {
        setTemplates((prev) => [duplicatedTemplate, ...prev]);
        toast.success(`"${template.title}" duplicated`);
      }
    } catch (error) {
      console.error("Error duplicating template:", error);
      toast.error("Failed to duplicate template");
    }
  };

  const handleBulkDelete = async () => {
    if (!user || selectedTemplates.size === 0) return;
    try {
      await Promise.all(Array.from(selectedTemplates).map((id) => TemplateService.deleteTemplate(user.uid, id)));
      setTemplates((prev) => prev.filter((t) => !selectedTemplates.has(t.id)));
      toast.success(`${selectedTemplates.size} templates deleted`);
      setSelectedTemplates(new Set());
    } catch (error) {
      console.error("Error deleting templates:", error);
      toast.error("Failed to delete some templates");
    } finally {
      setBulkDeleteOpen(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-muted border-t-primary" /></div>;
  }

  return (
    <div className={`space-y-6 ${className}`}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Templates</h2>
          <p className="text-sm text-muted-foreground">{stats.totalTemplates} templates{selectedTemplates.size > 0 ? ` · ${selectedTemplates.size} selected` : ""}</p>
        </div>
        <Button onClick={onCreateNew}><Plus className="h-4 w-4" />New template</Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Total templates" value={stats.totalTemplates} icon={<List className="h-4 w-4" />} />
        {Object.entries(stats.templatesByCategory).slice(0, 3).map(([category, count]) => (
          <StatCard key={category} label={category} value={count} icon={<span className="text-sm">{CATEGORY_METADATA[category as TemplateCategory]?.icon || "•"}</span>} />
        ))}
      </div>

      <Card className="border-border/70 shadow-none">
        <CardContent className="space-y-4 p-4">
          <div className="flex flex-col gap-3 lg:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input placeholder="Search templates..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9" />
            </div>
            <Select value={selectedCategory} onValueChange={(v: TemplateCategory | "all") => setSelectedCategory(v)}>
              <SelectTrigger className="w-full lg:w-48"><SelectValue placeholder="All categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {Object.entries(CATEGORY_METADATA).map(([key, metadata]) => (
                  <SelectItem key={key} value={key}>{metadata.icon} {metadata.category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={`${sortField}-${sortOrder}`} onValueChange={(value) => { const [field, order] = value.split("-"); setSortField(field as SortField); setSortOrder(order as SortOrder); }}>
              <SelectTrigger className="w-full lg:w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="updatedAt-desc">Recently updated</SelectItem>
                <SelectItem value="updatedAt-asc">Oldest updated</SelectItem>
                <SelectItem value="createdAt-desc">Recently created</SelectItem>
                <SelectItem value="createdAt-asc">Oldest created</SelectItem>
                <SelectItem value="title-asc">Title A-Z</SelectItem>
                <SelectItem value="title-desc">Title Z-A</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center gap-1 rounded-lg border border-border/70 p-1">
              <Button variant={viewMode === "grid" ? "secondary" : "ghost"} size="sm" className="h-8 w-8 p-0" onClick={() => setViewMode("grid")} aria-label="Grid view"><Grid3X3 className="h-4 w-4" /></Button>
              <Button variant={viewMode === "list" ? "secondary" : "ghost"} size="sm" className="h-8 w-8 p-0" onClick={() => setViewMode("list")} aria-label="List view"><List className="h-4 w-4" /></Button>
            </div>
          </div>

          {selectedTemplates.size > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Checkbox checked={selectedTemplates.size === filteredAndSortedTemplates.length && filteredAndSortedTemplates.length > 0} onCheckedChange={(c) => handleSelectAll(!!c)} />
                <span>{selectedTemplates.size} selected</span>
              </div>
              <Button variant="outline" size="sm" className="text-destructive hover:text-destructive" onClick={() => setBulkDeleteOpen(true)}>
                <Trash2 className="h-4 w-4" />Delete selected
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {filteredAndSortedTemplates.length === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" />}
          title="No templates found"
          description={searchQuery || selectedCategory !== "all" ? "Try adjusting your search or filters." : "Create your first email template to get started."}
          action={!searchQuery && selectedCategory === "all" && onCreateNew ? <Button onClick={onCreateNew}><Plus className="h-4 w-4" />Create template</Button> : undefined}
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">
          {filteredAndSortedTemplates.map((template) => (
            <div key={template.id} className="relative">
              <div className="absolute left-3 top-3 z-10">
                <Checkbox checked={selectedTemplates.has(template.id)} onCheckedChange={(checked) => handleSelectTemplate(template.id, !!checked)} className="bg-background" />
              </div>
              <TemplateQuickPreview
                template={template}
                onPreview={onPreviewTemplate}
                onEdit={onEditTemplate}
                onDuplicate={() => handleDuplicateTemplate(template)}
                onDelete={(item) => { setSelectedTemplate(item); setTimeout(() => setDeleteDialogOpen(true), 0); }}
                className="h-full"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredAndSortedTemplates.map((template) => (
            <Card key={template.id} className="border-border/70 shadow-none transition-colors hover:bg-muted/10">
              <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <Checkbox checked={selectedTemplates.has(template.id)} onCheckedChange={(checked) => handleSelectTemplate(template.id, !!checked)} className="mt-1" />
                  <div className="min-w-0 flex-1 cursor-pointer" onClick={() => router.push(`/dashboard/templates/template/${template.id}`)}>
                    <p className="truncate font-medium">{template.title}</p>
                    <p className="truncate text-sm text-muted-foreground">{template.subject}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline">{template.category}</Badge>
                      <Badge variant="secondary">{template.type}</Badge>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 self-end sm:self-auto">
                  <Button variant="ghost" size="icon" className="size-8" onClick={() => router.push(`/dashboard/templates/template/${template.id}`)} aria-label="View template"><ExternalLink className="h-4 w-4" /></Button>
                  <Button variant="ghost" size="icon" className="size-8" onClick={() => onEditTemplate?.(template)} aria-label="Edit template"><Edit className="h-4 w-4" /></Button>
                  <CustomActionMenuDropdown
                    item={template}
                    actions={[
                      { label: "Duplicate", onSelect: () => handleDuplicateTemplate(template), icon: <Copy className="h-4 w-4 mr-2" /> },
                      { label: "Share", onSelect: () => onShareTemplate?.(template), icon: <Share className="h-4 w-4 mr-2" /> },
                      { label: "Delete", onSelect: (item) => { setSelectedTemplate(item); setTimeout(() => setDeleteDialogOpen(true), 0); }, icon: <Trash2 className="h-4 w-4 mr-2" /> },
                    ]}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={isDeleteDialogOpen}
        destructive
        lockWhilePending
        onCancel={() => { setDeleteDialogOpen(false); setSelectedTemplate(null); }}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteTemplate}
      />
      <ConfirmDialog
        open={isBulkDeleteOpen}
        destructive
        lockWhilePending
        onCancel={() => setBulkDeleteOpen(false)}
        onOpenChange={setBulkDeleteOpen}
        onConfirm={handleBulkDelete}
      />
    </div>
  );
}