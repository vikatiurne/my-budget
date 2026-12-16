import { NextFunction, Request, Response } from "express";
import travelCostService from "../services/travelcost-servise";
import travelShareService, {
  CreateTravelSharePayload,
  GuestExpensePayload,
} from "../services/travel-share-service";
import userService from "../services/user-service";
import {
  notifyGuests,
  notifyOwner,
  subscribeGuestTravelEvents,
  subscribeTravelEvents,
  TravelExpenseAddedEvent,
} from "../events/travel-events";

const getString = (value: unknown): string =>
  typeof value === "string" ? value.trim() : "";

interface GuestIdentity {
  guestId: string;
  guestName: string;
}

const resolveGuestIdentity = async (
  req: Request,
  res: Response
): Promise<GuestIdentity> => {
  const authUserId =
    typeof res.locals.userId === "string" ? res.locals.userId : "";
  const guestId = authUserId || getString(req.get("x-guest-id"));

  if (!authUserId) {
    return { guestId, guestName: "Гість" };
  }

  const user = await userService.getUserById(authUserId);
  return { guestId, guestName: user?.name || "Гість" };
};

const setGuestVisibility = async (
  req: Request,
  res: Response,
  next: NextFunction,
  published: boolean
): Promise<Response | void> => {
  try {
    const { guestId, guestName } = await resolveGuestIdentity(req, res);
    const result = await travelShareService.setGuestExpensesPublished(
      req.params.token,
      guestId,
      published
    );

    if (result.events.length > 0) {
      notifyOwner(
        result.travel._id,
        published ? "draft_published" : "draft_hidden",
        {
          travelId: result.travel._id,
          guestName,
          timestamp: new Date().toISOString(),
        }
      );
    }

    res.status(200).json(result.travel);
  } catch (error) {
    next(error);
  }
};

class TravelShareController {
  createShareLink = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const result = await travelShareService.createShareLink(
        req.params.id,
        res.locals.userId,
        req.body as CreateTravelSharePayload
      );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  revokeShareLink = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const result = await travelShareService.revokeShareLink(
        req.params.id,
        res.locals.userId,
        req.params.token
      );
      notifyGuests(
        req.params.id,
        "share_revoked",
        {
          travelId: req.params.id,
          token: req.params.token,
          reason: "revoked",
          timestamp: new Date().toISOString(),
        },
        req.params.token
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  };

  getSharedTravel = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { guestId } = await resolveGuestIdentity(req, res);
      const travel = await travelShareService.getSharedTravel(
        req.params.token,
        guestId
      );
      res.status(200).json(travel);
    } catch (error) {
      next(error);
    }
  };

  addGuestExpense = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { guestId, guestName } = await resolveGuestIdentity(req, res);

      const result = await travelShareService.addGuestExpense(
        req.params.token,
        guestId,
        guestName,
        req.body as GuestExpensePayload
      );

      const event: TravelExpenseAddedEvent = {
        expenseId: result.expense.id,
        title: result.expense.title,
        amount: result.expense.amount,
        currency: result.expense.currency,
        guestName: result.expense.guest_name || guestName,
        timestamp: new Date().toISOString(),
      };
      notifyOwner(result.travel._id, "expense_added", event);

      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  };

  deleteGuestExpense = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    try {
      const { guestId, guestName } = await resolveGuestIdentity(req, res);

      const travel = await travelShareService.deleteGuestExpense(
        req.params.token,
        guestId,
        req.params.expenseId
      );
      notifyOwner(travel._id, "expense_deleted", {
        expenseId: req.params.expenseId,
        guestName,
        timestamp: new Date().toISOString(),
      });

      res.status(200).json(travel);
    } catch (error) {
      next(error);
    }
  };

  publishGuestExpenses = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> =>
    setGuestVisibility(req, res, next, true);

  hideGuestExpenses = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> =>
    setGuestVisibility(req, res, next, false);

  updateGuestVisibility = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<Response | void> => {
    const published = Boolean(
      (req.body as { published?: unknown } | undefined)?.published
    );
    return setGuestVisibility(req, res, next, published);
  };

  streamEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const travel = await travelCostService.getCalculationById(
        req.params.id,
        res.locals.userId
      );
      if (!travel) {
        res.status(404).json({ message: "Подорож не знайдена" });
        return;
      }

      res.status(200);
      res.set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders();
      res.write("retry: 5000\n\n");

      const travelId = String(travel._id);
      const unsubscribe = subscribeTravelEvents(travelId, res);
      const heartbeat = setInterval(() => {
        res.write(": ping\n\n");
      }, 25000);

      req.on("close", () => {
        clearInterval(heartbeat);
        unsubscribe();
        res.end();
      });
    } catch (error) {
      next(error);
    }
  };

  streamGuestEvents = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { token } = req.params;
      const link = await travelShareService.getSharedLinkInfo(token);

      res.status(200);
      res.set({
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      });
      res.flushHeaders();
      res.write("retry: 5000\n\n");

      const unsubscribe = subscribeGuestTravelEvents(
        link.travelId,
        token,
        res
      );
      let heartbeat: ReturnType<typeof setInterval> | undefined;
      let expiryCheck: ReturnType<typeof setInterval> | undefined;
      let closed = false;

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (heartbeat) clearInterval(heartbeat);
        if (expiryCheck) clearInterval(expiryCheck);
        unsubscribe();
        if (!res.writableEnded) res.end();
      };

      heartbeat = setInterval(() => {
        if (!res.writableEnded) res.write(": ping\n\n");
      }, 25000);

      expiryCheck = setInterval(() => {
        void travelShareService.getSharedLinkInfo(token).catch(() => {
          if (closed) return;
          res.write(
            `event: share_revoked\ndata: ${JSON.stringify({
              travelId: link.travelId,
              reason: "expired",
              timestamp: new Date().toISOString(),
            })}\n\n`
          );
          cleanup();
        });
      }, 30000);

      req.on("close", cleanup);
    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "status" in error &&
        (error as { status?: unknown }).status === 404
      ) {
        res.status(404).json({ message: "Посилання недійсне" });
        return;
      }
      next(error);
    }
  };
}

export default new TravelShareController();
