import { logger } from "./logger";
import { sanitizeEmail, sanitizeHeaderValue } from "./sanitize";

const notificationEmail = process.env.NOTIFICATION_EMAIL?.trim();
const fromAddress = sanitizeHeaderValue(
  process.env.EMAIL_FROM?.trim() ?? "EduEquity India <onboarding@resend.dev>",
);
const resendApiKey = process.env.RESEND_API_KEY?.trim();

const EMAIL_TIMEOUT_MS = 10_000;

type SubmissionEmail = {
  subject: string;
  replyTo: string;
  text: string;
  html: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function row(label: string, value: string): string {
  return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(value)}</p>`;
}

async function sendSubmissionEmail({
  subject,
  replyTo,
  text,
  html,
}: SubmissionEmail): Promise<void> {
  const safeSubject = sanitizeHeaderValue(subject);
  const safeReplyTo = sanitizeEmail(replyTo);

  if (!notificationEmail) {
    logger.warn(
      { subject: safeSubject },
      "Submission email skipped because NOTIFICATION_EMAIL is not configured",
    );
    return;
  }

  if (!resendApiKey) {
    logger.info(
      { subject: safeSubject },
      "RESEND_API_KEY not set. Email notification logged in development mode.",
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(EMAIL_TIMEOUT_MS),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${resendApiKey}`,
    },
    body: JSON.stringify({
      from: fromAddress,
      to: [notificationEmail],
      reply_to: safeReplyTo,
      subject: safeSubject,
      text,
      html,
    }),
  });

  if (!response.ok) {
    logger.error(
      { statusCode: response.status, subject: safeSubject },
      "Submission notification email was rejected by Resend",
    );
    return;
  }

  logger.info({ subject: safeSubject }, "Submission notification email sent");
}

export function queueDonationNotification(input: {
  name: string;
  email: string;
  amount: number;
  currency: string;
  message?: string | null;
}): void {
  const safeName = sanitizeHeaderValue(input.name);
  const message = input.message?.trim() || "(No message provided)";
  const subject = `New donation pledge from ${safeName}`;
  const text = [
    "New donation pledge",
    `Name: ${safeName}`,
    `Email: ${input.email}`,
    `Amount: ${input.currency} ${input.amount}`,
    `Message: ${message}`,
  ].join("\n");
  const html = [
    "<h2>New donation pledge</h2>",
    row("Name", safeName),
    row("Email", input.email),
    row("Amount", `${input.currency} ${input.amount}`),
    row("Message", message),
  ].join("");

  void sendSubmissionEmail({
    subject,
    replyTo: input.email,
    text,
    html,
  }).catch((error: unknown) => {
    logger.error({ err: error, subject }, "Failed to send donation notification");
  });
}

export function queueContactNotification(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
  type: string;
}): void {
  const safeName = sanitizeHeaderValue(input.name);
  const safeType = sanitizeHeaderValue(input.type);
  const safeUserSubject = sanitizeHeaderValue(input.subject);
  const subject = `New ${safeType} inquiry from ${safeName}`;
  const text = [
    "New contact inquiry",
    `Type: ${safeType}`,
    `Name: ${safeName}`,
    `Email: ${input.email}`,
    `Subject: ${safeUserSubject}`,
    `Message: ${input.message}`,
  ].join("\n");
  const html = [
    "<h2>New contact inquiry</h2>",
    row("Type", safeType),
    row("Name", safeName),
    row("Email", input.email),
    row("Subject", safeUserSubject),
    row("Message", input.message),
  ].join("");

  void sendSubmissionEmail({
    subject,
    replyTo: input.email,
    text,
    html,
  }).catch((error: unknown) => {
    logger.error({ err: error, subject }, "Failed to send contact notification");
  });
}
