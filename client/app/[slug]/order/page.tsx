import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import OrderEntry from "@/components/order/order-entry";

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

  return <OrderEntry restaurant={restaurant} />;
}