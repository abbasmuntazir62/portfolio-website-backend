import validator from "validator";
import mongoose from "mongoose";
import Contact, {
  CONTACT_PURPOSES,
  PROJECT_BUDGETS,
} from "../models/Contact.js";
import { sendContactNotification } from "../config/mailer.js";

function sanitizeText(value) {
  if (typeof value !== "string") return "";
  return validator.stripLow(value.trim(), true);
}

/**
 * POST /api/contact
 * Validates, sanitizes, protects against basic spam, saves to MongoDB,
 * and dispatches an email notification.
 */
export async function submitContact(req, res, next) {
  try {
    const {
      fullName,
      email,
      purpose,
      budget,
      message,
      website, // Honeypot field — must stay empty for legitimate users
      formLoadedAt,
    } = req.body || {};

    // Spam protection 1: Honeypot triggered
    if (typeof website === "string" && website.trim().length > 0) {
      return res.status(200).json({
        success: true,
        message: "Thank you for reaching out! Your message has been received.",
      });
    }

    // Spam protection 2: Instant bot submission (< 800ms after render)
    if (
      typeof formLoadedAt === "number" &&
      Date.now() - formLoadedAt < 800
    ) {
      return res.status(400).json({
        success: false,
        message: "Submission rejected. Please review your message and try again.",
      });
    }

    const cleanName = sanitizeText(fullName);
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPurpose = sanitizeText(purpose);
    const cleanBudget = sanitizeText(budget) || "Not Decided";
    const cleanMessage = sanitizeText(message);

    // Input validation
    const errors = {};
    if (!cleanName || cleanName.length < 2 || cleanName.length > 100) {
      errors.fullName = "Please enter your full name (2–100 characters).";
    }
    if (!cleanEmail || !validator.isEmail(cleanEmail) || cleanEmail.length > 150) {
      errors.email = "Please enter a valid email address.";
    }
    if (!CONTACT_PURPOSES.includes(cleanPurpose)) {
      errors.purpose = "Please choose a valid purpose of contact.";
    }
    if (!PROJECT_BUDGETS.includes(cleanBudget)) {
      errors.budget = "Please choose a valid project budget option.";
    }
    if (!cleanMessage || cleanMessage.length < 10 || cleanMessage.length > 3000) {
      errors.message = "Please enter a message between 10 and 3000 characters.";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: "Please fix the highlighted validation errors.",
        errors,
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({
        success: false,
        message:
          "Database service is currently unavailable. Please try again later or email directly.",
      });
    }

    const savedInquiry = await Contact.create({
      fullName: cleanName,
      email: cleanEmail,
      purpose: cleanPurpose,
      budget: cleanBudget,
      message: cleanMessage,
    });

    let emailNotified = false;
    try {
      const mailResult = await sendContactNotification(savedInquiry);
      if (mailResult.sent) {
        emailNotified = true;
        savedInquiry.emailNotified = true;
        await savedInquiry.save();
      } else if (mailResult.skipped) {
        console.warn("[Mailer] Skipped email notification:", mailResult.reason);
      }
    } catch (mailErr) {
      console.error("[Mailer] Failed to send notification email:", mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message:
        "Thank you for reaching out! Your inquiry has been saved and I will get back to you soon.",
      inquiryId: savedInquiry._id,
      emailNotified,
    });
  } catch (err) {
    return next(err);
  }
}
