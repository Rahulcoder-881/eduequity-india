import { Router, type IRouter } from "express";
import { SubmitDonationBody, SubmitContactBody } from "@workspace/api-zod";
import { sanitizeText, sanitizeEmail } from "../lib/sanitize";
import {
  queueContactNotification,
  queueDonationNotification,
} from "../lib/email";

const router: IRouter = Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TEXT_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 5000;
const MAX_DONATION_AMOUNT = 10_000_000;

router.post("/donate", async (req, res): Promise<void> => {
  const parsed = SubmitDonationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const name = sanitizeText(parsed.data.name);
  const email = sanitizeEmail(parsed.data.email);
  const { amount } = parsed.data;
  const currency = sanitizeText(parsed.data.currency);
  const message = parsed.data.message
    ? sanitizeText(parsed.data.message)
    : undefined;

  // Strict input boundary validations
  if (!name || name.length > MAX_TEXT_LENGTH) {
    res.status(400).json({ error: "Name must be between 1 and 100 characters." });
    return;
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "A valid email address is required." });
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
  const parsed = SubmitContactBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const name = sanitizeText(parsed.data.name);
  const email = sanitizeEmail(parsed.data.email);
  const subject = sanitizeText(parsed.data.subject);
  const message = sanitizeText(parsed.data.message);
  const type = sanitizeText(parsed.data.type);

  // Strict input boundary validations
  if (!name || name.length > MAX_TEXT_LENGTH) {
    res.status(400).json({ error: "Name must be between 1 and 100 characters." });
    return;
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "A valid email address is required." });
    return;
  }

  if (!subject || subject.length > 200) {
    res.status(400).json({ error: "Subject must be between 1 and 200 characters." });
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
