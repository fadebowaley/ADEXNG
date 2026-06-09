import { Router, Request, Response } from "express";
import { JsonDb } from "../db/jsonDb";
import { authenticateToken, requireAdmin } from "./authMiddleware";

const router = Router();

// Apply general authorization middleware
router.use(authenticateToken);

// GET /monitoring/today (Admin metrics)
router.get("/today", requireAdmin, (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    
    // Default to current local date (YYYY-MM-DD)
    const todayStr = new Date().toISOString().split("T")[0];
    const targetDate = (req.query.date as string) || todayStr;

    // Fetch active drivers
    const activeDrivers = JsonDb.drivers.find({ tenantId, isActive: true });
    const totalDrivers = activeDrivers.length;

    // Fetch submissions for targetDate
    const submissionsToday = JsonDb.dailyOperations.find({ date: targetDate, tenantId });
    
    // Status counts
    const submittedCount = submissionsToday.filter((s) => s.status === "Submitted" || s.status === "Approved" || s.status === "Reviewed").length;
    const pendingCount = Math.max(0, totalDrivers - submittedCount);

    // Summing values
    let totalIncome = 0;
    let totalExpenses = 0;
    let totalEarnings = 0;
    let totalCashInHand = 0;

    submissionsToday.forEach((sub) => {
      // Calculate only approved/submitted for official dashboards, but let's count all records currently entered
      totalIncome += sub.income.totalIncome || 0;
      totalExpenses += sub.expenses.totalExpenses || 0;
      totalEarnings += sub.earnings || 0;
      totalCashInHand += sub.cash.cashInHand || 0;
    });

    // Compliance percentage
    const compliancePercentage = totalDrivers > 0 ? Math.round((submittedCount / totalDrivers) * 100) : 0;

    res.json({
      date: targetDate,
      totalDrivers,
      submittedCount,
      pendingCount,
      totalIncome,
      totalExpenses,
      totalEarnings,
      totalCashInHand,
      compliancePercentage,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to fetch monitoring metrics" });
  }
});

// GET /monitoring/submission-status (Overview of who has submitted vs who hasn't)
router.get("/submission-status", requireAdmin, (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const todayStr = new Date().toISOString().split("T")[0];
    const targetDate = (req.query.date as string) || todayStr;

    const allDrivers = JsonDb.drivers.find({ tenantId, isActive: true });
    const submissions = JsonDb.dailyOperations.find({ date: targetDate, tenantId });

    const report = allDrivers.map((drv) => {
      const submission = submissions.find((sub) => sub.driverId === drv._id);
      return {
        driverId: drv._id,
        driverCode: drv.driverCode,
        fullName: drv.fullName,
        vehicleNumber: drv.vehicleNumber,
        phone: drv.phone,
        submitted: !!submission,
        status: submission ? submission.status : "Pending",
        submissionId: submission ? submission._id : null,
        earnings: submission ? submission.earnings : 0,
        cashInHand: submission ? submission.cash.cashInHand : 0,
      };
    });

    res.json(report);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /reports/summary (Multi-filter aggregate analytics report)
router.get("/summary", (req: Request, res: Response): void => {
  try {
    const userPayload = (req as any).user;
    const tenantId = (req as any).tenantId;

    const { startDate, endDate, driverId, status } = req.query;

    let operations = JsonDb.dailyOperations.find({ tenantId });

    // Driver restriction
    if (userPayload.role === "Driver") {
      const drv = JsonDb.drivers.findOne({ userId: userPayload.userId });
      if (!drv) {
        res.json({ counts: {}, sums: {}, driverSummary: [] });
        return;
      }
      operations = operations.filter((op) => op.driverId === drv._id);
    } else if (driverId) {
      operations = operations.filter((op) => op.driverId === driverId);
    }

    if (startDate) {
      operations = operations.filter((op) => op.date >= (startDate as string));
    }
    if (endDate) {
      operations = operations.filter((op) => op.date <= (endDate as string));
    }
    if (status) {
      operations = operations.filter((op) => op.status === status);
    }

    // Accumulating aggregate metrics
    let totalIncome = 0;
    let totalExpenses = 0;
    let totalEarnings = 0;
    let totalCashCollected = 0;
    let totalCashDeposited = 0;
    let totalCashInHand = 0;

    // Track detailed summary by driver
    const driverTotalsMap: Record<string, {
      driverCode: string;
      fullName: string;
      vehicleNumber: string;
      income: number;
      expenses: number;
      earnings: number;
      cashCollected: number;
      cashDeposit: number;
      cashInHand: number;
      submissionCount: number;
    }> = {};

    operations.forEach((op) => {
      totalIncome += op.income.totalIncome;
      totalExpenses += op.expenses.totalExpenses;
      totalEarnings += op.earnings;
      totalCashCollected += op.cash.cashCollected;
      totalCashDeposited += op.cash.cashDeposit;
      totalCashInHand += op.cash.cashInHand;

      // Group totals per driver
      if (userPayload.role === "Admin") {
        if (!driverTotalsMap[op.driverId]) {
          const d = JsonDb.drivers.findOne({ _id: op.driverId });
          driverTotalsMap[op.driverId] = {
            driverCode: d ? d.driverCode : "N/A",
            fullName: d ? d.fullName : "Deleted Driver",
            vehicleNumber: d ? d.vehicleNumber : "N/A",
            income: 0,
            expenses: 0,
            earnings: 0,
            cashCollected: 0,
            cashDeposit: 0,
            cashInHand: 0,
            submissionCount: 0,
          };
        }

        const stats = driverTotalsMap[op.driverId];
        stats.income += op.income.totalIncome;
        stats.expenses += op.expenses.totalExpenses;
        stats.earnings += op.earnings;
        stats.cashCollected += op.cash.cashCollected;
        stats.cashDeposit += op.cash.cashDeposit;
        stats.cashInHand = op.cash.cashInHand; // Latest day's cash in hand is their active pocket
        stats.submissionCount += 1;
      }
    });

    const driverSummary = Object.keys(driverTotalsMap).map((id) => ({
      driverId: id,
      ...driverTotalsMap[id],
    }));

    res.json({
      aggregates: {
        totalIncome,
        totalExpenses,
        totalEarnings,
        totalCashCollected,
        totalCashDeposited,
        totalCashInHand,
        recordCount: operations.length,
      },
      driverPerformance: driverSummary,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /reports/driver/:driverId (Individual driver history sheet)
router.get("/driver/:driverId", (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const driverId = req.params.driverId;

    const driver = JsonDb.drivers.findOne({ _id: driverId, tenantId });
    if (!driver) {
      res.status(404).json({ error: "Driver profile not found" });
      return;
    }

    const history = JsonDb.dailyOperations.find({ driverId, tenantId });
    history.sort((a, b) => b.date.localeCompare(a.date));

    res.json({
      driver,
      history,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
