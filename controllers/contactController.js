import validator from "validator";
import {
  CONTACT_SUBMISSIONS_TABLE,
  getSupabaseAdmin,
} from "../config/supabase.js";
import { sendContactNotification } from "../config/mailer.js";

const DUPLICATE_WINDOW_MS = 2 * 60 * 1000; // 2 minutes

function sanitizeSingleLine(value, maxLength) {
  if (typeof value !== "string") return "";
  return validator
    .stripLow(value, false)
    .replace(/[\r\n]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function sanitizeMessage(value, maxLength) {
  if (typeof value !== "string") return "";
  return validator
    .stripLow(value, true)
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, maxLength);
}

/**
 * POST /api/contact
 * Validates, sanitizes, blocks spam/duplicates, persists into Supabase
 * `contact_submissions`, and optionally triggers an email notification.
 */
export async function submitContact(req, res, next) {
  try {
    const {
      fullName,
      name,
      email,
      purpose,
      budget,
      subject,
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
        message:
          "Submission rejected. Please review your message and try again.",
      });
    }

    const cleanName = sanitizeSingleLine(fullName ?? name, 120);
    const cleanEmail = sanitizeSingleLine(email, 254).toLowerCase();
    const cleanPurpose = sanitizeSingleLine(purpose, 120) || "General Inquiry";
    const cleanBudget = sanitizeSingleLine(budget, 80) || "Not Decided";
    const rawSubject = sanitizeSingleLine(subject, 200);
    const computedSubject =
      rawSubject ||
      (cleanBudget && cleanBudget !== "Not Decided"
        ? `${cleanPurpose} (Budget: ${cleanBudget})`.slice(0, 200)
        : cleanPurpose.slice(0, 200));
    const cleanMessage = sanitizeMessage(message, 5000);

    const errors = {};
    if (!cleanName || cleanName.length < 2) {
      errors.fullName = "Please enter your full name (at least 2 characters).";
    }
    if (!cleanEmail || !validator.isEmail(cleanEmail)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!computedSubject) {
      errors.purpose = "Please select a purpose of contact.";
    }
    if (!cleanMessage || cleanMessage.length < 10) {
      errors.message = "Please enter a message of at least 10 characters.";
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({
        success: false,
        message: "Please fix the highlighted validation errors.",
        errors,
      });
    }

    const supabase = getSupabaseAdmin();
    if (!supabase) {
      return res.status(503).json({
        success: false,
        message:
          "Database service is not configured on the server. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
      });
    }

    // Duplicate submission protection within recent window
    const duplicateSince = new Date(
      Date.now() - DUPLICATE_WINDOW_MS
    ).toISOString();
    const { data: recentMatches, error: duplicateCheckError } = await supabase
      .from(CONTACT_SUBMISSIONS_TABLE)
      .select("id")
      .eq("email", cleanEmail)
      .eq("subject", computedSubject)
      .eq("message", cleanMessage)
      .gte("created_at", duplicateSince)
      .limit(1);

    if (duplicateCheckError) {
      if (
        duplicateCheckError.code === "42P01" ||
        duplicateCheckError.code === "PGRST205"
      ) {
        return res.status(503).json({
          success: false,
          message:
            "The contact_submissions table does not exist in Supabase yet. Run backend/supabase/schema.sql first.",
        });
      }
      return res.status(500).json({
        success: false,
        message: "Unable to verify submission right now. Please try again.",
      });
    }

    if (Array.isArray(recentMatches) && recentMatches.length > 0) {
      return res.status(409).json({
        success: false,
        message:
          "You already submitted this message a moment ago. Please wait before sending again.",
      });
    }

    const { data: savedRow, error: insertError } = await supabase
      .from(CONTACT_SUBMISSIONS_TABLE)
      .insert([
        {
          name: cleanName,
          email: cleanEmail,
          purpose: cleanPurpose,
          budget: cleanBudget,
          subject: computedSubject,
          message: cleanMessage,
        },
      ])
      .select("id, created_at")
      .single();

    if (insertError || !savedRow) {
      console.error("[Supabase Insert Error]", insertError?.message || insertError);
      return res.status(500).json({
        success: false,
        message:
          "Unable to save your message right now. Please try again later.",
      });
    }

    let emailNotified = false;
    try {
      const mailResult = await sendContactNotification({
        fullName: cleanName,
        email: cleanEmail,
        purpose: cleanPurpose,
        budget: cleanBudget,
        message: cleanMessage,
      });
      emailNotified = Boolean(mailResult?.sent);
    } catch (mailErr) {
      console.error("[Mailer] Failed to send notification email:", mailErr.message);
    }

    return res.status(201).json({
      success: true,
      message:
        "Thank you for reaching out! Your message has been saved and I will get back to you soon.",
      submission: {
        id: savedRow.id,
        createdAt: savedRow.created_at,
      },
      emailNotified,
    });
  } catch (err) {
    return next(err);
  }
}
