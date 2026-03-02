import { Request, Response } from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification";

/**
 * Helper to create a notification from any part of the codebase.
 * Not an HTTP handler — call directly from other controllers/services.
 */
export const createNotification = async (
  userId: string | mongoose.Types.ObjectId,
  type: "new_scenario" | "practice_reminder" | "weekly_digest" | "system",
  title: string,
  message: string,
  data?: Record<string, any>
) => {
  return Notification.create({ userId, type, title, message, data });
};

// @desc    List notifications for the authenticated user (newest first)
// @route   GET /api/notifications?page=1&limit=20
// @access  Private
export const getNotifications = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string) || 20));
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
      Notification.find({ userId: req.user._id })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments({ userId: req.user._id }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        notifications,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error: any) {
    console.error("Get notifications error:", error);
    res.status(500).json({ success: false, message: "Error fetching notifications", error: error.message });
  }
};

// @desc    Get unread notification count
// @route   GET /api/notifications/unread-count
// @access  Private
export const getUnreadCount = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const count = await Notification.countDocuments({
      userId: req.user._id,
      read: false,
    });
    res.status(200).json({ success: true, data: { count } });
  } catch (error: any) {
    console.error("Get unread count error:", error);
    res.status(500).json({ success: false, message: "Error fetching unread count", error: error.message });
  }
};

// @desc    Mark a single notification as read
// @route   PATCH /api/notifications/:id/read
// @access  Private
export const markAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { $set: { read: true } },
      { new: true }
    );

    if (!notification) {
      res.status(404).json({ success: false, message: "Notification not found" });
      return;
    }

    res.status(200).json({ success: true, data: notification });
  } catch (error: any) {
    console.error("Mark as read error:", error);
    res.status(500).json({ success: false, message: "Error marking notification as read", error: error.message });
  }
};

// @desc    Mark all notifications as read
// @route   PATCH /api/notifications/read-all
// @access  Private
export const markAllAsRead = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    await Notification.updateMany(
      { userId: req.user._id, read: false },
      { $set: { read: true } }
    );
    res.status(200).json({ success: true, message: "All notifications marked as read" });
  } catch (error: any) {
    console.error("Mark all as read error:", error);
    res.status(500).json({ success: false, message: "Error marking notifications as read", error: error.message });
  }
};
