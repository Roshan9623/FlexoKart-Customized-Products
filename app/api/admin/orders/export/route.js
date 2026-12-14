import ExcelJS from "exceljs";
import { requireAdmin, adminLog } from "@/lib/adminGuard";
import { connectDB } from "@/lib/db";
import Order from "@/lib/models/Order";

export async function GET() {
  const guard = await requireAdmin("orders");
  if (guard) return guard;

  await connectDB();
  const orders = await Order.find().sort({ createdAt: -1 }).lean();

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Orders");
  sheet.columns = [
    { header: "Order Number", key: "orderNumber", width: 20 },
    { header: "Date", key: "date", width: 20 },
    { header: "Status", key: "status", width: 14 },
    { header: "Payment Method", key: "paymentMethod", width: 16 },
    { header: "Payment Status", key: "paymentStatus", width: 14 },
    { header: "Customer Name", key: "customerName", width: 22 },
    { header: "Phone", key: "phone", width: 16 },
    { header: "Email", key: "email", width: 24 },
    { header: "Address", key: "address", width: 40 },
    { header: "City", key: "city", width: 16 },
    { header: "State", key: "state", width: 16 },
    { header: "Pincode", key: "pincode", width: 12 },
    { header: "Gender", key: "gender", width: 12 },
    { header: "Items", key: "items", width: 45 },
    { header: "Subtotal", key: "subtotal", width: 12 },
    { header: "Discount", key: "discount", width: 12 },
    { header: "Prepaid Discount", key: "prepaidDiscount", width: 14 },
    { header: "Partial Discount", key: "partialDiscount", width: 14 },
    { header: "Advance Paid", key: "advanceAmount", width: 14 },
    { header: "Balance On Delivery", key: "balanceAmount", width: 18 },
    { header: "Shipping", key: "shippingFee", width: 12 },
    { header: "Total", key: "total", width: 12 },
    { header: "Coupon", key: "couponCode", width: 14 },
  ];

  orders.forEach((o) => {
    sheet.addRow({
      orderNumber: o.orderNumber,
      date: o.createdAt ? new Date(o.createdAt).toLocaleString("en-IN") : "",
      status: o.status,
      paymentMethod: o.paymentMethod,
      paymentStatus: o.paymentStatus,
      customerName: o.address?.fullName,
      phone: o.address?.phone,
      email: o.address?.email || "",
      address: o.address?.address1
        ? `${o.address.address1}${o.address.address2 ? ", " + o.address.address2 : ""}, ${o.address.landmark || ""}`
        : "(digital order)",
      city: o.address?.city || "",
      state: o.address?.state || "",
      pincode: o.address?.pincode || "",
      gender: o.gender || "unspecified",
      items: (o.items || []).map((i) => `${i.title} x${i.qty}`).join(", "),
      subtotal: o.subtotal,
      discount: o.discount,
      prepaidDiscount: o.prepaidDiscount,
      partialDiscount: o.partialDiscount || 0,
      advanceAmount: o.advanceAmount || 0,
      balanceAmount: o.balanceAmount || 0,
      shippingFee: o.shippingFee,
      total: o.total,
      couponCode: o.couponCode || "",
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const fileName = `orders-${new Date().toISOString().slice(0, 10)}.xlsx`;

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${fileName}"`,
    },
  });
}
