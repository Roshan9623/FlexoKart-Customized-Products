import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";
import Product from "@/lib/models/Product";
import { getOrCreateSettings } from "@/lib/settings";
import { sendOrderEmails } from "@/lib/email";
import { markRecovered } from "@/lib/abandoned";

// Final "Place Order" tap for Cash on Delivery orders
export async function POST(req, { params }) {
  await connectDB();
  const { id } = await params;
  const order = await Order.findById(id);
  if (!order) return NextResponse.json({ error: "Order nahi mila." }, { status: 404 });
  if (order.paymentMethod !== "cod") {
    return NextResponse.json({ error: "Ye COD order nahi hai." }, { status: 400 });
  }
  order.status = "confirmed";
  order.invoiceNumber = order.orderNumber;
  await order.save();
  await markRecovered(order);

  for (const item of order.items) {
    await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.qty } });
  }

  const settings = await getOrCreateSettings();
  // awaited (not fire-and-forget) - serverless functions can get killed right
  // after the response is sent, which would silently drop a pending email
  await sendOrderEmails(order.toObject(), settings).catch(() => {});

  return NextResponse.json({ ok: true, order });
}
