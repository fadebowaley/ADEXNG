import { JsonDb } from "../db/jsonDb";
import { DailyOperation, Driver } from "../types";
import {
  getDateRange,
  getLagosDateString,
  getMonthRange,
  getWeekdayLabel,
  getWeekRange,
} from "../utils/lagosDate";

const APPROVED_STATUS = "Approved";

const getApprovedOperations = (tenantId: string): DailyOperation[] => {
  return JsonDb.dailyOperations.find({ tenantId }).filter((op) => op.status === APPROVED_STATUS);
};

const buildRankings = (tenantId: string, monthStart: string, monthEnd: string) => {
  const approved = getApprovedOperations(tenantId).filter((op) => op.date >= monthStart && op.date <= monthEnd);
  const totals = new Map<string, number>();

  approved.forEach((op) => {
    totals.set(op.driverId, (totals.get(op.driverId) || 0) + op.earnings);
  });

  return Array.from(totals.entries())
    .map(([driverId, earnings]) => ({ driverId, earnings }))
    .sort((a, b) => b.earnings - a.earnings);
};

const enrichTopEarners = (tenantId: string, rankings: { driverId: string; earnings: number }[]) => {
  return rankings.map((entry, index) => {
    const driver = JsonDb.drivers.findOne({ _id: entry.driverId, tenantId });
    return {
      driverId: entry.driverId,
      driverName: driver?.fullName || "Unknown Driver",
      driverCode: driver?.driverCode || "N/A",
      vehicleNumber: driver?.vehicleNumber || "N/A",
      earnings: entry.earnings,
      rank: index + 1,
    };
  });
};

const getLatestSubmission = (driverId: string, tenantId: string) => {
  const submissions = JsonDb.dailyOperations
    .find({ driverId, tenantId })
    .sort((a, b) => b.date.localeCompare(a.date));
  return submissions[0] || null;
};

export const getDriverEarningsSnapshot = (tenantId: string, driver: Driver, targetDate = getLagosDateString()) => {
  const week = getWeekRange(targetDate);
  const month = getMonthRange(targetDate);
  const approvedOps = getApprovedOperations(tenantId).filter((op) => op.driverId === driver._id);
  const latestSubmission = getLatestSubmission(driver._id, tenantId);
  const approvedToday = approvedOps.find((op) => op.date === targetDate);
  const approvedThisWeek = approvedOps.filter((op) => op.date >= week.start && op.date <= targetDate);
  const approvedThisMonth = approvedOps.filter((op) => op.date >= month.start && op.date <= targetDate);
  const weeklyDates = getDateRange(week.start, week.end);
  const weekProgress = weeklyDates.map((date) => {
    const approvedEntry = approvedOps.find((op) => op.date === date);
    return {
      date,
      label: getWeekdayLabel(date),
      earnings: approvedEntry?.earnings || 0,
      isApproved: Boolean(approvedEntry),
    };
  });

  const monthlyBestDay = approvedThisMonth
    .slice()
    .sort((a, b) => b.earnings - a.earnings)[0] || null;

  const rankings = buildRankings(tenantId, month.start, month.end);
  const rankIndex = rankings.findIndex((entry) => entry.driverId === driver._id);
  const currentDriverMonthTotal = approvedThisMonth.reduce((sum, op) => sum + op.earnings, 0);

  return {
    date: targetDate,
    weekStart: week.start,
    weekEnd: week.end,
    monthStart: month.start,
    monthEnd: month.end,
    todayApprovedEarnings: approvedToday?.earnings || 0,
    todaySubmittedEarnings: latestSubmission?.date === targetDate ? latestSubmission.earnings : 0,
    weekToDateEarnings: approvedThisWeek.reduce((sum, op) => sum + op.earnings, 0),
    monthToDateEarnings: currentDriverMonthTotal,
    weeklyBonusEligibleBase: approvedThisWeek.reduce((sum, op) => sum + op.earnings, 0),
    monthlyBestDay: monthlyBestDay
      ? {
          date: monthlyBestDay.date,
          earnings: monthlyBestDay.earnings,
        }
      : null,
    monthlyRank: {
      rank: rankIndex >= 0 ? rankIndex + 1 : null,
      totalDriversRanked: rankings.length,
      topEarnings: rankings[0]?.earnings || 0,
      driverEarnings: currentDriverMonthTotal,
    },
    weekProgress,
    latestSubmission: latestSubmission
      ? {
          _id: latestSubmission._id,
          date: latestSubmission.date,
          status: latestSubmission.status,
          earnings: latestSubmission.earnings,
          submittedAt: latestSubmission.submittedAt,
        }
      : null,
    approvalStateForLatestSubmission: latestSubmission?.status || "Pending",
  };
};

export const getAdminDashboardSnapshot = (tenantId: string, targetDate = getLagosDateString()) => {
  const week = getWeekRange(targetDate);
  const month = getMonthRange(targetDate);
  const approvedOps = getApprovedOperations(tenantId);
  const approvedToday = approvedOps.filter((op) => op.date === targetDate);
  const approvedThisWeek = approvedOps.filter((op) => op.date >= week.start && op.date <= targetDate);
  const approvedThisMonth = approvedOps.filter((op) => op.date >= month.start && op.date <= targetDate);
  const activeDrivers = JsonDb.drivers.find({ tenantId, isActive: true });
  const allToday = JsonDb.dailyOperations.find({ tenantId, date: targetDate });
  const approvalQueue = allToday.filter((op) => op.status === "Submitted" || op.status === "Reviewed");
  const rankings = enrichTopEarners(tenantId, buildRankings(tenantId, month.start, month.end));
  const liveVehicles = JsonDb.driverLocations.find({ tenantId });
  const latestLiveByDriver = new Map<string, string>();
  liveVehicles.forEach((loc) => {
    const existing = latestLiveByDriver.get(loc.driverId);
    if (!existing || existing < loc.recordedAt) {
      latestLiveByDriver.set(loc.driverId, loc.recordedAt);
    }
  });
  const activeTrips = JsonDb.trips.find({ tenantId }).filter((trip) => trip.status === "Active");

  return {
    date: targetDate,
    weekStart: week.start,
    weekEnd: week.end,
    monthStart: month.start,
    monthEnd: month.end,
    approvedEarnings: {
      today: approvedToday.reduce((sum, op) => sum + op.earnings, 0),
      week: approvedThisWeek.reduce((sum, op) => sum + op.earnings, 0),
      month: approvedThisMonth.reduce((sum, op) => sum + op.earnings, 0),
    },
    approval: {
      totalDrivers: activeDrivers.length,
      approvedTodayCount: approvedToday.length,
      submittedTodayCount: allToday.filter((op) => op.status === "Submitted" || op.status === "Reviewed" || op.status === "Approved").length,
      pendingOperations: Math.max(activeDrivers.length - allToday.length, 0),
      pendingApprovalCount: approvalQueue.length,
      compliancePercentage: activeDrivers.length > 0 ? Math.round((allToday.length / activeDrivers.length) * 100) : 0,
    },
    fleet: {
      activeTrips: activeTrips.length,
      vehiclesOnline: latestLiveByDriver.size,
      activeDrivers: activeDrivers.length,
    },
    topEarners: rankings.slice(0, 5),
    rankingSummary: {
      highestMonthlyEarnings: rankings[0]?.earnings || 0,
      totalDriversRanked: rankings.length,
      averageMonthlyEarnings: rankings.length
        ? Math.round(rankings.reduce((sum, entry) => sum + entry.earnings, 0) / rankings.length)
        : 0,
    },
    recentApprovedOperations: approvedOps
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 5)
      .map((op) => {
        const driver = JsonDb.drivers.findOne({ _id: op.driverId, tenantId });
        return {
          _id: op._id,
          date: op.date,
          driverId: op.driverId,
          driverName: driver?.fullName || "Unknown Driver",
          driverCode: driver?.driverCode || "N/A",
          vehicleNumber: driver?.vehicleNumber || "N/A",
          earnings: op.earnings,
          cashInHand: op.cash.cashInHand,
          status: op.status,
        };
      }),
  };
};
