import { Router, type IRouter } from "express";
import healthRouter from "./health";
import membersRouter from "./members";
import paymentsRouter from "./payments";
import receiptsRouter from "./receipts";
import notificationsRouter from "./notifications";
import statsRouter from "./stats";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(membersRouter);
router.use(paymentsRouter);
router.use(receiptsRouter);
router.use(notificationsRouter);
router.use(statsRouter);
router.use(adminRouter);

export default router;
