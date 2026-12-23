import { redirect } from "next/navigation";
import { isAuthenticatedAdmin } from "@/lib/admin-http";
import LoginForm from "./login-form";
export const dynamic = "force-dynamic";
export default async function AdminLogin() {
  if (await isAuthenticatedAdmin()) redirect("/admin");
  return <LoginForm />;
}
