import type { Metadata } from "next";
import AdminDashboard from "@/components/admin/admin-dashboard";

export const metadata: Metadata = {
  title: "Admin | VyntraSaaS",
};

export default function AdminPage() {
  return <AdminDashboard />;
}