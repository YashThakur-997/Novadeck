# Redesign Customer Ordering UI to Match 8-Screen Asian Dining Design

This plan redesigns the NovaDeck customer mobile dining experience to replicate the 8-screen Chinese Hub 04 UI workflow.

## Summary of 8 Screens to Implement

1. **Screen 1: Splash / Welcome Landing Page (Dark Theme)**
   - Chinese Hub 04 Pagoda logo (`CHINESE HUB 04 - Your Flavour Haven - ESTD 2018`)
   - Vertical Chinese characters (`美味常在 [福]`) & cursive slogan *"Good Food Brings People Together ❤️"*
   - Steaming noodle bowl hero photography with dark Asian aesthetic
   - Crimson red **"Start Ordering ➔"** pill button
   - 3 Feature badges: `FRESH INGREDIENTS`, `AUTHENTIC FLAVOURS`, `HAPPIER PEOPLE`

2. **Screen 2: Table Selection (Light Parchment Theme)**
   - Chinese Hub 04 Pagoda logo at top
   - "Select Your Table" with subtitle *"Choose your table to view menu and place your order"*
   - 3x3 table grid with armchair outline icons and red-filled active state for selected table
   - Handwritten illustration *"Let's Eat! 🍜"* and "GOOD FOOD • HAPPIER PEOPLE" footer

3. **Screen 3: Menu / Dish Browsing (Dark Theme)**
   - Top Header: Back arrow, "Table 2 / Our Menu", Search icon
   - Search bar: "Search for dishes..."
   - Category pills: "All" (active red pill), "Starters", "Main Course", "Rice & Noodle", "Desserts", "Beverages"
   - Category sections with dish counts (e.g. "Starters · 3 dishes")
   - Dish cards with photo, veg indicator badge (🟢 green square with dot), title, description, price (`₹240`), and circular red `+` button

4. **Screen 4: Dish Customization / Item Details (Dark Theme)**
   - Top Header: Back arrow, Favorite heart icon
   - Large hero dish photo with curved border & `美味` calligraphy watermark
   - Title (e.g. "Chilli Paneer") + Veg badge + Description
   - Price (`₹240`) + Stepper `[ - ] 1 [ + ]` (red plus button)
   - Customisation (Optional) section: "Make it less spicy", "Extra schezwan sauce +₹20", custom notes
   - Sticky bottom red button: Cart icon + **"Add to Cart | ₹240"**

5. **Screen 5: Your Cart / Order Review (Light Parchment Theme)**
   - Top Header: Back arrow, "Your Cart / Table 2", "Clear All" in red
   - Item cards with thumbnail, title, price, stepper `[ - ] 1 [ + ]`, trash icon
   - Special Instructions (Optional) textarea
   - Subtotal (`₹490`) & Crimson red **"Place Order"** button with cutlery icon
   - Bottom Asian watermark illustration with *"Great Food Great Moments"* & pagoda sketch

6. **Screen 6: Order Status / Live Kitchen Tracker (Dark Theme)**
   - Top Header: Back arrow
   - Glowing circular red brush ring with steaming noodle bowl icon
   - "Order Placed Successfully! Your order has been received and sent to the kitchen."
   - 4-step Timeline: `[Order Received]` ➔ `[Preparing]` ➔ `[On the Way]` ➔ `[Enjoy!]`
   - Order Details card: "Table 2 | Date & Time", itemized list with prices, Total (`₹490`)
   - Action buttons: "Add More Items" (dark outline) & "View Bill" (red filled button)
   - Footer: *"Thank you for dining with us! CHINESE HUB 04 ❤️"*

7. **Screen 7: Tax Invoice / Live Bill (Light Parchment Receipt)**
   - Top Header: Back arrow, "Bill / Table 2", "Download" link in red
   - Official Tax Invoice card:
     - Chinese Hub 04 Pagoda Logo
     - "TAX INVOICE" header
     - Meta table: Order No. `#CH04258`, Dine In, Table No. `2`, Cashier: Restaurant, Date & Time, Payment Mode: UPI
     - Itemized Table: `#`, `Item`, `Qty`, `Price`, `Amount`
     - Subtotal `₹490`, CGST (2.5%) `₹12.25`, SGST (2.5%) `₹12.25`, Grand Total `₹514.50`
     - Handwritten signature *"Thank You! ❤️"* & "GOOD FOOD • HAPPIER PEOPLE"

8. **Screen 8: Thank You / Exit Splash (Dark Theme)**
   - Chinese Hub 04 Red Pagoda Logo
   - Cursive slogan *"See You Again Soon! ❤️"*
   - Vertical calligraphy `美味常在 [福]`
   - Atmospheric dark noodle background
   - Feature badges: `GOOD FOOD`, `GOOD PEOPLE`, `BRIGHTER DAYS`
   - Google Review ⭐, AI Reviewer, Download Tax Invoice, & Start New Session buttons

---

## Proposed Changes

### 1. Brand Component & Oriental Motifs
#### [NEW] [chinese-hub-brand.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/chinese-hub-brand.tsx)
- Reusable Pagoda Logo SVG & typography (`CHINESE HUB 04 - Your Flavour Haven - ESTD 2018`)
- Vertical Chinese Calligraphy stamps `美味常在 [福]`
- Oriental bamboo watercolor & pagoda watermark decorations
- Veg / Non-Veg indicator badges

### 2. Splash Landing & Table Selection
#### [MODIFY] [order-entry.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-entry.tsx)
- Add Screen 1 (Splash view) with "Start Ordering ➔"
- Add Screen 2 (Table picker view) on cream parchment with red selected state, armchair icons, and "Let's Eat!" footer

### 3. Menu Browsing
#### [MODIFY] [order-menu.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-menu.tsx)
- Dark Asian theme styling (`#111115`)
- Header with Table number, "Our Menu", and Search
- Red category pill for active category
- Dish cards matching Screen 3 with veg badges, descriptions, and red `+` buttons

### 4. Dish Customization
#### [MODIFY] [item-details.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/item-details.tsx)
- Hero image with curved mask and calligraphy watermark
- Price + Stepper with red plus button
- Customisation options ("Make it less spicy", "Extra schezwan sauce +₹20")
- Full-width sticky red "Add to Cart | ₹240" button

### 5. Cart & Order Review
#### [MODIFY] [order-cart.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-cart.tsx)
- Cream parchment background with "Clear All" red button
- Cart items list with steppers and trash icons
- Special instructions box
- "Place Order" button with cutlery icon
- Asian pagoda & bamboo footer illustration

### 6. Order Status & 4-Step Tracker
#### [MODIFY] [order-status.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/order-status.tsx)
- Glowing red brush circle with steaming noodle bowl
- 4-step timeline: `Order Received` -> `Preparing` -> `On the Way` -> `Enjoy!`
- Order Details card with itemized summary
- "Add More Items" & "View Bill" action buttons
- "Thank you for dining with us! CHINESE HUB 04 ❤️" footer

### 7. Tax Invoice / Live Bill
#### [MODIFY] [live-bill.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/live-bill.tsx)
- Receipt style with Tax Invoice metadata (Order No, Dine In, Table No, Cashier, Date & Time, Payment Mode)
- Itemized table with #, Item, Qty, Price, Amount
- CGST (2.5%) & SGST (2.5%) tax calculation breakdown
- "Thank You! ❤️" script & "GOOD FOOD • HAPPIER PEOPLE" footer

### 8. Thank You / Exit Screen
#### [MODIFY] [payment-complete.tsx](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/client/components/order/payment-complete.tsx)
- Dark Asian aesthetic with "See You Again Soon! ❤️"
- Chinese Hub 04 Pagoda Logo & vertical calligraphy
- Feature badges: GOOD FOOD, GOOD PEOPLE, BRIGHTER DAYS
- Review prompts & Tax invoice download

### 9. Database Seed (Optional helper items)
#### [MODIFY] [seed.ts](file:///c:/Users/avdhe/OneDrive/Desktop/NovaDeck/server/prisma/seed.ts)
- Add "Chilli Paneer" item with schezwan customization so all dishes in the screenshot are ready to browse.

---

## Verification Plan

### Automated Verification
- Verify TypeScript compilation: `npm run build` or `npx tsc --noEmit` in `client`.

### Manual & Visual Verification
- Open all routes (`/tasty-bites/order`, `/tasty-bites/order/menu`, `/tasty-bites/order/item/...`, `/tasty-bites/order/cart`, `/tasty-bites/order/status`, `/tasty-bites/order/bill`, `/tasty-bites/order/complete`).
- Verify visual fidelity against all 8 screens in the user's reference image.
