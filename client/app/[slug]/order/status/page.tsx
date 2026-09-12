import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import OrderStatus from "@/components/order/order-status";

export default async function OrderStatusPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  let restaurant;
  try {
    restaurant = await getRestaurant(slug);
  } catch {
    notFound();
  }

  return <OrderStatus restaurant={restaurant} />;
}