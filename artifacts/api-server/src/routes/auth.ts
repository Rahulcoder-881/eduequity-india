import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "node:crypto";
import { sanitizeText, sanitizeEmail } from "../lib/sanitize";

const router: IRouter = Router();

type UserRole = "student" | "educator" | "researcher" | "donor" | "advocate";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  role: UserRole;
  organization?: string;
  createdAt: string;
}

// In-memory user store initialized with pre-seeded demo users
const usersByEmail = new Map<string, UserRecord>();
const sessionsByToken = new Map<string, { userId: string; expiresAt: number }>();

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function registerUser(name: string, email: string, password: string, role: UserRole, organization?: string): UserRecord {
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, salt);
  const user: UserRecord = {
    id: crypto.randomUUID(),
    name,
    email: sanitizeEmail(email),
    passwordHash,
    salt,
    role,
    organization,
    createdAt: new Date().toISOString(),
  };
  usersByEmail.set(user.email, user);
  return user;
}

// Pre-seed demo users
registerUser(
  "Dr. Ananya Roy",
  "researcher@eduequity.org",
  "equity2026",
  "researcher",
  "Centre for Policy Research, New Delhi"
);

registerUser(
  "Prof. Rajesh Kumar",
  "educator@eduequity.org",
  "equity2026",
  "educator",
  "Government Model Secondary School, Ranchi"
);

registerUser(
  "Priya Sharma",
  "student@eduequity.org",
  "equity2026",
  "student",
  "Delhi University"
);

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
}

// POST /api/auth/login
router.post("/auth/login", (req: Request, res: Response): void => {
  const rawEmail = typeof req.body?.email === "string" ? req.body.email : "";
  const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";

  const email = sanitizeEmail(rawEmail);
  if (!email || !EMAIL_REGEX.test(email)) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  if (!rawPassword || rawPassword.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters long." });
    return;
  }

  const user = usersByEmail.get(email);
  if (!user) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const computedHash = hashPassword(rawPassword, user.salt);
  if (computedHash !== user.passwordHash) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  // Create session
  const token = crypto.randomBytes(32).toString("hex");
  sessionsByToken.set(token, {
    userId: user.id,
    expiresAt: Date.now() + TOKEN_EXPIRY_MS,
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organization: user.organization,
    },
  });
});

// POST /api/auth/register
router.post("/auth/register", (req: Request, res: Response): void => {
  const rawName = typeof req.body?.name === "string" ? req.body.name : "";
  const rawEmail = typeof req.body?.email === "string" ? req.body.email : "";
  const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
  const rawRole = typeof req.body?.role === "string" ? req.body.role : "advocate";
  const rawOrganization = typeof req.body?.organization === "string" ? req.body.organization : "";

  const name = sanitizeText(rawName);
  const email = sanitizeEmail(rawEmail);
  const organization = sanitizeText(rawOrganization);

  if (!name || name.length < 2 || name.length > 100) {
    res.status(400).json({ error: "Name must be between 2 and 100 characters." });
    return;
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  if (!rawPassword || rawPassword.length < 6 || rawPassword.length > 128) {
    res.status(400).json({ error: "Password must be between 6 and 128 characters." });
    return;
  }

  const validRoles: UserRole[] = ["student", "educator", "researcher", "donor", "advocate"];
  const role = validRoles.includes(rawRole as UserRole) ? (rawRole as UserRole) : "advocate";

  if (usersByEmail.has(email)) {
    res.status(409).json({ error: "An account with this email address already exists." });
    return;
  }

  const user = registerUser(name, email, rawPassword, role, organization || undefined);

  // Auto-login upon registration
  const token = crypto.randomBytes(32).toString("hex");
  sessionsByToken.set(token, {
    userId: user.id,
    expiresAt: Date.now() + TOKEN_EXPIRY_MS,
  });

  res.status(201).json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organization: user.organization,
    },
  });
});

// GET /api/auth/me
router.get("/auth/me", (req: Request, res: Response): void => {
  const token = getBearerToken(req);
  if (!token) {
    res.status(401).json({ error: "Unauthorized: No token provided." });
    return;
  }

  const session = sessionsByToken.get(token);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessionsByToken.delete(token);
    res.status(401).json({ error: "Session expired or invalid." });
    return;
  }

  let foundUser: UserRecord | undefined;
  for (const user of usersByEmail.values()) {
    if (user.id === session.userId) {
      foundUser = user;
      break;
    }
  }

  if (!foundUser) {
    res.status(404).json({ error: "User not found." });
    return;
  }

  res.json({
    user: {
      id: foundUser.id,
      name: foundUser.name,
      email: foundUser.email,
      role: foundUser.role,
      organization: foundUser.organization,
    },
  });
});

// POST /api/auth/logout
router.post("/auth/logout", (req: Request, res: Response): void => {
  const token = getBearerToken(req);
  if (token) {
    sessionsByToken.delete(token);
  }
  res.json({ message: "Successfully logged out." });
});

export default router;
