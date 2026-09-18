import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import OrderMenu from "@/components/order/order-menu";

export default async function OrderEntryPage({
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

  return <OrderMenu restaurant={restaurant} />;
}