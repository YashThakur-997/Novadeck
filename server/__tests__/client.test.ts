import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";
import { generateToken } from "../utils/auth";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    category: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    menuItem: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    restaurant: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

const mockPrisma = prisma as any;

const clientToken = generateToken({
  id: "client-1",
  role: "CLIENT",
  restaurantId: "rest-1",
});

describe("Client routes", () => {
  beforeEach(() => jest.clearAllMocks());

  // ─── Categories ──────────────────────────────────
  describe("Categories", () => {
    it("GET /api/client/categories - lists categories", async () => {
      mockPrisma.category.findMany.mockResolvedValue([
        { id: "c1", name: "Starters", sortOrder: 0, items: [] },
      ]);

      const res = await request(app)
        .get("/api/client/categories")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it("POST /api/client/categories - creates category", async () => {
      mockPrisma.category.create.mockResolvedValue({
        id: "c2",
        name: "Mains",
        sortOrder: 1,
      });

      const res = await request(app)
        .post("/api/client/categories")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "Mains", sortOrder: 1 });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe("Mains");
    });

    it("PATCH /api/client/categories/:id - updates category", async () => {
      mockPrisma.category.findFirst.mockResolvedValue({ id: "c1" });
      mockPrisma.category.update.mockResolvedValue({
        id: "c1",
        name: "Updated",
      });

      const res = await request(app)
        .patch("/api/client/categories/c1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "Updated" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated");
    });

    it("PATCH /api/client/categories/:id - 404 for wrong restaurant", async () => {
      mockPrisma.category.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .patch("/api/client/categories/c1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "X" });

      expect(res.status).toBe(404);
    });

    it("DELETE /api/client/categories/:id - deletes category", async () => {
      mockPrisma.category.findFirst.mockResolvedValue({ id: "c1" });
      mockPrisma.category.delete.mockResolvedValue({});

      const res = await request(app)
        .delete("/api/client/categories/c1")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
    });
  });

  // ─── Menu Items ──────────────────────────────────
  describe("Menu Items", () => {
    it("GET /api/client/items - lists items", async () => {
      mockPrisma.menuItem.findMany.mockResolvedValue([
        { id: "i1", name: "Burger", price: 9.99 },
      ]);

      const res = await request(app)
        .get("/api/client/items")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
    });

    it("POST /api/client/items - creates item", async () => {
      mockPrisma.category.findFirst.mockResolvedValue({ id: "c1" });
      mockPrisma.menuItem.create.mockResolvedValue({
        id: "i1",
        name: "Fries",
        price: 4.99,
      });

      const res = await request(app)
        .post("/api/client/items")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "Fries", price: 4.99, categoryId: "c1" });

      expect(res.status).toBe(201);
      expect(res.body.name).toBe("Fries");
    });

    it("POST /api/client/items - 400 for missing fields", async () => {
      const res = await request(app)
        .post("/api/client/items")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "Fries" });

      expect(res.status).toBe(400);
    });

    it("PATCH /api/client/items/:id - updates item", async () => {
      mockPrisma.menuItem.findFirst.mockResolvedValue({ id: "i1" });
      mockPrisma.menuItem.update.mockResolvedValue({
        id: "i1",
        name: "Burger Deluxe",
      });

      const res = await request(app)
        .patch("/api/client/items/i1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "Burger Deluxe" });

      expect(res.status).toBe(200);
    });

    it("DELETE /api/client/items/:id - deletes item", async () => {
      mockPrisma.menuItem.findFirst.mockResolvedValue({ id: "i1" });
      mockPrisma.menuItem.delete.mockResolvedValue({});

      const res = await request(app)
        .delete("/api/client/items/i1")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
    });
  });

  // ─── Restaurant Settings ─────────────────────────
  describe("Restaurant Settings", () => {
    it("GET /api/client/settings - returns settings", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        name: "Tasty",
        slug: "tasty",
        themeConfig: { primaryColor: "#FF0000" },
        socialLinks: { instagram: "tasty" },
      });

      const res = await request(app)
        .get("/api/client/settings")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.themeConfig.primaryColor).toBe("#FF0000");
    });

    it("PATCH /api/client/settings - updates settings", async () => {
      mockPrisma.restaurant.update.mockResolvedValue({
        name: "Updated Name",
        slug: "tasty",
        themeConfig: null,
        socialLinks: null,
      });

      const res = await request(app)
        .patch("/api/client/settings")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ name: "Updated Name" });

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Updated Name");
    });
  });

  // ─── Auth guard ──────────────────────────────────
  it("rejects unauthenticated client routes", async () => {
    const res = await request(app).get("/api/client/categories");
    expect(res.status).toBe(401);
  });

  it("rejects admin accessing client routes", async () => {
    const adminToken = require("../utils/auth").generateToken({
      id: "admin-1",
      role: "ADMIN",
    });

    const res = await request(app)
      .get("/api/client/categories")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(403);
  });
});
