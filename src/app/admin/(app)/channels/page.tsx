import { Suspense } from "react";
import { AdminPage, RowsSkeleton } from "@/features/admin/components/admin-page";
import { ChannelsContent } from "@/features/admin/components/channel-manager";

export default function AdminChannelsPage() {
  return (
    <AdminPage
      title="Channels"
      description="Source channels are where original posts are crawled from; news sites are where reputable articles are looked for."
    >
      <Suspense fallback={<RowsSkeleton label="Loading channels" />}>
        <ChannelsContent />
      </Suspense>
    </AdminPage>
  );
}
