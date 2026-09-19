import { Request, Response } from "express";
import { Prisma, OrderStatus, OrderType } from "@prisma/client";
import prisma from "../utils/prisma";
import { AuthRequest } from "../middleware/auth";
import { buildInvoicePdf } from "../utils/invoice-pdf";
import { buildFallbackInvoicePdf } from "../utils/invoice-pdf-fallback";
import { computeBillBreakdown } from "../utils/billing";

const SIX_HOURS = 6 * 60 * 60 * 1000;
// How long an order can sit at READY before it's considered delivered (SERVED).
const SERVE_GRACE_MS = 8_000;
const ORDER_STATUSES: OrderStatus[] = ["RECEIVED", "CONFIRMED", "PREPARING", "READY", "SERVED", "REJECTED"];
const ORDER_TYPES: OrderType[] = ["DINE_IN", "PARCEL", "DELIVERY"];

const toOrderType = (value: unknown): OrderType | null => {
  if (typeof value !== "string") return null;
  const normalized = value.toUpperCase().replace(/[\s-]+/g, "_") as OrderType;
  return ORDER_TYPES.includes(normalized) ? normalized : null;
};

// READY orders are auto-completed to SERVED shortly after the kitchen marks
// them ready. This keeps the guest timeline realtime on the server (so it no
// longer regresses when they navigate away and back) without staff needing to
// click an extra "served" step.
const autoServeReadyOrders = async (restaurantId: string) => {
  await prisma.order.updateMany({
    where: {
      restaurantId,
      status: "READY",
      updatedAt: { lte: new Date(Date.now() - SERVE_GRACE_MS) },
    },
    data: { status: "SERVED" },
  });
};

// ─── STALE SESSION CLEANUP ───────────────────────────────────────────

export const expireStaleSessions = async (restaurantId?: string) => {
  const sixHoursAgo = new Date(Date.now() - SIX_HOURS);
  if (typeof prisma?.tableSession?.updateMany === "function") {
    await prisma.tableSession.updateMany({
      where: {
        status: "OPEN",
        startedAt: { lt: sixHoursAgo },
        ...(restaurantId ? { restaurantId } : {}),
      },
      data: { status: "CLOSED", closedAt: sixHoursAgo },
    });
  }
};

const SESSION_INCLUDE = {
  orders: {
    orderBy: { createdAt: "asc" },
    include: { items: true },
  },
} satisfies Prisma.TableSessionInclude;

type SessionWithOrders = Prisma.TableSessionGetPayload<{ include: typeof SESSION_INCLUDE }>;

const INVOICE_INCLUDE = {
  orders: {
    orderBy: { createdAt: "asc" },
    include: { items: true },
  },
  restaurant: { select: { name: true } },
} satisfies Prisma.TableSessionInclude;

type InvoiceSession = SessionWithOrders & { restaurant?: { name: string } | null };

const computeBillTotal = (session: SessionWithOrders) => {
  const breakdown = computeBillBreakdown(session.orders);
  return breakdown.total.toFixed(2);
};

const serializeSession = (session: SessionWithOrders) => {
  const breakdown = computeBillBreakdown(session.orders);
  return {
    ...session,
    orderType: session.orderType,
    subtotal: breakdown.subtotal.toFixed(2),
    taxRate: breakdown.taxRate,
    taxAmount: breakdown.taxAmount.toFixed(2),
    billTotal: breakdown.total.toFixed(2),
  };
};

// ─── PUBLIC (customer) ───────────────────────────────────────────────

export const getTableAvailability = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug, isActive: true },
    });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    // Expire abandoned sessions before reporting availability
    await expireStaleSessions(restaurant.id);

    const occupied = await prisma.tableSession.findMany({
      where: {
        restaurantId: restaurant.id,
        status: "OPEN",
      },
      select: { tableNumber: true },
    });
    const occupiedNumbers = occupied.map((o) => o.tableNumber);

    const tables = Array.from({ length: restaurant.tableCount }, (_, i) => {
      const number = i + 1;
      return { number, available: !occupiedNumbers.includes(number) };
    });

    return res.json({
      tableCount: restaurant.tableCount,
      tables,
      available: tables.filter((t) => t.available).map((t) => t.number),
      occupied: occupiedNumbers.sort((a, b) => a - b),
    });
  } catch (error) {
    console.error("Error fetching table availability:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createOrJoinSession = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const tableNumber = Number(req.body.tableNumber);

    const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const tableCount = restaurant.tableCount ?? 20;
    if (!Number.isInteger(tableNumber) || tableNumber < 1 || tableNumber > tableCount) {
      return res.status(400).json({
        error: `Please choose a table between 1 and ${tableCount}`,
      });
    }

    const existing = await prisma.tableSession.findFirst({
      where: {
        restaurantId: restaurant.id,
        tableNumber,
        status: "OPEN",
        startedAt: { gte: new Date(Date.now() - SIX_HOURS) },
      },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        error: "That table is already taken. Please pick another one.",
      });
    }

    const session = await prisma.tableSession.create({
      data: { tableNumber, restaurantId: restaurant.id },
      include: SESSION_INCLUDE,
    });

    return res.status(201).json({ session: serializeSession(session) });
  } catch (error) {
    console.error("Error creating/joining session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getSession = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const sessionId = req.params.sessionId as string;

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurant: { slug } },
      include: SESSION_INCLUDE,
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (Date.now() - session.startedAt.getTime() > SIX_HOURS) {
      return res.status(410).json({ error: "Session expired" });
    }

    // Advance any READY orders that have been sitting out long enough.
    await autoServeReadyOrders(session.restaurantId);

    // Re-read so the response reflects the auto-served status.
    const refreshed = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurant: { slug } },
      include: SESSION_INCLUDE,
    });

    return res.json({ session: serializeSession(refreshed ?? session) });
  } catch (error) {
    console.error("Error fetching session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createOrder = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const { sessionId, items, note } = req.body;

    if (typeof sessionId !== "string" || !sessionId) {
      return res.status(400).json({ error: "Session id is required" });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order must include at least one item" });
    }

    const qtyMap = new Map<string, number>();
    for (const item of items) {
      const id = item?.menuItemId;
      const quantity = Number(item?.quantity);
      if (typeof id !== "string" || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ error: "Each item must have a valid menuItemId and quantity" });
      }
      qtyMap.set(id, (qtyMap.get(id) ?? 0) + quantity);
    }

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, status: "OPEN", restaurant: { slug } },
    });
    if (!session) {
      return res.status(404).json({ error: "Session not found or already closed" });
    }

    const menuItems = await prisma.menuItem.findMany({
      where: { id: { in: [...qtyMap.keys()] }, restaurantId: session.restaurantId, isAvailable: true },
    });

    if (menuItems.length !== qtyMap.size) {
      return res.status(400).json({ error: "One or more items are not available" });
    }

    const order = await prisma.order.create({
      data: {
        sessionId: session.id,
        restaurantId: session.restaurantId,
        note: note ?? undefined,
        items: {
          create: menuItems.map((item) => ({
            menuItemId: item.id,
            name: item.name,
            price: item.price,
            quantity: qtyMap.get(item.id)!,
          })),
        },
      },
      include: { items: true },
    });

    const updatedSession = await prisma.tableSession.findFirst({
      where: { id: session.id },
      include: SESSION_INCLUDE,
    });

    const billBreakdown = updatedSession
      ? computeBillBreakdown(updatedSession.orders)
      : { subtotal: 0, taxRate: 5, taxAmount: 0, total: 0 };

    return res.status(201).json({
      order,
      billTotal: billBreakdown.total.toFixed(2),
      subtotal: billBreakdown.subtotal.toFixed(2),
      taxAmount: billBreakdown.taxAmount.toFixed(2),
      taxRate: billBreakdown.taxRate,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── INVOICE PDF ─────────────────────────────────────────────────────

export const renderInvoicePdf = async (session: InvoiceSession) => {
  const data = {
    restaurantName: session.restaurant?.name || "Restaurant",
    invoiceNumber: `INV-${session.id.slice(0, 6).toUpperCase()}`,
    tableNumber: session.tableNumber,
    orderType: session.orderType,
    customerName: session.customerName,
    customerWhatsApp: session.customerWhatsApp,
    startedAt: session.startedAt,
    closedAt: session.closedAt,
    paymentMethod: session.paymentMethod,
    paymentReceived: session.paymentReceived,
    orders: session.orders
      .filter((order) => order.status !== "REJECTED")
      .map((order) => ({
        id: order.id,
        status: order.status,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          name: item.name,
          price: Number(item.price),
          quantity: item.quantity,
        })),
      })),
    ...(() => {
      const bd = computeBillBreakdown(session.orders);
      return {
        subtotal: bd.subtotal,
        taxRate: bd.taxRate,
        taxAmount: bd.taxAmount,
        billTotal: bd.total.toFixed(2),
      };
    })(),
  };

  try {
    return await buildInvoicePdf(data);
  } catch (error) {
    console.warn("pdfkit invoice generation failed, using fallback:", error);
    return buildFallbackInvoicePdf(data);
  }
};

export const getInvoicePdf = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const sessionId = req.params.sessionId as string;

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurant: { slug } },
      include: INVOICE_INCLUDE,
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const buffer = await renderInvoicePdf(session);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${slug}-table-${session.tableNumber}.pdf"`,
    });
    return res.send(buffer);
  } catch (error) {
    console.error("Error generating invoice PDF:", error);
    const message = error instanceof Error ? `${error.message} :: ${error.stack?.split("\n")[1]?.trim() ?? ""}` : String(error);
    return res.status(500).json({ error: "Internal server error", detail: message });
  }
};

export const getClientInvoicePdf = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const sessionId = req.params.sessionId as string;

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurantId },
      include: INVOICE_INCLUDE,
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const buffer = await renderInvoicePdf(session);
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-table-${session.tableNumber}.pdf"`,
    });
    return res.send(buffer);
  } catch (error) {
    console.error("Error generating invoice PDF:", error);
    const message = error instanceof Error ? `${error.message} :: ${error.stack?.split("\n")[1]?.trim() ?? ""}` : String(error);
    return res.status(500).json({ error: "Internal server error", detail: message });
  }
};

// ─── RECEPTION (authenticated CLIENT) ────────────────────────────────

export const listTables = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const includeAll = req.query.all === "true" || req.query.history === "true";

    // Expire ghost sessions before listing
    await expireStaleSessions(restaurantId);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const whereClause: any = { restaurantId };
    if (!includeAll) {
      whereClause.OR = [
        { status: "OPEN" },
        { status: "CLOSED", closedAt: { gte: startOfToday } },
      ];
    }

    const sessions = await prisma.tableSession.findMany({
      where: whereClause,
      include: SESSION_INCLUDE,
      orderBy: { createdAt: "desc" },
    });

    const tables = sessions.map((session) => {
      const latestActivity = session.orders.length
        ? session.orders[session.orders.length - 1].createdAt
        : session.createdAt;
      return {
        id: session.id,
        tableNumber: session.tableNumber,
        orderType: session.orderType,
        customerName: session.customerName,
        customerWhatsApp: session.customerWhatsApp,
        paymentMethod: session.paymentMethod,
        status: session.status,
        createdAt: session.createdAt,
        closedAt: session.closedAt,
        orderCount: session.orders.length,
        orders: session.orders.map((o, idx) => ({
          id: o.id,
          orderNumber: idx + 1,
          status: o.status,
          createdAt: o.createdAt,
          note: o.note,
          items: o.items.map((it) => ({
            id: it.id,
            menuItemId: it.menuItemId,
            name: it.name,
            price: it.price,
            quantity: it.quantity,
          })),
        })),
        ...(() => {
          const bd = computeBillBreakdown(session.orders);
          return {
            subtotal: bd.subtotal.toFixed(2),
            taxRate: bd.taxRate,
            taxAmount: bd.taxAmount.toFixed(2),
            billTotal: bd.total.toFixed(2),
          };
        })(),
        paymentReceived: session.paymentReceived,
        paymentReceivedAt: session.paymentReceivedAt,
        latestActivity,
      };
    });

    return res.json({ tables });
  } catch (error) {
    console.error("Error listing tables:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getTableSession = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const sessionId = req.params.sessionId as string;

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurantId },
      include: SESSION_INCLUDE,
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    return res.json({ session: serializeSession(session) });
  } catch (error) {
    console.error("Error fetching table session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateOrder = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const { sessionId, orderId } = req.params as { sessionId: string; orderId: string };
    const { status, note } = req.body;

    const session = await prisma.tableSession.findFirst({ where: { id: sessionId, restaurantId } });
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const order = await prisma.order.findFirst({ where: { id: orderId, sessionId } });
    if (!order) {
      return res.status(404).json({ error: "Order not found" });
    }

    const data: { status?: OrderStatus; note?: string | null } = {};
    if (status !== undefined) {
      if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid order status" });
      }
      if (order.status === "REJECTED") {
        return res.status(400).json({ error: "Cannot change status of a rejected order" });
      }
      if (status === "REJECTED") {
        if (order.status && order.status !== "RECEIVED") {
          return res.status(400).json({
            error: `Cannot reject order in ${order.status} status`,
          });
        }
      } else {
        const ORDER_FLOW: OrderStatus[] = ["RECEIVED", "CONFIRMED", "PREPARING", "READY", "SERVED"];
        const currentIdx = order.status ? ORDER_FLOW.indexOf(order.status) : 0;
        const newIdx = ORDER_FLOW.indexOf(status as OrderStatus);
        if (newIdx !== -1 && currentIdx !== -1 && newIdx < currentIdx) {
          return res.status(400).json({
            error: `Cannot move order status backwards from ${order.status} to ${status}`,
          });
        }
      }
      data.status = status;
    }
    if (note !== undefined) {
      data.note = note ?? null;
    }

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: "Nothing to update" });
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data,
      include: { items: true },
    });

    return res.json({ order: updated });
  } catch (error) {
    console.error("Error updating order:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const switchTableSession = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const sessionId = req.params.sessionId as string;
    const newTableNumber = Number(req.body.newTableNumber);

    const restaurant = await prisma.restaurant.findUnique({ where: { slug, isActive: true } });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const tableCount = restaurant.tableCount ?? 20;
    if (!Number.isInteger(newTableNumber) || newTableNumber < 1 || newTableNumber > tableCount) {
      return res.status(400).json({
        error: `Please choose a valid table between 1 and ${tableCount}`,
      });
    }

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurantId: restaurant.id, status: "OPEN" },
      include: SESSION_INCLUDE,
    });

    if (!session) {
      return res.status(404).json({ error: "Active session not found" });
    }

    if (session.tableNumber === newTableNumber) {
      return res.json({ session: serializeSession(session) });
    }

    // Check if target table is occupied by another active session
    const existingAtTarget = await prisma.tableSession.findFirst({
      where: {
        restaurantId: restaurant.id,
        tableNumber: newTableNumber,
        status: "OPEN",
        id: { not: sessionId },
        startedAt: { gte: new Date(Date.now() - SIX_HOURS) },
      },
      select: { id: true },
    });

    if (existingAtTarget) {
      return res.status(409).json({
        error: `Table ${newTableNumber} is already occupied. Please pick another table.`,
      });
    }

    // Switch table: previous table immediately becomes free!
    const updated = await prisma.tableSession.update({
      where: { id: sessionId },
      data: { tableNumber: newTableNumber },
      include: SESSION_INCLUDE,
    });

    return res.json({ session: serializeSession(updated) });
  } catch (error) {
    console.error("Error switching table session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const releaseSession = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const sessionId = req.params.sessionId as string;

    const restaurant = await prisma.restaurant.findUnique({ where: { slug } });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurantId: restaurant.id },
      include: { orders: true },
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.orders.length === 0) {
      // If no orders were placed, delete session to cleanly free up table immediately
      await prisma.tableSession.delete({ where: { id: sessionId } });
    } else {
      // If orders exist, mark closed
      await prisma.tableSession.update({
        where: { id: sessionId },
        data: { status: "CLOSED", closedAt: new Date() },
      });
    }

    return res.json({ message: "Table session released successfully" });
  } catch (error) {
    console.error("Error releasing session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── RECEPTION (authenticated CLIENT) ────────────────────────────────

export const createClientOrder = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const {
      tableNumber,
      items,
      note,
      status,
      customerName,
      customerWhatsApp,
      orderType,
    } = req.body;

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
    });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const tableNum = Number(tableNumber);
    const tableCount = restaurant.tableCount ?? 20;
    if (!Number.isInteger(tableNum) || tableNum < 1 || tableNum > tableCount) {
      return res.status(400).json({
        error: `Please choose a valid table between 1 and ${tableCount}`,
      });
    }

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "Order must include at least one item" });
    }

    const qtyMap = new Map<string, number>();
    for (const item of items) {
      const id = item?.menuItemId;
      const quantity = Number(item?.quantity);
      if (typeof id !== "string" || !Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({
          error: "Each item must have a valid menuItemId and quantity",
        });
      }
      qtyMap.set(id, (qtyMap.get(id) ?? 0) + quantity);
    }

    let orderStatus: OrderStatus = "RECEIVED";
    if (status !== undefined) {
      if (!ORDER_STATUSES.includes(status)) {
        return res.status(400).json({ error: "Invalid order status" });
      }
      orderStatus = status as OrderStatus;
    }

    const type = toOrderType(orderType);
    if (orderType !== undefined && type === null) {
      return res.status(400).json({
        error: "Invalid orderType. Must be one of DINE_IN, PARCEL, DELIVERY",
      });
    }

    const menuItems = await prisma.menuItem.findMany({
      where: {
        id: { in: [...qtyMap.keys()] },
        restaurantId,
        isAvailable: true,
      },
    });

    if (menuItems.length !== qtyMap.size) {
      return res.status(400).json({ error: "One or more items are not available" });
    }

    // Reuse an open session for the table if one exists, otherwise open a new one.
    let session = await prisma.tableSession.findFirst({
      where: {
        restaurantId,
        tableNumber: tableNum,
        status: "OPEN",
        startedAt: { gte: new Date(Date.now() - SIX_HOURS) },
      },
    });

    if (session) {
      const sessionData: {
        customerName?: string;
        customerWhatsApp?: string;
        orderType?: OrderType;
      } = {};
      if (customerName) sessionData.customerName = customerName;
      if (customerWhatsApp) sessionData.customerWhatsApp = customerWhatsApp;
      if (type !== null && type !== session.orderType) {
        sessionData.orderType = type;
      }
      if (Object.keys(sessionData).length > 0) {
        session = await prisma.tableSession.update({
          where: { id: session.id },
          data: sessionData,
        });
      }
    } else {
      session = await prisma.tableSession.create({
        data: {
          restaurantId,
          tableNumber: tableNum,
          orderType: type ?? "DINE_IN",
          customerName: customerName || null,
          customerWhatsApp: customerWhatsApp || null,
          status: "OPEN",
        },
      });
    }

    const order = await prisma.order.create({
      data: {
        sessionId: session.id,
        restaurantId,
        status: orderStatus,
        note: note ?? undefined,
        items: {
          create: menuItems.map((item) => ({
            menuItemId: item.id,
            name: item.name,
            price: item.price,
            quantity: qtyMap.get(item.id)!,
          })),
        },
      },
      include: { items: true },
    });

    const updatedSession = await prisma.tableSession.findFirst({
      where: { id: session.id },
      include: SESSION_INCLUDE,
    });

    return res.status(201).json({
      order,
      session: updatedSession ? serializeSession(updatedSession) : null,
    });
  } catch (error) {
    console.error("Error creating order on behalf of guest:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const manualOpenSession = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const { tableNumber, customerName, customerWhatsApp, note, orderType } = req.body;
    const tableNum = Number(tableNumber);

    const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const tableCount = restaurant.tableCount ?? 20;
    if (!Number.isInteger(tableNum) || tableNum < 1 || tableNum > tableCount) {
      return res.status(400).json({
        error: `Please choose a valid table between 1 and ${tableCount}`,
      });
    }

    const existing = await prisma.tableSession.findFirst({
      where: {
        restaurantId,
        tableNumber: tableNum,
        status: "OPEN",
        startedAt: { gte: new Date(Date.now() - SIX_HOURS) },
      },
      select: { id: true },
    });

    if (existing) {
      return res.status(409).json({
        error: `Table ${tableNum} already has an active session.`,
      });
    }

    const type = toOrderType(orderType);
    if (orderType !== undefined && type === null) {
      return res.status(400).json({
        error: "Invalid orderType. Must be one of DINE_IN, PARCEL, DELIVERY",
      });
    }

    const session = await prisma.tableSession.create({
      data: {
        restaurantId,
        tableNumber: tableNum,
        orderType: type ?? "DINE_IN",
        customerName: customerName || null,
        customerWhatsApp: customerWhatsApp || null,
        note: note || null,
        status: "OPEN",
      },
      include: SESSION_INCLUDE,
    });

    return res.status(201).json({ session: serializeSession(session) });
  } catch (error) {
    console.error("Error manually opening session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const transferSession = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const sessionId = req.params.sessionId as string;
    const targetTableNumber = Number(req.body.targetTableNumber);

    const restaurant = await prisma.restaurant.findUnique({ where: { id: restaurantId } });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const tableCount = restaurant.tableCount ?? 20;
    if (!Number.isInteger(targetTableNumber) || targetTableNumber < 1 || targetTableNumber > tableCount) {
      return res.status(400).json({
        error: `Target table must be between 1 and ${tableCount}`,
      });
    }

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurantId, status: "OPEN" },
      include: SESSION_INCLUDE,
    });

    if (!session) {
      return res.status(404).json({ error: "Active session not found" });
    }

    if (session.tableNumber === targetTableNumber) {
      return res.json({ session: serializeSession(session) });
    }

    const existingAtTarget = await prisma.tableSession.findFirst({
      where: {
        restaurantId,
        tableNumber: targetTableNumber,
        status: "OPEN",
        id: { not: sessionId },
        startedAt: { gte: new Date(Date.now() - SIX_HOURS) },
      },
      select: { id: true },
    });

    if (existingAtTarget) {
      return res.status(409).json({
        error: `Table ${targetTableNumber} is already occupied.`,
      });
    }

    const updated = await prisma.tableSession.update({
      where: { id: sessionId },
      data: { tableNumber: targetTableNumber },
      include: SESSION_INCLUDE,
    });

    return res.json({ session: serializeSession(updated) });
  } catch (error) {
    console.error("Error transferring table session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const releaseTable = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const sessionId = req.params.sessionId as string;

    const session = await prisma.tableSession.findFirst({
      where: { id: sessionId, restaurantId },
      include: { orders: true },
    });

    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (session.orders.length === 0) {
      await prisma.tableSession.delete({ where: { id: sessionId } });
      return res.json({ message: "Empty table session cleared successfully" });
    }

    const updated = await prisma.tableSession.update({
      where: { id: sessionId },
      data: { status: "CLOSED", closedAt: new Date() },
      include: SESSION_INCLUDE,
    });

    return res.json({ session: serializeSession(updated), message: "Table session released and closed" });
  } catch (error) {
    console.error("Error releasing table:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateSession = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const sessionId = req.params.sessionId as string;
    const {
      customerName,
      customerWhatsApp,
      paymentMethod,
      paymentReceived,
      note,
      tableNumber,
      status,
      orderType,
    } = req.body;

    const session = await prisma.tableSession.findFirst({ where: { id: sessionId, restaurantId } });
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const data: {
      customerName?: string | null;
      customerWhatsApp?: string | null;
      paymentMethod?: string | null;
      paymentReceived?: boolean;
      paymentReceivedAt?: Date | null;
      status?: "OPEN" | "CLOSED";
      closedAt?: Date | null;
      note?: string | null;
      tableNumber?: number;
      orderType?: OrderType;
    } = {};

    if (tableNumber !== undefined) {
      const tNum = Number(tableNumber);
      if (Number.isInteger(tNum) && tNum > 0 && tNum !== session.tableNumber) {
        // Check availability
        const occupied = await prisma.tableSession.findFirst({
          where: {
            restaurantId,
            tableNumber: tNum,
            status: "OPEN",
            id: { not: sessionId },
            startedAt: { gte: new Date(Date.now() - SIX_HOURS) },
          },
        });
        if (occupied) {
          return res.status(409).json({ error: `Table ${tNum} is already occupied` });
        }
        data.tableNumber = tNum;
      }
    }

    if (status !== undefined) {
      if (status === "CLOSED" || status === "OPEN") {
        data.status = status;
        if (status === "CLOSED" && !session.closedAt) {
          data.closedAt = new Date();
        } else if (status === "OPEN") {
          data.closedAt = null;
        }
      }
    }

    if (customerName !== undefined) data.customerName = customerName ?? null;
    if (customerWhatsApp !== undefined) data.customerWhatsApp = customerWhatsApp ?? null;
    if (paymentMethod !== undefined) data.paymentMethod = paymentMethod ?? null;
    if (orderType !== undefined) {
      const type = toOrderType(orderType);
      if (type === null) {
        return res.status(400).json({
          error: "Invalid orderType. Must be one of DINE_IN, PARCEL, DELIVERY",
        });
      }
      data.orderType = type;
    }
    if (paymentReceived !== undefined) {
      data.paymentReceived = Boolean(paymentReceived);
      data.paymentReceivedAt = paymentReceived ? new Date() : null;
      // Payment received → session immediately closes and the table frees up.
      if (paymentReceived) {
        data.status = "CLOSED";
        data.closedAt = new Date();
      }
    }
    if (note !== undefined) data.note = note ?? null;

    if (Object.keys(data).length === 0) {
      return res.status(400).json({ error: "Nothing to update" });
    }

    await prisma.tableSession.update({ where: { id: sessionId }, data });

    const full = await prisma.tableSession.findFirst({
      where: { id: sessionId },
      include: SESSION_INCLUDE,
    });

    if (!full) {
      return res.status(404).json({ error: "Session not found" });
    }

    return res.json({ session: serializeSession(full) });
  } catch (error) {
    console.error("Error updating session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const closeSession = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const sessionId = req.params.sessionId as string;
    const { customerName, customerWhatsApp, paymentMethod } = req.body ?? {};

    const session = await prisma.tableSession.findFirst({ where: { id: sessionId, restaurantId } });
    if (!session) {
      return res.status(404).json({ error: "Session not found" });
    }

    const data: {
      status?: "CLOSED";
      closedAt?: Date;
      paymentReceived?: boolean;
      paymentReceivedAt?: Date;
      customerName?: string | null;
      customerWhatsApp?: string | null;
      paymentMethod?: string | null;
    } = {
      status: "CLOSED",
      closedAt: new Date(),
      paymentReceived: true,
      paymentReceivedAt: new Date(),
    };

    if (customerName !== undefined) data.customerName = customerName ?? null;
    if (customerWhatsApp !== undefined) data.customerWhatsApp = customerWhatsApp ?? null;
    if (paymentMethod !== undefined) data.paymentMethod = paymentMethod ?? null;

    await prisma.tableSession.update({ where: { id: sessionId }, data });

    const full = await prisma.tableSession.findFirst({
      where: { id: sessionId },
      include: SESSION_INCLUDE,
    });

    if (!full) {
      return res.status(404).json({ error: "Session not found" });
    }

    return res.json({ session: serializeSession(full) });
  } catch (error) {
    console.error("Error closing session:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};