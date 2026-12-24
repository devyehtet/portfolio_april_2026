import { redirect } from "next/navigation";
import { isAuthenticatedAdmin } from "@/lib/admin-http";
import ReportLinks from "./report-links";

export const dynamic = "force-dynamic";
export default async function ReportLinksPage() {
  if (!await isAuthenticatedAdmin()) redirect("/admin/login");
  return <ReportLinks />;
}
