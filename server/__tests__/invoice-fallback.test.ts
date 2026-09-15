import request from "supertest";
import app from "../app";
import prisma from "../utils/prisma";
import { buildFallbackInvoicePdf } from "../utils/invoice-pdf-fallback";

jest.mock("../utils/prisma", () => ({
  __esModule: true,
  default: {
    restaurant: { findUnique: jest.fn() },
    tableSession: { findFirst: jest.fn(), findMany: jest.fn(), create: jest.fn() },
    menuItem: { findMany: jest.fn() },
    order: { create: jest.fn() },
  },
}));

jest.mock("../utils/invoice-pdf", () => ({
  __esModule: true,
  buildInvoicePdf: jest.fn(),
}));

// eslint-disable-next-line @typescript-eslint/no-var-requires
const { buildInvoicePdf } = require("../utils/invoice-pdf") as {
  buildInvoicePdf: jest.Mock;
};

const mockPrisma = prisma as any;

const sessionWithOrders = () => ({
  id: "s-inv",
  tableNumber: 4,
  status: "OPEN",
  startedAt: new Date("2026-09-12T14:30:00.000Z"),
  closedAt: null,
  paymentReceived: false,
  paymentMethod: null,
  customerName: "Asha Rao",
  customerWhatsApp: "919876543210",
  restaurant: { name: "Tasty Bites" },
  orders: [
    {
      id: "o1",
      status: "SERVED",
      createdAt: new Date("2026-09-12T14:35:00.000Z"),
      items: [
        { name: "Paneer Tikka", price: 299, quantity: 2 },
        { name: "Butter Naan", price: 40, quantity: 2 },
      ],
    },
    {
      id: "o2",
      status: "SERVED",
      createdAt: new Date("2026-09-12T15:10:00.000Z"),
      items: [{ name: "Gulab Jamun", price: 99, quantity: 1 }],
    },
  ],
});

describe("Invoice PDF fallback (pdfkit unavailable)", () => {
  beforeEach(() => jest.clearAllMocks());

  describe("buildFallbackInvoicePdf", () => {
    it("produces a valid single-page PDF buffer without third-party deps", async () => {
      const buffer = await buildFallbackInvoicePdf({
        restaurantName: "Tasty Bites",
        invoiceNumber: "INV-ABC123",
        tableNumber: 4,
        orderType: "DINE_IN",
        customerName: "Asha Rao",
        customerWhatsApp: "919876543210",
        startedAt: new Date("2026-09-12T14:30:00.000Z"),
        closedAt: null,
        paymentMethod: null,
        paymentReceived: false,
        orders: [
          {
            id: "o1",
            status: "SERVED",
            createdAt: new Date("2026-09-12T14:35:00.000Z"),
            items: [
              { name: "Paneer Tikka", price: 299, quantity: 2 },
              { name: "Butter Naan", price: 40, quantity: 2 },
            ],
          },
        ],
        subtotal: 678,
        taxRate: 5,
        taxAmount: 33.9,
        billTotal: "711.90",
      });

      expect(buffer).toBeInstanceOf(Buffer);
      expect(buffer.length).toBeGreaterThan(1000);
      const head = buffer.slice(0, 9).toString("latin1");
      expect(head).toBe("%PDF-1.4\n");
      const text = buffer.toString("latin1");
      expect((text.match(/endobj/g) || []).length).toBe(6);
      expect(text).toContain("/Subtype /Type1");
      expect(text).toContain("/BaseFont /Helvetica");
    });

    it("sanitizes lone non-ASCII currency glyphs instead of crashing", async () => {
      const buffer = await buildFallbackInvoicePdf({
        restaurantName: "Tasty Bites",
        invoiceNumber: "INV-ABC123",
        tableNumber: 4,
        orderType: "DINE_IN",
        customerName: null,
        customerWhatsApp: null,
        startedAt: new Date(),
        closedAt: null,
        paymentMethod: null,
        paymentReceived: true,
        orders: [
          {
            id: "o1",
            status: "SERVED",
            createdAt: new Date(),
            items: [{ name: "Masala Chai", price: 30, quantity: 1 }],
          },
        ],
        subtotal: 30,
        taxRate: 5,
        taxAmount: 1.5,
        billTotal: "31.50",
      });
      expect(buffer.length).toBeGreaterThan(1000);
    });
  });

  describe("GET /api/:slug/sessions/:sessionId/invoice.pdf", () => {
    it("returns the pdfkit buffer when the primary path succeeds", async () => {
      const primary = Buffer.from("%PDF-primary");
      buildInvoicePdf.mockResolvedValue(primary);
      mockPrisma.tableSession.findFirst.mockResolvedValue(sessionWithOrders());

      const res = await request(app).get("/api/tasty-bites/sessions/s-inv/invoice.pdf");

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toBe("application/pdf");
      expect(res.body).toEqual(primary);
      expect(buildInvoicePdf).toHaveBeenCalledTimes(1);
    });

    it("uses the fallback builder when pdfkit throws, still returning a PDF", async () => {
      buildInvoicePdf.mockRejectedValue(new Error("synthetic pdfkit failure"));
      mockPrisma.tableSession.findFirst.mockResolvedValue(sessionWithOrders());

      const res = await request(app).get("/api/tasty-bites/sessions/s-inv/invoice.pdf");

      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toBe("application/pdf");
      expect(res.body.slice(0, 9).toString("latin1")).toBe("%PDF-1.4\n");
    });
  });
});