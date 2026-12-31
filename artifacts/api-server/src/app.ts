import express, { type Express, type Request, type Response, type NextFunction } from "express";
import compression from "compression";
import cookieParser from "cookie-parser";
import cors, { type CorsOptions } from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { authLimiter, globalLimiter, submissionLimiter } from "./middleware/rate-limit";

const app: Express = express();
const isProduction = process.env.NODE_ENV === "production";

app.disable("x-powered-by");

// Only trust proxy headers when explicitly configured (or 1 hop on Vercel's edge proxy)
const rawTrustProxy = process.env.TRUST_PROXY?.trim();
if (rawTrustProxy) {
  if (rawTrustProxy === "true") {
    app.set("trust proxy", true);
  } else if (/^\d+$/.test(rawTrustProxy)) {
    app.set("trust proxy", Number(rawTrustProxy));
  }
} else if (process.env.VERCEL === "1") {
  app.set("trust proxy", 1);
}

const DEFAULT_DEV_ORIGINS = [
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const configuredOrigins = (process.env.CORS_ORIGIN ?? "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const allowedOrigins = new Set(
  configuredOrigins.length > 0
    ? configuredOrigins
    : isProduction
      ? []
      : DEFAULT_DEV_ORIGINS,
);

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // Allow same-origin / non-browser requests without an Origin header
    if (!origin) {
      callback(null, true);
      return;
    }
    if (allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
};

app.use(compression());
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        upgradeInsecureRequests: isProduction ? [] : null,
      },
    },
    crossOriginResourcePolicy: {
      policy: configuredOrigins.length > 0 ? "cross-origin" : "same-site",
    },
    hsts: isProduction
      ? { maxAge: 31_536_000, includeSubDomains: true, preload: true }
      : false,
    frameguard: { action: "deny" },
    referrerPolicy: { policy: "strict-origin-when-cross-origin" },
    xContentTypeOptions: true,
  }),
);

// Restrict browser hardware/sensor features
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors(corsOptions));
app.use(cookieParser());

// Defense-in-depth CSRF check for state-changing requests
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
app.use("/api", (req: Request, res: Response, next: NextFunction) => {
  if (!STATE_CHANGING_METHODS.has(req.method)) {
    next();
    return;
  }

  const secFetchSite = req.headers["sec-fetch-site"];
  if (typeof secFetchSite === "string" && secFetchSite === "cross-site") {
    res.status(403).json({ error: "Cross-site state-changing request rejected." });
    return;
  }

  const origin = req.headers.origin;
  if (typeof origin === "string" && origin.length > 0) {
    const requestHost = req.headers.host;
    let sameHost = false;
    if (requestHost) {
      try {
        sameHost = new URL(origin).host === requestHost;
      } catch {
        sameHost = false;
      }
    }
    if (!sameHost && !allowedOrigins.has(origin)) {
      res.status(403).json({ error: "Invalid request origin." });
      return;
    }
  }

  next();
});

// Guard against oversized payload attacks with explicit body limits
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "100kb" }));

// Never cache authentication responses
app.use("/api/auth", (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  next();
});

app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use("/api/auth/demo", authLimiter);
app.use("/api/donate", submissionLimiter);
app.use("/api/contact", submissionLimiter);
app.use("/api", globalLimiter, router);

// Consistent JSON 404 handler for unknown API routes
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Centralized error handler to avoid leaking server stack traces
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const errObj = err as { statusCode?: number; status?: number; type?: string; expose?: boolean; message?: string };
  let status =
    typeof errObj?.statusCode === "number"
      ? errObj.statusCode
      : typeof errObj?.status === "number"
        ? errObj.status
        : 500;

  if (errObj?.type === "entity.too.large") {
    status = 413;
  }

  if (status >= 500) {
    logger.error({ err }, "Unhandled request error");
  }
  if (res.headersSent) return;

  const message =
    status === 413
      ? "Request payload is too large"
      : status === 400
        ? "Invalid request format or body"
        : errObj?.expose && status < 500 && errObj.message
          ? errObj.message
          : "Internal server error";

  res.status(status).json({ error: message });
});

export default app;
