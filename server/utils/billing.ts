export interface BillingItem {
  price?: any;
  quantity?: number;
  [key: string]: any;
}

export interface BillingOrder {
  items?: BillingItem[] | any[];
  [key: string]: any;
}

export interface BillBreakdown {
  subtotal: number;
  taxRate: number; // e.g. 5 for 5% GST
  taxAmount: number;
  discount: number;
  total: number;
}

export const RESTAURANT_GST_PERCENT = 5;

/**
 * Single source of truth for bill calculations across the entire NovaDeck platform.
 * Subtotal = sum(price * qty)
 * Discount = applied to subtotal
 * GST (5%) = 5% of subtotal after discount
 * Total = subtotal - discount + GST
 */
export function computeBillBreakdown(
  orders: BillingOrder[] | BillingItem[],
  discountPercent = 0
): BillBreakdown {
  let rawSubtotal = 0;

  if (Array.isArray(orders)) {
    for (const itemOrOrder of orders) {
      if ("items" in itemOrOrder && Array.isArray(itemOrOrder.items)) {
        if (itemOrOrder.status === "REJECTED") continue;
        for (const it of itemOrOrder.items) {
          rawSubtotal += Number(it.price || 0) * (it.quantity || 1);
        }
      } else if ("price" in itemOrOrder) {
        if (itemOrOrder.status === "REJECTED") continue;
        rawSubtotal += Number(itemOrOrder.price || 0) * (itemOrOrder.quantity || 1);
      }
    }
  }

  const validDiscountPercent = Math.max(0, Math.min(100, Number(discountPercent) || 0));
  const discountAmount = Math.round(((rawSubtotal * validDiscountPercent) / 100) * 100) / 100;
  const subtotalAfterDiscount = Math.max(0, rawSubtotal - discountAmount);

  // Standard 5% restaurant GST
  const taxAmount = Math.round((subtotalAfterDiscount * (RESTAURANT_GST_PERCENT / 100)) * 100) / 100;
  const total = Math.round((subtotalAfterDiscount + taxAmount) * 100) / 100;

  return {
    subtotal: Math.round(rawSubtotal * 100) / 100,
    taxRate: RESTAURANT_GST_PERCENT,
    taxAmount,
    discount: discountAmount,
    total,
  };
}

export function computeRawSubtotal(orders: BillingOrder[]): number {
  return computeBillBreakdown(orders).subtotal;
}

export function computeGrandTotal(orders: BillingOrder[], discountPercent = 0): number {
  return computeBillBreakdown(orders, discountPercent).total;
}
