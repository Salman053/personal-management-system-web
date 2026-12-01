"use client";

import { useState } from "react";
import { Copy, Share, Download, Link, Mail } from "lucide-react";
import { toast } from "sonner";
import type { EmailTemplate } from "@/types";
import { TemplateUtils } from "@/lib/template-utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface TemplateSharingProps {
  template: EmailTemplate | null;
  isOpen: boolean;
  onClose: () => void;
}

export function TemplateSharing({ template, isOpen, onClose }: TemplateSharingProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  if (!template) return null;

  const generateShareLink = async () => {
    setIsGeneratingLink(true);
    try {
      const shareId = TemplateUtils.generateShareId();
      setShareUrl(`${window.location.origin}/shared/${shareId}`);
      toast.success("Share link generated");
    } catch { toast.error("Failed to generate share link"); }
    finally { setIsGeneratingLink(false); }
  };

  const copyToClipboard = async (text: string) => {
    try { await navigator.clipboard.writeText(text); toast.success("Copied to clipboard"); }
    catch { toast.error("Failed to copy"); }
  };

  const exportTemplate = (format: "json" | "txt" | "html") => {
    const content = TemplateUtils.formatForExport(template, format);
    const blob = new Blob([content], { type: format === "json" ? "application/json" : format === "html" ? "text/html" : "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${template.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${format.toUpperCase()}`);
  };

  const shareViaEmail = () => {
    const subject = encodeURIComponent(`Email template: ${template.title}`);
    const body = encodeURIComponent(`Title: ${template.title}\nCategory: ${template.category}\nType: ${template.type}\n\nSubject: ${template.subject}\n\n${template.body}${shareUrl ? `\n\nView online: ${shareUrl}` : ""}`);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Share template</DialogTitle>
          <DialogDescription>{template.title}</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <Card className="border-border/70 shadow-none">
            <CardContent className="p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium">{template.title}</p>
                <div className="flex gap-2"><Badge variant="outline">{template.category}</Badge><Badge variant="secondary">{template.type}</Badge></div>
              </div>
              <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Subject:</span> {template.subject}</p>
              <p className="text-sm text-muted-foreground"><span className="font-medium text-foreground">Placeholders:</span> {template.placeholders.join(", ") || "None"}</p>
            </CardContent>
          </Card>

          <div className="space-y-2">
            <Label>Share link</Label>
            {shareUrl ? (
              <div className="flex gap-2">
                <Input value={shareUrl} readOnly />
                <Button variant="outline" onClick={() => copyToClipboard(shareUrl)}><Copy className="h-4 w-4" /></Button>
              </div>
            ) : (
              <Button onClick={generateShareLink} disabled={isGeneratingLink} variant="outline"><Link className="h-4 w-4" />{isGeneratingLink ? "Generating..." : "Generate share link"}</Button>
            )}
          </div>

          <div className="space-y-2">
            <Label>Export</Label>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => exportTemplate("json")}><Download className="h-4 w-4" />JSON</Button>
              <Button variant="outline" onClick={() => exportTemplate("txt")}><Download className="h-4 w-4" />Text</Button>
              <Button variant="outline" onClick={() => exportTemplate("html")}><Download className="h-4 w-4" />HTML</Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Share via</Label>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={shareViaEmail}><Mail className="h-4 w-4" />Email</Button>
              <Button variant="outline" onClick={() => copyToClipboard(`${template.title}\n\nSubject: ${template.subject}\n\n${template.body}`)}><Copy className="h-4 w-4" />Copy content</Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}