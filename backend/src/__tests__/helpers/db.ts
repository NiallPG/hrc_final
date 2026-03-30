import mongoose from "mongoose";
import { connectDB } from "../../config/database";
import User from "../../models/User";
import Conversation from "../../models/Conversation";
import Notification from "../../models/Notification";
import { PasswordResetToken } from "../../models/PasswordResetToken";

export const connectTestDB = async (): Promise<void> => {
  process.env.MONGODB_URI = "mongodb://localhost:27017/dialogix_test";
  await connectDB();
};

export const closeTestDB = async (): Promise<void> => {
  await mongoose.connection.close();
};

export const cleanupUsers = async (emails: string[]): Promise<void> => {
  await User.deleteMany({ email: { $in: emails } });
};

export const cleanupConversations = async (ids: string[]): Promise<void> => {
  if (ids.length === 0) return;
  await Conversation.deleteMany({ _id: { $in: ids } });
};

export const cleanupNotifications = async (userId: string): Promise<void> => {
  await Notification.deleteMany({ userId });
};

export const cleanupPasswordResetTokens = async (email: string): Promise<void> => {
  await PasswordResetToken.deleteMany({ email });
};
