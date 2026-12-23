import type { Metadata } from "next";
import PortfolioSiteHeader from "@/app/components/PortfolioSiteHeader";
import ReportLibrary from "./report-library";

const title = "Industry Report Library";
const description = "Explore reports across 12 industries. Choose a report and enter your contact details to access the download.";
export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/reports" },
  openGraph: { title, description, url: "/reports", type: "website" },
  twitter: { card: "summary_large_image", title, description },
};

export default function ReportsPage() {
  return <div className="min-h-screen bg-[#050914] text-white"><PortfolioSiteHeader /><ReportLibrary /><footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-slate-400">© {new Date().getFullYear()} Ye Htet Aung · <a className="hover:text-emerald-300" href="mailto:info@yehtet.com">info@yehtet.com</a><span aria-hidden="true"> · </span><a className="hover:text-emerald-300" href="/admin">Admin sign in</a></footer></div>;
}
