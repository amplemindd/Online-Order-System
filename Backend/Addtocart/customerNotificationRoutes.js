
import express from "express";
import db from "./db.js";
import { authenticateToken } from "./authMiddleware.js";

const router = express.Router();

// CUSTOMER: Register or update FCM token
router.post("/customer/fcm-token", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { token, platform = "android" } = req.body || {};

        if (!token || typeof token !== "string" || token.length > 512) {
            return res.status(400).json({
                success: false,
                message: "Valid FCM token is required."
            });
        }

        await db.execute(
            `INSERT INTO customer_fcm_tokens
                (user_id, fcm_token, device_type)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE
                user_id = VALUES(user_id),
                device_type = VALUES(device_type),
                updated_at = CURRENT_TIMESTAMP`,
            [userId, token, platform]
        );

        return res.status(200).json({
            success: true,
            message: "Customer FCM token registered successfully."
        });

    } catch (error) {
        console.error("Customer FCM registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to register notification token."
        });
    }
});

// CUSTOMER: Remove FCM token
router.delete("/customer/fcm-token", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const { token } = req.body || {};

        if (!token) {
            return res.status(400).json({
                success: false,
                message: "FCM token is required."
            });
        }

        await db.execute(
            `DELETE FROM customer_fcm_tokens
             WHERE user_id = ? AND fcm_token = ?`,
            [userId, token]
        );

        return res.status(200).json({
            success: true,
            message: "Customer FCM token removed successfully."
        });

    } catch (error) {
        console.error("Customer FCM removal error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to remove notification token."
        });
    }
});

export default router;
