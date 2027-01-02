import rateLimit, { ipKeyGenerator } from "express-rate-limit";

const sharedOptions = {
  standardHeaders: "draft-8" as const,
  legacyHeaders: false,
  validate: process.env.VERCEL === "1" ? { forwardedHeader: false } : undefined,
};

export const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  ...sharedOptions,
  message: { error: "Too many requests, please try again later." },
});

// Counts only failed auth attempts, keyed by IP + normalized email so
// 100+ legitimate users sharing a campus/office Wi-Fi NAT are not blocked.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const ip = req.ip ? ipKeyGenerator(req.ip) : "unknown";
    const rawEmail = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase().slice(0, 254) : "";
    return rawEmail ? `${ip}:${rawEmail}` : ip;
  },
  ...sharedOptions,
  message: { error: "Too many authentication attempts. Please try again in 15 minutes." },
});

export const submissionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  ...sharedOptions,
  message: { error: "Too many submissions from this IP, please try again in an hour." },
  skipSuccessfulRequests: false,
});
