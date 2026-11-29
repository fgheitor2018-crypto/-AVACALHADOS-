import { getRole } from "@/lib/admin";
import { AdminNav, Restricted } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const me = await getRole();
  if (!me) return <Restricted />;
  return (
    <div className="min-h-screen">
      <AdminNav role={me.role} />
      <div className="mx-auto max-w-6xl px-4 py-6">{children}</div>
    </div>
  );
}
