import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";
import { generateToken } from "../utils/auth";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    tableSession: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    order: {
      findFirst: jest.fn(),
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

const OPEN_SESSION = {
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
  createdAt: new Date(),
  closedAt: null,
  orders: [],
};

const baseSession = () => ({
  ...OPEN_SESSION,
  orders: [
    {
      id: "o1",
      status: "RECEIVED",
      note: null,
      createdAt: new Date(),
      items: [
        { id: "oi1", name: "Burger", price: 10, quantity: 2 },
        { id: "oi2", name: "Fries", price: 4.5, quantity: 1 },
      ],
    },
  ],
});

describe("Reception routes (/api/client/tables)", () => {
  beforeEach(() => jest.clearAllMocks());

  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/client/tables");
    expect(res.status).toBe(401);
  });

  it("rejects admin role", async () => {
    const adminToken = generateToken({ id: "admin-1", role: "ADMIN" });

    const res = await request(app)
      .get("/api/client/tables")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(403);
  });

  describe("GET /api/client/tables", () => {
    it("lists open tables with totals", async () => {
      mockPrisma.tableSession.findMany.mockResolvedValue([baseSession()]);

      const res = await request(app)
        .get("/api/client/tables")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.tables).toHaveLength(1);
      expect(res.body.tables[0]).toMatchObject({
        id: "s1",
        tableNumber: 5,
        orderCount: 1,
        subtotal: "24.50",
        billTotal: "25.73",
        paymentReceived: false,
      });
    });

    it("includes sessions closed today", async () => {
      mockPrisma.tableSession.findMany.mockResolvedValue([
        baseSession(),
        { ...baseSession(), id: "s2", status: "CLOSED", paymentReceived: true },
      ]);

      const res = await request(app)
        .get("/api/client/tables")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.tables).toHaveLength(2);
      expect(res.body.tables[1]).toMatchObject({
        id: "s2",
        status: "CLOSED",
        paymentReceived: true,
      });
    });
  });

  describe("GET /api/client/tables/:sessionId", () => {
    it("returns session detail", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue(baseSession());

      const res = await request(app)
        .get("/api/client/tables/s1")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.session.subtotal).toBe("24.50");
      expect(res.body.session.billTotal).toBe("25.73");
      expect(res.body.session.orders).toHaveLength(1);
    });

    it("returns 404 for session of another restaurant", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/client/tables/other")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /api/client/tables/:sessionId/orders/:orderId", () => {
    it("updates order status", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({ id: "s1" });
      mockPrisma.order.findFirst.mockResolvedValue({ id: "o1", sessionId: "s1" });
      mockPrisma.order.update.mockResolvedValue({
        id: "o1",
        status: "PREPARING",
        items: [],
      });

      const res = await request(app)
        .patch("/api/client/tables/s1/orders/o1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ status: "PREPARING" });

      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe("PREPARING");
    });

    it("rejects invalid status value", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({ id: "s1" });
      mockPrisma.order.findFirst.mockResolvedValue({ id: "o1", sessionId: "s1" });

      const res = await request(app)
        .patch("/api/client/tables/s1/orders/o1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ status: "BOGUS" });

      expect(res.status).toBe(400);
    });

    it("returns 404 when order belongs to no session", async () => {
      mockPrisma.tableSession.findFirst.mockResolvedValue({ id: "s1" });
      mockPrisma.order.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .patch("/api/client/tables/s1/orders/o1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ status: "READY" });

      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /api/client/tables/:sessionId", () => {
    it("records payment received with timestamp", async () => {
      mockPrisma.tableSession.findFirst
        .mockResolvedValueOnce({ id: "s1" })
        .mockResolvedValueOnce({
          ...baseSession(),
          paymentReceived: true,
          paymentReceivedAt: new Date(),
        });
      mockPrisma.tableSession.update.mockResolvedValue({ id: "s1" });

      const res = await request(app)
        .patch("/api/client/tables/s1")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ paymentReceived: true, paymentMethod: "UPI" });

      expect(res.status).toBe(200);
      expect(mockPrisma.tableSession.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            paymentReceived: true,
            paymentMethod: "UPI",
            paymentReceivedAt: expect.any(Date),
            status: "CLOSED",
            closedAt: expect.any(Date),
          }),
        })
      );
    });
  });

  describe("POST /api/client/tables/:sessionId/close", () => {
    it("closes the session and marks paid", async () => {
      mockPrisma.tableSession.findFirst
        .mockResolvedValueOnce({ id: "s1", restaurantId: "rest-1" })
        .mockResolvedValueOnce({ ...baseSession(), status: "CLOSED", paymentReceived: true });

      const res = await request(app)
        .post("/api/client/tables/s1/close")
        .set("Authorization", `Bearer ${clientToken}`)
        .send({ customerName: "Alice", paymentMethod: "CASH" });

      expect(res.status).toBe(200);
      expect(mockPrisma.tableSession.update).toHaveBeenCalledWith({
        where: { id: "s1" },
        data: expect.objectContaining({
          status: "CLOSED",
          paymentReceived: true,
          closedAt: expect.any(Date),
          customerName: "Alice",
          paymentMethod: "CASH",
        }),
      });
    });
  });
});