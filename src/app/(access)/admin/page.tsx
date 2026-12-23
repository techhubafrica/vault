import type { Metadata } from "next";
import { AdminApp } from "@/components/admin/AdminApp";

export const metadata: Metadata = {
  title: "System admin — SecureVault",
  description: "Operate organizations, accounts, sessions, and service health. The console does not open vault contents.",
};

export default function AdminPage() {
  return <AdminApp />;
}
