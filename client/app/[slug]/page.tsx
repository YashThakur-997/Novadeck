import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import QRClientView from "@/components/qr/qr-client-view";

export default async function RestaurantPage({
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

  return <QRClientView restaurant={restaurant} showMenu={false} />;
}
