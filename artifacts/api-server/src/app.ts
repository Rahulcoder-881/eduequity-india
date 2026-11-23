import express, { type Express, type Request, type Response, type NextFunction } from "express";
import compression from "compression";
import cors from "cors";
import helmet from "helmet";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { globalLimiter, submissionLimiter } from "./middleware/rate-limit";

const app: Express = express();

app.disable("x-powered-by");

app.use(compression());
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    crossOriginResourcePolicy: { policy: "cross-origin" },
    xContentTypeOptions: true,
  }),
);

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

app.use(cors());

// Guard against oversized payload attacks with explicit body limits
app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "100kb" }));

app.use("/api/donate", submissionLimiter);
app.use("/api/contact", submissionLimiter);
app.use("/api", globalLimiter, router);

// Consistent JSON 404 handler for unknown API routes
app.use("/api", (_req: Request, res: Response) => {
  res.status(404).json({ error: "API endpoint not found" });
});

// Centralized error handler to avoid leaking server stack traces
app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  const status = typeof err?.statusCode === "number" ? err.statusCode : typeof err?.status === "number" ? err.status : 500;
  if (status >= 500) {
    logger.error({ err }, "Unhandled request error");
  }
  if (res.headersSent) return;
  res.status(status).json({
    error: err?.expose ? err.message : status === 400 ? "Invalid request format or body" : "Internal server error",
  });
});

export default app;
