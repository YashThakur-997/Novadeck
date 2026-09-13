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
    tableSession: {
      findFirst: jest.fn(),
    },
    waiterCall: {
      create: jest.fn(),
      findMany: jest.fn(),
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

const adminToken = generateToken({ id: "admin-1", role: "ADMIN" });

const call = (overrides: Record<string, any> = {}) => ({
  id: "wc-1",
  tableNumber: 5,
  sessionId: null,
  note: null,
  status: "PENDING",
  acknowledgedAt: null,
  restaurantId: "rest-1",
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

describe("Waiter call routes", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("POST /api/:slug/waiter-call", () => {
    it("creates a waiter call for a valid table", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.waiterCall.create.mockResolvedValue(call());

      const res = await request(app)
        .post("/api/tasty-bites/waiter-call")
        .send({ tableNumber: 5 });

      expect(res.status).toBe(201);
      expect(mockPrisma.waiterCall.create).toHaveBeenCalledWith({
        data: {
          tableNumber: 5,
          sessionId: null,
          note: null,
          restaurantId: "rest-1",
        },
      });
      expect(res.body.waiterCall).toMatchObject({ tableNumber: 5 });
    });

    it("stores the optional note", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.waiterCall.create.mockResolvedValue(call({ note: "Need water" }));

      const res = await request(app)
        .post("/api/tasty-bites/waiter-call")
        .send({ tableNumber: 3, note: "Need water" });

      expect(res.status).toBe(201);
      expect(mockPrisma.waiterCall.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ note: "Need water" }),
        })
      );
    });

    it("returns 404 for unknown restaurant", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/unknown/waiter-call")
        .send({ tableNumber: 5 });

      expect(res.status).toBe(404);
    });

    it("returns 400 for invalid table number", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });

      const res = await request(app)
        .post("/api/tasty-bites/waiter-call")
        .send({ tableNumber: 21 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/between 1 and 20/i);
    });

    it("returns 400 when the session does not belong to the restaurant", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.tableSession.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/tasty-bites/waiter-call")
        .send({ tableNumber: 5, sessionId: "s-other" });

      expect(res.status).toBe(400);
      expect(mockPrisma.waiterCall.create).not.toHaveBeenCalled();
    });

    it("returns 400 when the session table number mismatches", async () => {
      mockPrisma.restaurant.findUnique.mockResolvedValue({
        id: "rest-1",
        tableCount: 20,
      });
      mockPrisma.tableSession.findFirst.mockResolvedValue({
        id: "s1",
        tableNumber: 9,
      });

      const res = await request(app)
        .post("/api/tasty-bites/waiter-call")
        .send({ tableNumber: 5, sessionId: "s1" });

      expect(res.status).toBe(400);
      expect(mockPrisma.waiterCall.create).not.toHaveBeenCalled();
    });
  });

  describe("GET /api/client/waiter-calls", () => {
    it("rejects unauthenticated requests", async () => {
      const res = await request(app).get("/api/client/waiter-calls");
      expect(res.status).toBe(401);
    });

    it("rejects admin role", async () => {
      const res = await request(app)
        .get("/api/client/waiter-calls")
        .set("Authorization", `Bearer ${adminToken}`);
      expect(res.status).toBe(403);
    });

    it("lists pending waiter calls by default", async () => {
      mockPrisma.waiterCall.findMany.mockResolvedValue([
        call({ tableNumber: 7 }),
        call({ id: "wc-2", tableNumber: 3, status: "ACKNOWLEDGED" }),
      ]);

      const res = await request(app)
        .get("/api/client/waiter-calls")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(res.body.waiterCalls).toHaveLength(2);
      expect(mockPrisma.waiterCall.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            restaurantId: "rest-1",
            status: "PENDING",
          }),
        })
      );
    });

    it("lists all recent calls when all=true", async () => {
      mockPrisma.waiterCall.findMany.mockResolvedValue([call()]);

      const res = await request(app)
        .get("/api/client/waiter-calls?all=true")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(mockPrisma.waiterCall.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.not.objectContaining({ status: "PENDING" }),
        })
      );
    });
  });

  describe("POST /api/client/waiter-calls/:id/acknowledge", () => {
    it("acknowledges a pending call", async () => {
      mockPrisma.waiterCall.findFirst.mockResolvedValue(call());
      mockPrisma.waiterCall.update.mockResolvedValue(
        call({ status: "ACKNOWLEDGED", acknowledgedAt: new Date() })
      );

      const res = await request(app)
        .post("/api/client/waiter-calls/wc-1/acknowledge")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(mockPrisma.waiterCall.update).toHaveBeenCalledWith({
        where: { id: "wc-1" },
        data: expect.objectContaining({
          status: "ACKNOWLEDGED",
          acknowledgedAt: expect.any(Date),
        }),
      });
      expect(res.body.waiterCall.status).toBe("ACKNOWLEDGED");
    });

    it("is idempotent for already acknowledged calls", async () => {
      mockPrisma.waiterCall.findFirst.mockResolvedValue(
        call({ status: "ACKNOWLEDGED", acknowledgedAt: new Date() })
      );

      const res = await request(app)
        .post("/api/client/waiter-calls/wc-1/acknowledge")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(200);
      expect(mockPrisma.waiterCall.update).not.toHaveBeenCalled();
    });

    it("returns 404 when the call belongs to another restaurant", async () => {
      mockPrisma.waiterCall.findFirst.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/client/waiter-calls/other/acknowledge")
        .set("Authorization", `Bearer ${clientToken}`);

      expect(res.status).toBe(404);
    });
  });
});