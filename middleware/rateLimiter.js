import rateLimit from "express-rate-limit";

/**
 * Limits repeated contact form submissions from a single IP address
 * to mitigate automated spam floods.
 */
export const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many inquiries submitted from this IP. Please wait 15 minutes before trying again.",
  },
});
