import db from "./db.js";
import { getCustomerFirebaseMessaging } from "./firebaseAdmin.js";

/**
 * Send an order update to all registered devices belonging to the customer.
 * Notification failures are intentionally swallowed so they cannot undo
 * a successfully committed order or rider action.
 */
export async function notifyCustomerOrderUpdate({
  orderId,
  type,
  title,
  body,
}) {
  try {
    const numericOrderId = Number(orderId);

    if (!Number.isInteger(numericOrderId) || numericOrderId <= 0) {
      console.error("Customer notification skipped: invalid order ID.");
      return;
    }

    // Resolve the customer from the order; never accept a customer ID
    // supplied by an untrusted caller.
    const [orders] = await db.execute(
      "SELECT user_id FROM orders WHERE id = ? LIMIT 1",
      [numericOrderId]
    );

    if (!orders.length) {
      console.log(`Customer notification skipped: order ${numericOrderId} not found.`);
      return;
    }

    const customerId = orders[0].user_id;

    // Save notification history even if the customer has no registered device.
    const [notificationResult] = await db.execute(
      `INSERT INTO customer_notifications
        (user_id, order_id, type, title, body)
       VALUES (?, ?, ?, ?, ?)`,
      [customerId, numericOrderId, String(type), String(title), String(body)]
    );

    const [devices] = await db.execute(
      `SELECT fcm_token
       FROM customer_fcm_tokens
       WHERE user_id = ?`,
      [customerId]
    );

    if (!devices.length) {
      console.log(`No FCM devices registered for customer ${customerId}.`);
      return;
    }

    const messaging = getCustomerFirebaseMessaging();
    const tokens = [...new Set(
      devices.map(device => device.fcm_token).filter(Boolean)
    )];

    for (let index = 0; index < tokens.length; index += 500) {
      const tokenBatch = tokens.slice(index, index + 500);

      const response = await messaging.sendEachForMulticast({
        tokens: tokenBatch,
        data: {
          type: String(type),
          orderId: String(numericOrderId),
          notificationId: String(notificationResult.insertId),
          title: String(title),
          body: String(body),
        },
        android: {
          priority: "high",
        },
      });

      const invalidTokens = [];

      response.responses.forEach((result, tokenIndex) => {
    if (!result.success) {
        console.error("Customer FCM token failed:", {
            code: result.error?.code,
            message: result.error?.message,
        });

        if (
            [
                "messaging/registration-token-not-registered",
                "messaging/invalid-registration-token",
            ].includes(result.error?.code)
        ) {
            invalidTokens.push(tokenBatch[tokenIndex]);
        }
    }
});

      if (invalidTokens.length) {
        await db.query(
          "DELETE FROM customer_fcm_tokens WHERE fcm_token IN (?)",
          [invalidTokens]
        );
      }

      console.log(
        `Customer ${customerId}, order ${numericOrderId}: ` +
        `${response.successCount} sent; ${response.failureCount} failed.`
      );
    }
  } catch (error) {
    console.error("Customer push notification error:", error.message);
  }
}
