import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    restaurant: {
      findUnique: jest.fn(),
    },
    tableSession: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    menuItem: {
      findMany: jest.fn(),
    },
    order: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
  },
}));

const mockPrisma = prisma as any;

const restWithCount = (overrides: Record<string, any> = {}) => ({
  id: "rest-1",
  tableCount: 20,
  ...overrides,
});

describe("Public ordering routes (/api/:slug)", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("GET /api/:slug/tables", () => {
    it("returns table count and free tables", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(restWithCount());
      mockPrisma.tableSession.findMany.mockResolvedValue([
        { tableNumber: 3 },
        { tableNumber: 5 },
      ]);

      const res = await request(app).get("/api/tasty-bites/tables");

      expect(res.status).toBe(200);
      expect(res.body.tableCount).toBe(20);
      expect(res.body.tables).toHaveLength(20);
      expect(res.body.tables[2]).toEqual({ number: 3, available: false });
      expect(res.body.tables[4]).toEqual({ number: 5, available: false });
      expect(res.body.tables[6]).toEqual({ number: 7, available: true });
      expect(res.body.available).toHaveLength(18);
      expect(res.body.occupied).toEqual([3, 5]);
    });

    it("returns 404 for unknown restaurant", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(null);

      const res = await request(app).get("/api/unknown/tables");

      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/:slug/sessions", () => {
    it("rejects a table that is already occupied", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(restWithCount());
      mockPrisma.tableSession.findFirst.mockResolvedValue({
        id: "s1",
        tableNumber: 5,
      });

      const res = await request(app)
        .post("/api/tasty-bites/sessions")
        .send({ tableNumber: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/already taken/i);
      expect(mockPrisma.tableSession.create).not.toHaveBeenCalled();
    });

    it("creates a new session when the table is free", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(restWithCount());
      mockPrisma.tableSession.findFirst.mockResolvedValue(null);
      mockPrisma.tableSession.create.mockResolvedValue({
        id: "s-new",
        tableNumber: 7,
        status: "OPEN",
        startedAt: new Date(),
        createdAt: new Date(),
        orders: [],
      });

      const res = await request(app)
        .post("/api/tasty-bites/sessions")
        .send({ tableNumber: 7 });

      expect(res.status).toBe(201);
      expect(mockPrisma.tableSession.create).toHaveBeenCalledWith({
        data: { tableNumber: 7, restaurantId: "rest-1" },
        include: expect.any(Object),
      });
    });

    it("returns 400 for invalid table number", async () => {
      const res = await request(app)
        .post("/api/tasty-bites/sessions")
        .send({ tableNumber: 0 });

      expect(res.status).toBe(400);
    });

    it("returns 400 for a table beyond the restaurant count", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(restWithCount());

      const res = await request(app)
        .post("/api/tasty-bites/sessions")
        .send({ tableNumber: 21 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/between 1 and 20/i);
    });

    it("returns 404 for unknown restaurant", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/unknown/sessions")
        .send({ tableNumber: 3 });

      expect(res.status).toBe(404);
    });
  });

  describe("GET /api/:slug/sessions/:sessionId", () => {
    it("returns the session with totals", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({
        id: "s1",
        tableNumber: 5,
        status: "OPEN",
        startedAt: new Date(),
        orders: [
          {
            id: "o1",
            status: "RECEIVED",
            items: [{ name: "Burger", price: 10, quantity: 2 }],
          },
        ],
      });

      const res = await request(app).get("/api/tasty-bites/sessions/s1");

      expect(res.status).toBe(200);
      expect(res.body.session.subtotal).toBe("20.00");
      expect(res.body.session.billTotal).toBe("21.00");
    });

    it("returns 410 for sessions older than 6 hours", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({
        id: "s1",
        startedAt: new Date(Date.now() - 7 * 60 * 60 * 1000),
        orders: [],
      });

      const res = await request(app).get("/api/tasty-bites/sessions/s1");

      expect(res.status).toBe(410);
      expect(res.body.error).toBe("Session expired");
    });

    it("returns 404 when session not found", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue(null);

      const res = await request(app).get("/api/tasty-bites/sessions/nope");

      expect(res.status).toBe(404);
    });
  });

  describe("GET /api/:slug/sessions/:sessionId/invoice.pdf", () => {
    it("returns a PDF invoice for the session", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({
        id: "s1",
        tableNumber: 5,
        status: "CLOSED",
        startedAt: new Date(),
        closedAt: new Date(),
        paymentReceived: true,
        paymentMethod: "UPI",
        customerName: "Rahul",
        orders: [
          {
            id: "o1",
            status: "SERVED",
            createdAt: new Date(),
            items: [
              { name: "Paneer Butter Masala", price: 275, quantity: 1 },
              { name: "Garlic Naan", price: 60, quantity: 2 },
            ],
          },
        ],
        restaurant: { name: "Tasty Bites" },
      });

      const res = await request(app).get(
        "/api/tasty-bites/sessions/s1/invoice.pdf"
      );

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/^application\/pdf/);
      expect(res.headers["content-disposition"]).toContain("invoice-");
      expect(Buffer.isBuffer(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(1000);
    });

    it("returns 404 when the session does not exist", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue(null);

      const res = await request(app).get(
        "/api/tasty-bites/sessions/nope/invoice.pdf"
      );

      expect(res.status).toBe(404);
    });
  });

  describe("POST /api/:slug/orders", () => {
    it("creates an order with snapshotted items", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValueOnce({
        id: "s1",
        restaurantId: "rest-1",
        status: "OPEN",
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([
        { id: "i1", name: "Burger", price: 10, restaurantId: "rest-1" },
        { id: "i2", name: "Fries", price: 4.5, restaurantId: "rest-1" },
      ]);
      mockPrisma.order.create.mockResolvedValue({
        id: "o1",
        status: "RECEIVED",
        items: [
          { id: "oi1", name: "Burger", price: 10, quantity: 2 },
          { id: "oi2", name: "Fries", price: 4.5, quantity: 1 },
        ],
      });
      mockPrisma.tableSession.findFirst.mockResolvedValueOnce({
        id: "s1",
        status: "OPEN",
        orders: [
          {
            id: "o1",
            status: "RECEIVED",
            items: [
              { name: "Burger", price: 10, quantity: 2 },
              { name: "Fries", price: 4.5, quantity: 1 },
            ],
          },
        ],
      });

      const res = await request(app)
        .post("/api/tasty-bites/orders")
        .send({
          sessionId: "s1",
          items: [
            { menuItemId: "i1", quantity: 2 },
            { menuItemId: "i2", quantity: 1 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.order.id).toBe("o1");
      expect(res.body.subtotal).toBe("24.50");
      expect(res.body.billTotal).toBe("25.73");
    });

    it("returns 400 for empty items", async () => {
      const res = await request(app)
        .post("/api/tasty-bites/orders")
        .send({ sessionId: "s1", items: [] });

      expect(res.status).toBe(400);
    });

    it("returns 404 for closed or missing session", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/tasty-bites/orders")
        .send({ sessionId: "s1", items: [{ menuItemId: "i1", quantity: 1 }] });

      expect(res.status).toBe(404);
    });

    it("returns 400 when an item is unavailable", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({
        id: "s1",
        restaurantId: "rest-1",
        status: "OPEN",
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([]);

      const res = await request(app)
        .post("/api/tasty-bites/orders")
        .send({ sessionId: "s1", items: [{ menuItemId: "i1", quantity: 1 }] });

      expect(res.status).toBe(400);
      expect(res.body.error).toBe("One or more items are not available");
    });
  });
});