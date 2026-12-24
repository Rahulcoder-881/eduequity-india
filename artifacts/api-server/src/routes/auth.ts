import { Router, type IRouter, type Request, type Response } from "express";
import crypto from "node:crypto";
import { sanitizeSingleLineText, sanitizeEmail } from "../lib/sanitize";

const router: IRouter = Router();

type UserRole = "student" | "educator" | "researcher" | "donor" | "advocate";
type DemoAccountType = "researcher" | "educator" | "student";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: Buffer;
  salt: string;
  role: UserRole;
  organization?: string;
  createdAt: string;
}

interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization?: string;
}

interface SessionRecord {
  userId: string;
  expiresAt: number;
}

const isProduction = process.env.NODE_ENV === "production";
const demoAccountsEnabled =
  !isProduction || process.env.ENABLE_DEMO_ACCOUNTS === "true";

const SESSION_COOKIE_NAME = "eduequity_session";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_TOKEN_REGEX = /^[a-f0-9]{64}$/;
const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = { N: 16384, r: 8, p: 1 };
const MAX_USERS = 10_000;
const MAX_SESSIONS = 10_000;
const SESSION_CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

// In-memory user and session stores (session tokens are stored as SHA-256 digests)
const usersByEmail = new Map<string, UserRecord>();
const usersById = new Map<string, UserRecord>();
const sessionsByTokenHash = new Map<string, SessionRecord>();

const DUMMY_SALT = crypto.randomBytes(16).toString("hex");
const DUMMY_HASH = crypto.scryptSync("dummy-timing-guard", DUMMY_SALT, SCRYPT_KEYLEN, SCRYPT_OPTIONS);

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function hashPassword(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

function verifyHashConstantTime(computed: Buffer, expected: Buffer): boolean {
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organization: user.organization,
  };
}

function pruneExpiredSessions(now = Date.now()): void {
  for (const [tokenHash, session] of sessionsByTokenHash.entries()) {
    if (session.expiresAt < now) {
      sessionsByTokenHash.delete(tokenHash);
    }
  }
}

const cleanupTimer = setInterval(() => {
  pruneExpiredSessions();
}, SESSION_CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

function createSession(userId: string): string {
  const now = Date.now();
  if (sessionsByTokenHash.size >= MAX_SESSIONS) {
    pruneExpiredSessions(now);
    if (sessionsByTokenHash.size >= MAX_SESSIONS) {
      const oldestKey = sessionsByTokenHash.keys().next().value;
      if (oldestKey) sessionsByTokenHash.delete(oldestKey);
    }
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  sessionsByTokenHash.set(tokenHash, {
    userId,
    expiresAt: now + TOKEN_EXPIRY_MS,
  });
  return rawToken;
}

function setSessionCookie(res: Response, rawToken: string): void {
  res.cookie(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: TOKEN_EXPIRY_MS,
  });
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
  });
}

function extractRawToken(req: Request): string | null {
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === "string" && HEX_TOKEN_REGEX.test(cookieToken)) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7).trim();
    if (HEX_TOKEN_REGEX.test(token)) {
      return token;
    }
  }

  return null;
}

function registerUserSync(
  name: string,
  email: string,
  password: string,
  role: UserRole,
  organization?: string,
): UserRecord {
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_OPTIONS);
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
  usersById.set(user.id, user);
  return user;
}

async function registerUser(
  name: string,
  email: string,
  password: string,
  role: UserRole,
  organization?: string,
): Promise<UserRecord> {
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = await hashPassword(password, salt);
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
  usersById.set(user.id, user);
  return user;
}

// Demo profiles are only seeded in non-production or when explicitly enabled
const demoUsers = new Map<DemoAccountType, UserRecord>();
if (demoAccountsEnabled) {
  const demoSeedSecret = crypto.randomBytes(32).toString("hex");
  demoUsers.set(
    "researcher",
    registerUserSync(
      "Dr. Ananya Roy",
      "researcher@eduequity.org",
      demoSeedSecret,
      "researcher",
      "Centre for Policy Research, New Delhi",
    ),
  );
  demoUsers.set(
    "educator",
    registerUserSync(
      "Prof. Rajesh Kumar",
      "educator@eduequity.org",
      demoSeedSecret,
      "educator",
      "Government Model Secondary School, Ranchi",
    ),
  );
  demoUsers.set(
    "student",
    registerUserSync(
      "Priya Sharma",
      "student@eduequity.org",
      demoSeedSecret,
      "student",
      "Delhi University",
    ),
  );
}

// POST /api/auth/login
router.post("/auth/login", async (req: Request, res: Response): Promise<void> => {
  const rawEmail = typeof req.body?.email === "string" ? req.body.email : "";
  const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";

  const email = sanitizeEmail(rawEmail);
  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  if (!rawPassword || rawPassword.length < 6 || rawPassword.length > 128) {
    res.status(400).json({ error: "Please enter a valid password." });
    return;
  }

  const user = usersByEmail.get(email);
  const computedHash = await hashPassword(rawPassword, user ? user.salt : DUMMY_SALT);
  const passwordValid = verifyHashConstantTime(
    computedHash,
    user ? user.passwordHash : DUMMY_HASH,
  );

  if (!user || !passwordValid) {
    res.status(401).json({ error: "Invalid email or password." });
    return;
  }

  const rawToken = createSession(user.id);
  setSessionCookie(res, rawToken);

  res.json({ user: toPublicUser(user) });
});

// POST /api/auth/demo (enabled only in dev or when ENABLE_DEMO_ACCOUNTS=true)
router.post("/auth/demo", (req: Request, res: Response): void => {
  if (!demoAccountsEnabled) {
    res.status(403).json({ error: "Demo accounts are disabled in production." });
    return;
  }

  const rawType = typeof req.body?.type === "string" ? req.body.type : "";
  if (rawType !== "researcher" && rawType !== "educator" && rawType !== "student") {
    res.status(400).json({ error: "Invalid demo profile type." });
    return;
  }

  const user = demoUsers.get(rawType);
  if (!user) {
    res.status(404).json({ error: "Demo profile unavailable." });
    return;
  }

  const rawToken = createSession(user.id);
  setSessionCookie(res, rawToken);

  res.json({ user: toPublicUser(user) });
});

// POST /api/auth/register
router.post("/auth/register", async (req: Request, res: Response): Promise<void> => {
  const rawName = typeof req.body?.name === "string" ? req.body.name : "";
  const rawEmail = typeof req.body?.email === "string" ? req.body.email : "";
  const rawPassword = typeof req.body?.password === "string" ? req.body.password : "";
  const rawRole = typeof req.body?.role === "string" ? req.body.role : "advocate";
  const rawOrganization = typeof req.body?.organization === "string" ? req.body.organization : "";

  const name = sanitizeSingleLineText(rawName);
  const email = sanitizeEmail(rawEmail);
  const organization = sanitizeSingleLineText(rawOrganization);

  if (!name || name.length < 2 || name.length > 100) {
    res.status(400).json({ error: "Name must be between 2 and 100 characters." });
    return;
  }

  if (!email || !EMAIL_REGEX.test(email) || email.length > 254) {
    res.status(400).json({ error: "Please enter a valid email address." });
    return;
  }

  if (
    !rawPassword ||
    rawPassword.length < 8 ||
    rawPassword.length > 128 ||
    !/[A-Za-z]/.test(rawPassword) ||
    !/[0-9]/.test(rawPassword)
  ) {
    res.status(400).json({
      error: "Password must be 8–128 characters and include at least one letter and one number.",
    });
    return;
  }

  if (organization.length > 150) {
    res.status(400).json({ error: "Organization name cannot exceed 150 characters." });
    return;
  }

  const validRoles: UserRole[] = ["student", "educator", "researcher", "donor", "advocate"];
  const role = validRoles.includes(rawRole as UserRole) ? (rawRole as UserRole) : "advocate";

  if (usersByEmail.has(email)) {
    res.status(409).json({ error: "An account with this email address already exists." });
    return;
  }

  if (usersByEmail.size >= MAX_USERS) {
    res.status(503).json({ error: "Registration limit reached. Please try again later." });
    return;
  }

  const user = await registerUser(name, email, rawPassword, role, organization || undefined);

  const rawToken = createSession(user.id);
  setSessionCookie(res, rawToken);

  res.status(201).json({ user: toPublicUser(user) });
});

// GET /api/auth/me
router.get("/auth/me", (req: Request, res: Response): void => {
  const rawToken = extractRawToken(req);
  if (!rawToken) {
    res.status(401).json({ error: "Unauthorized: No active session." });
    return;
  }

  const tokenHash = hashToken(rawToken);
  const session = sessionsByTokenHash.get(tokenHash);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessionsByTokenHash.delete(tokenHash);
    clearSessionCookie(res);
    res.status(401).json({ error: "Session expired or invalid." });
    return;
  }

  const foundUser = usersById.get(session.userId);
  if (!foundUser) {
    sessionsByTokenHash.delete(tokenHash);
    clearSessionCookie(res);
    res.status(401).json({ error: "Session expired or invalid." });
    return;
  }

  res.json({ user: toPublicUser(foundUser) });
});

// POST /api/auth/logout
router.post("/auth/logout", (req: Request, res: Response): void => {
  const rawToken = extractRawToken(req);
  if (rawToken) {
    sessionsByTokenHash.delete(hashToken(rawToken));
  }
  clearSessionCookie(res);
  res.json({ message: "Successfully logged out." });
});

export default router;
