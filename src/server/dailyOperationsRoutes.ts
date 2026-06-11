import { Router, Request, Response } from "express";
import { JsonDb } from "../db/jsonDb";
import { authenticateToken, requireAdmin } from "./authMiddleware";
import { DailyOperation, SubmissionStatus } from "../types";

const router = Router();

// Apply general authorization middleware
router.use(authenticateToken);

// Helper function to auto-fill calculations & "Cash Before"
const prepareOperationData = (
  driverId: string,
  dateStr: string,
  tenantId: string,
  rawPayload: any
): Omit<DailyOperation, "_id" | "createdAt" | "updatedAt"> => {
  // 1. Force fetch "Cash Before" from driver's last recorded cashInHand before this date.
  // This cannot be edited or passed through raw payload body.
  const cashBeforeVal = JsonDb.dailyOperations.getPreviousApprovedCashInHand(driverId, dateStr, tenantId);

  const uberPay = Math.max(0, Number(rawPayload.uberPay || 0));
  const offlinePay = Math.max(0, Number(rawPayload.offlinePay || 0));
  const totalIncome = uberPay + offlinePay;

  const fuel = Math.max(0, Number(rawPayload.fuel || 0));
  const otherExpenses = Math.max(0, Number(rawPayload.otherExpenses || 0));
  const totalExpenses = fuel + otherExpenses;

  const earnings = totalIncome - totalExpenses;

  const cashCollected = Math.max(0, Number(rawPayload.cashCollected || 0));
  const cashDeposit = Math.max(0, Number(rawPayload.cashDeposit || 0));
  const cashInHand = cashCollected - cashDeposit + cashBeforeVal;

  return {
    driverId,
    date: dateStr,
    income: {
      uberPay,
      offlinePay,
      totalIncome,
    },
    expenses: {
      fuel,
      otherExpenses,
      totalExpenses,
    },
    cash: {
      cashCollected,
      cashDeposit,
      cashBefore: cashBeforeVal,
      cashInHand,
    },
    earnings,
    status: (rawPayload.status as SubmissionStatus) || "Draft",
    notes: rawPayload.notes || "",
    tenantId,
    receipts: rawPayload.receipts || [],
  };
};

// GET /daily-operations (Paginated, Filterable by date range, driver, status)
router.get("/", (req: Request, res: Response): void => {
  try {
    const userPayload = (req as any).user;
    const tenantId = (req as any).tenantId;

    const { date, driverId, status, startDate, endDate } = req.query;
    const page = parseInt(req.query.page as string || "1", 10);
    const limit = parseInt(req.query.limit as string || "20", 10);

    let list = JsonDb.dailyOperations.find({ tenantId });

    // If driver role, restrict data to only display their own operations!
    if (userPayload.role === "Driver") {
      const driverObj = JsonDb.drivers.findOne({ userId: userPayload.userId, tenantId });
      if (!driverObj) {
        res.json({ dailyOperations: [], pagination: { totalItems: 0, page, limit, totalPages: 0 } });
        return;
      }
      list = list.filter((item) => item.driverId === driverObj._id);
    } else if (driverId) {
      // Admin filter by specific driver
      list = list.filter((item) => item.driverId === driverId);
    }

    // Filter rules
    if (date) {
      list = list.filter((item) => item.date === date);
    }
    if (status) {
      list = list.filter((item) => item.status === status);
    }
    if (startDate) {
      list = list.filter((item) => item.date >= (startDate as string));
    }
    if (endDate) {
      list = list.filter((item) => item.date <= (endDate as string));
    }

    // Sort by Date (latest first)
    list.sort((a, b) => b.date.localeCompare(a.date));

    const totalItems = list.length;
    const startIndex = (page - 1) * limit;
    const paginatedOps = list.slice(startIndex, startIndex + limit);

    // Enrich with Driver details
    const enriched = paginatedOps.map((op) => {
      const drv = JsonDb.drivers.findOne({ _id: op.driverId, tenantId });
      return {
        ...op,
        driverName: drv ? drv.fullName : "Unknown Driver",
        driverCode: drv ? drv.driverCode : "N/A",
        vehicleNumber: drv ? drv.vehicleNumber : "N/A",
      };
    });

    res.json({
      dailyOperations: enriched,
      pagination: {
        totalItems,
        page,
        limit,
        totalPages: Math.ceil(totalItems / limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to fetch operation logs" });
  }
});

// GET /daily-operations/:id
router.get("/:id", (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const operation = JsonDb.dailyOperations.findOne({ _id: req.params.id, tenantId });

    if (!operation) {
      res.status(404).json({ error: "Daily operation sheet not found" });
      return;
    }

    const drv = JsonDb.drivers.findOne({ _id: operation.driverId, tenantId });
    res.json({
      ...operation,
      driverName: drv ? drv.fullName : "Unknown Driver",
      driverCode: drv ? drv.driverCode : "N/A",
      vehicleNumber: drv ? drv.vehicleNumber : "N/A",
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /daily-operations (Submit/Draft a report)
router.post("/", async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = (req as any).user;
    const tenantId = (req as any).tenantId;
    const { date, uberPay, offlinePay, fuel, otherExpenses, cashCollected, cashDeposit, notes, status, receipts } = req.body;

    if (!date) {
      res.status(400).json({ error: "Date parameter is required" });
      return;
    }

    // Determine targeted driver ID
    let driverId = req.body.driverId;
    if (authUser.role === "Driver") {
      const drv = JsonDb.drivers.findOne({ userId: authUser.userId, tenantId });
      if (!drv) {
        res.status(400).json({ error: "Logged in user does not have an active driver profile" });
        return;
      }
      driverId = drv._id;
    } else if (!driverId) {
      res.status(400).json({ error: "driverId is required when posting as administrator" });
      return;
    }

    // Ensure driver and dates are unique (one submission per driver per day)
    const existing = JsonDb.dailyOperations.findOne({ driverId, date, tenantId });
    if (existing) {
      res.status(400).json({
        error: `Submission for date ${date} already exists for this driver. Edit the existing record instead of creating a duplicate.`,
        existingId: existing._id,
      });
      return;
    }

    // Compile operation schema (forces computing system math & Cash Before)
    const newOpStructured = prepareOperationData(driverId, date, tenantId, {
      uberPay,
      offlinePay,
      fuel,
      otherExpenses,
      cashCollected,
      cashDeposit,
      notes,
      status: status || "Draft",
      receipts,
    });

    if (newOpStructured.status === "Submitted") {
      newOpStructured.submittedAt = new Date().toISOString();
    }

    const saved = await JsonDb.dailyOperations.insertOneStrict(newOpStructured);
    JsonDb.log(
      authUser.userId,
      "OPERATION_CREATE",
      `Created ${saved.status} sheet for driver ${driverId} on date ${date}`,
      tenantId
    );

    res.status(201).json({
      message: "Daily operation sheet logged safely",
      operation: saved,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to store daily report" });
  }
});

// PATCH /daily-operations/:id (Update operation worksheet)
router.patch("/:id", async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = (req as any).user;
    const tenantId = (req as any).tenantId;
    const id = req.params.id;

    const op = JsonDb.dailyOperations.findOne({ _id: id, tenantId });
    if (!op) {
      res.status(404).json({ error: "Daily operation sheet not found" });
      return;
    }

    // Authorization constraints: Drivers can only edit their own, and not after approval.
    if (authUser.role === "Driver") {
      const driverProfile = JsonDb.drivers.findOne({ userId: authUser.userId, tenantId });
      if (!driverProfile || op.driverId !== driverProfile._id) {
        res.status(403).json({ error: "Access denied: Cannot edit other driver's records" });
        return;
      }
      if (op.status === "Approved") {
        res.status(400).json({ error: "Approved daily records can no longer be edited" });
        return;
      }
    }

    // Formulate final updates, ignoring any attempts to pass pre-calculated totals or cashBefore directly
    const incoming = req.body;
    const uberPay = incoming.uberPay !== undefined ? incoming.uberPay : op.income.uberPay;
    const offlinePay = incoming.offlinePay !== undefined ? incoming.offlinePay : op.income.offlinePay;
    const fuel = incoming.fuel !== undefined ? incoming.fuel : op.expenses.fuel;
    const otherExpenses = incoming.otherExpenses !== undefined ? incoming.otherExpenses : op.expenses.otherExpenses;
    const cashCollected = incoming.cashCollected !== undefined ? incoming.cashCollected : op.cash.cashCollected;
    const cashDeposit = incoming.cashDeposit !== undefined ? incoming.cashDeposit : op.cash.cashDeposit;
    const notes = incoming.notes !== undefined ? incoming.notes : op.notes;
    const status = incoming.status !== undefined ? incoming.status : op.status;
    const receipts = incoming.receipts !== undefined ? incoming.receipts : op.receipts;

    // Recalculate using our standard generator
    const updatedData = prepareOperationData(op.driverId, op.date, tenantId, {
      uberPay,
      offlinePay,
      fuel,
      otherExpenses,
      cashCollected,
      cashDeposit,
      notes,
      status,
      receipts,
    });

    if (status === "Submitted" && op.status !== "Submitted") {
      updatedData.submittedAt = new Date().toISOString();
    }

    const result = await JsonDb.dailyOperations.updateOneStrict(id, updatedData);
    JsonDb.log(
      authUser.userId,
      "OPERATION_UPDATE",
      `Updated sheet ${id} status to: ${status}`,
      tenantId
    );

    res.json({
      message: "Daily operation sheet updated successfully with clean audit formula tracking",
      operation: result,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update daily operation sheet" });
  }
});

// POST /daily-operations/:id/submit
router.post("/:id/submit", async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = (req as any).user;
    const tenantId = (req as any).tenantId;
    const id = req.params.id;

    const op = JsonDb.dailyOperations.findOne({ _id: id, tenantId });
    if (!op) {
      res.status(404).json({ error: "Daily operation sheet not found" });
      return;
    }

    if (authUser.role === "Driver") {
      const driverProfile = JsonDb.drivers.findOne({ userId: authUser.userId, tenantId });
      if (!driverProfile || op.driverId !== driverProfile._id) {
        res.status(403).json({ error: "Access denied" });
        return;
      }
    }

    const updated = await JsonDb.dailyOperations.updateOneStrict(id, {
      status: "Submitted",
      submittedAt: new Date().toISOString(),
    });

    JsonDb.log(authUser.userId, "OPERATION_SUBMIT", `Daily sheet submitted for date ${op.date}`, tenantId);
    res.json({ message: "Daily operational sheet submitted for administration review", operation: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /daily-operations/:id/approve (Admin only)
router.post("/:id/approve", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId;
    const id = req.params.id;

    const op = JsonDb.dailyOperations.findOne({ _id: id, tenantId });
    if (!op) {
      res.status(404).json({ error: "Operation sheet not found" });
      return;
    }

    const updated = await JsonDb.dailyOperations.updateOneStrict(id, {
      status: "Approved",
      reviewedBy: admin.email,
      reviewedAt: new Date().toISOString(),
      rejectionReason: undefined,
    });

    JsonDb.log(admin.userId, "OPERATION_APPROVE", `Approved operational sheet ${id} on date ${op.date}`, tenantId);

    // Since a new approved cash-in hand changes future Cash Before variables, auto-update today's metrics
    res.json({ message: "Daily operation approved and committed", operation: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /daily-operations/:id/reject (Admin only)
router.post("/:id/reject", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId;
    const id = req.params.id;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      res.status(400).json({ error: "Rejection reason is required" });
      return;
    }

    const op = JsonDb.dailyOperations.findOne({ _id: id, tenantId });
    if (!op) {
      res.status(404).json({ error: "Operation sheet not found" });
      return;
    }

    const updated = await JsonDb.dailyOperations.updateOneStrict(id, {
      status: "Rejected",
      reviewedBy: admin.email,
      reviewedAt: new Date().toISOString(),
      rejectionReason,
    });

    JsonDb.log(admin.userId, "OPERATION_REJECT", `Rejected operation ${id}. Reason: ${rejectionReason}`, tenantId);
    res.json({ message: "Operation rejected with correction reason dispatched to driver", operation: updated });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
