import { Response } from "express";
import prisma from "../utils/prisma";
import { AuthRequest } from "../middleware/auth";

// ─── CATEGORIES ──────────────────────────────────────────

export const getCategories = async (req: AuthRequest, res: Response) => {
  try {
    const categories = await prisma.category.findMany({
      where: { restaurantId: req.user!.restaurantId! },
      include: { items: { orderBy: { createdAt: "asc" } } },
      orderBy: { sortOrder: "asc" },
    });

    return res.json(categories);
  } catch (error) {
    console.error("Error fetching categories:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createCategory = async (req: AuthRequest, res: Response) => {
  try {
    const { name, sortOrder } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Category name is required" });
    }

    const category = await prisma.category.create({
      data: {
        name,
        sortOrder: sortOrder ?? 0,
        restaurantId: req.user!.restaurantId!,
      },
    });

    return res.status(201).json(category);
  } catch (error) {
    console.error("Error creating category:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateCategory = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, sortOrder } = req.body;

    const existing = await prisma.category.findFirst({
      where: { id, restaurantId: req.user!.restaurantId! },
    });

    if (!existing) {
      return res.status(404).json({ error: "Category not found" });
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(sortOrder !== undefined && { sortOrder }),
      },
    });

    return res.json(category);
  } catch (error) {
    console.error("Error updating category:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteCategory = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const existing = await prisma.category.findFirst({
      where: { id, restaurantId: req.user!.restaurantId! },
    });

    if (!existing) {
      return res.status(404).json({ error: "Category not found" });
    }

    await prisma.category.delete({ where: { id } });

    return res.json({ message: "Category deleted successfully" });
  } catch (error) {
    console.error("Error deleting category:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── MENU ITEMS ──────────────────────────────────────────

export const getMenuItems = async (req: AuthRequest, res: Response) => {
  try {
    const items = await prisma.menuItem.findMany({
      where: { restaurantId: req.user!.restaurantId! },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    });

    return res.json(items);
  } catch (error) {
    console.error("Error fetching menu items:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const { name, description, price, imageUrl, categoryId, isAvailable } =
      req.body;

    if (!name || price === undefined || !categoryId) {
      return res
        .status(400)
        .json({ error: "Name, price, and categoryId are required" });
    }

    const category = await prisma.category.findFirst({
      where: { id: categoryId, restaurantId: req.user!.restaurantId! },
    });

    if (!category) {
      return res.status(404).json({ error: "Category not found" });
    }

    const item = await prisma.menuItem.create({
      data: {
        name,
        description,
        price,
        imageUrl,
        isAvailable: isAvailable ?? true,
        categoryId,
        restaurantId: req.user!.restaurantId!,
      },
    });

    return res.status(201).json(item);
  } catch (error) {
    console.error("Error creating menu item:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { name, description, price, imageUrl, categoryId, isAvailable } =
      req.body;

    const existing = await prisma.menuItem.findFirst({
      where: { id, restaurantId: req.user!.restaurantId! },
    });

    if (!existing) {
      return res.status(404).json({ error: "Menu item not found" });
    }

    if (categoryId) {
      const category = await prisma.category.findFirst({
        where: { id: categoryId, restaurantId: req.user!.restaurantId! },
      });
      if (!category) {
        return res.status(404).json({ error: "Category not found" });
      }
    }

    const item = await prisma.menuItem.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(categoryId !== undefined && { categoryId }),
        ...(isAvailable !== undefined && { isAvailable }),
      },
    });

    return res.json(item);
  } catch (error) {
    console.error("Error updating menu item:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const existing = await prisma.menuItem.findFirst({
      where: { id, restaurantId: req.user!.restaurantId! },
    });

    if (!existing) {
      return res.status(404).json({ error: "Menu item not found" });
    }

    await prisma.menuItem.delete({ where: { id } });

    return res.json({ message: "Menu item deleted successfully" });
  } catch (error) {
    console.error("Error deleting menu item:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── RESTAURANT SETTINGS (Theme + Social Links) ──────────

export const getRestaurantSettings = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const restaurant = await prisma.restaurant.findUnique({
      where: { id: req.user!.restaurantId! },
      select: { name: true, slug: true, themeConfig: true, socialLinks: true },
    });

    if (!restaurant) {
      return res.status(404).json({ error: "Restaurant not found" });
    }

    return res.json(restaurant);
  } catch (error) {
    console.error("Error fetching restaurant settings:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateRestaurantSettings = async (
  req: AuthRequest,
  res: Response
) => {
  try {
    const { name, themeConfig, socialLinks } = req.body;

    const restaurant = await prisma.restaurant.update({
      where: { id: req.user!.restaurantId! },
      data: {
        ...(name !== undefined && { name }),
        ...(themeConfig !== undefined && { themeConfig }),
        ...(socialLinks !== undefined && { socialLinks }),
      },
      select: { name: true, slug: true, themeConfig: true, socialLinks: true },
    });

    return res.json(restaurant);
  } catch (error) {
    console.error("Error updating restaurant settings:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
