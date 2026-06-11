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
