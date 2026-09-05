import { Response } from "express";
import type { Prisma } from "@prisma/client";
import prisma from "../utils/prisma";
import { hashPassword } from "../utils/auth";
import { AuthRequest } from "../middleware/auth";

export const createClient = async (req: AuthRequest, res: Response) => {
  try {
    const { email, password, restaurantName, slug } = req.body;

    if (!email || !password || !restaurantName || !slug) {
      return res
        .status(400)
        .json({ error: "Email, password, restaurantName, and slug are required" });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).json({ error: "Email already registered" });
    }

    const existingSlug = await prisma.restaurant.findUnique({
      where: { slug },
    });
    if (existingSlug) {
      return res.status(409).json({ error: "Slug already taken" });
    }

    const passwordHash = await hashPassword(password);

    const result = await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const restaurant = await tx.restaurant.create({
        data: { name: restaurantName, slug },
      });

      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: "CLIENT",
          restaurantId: restaurant.id,
        },
        select: {
          id: true,
          email: true,
          role: true,
          restaurantId: true,
        },
      });

      return { user, restaurant };
    });

    return res.status(201).json(result);
  } catch (error) {
    console.error("Error creating client:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteClient = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const user = await prisma.user.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Client not found" });
    }

    if (user.role === "ADMIN") {
      return res.status(403).json({ error: "Cannot delete admin users" });
    }

    await prisma.user.delete({ where: { id } });

    return res.json({ message: "Client deleted successfully" });
  } catch (error) {
    console.error("Error deleting client:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const listClients = async (req: AuthRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: "CLIENT" },
      select: {
        id: true,
        email: true,
        role: true,
        restaurantId: true,
        restaurant: { select: { name: true, slug: true, isActive: true } },
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return res.json(users);
  } catch (error) {
    console.error("Error listing clients:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
