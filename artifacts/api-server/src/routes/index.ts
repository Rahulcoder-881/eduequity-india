import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import healthRouter from "./health";
import statsRouter from "./stats";
import barriersRouter from "./barriers";
import interventionsRouter from "./interventions";
import caseStudiesRouter from "./case-studies";
import fundingRouter from "./funding";
import donateRouter from "./donate";
import stateStatsRouter from "./state-stats";
import institutionsRouter from "./institutions";
import examsRouter from "./exams";
import authRouter from "./auth";
import researchRouter from "./research";

const router: IRouter = Router();

function staticCache(maxAgeSeconds: number, sMaxAgeSeconds = maxAgeSeconds) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method === "GET" || req.method === "HEAD") {
      res.set(
        "Cache-Control",
        `public, max-age=${maxAgeSeconds}, s-maxage=${sMaxAgeSeconds}, stale-while-revalidate=${sMaxAgeSeconds * 7}`,
      );
    }
    next();
  };
}

function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.setHeader("Pragma", "no-cache");
  next();
}

const ONE_HOUR = 3600;
const ONE_DAY = 86400;

// Non-cacheable endpoints mounted first so staticCache never leaks onto them
router.use(healthRouter);
router.use("/auth", noStore);
router.use(authRouter);
router.use("/donate", noStore);
router.use("/contact", noStore);
router.use(donateRouter);

// Public read-only reference datasets
router.use(staticCache(ONE_HOUR), statsRouter);
router.use(staticCache(ONE_DAY), stateStatsRouter);
router.use(staticCache(ONE_DAY), institutionsRouter);
router.use(staticCache(ONE_DAY), examsRouter);
router.use(staticCache(ONE_DAY), barriersRouter);
router.use(staticCache(ONE_DAY), interventionsRouter);
router.use(staticCache(ONE_DAY), caseStudiesRouter);
router.use(staticCache(ONE_DAY), fundingRouter);
router.use(staticCache(ONE_DAY), researchRouter);

export default router;
