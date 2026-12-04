import { google } from "googleapis";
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
    doc.font("Helvetica").fontSize(9).fillColor("#666666")
      .text("ORDER INVOICE", left, 76);
    doc.font("Helvetica-Bold").fontSize(16).fillColor("#222222")
      .text(`Order #GB${order.id}`, left, 105);
    doc.font("Helvetica").fontSize(9).fillColor("#555555")
      .text(`Order date: ${new Date(order.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`, left, 128);

    doc.moveTo(left, 151).lineTo(right, 151).strokeColor("#dddddd").stroke();

    doc.font("Helvetica-Bold").fontSize(10).fillColor("#222222").text("BILL TO", left, 168);
    doc.font("Helvetica").fontSize(9).fillColor("#444444")
      .text(order.customer_name || "Customer", left, 185)
      .text(order.customer_email || "", left, 199)
      .text(order.customer_phone || "", left, 213)
      .text(
        [order.address, order.apartment, order.city, order.state, order.postal_code, order.country]
          .filter(Boolean).join(", "),
        left, 227, { width: 245 }
      );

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


export async function sendOrderConfirmationEmail(orderId) {
  const required = [
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GOOGLE_REDIRECT_URI",
    "GOOGLE_REFRESH_TOKEN",
    "GOOGLE_SENDER_EMAIL",
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length) {
    console.warn(
      `Order email skipped for #${orderId}; missing variables: ${missing.join(", ")}`
    );
    return { sent: false, reason: "email_not_configured" };
  }

  try {
    // Fetch order details
    const [[order]] = await db.execute(
      `SELECT id, customer_name, customer_email, customer_phone, total_amount,
              status, payment_status, payment_method, currency, created_at,
              address, apartment, city, state, postal_code, country
       FROM orders WHERE id = ?`,
      [orderId]
    );

    if (!order?.customer_email) {
      console.warn(`Customer email missing for order #${orderId}`);
      return { sent: false, reason: "customer_email_missing" };
    }

    // Fetch order items
    const [items] = await db.execute(
      `SELECT COALESCE(product_name, 'Product') AS product_name,
              quantity, price, subtotal, product_size, product_color
       FROM order_items WHERE order_id = ? ORDER BY id`,
      [orderId]
    );

    // Fetch pricing breakdown
    const [[snapshot]] = await db.execute(
      "SELECT breakdown FROM order_pricing_snapshots WHERE order_id = ?",
      [orderId]
    );

    let pricing = snapshot?.breakdown || null;

    if (typeof pricing === "string") {
      try {
        pricing = JSON.parse(pricing);
      } catch {
        pricing = null;
      }
    }

    // Generate existing PDF invoice
    const pdf = await createInvoicePdf(order, items, pricing);

    const orderCode = `GB${order.id}`;

    const subject = `GreenBee Order Confirmation - ${orderCode}`;

    const text = [
      `Hello ${order.customer_name || "Customer"},`,
      "",
      "Thank you for shopping with GreenBee. Your order has been received.",
      `Order ID: ${orderCode}`,
      `Order total: ${money(order.total_amount)}`,
      `Payment method: ${String(order.payment_method || "").toUpperCase()}`,
      `Payment status: ${String(order.payment_status || "pending").toUpperCase()}`,
      "",
      "Your order invoice is attached as a PDF.",
      "Thank you for choosing GreenBee!",
    ].join("\n");

    const html = `
      <div style="font-family:Arial,sans-serif;color:#222;max-width:600px">
        <h2 style="color:#218838">GreenBee</h2>
        <h3>Your order has been received!</h3>
        <p>Hello ${escapeHtml(order.customer_name || "Customer")},
        thank you for shopping with GreenBee.</p>
        <p>
          <strong>Order ID:</strong> ${orderCode}<br>
          <strong>Total:</strong> ${money(order.total_amount)}<br>
          <strong>Payment method:</strong>
          ${escapeHtml(String(order.payment_method || "").toUpperCase())}<br>
          <strong>Payment status:</strong>
          ${escapeHtml(String(order.payment_status || "pending").toUpperCase())}
        </p>
        <p>Your order invoice is attached as a PDF.</p>
        <p>Thank you for choosing GreenBee! 💚</p>
      </div>
    `;

    // Gmail API OAuth authentication
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );

    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    });

    const gmail = google.gmail({
      version: "v1",
      auth: oauth2Client,
    });

    // Create email MIME boundaries
    const mixedBoundary = `mixed_${Date.now()}`;
    const altBoundary = `alt_${Date.now()}`;

    const encodeBase64 = (value) =>
      Buffer.from(value, "utf8").toString("base64");

    const wrapBase64 = (value) =>
      value.match(/.{1,76}/g)?.join("\r\n") || "";

    const encodedText = wrapBase64(encodeBase64(text));
    const encodedHtml = wrapBase64(encodeBase64(html));
    const encodedPdf = wrapBase64(pdf.toString("base64"));

    const emailLines = [
      `From: GreenBee <${process.env.GOOGLE_SENDER_EMAIL}>`,
      `To: ${order.customer_email}`,
      `Subject: ${subject}`,
      "MIME-Version: 1.0",
      `Content-Type: multipart/mixed; boundary="${mixedBoundary}"`,
      "",
      `--${mixedBoundary}`,
      `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
      "",
      `--${altBoundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      encodedText,
      "",
      `--${altBoundary}`,
      'Content-Type: text/html; charset="UTF-8"',
      "Content-Transfer-Encoding: base64",
      "",
      encodedHtml,
      "",
      `--${altBoundary}--`,
      "",
      `--${mixedBoundary}`,
      `Content-Type: application/pdf; name="GreenBee_Invoice_${orderCode}.pdf"`,
      "Content-Transfer-Encoding: base64",
      `Content-Disposition: attachment; filename="GreenBee_Invoice_${orderCode}.pdf"`,
      "",
      encodedPdf,
      "",
      `--${mixedBoundary}--`,
    ];

    const rawEmail = emailLines.join("\r\n");

    const encodedEmail = Buffer.from(rawEmail)
      .toString("base64")
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");

    // Send email through Gmail API
    await gmail.users.messages.send({
      userId: "me",
      requestBody: {
        raw: encodedEmail,
      },
    });

    console.log(
      `Order confirmation email sent for #${orderId} to ${order.customer_email}`
    );

    return { sent: true };

  } catch (error) {
    // Email failure must never cancel a successful order or payment.
    console.error(
      `Order confirmation email failed for #${orderId}:`,
      error.message
    );

    return { sent: false, reason: "send_failed" };
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}
