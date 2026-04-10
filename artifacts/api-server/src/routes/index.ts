import { Router, type IRouter } from "express";
import healthRouter from "./health";
import interviewsRouter from "./interviews";
import answersRouter from "./answers";
import analyticsRouter from "./analytics";

const router: IRouter = Router();

router.use(healthRouter);
router.use(interviewsRouter);
router.use(answersRouter);
router.use(analyticsRouter);

export default router;
