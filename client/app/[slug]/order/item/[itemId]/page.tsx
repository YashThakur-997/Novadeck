import { notFound } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import { flatMenu } from "@/lib/order-api";
import ItemDetails from "@/components/order/item-details";

export default async function ItemDetailsPage({
  params,
}: {
  params: Promise<{ slug: string; itemId: string }>;
}) {
  const { slug, itemId } = await params;

  let restaurant;
  try {
    restaurant = await getRestaurant(slug);
  } catch {
    notFound();
  }

  const item = flatMenu(restaurant).find((i) => i.id === itemId);
  if (!item) notFound();

  return <ItemDetails restaurant={restaurant} item={item} />;
}