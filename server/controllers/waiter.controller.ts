import { Request, Response } from "express";
import { WaiterCallStatus } from "@prisma/client";
import prisma from "../utils/prisma";
import { AuthRequest } from "../middleware/auth";

// ─── PUBLIC (customer) ───────────────────────────────────────────────

export const createWaiterCall = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;
    const { tableNumber, sessionId, note } = req.body;

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug, isActive: true },
    });
    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    const tableNum = Number(tableNumber);
    const tableCount = restaurant.tableCount ?? 20;
    if (!Number.isInteger(tableNum) || tableNum < 1 || tableNum > tableCount) {
      return res.status(400).json({
        error: `Please choose a table between 1 and ${tableCount}`,
      });
    }

    // If a session is provided, it must belong to this restaurant and match the table.
    if (typeof sessionId === "string" && sessionId) {
      const session = await prisma.tableSession.findFirst({
        where: { id: sessionId, restaurantId: restaurant.id },
        select: { id: true, tableNumber: true },
      });
      if (!session) {
        return res.status(400).json({ error: "Session not found for this restaurant" });
      }
      if (session.tableNumber !== tableNum) {
        return res.status(400).json({
          error: "Table number does not match the active session",
        });
      }
    }

    const waiterCall = await prisma.waiterCall.create({
      data: {
        tableNumber: tableNum,
        sessionId: typeof sessionId === "string" ? sessionId : null,
        note: typeof note === "string" && note.trim() ? note.trim() : null,
        restaurantId: restaurant.id,
      },
    });

    return res.status(201).json({ waiterCall });
  } catch (error) {
    console.error("Error creating waiter call:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── RECEPTION (authenticated CLIENT) ────────────────────────────────

export const listWaiterCalls = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const onlyPending = req.query.status === "PENDING" || !req.query.all;
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

    const waiterCalls = await prisma.waiterCall.findMany({
      where: {
        restaurantId,
        ...(onlyPending ? { status: WaiterCallStatus.PENDING } : {}),
        createdAt: { gte: since },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return res.json({ waiterCalls });
  } catch (error) {
    console.error("Error listing waiter calls:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const acknowledgeWaiterCall = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = req.user!.restaurantId!;
    const id = req.params.id as string;

    const existing = await prisma.waiterCall.findFirst({
      where: { id, restaurantId },
    });
    if (!existing) {
      return res.status(404).json({ error: "Waiter call not found" });
    }

    if (existing.status === WaiterCallStatus.ACKNOWLEDGED) {
      return res.json({ waiterCall: existing });
    }

    const waiterCall = await prisma.waiterCall.update({
      where: { id },
      data: {
        status: WaiterCallStatus.ACKNOWLEDGED,
        acknowledgedAt: new Date(),
      },
    });

    return res.json({ waiterCall });
  } catch (error) {
    console.error("Error acknowledging waiter call:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};