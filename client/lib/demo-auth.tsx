"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import {
  AuthContext,
  type AuthContextValue,
  type AuthUser,
} from "@/lib/auth-context";
import {
  ORDER_STATUS_FLOW,
  type Order,
  type OrderStatus,
  type OrderType,
  type TableSession,
  type TableSummary,
} from "@/lib/order-api";

interface DemoItem {
  id: string;
  name: string;
  description: string | null;
  price: string;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string;
}

interface DemoCategory {
  id: string;
  name: string;
  sortOrder: number;
  items: DemoItem[];
}

const demoUser: AuthUser = {
  id: "demo-user-1",
  email: "reception@menuflow.in",
  role: "CLIENT",
  restaurantId: "demo-restaurant-1",
};

const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const categoriesRef: DemoCategory[] = [
  {
    id: "cat-starters",
    name: "Starters",
    sortOrder: 0,
    items: [
      {
        id: "item-paneer-tikka",
        name: "Paneer Tikka",
        description: "Soft cottage cheese marinated with spices and grilled to perfection",
        price: "240",
        imageUrl: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-starters",
      },
      {
        id: "item-spring-rolls",
        name: "Veg Spring Rolls",
        description: "Crispy rolls stuffed with fresh vegetables & sweet chili dip",
        price: "180",
        imageUrl: "https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-starters",
      },
      {
        id: "item-masala-peanuts",
        name: "Masala Peanuts",
        description: "Crunchy fried peanuts tossed in tangy chaat masala and onions",
        price: "120",
        imageUrl: "https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-starters",
      },
      {
        id: "item-french-fries",
        name: "French Fries",
        description: "Crispy golden potato fries seasoned with classic sea salt",
        price: "150",
        imageUrl: "https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-starters",
      },
      {
        id: "item-garlic-bread",
        name: "Garlic Bread",
        description: "Toasted artisan bread with garlic butter and melted herbs",
        price: "110",
        imageUrl: "https://images.unsplash.com/photo-1619535860434-ba1d8fa12536?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-starters",
      },
    ],
  },
  {
    id: "cat-mains",
    name: "Main Course",
    sortOrder: 1,
    items: [
      {
        id: "item-veg-biryani",
        name: "Veg Biryani",
        description: "Aromatic basmati rice layered with spiced vegetables and saffron",
        price: "220",
        imageUrl: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-mains",
      },
      {
        id: "item-dal-makhani",
        name: "Dal Makhani",
        description: "Slow-cooked black lentils in rich buttery tomato cream",
        price: "260",
        imageUrl: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-mains",
      },
    ],
  },
  {
    id: "cat-beverages",
    name: "Beverages",
    sortOrder: 2,
    items: [
      {
        id: "item-coke",
        name: "Coke",
        description: "Chilled classic Coca-Cola can",
        price: "60",
        imageUrl: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-beverages",
      },
      {
        id: "item-cold-coffee",
        name: "Cold Coffee",
        description: "Rich brewed espresso blended with chilled milk and syrup",
        price: "120",
        imageUrl: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-beverages",
      },
    ],
  },
  {
    id: "cat-desserts",
    name: "Desserts",
    sortOrder: 3,
    items: [
      {
        id: "item-brownie",
        name: "Chocolate Brownie",
        description: "Warm fudgy chocolate brownie with chocolate drizzle",
        price: "150",
        imageUrl: "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-desserts",
      },
      {
        id: "item-ice-cream",
        name: "Ice Cream",
        description: "Double scoop of rich vanilla / Belgian chocolate",
        price: "100",
        imageUrl: "https://images.unsplash.com/photo-1560008511-11c63416e52d?auto=format&fit=crop&w=600&q=80",
        isAvailable: true,
        categoryId: "cat-desserts",
      },
    ],
  },
];

const settingsRef = {
  name: "MenuFlow Diner",
  slug: "tasty-bites",
  imageUrl: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=80",
  tableCount: 12,
  themeConfig: { primaryColor: "#16a34a", font: "Inter" },
  socialLinks: {
    instagram: "@menuflow",
    facebook: "menuflow",
    website: "https://menuflow.in",
    phone: "+91 98765 43210",
    email: "reception@menuflow.in",
    googleReviewId: "",
  },
};

// Initial sessions matching reference mockup (Table 12 with Order #1001 & Order #1002, Table 2, Table 4, Table 6, Table 9)
let demoSessions: TableSession[] = [
  {
    id: "session-table-12",
    tableNumber: 12,
    orderType: "DINE_IN",
    status: "OPEN",
    customerName: "Rahul Sharma",
    customerWhatsApp: "+919876543210",
    paymentMethod: "CASH",
    paymentReceived: false,
    paymentReceivedAt: null,
    note: "Less spicy please",
    startedAt: new Date(Date.now() - 45 * 60000).toISOString(),
    closedAt: null,
    restaurantId: "demo-restaurant-1",
    billTotal: "1145",
    orders: [
      {
        id: "order-1001",
        sessionId: "session-table-12",
        status: "CONFIRMED",
        note: "Less spicy",
        createdAt: new Date(Date.now() - 40 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 35 * 60000).toISOString(),
        items: [
          {
            id: "oi-1",
            orderId: "order-1001",
            menuItemId: "item-paneer-tikka",
            name: "Paneer Tikka",
            price: "240",
            quantity: 2,
          },
          {
            id: "oi-2",
            orderId: "order-1001",
            menuItemId: "item-veg-biryani",
            name: "Veg Biryani",
            price: "220",
            quantity: 1,
          },
          {
            id: "oi-3",
            orderId: "order-1001",
            menuItemId: "item-coke",
            name: "Coke",
            price: "60",
            quantity: 2,
          },
        ],
      },
      {
        id: "order-1002",
        sessionId: "session-table-12",
        status: "RECEIVED",
        note: null,
        createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 15 * 60000).toISOString(),
        items: [
          {
            id: "oi-4",
            orderId: "order-1002",
            menuItemId: "item-brownie",
            name: "Chocolate Brownie",
            price: "150",
            quantity: 1,
          },
          {
            id: "oi-5",
            orderId: "order-1002",
            menuItemId: "item-cold-coffee",
            name: "Cold Coffee",
            price: "120",
            quantity: 1,
          },
        ],
      },
    ],
  },
  {
    id: "session-table-2",
    tableNumber: 2,
    orderType: "DINE_IN",
    status: "OPEN",
    customerName: "Aman Gupta",
    customerWhatsApp: "+919811122233",
    paymentMethod: null,
    paymentReceived: false,
    paymentReceivedAt: null,
    note: null,
    startedAt: new Date(Date.now() - 25 * 60000).toISOString(),
    closedAt: null,
    restaurantId: "demo-restaurant-1",
    billTotal: "480",
    orders: [
      {
        id: "order-2001",
        sessionId: "session-table-2",
        status: "READY",
        note: null,
        createdAt: new Date(Date.now() - 20 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 5 * 60000).toISOString(),
        items: [
          {
            id: "oi-21",
            orderId: "order-2001",
            menuItemId: "item-paneer-tikka",
            name: "Paneer Tikka",
            price: "240",
            quantity: 2,
          },
        ],
      },
    ],
  },
  {
    id: "session-table-4",
    tableNumber: 4,
    orderType: "DINE_IN",
    status: "OPEN",
    customerName: "Priya S.",
    customerWhatsApp: "+919822233344",
    paymentMethod: "UPI",
    paymentReceived: false,
    paymentReceivedAt: null,
    note: null,
    startedAt: new Date(Date.now() - 55 * 60000).toISOString(),
    closedAt: null,
    restaurantId: "demo-restaurant-1",
    billTotal: "520",
    orders: [
      {
        id: "order-4001",
        sessionId: "session-table-4",
        status: "READY",
        note: null,
        createdAt: new Date(Date.now() - 50 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 30 * 60000).toISOString(),
        items: [
          {
            id: "oi-41",
            orderId: "order-4001",
            menuItemId: "item-dal-makhani",
            name: "Dal Makhani",
            price: "260",
            quantity: 2,
          },
        ],
      },
    ],
  },
  {
    id: "session-table-6",
    tableNumber: 6,
    orderType: "DINE_IN",
    status: "OPEN",
    customerName: "Vikram Mehta",
    customerWhatsApp: "+919833344455",
    paymentMethod: null,
    paymentReceived: false,
    paymentReceivedAt: null,
    note: "Extra napkins",
    startedAt: new Date(Date.now() - 10 * 60000).toISOString(),
    closedAt: null,
    restaurantId: "demo-restaurant-1",
    billTotal: "670",
    orders: [
      {
        id: "order-6001",
        sessionId: "session-table-6",
        status: "PREPARING",
        note: "Extra crispy spring rolls",
        createdAt: new Date(Date.now() - 8 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 4 * 60000).toISOString(),
        items: [
          {
            id: "oi-61",
            orderId: "order-6001",
            menuItemId: "item-spring-rolls",
            name: "Veg Spring Rolls",
            price: "180",
            quantity: 2,
          },
          {
            id: "oi-62",
            orderId: "order-6001",
            menuItemId: "item-veg-biryani",
            name: "Veg Biryani",
            price: "220",
            quantity: 1,
          },
          {
            id: "oi-63",
            orderId: "order-6001",
            menuItemId: "item-coke",
            name: "Coke",
            price: "60",
            quantity: 1,
          },
        ],
      },
      {
        id: "order-6002",
        sessionId: "session-table-6",
        status: "RECEIVED",
        note: null,
        createdAt: new Date(Date.now() - 2 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 2 * 60000).toISOString(),
        items: [
          {
            id: "oi-64",
            orderId: "order-6002",
            menuItemId: "item-french-fries",
            name: "French Fries",
            price: "150",
            quantity: 1,
          },
        ],
      },
    ],
  },
  {
    id: "session-table-9",
    tableNumber: 9,
    orderType: "DINE_IN",
    status: "OPEN",
    customerName: "Sneha Roy",
    customerWhatsApp: "+919844455566",
    paymentMethod: "CARD",
    paymentReceived: false,
    paymentReceivedAt: null,
    note: null,
    startedAt: new Date(Date.now() - 30 * 60000).toISOString(),
    closedAt: null,
    restaurantId: "demo-restaurant-1",
    billTotal: "330",
    orders: [
      {
        id: "order-9001",
        sessionId: "session-table-9",
        status: "READY",
        note: null,
        createdAt: new Date(Date.now() - 28 * 60000).toISOString(),
        updatedAt: new Date(Date.now() - 10 * 60000).toISOString(),
        items: [
          {
            id: "oi-91",
            orderId: "order-9001",
            menuItemId: "item-masala-peanuts",
            name: "Masala Peanuts",
            price: "120",
            quantity: 1,
          },
          {
            id: "oi-92",
            orderId: "order-9001",
            menuItemId: "item-garlic-bread",
            name: "Garlic Bread",
            price: "110",
            quantity: 1,
          },
          {
            id: "oi-93",
            orderId: "order-9001",
            menuItemId: "item-ice-cream",
            name: "Ice Cream",
            price: "100",
            quantity: 1,
          },
        ],
      },
    ],
  },
];

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const api: AuthContextValue["api"] = useCallback(
    async (path, options = {}) => {
      const method = (options.method ?? "GET").toUpperCase();
      await delay(120);

      // GET Categories
      if (path === "/api/client/categories" && method === "GET") {
        return clone(categoriesRef) as never;
      }

      // GET Menu Items (flattened across categories)
      if (path === "/api/client/items" && method === "GET") {
        const items = categoriesRef.flatMap((cat) =>
          cat.items.map((item) => ({
            ...item,
            category: { id: cat.id, name: cat.name },
          }))
        );
        return items as never;
      }

      // GET Settings
      if (path === "/api/client/settings" && method === "GET") {
        return clone(settingsRef) as never;
      }

      // PATCH Settings
      if (path === "/api/client/settings" && method === "PATCH") {
        const body = JSON.parse((options.body as string) || "{}");
        Object.assign(settingsRef, body);
        return clone(settingsRef) as never;
      }

      // POST Manually Open Table Session
      if (path === "/api/client/tables/manual-open" && method === "POST") {
        const body = JSON.parse((options.body as string) || "{}");
        const tableNum = Number(body.tableNumber);
        const existing = demoSessions.find(
          (s) => s.tableNumber === tableNum && s.status === "OPEN"
        );
        if (existing) {
          throw new Error(`Table ${tableNum} already has an active session.`);
        }
        const session: TableSession = {
          id: `session-${uid()}`,
          tableNumber: tableNum,
          orderType: (body.orderType as OrderType) ?? "DINE_IN",
          status: "OPEN",
          customerName: body.customerName ?? null,
          customerWhatsApp: body.customerWhatsApp ?? null,
          paymentMethod: null,
          paymentReceived: false,
          paymentReceivedAt: null,
          note: body.note ?? null,
          startedAt: new Date().toISOString(),
          closedAt: null,
          restaurantId: "demo-restaurant-1",
          billTotal: "0",
          orders: [],
        };
        demoSessions.unshift(session);
        return { session: clone(session) } as never;
      }

      // GET Live Tables
      if (path === "/api/client/tables" && method === "GET") {
        const summaries: TableSummary[] = demoSessions.map((session) => {
          const rawTotal = session.orders.reduce(
            (acc, o) =>
              acc +
              o.items.reduce((s, it) => s + Number(it.price) * it.quantity, 0),
            0
          );
          const latestActivity = session.orders.length
            ? session.orders[session.orders.length - 1].createdAt
            : session.startedAt;
          return {
            id: session.id,
            tableNumber: session.tableNumber,
            orderType: session.orderType ?? "DINE_IN",
            customerName: session.customerName,
            status: session.status,
            createdAt: session.startedAt,
            orderCount: session.orders.length,
            billTotal: String(rawTotal),
            paymentReceived: session.paymentReceived,
            latestActivity,
          };
        });
        return { tables: summaries } as never;
      }

      // GET Table Detail: /api/client/tables/:sessionId
      const sessionMatch = path.match(/^\/api\/client\/tables\/([^/]+)$/);
      if (sessionMatch && method === "GET") {
        const sId = sessionMatch[1];
        const session = demoSessions.find((s) => s.id === sId);
        if (!session) throw new Error("Table session not found");
        return { session: clone(session) } as never;
      }

      // PATCH Table Session: /api/client/tables/:sessionId
      if (sessionMatch && method === "PATCH") {
        const sId = sessionMatch[1];
        const session = demoSessions.find((s) => s.id === sId);
        if (!session) throw new Error("Table session not found");
        const body = JSON.parse((options.body as string) || "{}");
        if (body.customerName !== undefined) session.customerName = body.customerName;
        if (body.customerWhatsApp !== undefined) session.customerWhatsApp = body.customerWhatsApp;
        if (body.paymentMethod !== undefined) session.paymentMethod = body.paymentMethod;
        if (body.orderType !== undefined) session.orderType = body.orderType as OrderType;
        if (body.paymentReceived !== undefined) {
          session.paymentReceived = Boolean(body.paymentReceived);
          session.paymentReceivedAt = body.paymentReceived ? new Date().toISOString() : null;
          if (body.paymentReceived) {
            session.status = "CLOSED";
            session.closedAt = new Date().toISOString();
          }
        }
        return { session: clone(session) } as never;
      }

      // PATCH Order: /api/client/tables/:sessionId/orders/:orderId
      const orderMatch = path.match(/^\/api\/client\/tables\/([^/]+)\/orders\/([^/]+)$/);
      if (orderMatch && method === "PATCH") {
        const [, sId, oId] = orderMatch;
        const session = demoSessions.find((s) => s.id === sId);
        if (!session) throw new Error("Table session not found");
        const order = session.orders.find((o) => o.id === oId);
        if (!order) throw new Error("Order not found");
        const body = JSON.parse((options.body as string) || "{}");
        if (body.status !== undefined) order.status = body.status as OrderStatus;
        if (body.note !== undefined) order.note = body.note;
        order.updatedAt = new Date().toISOString();
        return { order: clone(order) } as never;
      }

      // POST Close Session: /api/client/tables/:sessionId/close
      const closeMatch = path.match(/^\/api\/client\/tables\/([^/]+)\/close$/);
      if (closeMatch && method === "POST") {
        const sId = closeMatch[1];
        const session = demoSessions.find((s) => s.id === sId);
        if (!session) throw new Error("Table session not found");
        const body = JSON.parse((options.body as string) || "{}");
        session.status = "CLOSED";
        session.closedAt = new Date().toISOString();
        session.paymentReceived = true;
        session.paymentReceivedAt = new Date().toISOString();
        if (body.customerName !== undefined) session.customerName = body.customerName;
        if (body.customerWhatsApp !== undefined) session.customerWhatsApp = body.customerWhatsApp;
        if (body.paymentMethod !== undefined) session.paymentMethod = body.paymentMethod;
        return { session: clone(session) } as never;
      }

      // Image upload
      if (path === "/api/client/upload-signature") {
        throw new Error("Image upload is simulated in preview mode.");
      }

      // Categories POST / PATCH / DELETE
      if (path === "/api/client/categories" && method === "POST") {
        const body = JSON.parse((options.body as string) || "{}");
        const newCat: DemoCategory = {
          id: `cat-${uid()}`,
          name: body.name,
          sortOrder: body.sortOrder ?? categoriesRef.length,
          items: [],
        };
        categoriesRef.push(newCat);
        return clone(newCat) as never;
      }

      const catDetailMatch = path.match(/^\/api\/client\/categories\/([^/]+)$/);
      if (catDetailMatch && method === "PATCH") {
        const cId = catDetailMatch[1];
        const cat = categoriesRef.find((c) => c.id === cId);
        if (!cat) throw new Error("Category not found");
        const body = JSON.parse((options.body as string) || "{}");
        if (body.name) cat.name = body.name;
        return clone(cat) as never;
      }

      if (catDetailMatch && method === "DELETE") {
        const cId = catDetailMatch[1];
        const idx = categoriesRef.findIndex((c) => c.id === cId);
        if (idx !== -1) categoriesRef.splice(idx, 1);
        return { message: "Category deleted" } as never;
      }

      // Menu Items POST / PATCH / DELETE
      if (path === "/api/client/items" && method === "POST") {
        const body = JSON.parse((options.body as string) || "{}");
        const cat = categoriesRef.find((c) => c.id === body.categoryId);
        if (!cat) throw new Error("Category not found");
        const newItem: DemoItem = {
          id: `item-${uid()}`,
          name: body.name,
          description: body.description ?? null,
          price: String(body.price),
          imageUrl: body.imageUrl ?? null,
          isAvailable: body.isAvailable ?? true,
          categoryId: body.categoryId,
        };
        cat.items.push(newItem);
        return clone(newItem) as never;
      }

      const itemDetailMatch = path.match(/^\/api\/client\/items\/([^/]+)$/);
      if (itemDetailMatch && method === "PATCH") {
        const iId = itemDetailMatch[1];
        for (const cat of categoriesRef) {
          const item = cat.items.find((i) => i.id === iId);
          if (item) {
            const body = JSON.parse((options.body as string) || "{}");
            Object.assign(item, body);
            return clone(item) as never;
          }
        }
        throw new Error("Item not found");
      }

      if (itemDetailMatch && method === "DELETE") {
        const iId = itemDetailMatch[1];
        for (const cat of categoriesRef) {
          const idx = cat.items.findIndex((i) => i.id === iId);
          if (idx !== -1) {
            cat.items.splice(idx, 1);
            return { message: "Item deleted" } as never;
          }
        }
        throw new Error("Item not found");
      }

      // POST Create Order on behalf of guest: /api/client/orders
      if (path === "/api/client/orders" && method === "POST") {
        const body = JSON.parse((options.body as string) || "{}");
        const tableNum = Number(body.tableNumber);
        const itemsReq: { menuItemId: string; quantity: number }[] = body.items ?? [];
        if (!Number.isInteger(tableNum) || tableNum < 1 || tableNum > (settingsRef.tableCount ?? 12)) {
          throw new Error(`Please choose a valid table between 1 and ${settingsRef.tableCount ?? 12}`);
        }
        if (!itemsReq.length) throw new Error("Order must include at least one item");

        const itemMap = new Map<string, DemoItem>();
        for (const cat of categoriesRef) {
          for (const item of cat.items) {
            if (item.isAvailable) itemMap.set(item.id, item);
          }
        }
        const rows = itemsReq
          .map((r) => ({ item: itemMap.get(r.menuItemId), quantity: Number(r.quantity) }))
          .filter((r) => r.quantity > 0);
        if (rows.length === 0 || rows.some((r) => !r.item)) {
          throw new Error("One or more items are not available");
        }
        if (rows.some((r) => !Number.isInteger(r.quantity))) {
          throw new Error("Each item must have a valid menuItemId and quantity");
        }
        let orderStatus: OrderStatus = "RECEIVED";
        if (body.status !== undefined) {
          if (!ORDER_STATUS_FLOW.includes(body.status as OrderStatus)) {
            throw new Error("Invalid order status");
          }
          orderStatus = body.status as OrderStatus;
        }

        let session = demoSessions.find(
          (s) => s.tableNumber === tableNum && s.status === "OPEN"
        );
        if (!session) {
          session = {
            id: `session-${uid()}`,
            tableNumber: tableNum,
            orderType: (body.orderType as OrderType) ?? "DINE_IN",
            status: "OPEN",
            customerName: body.customerName ?? null,
            customerWhatsApp: body.customerWhatsApp ?? null,
            paymentMethod: null,
            paymentReceived: false,
            paymentReceivedAt: null,
            note: null,
            startedAt: new Date().toISOString(),
            closedAt: null,
            restaurantId: "demo-restaurant-1",
            billTotal: "0",
            orders: [],
          };
          demoSessions.unshift(session);
        } else if (body.orderType !== undefined) {
          session.orderType = body.orderType as OrderType;
        }

        const orderId = `order-${uid()}`;
        const now = new Date().toISOString();
        const order: Order = {
          id: orderId,
          sessionId: session.id,
          status: orderStatus,
          note: body.note ?? null,
          createdAt: now,
          updatedAt: now,
          items: rows.map((r) => ({
            id: `oi-${uid()}`,
            orderId,
            menuItemId: r.item!.id,
            name: r.item!.name,
            price: r.item!.price,
            quantity: r.quantity,
          })),
        };
        session.orders.push(order);
        session.billTotal = String(
          session.orders.reduce(
            (acc, o) =>
              acc + o.items.reduce((s, it) => s + Number(it.price) * it.quantity, 0),
            0
          )
        );

        return { order: clone(order), session: clone(session) } as never;
      }

      return {} as never;
    },
    []
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user: demoUser,
      loading: false,
      login: async () => demoUser,
      logout: () => {},
      api,
    }),
    [api]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}