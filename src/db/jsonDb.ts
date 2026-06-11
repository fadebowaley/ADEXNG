import crypto from "crypto";
import { MongoClient, Db } from "mongodb";
import { User, Driver, DailyOperation, AuditLog, Vehicle, DriverLocation, Trip, PasswordResetToken } from "../types";
import { env } from "../config/env";

interface DatabaseSchema {
  users: User[];
  drivers: Driver[];
  dailyOperations: DailyOperation[];
  auditLogs: AuditLog[];
  vehicles: Vehicle[];
  driverLocations: DriverLocation[];
  trips: Trip[];
  passwordResetTokens: PasswordResetToken[];
}

const legacyHashPassword = (password: string): string => {
  return crypto.createHmac("sha256", env.legacyPasswordSalt).update(password).digest("hex");
};

// Password utility using Node scrypt with per-password random salt
export const hashPassword = (password: string): string => {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, `${env.passwordSalt}:${salt}`, 64).toString("hex");
  return `scrypt$${salt}$${derivedKey}`;
};

export const verifyPassword = (password: string, passwordHash?: string): boolean => {
  if (!passwordHash) return false;

  if (passwordHash.startsWith("scrypt$")) {
    const [, salt, hash] = passwordHash.split("$");
    if (!salt || !hash) return false;
    const derivedKey = crypto.scryptSync(password, `${env.passwordSalt}:${salt}`, 64).toString("hex");
    return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(derivedKey, "hex"));
  }

  const legacyHash = legacyHashPassword(password);
  return crypto.timingSafeEqual(Buffer.from(passwordHash), Buffer.from(legacyHash));
};

const DEFAULT_TENANT_ID = env.tenantId;

const getYesterdayStr = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
};

const getDaysAgoStr = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split("T")[0];
};

// Seed Data
const getInitialSeedData = (): DatabaseSchema => {
  const yesterdayStr = getYesterdayStr();
  const twoDaysAgoStr = getDaysAgoStr(2);

  const users: User[] = [
    {
      _id: "user_admin",
      name: "Super Admin",
      email: "admin@example.com",
      phone: "+2348000000001",
      passwordHash: hashPassword("admin123"),
      role: "Admin",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "user_driver_1",
      name: "John Doe",
      email: "driver1@example.com",
      phone: "+2348011112222",
      passwordHash: hashPassword("driver123"),
      role: "Driver",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "user_driver_2",
      name: "Jane Smith",
      email: "driver2@example.com",
      phone: "+2348033334444",
      passwordHash: hashPassword("driver123"),
      role: "Driver",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ];

  const drivers: Driver[] = [
    {
      _id: "drv_John",
      userId: "user_driver_1",
      driverCode: "DRV001",
      fullName: "John Doe",
      phone: "+2348011112222",
      vehicleNumber: "LAG-888-AB",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "drv_Jane",
      userId: "user_driver_2",
      driverCode: "DRV002",
      fullName: "Jane Smith",
      phone: "+2348033334444",
      vehicleNumber: "LAG-999-CD",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ];

  const dailyOperations: DailyOperation[] = [
    {
      _id: "op_seed_1",
      driverId: "drv_John",
      date: twoDaysAgoStr,
      income: {
        uberPay: 35000,
        offlinePay: 15000,
        totalIncome: 50000,
      },
      expenses: {
        fuel: 12000,
        otherExpenses: 3000,
        totalExpenses: 15000,
      },
      cash: {
        cashCollected: 25000,
        cashDeposit: 15000,
        cashBefore: 0,
        cashInHand: 10000,
      },
      earnings: 35000,
      status: "Approved",
      notes: "First operating day seed report. Everything perfect.",
      submittedAt: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
      reviewedBy: "admin@example.com",
      reviewedAt: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
      updatedAt: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
    },
    {
      _id: "op_seed_2",
      driverId: "drv_John",
      date: yesterdayStr,
      income: {
        uberPay: 40000,
        offlinePay: 20000,
        totalIncome: 60000,
      },
      expenses: {
        fuel: 14000,
        otherExpenses: 1000,
        totalExpenses: 15000,
      },
      cash: {
        cashCollected: 30000,
        cashDeposit: 25000,
        cashBefore: 10000,
        cashInHand: 15000,
      },
      earnings: 45000,
      status: "Approved",
      notes: "Yesterday's completed sheet. Paid with some delay.",
      submittedAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
      reviewedBy: "admin@example.com",
      reviewedAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
      updatedAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    },
    {
      _id: "op_seed_3",
      driverId: "drv_Jane",
      date: yesterdayStr,
      income: {
        uberPay: 30000,
        offlinePay: 10000,
        totalIncome: 40000,
      },
      expenses: {
        fuel: 10000,
        otherExpenses: 2000,
        totalExpenses: 12000,
      },
      cash: {
        cashCollected: 20000,
        cashDeposit: 15000,
        cashBefore: 0,
        cashInHand: 5000,
      },
      earnings: 28000,
      status: "Submitted",
      notes: "Submitted yesterday, awaiting admin review.",
      submittedAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
      updatedAt: new Date(new Date().setDate(new Date().getDate() - 1)).toISOString(),
    }
  ];

  const auditLogs: AuditLog[] = [
    {
      _id: "log_seed_1",
      userId: "user_admin",
      action: "DATABASE_INITIALIZE",
      details: "Database seeded successfully with default roles",
      timestamp: new Date().toISOString(),
      tenantId: DEFAULT_TENANT_ID,
    }
  ];

  const vehicles: Vehicle[] = [
    {
      _id: "vh_1",
      driverId: "drv_John",
      vehicleNumber: "LAG-888-AB",
      vehicleType: "Sedan",
      model: "Toyota Corolla 2018",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      _id: "vh_2",
      driverId: "drv_Jane",
      vehicleNumber: "LAG-999-CD",
      vehicleType: "Sedan",
      model: "Hyundai Elantra 2019",
      isActive: true,
      tenantId: DEFAULT_TENANT_ID,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
  ];

  return { 
    users, 
    drivers, 
    dailyOperations, 
    auditLogs, 
    vehicles, 
    driverLocations: [], 
    trips: [],
    passwordResetTokens: [],
  };
};

let mongoClient: MongoClient | null = null;
let mongoDb: Db | null = null;

export const connectDb = async () => {
  const uri = env.mongoDbUri;
  console.log(`Connecting to MongoDB at URI: ${uri}`);
  mongoClient = await MongoClient.connect(uri);
  mongoDb = mongoClient.db();
  console.log("Connected to MongoDB database successfully.");
  await JsonDb.loadCache();
};

export class JsonDb {
  private static cachedData: DatabaseSchema = {
    users: [],
    drivers: [],
    dailyOperations: [],
    auditLogs: [],
    vehicles: [],
    driverLocations: [],
    trips: [],
    passwordResetTokens: [],
  };

  public static async loadCache() {
    if (!mongoDb) throw new Error("Database not connected");

    const collections = ["users", "drivers", "dailyOperations", "auditLogs", "vehicles", "driverLocations", "trips", "passwordResetTokens"];
    
    // Seed database if empty
    const usersCount = await mongoDb.collection("users").countDocuments();
    if (usersCount === 0) {
      console.log("MongoDB is empty. Seeding initial data...");
      const seed = getInitialSeedData();
      for (const col of collections) {
        const dataArray = seed[col as keyof DatabaseSchema];
        if (dataArray && dataArray.length > 0) {
          await mongoDb.collection(col).insertMany(dataArray as any);
        }
      }
    }

    // Load data into cache
    for (const col of collections) {
      const docs = await mongoDb.collection(col).find({}).toArray();
      // Map MongoDB docs back to cache format (cleaning up _id mapping if needed, although we store it as string _id)
      (this.cachedData as any)[col] = docs;
    }
    console.log("Memory database cache fully sync'd from MongoDB.");
  }

  private static get(): DatabaseSchema {
    return this.cachedData;
  }

  private static requireDb(): Db {
    if (!mongoDb) throw new Error("Database not connected");
    return mongoDb;
  }

  // Generic audit logging tool
  public static log(userId: string, action: string, details: string, tenantId: string = DEFAULT_TENANT_ID) {
    const db = this.get();
    const newLog: AuditLog = {
      _id: "log_" + Math.random().toString(36).substr(2, 9),
      userId,
      action,
      details,
      timestamp: new Date().toISOString(),
      tenantId,
    };
    db.auditLogs.unshift(newLog);

    if (mongoDb) {
      mongoDb.collection("auditLogs").insertOne(newLog as any).catch((err) => {
        console.error("Failed background write to MongoDB auditLogs:", err);
      });
    }
  }

  // --- COLLECTION: users ---
  public static users = {
    find: (filter: Partial<User> = {}): User[] => {
      const all = JsonDb.get().users;
      return all.filter((u) => {
        for (const key in filter) {
          if (u[key as keyof User] !== filter[key as keyof User]) {
            return false;
          }
        }
        return true;
      });
    },

    findOne: (filter: Partial<User>): User | null => {
      const results = JsonDb.users.find(filter);
      return results.length > 0 ? results[0] : null;
    },

    insertOneStrict: async (user: Omit<User, "_id" | "createdAt" | "updatedAt">): Promise<User> => {
      const db = JsonDb.get();
      const existing = db.users.find((u) => u.email.toLowerCase() === user.email.toLowerCase() && u.tenantId === user.tenantId);
      if (existing) {
        throw new Error(`User with email ${user.email} already exists`);
      }

      const newUser: User = {
        ...user,
        _id: "user_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await JsonDb.requireDb().collection("users").insertOne(newUser as any);
      db.users.push(newUser);
      return newUser;
    },

    insertOne: (user: Omit<User, "_id" | "createdAt" | "updatedAt">): User => {
      const db = JsonDb.get();
      // Check validation (email uniqueness)
      const existing = db.users.find((u) => u.email.toLowerCase() === user.email.toLowerCase() && u.tenantId === user.tenantId);
      if (existing) {
        throw new Error(`User with email ${user.email} already exists`);
      }

      const newUser: User = {
        ...user,
        _id: "user_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      
      if (mongoDb) {
        mongoDb.collection("users").insertOne(newUser as any).catch((err) => {
          console.error("Failed background write to MongoDB users:", err);
        });
      }
      return newUser;
    },

    updateOne: (id: string, updates: Partial<User>): User | null => {
      const db = JsonDb.get();
      const idx = db.users.findIndex((u) => u._id === id);
      if (idx === -1) return null;

      const updatedUser = {
        ...db.users[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      db.users[idx] = updatedUser;
      
      if (mongoDb) {
        mongoDb.collection("users").replaceOne({ _id: id as any }, updatedUser as any).catch((err) => {
          console.error("Failed background write to MongoDB users update:", err);
        });
      }
      return updatedUser;
    },

    updateOneStrict: async (id: string, updates: Partial<User>): Promise<User | null> => {
      const db = JsonDb.get();
      const idx = db.users.findIndex((u) => u._id === id);
      if (idx === -1) return null;

      const updatedUser = {
        ...db.users[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      await JsonDb.requireDb().collection("users").replaceOne({ _id: id as any }, updatedUser as any);
      db.users[idx] = updatedUser;
      return updatedUser;
    }
  };

  // --- COLLECTION: drivers ---
  public static drivers = {
    find: (filter: Partial<Driver> = {}): Driver[] => {
      const all = JsonDb.get().drivers;
      return all.filter((d) => {
        for (const key in filter) {
          if (d[key as keyof Driver] !== filter[key as keyof Driver]) {
            return false;
          }
        }
        return true;
      });
    },

    findOne: (filter: Partial<Driver>): Driver | null => {
      const results = JsonDb.drivers.find(filter);
      return results.length > 0 ? results[0] : null;
    },

    insertOne: (driver: Omit<Driver, "_id" | "createdAt" | "updatedAt">): Driver => {
      const db = JsonDb.get();
      // Check unique driverCode per tenant
      const existing = db.drivers.find((d) => d.driverCode === driver.driverCode && d.tenantId === driver.tenantId);
      if (existing) {
        throw new Error(`Driver with code ${driver.driverCode} already exists in this tenant`);
      }

      const newDriver: Driver = {
        ...driver,
        _id: "drv_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.drivers.push(newDriver);

      if (mongoDb) {
        mongoDb.collection("drivers").insertOne(newDriver as any).catch((err) => {
          console.error("Failed background write to MongoDB drivers:", err);
        });
      }
      return newDriver;
    },

    insertOneStrict: async (driver: Omit<Driver, "_id" | "createdAt" | "updatedAt">): Promise<Driver> => {
      const db = JsonDb.get();
      const existing = db.drivers.find((d) => d.driverCode === driver.driverCode && d.tenantId === driver.tenantId);
      if (existing) {
        throw new Error(`Driver with code ${driver.driverCode} already exists in this tenant`);
      }

      const newDriver: Driver = {
        ...driver,
        _id: "drv_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await JsonDb.requireDb().collection("drivers").insertOne(newDriver as any);
      db.drivers.push(newDriver);
      return newDriver;
    },

    updateOne: (id: string, updates: Partial<Driver>): Driver | null => {
      const db = JsonDb.get();
      const idx = db.drivers.findIndex((d) => d._id === id);
      if (idx === -1) return null;

      const updatedDriver = {
        ...db.drivers[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      db.drivers[idx] = updatedDriver;

      if (mongoDb) {
        mongoDb.collection("drivers").replaceOne({ _id: id as any }, updatedDriver as any).catch((err) => {
          console.error("Failed background write to MongoDB drivers update:", err);
        });
      }
      return updatedDriver;
    },

    updateOneStrict: async (id: string, updates: Partial<Driver>): Promise<Driver | null> => {
      const db = JsonDb.get();
      const idx = db.drivers.findIndex((d) => d._id === id);
      if (idx === -1) return null;

      const updatedDriver = {
        ...db.drivers[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      await JsonDb.requireDb().collection("drivers").replaceOne({ _id: id as any }, updatedDriver as any);
      db.drivers[idx] = updatedDriver;
      return updatedDriver;
    }
  };

  // --- COLLECTION: dailyOperations ---
  public static dailyOperations = {
    find: (filter: Partial<DailyOperation> = {}): DailyOperation[] => {
      const all = JsonDb.get().dailyOperations;
      return all.filter((op) => {
        for (const key in filter) {
          if (op[key as keyof DailyOperation] !== filter[key as keyof DailyOperation]) {
            return false;
          }
        }
        return true;
      });
    },

    findOne: (filter: Partial<DailyOperation>): DailyOperation | null => {
      const results = JsonDb.dailyOperations.find(filter);
      return results.length > 0 ? results[0] : null;
    },

    insertOne: (op: Omit<DailyOperation, "_id" | "createdAt" | "updatedAt">): DailyOperation => {
      const db = JsonDb.get();
      
      // Index unique check: driverId + date + tenantId
      const existing = db.dailyOperations.find(
        (o) => o.driverId === op.driverId && o.date === op.date && o.tenantId === op.tenantId
      );
      if (existing) {
        throw new Error(`A record already exists for driver on date ${op.date}`);
      }

      // Automatically recalculate formulas to avoid drift
      const uberPay = Math.max(0, op.income.uberPay || 0);
      const offlinePay = Math.max(0, op.income.offlinePay || 0);
      const totalIncome = uberPay + offlinePay;

      const fuel = Math.max(0, op.expenses.fuel || 0);
      const otherExpenses = Math.max(0, op.expenses.otherExpenses || 0);
      const totalExpenses = fuel + otherExpenses;

      const earnings = totalIncome - totalExpenses;

      const cashCollected = Math.max(0, op.cash.cashCollected || 0);
      const cashDeposit = Math.max(0, op.cash.cashDeposit || 0);
      const cashBefore = Math.max(0, op.cash.cashBefore || 0);
      const cashInHand = cashCollected - cashDeposit + cashBefore;

      const newOp: DailyOperation = {
        ...op,
        _id: "op_" + Math.random().toString(36).substr(2, 9),
        income: { uberPay, offlinePay, totalIncome },
        expenses: { fuel, otherExpenses, totalExpenses },
        cash: { cashCollected, cashDeposit, cashBefore, cashInHand },
        earnings,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.dailyOperations.push(newOp);
      
      if (mongoDb) {
        mongoDb.collection("dailyOperations").insertOne(newOp as any).catch((err) => {
          console.error("Failed background write to MongoDB dailyOperations:", err);
        });
      }
      return newOp;
    },

    insertOneStrict: async (op: Omit<DailyOperation, "_id" | "createdAt" | "updatedAt">): Promise<DailyOperation> => {
      const db = JsonDb.get();
      const existing = db.dailyOperations.find(
        (o) => o.driverId === op.driverId && o.date === op.date && o.tenantId === op.tenantId
      );
      if (existing) {
        throw new Error(`A record already exists for driver on date ${op.date}`);
      }

      const uberPay = Math.max(0, op.income.uberPay || 0);
      const offlinePay = Math.max(0, op.income.offlinePay || 0);
      const totalIncome = uberPay + offlinePay;
      const fuel = Math.max(0, op.expenses.fuel || 0);
      const otherExpenses = Math.max(0, op.expenses.otherExpenses || 0);
      const totalExpenses = fuel + otherExpenses;
      const earnings = totalIncome - totalExpenses;
      const cashCollected = Math.max(0, op.cash.cashCollected || 0);
      const cashDeposit = Math.max(0, op.cash.cashDeposit || 0);
      const cashBefore = Math.max(0, op.cash.cashBefore || 0);
      const cashInHand = cashCollected - cashDeposit + cashBefore;

      const newOp: DailyOperation = {
        ...op,
        _id: "op_" + Math.random().toString(36).substr(2, 9),
        income: { uberPay, offlinePay, totalIncome },
        expenses: { fuel, otherExpenses, totalExpenses },
        cash: { cashCollected, cashDeposit, cashBefore, cashInHand },
        earnings,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await JsonDb.requireDb().collection("dailyOperations").insertOne(newOp as any);
      db.dailyOperations.push(newOp);
      return newOp;
    },

    updateOne: (id: string, updates: Partial<DailyOperation>): DailyOperation | null => {
      const db = JsonDb.get();
      const idx = db.dailyOperations.findIndex((o) => o._id === id);
      if (idx === -1) return null;

      const current = db.dailyOperations[idx];
      const merged = { ...current, ...updates };

      // Re-run standard math calculations on update
      const uberPay = Math.max(0, merged.income.uberPay || 0);
      const offlinePay = Math.max(0, merged.income.offlinePay || 0);
      const totalIncome = uberPay + offlinePay;

      const fuel = Math.max(0, merged.expenses.fuel || 0);
      const otherExpenses = Math.max(0, merged.expenses.otherExpenses || 0);
      const totalExpenses = fuel + otherExpenses;

      const earnings = totalIncome - totalExpenses;

      const cashCollected = Math.max(0, merged.cash.cashCollected || 0);
      const cashDeposit = Math.max(0, merged.cash.cashDeposit || 0);
      const cashBefore = Math.max(0, merged.cash.cashBefore || 0);
      const cashInHand = cashCollected - cashDeposit + cashBefore;

      const updatedOp: DailyOperation = {
        ...merged,
        income: { uberPay, offlinePay, totalIncome },
        expenses: { fuel, otherExpenses, totalExpenses },
        cash: { cashCollected, cashDeposit, cashBefore, cashInHand },
        earnings,
        updatedAt: new Date().toISOString(),
      };

      db.dailyOperations[idx] = updatedOp;
      
      if (mongoDb) {
        mongoDb.collection("dailyOperations").replaceOne({ _id: id as any }, updatedOp as any).catch((err) => {
          console.error("Failed background write to MongoDB dailyOperations update:", err);
        });
      }
      return updatedOp;
    },

    updateOneStrict: async (id: string, updates: Partial<DailyOperation>): Promise<DailyOperation | null> => {
      const db = JsonDb.get();
      const idx = db.dailyOperations.findIndex((o) => o._id === id);
      if (idx === -1) return null;

      const current = db.dailyOperations[idx];
      const merged = { ...current, ...updates };
      const uberPay = Math.max(0, merged.income.uberPay || 0);
      const offlinePay = Math.max(0, merged.income.offlinePay || 0);
      const totalIncome = uberPay + offlinePay;
      const fuel = Math.max(0, merged.expenses.fuel || 0);
      const otherExpenses = Math.max(0, merged.expenses.otherExpenses || 0);
      const totalExpenses = fuel + otherExpenses;
      const earnings = totalIncome - totalExpenses;
      const cashCollected = Math.max(0, merged.cash.cashCollected || 0);
      const cashDeposit = Math.max(0, merged.cash.cashDeposit || 0);
      const cashBefore = Math.max(0, merged.cash.cashBefore || 0);
      const cashInHand = cashCollected - cashDeposit + cashBefore;

      const updatedOp: DailyOperation = {
        ...merged,
        income: { uberPay, offlinePay, totalIncome },
        expenses: { fuel, otherExpenses, totalExpenses },
        cash: { cashCollected, cashDeposit, cashBefore, cashInHand },
        earnings,
        updatedAt: new Date().toISOString(),
      };

      await JsonDb.requireDb().collection("dailyOperations").replaceOne({ _id: id as any }, updatedOp as any);
      db.dailyOperations[idx] = updatedOp;
      return updatedOp;
    },

    delete: (id: string): boolean => {
      const db = JsonDb.get();
      const lengthBefore = db.dailyOperations.length;
      db.dailyOperations = db.dailyOperations.filter((o) => o._id !== id);
      
      if (mongoDb) {
        mongoDb.collection("dailyOperations").deleteOne({ _id: id as any }).catch((err) => {
          console.error("Failed background delete to MongoDB dailyOperations:", err);
        });
      }
      return db.dailyOperations.length < lengthBefore;
    },

    getPreviousApprovedCashInHand: (driverId: string, beforeDateStr: string, tenantId: string): number => {
      const db = JsonDb.get();
      const driverOps = db.dailyOperations.filter(
        (o) =>
          o.driverId === driverId &&
          o.date < beforeDateStr &&
          o.tenantId === tenantId &&
          (o.status === "Approved" || o.status === "Submitted" || o.status === "Reviewed")
      );
      if (driverOps.length === 0) return 0;
      
      // Sort by date descending
      driverOps.sort((a, b) => b.date.localeCompare(a.date));
      return driverOps[0].cash.cashInHand;
    }
  };

  // --- COLLECTION: auditLogs ---
  public static auditLogs = {
    find: (filter: Partial<AuditLog> = {}): AuditLog[] => {
      const all = JsonDb.get().auditLogs;
      return all.filter((log) => {
        for (const key in filter) {
          if (log[key as keyof AuditLog] !== filter[key as keyof AuditLog]) {
            return false;
          }
        }
        return true;
      });
    }
  };

  public static passwordResetTokens = {
    find: (filter: Partial<PasswordResetToken> = {}): PasswordResetToken[] => {
      const all = JsonDb.get().passwordResetTokens || [];
      return all.filter((token) => {
        for (const key in filter) {
          if (token[key as keyof PasswordResetToken] !== filter[key as keyof PasswordResetToken]) {
            return false;
          }
        }
        return true;
      });
    },
    findOne: (filter: Partial<PasswordResetToken>): PasswordResetToken | null => {
      const results = JsonDb.passwordResetTokens.find(filter);
      return results.length > 0 ? results[0] : null;
    },
    insertOneStrict: async (token: Omit<PasswordResetToken, "_id" | "createdAt">): Promise<PasswordResetToken> => {
      const db = JsonDb.get();
      const newToken: PasswordResetToken = {
        ...token,
        _id: "prt_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
      };
      await JsonDb.requireDb().collection("passwordResetTokens").insertOne(newToken as any);
      db.passwordResetTokens.unshift(newToken);
      return newToken;
    },
    updateOneStrict: async (id: string, updates: Partial<PasswordResetToken>): Promise<PasswordResetToken | null> => {
      const db = JsonDb.get();
      const idx = db.passwordResetTokens.findIndex((token) => token._id === id);
      if (idx === -1) return null;
      const updatedToken = {
        ...db.passwordResetTokens[idx],
        ...updates,
      };
      await JsonDb.requireDb().collection("passwordResetTokens").replaceOne({ _id: id as any }, updatedToken as any);
      db.passwordResetTokens[idx] = updatedToken;
      return updatedToken;
    }
  };

  // --- COLLECTION: vehicles ---
  public static vehicles = {
    find: (filter: Partial<Vehicle> = {}): Vehicle[] => {
      const all = JsonDb.get().vehicles || [];
      return all.filter((v) => {
        for (const key in filter) {
          if (v[key as keyof Vehicle] !== filter[key as keyof Vehicle]) {
            return false;
          }
        }
        return true;
      });
    },
    findOne: (filter: Partial<Vehicle>): Vehicle | null => {
      const results = JsonDb.vehicles.find(filter);
      return results.length > 0 ? results[0] : null;
    },
    insertOne: (vehicle: Omit<Vehicle, "_id" | "createdAt" | "updatedAt">): Vehicle => {
      const db = JsonDb.get();
      if (!db.vehicles) db.vehicles = [];
      const newVehicle: Vehicle = {
        ...vehicle,
        _id: "vh_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.vehicles.push(newVehicle);
      
      if (mongoDb) {
        mongoDb.collection("vehicles").insertOne(newVehicle as any).catch((err) => {
          console.error("Failed background write to MongoDB vehicles:", err);
        });
      }
      return newVehicle;
    },
    insertOneStrict: async (vehicle: Omit<Vehicle, "_id" | "createdAt" | "updatedAt">): Promise<Vehicle> => {
      const db = JsonDb.get();
      if (!db.vehicles) db.vehicles = [];
      const newVehicle: Vehicle = {
        ...vehicle,
        _id: "vh_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await JsonDb.requireDb().collection("vehicles").insertOne(newVehicle as any);
      db.vehicles.push(newVehicle);
      return newVehicle;
    },
    updateOne: (id: string, updates: Partial<Vehicle>): Vehicle | null => {
      const db = JsonDb.get();
      if (!db.vehicles) db.vehicles = [];
      const idx = db.vehicles.findIndex((v) => v._id === id);
      if (idx === -1) return null;
      const updated = {
        ...db.vehicles[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      db.vehicles[idx] = updated;

      if (mongoDb) {
        mongoDb.collection("vehicles").replaceOne({ _id: id as any }, updated as any).catch((err) => {
          console.error("Failed background write to MongoDB vehicles update:", err);
        });
      }
      return updated;
    },
    updateOneStrict: async (id: string, updates: Partial<Vehicle>): Promise<Vehicle | null> => {
      const db = JsonDb.get();
      if (!db.vehicles) db.vehicles = [];
      const idx = db.vehicles.findIndex((v) => v._id === id);
      if (idx === -1) return null;
      const updated = {
        ...db.vehicles[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await JsonDb.requireDb().collection("vehicles").replaceOne({ _id: id as any }, updated as any);
      db.vehicles[idx] = updated;
      return updated;
    }
  };

  // --- COLLECTION: driverLocations ---
  public static driverLocations = {
    find: (filter: Partial<DriverLocation> = {}): DriverLocation[] => {
      const all = JsonDb.get().driverLocations || [];
      return all.filter((dl) => {
        for (const key in filter) {
          if (dl[key as keyof DriverLocation] !== filter[key as keyof DriverLocation]) {
            return false;
          }
        }
        return true;
      });
    },
    findOne: (filter: Partial<DriverLocation>): DriverLocation | null => {
      const results = JsonDb.driverLocations.find(filter);
      return results.length > 0 ? results[0] : null;
    },
    insertOne: (dl: Omit<DriverLocation, "_id" | "createdAt">): DriverLocation => {
      const db = JsonDb.get();
      if (!db.driverLocations) db.driverLocations = [];
      const newDl: DriverLocation = {
        ...dl,
        _id: "loc_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
      };
      db.driverLocations.push(newDl);

      if (mongoDb) {
        mongoDb.collection("driverLocations").insertOne(newDl as any).catch((err) => {
          console.error("Failed background write to MongoDB driverLocations:", err);
        });
      }
      return newDl;
    }
  };

  // --- COLLECTION: trips ---
  public static trips = {
    find: (filter: Partial<Trip> = {}): Trip[] => {
      const all = JsonDb.get().trips || [];
      return all.filter((t) => {
        for (const key in filter) {
          if (t[key as keyof Trip] !== filter[key as keyof Trip]) {
            return false;
          }
        }
        return true;
      });
    },
    findOne: (filter: Partial<Trip>): Trip | null => {
      const results = JsonDb.trips.find(filter);
      return results.length > 0 ? results[0] : null;
    },
    insertOne: (trip: Omit<Trip, "_id" | "createdAt" | "updatedAt">): Trip => {
      const db = JsonDb.get();
      if (!db.trips) db.trips = [];
      const newTrip: Trip = {
        ...trip,
        _id: "trip_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      db.trips.push(newTrip);

      if (mongoDb) {
        mongoDb.collection("trips").insertOne(newTrip as any).catch((err) => {
          console.error("Failed background write to MongoDB trips:", err);
        });
      }
      return newTrip;
    },
    insertOneStrict: async (trip: Omit<Trip, "_id" | "createdAt" | "updatedAt">): Promise<Trip> => {
      const db = JsonDb.get();
      if (!db.trips) db.trips = [];
      const newTrip: Trip = {
        ...trip,
        _id: "trip_" + Math.random().toString(36).substr(2, 9),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await JsonDb.requireDb().collection("trips").insertOne(newTrip as any);
      db.trips.push(newTrip);
      return newTrip;
    },
    updateOne: (id: string, updates: Partial<Trip>): Trip | null => {
      const db = JsonDb.get();
      if (!db.trips) db.trips = [];
      const idx = db.trips.findIndex((t) => t._id === id);
      if (idx === -1) return null;
      const updated = {
        ...db.trips[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      db.trips[idx] = updated;

      if (mongoDb) {
        mongoDb.collection("trips").replaceOne({ _id: id as any }, updated as any).catch((err) => {
          console.error("Failed background write to MongoDB trips update:", err);
        });
      }
      return updated;
    },
    updateOneStrict: async (id: string, updates: Partial<Trip>): Promise<Trip | null> => {
      const db = JsonDb.get();
      if (!db.trips) db.trips = [];
      const idx = db.trips.findIndex((t) => t._id === id);
      if (idx === -1) return null;
      const updated = {
        ...db.trips[idx],
        ...updates,
        updatedAt: new Date().toISOString(),
      };
      await JsonDb.requireDb().collection("trips").replaceOne({ _id: id as any }, updated as any);
      db.trips[idx] = updated;
      return updated;
    }
  };
}
export { DEFAULT_TENANT_ID };
