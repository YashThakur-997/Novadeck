import type { Metadata } from "next";
import ClientDashboard from "@/components/client/client-dashboard";

export const metadata: Metadata = {
  title: "Client | VyntraSaaS",
};

export default function ClientPage() {
  return <ClientDashboard />;
}