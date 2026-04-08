import { AppShell } from "@/components/app-shell";
import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { requireRole } from "@/lib/auth";
import { getAdminBooks } from "@/lib/books";

export default async function AdminPage() {
  const { profile } = await requireRole("admin");
  const books = await getAdminBooks();

  return (
    <AppShell
      profile={profile}
      eyebrow="Admin Workspace"
      title="Content management and publishing"
      description="Create, update, publish, and remove titles from a single admin workspace. PDF uploads are parsed for reader resume state and AI-assisted summaries and Q&A."
    >
      <AdminDashboard books={books} />
    </AppShell>
  );
}
