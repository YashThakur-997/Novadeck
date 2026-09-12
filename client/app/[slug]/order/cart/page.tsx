import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import OrderCart from "@/components/order/order-cart";

export default async function OrderCartPage({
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

  return <OrderCart restaurant={restaurant} />;
}