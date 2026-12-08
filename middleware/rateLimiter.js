import rateLimit from "express-rate-limit";

/**
 * Limits repeated contact form submissions from a single IP address
 * to mitigate automated spam floods.
 */
export const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many inquiries submitted from this IP. Please wait 15 minutes before trying again.",
  },
});

/**
 * Limits repeated admin login attempts from a single IP address
 * to protect the /admin dashboard against brute-force attacks.
 */
export const adminLoginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message:
      "Too many login attempts. Please wait 15 minutes before trying again.",
  },
});
