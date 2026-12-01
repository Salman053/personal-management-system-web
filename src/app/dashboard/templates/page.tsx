"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { FileStack } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";
import { PageHeader } from "@/components/shared/page-header";
import { TemplateManager } from "@/components/template/template-manager";

export default function TemplatesPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.push("/");
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Templates"
        description="Manage reusable templates for emails, communication, and workflows."
        icon={<FileStack className="h-5 w-5" />}
      />
      <TemplateManager />
    </div>
  );
}
