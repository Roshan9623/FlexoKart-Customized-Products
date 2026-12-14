import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import { getOrCreateSettings } from "@/lib/settings";
import { generateInvoicePdf } from "@/lib/invoice";

export async function GET(req, { params }) {
  await connectDB();
  const { id } = await params;
  const order = await Order.findById(id).lean();
  if (!order) return new Response("Order not found", { status: 404 });
  const settings = await getOrCreateSettings();
  const pdfBytes = await generateInvoicePdf(order, settings);
  return new Response(pdfBytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="invoice-${order.orderNumber}.pdf"`,
    },
  });
}
