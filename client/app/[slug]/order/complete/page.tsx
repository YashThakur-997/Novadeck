import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import PaymentComplete from "@/components/order/payment-complete";

export default async function PaymentCompletePage({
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

  return <PaymentComplete restaurant={restaurant} />;
}