import rateLimit from "express-rate-limit";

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

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  ...sharedOptions,
  message: { error: "Too many authentication attempts. Please try again in 15 minutes." },
  skipSuccessfulRequests: false,
});

export const submissionLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  ...sharedOptions,
  message: { error: "Too many submissions from this IP, please try again in an hour." },
  skipSuccessfulRequests: false,
});
