import { Request, Response } from "express";
import { getRestaurantBySlug } from "../controllers/restaurant.controller";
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

function mockRes(): Response {
  const res: any = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("getRestaurantBySlug", () => {
  beforeEach(() => jest.clearAllMocks());

  it("returns restaurant with categories and items", async () => {
    const fakeRestaurant = {
      id: "r1",
      slug: "tasty-bites",
      name: "Tasty Bites",
      isActive: true,
      categories: [
        {
          id: "c1",
          name: "Starters",
          sortOrder: 0,
          items: [
            { id: "i1", name: "Spring Rolls", price: 5.99, isAvailable: true },
          ],
        },
      ],
    };

    mockPrisma.restaurant.findUnique.mockResolvedValue(fakeRestaurant);

    const req = { params: { slug: "tasty-bites" } } as unknown as Request;
    const res = mockRes();

    await getRestaurantBySlug(req, res);

    expect(mockPrisma.restaurant.findUnique).toHaveBeenCalledWith({
      where: { slug: "tasty-bites", isActive: true },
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
    expect(res.json).toHaveBeenCalledWith(fakeRestaurant);
  });

  it("returns 404 when restaurant not found", async () => {
    mockPrisma.restaurant.findUnique.mockResolvedValue(null);

    const req = { params: { slug: "nope" } } as unknown as Request;
    const res = mockRes();

    await getRestaurantBySlug(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: "Restaurant not found" });
  });

  it("returns 500 on prisma error", async () => {
    mockPrisma.restaurant.findUnique.mockRejectedValue(new Error("DB down"));

    const req = { params: { slug: "tasty-bites" } } as unknown as Request;
    const res = mockRes();
    const consoleSpy = jest.spyOn(console, "error").mockImplementation();

    await getRestaurantBySlug(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: "Internal server error" });
    consoleSpy.mockRestore();
  });
});
