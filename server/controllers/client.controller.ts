import { Response } from "express";
import prisma from "../utils/prisma";
import cloudinary, {
  CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET,
  CLOUDINARY_CLOUD_NAME,
} from "../utils/cloudinary";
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

    const parsedPrice = Number(price);
    if (isNaN(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({ error: "Price must be a non-negative number" });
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

    if (price !== undefined) {
      const parsedPrice = Number(price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return res.status(400).json({ error: "Price must be a non-negative number" });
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
      select: {
        name: true,
        slug: true,
        imageUrl: true,
        tableCount: true,
        themeConfig: true,
        socialLinks: true,
      },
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
    const { name, imageUrl, themeConfig, socialLinks, tableCount } = req.body;

    if (tableCount !== undefined) {
      if (
        !Number.isInteger(tableCount) ||
        tableCount < 1 ||
        tableCount > 200
      ) {
        return res
          .status(400)
          .json({ error: "Table count must be between 1 and 200" });
      }
    }

    const restaurant = await prisma.restaurant.update({
      where: { id: req.user!.restaurantId! },
      data: {
        ...(name !== undefined && { name }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(tableCount !== undefined && { tableCount }),
        ...(themeConfig !== undefined && { themeConfig }),
        ...(socialLinks !== undefined && { socialLinks }),
      },
      select: {
        name: true,
        slug: true,
        imageUrl: true,
        tableCount: true,
        themeConfig: true,
        socialLinks: true,
      },
    });

    return res.json(restaurant);
  } catch (error) {
    console.error("Error updating restaurant settings:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── IMAGE UPLOAD (Cloudinary signed upload) ──────────

export const getUploadSignature = async (req: AuthRequest, res: Response) => {
  try {
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      return res
        .status(500)
        .json({ error: "Cloudinary is not configured on the server" });
    }

    const folder = `novadeck/${req.user!.restaurantId}`;
    const timestamp = Math.floor(Date.now() / 1000);

    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      CLOUDINARY_API_SECRET
    );

    return res.json({
      cloudName: CLOUDINARY_CLOUD_NAME,
      apiKey: CLOUDINARY_API_KEY,
      timestamp: String(timestamp),
      signature,
      folder,
    });
  } catch (error) {
    console.error("Error generating upload signature:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

// ─── OFFERS (promotional banners) ──────────────────────────

export const listOffers = async (req: AuthRequest, res: Response) => {
  try {
    const offers = await prisma.offer.findMany({
      where: { restaurantId: req.user!.restaurantId! },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      include: { menuItem: { select: { id: true, name: true } } },
    });
    return res.json({ offers });
  } catch (error) {
    console.error("Error fetching offers:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const createOffer = async (req: AuthRequest, res: Response) => {
  try {
    const { title, subtitle, imageUrl, menuItemId, isActive, sortOrder } =
      req.body;

    if (!title || !imageUrl) {
      return res
        .status(400)
        .json({ error: "Offer title and image are required" });
    }

    if (menuItemId) {
      const item = await prisma.menuItem.findFirst({
        where: { id: menuItemId, restaurantId: req.user!.restaurantId! },
      });
      if (!item) {
        return res.status(400).json({ error: "Linked menu item not found" });
      }
    }

    const offer = await prisma.offer.create({
      data: {
        title,
        subtitle,
        imageUrl,
        menuItemId: menuItemId || null,
        isActive: isActive ?? true,
        sortOrder: sortOrder ?? 0,
        restaurantId: req.user!.restaurantId!,
      },
    });

    return res.status(201).json(offer);
  } catch (error) {
    console.error("Error creating offer:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateOffer = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;
    const { title, subtitle, imageUrl, menuItemId, isActive, sortOrder } =
      req.body;

    const existing = await prisma.offer.findFirst({
      where: { id, restaurantId: req.user!.restaurantId! },
    });

    if (!existing) {
      return res.status(404).json({ error: "Offer not found" });
    }

    if (menuItemId) {
      const item = await prisma.menuItem.findFirst({
        where: { id: menuItemId, restaurantId: req.user!.restaurantId! },
      });
      if (!item) {
        return res.status(400).json({ error: "Linked menu item not found" });
      }
    }

    const offer = await prisma.offer.update({
      where: { id },
      data: {
        ...(title !== undefined && { title }),
        ...(subtitle !== undefined && { subtitle }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(menuItemId !== undefined && { menuItemId: menuItemId || null }),
        ...(isActive !== undefined && { isActive }),
        ...(sortOrder !== undefined && { sortOrder }),
      },
    });

    return res.json(offer);
  } catch (error) {
    console.error("Error updating offer:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteOffer = async (req: AuthRequest, res: Response) => {
  try {
    const id = req.params.id as string;

    const existing = await prisma.offer.findFirst({
      where: { id, restaurantId: req.user!.restaurantId! },
    });

    if (!existing) {
      return res.status(404).json({ error: "Offer not found" });
    }

    await prisma.offer.delete({ where: { id } });
    return res.json({ ok: true });
  } catch (error) {
    console.error("Error deleting offer:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};
