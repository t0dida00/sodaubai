import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { AutomationContent } from "@/features/admin/components/automation";
import { AI_ENABLED } from "@/lib/features";

export default function AdminAutomationPage() {
  // Hidden while AI features are disabled (lib/features.ts)
  if (!AI_ENABLED) notFound();
  return (
    <AdminPage
      title="AI Automation"
      description="Status of the automated steps: crawling the groups, AI analysis into drafts, blurring images and videos."
    >
      <Suspense fallback={<RowsSkeleton label="Loading automation status" />}>
        <AutomationContent />
      </Suspense>
    </AdminPage>
  );
}
