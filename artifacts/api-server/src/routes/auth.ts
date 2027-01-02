import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import crypto from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { getDb, users as usersTable, sessions as sessionsTable } from "@workspace/db";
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
const hasDatabase = () => Boolean(process.env.DATABASE_URL?.trim());

const SESSION_COOKIE_NAME = "eduequity_session";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_TOKEN_REGEX = /^[a-f0-9]{64}$/;
const TOKEN_EXPIRY_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const SCRYPT_KEYLEN = 64;
const SCRYPT_OPTIONS: crypto.ScryptOptions = { N: 16384, r: 8, p: 1 };
const MAX_USERS = 10_000;
const MAX_SESSIONS = 10_000;
const SESSION_CLEANUP_INTERVAL_MS = 15 * 60 * 1000;

// In-memory fallback stores (used only when DATABASE_URL is not set, e.g. unit tests)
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

function mapDbUser(row: typeof usersTable.$inferSelect): UserRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: Buffer.from(row.passwordHash, "hex"),
    salt: row.salt,
    role: row.role as UserRole,
    organization: row.organization ?? undefined,
    createdAt: row.createdAt.toISOString(),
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
  if (hasDatabase()) {
    void getDb()
      .delete(sessionsTable)
      .where(lt(sessionsTable.expiresAt, new Date()))
      .catch(() => {});
  }
}, SESSION_CLEANUP_INTERVAL_MS);
cleanupTimer.unref();

async function createSession(userId: string): Promise<string> {
  const now = Date.now();
  const expiresAt = now + TOKEN_EXPIRY_MS;
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);

  if (hasDatabase()) {
    await getDb().insert(sessionsTable).values({
      tokenHash,
      userId,
      expiresAt: new Date(expiresAt),
    });
    return rawToken;
  }

  if (sessionsByTokenHash.size >= MAX_SESSIONS) {
    pruneExpiredSessions(now);
    if (sessionsByTokenHash.size >= MAX_SESSIONS) {
      const oldestKey = sessionsByTokenHash.keys().next().value;
      if (oldestKey) sessionsByTokenHash.delete(oldestKey);
    }
  }
  sessionsByTokenHash.set(tokenHash, { userId, expiresAt });
  return rawToken;
}

async function findUserByEmail(email: string): Promise<UserRecord | undefined> {
  if (hasDatabase()) {
    const [row] = await getDb()
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    return row ? mapDbUser(row) : undefined;
  }
  return usersByEmail.get(email);
}

async function getSessionUser(tokenHash: string): Promise<UserRecord | null> {
  if (hasDatabase()) {
    const rows = await getDb()
      .select({ user: usersTable })
      .from(sessionsTable)
      .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
      .where(
        and(
          eq(sessionsTable.tokenHash, tokenHash),
          gt(sessionsTable.expiresAt, new Date()),
        ),
      )
      .limit(1);
    return rows[0]?.user ? mapDbUser(rows[0].user) : null;
  }

  const session = sessionsByTokenHash.get(tokenHash);
  if (!session || session.expiresAt < Date.now()) {
    if (session) sessionsByTokenHash.delete(tokenHash);
    return null;
  }
  const foundUser = usersById.get(session.userId);
  if (!foundUser) {
    sessionsByTokenHash.delete(tokenHash);
    return null;
  }
  return foundUser;
}

async function deleteSession(tokenHash: string): Promise<void> {
  if (hasDatabase()) {
    await getDb().delete(sessionsTable).where(eq(sessionsTable.tokenHash, tokenHash));
    return;
  }
  sessionsByTokenHash.delete(tokenHash);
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

async function createUser(
  name: string,
  email: string,
  password: string,
  role: UserRole,
  organization?: string,
): Promise<UserRecord> {
  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = await hashPassword(password, salt);
  const normalizedEmail = sanitizeEmail(email);
  const id = crypto.randomUUID();
  const createdAt = new Date();

  if (hasDatabase()) {
    await getDb().insert(usersTable).values({
      id,
      name,
      email: normalizedEmail,
      passwordHash: passwordHash.toString("hex"),
      salt,
      role,
      organization: organization ?? null,
      createdAt,
    });
    return {
      id,
      name,
      email: normalizedEmail,
      passwordHash,
      salt,
      role,
      organization,
      createdAt: createdAt.toISOString(),
    };
  }

  const user: UserRecord = {
    id,
    name,
    email: normalizedEmail,
    passwordHash,
    salt,
    role,
    organization,
    createdAt: createdAt.toISOString(),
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
router.post("/auth/login", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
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

    const user = await findUserByEmail(email);
    const computedHash = await hashPassword(rawPassword, user ? user.salt : DUMMY_SALT);
    const passwordValid = verifyHashConstantTime(
      computedHash,
      user ? user.passwordHash : DUMMY_HASH,
    );

    if (!user || !passwordValid) {
      res.status(401).json({ error: "Invalid email or password." });
      return;
    }

    const rawToken = await createSession(user.id);
    setSessionCookie(res, rawToken);

    res.json({ user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/demo (enabled only in dev or when ENABLE_DEMO_ACCOUNTS=true)
router.post("/auth/demo", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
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

    // Ensure demo user exists in Postgres if DB is active
    if (hasDatabase()) {
      await getDb()
        .insert(usersTable)
        .values({
          id: user.id,
          name: user.name,
          email: user.email,
          passwordHash: user.passwordHash.toString("hex"),
          salt: user.salt,
          role: user.role,
          organization: user.organization ?? null,
          createdAt: new Date(user.createdAt),
        })
        .onConflictDoNothing({ target: usersTable.email });
    }

    const existing = hasDatabase() ? await findUserByEmail(user.email) : user;
    const targetUser = existing ?? user;
    const rawToken = await createSession(targetUser.id);
    setSessionCookie(res, rawToken);

    res.json({ user: toPublicUser(targetUser) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register
router.post("/auth/register", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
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

    const existing = await findUserByEmail(email);
    if (existing) {
      res.status(409).json({ error: "An account with this email address already exists." });
      return;
    }

    if (!hasDatabase() && usersByEmail.size >= MAX_USERS) {
      res.status(503).json({ error: "Registration limit reached. Please try again later." });
      return;
    }

    let user: UserRecord;
    try {
      user = await createUser(name, email, rawPassword, role, organization || undefined);
    } catch (err) {
      const pgCode = (err as { code?: string; cause?: { code?: string } })?.code ?? (err as { cause?: { code?: string } })?.cause?.code;
      if (pgCode === "23505") {
        res.status(409).json({ error: "An account with this email address already exists." });
        return;
      }
      throw err;
    }

    const rawToken = await createSession(user.id);
    setSessionCookie(res, rawToken);

    res.status(201).json({ user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get("/auth/me", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawToken = extractRawToken(req);
    if (!rawToken) {
      res.status(401).json({ error: "Unauthorized: No active session." });
      return;
    }

    const foundUser = await getSessionUser(hashToken(rawToken));
    if (!foundUser) {
      clearSessionCookie(res);
      res.status(401).json({ error: "Session expired or invalid." });
      return;
    }

    res.json({ user: toPublicUser(foundUser) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post("/auth/logout", async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rawToken = extractRawToken(req);
    if (rawToken) {
      await deleteSession(hashToken(rawToken));
    }
    clearSessionCookie(res);
    res.json({ message: "Successfully logged out." });
  } catch (err) {
    next(err);
  }
});

export default router;
