/**
 * Shared Type Definitions for the Driver Operations Manager
 */

export type UserRole = "Admin" | "Driver";

export type SubmissionStatus = "Draft" | "Submitted" | "Reviewed" | "Approved" | "Rejected";

export interface User {
  _id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash?: string;
  role: UserRole;
  isActive: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  avatarUrl?: string;
}

export interface Driver {
  _id: string;
  userId: string; // references users._id
  driverCode: string;
  fullName: string;
  phone: string;
  vehicleNumber: string;
  isActive: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  avatarUrl?: string;
  licenseUrl?: string;
}

export interface IncomeData {
  uberPay: number;
  offlinePay: number;
  totalIncome: number;
}

export interface ExpenseData {
  fuel: number;
  otherExpenses: number;
  totalExpenses: number;
}

export interface CashData {
  cashCollected: number;
  cashDeposit: number;
  cashBefore: number; // calculated from previous day's cashInHand
  cashInHand: number; // calculated as cashCollected - cashDeposit + cashBefore
}

export interface ReceiptItem {
  id: string;
  category: string;
  amount: number;
  photoUrl?: string; // base64 mock
}

export interface DailyOperation {
  _id: string;
  driverId: string; // references drivers._id
  date: string; // YYYY-MM-DD
  income: IncomeData;
  expenses: ExpenseData;
  cash: CashData;
  earnings: number; // calculated as totalIncome - totalExpenses
  status: SubmissionStatus;
  notes?: string;
  submittedAt?: string;
  reviewedBy?: string; // name/email of Admin
  reviewedAt?: string;
  rejectionReason?: string;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
  receipts?: ReceiptItem[];
}

export interface AuthState {
  token: string | null;
  user: Omit<User, "passwordHash"> | null;
  driverProfile?: Driver | null;
}

// Enterprise audit log structure
export interface AuditLog {
  _id: string;
  userId: string;
  action: string;
  details: string;
  timestamp: string;
  tenantId: string;
}

export interface PasswordResetToken {
  _id: string;
  userId: string;
  tokenHash: string;
  expiresAt: string;
  consumedAt?: string;
  createdAt: string;
  tenantId: string;
}

export interface Vehicle {
  _id: string;
  driverId: string;
  vehicleNumber: string;
  vehicleType: string;
  model: string;
  isActive: boolean;
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface DriverLocation {
  _id: string;
  driverId: string;
  vehicleId: string;
  tripId?: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  status: "Online" | "Offline" | "Moving" | "Parked" | "Idle";
  recordedAt: string;
  tenantId: string;
  createdAt: string;
}

export interface TripLocationPoint {
  latitude: number;
  longitude: number;
  timestamp: string;
  speed?: number;
}

export interface Trip {
  _id: string;
  driverId: string;
  vehicleId: string;
  startLocation: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  endLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
  };
  routePoints: TripLocationPoint[];
  startTime: string;
  endTime?: string;
  totalDistance: number; // in km
  duration: number; // in seconds
  status: "Not Started" | "Active" | "Paused" | "Completed" | "Cancelled";
  tenantId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WeeklyEarningsPoint {
  date: string;
  label: string;
  earnings: number;
  isApproved: boolean;
}

export interface MonthlyEarningsStanding {
  rank: number | null;
  totalDriversRanked: number;
  topEarnings: number;
  driverEarnings: number;
}

export interface TopEarnerEntry {
  driverId: string;
  driverName: string;
  driverCode?: string;
  vehicleNumber?: string;
  earnings: number;
  rank: number;
}

export interface DriverEarningsSnapshot {
  date: string;
  weekStart: string;
  weekEnd: string;
  monthStart: string;
  monthEnd: string;
  todayApprovedEarnings: number;
  todaySubmittedEarnings: number;
  weekToDateEarnings: number;
  monthToDateEarnings: number;
  weeklyBonusEligibleBase: number;
  monthlyBestDay: { date: string; earnings: number } | null;
  monthlyRank: MonthlyEarningsStanding;
  weekProgress: WeeklyEarningsPoint[];
  latestSubmission: {
    _id: string;
    date: string;
    status: SubmissionStatus;
    earnings: number;
    submittedAt?: string;
  } | null;
  approvalStateForLatestSubmission: string;
}

export interface AdminDashboardSnapshot {
  date: string;
  weekStart: string;
  weekEnd: string;
  monthStart: string;
  monthEnd: string;
  approvedEarnings: {
    today: number;
    week: number;
    month: number;
  };
  approval: {
    totalDrivers: number;
    approvedTodayCount: number;
    submittedTodayCount: number;
    pendingOperations: number;
    pendingApprovalCount: number;
    compliancePercentage: number;
  };
  fleet: {
    activeTrips: number;
    vehiclesOnline: number;
    activeDrivers: number;
  };
  topEarners: TopEarnerEntry[];
  rankingSummary: {
    highestMonthlyEarnings: number;
    totalDriversRanked: number;
    averageMonthlyEarnings: number;
  };
  recentApprovedOperations: Array<{
    _id: string;
    date: string;
    driverId: string;
    driverName: string;
    driverCode: string;
    vehicleNumber: string;
    earnings: number;
    cashInHand: number;
    status: SubmissionStatus;
  }>;
}

export interface TripDashboardVehicle {
  driverId: string;
  driverName: string;
  phone: string;
  vehicleId?: string;
  vehicleNumber: string;
  vehicleModel: string;
  latitude?: number;
  longitude?: number;
  speed?: number;
  heading?: number;
  lastUpdated: string;
  movementStatus: string;
  tripStatus: string;
  todayEarningsSum: number;
  todayCashInHand: number;
  activeTripId?: string;
}

export interface TripDashboardTrip {
  _id: string;
  driverId: string;
  driverName: string;
  vehicleId: string;
  vehicleNumber: string;
  startTime: string;
  endTime?: string;
  status: Trip["status"];
  totalDistance: number;
  duration: number;
  routePoints: TripLocationPoint[];
  startLocation: Trip["startLocation"];
  endLocation?: Trip["endLocation"];
}
