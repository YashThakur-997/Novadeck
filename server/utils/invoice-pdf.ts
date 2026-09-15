import PDFDocument from "pdfkit";

export interface InvoiceItemData {
  name: string;
  price: number | string;
  quantity: number;
}

export interface InvoiceOrderData {
  id: string;
  status: string;
  createdAt: Date;
  items: InvoiceItemData[];
}

export interface InvoiceData {
  restaurantName: string;
  invoiceNumber: string;
  tableNumber: number | string;
  orderType: string;
  customerName: string | null;
  customerWhatsApp: string | null;
  startedAt: Date;
  closedAt: Date | null;
  paymentMethod: string | null;
  paymentReceived: boolean;
  orders: InvoiceOrderData[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  billTotal: string;
}

const ACCENT = "#059669"; // Emerald 600
const DARK = "#0f172a";   // Slate 900
const INK = "#1e293b";    // Slate 800
const MUTED = "#64748b";  // Slate 500
const RULE = "#e2e8f0";   // Slate 200
const BAND = "#f8fafc";   // Slate 50

// ASCII-safe INR amounts — pdfkit's built-in Helvetica cannot embed the unicode ₹ glyph,
// so we use the clean "Rs." prefix for 100% reliable rendering in all PDF viewers.
const money = (value: number | string) =>
  `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}`;

const M = 40;
const W = 595.28;
const LEFT = M;
const RIGHT = W - M;

// Item columns
const COL_NUM_W = 24;
const NAME_MAX = RIGHT - 190;
const COL_QTY_R = RIGHT - 145;
const COL_RATE_R = RIGHT - 85;
const COL_AMT_R = RIGHT - 8;

const META_LABEL_R = RIGHT - 150;
const META_VALUE_R = RIGHT;

const orderTypeLabel = (t?: string) =>
  ({ DINE_IN: "Dine In", PARCEL: "Parcel", DELIVERY: "Delivery" }[(t ?? "") as string] ?? t ?? "Dine In");

let doc: InstanceType<typeof PDFDocument>;

const rightCell = (text: string, x: number, y: number, width: number) =>
  doc.text(text, x - width, y, { width, align: "right" });

export const buildInvoicePdf = (data: InvoiceData): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    doc = new PDFDocument({
      size: "A4",
      margin: M,
      info: {
        Title: `${data.restaurantName} — Tax Invoice ${data.invoiceNumber}`,
        Author: data.restaurantName,
        Subject: "Restaurant Dining Bill",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    let y = 35;

    // Top Brand Accent Line
    doc.rect(0, 0, W, 6).fill(ACCENT);

    // Restaurant Name + Document Header
    doc.font("Helvetica-Bold").fontSize(22).fillColor(DARK);
    doc.text(data.restaurantName, LEFT, y, { width: 340, lineBreak: false });

    doc.font("Helvetica-Bold").fontSize(13).fillColor(ACCENT);
    rightCell("TAX INVOICE", RIGHT, y + 2, 160);

    y += 24;
    doc.font("Helvetica").fontSize(9).fillColor(MUTED);
    doc.text("ORIGINAL FOR RECIPIENT • RESTAURANT BILL", LEFT, y, { width: 320 });
    rightCell(
      new Date(data.startedAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      }),
      RIGHT,
      y,
      200
    );

    y += 18;
    doc.moveTo(LEFT, y).lineTo(RIGHT, y).lineWidth(1).strokeColor(RULE).stroke();
    y += 14;

    // Two-Column Metadata Box
    const metaBoxY = y;
    doc.roundedRect(LEFT, metaBoxY, RIGHT - LEFT, 68, 6).fill(BAND);
    doc.roundedRect(LEFT, metaBoxY, RIGHT - LEFT, 68, 6).lineWidth(0.5).strokeColor(RULE).stroke();

    const mPad = 10;
    const mRowH = 16;
    let mLeftY = metaBoxY + mPad;

    // Left Column: Customer & Table Info
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    doc.text("Customer:", LEFT + mPad, mLeftY, { width: 60 });
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(DARK);
    doc.text(data.customerName || "Walk-in Guest", LEFT + mPad + 60, mLeftY, { width: 170, ellipsis: true });

    mLeftY += mRowH;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    doc.text("Contact:", LEFT + mPad, mLeftY, { width: 60 });
    doc.font("Helvetica").fontSize(9.5).fillColor(INK);
    doc.text(data.customerWhatsApp ? `+${data.customerWhatsApp.replace(/\D/g, "")}` : "Not Provided", LEFT + mPad + 60, mLeftY, { width: 170 });

    mLeftY += mRowH;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    doc.text("Table:", LEFT + mPad, mLeftY, { width: 60 });
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(ACCENT);
    doc.text(`Table ${data.tableNumber} • ${orderTypeLabel(data.orderType)}`, LEFT + mPad + 60, mLeftY, { width: 170 });

    // Right Column: Invoice & Payment Info
    let mRightY = metaBoxY + mPad;
    const rLabelX = RIGHT - 220;
    const rValX = RIGHT - mPad;

    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    rightCell("Invoice No:", rLabelX, mRightY, 90);
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(DARK);
    rightCell(data.invoiceNumber, rValX, mRightY, 120);

    mRightY += mRowH;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    rightCell("Payment Mode:", rLabelX, mRightY, 90);
    doc.font("Helvetica").fontSize(9.5).fillColor(INK);
    rightCell(data.paymentMethod ? data.paymentMethod.toUpperCase() : "Counter Settlement", rValX, mRightY, 120);

    mRightY += mRowH;
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    rightCell("Payment Status:", rLabelX, mRightY, 90);
    if (data.paymentReceived) {
      doc.font("Helvetica-Bold").fontSize(9.5).fillColor(ACCENT);
      rightCell("PAID (SETTLED)", rValX, mRightY, 120);
    } else {
      doc.font("Helvetica-Bold").fontSize(9.5).fillColor("#dc2626");
      rightCell("PENDING", rValX, mRightY, 120);
    }

    y = metaBoxY + 80;

    // Items Table Header
    doc.rect(LEFT, y, RIGHT - LEFT, 22).fill(DARK);
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor("#ffffff");
    doc.text("#", LEFT + 8, y + 6, { width: COL_NUM_W });
    doc.text("ITEM DESCRIPTION", LEFT + 8 + COL_NUM_W, y + 6);
    rightCell("QTY", COL_QTY_R, y + 6, 40);
    rightCell("RATE", COL_RATE_R, y + 6, 60);
    rightCell("TOTAL", COL_AMT_R, y + 6, 80);
    y += 26;

    if (data.orders.length === 0) {
      doc.font("Helvetica").fontSize(10).fillColor(MUTED);
      doc.text("No items billed.", LEFT + 8, y);
      y += 24;
    }

    let globalItemNum = 1;

    for (const [orderIndex, order] of data.orders.entries()) {
      if (data.orders.length > 1) {
        doc.font("Helvetica-Bold").fontSize(8).fillColor(MUTED);
        doc.text(
          `DINING ROUND ${orderIndex + 1} • ${order.status.replace(/_/g, " ").toUpperCase()}`,
          LEFT + 8,
          y
        );
        y += 12;
      }

      for (const item of order.items) {
        const rowH = 16;
        const lineTotal = Number(item.price) * item.quantity;

        doc.font("Helvetica").fontSize(9).fillColor(MUTED);
        doc.text(String(globalItemNum++), LEFT + 8, y, { width: COL_NUM_W });

        doc.font("Helvetica-Bold").fontSize(9.5).fillColor(INK);
        doc.text(item.name, LEFT + 8 + COL_NUM_W, y, {
          width: NAME_MAX - (LEFT + 8 + COL_NUM_W),
          height: rowH,
          ellipsis: true,
        });

        doc.font("Helvetica").fontSize(9.5).fillColor(INK);
        rightCell(String(item.quantity), COL_QTY_R, y, 40);
        rightCell(money(item.price), COL_RATE_R, y, 60);

        doc.font("Helvetica-Bold").fontSize(9.5).fillColor(DARK);
        rightCell(money(lineTotal), COL_AMT_R, y, 80);

        y += rowH;
      }

      if (data.orders.length > 1) {
        const roundSum = order.items.reduce(
          (sum, it) => sum + Number(it.price) * it.quantity,
          0
        );
        doc.font("Helvetica").fontSize(8).fillColor(MUTED);
        rightCell("Round Subtotal:", COL_RATE_R, y + 1, 100);
        doc.font("Helvetica-Bold").fontSize(8.5).fillColor(INK);
        rightCell(money(roundSum), COL_AMT_R, y + 1, 80);
        y += 12;
      }

      doc.moveTo(LEFT, y).lineTo(RIGHT, y).lineWidth(0.5).strokeColor(RULE).stroke();
      y += 8;
    }

    // Bill Summary & Tax Calculation Box
    y += 6;
    const sumBoxW = 240;
    const sumBoxX = RIGHT - sumBoxW;

    // Subtotal Row
    doc.font("Helvetica-Bold").fontSize(9).fillColor(MUTED);
    doc.text("Item Subtotal", sumBoxX, y);
    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(INK);
    rightCell(money(data.subtotal), COL_AMT_R, y, 90);
    y += 16;

    // CGST & SGST Rows (Standard 2.5% + 2.5% = 5% Restaurant GST in India)
    const halfGstRate = (data.taxRate || 5) / 2;
    const halfGstAmt = data.taxAmount ? data.taxAmount / 2 : (data.subtotal * (halfGstRate / 100));

    doc.font("Helvetica").fontSize(8.5).fillColor(MUTED);
    doc.text(`CGST (${halfGstRate.toFixed(1)}%)`, sumBoxX, y);
    doc.font("Helvetica").fontSize(8.5).fillColor(INK);
    rightCell(money(halfGstAmt), COL_AMT_R, y, 90);
    y += 14;

    doc.font("Helvetica").fontSize(8.5).fillColor(MUTED);
    doc.text(`SGST (${halfGstRate.toFixed(1)}%)`, sumBoxX, y);
    doc.font("Helvetica").fontSize(8.5).fillColor(INK);
    rightCell(money(halfGstAmt), COL_AMT_R, y, 90);
    y += 14;

    // Total GST Summary Row
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
    doc.text(`Total GST (${data.taxRate}%)`, sumBoxX, y);
    doc.font("Helvetica-Bold").fontSize(8.5).fillColor(INK);
    rightCell(money(data.taxAmount), COL_AMT_R, y, 90);
    y += 12;

    doc.moveTo(sumBoxX, y).lineTo(RIGHT, y).lineWidth(0.5).strokeColor(RULE).stroke();
    y += 6;

    // Grand Total Pill
    doc.roundedRect(sumBoxX, y, sumBoxW, 36, 6).fill(ACCENT);
    doc.font("Helvetica-Bold").fontSize(10).fillColor("#ffffff");
    doc.text("GRAND TOTAL", sumBoxX + 12, y + 12);
    doc.font("Helvetica-Bold").fontSize(14).fillColor("#ffffff");
    rightCell(money(data.billTotal), RIGHT - 12, y + 10, 130);

    // Footer at page bottom
    const bottomEdge = doc.page.height - doc.page.margins.bottom;
    const fy = bottomEdge - 28;

    doc.moveTo(LEFT, fy - 6).lineTo(RIGHT, fy - 6).lineWidth(0.5).strokeColor(RULE).stroke();

    doc.font("Helvetica-Bold").fontSize(9.5).fillColor(DARK);
    doc.text("Thank you for dining with us! We look forward to serving you again.", LEFT, fy, {
      width: RIGHT - LEFT,
      align: "center",
    });

    doc.font("Helvetica").fontSize(7.5).fillColor(MUTED);
    doc.text(
      `This is a computer-generated tax invoice issued by ${data.restaurantName} • Powered by NovaDeck`,
      LEFT,
      fy + 13,
      { width: RIGHT - LEFT, align: "center" }
    );

    doc.end();
  });