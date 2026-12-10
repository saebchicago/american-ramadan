import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import cardsRouter from "./cards";
import interactionsRouter from "./interactions";
import directoryRouter from "./directory";
import hostRouter from "./host";
import nearbyRouter from "./nearby";
import pinSuggestionsRouter from "./pin-suggestions";
import adminPinSuggestionsRouter from "./admin-pin-suggestions";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(cardsRouter);
router.use(interactionsRouter);
router.use(directoryRouter);
router.use(hostRouter);
router.use(nearbyRouter);
router.use(pinSuggestionsRouter);
router.use(adminPinSuggestionsRouter);

export default router;
