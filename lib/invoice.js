import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

const inr = (n) => `Rs ${Number(n || 0).toFixed(2)}`;
const GREY = rgb(0.4, 0.4, 0.4);
const LINE = rgb(0.8, 0.8, 0.8);

// Simple invoice with customization details under each item.
export async function generateInvoicePdf(order, settings) {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 800;

  const text = (t, x, size = 10, f = font, color = rgb(0, 0, 0)) =>
    page.drawText(String(t ?? "").replace(/[^\x20-\x7E]/g, "?"), { x, y, size, font: f, color });
  const right = (t, xr, size = 10, f = font) => {
    const s = String(t ?? "").replace(/[^\x20-\x7E]/g, "?");
    page.drawText(s, { x: xr - f.widthOfTextAtSize(s, size), y, size, font: f });
  };
  const hr = () => page.drawLine({ start: { x: 40, y }, end: { x: 555, y }, thickness: 1, color: LINE });
  const ensure = (need = 70) => { if (y < need) { page = pdf.addPage([595, 842]); y = 800; } };

  text(settings?.siteName || "Flexo Kart", 40, 20, bold);
  right("INVOICE", 555, 14, bold);
  y -= 18;
  right(`Invoice No: ${order.orderNumber}`, 555, 10, bold);
  y -= 13;
  right(`Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`, 555, 10);
  y -= 13;
  right(`Payment: ${String(order.paymentMethod).toUpperCase()} (${order.paymentStatus})`, 555, 9);
  y -= 18;
  hr();
  y -= 18;

  const a = order.address || {};
  text("Bill / Ship To", 40, 11, bold);
  y -= 14;
  if (a.businessName) { text(a.businessName, 40, 10, bold); y -= 13; }
  text(a.fullName, 40);
  y -= 13;
  if (a.address1) {
    text(`${a.address1}${a.address2 ? ", " + a.address2 : ""}`.slice(0, 95), 40); y -= 13;
    text(`${a.landmark ? a.landmark + ", " : ""}${a.city}, ${a.state} - ${a.pincode}`, 40); y -= 13;
  }
  text(`Phone: ${a.phone}${a.email ? "  |  " + a.email : ""}`, 40);
  y -= 24;

  text("Item", 40, 10, bold);
  text("Qty", 330, 10, bold);
  right("Rate", 450, 10, bold);
  right("Amount", 555, 10, bold);
  y -= 8; hr(); y -= 16;

  for (const it of order.items || []) {
    ensure(110);
    const amount = it.price * it.qty + (it.flatAdd || 0);
    text(String(it.title || "").slice(0, 52), 40, 10);
    text(`${it.qty} ${it.unitLabel || "pcs"}`, 330, 10);
    right(Number(it.price).toFixed(2), 450, 10);
    right(amount.toFixed(2), 555, 10);
    y -= 13;
    for (const c of it.custom || []) {
      ensure(60);
      const extra = c.priceAdd ? ` (+Rs ${c.priceAdd}${c.priceMode === "flat" ? " once" : "/unit"})` : "";
      text(`   - ${c.label}: ${c.type === "image" ? "file attached" : c.display}${extra}`.slice(0, 100), 40, 8, font, GREY);
      y -= 11;
    }
    y -= 5;
  }
  y -= 2; hr(); y -= 18;

  ensure(200);
  const row = (label, val, f = font, size = 10) => { text(label, 340, size, f); right(val, 555, size, f); y -= 15; };
  row("Subtotal", inr(order.subtotal));
  if (order.discount) row("Coupon discount", `-${inr(order.discount)}`);
  if (order.prepaidDiscount) row("Prepaid discount", `-${inr(order.prepaidDiscount)}`);
  if (order.partialDiscount) row("Partial payment discount", `-${inr(order.partialDiscount)}`);
  row("Shipping", inr(order.shippingFee));
  hr(); y -= 16;
  row("Grand Total", inr(order.total), bold, 12);
  if (order.paymentMethod === "partial") {
    row("Advance paid (online)", inr(order.advanceAmount));
    row("Balance due on delivery", inr(order.paymentStatus === "paid" ? 0 : order.balanceAmount), bold);
  }
  y -= 18;
  text("Thank you for your business!", 40, 10, font, GREY);
  y -= 13;
  text("This is a computer generated invoice.", 40, 8, font, GREY);
  return pdf.save();
}
