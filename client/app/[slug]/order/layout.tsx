import type { ReactNode } from "react";
import { getRestaurant } from "@/lib/api";
import { OrderProvider } from "@/lib/order-context";
import WaiterBell from "@/components/qr/waiter-bell";
import OrderBottomNav from "@/components/order/order-bottom-nav";

export default async function OrderLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let restaurant: Awaited<ReturnType<typeof getRestaurant>> | null = null;
  try {
    restaurant = await getRestaurant(slug);
  } catch {
    // Non-blocking: the pages below handle not-found on their own.
  }

  return (
    <OrderProvider slug={slug}>
      {restaurant && (
        <WaiterBell
          slug={restaurant.slug}
          tableCount={restaurant.tableCount}
          accent={restaurant.themeConfig?.primaryColor}
        />
      )}
      {children}
      <OrderBottomNav accent={restaurant?.themeConfig?.primaryColor ?? undefined} />
    </OrderProvider>
  );
}