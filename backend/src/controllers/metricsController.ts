import { Request, Response } from "express";
import Conversation from "../models/Conversation";
import mongoose from "mongoose";

/**
 * @route   GET /api/metrics/overview
 * @desc    Get overall user performance metrics summary
 * @access  Private
 */
export const getOverviewMetrics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    const [overview] = await Conversation.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: null,
          totalConversations: { $sum: 1 },
          completedConversations: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          activeConversations: {
            $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
          },
          totalMessages: { $sum: { $size: "$messages" } },
          avgRating: {
            $avg: {
              $cond: [{ $ifNull: ["$rating", false] }, "$rating", null],
            },
          },
          totalRated: {
            $sum: {
              $cond: [{ $ifNull: ["$rating", false] }, 1, 0],
            },
          },
          firstConversationDate: { $min: "$createdAt" },
          lastConversationDate: { $max: "$createdAt" },
        },
      },
    ]);

    const result = overview || {
      totalConversations: 0,
      completedConversations: 0,
      activeConversations: 0,
      totalMessages: 0,
      avgRating: null,
      totalRated: 0,
      firstConversationDate: null,
      lastConversationDate: null,
    };

    // Calculate completion rate
    result.completionRate =
      result.totalConversations > 0
        ? Math.round(
            (result.completedConversations / result.totalConversations) * 100
          )
        : 0;

    // Calculate average messages per conversation
    result.avgMessagesPerConversation =
      result.totalConversations > 0
        ? Math.round(result.totalMessages / result.totalConversations)
        : 0;

    // Round avgRating
    if (result.avgRating !== null) {
      result.avgRating = parseFloat(result.avgRating.toFixed(1));
    }

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Error getting overview metrics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch overview metrics",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/metrics/activity
 * @desc    Get conversation activity over time (for line/bar charts)
 * @query   period - "weekly" | "monthly" (default: "weekly")
 * @query   range - number of periods to return (default: 12)
 * @access  Private
 */
export const getActivityMetrics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const period = (req.query.period as string) || "weekly";
    const range = parseInt(req.query.range as string) || 12;

    // Calculate start date based on range
    const now = new Date();
    let startDate: Date;
    let dateFormat: any;
    let labelFormat: string;

    if (period === "monthly") {
      startDate = new Date(now.getFullYear(), now.getMonth() - range + 1, 1);
      dateFormat = {
        year: { $year: "$createdAt" },
        month: { $month: "$createdAt" },
      };
      labelFormat = "monthly";
    } else {
      // Weekly
      startDate = new Date(now.getTime() - range * 7 * 24 * 60 * 60 * 1000);
      dateFormat = {
        year: { $isoWeekYear: "$createdAt" },
        week: { $isoWeek: "$createdAt" },
      };
      labelFormat = "weekly";
    }

    const activityData = await Conversation.aggregate([
      {
        $match: {
          userId,
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: dateFormat,
          conversationsStarted: { $sum: 1 },
          conversationsCompleted: {
            $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] },
          },
          totalMessages: { $sum: { $size: "$messages" } },
          avgRating: {
            $avg: {
              $cond: [{ $ifNull: ["$rating", false] }, "$rating", null],
            },
          },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1, "_id.week": 1 } },
    ]);

    // Generate all periods (including empty ones) for consistent chart data
    const allPeriods = generatePeriodLabels(startDate, now, period);
    const filledData = allPeriods.map((periodLabel) => {
      const match = activityData.find((d) => {
        if (period === "monthly") {
          return d._id.year === periodLabel.year && d._id.month === periodLabel.month;
        } else {
          return d._id.year === periodLabel.year && d._id.week === periodLabel.week;
        }
      });

      return {
        label: periodLabel.label,
        period: periodLabel,
        conversationsStarted: match?.conversationsStarted || 0,
        conversationsCompleted: match?.conversationsCompleted || 0,
        totalMessages: match?.totalMessages || 0,
        avgRating: match?.avgRating
          ? parseFloat(match.avgRating.toFixed(1))
          : null,
      };
    });

    res.status(200).json({
      success: true,
      data: {
        period: labelFormat,
        range,
        activity: filledData,
      },
    });
  } catch (error: any) {
    console.error("Error getting activity metrics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch activity metrics",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/metrics/ratings
 * @desc    Get rating distribution and trend data
 * @access  Private
 */
export const getRatingMetrics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    // Rating distribution
    const distribution = await Conversation.aggregate([
      {
        $match: {
          userId,
          rating: { $exists: true, $ne: null },
        },
      },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Fill in missing ratings (1-5)
    const ratingDistribution = [1, 2, 3, 4, 5].map((r) => {
      const match = distribution.find((d) => d._id === r);
      return {
        rating: r,
        count: match?.count || 0,
      };
    });

    // Rating trend over time (last 10 rated conversations)
    const ratingTrend = await Conversation.find({
      userId,
      rating: { $exists: true, $ne: null },
    })
      .select("title rating createdAt updatedAt")
      .sort({ createdAt: 1 })
      .limit(20)
      .lean();

    const totalRated = ratingDistribution.reduce((sum, r) => sum + r.count, 0);
    const avgRating =
      totalRated > 0
        ? parseFloat(
            (
              ratingDistribution.reduce(
                (sum, r) => sum + r.rating * r.count,
                0
              ) / totalRated
            ).toFixed(1)
          )
        : null;

    res.status(200).json({
      success: true,
      data: {
        distribution: ratingDistribution,
        trend: ratingTrend.map((c) => ({
          id: c._id,
          title: c.title,
          rating: c.rating,
          date: c.createdAt,
        })),
        totalRated,
        avgRating,
      },
    });
  } catch (error: any) {
    console.error("Error getting rating metrics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch rating metrics",
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/metrics/progress
 * @desc    Get user progress data - messages per conversation trend, completion trends
 * @access  Private
 */
export const getProgressMetrics = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);

    // Get all conversations sorted by date
    const conversations = await Conversation.find({ userId })
      .select("title status messages rating createdAt updatedAt")
      .sort({ createdAt: 1 })
      .lean();

    // Messages per conversation trend
    const messagesPerConversation = conversations.map((c, index) => ({
      index: index + 1,
      title: c.title,
      messageCount: c.messages?.length || 0,
      userMessages: c.messages?.filter((m) => m.role === "user").length || 0,
      status: c.status,
      date: c.createdAt,
    }));

    // Calculate streaks
    const completedDates = conversations
      .filter((c) => c.status === "completed")
      .map((c) => {
        const d = new Date(c.updatedAt);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      });

    // Unique practice days
    const uniqueDays = new Set(
      conversations.map((c) => {
        const d = new Date(c.createdAt);
        return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      })
    );

    // Status breakdown
    const statusBreakdown = await Conversation.aggregate([
      { $match: { userId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]);

    const statusMap: Record<string, number> = {};
    statusBreakdown.forEach((s) => {
      statusMap[s._id] = s.count;
    });

    res.status(200).json({
      success: true,
      data: {
        messagesPerConversation,
        totalPracticeDays: uniqueDays.size,
        totalCompletedDays: new Set(completedDates).size,
        statusBreakdown: {
          draft: statusMap["draft"] || 0,
          active: statusMap["active"] || 0,
          inactive: statusMap["inactive"] || 0,
          completed: statusMap["completed"] || 0,
          archived: statusMap["archived"] || 0,
        },
      },
    });
  } catch (error: any) {
    console.error("Error getting progress metrics:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch progress metrics",
      error: error.message,
    });
  }
};

// Helper: Generate labels for all periods in a date range
function generatePeriodLabels(
  start: Date,
  end: Date,
  period: string
): Array<any> {
  const labels: Array<any> = [];

  if (period === "monthly") {
    const current = new Date(start.getFullYear(), start.getMonth(), 1);
    while (current <= end) {
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      labels.push({
        year: current.getFullYear(),
        month: current.getMonth() + 1,
        label: `${monthNames[current.getMonth()]} ${current.getFullYear()}`,
      });
      current.setMonth(current.getMonth() + 1);
    }
  } else {
    // Weekly
    const current = new Date(start);
    // Align to Monday
    const dayOfWeek = current.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    current.setDate(current.getDate() + diff);

    while (current <= end) {
      const weekYear = getISOWeekYear(current);
      const weekNum = getISOWeek(current);
      const monthNames = [
        "Jan",
        "Feb",
        "Mar",
        "Apr",
        "May",
        "Jun",
        "Jul",
        "Aug",
        "Sep",
        "Oct",
        "Nov",
        "Dec",
      ];
      labels.push({
        year: weekYear,
        week: weekNum,
        label: `${monthNames[current.getMonth()]} ${current.getDate()}`,
      });
      current.setDate(current.getDate() + 7);
    }
  }

  return labels;
}

// Helper: Get ISO week number
function getISOWeek(date: Date): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const yearStart = new Date(d.getFullYear(), 0, 4);
  return Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 +
      ((yearStart.getDay() + 6) % 7) +
      1) /
      7
  );
}

// Helper: Get ISO week year
function getISOWeekYear(date: Date): number {
  const d = new Date(date);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  return d.getFullYear();
}
