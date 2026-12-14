import { NextResponse } from "next/server";
import Razorpay from "razorpay";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";

export async function POST(req) {
  try {
    const { orderId } = await req.json();
    await connectDB();
    const order = await Order.findById(orderId);
    if (!order) return NextResponse.json({ error: "Order nahi mila." }, { status: 404 });

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json(
        { error: "Razorpay keys .env.local me set nahi hai." },
        { status: 500 }
      );
    }

    const instance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    // Partial payment: only the advance is charged online; rest is cash on delivery
    const payNow = order.paymentMethod === "partial" ? order.advanceAmount : order.total;
    if (!payNow || payNow < 1) {
      return NextResponse.json({ error: "Payment amount galat hai." }, { status: 400 });
    }

    const rpOrder = await instance.orders.create({
      amount: Math.round(payNow * 100), // paise
      currency: "INR",
      receipt: order.orderNumber,
    });

    order.razorpayOrderId = rpOrder.id;
    await order.save();

    return NextResponse.json({
      razorpayOrderId: rpOrder.id,
      amount: rpOrder.amount,
      currency: rpOrder.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
