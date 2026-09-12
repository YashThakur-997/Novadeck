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
  customerName: string | null;
  customerWhatsApp: string | null;
  startedAt: Date;
  closedAt: Date | null;
  paymentMethod: string | null;
  paymentReceived: boolean;
  orders: InvoiceOrderData[];
  billTotal: string;
}

const ACCENT = "#6d28d9";
const INK = "#111827";
const MUTED = "#6b7280";
const RULE = "#e5e7eb";
const BAND = "#f3f4f6";

// ASCII-safe INR amounts — pdfkit's built-in fonts cannot embed the ₹ glyph,
// so we use the "Rs" prefix for consistent rendering in every viewer.
const money = (value: number | string) =>
  `Rs ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))}`;

const M = 48;
const W = 595.28;
const LEFT = M;
const RIGHT = W - M;

// Item columns (right-aligned cells hug the "R" edges)
const NAME_MAX = RIGHT - 210; // 337 — name column stops here
const COL_QTY_R = RIGHT - 170; // 377
const COL_RATE_R = RIGHT - 106; // 441
const COL_AMT_R = RIGHT; // 547

// Right meta column (label ends at 377, value ends at 547)
const META_LABEL_R = RIGHT - 170;
const META_VALUE_R = RIGHT;

const rightCell = (text: string, x: number, y: number, width: number) =>
  doc.text(text, x - width, y, { width, align: "right" });

let doc: InstanceType<typeof PDFDocument>;

export const buildInvoicePdf = (data: InvoiceData): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    doc = new PDFDocument({
      size: "A4",
      margin: M,
      info: {
        Title: `${data.restaurantName} — Invoice ${data.invoiceNumber}`,
        Author: data.restaurantName,
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (c: Buffer) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const META_ROW = 22;
    let y = 62;

    // Top band + header
    doc.rect(0, 0, W, 8).fill(ACCENT);

    doc.font("Helvetica-Bold").fontSize(24).fillColor(INK);
    doc.text(data.restaurantName, LEFT, y, { width: NAME_MAX, lineBreak: false });

    doc.font("Helvetica-Bold").fontSize(14).fillColor(ACCENT);
    rightCell("INVOICE", RIGHT, y + 4, 90);

    doc.font("Helvetica").fontSize(9).fillColor(MUTED);
    rightCell(
      `Issued ${new Date(data.startedAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      })}`,
      RIGHT,
      y + 26,
      170
    );
    y += 50;
    doc.moveTo(LEFT, y).lineTo(RIGHT, y).lineWidth(1).strokeColor(RULE).stroke();

    // Meta grid
    y += META_ROW;
    const metaStart = y;

    const drawMetaRow = (yRow: number, pair: [string, string]) => {
      doc.font("Helvetica-Bold").fontSize(9).fillColor(MUTED);
      doc.text(pair[0], LEFT, yRow, { width: 70, lineBreak: false });
      doc.font("Helvetica").fontSize(11).fillColor(INK);
      doc.text(pair[1], LEFT + 78, yRow, {
        width: META_LABEL_R - (LEFT + 78),
        height: META_ROW - 4,
        ellipsis: true,
      });
    };

    drawMetaRow(y, ["Billed to", data.customerName || "Walk-in guest"]);
    y += META_ROW;
    drawMetaRow(y, [
      "Contact",
      data.customerWhatsApp
        ? `+${data.customerWhatsApp.replace(/\D/g, "")}`
        : "—",
    ]);

    const rightMeta: Array<[string, string]> = [
      ["Invoice No", data.invoiceNumber],
      ["Table", String(data.tableNumber)],
      [
        "Status",
        data.paymentReceived
          ? `PAID${data.paymentMethod ? ` · ${data.paymentMethod}` : ""}`
          : "UNPAID",
      ],
    ];
    let ry = metaStart;
    for (const [label, value] of rightMeta) {
      doc.font("Helvetica-Bold").fontSize(9).fillColor(MUTED);
      rightCell(label, META_LABEL_R, ry, 90);
      doc.font("Helvetica").fontSize(11).fillColor(INK);
      rightCell(value, META_VALUE_R, ry, 166);
      ry += META_ROW;
    }

    y = Math.max(y + 14, ry + 6);

    // Items table
    doc.rect(LEFT, y, RIGHT - LEFT, 20).fill(BAND);
    doc.font("Helvetica-Bold").fontSize(9).fillColor(MUTED);
    doc.text("ITEM", LEFT + 8, y + 6);
    rightCell("QTY", COL_QTY_R, y + 6, 36);
    rightCell("RATE", COL_RATE_R, y + 6, 60);
    rightCell("AMOUNT", COL_AMT_R, y + 6, 92);
    y += 24;

    if (data.orders.length === 0) {
      doc.font("Helvetica").fontSize(11).fillColor(MUTED);
      doc.text("No items in this invoice.", LEFT, y);
      y += 22;
    }

    for (const [orderIndex, order] of data.orders.entries()) {
      doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
      doc.text(
        `ROUND ${orderIndex + 1} · ${order.status.replace(/_/g, " ").toUpperCase()}`,
        LEFT,
        y
      );
      y += 13;

      for (const item of order.items) {
        const line = 14;
        doc.font("Helvetica").fontSize(9.5).fillColor(INK);
        doc.text(item.name, LEFT, y, {
          width: NAME_MAX - LEFT,
          height: line,
          ellipsis: true,
        });
        rightCell(String(item.quantity), COL_QTY_R, y, 36);
        rightCell(money(item.price), COL_RATE_R, y, 60);
        doc.font("Helvetica-Bold").fontSize(9.5);
        rightCell(money(Number(item.price) * item.quantity), COL_AMT_R, y, 92);
        y += line;
      }

      const subtotal = order.items.reduce(
        (sum, it) => sum + Number(it.price) * it.quantity,
        0
      );
      doc.font("Helvetica-Bold").fontSize(8.5).fillColor(MUTED);
      rightCell("Round subtotal", COL_RATE_R, y + 1, 118);
      doc.font("Helvetica-Bold").fontSize(9.5).fillColor(INK);
      rightCell(money(subtotal), COL_AMT_R, y + 1, 92);
      y += 13;
      doc
        .moveTo(LEFT, y)
        .lineTo(RIGHT, y)
        .lineWidth(0.5)
        .strokeColor(RULE)
        .stroke();
      y += 10;
    }

    // Grand total
    y += 10;
    doc.roundedRect(RIGHT - 260, y, 260, 40, 6).fill(ACCENT);
    doc.font("Helvetica").fontSize(12).fillColor("#ffffff");
    doc.text("GRAND TOTAL", RIGHT - 244, y + 13);
    doc.font("Helvetica-Bold").fontSize(16).fillColor("#ffffff");
    rightCell(money(data.billTotal), RIGHT - 20, y + 11, 150);

    // Footer (kept inside the page's bottom margin so no auto page break)
    const bottomEdge = doc.page.height - doc.page.margins.bottom;
    const fy = bottomEdge - 26;
    doc.font("Helvetica-Bold").fontSize(10).fillColor(INK);
    doc.text("Thank you for dining with us!", LEFT, fy, {
      width: RIGHT - LEFT,
      align: "center",
    });
    doc.font("Helvetica").fontSize(8.5).fillColor(MUTED);
    doc.text(
      `${data.restaurantName} · Invoice ${data.invoiceNumber}`,
      LEFT,
      fy + 12,
      { width: RIGHT - LEFT, align: "center" }
    );

    doc.end();
  });