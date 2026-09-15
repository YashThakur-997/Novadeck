// Dependency-free invoice PDF builder.
//
// pdfkit (with fontkit/WASM/the #standard-fonts lazy loader) can throw on
// some serverless hosts (Vercel etc.). This builder composes a valid
// single-page A4 PDF by hand using only the 14 standard PDF fonts and the
// Node `zlib`-free core — no third-party modules, so nothing can be pruned
// or fail at runtime. It is used as a fallback when pdfkit cannot render.

export interface FallbackInvoiceItemData {
  name: string;
  price: number | string;
  quantity: number;
}

export interface FallbackInvoiceOrderData {
  id: string;
  status: string;
  createdAt: Date;
  items: FallbackInvoiceItemData[];
}

export interface FallbackInvoiceData {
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
  orders: FallbackInvoiceOrderData[];
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  billTotal: string;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const M = 48;
const LEFT = M;
const RIGHT = PAGE_W - M;

const NAME_MAX = RIGHT - 210; // 337
const COL_QTY_R = RIGHT - 170; // 377
const COL_RATE_R = RIGHT - 106; // 441
const COL_AMT_R = RIGHT; // 547
const META_LABEL_R = RIGHT - 170; // 377

const orderTypeLabel = (t?: string) =>
  ({ DINE_IN: "Dine In", PARCEL: "Parcel", DELIVERY: "Delivery" }[(t ?? "") as string] ?? t ?? "Dine In");

// Helvetica width tables (per 1000 em) for ASCII 32..126
const HELV = [
  278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
];

const HELV_B = [
  278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
];

type Font = "reg" | "bold";

const widthOf = (text: string, font: Font, size: number) => {
  let w = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (c >= 32 && c <= 126) w += (font === "reg" ? HELV : HELV_B)[c - 32];
    else w += 500;
  }
  return Math.round((w * size) / 1000);
};

const rgb = (r: number, g: number, b: number) =>
  `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;

const ACCENT = rgb(5, 150, 105);  // Emerald 600
const DARK = rgb(15, 23, 42);     // Slate 900
const INK = rgb(30, 41, 59);      // Slate 800
const MUTED = rgb(100, 116, 139); // Slate 500
const RULE = rgb(226, 232, 240);  // Slate 200
const BAND = rgb(248, 250, 252);  // Slate 50
const WHITE = "1 1 1";

const money = (value: number | string) =>
  `Rs. ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value || 0))}`;

const esc = (s: string) => {
  let out = "";
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    if (c === 40) out += "\\(";
    else if (c === 41) out += "\\)";
    else if (c === 92) out += "\\\\";
    else if (c >= 32 && c <= 126) out += ch;
    else if (c >= 160 && c <= 255) out += ch;
    else out += "?";
  }
  return out;
};

const fit = (text: string, font: Font, size: number, max: number) => {
  if (widthOf(text, font, size) <= max) return text;
  let t = text;
  const dots = "...";
  while (t.length > 1 && widthOf(t + dots, font, size) > max) t = t.slice(0, -1);
  return t + dots;
};

export const buildFallbackInvoicePdf = (
  data: FallbackInvoiceData
): Promise<Buffer> => {
  const ops: string[] = [];

  // Baseline y (PDF bottom-left origin) for a top-origin y and font size.
  const baseline = (topY: number, size: number) =>
    +(PAGE_H - topY - Math.round(size * 0.72 * 10) / 10).toFixed(2);

  const text = (
    s: string,
    font: Font,
    size: number,
    topY: number,
    x: number,
    color: string
  ) => {
    if (!s) return;
    ops.push("BT");
    ops.push(`/${font === "reg" ? "F1" : "F2"} ${size} Tf`);
    ops.push(`${color} rg`);
    ops.push(`${+x.toFixed(2)} ${baseline(topY, size)} Td`);
    ops.push(`(${esc(s)}) Tj`);
    ops.push("ET");
  };

  const rightText = (
    s: string,
    font: Font,
    size: number,
    topY: number,
    rightEdge: number,
    color: string
  ) => text(s, font, size, topY, rightEdge - widthOf(s, font, size), color);

  const textCell = (
    s: string,
    font: Font,
    size: number,
    topY: number,
    x: number,
    max: number,
    color: string
  ) => text(fit(s, font, size, max), font, size, topY, x, color);

  const rect = (x: number, topY: number, w: number, h: number, color: string) => {
    ops.push(`${+x.toFixed(2)} ${+(PAGE_H - topY - h).toFixed(2)} ${+w.toFixed(2)} ${h} re`);
    ops.push(`${color} rg`);
    ops.push("f");
  };

  const line = (topY: number, width: number) => {
    ops.push(`${RULE} RG`);
    ops.push("0.5 w");
    ops.push(`${LEFT} ${+(PAGE_H - topY).toFixed(2)} m ${+ (LEFT + width).toFixed(2)} ${+(PAGE_H - topY).toFixed(2)} l S`);
  };

  // Top band
  rect(0, 0, PAGE_W, 6, ACCENT);

  let y = 35;
  text(data.restaurantName, "bold", 22, y, LEFT, DARK);
  rightText("TAX INVOICE", "bold", 13, y + 2, RIGHT, ACCENT);

  y += 24;
  text("ORIGINAL FOR RECIPIENT - RESTAURANT BILL", "reg", 9, y, LEFT, MUTED);
  rightText(
    new Date(data.startedAt).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }),
    "reg",
    9,
    y,
    RIGHT,
    MUTED
  );
  y += 18;
  line(y, RIGHT - LEFT);
  y += 14;

  const metaBoxY = y;
  rect(LEFT, metaBoxY, RIGHT - LEFT, 68, BAND);

  const mPad = 10;
  const mRowH = 16;
  let mLeftY = metaBoxY + mPad;

  // Left Column
  text("Customer:", "bold", 8.5, mLeftY, LEFT + mPad, MUTED);
  textCell(data.customerName || "Walk-in Guest", "bold", 9.5, mLeftY, LEFT + mPad + 60, 170, DARK);

  mLeftY += mRowH;
  text("Contact:", "bold", 8.5, mLeftY, LEFT + mPad, MUTED);
  textCell(data.customerWhatsApp ? `+${data.customerWhatsApp.replace(/\D/g, "")}` : "Not Provided", "reg", 9.5, mLeftY, LEFT + mPad + 60, 170, INK);

  mLeftY += mRowH;
  text("Table:", "bold", 8.5, mLeftY, LEFT + mPad, MUTED);
  textCell(`Table ${data.tableNumber} - ${orderTypeLabel(data.orderType)}`, "bold", 9.5, mLeftY, LEFT + mPad + 60, 170, ACCENT);

  // Right Column
  let mRightY = metaBoxY + mPad;
  const rLabelX = RIGHT - 220;
  const rValX = RIGHT - mPad;

  rightText("Invoice No:", "bold", 8.5, mRightY, rLabelX, MUTED);
  rightText(data.invoiceNumber, "bold", 9.5, mRightY, rValX, DARK);

  mRightY += mRowH;
  rightText("Payment Mode:", "bold", 8.5, mRightY, rLabelX, MUTED);
  rightText(data.paymentMethod ? data.paymentMethod.toUpperCase() : "Counter Settlement", "reg", 9.5, mRightY, rValX, INK);

  mRightY += mRowH;
  rightText("Payment Status:", "bold", 8.5, mRightY, rLabelX, MUTED);
  if (data.paymentReceived) {
    rightText("PAID (SETTLED)", "bold", 9.5, mRightY, rValX, ACCENT);
  } else {
    rightText("PENDING", "bold", 9.5, mRightY, rValX, rgb(220, 38, 38));
  }

  y = metaBoxY + 80;

  // Items Header Band
  rect(LEFT, y, RIGHT - LEFT, 22, DARK);
  text("#", "bold", 8.5, y + 6, LEFT + 8, WHITE);
  text("ITEM DESCRIPTION", "bold", 8.5, y + 6, LEFT + 32, WHITE);
  rightText("QTY", "bold", 8.5, y + 6, RIGHT - 145, WHITE);
  rightText("RATE", "bold", 8.5, y + 6, RIGHT - 85, WHITE);
  rightText("TOTAL", "bold", 8.5, y + 6, RIGHT - 8, WHITE);
  y += 26;

  if (data.orders.length === 0) {
    text("No items in this invoice.", "reg", 10, y, LEFT + 8, MUTED);
    y += 24;
  }

  let globalItemNum = 1;

  for (const [orderIndex, order] of data.orders.entries()) {
    if (data.orders.length > 1) {
      text(`DINING ROUND ${orderIndex + 1} - ${order.status.replace(/_/g, " ").toUpperCase()}`, "bold", 8, y, LEFT + 8, MUTED);
      y += 12;
    }

    for (const item of order.items) {
      const rowH = 16;
      const lineTotal = Number(item.price) * item.quantity;

      text(String(globalItemNum++), "reg", 9, y, LEFT + 8, MUTED);
      textCell(item.name, "bold", 9.5, y, LEFT + 32, NAME_MAX - (LEFT + 32), INK);
      rightText(String(item.quantity), "reg", 9.5, y, RIGHT - 145, INK);
      rightText(money(item.price), "reg", 9.5, y, RIGHT - 85, INK);
      rightText(money(lineTotal), "bold", 9.5, y, RIGHT - 8, DARK);
      y += rowH;
    }

    if (data.orders.length > 1) {
      const roundSum = order.items.reduce(
        (sum, it) => sum + Number(it.price) * it.quantity,
        0
      );
      rightText("Round Subtotal:", "reg", 8, y + 1, RIGHT - 85, MUTED);
      rightText(money(roundSum), "bold", 8.5, y + 1, RIGHT - 8, INK);
      y += 12;
    }

    line(y, RIGHT - LEFT);
    y += 8;
  }

  // Summary & Tax Breakdown Box
  y += 6;
  const sumBoxW = 240;
  const sumBoxX = RIGHT - sumBoxW;

  text("Item Subtotal", "bold", 9, y, sumBoxX, MUTED);
  rightText(money(data.subtotal), "bold", 9.5, y, RIGHT - 8, INK);
  y += 16;

  const halfGstRate = (data.taxRate || 5) / 2;
  const halfGstAmt = data.taxAmount ? data.taxAmount / 2 : (data.subtotal * (halfGstRate / 100));

  text(`CGST (${halfGstRate.toFixed(1)}%)`, "reg", 8.5, y, sumBoxX, MUTED);
  rightText(money(halfGstAmt), "reg", 8.5, y, RIGHT - 8, INK);
  y += 14;

  text(`SGST (${halfGstRate.toFixed(1)}%)`, "reg", 8.5, y, sumBoxX, MUTED);
  rightText(money(halfGstAmt), "reg", 8.5, y, RIGHT - 8, INK);
  y += 14;

  text(`Total GST (${data.taxRate}%)`, "bold", 8.5, y, sumBoxX, MUTED);
  rightText(money(data.taxAmount), "bold", 8.5, y, RIGHT - 8, INK);
  y += 12;

  line(y, sumBoxW);
  y += 6;

  // Grand Total Pill
  rect(sumBoxX, y, sumBoxW, 36, ACCENT);
  text("GRAND TOTAL", "bold", 10, y + 12, sumBoxX + 12, WHITE);
  rightText(money(data.billTotal), "bold", 14, y + 10, RIGHT - 12, WHITE);

  const bottomEdge = PAGE_H - M;
  const fy = bottomEdge - 28;

  line(fy - 6, RIGHT - LEFT);

  const thanks = "Thank you for dining with us! We look forward to serving you again.";
  text(thanks, "bold", 9.5, fy, (PAGE_W - widthOf(thanks, "bold", 9.5)) / 2, DARK);

  const sub = `This is a computer-generated tax invoice issued by ${data.restaurantName} - Powered by NovaDeck`;
  text(sub, "reg", 7.5, fy + 13, (PAGE_W - widthOf(sub, "reg", 7.5)) / 2, MUTED);

  const content = ops.join("\n");

  const objects: Buffer[] = [
    Buffer.from(`<< /Type /Catalog /Pages 2 0 R >>`),
    Buffer.from(`<< /Type /Pages /Kids [3 0 R] /Count 1 >>`),
    Buffer.from(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> /Contents 4 0 R >>`
    ),
    Buffer.from(
      `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`
    ),
    Buffer.from(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`),
    Buffer.from(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`),
  ];

  const header = Buffer.from(`%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n`, "latin1");
  const offsets: number[] = [];
  let pdf = header;
  for (let i = 0; i < objects.length; i++) {
    offsets.push(pdf.length);
    pdf = Buffer.concat([
      pdf,
      Buffer.from(`${i + 1} 0 obj\n`, "latin1"),
      objects[i],
      Buffer.from(`\nendobj\n`, "latin1"),
    ]);
  }

  const xrefStart = pdf.length;
  let xref = Buffer.from(`xref\n0 ${objects.length + 1}\n`, "latin1");
  xref = Buffer.concat([
    xref,
    Buffer.from(`0000000000 65535 f \n`, "latin1"),
    ...offsets.map(
      (o) => Buffer.from(`${String(o).padStart(10, "0")} 00000 n \n`, "latin1")
    ),
  ]);
  pdf = Buffer.concat([
    pdf,
    xref,
    Buffer.from(
      `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`,
      "latin1"
    ),
  ]);

  return Promise.resolve(pdf);
};