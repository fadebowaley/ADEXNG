import { Router, Request, Response } from "express";
import { JsonDb } from "../db/jsonDb";
import { authenticateToken, requireAdmin } from "./authMiddleware";

const router = Router();

// Auth is required for all vehicle actions
router.use(authenticateToken);

// GET /vehicles (Admin can view all, drivers can query their assigned vehicle)
router.get("/", (req: Request, res: Response): void => {
  try {
    const userPayload = (req as any).user;
    const tenantId = (req as any).tenantId || "tenant_default";

    // Filtering & Pagination
    const search = (req.query.search as string || "").toLowerCase();
    const page = parseInt(req.query.page as string || "1", 10);
    const limit = parseInt(req.query.limit as string || "10", 10);

    let allVehicles = JsonDb.vehicles.find({ tenantId });

    // Filter by search (plate, model, vehicleType)
    if (search) {
      allVehicles = allVehicles.filter(
        (v) =>
          v.vehicleNumber.toLowerCase().includes(search) ||
          v.model.toLowerCase().includes(search) ||
          v.vehicleType.toLowerCase().includes(search)
      );
    }

    // Sort by plate number
    allVehicles.sort((a, b) => a.vehicleNumber.localeCompare(b.vehicleNumber));

    // Pagination
    const totalItems = allVehicles.length;
    const startIndex = (page - 1) * limit;
    const paginatedVehicles = allVehicles.slice(startIndex, startIndex + limit);

    // Enrich with driver name
    const enrichedVehicles = paginatedVehicles.map((v) => {
      let driverName = "Unassigned";
      if (v.driverId) {
        const driver = JsonDb.drivers.findOne({ _id: v.driverId, tenantId });
        if (driver) {
          driverName = driver.fullName;
        }
      }
      return {
        ...v,
        driverName,
      };
    });

    res.json({
      vehicles: enrichedVehicles,
      pagination: {
        totalItems,
        page,
        limit,
        totalPages: Math.ceil(totalItems / limit),
      },
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to retrieve vehicles" });
  }
});

// GET /vehicles/:id
router.get("/:id", (req: Request, res: Response): void => {
  try {
    const vehicleId = req.params.id;
    const tenantId = (req as any).tenantId || "tenant_default";

    const vehicle = JsonDb.vehicles.findOne({ _id: vehicleId, tenantId });
    if (!vehicle) {
      res.status(404).json({ error: "Vehicle not found" });
      return;
    }

    let driverName = "Unassigned";
    if (vehicle.driverId) {
      const driver = JsonDb.drivers.findOne({ _id: vehicle.driverId, tenantId });
      if (driver) {
        driverName = driver.fullName;
      }
    }

    res.json({
      ...vehicle,
      driverName,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to fetch vehicle" });
  }
});

// POST /vehicles (Admin only)
router.post("/", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId || "tenant_default";
    const { vehicleNumber, vehicleType, model, driverId } = req.body;

    if (!vehicleNumber || !vehicleType || !model) {
      res.status(400).json({ error: "Vehicle plate, type, and model are required" });
      return;
    }

    // Check unique plate number
    const existing = JsonDb.vehicles.findOne({ vehicleNumber: vehicleNumber.toUpperCase(), tenantId });
    if (existing) {
      res.status(400).json({ error: `Vehicle with plate ${vehicleNumber} already exists` });
      return;
    }

    const newVehicle = await JsonDb.vehicles.insertOneStrict({
      driverId: driverId || "",
      vehicleNumber: vehicleNumber.toUpperCase(),
      vehicleType,
      model,
      isActive: true,
      tenantId,
    });

    JsonDb.log(admin.userId, "VEHICLE_CREATE", `Created vehicle ${vehicleNumber} (${model})`, tenantId);

    res.status(201).json({
      message: "Vehicle created successfully",
      vehicle: newVehicle,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to create vehicle" });
  }
});

// PATCH /vehicles/:id (Admin only)
router.patch("/:id", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId || "tenant_default";
    const vehicleId = req.params.id;
    const { vehicleNumber, vehicleType, model, driverId, isActive } = req.body;

    const vehicle = JsonDb.vehicles.findOne({ _id: vehicleId, tenantId });
    if (!vehicle) {
      res.status(404).json({ error: "Vehicle not found" });
      return;
    }

    const updates: Partial<any> = {};
    if (vehicleNumber !== undefined) updates.vehicleNumber = vehicleNumber.toUpperCase();
    if (vehicleType !== undefined) updates.vehicleType = vehicleType;
    if (model !== undefined) updates.model = model;
    if (driverId !== undefined) updates.driverId = driverId;
    if (isActive !== undefined) updates.isActive = isActive;

    const updated = await JsonDb.vehicles.updateOneStrict(vehicleId, updates);

    // Also update driver's vehicle assignment if assigned
    if (driverId && isActive !== false) {
      const driver = JsonDb.drivers.findOne({ _id: driverId, tenantId });
      if (driver && driver.vehicleNumber !== vehicle.vehicleNumber) {
        await JsonDb.drivers.updateOneStrict(driverId, { vehicleNumber: (vehicleNumber || vehicle.vehicleNumber).toUpperCase() });
      }
    }

    JsonDb.log(admin.userId, "VEHICLE_UPDATE", `Updated vehicle ${vehicle.vehicleNumber} (${vehicleId})`, tenantId);

    res.json({
      message: "Vehicle updated successfully",
      vehicle: updated,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update vehicle" });
  }
});

// DELETE /vehicles/:id (Admin only - deactivate/safe remove)
router.delete("/:id", requireAdmin, async (req: Request, res: Response): Promise<void> => {
  try {
    const admin = (req as any).user;
    const tenantId = (req as any).tenantId || "tenant_default";
    const vehicleId = req.params.id;

    const vehicle = JsonDb.vehicles.findOne({ _id: vehicleId, tenantId });
    if (!vehicle) {
      res.status(404).json({ error: "Vehicle not found" });
      return;
    }

    await JsonDb.vehicles.updateOneStrict(vehicleId, { isActive: false });

    JsonDb.log(admin.userId, "VEHICLE_DISABLE", `Deactivated vehicle ${vehicle.vehicleNumber}`, tenantId);

    res.json({ message: "Vehicle deactivated successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to deactivate vehicle" });
  }
});

export default router;
