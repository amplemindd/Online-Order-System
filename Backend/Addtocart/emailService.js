import PDFDocument from "pdfkit";
import db from "./db.js";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));

function createInvoicePdf(order, items, pricing) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 48 });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const left = 48;
    const right = 547;
    const pageWidth = right - left;

    doc.font("Helvetica-Bold").fontSize(24).fillColor("#218838").text("GreenBee", left, 45);
    doc.font("Helvetica").fontSize(9).fillColor("#666666").text("ORDER INVOICE", left, 76);
    doc.font("Helvetica-Bold").fontSize(16).fillColor("#222222").text(`Order #GB${order.id}`, left, 105);
    doc.font("Helvetica").fontSize(9).fillColor("#555555")
      .text(`Order date: ${new Date(order.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`, left, 128);
    doc.moveTo(left, 151).lineTo(right, 151).strokeColor("#dddddd").stroke();

    doc.font("Helvetica-Bold").fontSize(10).fillColor("#222222").text("BILL TO", left, 168);
    doc.font("Helvetica").fontSize(9).fillColor("#444444")
      .text(order.customer_name || "Customer", left, 185)
      .text(order.customer_email || "", left, 199)
      .text(order.customer_phone || "", left, 213)
      .text([order.address, order.apartment, order.city, order.state, order.postal_code, order.country]
        .filter(Boolean).join(", "), left, 227, { width: 245 });

    doc.font("Helvetica-Bold").fontSize(10).fillColor("#222222").text("PAYMENT", 350, 168);
    doc.font("Helvetica").fontSize(9).fillColor("#444444")
      .text(`Method: ${String(order.payment_method || "N/A").toUpperCase()}`, 350, 185)
      .text(`Status: ${String(order.payment_status || "pending").toUpperCase()}`, 350, 199)
      .text(`Order status: ${String(order.status || "pending").toUpperCase()}`, 350, 213);

    let y = 280;
    doc.moveTo(left, y).lineTo(right, y).strokeColor("#218838").lineWidth(1.2).stroke();
    y += 10;
    doc.font("Helvetica-Bold").fontSize(9).fillColor("#222222");
    doc.text("Item", left, y, { width: 235 });
    doc.text("Qty", 300, y, { width: 35, align: "right" });
    doc.text("Price", 350, y, { width: 80, align: "right" });
    doc.text("Amount", 450, y, { width: 97, align: "right" });
    y += 18;
    doc.moveTo(left, y).lineTo(right, y).strokeColor("#dddddd").stroke();
    y += 9;

    doc.font("Helvetica").fontSize(9).fillColor("#333333");
    for (const item of items) {
      const title = [item.product_name, item.product_size, item.product_color].filter(Boolean).join(" · ");
      const itemHeight = Math.max(18, doc.heightOfString(title, { width: 235 }));
      if (y + itemHeight > 700) {
        doc.addPage();
        y = 55;
      }
      doc.text(title, left, y, { width: 235 });
      doc.text(String(item.quantity), 300, y, { width: 35, align: "right" });
      doc.text(money(item.price), 350, y, { width: 80, align: "right" });
      doc.text(money(item.subtotal), 450, y, { width: 97, align: "right" });
      y += itemHeight + 9;
    }

    y += 8;
    doc.moveTo(330, y).lineTo(right, y).strokeColor("#dddddd").stroke();
    y += 12;
    const rows = [
      ["Subtotal", pricing?.subtotal],
      ["Product tax (GST)", pricing?.productTax],
      ["Coupon discount", pricing?.couponDiscount ? -Number(pricing.couponDiscount) : 0],
      ["Delivery fee", pricing?.deliveryFee],
      ["Small cart fee", pricing?.smallCartFee],
      ["Handling fee", pricing?.handlingFee],
      ["Platform fee", pricing?.platformFee],
      ["Service fee tax", pricing?.serviceFeeTax],
      ["Rounding adjustment", pricing?.roundingAdjustment],
    ].filter(([, value]) => value !== undefined && value !== null && Number(value) !== 0);

    doc.font("Helvetica").fontSize(9).fillColor("#444444");
    for (const [label, value] of rows) {
      doc.text(label, 350, y, { width: 105 });
      doc.text(money(value), 455, y, { width: 92, align: "right" });
      y += 17;
    }

    y += 4;
    doc.moveTo(330, y).lineTo(right, y).strokeColor("#218838").lineWidth(1).stroke();
    y += 12;
    doc.font("Helvetica-Bold").fontSize(12).fillColor("#218838");
    doc.text("TOTAL", 350, y, { width: 105 });
    doc.text(money(order.total_amount), 455, y, { width: 92, align: "right" });
    doc.font("Helvetica").fontSize(8).fillColor("#777777")
      .text("Thank you for shopping with GreenBee!", left, 760, { width: pageWidth, align: "center" });
    doc.end();
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}

async function sendWithResend({ to, subject, html, text, pdf, filename }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    const missing = [!apiKey && "RESEND_API_KEY", !from && "EMAIL_FROM"].filter(Boolean);
    console.warn(`Resend email not configured; missing: ${missing.join(", ")}`);
    return { sent: false, reason: "email_not_configured" };
  }

  // Native fetch keeps this compatible with Render Free; no SMTP ports are used.
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html,
      text,
      attachments: [{
        filename,
        content: pdf.toString("base64"),
        content_type: "application/pdf",
      }],
    }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(result?.message || result?.error || `Resend API returned HTTP ${response.status}`);
  }
  return { sent: true, id: result.id };
}

export async function sendOrderConfirmationEmail(orderId) {
  try {
    const [[order]] = await db.execute(
      `SELECT id, customer_name, customer_email, customer_phone, total_amount,
              status, payment_status, payment_method, currency, created_at,
              address, apartment, city, state, postal_code, country
       FROM orders WHERE id = ?`,
      [orderId]
    );
    if (!order?.customer_email) {
      console.warn(`Order email skipped for #${orderId}; customer email is missing.`);
      return { sent: false, reason: "customer_email_missing" };
    }

    const [items] = await db.execute(
      `SELECT COALESCE(product_name, 'Product') AS product_name,
              quantity, price, subtotal, product_size, product_color
       FROM order_items WHERE order_id = ? ORDER BY id`,
      [orderId]
    );

    const [[snapshot]] = await db.execute(
      "SELECT breakdown FROM order_pricing_snapshots WHERE order_id = ?",
      [orderId]
    );
    let pricing = snapshot?.breakdown || null;
    if (typeof pricing === "string") {
      try { pricing = JSON.parse(pricing); } catch { pricing = null; }
    }

    const pdf = await createInvoicePdf(order, items, pricing);
    const orderCode = `GB${order.id}`;
    const customerName = order.customer_name || "Customer";
    const paymentMethod = String(order.payment_method || "").toUpperCase();
    const paymentStatus = String(order.payment_status || "pending").toUpperCase();

    const result = await sendWithResend({
      to: order.customer_email,
      subject: `GreenBee order confirmation – ${orderCode}`,
      text: [
        `Hello ${customerName},`,
        "",
        "Thank you for shopping with GreenBee. Your order has been received.",
        `Order ID: ${orderCode}`,
        `Order total: ${money(order.total_amount)}`,
        `Payment method: ${paymentMethod}`,
        `Payment status: ${paymentStatus}`,
        "",
        "Your order invoice is attached as a PDF.",
        "Thank you for choosing GreenBee!",
      ].join("\n"),
      html: `
        <div style="font-family:Arial,sans-serif;color:#222;max-width:600px">
          <h2 style="color:#218838">GreenBee</h2>
          <h3>Your order has been received!</h3>
          <p>Hello ${escapeHtml(customerName)}, thank you for shopping with GreenBee.</p>
          <p><strong>Order ID:</strong> ${orderCode}<br>
          <strong>Total:</strong> ${money(order.total_amount)}<br>
          <strong>Payment method:</strong> ${escapeHtml(paymentMethod)}<br>
          <strong>Payment status:</strong> ${escapeHtml(paymentStatus)}</p>
          <p>Your order invoice is attached as a PDF.</p>
          <p>Thank you for choosing GreenBee! 💚</p>
        </div>`,
      pdf,
      filename: `GreenBee_Invoice_${orderCode}.pdf`,
    });

    console.log(`Order confirmation email sent for #${orderId} to ${order.customer_email}; Resend ID: ${result.id}`);
    return result;
  } catch (error) {
    // Email failure must never undo a successfully placed order or verified payment.
    console.error(`Order confirmation email failed for #${orderId}:`, error.message);
    return { sent: false, reason: "send_failed" };
  }
}
