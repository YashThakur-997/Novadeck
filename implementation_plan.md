# NovaDeck Feature Plan

## Summary
Six distinct feature areas need to be built. All changes are frontend (client-side) only — existing backend APIs already return all the data we need.

---

## 1. Customer Table Selection UI

> [!IMPORTANT]
> Replace the text input + pills with a visual card grid matching the reference image (white cards, green chair icon, `Table N` label). Clicking a card immediately calls the API and redirects to the menu — no separate "Continue" button needed.

**Change**: [`order-entry.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-entry.tsx)
- Remove number `<input>` and "Continue" button
- Show a `grid-cols-3` of white rounded cards (`Table 1`, `Table 2`, …) using `avail.available` from `fetchTableAvailability`
- Occupied tables are hidden entirely (matching reference image)
- Clicking a card triggers `createOrJoinSession()` + redirect to `/menu`
- Label: **"PICK A FREE TABLE"** above the grid
- Caption below: *"Occupied tables are hidden until the guests leave."*

---

## 2. Customer "My Order" Page

> [!NOTE]
> A new page at `/{slug}/order/status` (already exists) that shows the live order status + items ordered. This page already exists via `order-status.tsx` but is called "Track Order". We just need to ensure it's properly navigable from the menu (via bottom pill or nav link labeled "My Order").

**Changes**:
- [`order-menu.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-menu.tsx): Add a persistent bottom "My Order" tab at the bottom of the screen alongside the cart pill that links to `/status`
- [`order-status.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-status.tsx): Rename the page title to "My Order" and show ALL order rounds (not just the last one) in a beautiful accordion-style list

---

## 3. Light-Colored Sidebar for CLIENT Role

**Change**: [`dashboard-shell.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/dashboard/dashboard-shell.tsx)
- When `role === "CLIENT"`: sidebar background becomes `bg-white` with `border-r border-slate-200/80`
- Text: `text-slate-600`, active item: `bg-emerald-600 text-white`, hover: `bg-slate-50`
- Brand text: `text-slate-900` / `text-emerald-600`
- Profile area: `bg-slate-50` background
- ADMIN role keeps the existing dark sidebar (`bg-[#111827]`)

---

## 4. Analytics Dashboard

**New file**: [`client/components/client/analytics-dashboard.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/client/analytics-dashboard.tsx)

Uses existing `/api/client/tables` endpoint which returns all sessions with orders and totals.

**Sections**:
1. **Time-period filter bar** — `[Daily]` `[Weekly]` `[Monthly]` pills
2. **KPI stat cards** — Today's Revenue, Total Orders, Avg Bill, Tables Occupied
3. **Top Dishes** — Computed from `OrderItem` counts across all sessions, shown as a ranked list with percentage bars
4. **Revenue Trend** — Simple SVG bar chart (pure CSS/SVG, no third-party charting lib) showing revenue per day/week
5. **Recent Payments** — Last 5 closed & paid sessions

---

## 5. Orders Section

**New file**: [`client/components/client/orders-panel.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/client/orders-panel.tsx)

**Tabs**:
- **Live Orders** — All open sessions with `RECEIVED`/`CONFIRMED`/`PREPARING` orders; auto-refreshes every 5s
- **Today's Orders** — All sessions created today (open + closed)
- **Order History** — Closed sessions from previous days, searchable by customer name/table

Data comes from `/api/client/tables` (already includes closed sessions from today). For history we'll use the same endpoint filtered client-side.

---

## 6. Payments Section

**New file**: [`client/components/client/payments-panel.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/client/payments-panel.tsx)

**Features**:
- Table with columns: Date, Table, Customer, Items, Method, Amount, Status
- Filters: Date range (`Today` / `This Week` / `This Month`), Payment Method (`All` / `Cash` / `Card` / `UPI`), Status (`All` / `Paid` / `Unpaid`)
- Summary row: Total collected today, Total sessions, Average bill

---

## 7. Remove Reports from Sidebar

**Change**: [`client-dashboard.tsx`](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/client/client-dashboard.tsx)
- Remove `reports` from `Tab` type and nav items array
- Wire up `dashboard` → `AnalyticsDashboard`, `orders` → `OrdersPanel`, `payments` → `PaymentsPanel`

---

## Proposed Changes Summary

| File | Action |
|------|--------|
| `client/components/order/order-entry.tsx` | MODIFY – Visual card table picker |
| `client/components/order/order-status.tsx` | MODIFY – Rename to "My Order", show all rounds |
| `client/components/order/order-menu.tsx` | MODIFY – Add "My Order" bottom nav link |
| `client/components/dashboard/dashboard-shell.tsx` | MODIFY – Light sidebar for CLIENT role |
| `client/components/client/client-dashboard.tsx` | MODIFY – Wire up new tabs, remove reports |
| `client/components/client/analytics-dashboard.tsx` | NEW – Full analytics page |
| `client/components/client/orders-panel.tsx` | NEW – Live/Today/History orders |
| `client/components/client/payments-panel.tsx` | NEW – Payment history with filters |

## Verification Plan

- `npm run build` in `/client` — zero TypeScript errors
- Manual browser test: Customer table selection, My Order page, all three dashboard tabs
