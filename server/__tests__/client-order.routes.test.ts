import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";
import { generateToken } from "../utils/auth";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    restaurant: {
      findUnique: jest.fn(),
    },
    menuItem: {
      findMany: jest.fn(),
    },
    tableSession: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    order: {
      create: jest.fn(),
    },
  },
}));

const mockPrisma = prisma as any;

const clientToken = generateToken({
  id: "client-1",
  role: "CLIENT",
  restaurantId: "rest-1",
});

const adminToken = generateToken({ id: "admin-1", role: "ADMIN" });

const baseSession = {
  id: "s1",
  tableNumber: 5,
  status: "OPEN",
  customerName: null,
  customerWhatsApp: null,
  paymentMethod: null,
  paymentReceived: false,
  paymentReceivedAt: null,
  note: null,
  startedAt: new Date(),
  closedAt: null,
  restaurantId: "rest-1",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const menuItem = { id: "mi-1", name: "Paneer Butter Masala", price: "240.00" };

const orderSummary = {
  id: "o1",
  sessionId: "s1",
  restaurantId: "rest-1",
  status: "CONFIRMED",
  note: null,
  createdAt: new Date(),
  updatedAt: new Date(),
  items: [{ id: "oi1", name: "Paneer Butter Masala", price: "240.00", quantity: 2 }],
};

const sessionWithOrders = (orders = [orderSummary]) => ({
  ...baseSession,
  orders,
});

describe("Create order on behalf of guest (client routes)", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("POST /api/client/orders", () => {
    it("rejects unauthenticated requests", async () => {
      const res = await request(app)
        .post("/api/client/orders")
        .send({ tableNumber: 5, items: [{ menuItemId: "mi-1", quantity: 2 }] });
      expect(res.status).toBe(401);
    });

    it("rejects admin role", async () => {
      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ tableNumber: 5, items: [{ menuItemId: "mi-1", quantity: 2 }] });
      expect(res.status).toBe(403);
    });

    it("creates a new session and order when the table is free", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([menuItem]);
      mockPrisma.tableSession.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(sessionWithOrders());
      mockPrisma.tableSession.create.mockResolvedValue(baseSession);
      mockPrisma.order.create.mockResolvedValue({
        ...orderSummary,
        status: "RECEIVED",
      });

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({
          tableNumber: 5,
          customerName: "Rahul",
          items: [{ menuItemId: "mi-1", quantity: 2 }],
          note: "Extra paneer",
        });

      expect(res.status).toBe(201);
      expect(mockPrisma.tableSession.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          restaurantId: "rest-1",
          tableNumber: 5,
          customerName: "Rahul",
          status: "OPEN",
        }),
      });
      expect(mockPrisma.order.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          sessionId: "s1",
          status: "RECEIVED",
          note: "Extra paneer",
          items: {
            create: [
              {
                menuItemId: "mi-1",
                name: "Paneer Butter Masala",
                price: "240.00",
                quantity: 2,
              },
            ],
          },
        }),
        include: { items: true },
      });
      expect(res.body.order).toMatchObject({ status: "RECEIVED" });
      expect(res.body.session.billTotal).toBe("504.00");
    });

    it("reuses an existing open session for the table", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([menuItem]);
      mockPrisma.tableSession.findFirst
        .mockResolvedValueOnce({ ...baseSession, customerName: "Old Guest" })
        .mockResolvedValueOnce(sessionWithOrders());
      mockPrisma.order.create.mockResolvedValue(orderSummary);

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ tableNumber: 5, items: [{ menuItemId: "mi-1", quantity: 1 }] });

      expect(res.status).toBe(201);
      expect(mockPrisma.tableSession.create).not.toHaveBeenCalled();
      expect(mockPrisma.order.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ sessionId: "s1" }),
        })
      );
      expect(res.body.session.billTotal).toBe("504.00");
    });

    it("starts the order at the requested status on an existing session", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([menuItem]);
      mockPrisma.tableSession.findFirst
        .mockResolvedValueOnce(baseSession)
        .mockResolvedValueOnce(sessionWithOrders());
      mockPrisma.order.create.mockResolvedValue(orderSummary);

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({
          tableNumber: 5,
          status: "CONFIRMED",
          items: [{ menuItemId: "mi-1", quantity: 2 }],
        });

      expect(res.status).toBe(201);
      expect(mockPrisma.order.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ status: "CONFIRMED" }),
        include: { items: true },
      });
    });

    it("returns 404 for an unknown restaurant", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ tableNumber: 5, items: [{ menuItemId: "mi-1", quantity: 1 }] });

      expect(res.status).toBe(404);
    });

    it("returns 400 for an invalid table number", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ tableNumber: 25, items: [{ menuItemId: "mi-1", quantity: 1 }] });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/between 1 and 20/i);
      expect(mockPrisma.order.create).not.toHaveBeenCalled();
    });

    it("returns 400 when the items array is empty", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ tableNumber: 5, items: [] });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/at least one item/i);
    });

    it("returns 400 when one or more items are unavailable", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([menuItem]);

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({
          tableNumber: 5,
          items: [
            { menuItemId: "mi-1", quantity: 1 },
            { menuItemId: "mi-missing", quantity: 1 },
          ],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/not available/i);
    });

    it("returns 400 for an invalid status", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.menuItem.findMany.mockResolvedValue([menuItem]);
      mockPrisma.tableSession.findFirst.mockResolvedValueOnce(baseSession);

      const res = await request(app)
        .post("/api/client/orders")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({
          tableNumber: 5,
          status: "PAID",
          items: [{ menuItemId: "mi-1", quantity: 1 }],
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/invalid order status/i);
      expect(mockPrisma.order.create).not.toHaveBeenCalled();
    });
  });
});