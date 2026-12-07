import db from "./db.js";
import { getRiderFirebaseMessaging } from "./firebaseAdmin.js";

export async function notifyAvailableRidersForNewOrder(orderId) {
    try {
        // Notify only riders currently marked available.
        const [riders] = await db.query(`
            SELECT DISTINCT
                rp.user_id AS rider_id,
                t.fcm_token
            FROM rider_profiles rp
            INNER JOIN rider_fcm_tokens t
                ON t.rider_id = rp.user_id
            WHERE rp.status = 'available'
        `);

        if (!riders.length) {
            console.log("No available riders with registered devices.");
            return;
        }

        const messaging = getRiderFirebaseMessaging();

        // One history entry per rider, even if they have multiple devices.
        const ridersMap = new Map();

        for (const row of riders) {
            if (!ridersMap.has(row.rider_id)) {
                ridersMap.set(row.rider_id, []);
            }

            ridersMap.get(row.rider_id).push(row.fcm_token);
        }

        for (const [riderId, tokens] of ridersMap) {
            try {
                const [result] = await db.execute(
                    `INSERT INTO rider_notifications
                        (rider_id, order_id, type, title, body)
                     VALUES (?, ?, 'NEW_ORDER', ?, ?)`,
                    [
                        riderId,
                        orderId,
                        "New delivery available",
                        `A new order #${orderId} is waiting for you.`
                    ]
                );

                // Data-only message: RiderApp displays it through Notifee.
                const response = await messaging.sendEachForMulticast({
                    tokens,
                    data: {
                        type: "NEW_ORDER",
                        orderId: String(orderId),
                        notificationId: String(result.insertId),
                    },
                    android: {
                        priority: "high",
                    },
                });

                // Remove expired or invalid device tokens.
                const invalidTokens = [];

                response.responses.forEach((item, index) => {
                    if (
                        !item.success &&
                        [
                            "messaging/registration-token-not-registered",
                            "messaging/invalid-registration-token",
                        ].includes(item.error?.code)
                    ) {
                        invalidTokens.push(tokens[index]);
                    }
                });

                if (invalidTokens.length) {
                    await db.query(
                        "DELETE FROM rider_fcm_tokens WHERE fcm_token IN (?)",
                        [invalidTokens]
                    );
                }

                console.log(
                    `New-order notification for rider ${riderId}:`,
                    response.successCount,
                    "sent;",
                    response.failureCount,
                    "failed."
                );
            } catch (error) {
                console.error(
                    `Notification failed for rider ${riderId}:`,
                    error.message
                );
            }
        }
    } catch (error) {
        // Push failure must never undo a successfully placed customer order.
        console.error("Rider push notification service error:", error.message);
    }
}