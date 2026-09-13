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
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
            tableCount: true,
            imageUrl: true,
            themeConfig: true,
            socialLinks: true,
            _count: {
              select: {
                categories: true,
                items: true,
                orders: true,
                sessions: { where: { status: "OPEN" } },
              },
            },
          },
        },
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

export const updateClient = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { email, password, restaurantName, slug, tableCount, isActive, themeConfig } = req.body;

    const user = await prisma.user.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!user) {
      return res.status(404).json({ error: "Client not found" });
    }

    if (user.role === "ADMIN") {
      return res.status(403).json({ error: "Cannot modify admin user via this endpoint" });
    }

    // If changing email, check uniqueness
    if (email && email !== user.email) {
      const existing = await prisma.user.findUnique({ where: { email } });
      if (existing) {
        return res.status(409).json({ error: "Email is already in use by another user" });
      }
    }

    // If changing slug, check uniqueness
    if (slug && user.restaurant && slug !== user.restaurant.slug) {
      const existingSlug = await prisma.restaurant.findUnique({ where: { slug } });
      if (existingSlug) {
        return res.status(409).json({ error: "Slug is already taken by another restaurant" });
      }
    }

    await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
      const userData: { email?: string; passwordHash?: string } = {};
      if (email) userData.email = email;
      if (password) userData.passwordHash = await hashPassword(password);

      if (Object.keys(userData).length > 0) {
        await tx.user.update({
          where: { id },
          data: userData,
        });
      }

      if (user.restaurantId) {
        const restData: {
          name?: string;
          slug?: string;
          tableCount?: number;
          isActive?: boolean;
          themeConfig?: any;
        } = {};
        if (restaurantName) restData.name = restaurantName;
        if (slug) restData.slug = slug;
        if (tableCount !== undefined) restData.tableCount = Number(tableCount);
        if (isActive !== undefined) restData.isActive = Boolean(isActive);
        if (themeConfig !== undefined) restData.themeConfig = themeConfig;

        if (Object.keys(restData).length > 0) {
          await tx.restaurant.update({
            where: { id: user.restaurantId },
            data: restData,
          });
        }
      }
    });

    const updated = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        role: true,
        restaurantId: true,
        restaurant: {
          select: {
            id: true,
            name: true,
            slug: true,
            isActive: true,
            tableCount: true,
            imageUrl: true,
            themeConfig: true,
            socialLinks: true,
            _count: {
              select: {
                categories: true,
                items: true,
                orders: true,
                sessions: { where: { status: "OPEN" } },
              },
            },
          },
        },
        createdAt: true,
      },
    });

    return res.json(updated);
  } catch (error) {
    console.error("Error updating client:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const toggleClientStatus = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const user = await prisma.user.findUnique({
      where: { id },
      include: { restaurant: true },
    });

    if (!user || !user.restaurant) {
      return res.status(404).json({ error: "Client restaurant not found" });
    }

    const updatedRestaurant = await prisma.restaurant.update({
      where: { id: user.restaurant.id },
      data: { isActive: !user.restaurant.isActive },
    });

    return res.json({
      id: user.id,
      restaurantId: updatedRestaurant.id,
      isActive: updatedRestaurant.isActive,
    });
  } catch (error) {
    console.error("Error toggling client status:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
