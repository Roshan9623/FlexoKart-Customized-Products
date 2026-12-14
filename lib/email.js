import nodemailer from "nodemailer";

function getTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null; // email not configured - fail silently, never break checkout
  }
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

function orderItemsHtml(order) {
  return order.items
    .map(
      (i) =>
        `<tr><td style="padding:6px 8px;border-bottom:1px solid #eee">${i.title} × ${i.qty}</td><td style="padding:6px 8px;border-bottom:1px solid #eee;text-align:right">₹${i.price * i.qty}</td></tr>`
    )
    .join("");
}

// Extra rows for partial-payment orders (advance paid online, rest on delivery)
function partialRowsHtml(order) {
  if (order.paymentMethod !== "partial") return "";
  return `
      <tr><td style="padding:6px 8px">Advance paid (online)</td><td style="padding:6px 8px;text-align:right">₹${order.advanceAmount}</td></tr>
      <tr><td style="padding:6px 8px;font-weight:bold">Delivery par cash</td><td style="padding:6px 8px;text-align:right;font-weight:bold">₹${order.balanceAmount}</td></tr>`;
}

function customerEmailHtml(order, siteName) {
  const digitalItems = (order.items || []).filter((i) => i.productType === "digital" && i.digitalFileUrl);
  const digitalHtml = digitalItems.length
    ? `<div style="margin:16px 0;padding:12px;background:#FBF3E0;border-radius:8px">
        <strong>📥 Your Downloads:</strong><br/>
        ${digitalItems.map((i) => `<a href="${i.digitalFileUrl}" style="color:#0F3D3E">${i.title}</a>`).join("<br/>")}
      </div>`
    : "";
  const hasShippingAddress = Boolean(order.address?.address1);
  const addressHtml = hasShippingAddress
    ? `<p><strong>Delivery Address:</strong><br/>
      ${order.address.address1}${order.address.address2 ? ", " + order.address.address2 : ""}<br/>
      ${order.address.landmark}, ${order.address.city}, ${order.address.state} - ${order.address.pincode}<br/>
      ${order.address.country} | ${order.address.phone}
    </p>`
    : `<p><strong>Contact:</strong> ${order.address.phone}</p>`;
  return `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto">
    <h2 style="color:#0F3D3E">${siteName}</h2>
    <p>Namaste ${order.address.fullName},</p>
    <p>Aapka order safaltapoorvak place ho gaya hai! Yahan details hain:</p>
    <p><strong>Order Number:</strong> ${order.orderNumber}</p>
    <table style="width:100%;border-collapse:collapse;margin:12px 0">
      ${orderItemsHtml(order)}
      <tr><td style="padding:8px;font-weight:bold">Total</td><td style="padding:8px;text-align:right;font-weight:bold">₹${order.total}</td></tr>
      ${partialRowsHtml(order)}
    </table>
    ${digitalHtml}
    ${addressHtml}
    <p><strong>Payment Method:</strong> ${order.paymentMethod.toUpperCase()}</p>
    <p>Dhanyavaad ${siteName} se shopping karne ke liye! 🙏</p>
  </div>`;
}

function adminEmailHtml(order, siteName) {
  const hasShippingAddress = Boolean(order.address?.address1);
  const addressLine = hasShippingAddress
    ? `<p><strong>Address:</strong> ${order.address.address1}, ${order.address.city}, ${order.address.state} - ${order.address.pincode}</p>`
    : `<p><strong>Address:</strong> Digital order — no shipping needed</p>`;
  const digitalItems = (order.items || []).filter((i) => i.productType === "digital" && i.digitalFileUrl);
  return `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto">
    <h2 style="color:#E8583F">🔔 Naya Order Aaya Hai!</h2>
    <p><strong>Order Number:</strong> ${order.orderNumber}</p>
    <p><strong>Customer:</strong> ${order.address.fullName} · ${order.address.phone}</p>
    ${addressLine}
    <table style="width:100%;border-collapse:collapse;margin:12px 0">
      ${orderItemsHtml(order)}
      <tr><td style="padding:8px;font-weight:bold">Total</td><td style="padding:8px;text-align:right;font-weight:bold">₹${order.total}</td></tr>
      ${partialRowsHtml(order)}
    </table>
    ${digitalItems.length ? `<p><strong>Note:</strong> ${digitalItems.length} digital item(s) in this order — customer already has the download link.</p>` : ""}
    <p><strong>Payment:</strong> ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})</p>
    ${order.paymentMethod === "partial" ? `<p style="color:#E8583F"><strong>⚠ Delivery par ₹${order.balanceAmount} cash collect karna hai.</strong></p>` : ""}
    <p>${siteName} Admin Panel me jaakar order manage karein.</p>
  </div>`;
}

// Called right after an order becomes "confirmed" (COD placed or Razorpay paid).
// Never throws - a failed email should never break the checkout flow.
export async function sendOrderEmails(order, settings) {
  try {
    const transporter = getTransporter();
    if (!transporter) return { sent: false, reason: "SMTP not configured" };

    const siteName = settings?.siteName || "Flexo Kart";
    const from = process.env.EMAIL_FROM || process.env.SMTP_USER;
    const jobs = [];

    if (order.address?.email) {
      jobs.push(
        transporter.sendMail({
          from: `"${siteName}" <${from}>`,
          to: order.address.email,
          subject: `Order Confirmed — ${order.orderNumber}`,
          html: customerEmailHtml(order, siteName),
        })
      );
    }

    const notifyEmail = settings?.notificationEmail;
    if (notifyEmail) {
      jobs.push(
        transporter.sendMail({
          from: `"${siteName}" <${from}>`,
          to: notifyEmail,
          subject: `🔔 New Order: ${order.orderNumber} (₹${order.total})`,
          html: adminEmailHtml(order, siteName),
        })
      );
    }

    await Promise.allSettled(jobs).then((results) => {
      results.forEach((r) => {
        if (r.status === "rejected") {
          console.error("Order email failed to send:", r.reason?.message || r.reason);
        }
      });
    });
    return { sent: true };
  } catch (err) {
    console.error("Email send failed:", err.message);
    return { sent: false, error: err.message };
  }
}
