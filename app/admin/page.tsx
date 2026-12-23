import { redirect } from "next/navigation";
import { isAuthenticatedAdmin } from "@/lib/admin-http";
import LeadDashboard from "./lead-dashboard";
export const dynamic = "force-dynamic";
export default async function AdminPage() {
  if (!await isAuthenticatedAdmin()) redirect("/admin/login");
  return <LeadDashboard />;
}
