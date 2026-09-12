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
  customerName: string | null;
  customerWhatsApp: string | null;
  startedAt: Date;
  closedAt: Date | null;
  paymentMethod: string | null;
  paymentReceived: boolean;
  orders: FallbackInvoiceOrderData[];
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

const ACCENT = rgb(109, 40, 217);
const INK = rgb(17, 24, 39);
const MUTED = rgb(107, 114, 128);
const RULE = rgb(229, 231, 235);
const BAND = rgb(243, 244, 246);
const WHITE = "1 1 1";

const money = (value: number | string) =>
  `Rs ${new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(value))}`;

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
  rect(0, 0, PAGE_W, 8, ACCENT);

  let y = 62;
  text(data.restaurantName, "bold", 24, y, LEFT, INK);
  rightText("INVOICE", "bold", 14, y + 4, RIGHT, ACCENT);
  rightText(
    `Issued ${new Date(data.startedAt).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })}`,
    "reg",
    9,
    y + 26,
    RIGHT,
    MUTED
  );
  y += 50;
  line(y, RIGHT - LEFT);
  y += 22;
  const metaStart = y;

  const drawLeftRow = (yRow: number, label: string, value: string) => {
    text(label, "bold", 9, yRow, LEFT, MUTED);
    textCell(value, "reg", 11, yRow, LEFT + 78, META_LABEL_R - (LEFT + 78), INK);
  };
  drawLeftRow(y, "Billed to", data.customerName || "Walk-in guest");
  y += 22;
  drawLeftRow(
    y,
    "Contact",
    data.customerWhatsApp ? `+${data.customerWhatsApp.replace(/\D/g, "")}` : "—"
  );

  const rightMeta: Array<[string, string]> = [
    ["Invoice No", data.invoiceNumber],
    ["Table", String(data.tableNumber)],
    [
      "Status",
      data.paymentReceived
        ? `PAID${data.paymentMethod ? ` - ${data.paymentMethod}` : ""}`
        : "UNPAID",
    ],
  ];
  let ry = metaStart;
  for (const [label, value] of rightMeta) {
    rightText(label, "bold", 9, ry, META_LABEL_R, MUTED);
    rightText(value, "reg", 11, ry, RIGHT, INK);
    ry += 22;
  }

  y = Math.max(y + 14, ry + 6);

  // Items header band
  rect(LEFT, y, RIGHT - LEFT, 20, BAND);
  text("ITEM", "bold", 9, y + 6, LEFT + 8, MUTED);
  rightText("QTY", "bold", 9, y + 6, COL_QTY_R, MUTED);
  rightText("RATE", "bold", 9, y + 6, COL_RATE_R, MUTED);
  rightText("AMOUNT", "bold", 9, y + 6, COL_AMT_R, MUTED);
  y += 24;

  if (data.orders.length === 0) {
    text("No items in this invoice.", "reg", 11, y, LEFT, MUTED);
    y += 22;
  }

  for (const [i, order] of data.orders.entries()) {
    text(`ROUND ${i + 1} - ${order.status.replace(/_/g, " ").toUpperCase()}`, "bold", 8.5, y, LEFT, MUTED);
    y += 13;

    for (const item of order.items) {
      const run = 14;
      textCell(item.name, "reg", 9.5, y, LEFT, NAME_MAX - LEFT, INK);
      rightText(String(item.quantity), "reg", 9.5, y, COL_QTY_R, INK);
      rightText(money(item.price), "reg", 9.5, y, COL_RATE_R, INK);
      rightText(money(Number(item.price) * item.quantity), "bold", 9.5, y, COL_AMT_R, INK);
      y += run;
    }

    const subtotal = order.items.reduce(
      (sum, it) => sum + Number(it.price) * it.quantity,
      0
    );
    rightText("Round subtotal", "bold", 8.5, y + 1, COL_RATE_R, MUTED);
    rightText(money(subtotal), "bold", 9.5, y + 1, COL_AMT_R, INK);
    y += 13;
    line(y, RIGHT - LEFT);
    y += 10;
  }

  // Grand total
  y += 10;
  rect(RIGHT - 260, y, 260, 40, ACCENT);
  text("GRAND TOTAL", "reg", 12, y + 13, RIGHT - 244, WHITE);
  rightText(money(data.billTotal), "bold", 16, y + 11, RIGHT - 20, WHITE);

  const bottomEdge = PAGE_H - M;
  const fy = bottomEdge - 26;
  const thanks = "Thank you for dining with us!";
  text(thanks, "bold", 10, fy, (PAGE_W - widthOf(thanks, "bold", 10)) / 2, INK);
  const sub = `${data.restaurantName} - Invoice ${data.invoiceNumber}`;
  text(sub, "reg", 8.5, fy + 12, (PAGE_W - widthOf(sub, "reg", 8.5)) / 2, MUTED);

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