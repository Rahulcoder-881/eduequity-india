import { Router, type IRouter } from "express";
import crypto from "node:crypto";
import { SubmitDonationBody, SubmitContactBody } from "@workspace/api-zod";
import { sanitizeText, sanitizeSingleLineText, sanitizeEmail } from "../lib/sanitize";
import {
  queueContactNotification,
  queueDonationNotification,
} from "../lib/email";

const router: IRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_CURRENCIES = new Set(["INR", "USD", "EUR", "GBP"]);
const MAX_TEXT_LENGTH = 100;
const MAX_SUBJECT_LENGTH = 200;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_DONATION_AMOUNT = 10_000_000;

router.post("/donate", async (req, res): Promise<void> => {
  // Honeypot trap: silently accept bot submissions without sending emails
  if (typeof req.body?.website === "string" && req.body.website.trim().length > 0) {
    res.status(201).json({
      id: crypto.randomUUID(),
      message: "Thank you! Your pledge has been recorded.",
      name: "Supporter",
      amount: 0,
    });
    return;
  }

  const parsed = SubmitDonationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check your donation form fields and try again." });
    return;
  }

  const name = sanitizeSingleLineText(parsed.data.name);
  const email = sanitizeEmail(parsed.data.email);
  const { amount } = parsed.data;
  const currency = sanitizeSingleLineText(parsed.data.currency).toUpperCase();
  const message = parsed.data.message
    ? sanitizeText(parsed.data.message)
    : undefined;

  if (!name || name.length > MAX_TEXT_LENGTH) {
    res.status(400).json({ error: `Name must be between 1 and ${MAX_TEXT_LENGTH} characters.` });
    return;
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "A valid email address is required." });
    return;
  }

  if (!ALLOWED_CURRENCIES.has(currency)) {
    res.status(400).json({ error: "Unsupported currency. Please select INR, USD, EUR, or GBP." });
    return;
  }

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0 || amount > MAX_DONATION_AMOUNT) {
    res.status(400).json({ error: `Amount must be a positive number up to ${MAX_DONATION_AMOUNT}.` });
    return;
  }

  if (message && message.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({ error: `Message cannot exceed ${MAX_MESSAGE_LENGTH} characters.` });
    return;
  }

  queueDonationNotification({
    name,
    email,
    amount,
    currency,
    message,
  });

  res.status(201).json({
    id: crypto.randomUUID(),
    message: `Thank you, ${name}! Your pledge of ${currency} ${amount} has been recorded. We will reach out to confirm your contribution.`,
    name,
    amount,
  });
});

router.post("/contact", async (req, res): Promise<void> => {
  // Honeypot trap: silently accept bot submissions without sending emails
  if (typeof req.body?.website === "string" && req.body.website.trim().length > 0) {
    res.status(201).json({
      id: crypto.randomUUID(),
      message: "Thank you for reaching out. We have received your inquiry.",
    });
    return;
  }

  const parsed = SubmitContactBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please check your contact form fields and try again." });
    return;
  }

  const name = sanitizeSingleLineText(parsed.data.name);
  const email = sanitizeEmail(parsed.data.email);
  const subject = sanitizeSingleLineText(parsed.data.subject);
  const message = sanitizeText(parsed.data.message);
  const type = sanitizeSingleLineText(parsed.data.type);

  if (!name || name.length > MAX_TEXT_LENGTH) {
    res.status(400).json({ error: `Name must be between 1 and ${MAX_TEXT_LENGTH} characters.` });
    return;
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "A valid email address is required." });
    return;
  }

  if (!subject || subject.length > MAX_SUBJECT_LENGTH) {
    res.status(400).json({ error: `Subject must be between 1 and ${MAX_SUBJECT_LENGTH} characters.` });
    return;
  }

  if (!message || message.length > MAX_MESSAGE_LENGTH) {
    res.status(400).json({ error: `Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.` });
    return;
  }

  queueContactNotification({
    name,
    email,
    subject,
    message,
    type,
  });

  res.status(201).json({
    id: crypto.randomUUID(),
    message: `Thank you for reaching out, ${name}. We have received your inquiry and will respond within 2-3 business days.`,
  });
});

export default router;
