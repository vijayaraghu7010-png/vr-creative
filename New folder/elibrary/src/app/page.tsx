import { AuthShell } from "@/components/auth/auth-shell";
import { getCurrentProfile } from "@/lib/auth";

export default async function Home() {
  const currentUser = await getCurrentProfile();

  return <AuthShell profile={currentUser?.profile ?? null} />;
}
