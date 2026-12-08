import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import cardsRouter from "./cards";
import interactionsRouter from "./interactions";
import directoryRouter from "./directory";
import hostRouter from "./host";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(cardsRouter);
router.use(interactionsRouter);
router.use(directoryRouter);
router.use(hostRouter);

export default router;
