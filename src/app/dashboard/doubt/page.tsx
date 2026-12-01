import { HelpCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/page-header";
import DoubtList from "@/components/doubt/doubt-list";

export default function DoubtsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Doubt Box"
        description="Capture questions quickly, resolve them with clarity, and build your knowledge base."
        icon={<HelpCircle className="h-5 w-5" />}
      />
      <DoubtList />
    </div>
  );
}
