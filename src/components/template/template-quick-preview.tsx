"use client";

import { Eye, Copy, Mail, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import type { EmailTemplate } from "@/types";
import { CATEGORY_METADATA } from "@/constants/email-const";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

interface TemplateQuickPreviewProps {
  template: EmailTemplate;
  onPreview?: (template: EmailTemplate) => void;
  onEdit?: (template: EmailTemplate) => void;
  onDuplicate?: (template: EmailTemplate) => void;
  onDelete?: (template: EmailTemplate) => void;
  className?: string;
}

export function TemplateQuickPreview({ template, onPreview, onEdit, onDuplicate, onDelete, className = "" }: TemplateQuickPreviewProps) {
  const categoryMetadata = CATEGORY_METADATA[template.category];

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(`Subject: ${template.subject}\n\n${template.body}`);
      toast.success("Template copied");
    } catch {
      toast.error("Failed to copy template");
    }
  };

  const openInEmailClient = () => {
    window.open(`mailto:?subject=${encodeURIComponent(template.subject)}&body=${encodeURIComponent(template.body)}`);
  };

  const truncateText = (text: string, maxLength: number) => (text.length > maxLength ? `${text.substring(0, maxLength)}...` : text);

  return (
    <Card
      className={`group cursor-pointer border-border/70 shadow-none transition-colors hover:bg-muted/10 focus-within:ring-1 focus-within:ring-ring/40 ${className}`}
      onClick={() => onPreview?.(template)}
    >
      <CardContent className="p-4">
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <div className={`h-2 w-2 shrink-0 rounded-full ${categoryMetadata?.color?.split(" ")[0] || "bg-muted-foreground"}`} />
            <h3 className="truncate text-sm font-semibold">{template.title}</h3>
          </div>

          <div className="flex shrink-0 items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="size-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100" onClick={() => onPreview?.(template)} aria-label="Preview template">
              <Eye className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100" onClick={copyToClipboard} aria-label="Copy template">
              <Copy className="h-3.5 w-3.5" />
            </Button>
            <Button variant="ghost" size="icon" className="size-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100" onClick={openInEmailClient} aria-label="Open in email client">
              <Mail className="h-3.5 w-3.5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100" aria-label="More actions">
                  <MoreHorizontal className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onPreview?.(template)}><Eye className="h-4 w-4 mr-2" />Preview</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit?.(template)}>Edit</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDuplicate?.(template)}>Duplicate</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onDelete?.(template)} className="text-destructive">Delete</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="outline" className="text-xs">{categoryMetadata?.icon} {template.category}</Badge>
          <Badge variant="secondary" className="text-xs">{template.type}</Badge>
          {template.placeholders.length > 0 && <Badge variant="outline" className="text-xs">{template.placeholders.length} placeholders</Badge>}
        </div>

        <div className="space-y-3">
          <div>
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">Subject</p>
            <p className="text-sm font-medium">{truncateText(template.subject, 60)}</p>
          </div>
          <div>
            <p className="mb-1 text-[11px] font-medium text-muted-foreground">Preview</p>
            <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">{truncateText(template.body.replace(/\n/g, " "), 120)}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-xs text-muted-foreground">
          <span>Updated {template.updatedAt.toLocaleDateString()}</span>
          {template.tags && template.tags.length > 0 && (
            <div className="flex items-center gap-1">
              {template.tags.slice(0, 2).map((tag) => <Badge key={tag} variant="outline" className="text-[11px]">{tag}</Badge>)}
              {template.tags.length > 2 && <span>+{template.tags.length - 2}</span>}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}