import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";
import { generateToken } from "../utils/auth";
import bcrypt from "bcryptjs";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
    },
    restaurant: {
      findUnique: jest.fn(),
    },
    $transaction: jest.fn(async (fn: Function) => fn(mockPrisma)),
  },
}));

const mockPrisma = prisma as any;

const adminToken = generateToken({ id: "admin-1", role: "ADMIN" });
const clientToken = generateToken({
  id: "client-1",
  role: "CLIENT",
  restaurantId: "rest-1",
});

describe("Auth routes", () => {
  beforeEach(() => jest.clearAllMocks());

  // ─── POST /api/auth/register ─────────────────────
  describe("POST /api/auth/register", () => {
    it("registers a new admin", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: "admin-1",
        email: "admin@test.com",
        role: "ADMIN",
      });

      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "admin@test.com", password: "secret123" });

      expect(res.status).toBe(201);
      expect(res.body.user.email).toBe("admin@test.com");
      expect(res.body.user.role).toBe("ADMIN");
      expect(res.body.token).toBeDefined();
    });

    it("rejects duplicate email", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: "existing" });

      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "admin@test.com", password: "secret123" });

      expect(res.status).toBe(409);
      expect(res.body.error).toBe("Email already registered");
    });

    it("rejects missing fields", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({ email: "a@b.com" });

      expect(res.status).toBe(400);
    });
  });

  // ─── POST /api/auth/login ─────────────────────────
  describe("POST /api/auth/login", () => {
    const realHash = "$2b$12$A2Wk61HA9QOCkF3ha6dixe/HeXIW194NUF3xovJEzOQ8TSJ828Mny";

    it("logs in with valid credentials", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: "admin-1",
        email: "admin@test.com",
        passwordHash: realHash,
        role: "ADMIN",
        restaurantId: null,
      });

      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "admin@test.com", password: "secret123" });

      expect(res.status).toBe(200);
      expect(res.body.user.role).toBe("ADMIN");
      expect(res.body.token).toBeDefined();
    });

    it("rejects wrong password", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({
        id: "admin-1",
        email: "admin@test.com",
        passwordHash: realHash,
        role: "ADMIN",
        restaurantId: null,
      });

      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "admin@test.com", password: "wrong" });

      expect(res.status).toBe(401);
      expect(res.body.error).toBe("Invalid credentials");
    });

    it("rejects unknown email", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post("/api/auth/login")
        .send({ email: "nobody@test.com", password: "secret123" });

      expect(res.status).toBe(401);
    });
  });
});

describe("Admin routes", () => {
  beforeEach(() => jest.clearAllMocks());

  // ─── GET /api/admin/clients ──────────────────────
  it("lists all clients (admin only)", async () => {
    mockPrisma.user.findMany.mockResolvedValue([
      {
        id: "client-1",
        email: "client@test.com",
        role: "CLIENT",
        restaurantId: "rest-1",
        restaurant: { name: "Tasty", slug: "tasty" },
      },
    ]);

    const res = await request(app)
      .get("/api/admin/clients")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
  });

  it("rejects unauthenticated access", async () => {
    const res = await request(app).get("/api/admin/clients");
    expect(res.status).toBe(401);
  });

  it("rejects client role access", async () => {
    const res = await request(app)
      .get("/api/admin/clients")
      .set("Authorization", `Bearer ${clientToken}`);

    expect(res.status).toBe(403);
  });

  // ─── POST /api/admin/clients ─────────────────────
  it("creates a new client with restaurant", async () => {
    mockPrisma.user.findUnique.mockResolvedValue(null);
    mockPrisma.restaurant.findUnique.mockResolvedValue(null);
    mockPrisma.$transaction.mockImplementation(async (fn: Function) => fn(mockPrisma));

    mockPrisma.restaurant.create = jest.fn().mockResolvedValue({
      id: "rest-new",
      slug: "new-restaurant",
      name: "New Restaurant",
    });

    mockPrisma.user.create = jest.fn().mockResolvedValue({
      id: "client-new",
      email: "new@test.com",
      role: "CLIENT",
      restaurantId: "rest-new",
    });

    const res = await request(app)
      .post("/api/admin/clients")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        email: "new@test.com",
        password: "pass123",
        restaurantName: "New Restaurant",
        slug: "new-restaurant",
      });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("new@test.com");
    expect(res.body.restaurant.slug).toBe("new-restaurant");
  });

  // ─── DELETE /api/admin/clients/:id ───────────────
  it("deletes a client", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "client-1",
      role: "CLIENT",
    });
    mockPrisma.user.delete.mockResolvedValue({});

    const res = await request(app)
      .delete("/api/admin/clients/client-1")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  it("prevents deleting admin users", async () => {
    mockPrisma.user.findUnique.mockResolvedValue({
      id: "admin-1",
      role: "ADMIN",
    });

    const res = await request(app)
      .delete("/api/admin/clients/admin-1")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(403);
  });
});
