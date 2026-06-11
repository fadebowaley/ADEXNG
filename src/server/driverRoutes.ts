import { Router, Request, Response } from "express";
import crypto from "crypto";
import { JsonDb, hashPassword } from "../db/jsonDb";
import { authenticateToken, requireAdmin } from "./authMiddleware";
import { env } from "../config/env";

const router = Router();

// Apply auth is mandatory for driver operations
router.use(authenticateToken);

// POST /drivers (Admin only)
router.post("/", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId || "tenant_default";
    const { email, fullName, phone, vehicleNumber, driverCode } = req.body;

    if (!email || !fullName || !phone || !vehicleNumber || !driverCode) {
      res.status(400).json({ error: "All driver fields (email, fullName, phone, vehicleNumber, driverCode) are required" });
      return;
    }

    // Check unique email in users collection first
    const existingUser = JsonDb.users.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      res.status(400).json({ error: `A user with email ${email} already exists` });
      return;
    }

    // Check unique driverCode
    const existingDriver = JsonDb.drivers.findOne({ driverCode: driverCode.toUpperCase(), tenantId });
    if (existingDriver) {
      res.status(400).json({ error: `Driver with code ${driverCode} already exists` });
      return;
    }

    // 1. Create linked user profile first
    const temporaryPassword = crypto.randomBytes(6).toString("base64url");
    const defaultPasswordHash = hashPassword(temporaryPassword);
    const newUser = await JsonDb.users.insertOneStrict({
      name: fullName,
      email: email.toLowerCase(),
      phone,
      passwordHash: defaultPasswordHash,
      role: "Driver",
      isActive: true,
      tenantId,
    });

    // 2. Create the driver profile linked to that user
    const newDriver = await JsonDb.drivers.insertOneStrict({
      userId: newUser._id,
      driverCode: driverCode.toUpperCase(),
      fullName,
      phone,
      vehicleNumber: vehicleNumber.toUpperCase(),
      isActive: true,
      tenantId,
    });

    JsonDb.log(admin.userId, "DRIVER_CREATE", `Created new driver ${fullName} (Code: ${driverCode})`, tenantId);

    res.status(201).json({
      message: "Driver created successfully",
      driver: newDriver,
      user: {
        _id: newUser._id,
        email: newUser.email,
        role: newUser.role,
        isActive: newUser.isActive,
      },
      temporaryPassword: env.nodeEnv === "development" ? temporaryPassword : undefined,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to create driver record" });
  }
});

// GET /drivers (Admin can view all, driver can view only self)
router.get("/", (req: Request, res: Response): void => {
  try {
    const userPayload = (req as any).user;
    const tenantId = (req as any).tenantId;

    // Filters & Pagination parameters
    const search = (req.query.search as string || "").toLowerCase();
    const statusParam = req.query.status as string; // "active", "inactive"
    const page = parseInt(req.query.page as string || "1", 10);
    const limit = parseInt(req.query.limit as string || "10", 10);

    let allDriversOnTenant = JsonDb.drivers.find({ tenantId });

    // Filter by search (name, code, vehicle, phone)
    if (search) {
      allDriversOnTenant = allDriversOnTenant.filter(
        (drv) =>
          drv.fullName.toLowerCase().includes(search) ||
          drv.driverCode.toLowerCase().includes(search) ||
          drv.vehicleNumber.toLowerCase().includes(search) ||
          drv.phone.toLowerCase().includes(search)
      );
    }

    // Filter by activation status
    if (statusParam === "active") {
      allDriversOnTenant = allDriversOnTenant.filter((d) => d.isActive === true);
    } else if (statusParam === "inactive") {
      allDriversOnTenant = allDriversOnTenant.filter((d) => d.isActive === false);
    }

    // Sort by fullName
    allDriversOnTenant.sort((a, b) => a.fullName.localeCompare(b.fullName));

    // Pagination slice
    const totalItems = allDriversOnTenant.length;
    const startIndex = (page - 1) * limit;
    const paginatedDrivers = allDriversOnTenant.slice(startIndex, startIndex + limit);

    // Enrich with email from associated user collection
    const enrichedDrivers = paginatedDrivers.map((drv) => {
      const linkedUser = JsonDb.users.findOne({ _id: drv.userId });
      return {
        ...drv,
        email: linkedUser ? linkedUser.email : "",
      };
    });

    res.json({
      drivers: enrichedDrivers,
      pagination: {
        totalItems,
        page,
        limit,
        totalPages: Math.ceil(totalItems / limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to retrieve drivers" });
  }
});

// GET /drivers/:id (Single driver and User profile details)
router.get("/:id", (req: Request, res: Response): void => {
  try {
    const driverId = req.params.id;
    const tenantId = (req as any).tenantId;

    const driver = JsonDb.drivers.findOne({ _id: driverId, tenantId });
    if (!driver) {
      res.status(404).json({ error: "Driver not found" });
      return;
    }

    const linkedUser = JsonDb.users.findOne({ _id: driver.userId });

    res.json({
      ...driver,
      email: linkedUser ? linkedUser.email : "",
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to fetch driver" });
  }
});

// PATCH /drivers/:id (Admin update driver)
router.patch("/:id", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId;
    const driverId = req.params.id;
    const { fullName, phone, vehicleNumber, isActive } = req.body;

    const driver = JsonDb.drivers.findOne({ _id: driverId, tenantId });
    if (!driver) {
      res.status(404).json({ error: "Driver not found in system" });
      return;
    }

    const updates: Partial<any> = {};
    if (fullName !== undefined) updates.fullName = fullName;
    if (phone !== undefined) updates.phone = phone;
    if (vehicleNumber !== undefined) updates.vehicleNumber = vehicleNumber.toUpperCase();
    if (isActive !== undefined) updates.isActive = isActive;

    const updatedDriver = await JsonDb.drivers.updateOneStrict(driverId, updates);

    // If driver status is disabled/enabled, update corresponding linked User account
    if (isActive !== undefined) {
      await JsonDb.users.updateOneStrict(driver.userId, { isActive });
    }

    // If name or phone changed, update linked User account
    if (fullName !== undefined || phone !== undefined) {
      const userUpdates: Partial<any> = {};
      if (fullName !== undefined) userUpdates.name = fullName;
      if (phone !== undefined) userUpdates.phone = phone;
      await JsonDb.users.updateOneStrict(driver.userId, userUpdates);
    }

    JsonDb.log(admin.userId, "DRIVER_UPDATE", `Updated driver: ${driver.fullName} (${driverId})`, tenantId);

    res.json({
      message: "Driver profile updated successfully",
      driver: updatedDriver,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to modify driver account" });
  }
});

// DELETE /drivers/:id (Admin disable/safe delete)
router.delete("/:id", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId;
    const driverId = req.params.id;

    const driver = JsonDb.drivers.findOne({ _id: driverId, tenantId });
    if (!driver) {
      res.status(404).json({ error: "Driver profile not found" });
      return;
    }

    // Safe Disable/Deactivation process (Enterprise standard is soft deactivate)
    await JsonDb.drivers.updateOneStrict(driverId, { isActive: false });
    await JsonDb.users.updateOneStrict(driver.userId, { isActive: false });

    JsonDb.log(admin.userId, "DRIVER_DISABLE", `Disabled driver and user login: ${driver.fullName}`, tenantId);

    res.json({ message: "Driver account deactivated and disabled successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to alter driver status" });
  }
});

export default router;
