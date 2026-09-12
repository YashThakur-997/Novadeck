import type { ReactNode } from "react";
import { OrderProvider } from "@/lib/order-context";

export default async function OrderLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <OrderProvider slug={slug}>{children}</OrderProvider>;
}