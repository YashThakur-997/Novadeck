import { Request, Response } from "express";
import prisma from "../utils/prisma";

export const getRestaurantBySlug = async (req: Request, res: Response) => {
  try {
    const slug = req.params.slug as string;

    const restaurant = await prisma.restaurant.findUnique({
      where: { slug, isActive: true },
      include: {
        categories: {
          orderBy: { sortOrder: "asc" },
          include: {
            items: {
              where: { isAvailable: true },
              orderBy: { createdAt: "asc" },
            },
          },
        },
      },
    });

    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    return res.json(restaurant);
  } catch (error) {
    console.error("Error fetching restaurant:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
