import nodemailer from "nodemailer";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_SECURE } =
    process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  const port = Number(SMTP_PORT) || 587;
  const secure = SMTP_SECURE === "true" || port === 465;

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
}

/**
 * Send an email notification to the portfolio owner when a contact form
 * submission is stored. Gracefully skips if SMTP env vars are not configured.
 */
export async function sendContactNotification(inquiry) {
  const transporter = createTransporter();
  const receiver = process.env.CONTACT_RECEIVER_EMAIL || process.env.SMTP_USER;

  if (!transporter || !receiver) {
    return {
      sent: false,
      skipped: true,
      reason: "SMTP configuration is not set in server/.env",
    };
  }

  const subject = `[Portfolio Inquiry] ${inquiry.purpose} — ${inquiry.fullName}`;

  const textBody = [
    "New Portfolio Contact Inquiry",
    "------------------------------",
    `Name: ${inquiry.fullName}`,
    `Email: ${inquiry.email}`,
    `Purpose: ${inquiry.purpose}`,
    `Project Budget: ${inquiry.budget || "Not Decided"}`,
    "",
    "Message:",
    inquiry.message,
  ].join("\n");

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; background: #0f1117; color: #e2e8f0; border-radius: 12px; border: 1px solid #1e293b;">
      <h2 style="margin: 0 0 16px; color: #f8fafc; font-size: 20px;">New Portfolio Inquiry</h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 16px;">
        <tr>
          <td style="padding: 8px 0; color: #94a3b8; width: 140px;">Full Name</td>
          <td style="padding: 8px 0; color: #f8fafc; font-weight: 600;">${escapeHtml(inquiry.fullName)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #94a3b8;">Email</td>
          <td style="padding: 8px 0;"><a href="mailto:${escapeHtml(inquiry.email)}" style="color: #60a5fa;">${escapeHtml(inquiry.email)}</a></td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #94a3b8;">Purpose</td>
          <td style="padding: 8px 0; color: #f8fafc;">${escapeHtml(inquiry.purpose)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #94a3b8;">Budget</td>
          <td style="padding: 8px 0; color: #f8fafc;">${escapeHtml(inquiry.budget || "Not Decided")}</td>
        </tr>
      </table>
      <div style="padding: 16px; background: #161b26; border-radius: 8px; border: 1px solid #263044;">
        <p style="margin: 0 0 8px; color: #94a3b8; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em;">Message</p>
        <p style="margin: 0; color: #e2e8f0; white-space: pre-wrap; line-height: 1.6;">${escapeHtml(inquiry.message)}</p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from: `"Portfolio Contact" <${process.env.SMTP_USER}>`,
    to: receiver,
    replyTo: inquiry.email,
    subject,
    text: textBody,
    html: htmlBody,
  });

  return { sent: true, skipped: false };
}
