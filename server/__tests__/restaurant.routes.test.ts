import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    restaurant: {
      findUnique: jest.fn(),
    },
  },
}));

const mockPrisma = prisma as unknown as {
  restaurant: { findUnique: jest.Mock };
};

describe("GET /api/:slug", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns 200 with restaurant data", async () => {
    const fakeRestaurant = {
      id: "r1",
      slug: "tasty-bites",
      name: "Tasty Bites",
      isActive: true,
      themeConfig: { primaryColor: "#FF0000" },
      socialLinks: { instagram: "tastybites" },
      categories: [
        {
          id: "c1",
          name: "Main Course",
          sortOrder: 1,
          items: [
            {
              id: "i1",
              name: "Burger",
              description: "Tasty beef burger",
              price: 12.99,
              imageUrl: null,
              isAvailable: true,
            },
          ],
        },
      ],
    };

    mockPrisma.restaurant.findUnique.mockResolvedValue(fakeRestaurant);

    const res = await request(app).get("/api/tasty-bites");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(fakeRestaurant);
    expect(res.body.slug).toBe("tasty-bites");
    expect(res.body.categories).toHaveLength(1);
    expect(res.body.categories[0].items).toHaveLength(1);
  });

  it("returns 404 for unknown slug", async () => {
    mockPrisma.restaurant.findUnique.mockResolvedValue(null);

    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Restaurant not found" });
  });

  it("returns 500 on database error", async () => {
    const consoleErrorSpy = jest
      .spyOn(console, "error")
      .mockImplementation(() => {});

    try {
      mockPrisma.restaurant.findUnique.mockRejectedValue(
        new Error("Connection refused")
      );

      const res = await request(app).get("/api/tasty-bites");

      expect(res.status).toBe(500);
      expect(res.body).toEqual({ error: "Internal server error" });
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});
