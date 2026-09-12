import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import LiveBill from "@/components/order/live-bill";

export default async function LiveBillPage({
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

  return <LiveBill restaurant={restaurant} />;
}