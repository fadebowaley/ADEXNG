import { Router, Request, Response } from "express";
import { JsonDb } from "../db/jsonDb";
import { authenticateToken, requireAdmin } from "./authMiddleware";
import { DriverLocation } from "../types";
import { env } from "../config/env";
import { getLagosDateString } from "../utils/lagosDate";

const router = Router();

router.use(authenticateToken);

// Haversine formula to compute distance in km
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// POST /locations/update - Update location for an active driver session
router.post("/update", (req: Request, res: Response): void => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;

    let driverId = req.body.driverId;
    
    // Security override: derives identity from session for non-Admin users
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver) {
        res.status(404).json({ error: "Driver profile not found linked to this account" });
        return;
      }
      driverId = driver._id;
    } else {
      if (!driverId) {
        res.status(400).json({ error: "driverId is required when posting location updates as administrator" });
        return;
      }
    }

    const { latitude, longitude, accuracy, speed, heading, status } = req.body;

    if (latitude === undefined || longitude === undefined) {
      res.status(400).json({ error: "latitude and longitude are required" });
      return;
    }

    // Attempt to lookup vehicle number/id
    const vehicle = JsonDb.vehicles.findOne({ driverId, tenantId }) || 
                    JsonDb.vehicles.findOne({ driverId });
    const vehicleId = vehicle ? vehicle._id : "vh_unknown";

    // Lookup any active trip for this driver
    const activeTrips = JsonDb.trips.find({ driverId, status: "Active", tenantId });
    const activeTrip = activeTrips.length > 0 ? activeTrips[activeTrips.length - 1] : null;
    const tripId = activeTrip ? activeTrip._id : undefined;

    // Save location to driverLocations history log
    const recordedAt = new Date().toISOString();
    const computedStatus = status || (speed && speed > 1 ? "Moving" : "Idle");

    const newLocation = JsonDb.driverLocations.insertOne({
      driverId,
      vehicleId,
      tripId,
      latitude: Number(latitude),
      longitude: Number(longitude),
      accuracy: accuracy !== undefined ? Number(accuracy) : undefined,
      speed: speed !== undefined ? Number(speed) : undefined,
      heading: heading !== undefined ? Number(heading) : undefined,
      status: computedStatus as any,
      recordedAt,
      tenantId,
    });

    // If an active trip is ongoing, append current location to its routePoints and update distance
    if (activeTrip) {
      const routePoints = activeTrip.routePoints || [];
      const newPoint = {
        latitude: Number(latitude),
        longitude: Number(longitude),
        timestamp: recordedAt,
        speed: speed !== undefined ? Number(speed) : undefined,
      };

      let addedDistance = 0;
      if (routePoints.length > 0) {
        const lastPoint = routePoints[routePoints.length - 1];
        addedDistance = calculateDistance(
          lastPoint.latitude,
          lastPoint.longitude,
          Number(latitude),
          Number(longitude)
        );
      }

      const updatedRoutePoints = [...routePoints, newPoint];
      const updatedDistance = (activeTrip.totalDistance || 0) + addedDistance;
      const duration = Math.round((new Date(recordedAt).getTime() - new Date(activeTrip.startTime).getTime()) / 1000); // duration in seconds

      JsonDb.trips.updateOne(activeTrip._id, {
        routePoints: updatedRoutePoints,
        totalDistance: Number(updatedDistance.toFixed(3)),
        duration,
        updatedAt: recordedAt,
      });
    }

    res.json({ success: true, location: newLocation });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /locations/live - Live locations for all active drivers (Admin only)
router.get("/live", requireAdmin, (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;

    const allLocations = JsonDb.driverLocations.find({ tenantId });

    // Group locations to find only the single LATEST update for each driver
    const latestMap: Record<string, DriverLocation> = {};
    allLocations.forEach((loc) => {
      const existing = latestMap[loc.driverId];
      if (!existing || new Date(loc.recordedAt) > new Date(existing.recordedAt)) {
        latestMap[loc.driverId] = loc;
      }
    });

    const activeDrivers = JsonDb.drivers.find({ tenantId, isActive: true });
    
    // Format response combining driver details, vehicle stats, and shift data
    const liveVehicles = activeDrivers.map((driver) => {
      const loc = latestMap[driver._id];
      const vehicle = JsonDb.vehicles.findOne({ driverId: driver._id, tenantId }) || 
                      JsonDb.vehicles.findOne({ driverId: driver._id });
      
      const todayStr = getLagosDateString();
      const todayOp = JsonDb.dailyOperations.findOne({ driverId: driver._id, date: todayStr, tenantId });

      // Determine movement status based on timeout (5 minutes = Offline)
      let currentStatus: string = "Offline";
      let lastUpdated = "Never";
      
      if (loc) {
        lastUpdated = loc.recordedAt;
        const diffMs = Date.now() - new Date(loc.recordedAt).getTime();
        if (diffMs > 5 * 60 * 1000) {
          currentStatus = "Offline";
        } else {
          currentStatus = loc.status; // Moving, Idle, Parked, etc.
        }
      }

      // Check active trip
      const activeTrips = JsonDb.trips.find({ driverId: driver._id, status: "Active", tenantId });
      const activeTrip = activeTrips.length > 0 ? activeTrips[activeTrips.length - 1] : null;
      const currentTripStatus = activeTrips.length > 0 ? "On Trip" : "Idle";

      return {
        driverId: driver._id,
        driverName: driver.fullName,
        phone: driver.phone,
        vehicleNumber: vehicle ? vehicle.vehicleNumber : driver.vehicleNumber,
        vehicleModel: vehicle ? `${vehicle.model} (${vehicle.vehicleType})` : "Standard Cab",
        latitude: loc ? loc.latitude : undefined,
        longitude: loc ? loc.longitude : undefined,
        speed: loc ? loc.speed : 0,
        heading: loc ? loc.heading : 0,
        lastUpdated,
        movementStatus: currentStatus,
        tripStatus: currentTripStatus,
        activeTripId: activeTrip?._id,
        todayEarningsSum: todayOp ? todayOp.earnings : 0,
        todayCashInHand: todayOp ? todayOp.cash.cashInHand : 0,
      };
    });

    res.json(liveVehicles);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/map-config", requireAdmin, (req: Request, res: Response): void => {
  res.json({
    provider: "google-maps",
    apiKey: env.googleMapsApiKey || null,
    configured: Boolean(env.googleMapsApiKey),
  });
});

// GET /locations/driver/:driverId - Latest location & history log for specific driver
router.get("/driver/:driverId", (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const driverId = req.params.driverId;
    const user = (req as any).user;

    // Security check: Driver can only view their own coordinates log
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver || driver._id !== driverId) {
        res.status(403).json({ error: "Access denied. You can only access your own coordinate tracking logs." });
        return;
      }
    }

    const history = JsonDb.driverLocations.find({ driverId, tenantId });
    history.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

    res.json({
      latest: history[0] || null,
      history: history.slice(0, 100) // return last 100 points
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /locations/vehicle/:vehicleId - Location history for specific vehicle
router.get("/vehicle/:vehicleId", requireAdmin, (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const vehicleId = req.params.vehicleId;

    const history = JsonDb.driverLocations.find({ vehicleId, tenantId });
    history.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));

    res.json({
      latest: history[0] || null,
      history: history.slice(0, 100)
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /locations/history - Generalized coordinates log history for map rerouting/replay (Admin only)
router.get("/history", requireAdmin, (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const { driverId, vehicleId, tripId, date } = req.query;

    let history = JsonDb.driverLocations.find({ tenantId });

    if (driverId) {
      history = history.filter((h) => h.driverId === driverId);
    }
    if (vehicleId) {
      history = history.filter((h) => h.vehicleId === vehicleId);
    }
    if (tripId) {
      history = history.filter((h) => h.tripId === tripId);
    }
    if (date) {
      // Filter by calendar day YYYY-MM-DD
      const dateStr = date as string;
      history = history.filter((h) => h.recordedAt.startsWith(dateStr));
    }

    // Sort ascending (chronological order) for realistic map history replays
    history.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));

    res.json(history);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
