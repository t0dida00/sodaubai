import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { BotsContent } from "@/features/admin/components/bot-manager";

export default function AdminBotsPage() {
  return (
    <AdminPage
      title="Bot account"
      description="Accounts the crawler reads the groups with. The login session lives in a secret on the crawler machine; only the secret's name is stored here. When Facebook asks for verification, the crawler stops that account and reports it here."
    >
      <Suspense fallback={<RowsSkeleton label="Loading accounts" rows={3} />}>
        <BotsContent />
      </Suspense>
    </AdminPage>
  );
}
