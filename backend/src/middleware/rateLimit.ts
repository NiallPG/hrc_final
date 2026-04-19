import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import { Request } from "express";

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 30;

const userKey = (req: Request): string => {
  const userId = (req as any).user?._id;
  if (userId) return `user:${String(userId)}`;
  return `ip:${ipKeyGenerator(req.ip ?? "")}`;
};

const makeLimiter = (message: string) =>
  rateLimit({
    windowMs: WINDOW_MS,
    max: MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: userKey,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        message,
      });
    },
  });

export const conversationRespondLimiter = makeLimiter(
  "Too many messages sent. Please slow down and try again in a minute."
);

export const conversationAnalyzeLimiter = makeLimiter(
  "Too many analysis requests. Please wait a minute before retrying."
);

export const personalityProfileRefreshLimiter = makeLimiter(
  "Too many profile refresh requests. Please wait a minute before retrying."
);
