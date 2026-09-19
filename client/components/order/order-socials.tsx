"use client";

import type { Restaurant } from "@/lib/api";
import SocialsTab from "@/components/qr/socials-tab";
import OrderScaffold from "./order-scaffold";

export default function OrderSocials({
  restaurant,
}: {
  restaurant: Restaurant;
}) {
  return (
    <OrderScaffold
      restaurant={restaurant}
      title="Connect & Follow"
      subtitle="Reach us on our socials"
      backTo={`/${restaurant.slug}/order/menu`}
      theme="dark"
      showBack={false}
    >
      <div className="pb-24">
        <SocialsTab restaurant={restaurant} variant="dark" />
      </div>
    </OrderScaffold>
  );
}