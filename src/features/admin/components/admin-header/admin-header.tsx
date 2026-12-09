/** Top bar of the login page: logo and "Admin". Logged-in pages use the sidebar (AdminShell) instead. */
import { Brand } from "@/components/layout/brand";

export function AdminHeader() {
  return (
    <header className="h-14 border-b border-line bg-white">
      <div className="mx-auto flex h-full w-full max-w-[1200px] items-center gap-2.5 px-4 sm:px-8">
        <Brand />
        <span className="whitespace-nowrap rounded bg-surface px-1.5 py-0.5 text-xs font-semibold text-muted">Admin</span>
      </div>
    </header>
  );
}
