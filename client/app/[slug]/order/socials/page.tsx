import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import OrderSocials from "@/components/order/order-socials";

export default async function OrderSocialsPage({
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

  return <OrderSocials restaurant={restaurant} />;
}