import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { getRestaurant } from "@/lib/api";
import QRClientView from "@/components/qr/qr-client-view";

export default async function RestaurantPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; landing?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  // Scanning a QR goes straight to the ordering menu. The explore page
  // (Reviews / Connect) stays reachable via ?tab=review / ?tab=socials.
  if (sp?.tab !== "review" && sp?.tab !== "socials" && sp?.landing !== "1") {
    redirect(`/${slug}/order`);
  }

  let restaurant;
  try {
    restaurant = await getRestaurant(slug);
  } catch {
    notFound();
  }

  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <QRClientView restaurant={restaurant} />
    </Suspense>
  );
}