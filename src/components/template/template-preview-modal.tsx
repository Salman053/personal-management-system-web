"use client";

import { useState } from "react";
import { Copy, Mail, Download } from "lucide-react";
import { toast } from "sonner";
import type { EmailTemplate, PlaceholderValues } from "@/types";
import { TemplateUtils } from "@/lib/template-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface TemplatePreviewModalProps {
  template: EmailTemplate | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TemplatePreviewModal({ template, isOpen, onClose }: TemplatePreviewModalProps) {
  const [placeholderValues, setPlaceholderValues] = useState<PlaceholderValues>({});
  if (!template) return null;

  const preview = TemplateUtils.generatePreview(template, placeholderValues);

  const copyToClipboard = async (type: "subject" | "body" | "both") => {
    try {
      const textToCopy = type === "subject" ? preview.subject : type === "body" ? preview.body : `Subject: ${preview.subject}\n\n${preview.body}`;
      await navigator.clipboard.writeText(textToCopy);
      toast.success("Copied to clipboard");
    } catch { toast.error("Failed to copy"); }
  };

  const openInEmailClient = () => {
    window.open(`mailto:?subject=${encodeURIComponent(preview.subject)}&body=${encodeURIComponent(preview.body)}`);
  };

  const exportTemplate = (format: "txt" | "html") => {
    const content = format === "txt" ? `Subject: ${preview.subject}\n\n${preview.body}` : `<h3>${preview.subject}</h3><div style="white-space: pre-wrap;">${preview.body}</div>`;
    const blob = new Blob([content], { type: format === "txt" ? "text/plain" : "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview: {template.title}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3"><CardTitle className="text-sm font-medium">Placeholder values</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {template.placeholders.length === 0 ? (
                <p className="text-sm text-muted-foreground">No placeholders in this template.</p>
              ) : template.placeholders.map((placeholder) => (
                <div key={placeholder} className="space-y-1.5">
                  <Label htmlFor={placeholder} className="text-xs">{placeholder.replace(/_/g, " ")}</Label>
                  <Input id={placeholder} value={placeholderValues[placeholder] || ""} onChange={(e) => setPlaceholderValues((prev) => ({ ...prev, [placeholder]: e.target.value }))} placeholder={`Enter ${placeholder}`} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="text-sm font-medium">Email preview</CardTitle>
                <div className="flex gap-2">
                  <Badge variant="outline">{template.category}</Badge>
                  <Badge variant="secondary">{template.type}</Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between"><Label className="text-xs text-muted-foreground">Subject</Label><Button variant="ghost" size="sm" onClick={() => copyToClipboard("subject")}><Copy className="h-3.5 w-3.5" /></Button></div>
                <div className="rounded-md border border-border/60 bg-muted/20 p-3 text-sm font-medium">{preview.subject || "Subject will appear here..."}</div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between"><Label className="text-xs text-muted-foreground">Body</Label><Button variant="ghost" size="sm" onClick={() => copyToClipboard("body")}><Copy className="h-3.5 w-3.5" /></Button></div>
                <div className="min-h-[220px] rounded-md border border-border/60 bg-muted/20 p-3 text-sm whitespace-pre-wrap leading-relaxed">{preview.body || "Email body will appear here..."}</div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-border/60 pt-4">
                <Button onClick={() => copyToClipboard("both")}><Copy className="h-4 w-4" />Copy all</Button>
                <Button variant="outline" onClick={openInEmailClient}><Mail className="h-4 w-4" />Open in email</Button>
                <Button variant="outline" onClick={() => exportTemplate("txt")}><Download className="h-4 w-4" />TXT</Button>
                <Button variant="outline" onClick={() => exportTemplate("html")}><Download className="h-4 w-4" />HTML</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </DialogContent>
    </Dialog>
  );
}