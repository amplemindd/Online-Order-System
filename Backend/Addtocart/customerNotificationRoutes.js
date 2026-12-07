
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

// CUSTOMER: Get notification history
router.get("/customer/notifications", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [notifications] = await db.execute(
            `SELECT
                id,
                order_id,
                type,
                title,
                body,
                is_read,
                created_at
             FROM customer_notifications
             WHERE user_id = ?
             ORDER BY created_at DESC, id DESC
             LIMIT 100`,
            [userId]
        );

        const [countRows] = await db.execute(
            `SELECT COUNT(*) AS unreadCount
             FROM customer_notifications
             WHERE user_id = ? AND is_read = 0`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            notifications,
            unreadCount: Number(countRows[0].unreadCount)
        });
    } catch (error) {
        console.error("Fetch customer notifications error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch notifications."
        });
    }
});

// CUSTOMER: Get unread notification count
router.get("/customer/notifications/unread-count", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        const [rows] = await db.execute(
            `SELECT COUNT(*) AS unreadCount
             FROM customer_notifications
             WHERE user_id = ? AND is_read = 0`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            unreadCount: Number(rows[0].unreadCount)
        });
    } catch (error) {
        console.error("Unread notification count error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to fetch unread count."
        });
    }
});

// CUSTOMER: Mark one notification as read
router.patch("/customer/notifications/:id/read", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;
        const notificationId = Number(req.params.id);

        if (!Number.isInteger(notificationId) || notificationId <= 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID."
            });
        }

        const [result] = await db.execute(
            `UPDATE customer_notifications
             SET is_read = 1
             WHERE id = ? AND user_id = ?`,
            [notificationId, userId]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: "Notification not found."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read."
        });
    } catch (error) {
        console.error("Mark notification as read error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update notification."
        });
    }
});

// CUSTOMER: Mark all notifications as read
router.patch("/customer/notifications/read-all", authenticateToken, async (req, res) => {
    try {
        const userId = req.user.id;

        await db.execute(
            `UPDATE customer_notifications
             SET is_read = 1
             WHERE user_id = ? AND is_read = 0`,
            [userId]
        );

        return res.status(200).json({
            success: true,
            message: "All notifications marked as read."
        });
    } catch (error) {
        console.error("Mark all notifications as read error:", error);
        return res.status(500).json({
            success: false,
            message: "Unable to update notifications."
        });
    }
});

export default router;
