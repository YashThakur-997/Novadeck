"use client";

import { useRouter } from "next/navigation";
import { Download, Loader2 } from "lucide-react";
import { useEffect } from "react";
import type { Restaurant } from "@/lib/api";
import { computeBillBreakdown, formatPrice } from "@/lib/order-api";
import { useOrder } from "@/lib/order-context";
import { useSession } from "./use-session";
import OrderScaffold from "./order-scaffold";
import { BambooBackgroundSvg, ChineseHubLogo } from "./chinese-hub-brand";

export default function LiveBill({ restaurant }: { restaurant: Restaurant }) {
  const router = useRouter();
  const { slug, hydrated, sessionId, tableNumber } = useOrder();

  useEffect(() => {
    if (hydrated && !sessionId) router.replace(`/${slug}/order`);
  }, [hydrated, sessionId, slug, router]);

  const { session, error } = useSession(slug, sessionId);

  // When payment is recorded, transition to payment complete screen
  useEffect(() => {
    if (session && (session.status === "CLOSED" || session.paymentReceived)) {
      router.replace(`/${slug}/order/complete`);
    }
  }, [session, slug, router]);

  const activeOrders = session?.orders.filter((o) => o.status !== "REJECTED") ?? [];
  const rawSubtotal = activeOrders.reduce((sum, o) => {
    return (
      sum +
      o.items.reduce((s, it) => s + Number(it.price) * it.quantity, 0)
    );
  }, 0);

  const { subtotal, taxAmount, total } = computeBillBreakdown(rawSubtotal);
  const cgst = Math.round((taxAmount / 2) * 100) / 100;
  const sgst = Math.round((taxAmount - cgst) * 100) / 100;
  const grandTotal = total;

  // Flatten items for receipt rows
  const allOrderItems = activeOrders.flatMap((o) => o.items);

  return (
    <OrderScaffold
      restaurant={restaurant}
      title="Bill"
      subtitle={tableNumber ? `Table ${tableNumber}` : undefined}
      backTo={`/${slug}/order/status`}
      theme="light"
      rightElement={
        <a
          href={`/api/${slug}/sessions/${sessionId}/invoice.pdf`}
          download
          className="flex items-center gap-1.5 text-xs font-bold text-[#d91e2b] hover:underline"
        >
          <Download size={14} />
          <span>Download</span>
        </a>
      }
    >
      <div className="px-4 pt-3 pb-8">
        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs font-semibold text-red-600 mb-4">
            {error}
          </div>
        )}

        {!session && !error && (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <Loader2 size={24} className="animate-spin text-[#d91e2b] mb-2" />
            <p className="text-xs text-stone-500 font-medium">Generating your bill…</p>
          </div>
        )}

        {session && (
          <div className="space-y-4">
            {/* Official Tax Invoice Receipt Card matching Screen 7 */}
            <div className="relative rounded-3xl border border-stone-200 bg-white p-5 sm:p-6 shadow-md overflow-hidden">
              <BambooBackgroundSvg className="absolute -bottom-8 -left-8 w-40 h-48 opacity-10 pointer-events-none" />
              <BambooBackgroundSvg className="absolute -top-8 -right-8 w-40 h-48 opacity-10 pointer-events-none rotate-180" />
              {/* Top Pagoda Logo & Tax Invoice Title */}
              <div className="flex flex-col items-center text-center">
                <ChineseHubLogo variant="light" size="small" />
                <h3 className="mt-2 text-xs font-black tracking-widest uppercase text-stone-900 border-b border-stone-300 pb-1 w-full text-center">
                  TAX INVOICE
                </h3>
              </div>

              {/* Invoice Meta Grid matching Screen 7 */}
              <div className="mt-4 grid grid-cols-2 gap-y-2 gap-x-4 text-[11px] text-stone-600 border-b border-stone-200 pb-3">
                <div>
                  <span className="text-[10px] text-stone-600 block">Order No.</span>
                  <span className="font-extrabold text-stone-900">
                    #CH04{sessionId ? sessionId.slice(0, 4).toUpperCase() : "258"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-600 block">Type</span>
                  <span className="font-extrabold text-stone-900">Dine In</span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-600 block">Table No.</span>
                  <span className="font-extrabold text-stone-900">
                    {tableNumber || 2}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-stone-600 block">Cashier</span>
                  <span className="font-extrabold text-stone-900">Restaurant</span>
                </div>
                <div className="col-span-1">
                  <span className="text-[10px] text-stone-600 block">Date & Time</span>
                  <span className="font-extrabold text-stone-900">
                    {new Date().toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>
                <div className="col-span-1">
                  <span className="text-[10px] text-stone-600 block">Payment Mode</span>
                  <span className="font-extrabold text-stone-900">UPI / Cash</span>
                </div>
              </div>

              {/* Itemized Table matching Screen 7 */}
              <div className="mt-3">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-300 text-[10px] font-extrabold uppercase tracking-wider text-stone-700">
                      <th className="py-2 pl-0 w-6">#</th>
                      <th className="py-2">Item</th>
                      <th className="py-2 text-center w-8">Qty</th>
                      <th className="py-2 text-right w-14">Price</th>
                      <th className="py-2 text-right pr-0 w-16">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 font-medium text-stone-800">
                    {allOrderItems.map((item, idx) => {
                      const rowTotal = Number(item.price) * item.quantity;
                      return (
                        <tr key={`${item.id}-${idx}`} className="text-xs">
                          <td className="py-2 pl-0 text-stone-600 font-bold">
                            {idx + 1}
                          </td>
                          <td className="py-2 font-bold text-stone-900">
                            {item.name}
                          </td>
                          <td className="py-2 text-center text-stone-700">
                            {item.quantity}
                          </td>
                          <td className="py-2 text-right text-stone-700">
                            ₹{Number(item.price).toFixed(0)}
                          </td>
                          <td className="py-2 text-right pr-0 font-extrabold text-stone-900">
                            ₹{rowTotal.toFixed(0)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Financial Breakdown (Subtotal, CGST 2.5%, SGST 2.5%, Grand Total) */}
              <div className="mt-4 border-t-2 border-stone-200 pt-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between text-stone-700">
                  <span className="font-medium">Subtotal</span>
                  <span className="font-extrabold text-stone-900">
                    ₹{subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-700">
                  <span className="font-medium">CGST (2.5%)</span>
                  <span className="font-extrabold text-stone-900">
                    ₹{cgst.toFixed(2)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-stone-700">
                  <span className="font-medium">SGST (2.5%)</span>
                  <span className="font-extrabold text-stone-900">
                    ₹{sgst.toFixed(2)}
                  </span>
                </div>

                <div className="flex items-center justify-between border-t border-dashed border-stone-300 pt-2.5 text-sm sm:text-base font-black text-stone-900">
                  <span>Grand Total</span>
                  <span className="text-base sm:text-lg font-black text-[#d91e2b]">
                    ₹{grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Receipt Handwritten Signature & Footer matching Screen 7 */}
              <div className="mt-6 pt-3 border-t border-stone-200 text-center">
                <p
                  className="text-xl sm:text-2xl font-normal text-stone-800 italic"
                  style={{
                    fontFamily: "'Caveat', cursive, 'Brush Script MT', sans-serif",
                  }}
                >
                  Thank You! ❤️
                </p>
                <p className="mt-1 text-[9px] font-extrabold tracking-widest uppercase text-stone-500">
                  GOOD FOOD • HAPPIER PEOPLE
                </p>
              </div>
            </div>

            {/* Bottom Settle Notice */}
            <p className="text-center text-[11px] text-stone-600 font-medium">
              Please pay by Cash / UPI at the reception counter.
            </p>
          </div>
        )}
      </div>
    </OrderScaffold>
  );
}