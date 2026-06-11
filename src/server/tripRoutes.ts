import { Router, Request, Response } from "express";
import { JsonDb } from "../db/jsonDb";
import { authenticateToken, requireAdmin } from "./authMiddleware";
import { getLagosDateString } from "../utils/lagosDate";

const router = Router();

router.use(authenticateToken);

// POST /trips/start - Driver triggers a new trip
router.post("/start", async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;

    let driverId = req.body.driverId;
    let driverProfile = null;

    if (user.role === "Driver") {
      driverProfile = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driverProfile) {
        res.status(404).json({ error: "Driver profile not found linked to this user account" });
        return;
      }
      driverId = driverProfile._id;
    } else {
      if (!driverId) {
        res.status(400).json({ error: "driverId is required when managing trips as Administrator" });
        return;
      }
      driverProfile = JsonDb.drivers.findOne({ _id: driverId, tenantId });
    }

    const { startLocation, vehicleId } = req.body;
    if (!startLocation || startLocation.latitude === undefined || startLocation.longitude === undefined) {
      res.status(400).json({ error: "startLocation with latitude and longitude is required" });
      return;
    }

    // Derive active vehicle if not provided
    let activeVehicleId = vehicleId;
    if (!activeVehicleId && driverProfile) {
      const activeVehicle = JsonDb.vehicles.findOne({ driverId: driverProfile._id, tenantId }) || 
                            JsonDb.vehicles.findOne({ driverId: driverProfile._id });
      activeVehicleId = activeVehicle ? activeVehicle._id : "vh_unknown";
    }

    // Check if there is already an Active trip for this driver, to prevent duplicates
    const ongoingTrips = JsonDb.trips.find({ driverId, status: "Active", tenantId });
    if (ongoingTrips.length > 0) {
      res.status(400).json({ error: "You already have an active trip running. Complete or pause it first." });
      return;
    }

    const startPoint = {
      latitude: Number(startLocation.latitude),
      longitude: Number(startLocation.longitude),
      timestamp: new Date().toISOString(),
    };

    const newTrip = await JsonDb.trips.insertOneStrict({
      driverId,
      vehicleId: activeVehicleId || "vh_unknown",
      startLocation: {
        latitude: Number(startLocation.latitude),
        longitude: Number(startLocation.longitude),
        address: startLocation.address || "Start coordinates location",
      },
      routePoints: [startPoint],
      startTime: new Date().toISOString(),
      totalDistance: 0,
      duration: 0,
      status: "Active",
      tenantId,
    });

    JsonDb.log(user.userId, "TRIP_START", `Driver started trip ${newTrip._id}`, tenantId);

    res.status(201).json({ success: true, trip: newTrip });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /trips/:id/pause - Pause an active trip
router.post("/:id/pause", async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;
    const tripId = req.params.id;

    const trip = JsonDb.trips.findOne({ _id: tripId, tenantId });
    if (!trip) {
      res.status(404).json({ error: "Trip not found" });
      return;
    }

    // Security validation
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver || driver._id !== trip.driverId) {
        res.status(403).json({ error: "Access denied. Cannot pause another driver's trip." });
        return;
      }
    }

    if (trip.status !== "Active") {
      res.status(400).json({ error: `Cannot pause trip. Current status is ${trip.status}` });
      return;
    }

    const updatedTrip = await JsonDb.trips.updateOneStrict(tripId, {
      status: "Paused",
      updatedAt: new Date().toISOString(),
    });

    res.json({ success: true, trip: updatedTrip });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /trips/:id/resume - Resume a paused trip
router.post("/:id/resume", async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;
    const tripId = req.params.id;

    const trip = JsonDb.trips.findOne({ _id: tripId, tenantId });
    if (!trip) {
      res.status(404).json({ error: "Trip not found" });
      return;
    }

    // Security validation
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver || driver._id !== trip.driverId) {
        res.status(403).json({ error: "Access denied. Cannot resume another driver's trip." });
        return;
      }
    }

    if (trip.status !== "Paused") {
      res.status(400).json({ error: `Cannot resume trip. Current status is ${trip.status}` });
      return;
    }

    const updatedTrip = await JsonDb.trips.updateOneStrict(tripId, {
      status: "Active",
      updatedAt: new Date().toISOString(),
    });

    res.json({ success: true, trip: updatedTrip });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// POST /trips/:id/complete - Complete active/paused trip
router.post("/:id/complete", async (req: Request, res: Response): Promise<void> => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;
    const tripId = req.params.id;
    const { endLocation } = req.body;

    const trip = JsonDb.trips.findOne({ _id: tripId, tenantId });
    if (!trip) {
      res.status(404).json({ error: "Trip not found" });
      return;
    }

    // Security validation
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver || driver._id !== trip.driverId) {
        res.status(403).json({ error: "Access denied. Cannot complete another driver's trip." });
        return;
      }
    }

    if (trip.status !== "Active" && trip.status !== "Paused") {
      res.status(400).json({ error: `Cannot complete trip. Current status is ${trip.status}` });
      return;
    }

    const endTime = new Date().toISOString();
    const duration = Math.round((new Date(endTime).getTime() - new Date(trip.startTime).getTime()) / 1000); // duration in seconds

    // Calculate end coordinate endpoints
    let finalEndLocation = trip.endLocation;
    if (endLocation && endLocation.latitude !== undefined && endLocation.longitude !== undefined) {
      finalEndLocation = {
        latitude: Number(endLocation.latitude),
        longitude: Number(endLocation.longitude),
        address: endLocation.address || "End coordinates destination",
      };
    } else if (trip.routePoints && trip.routePoints.length > 0) {
      // default end location is the last uploaded point
      const lastPoint = trip.routePoints[trip.routePoints.length - 1];
      finalEndLocation = {
        latitude: lastPoint.latitude,
        longitude: lastPoint.longitude,
        address: "Last recorded point",
      };
    }

    const updatedTrip = await JsonDb.trips.updateOneStrict(tripId, {
      status: "Completed",
      endTime,
      duration,
      endLocation: finalEndLocation,
      updatedAt: endTime,
    });

    JsonDb.log(user.userId, "TRIP_COMPLETE", `Trip ${tripId} marked completed. Total distance: ${trip.totalDistance} km`, tenantId);

    res.json({ success: true, trip: updatedTrip });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /trips - Retrieve all trips with role constraints and filters
router.get("/", (req: Request, res: Response): void => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;
    const { status, driverId, vehicleId } = req.query;

    let trips = JsonDb.trips.find({ tenantId });

    // Driver restriction
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver) {
        res.json([]);
        return;
      }
      trips = trips.filter((t) => t.driverId === driver._id);
    } else if (driverId) {
      // Admins can filter by specific driver
      trips = trips.filter((t) => t.driverId === driverId);
    }

    if (status) {
      trips = trips.filter((t) => t.status === status);
    }

    if (vehicleId) {
      trips = trips.filter((t) => t.vehicleId === vehicleId);
    }

    // Sort newest first
    trips.sort((a, b) => b.startTime.localeCompare(a.startTime));

    // Enrich trips with driver details
    const enrichedTrips = trips.map((trip) => {
      const driver = JsonDb.drivers.findOne({ _id: trip.driverId, tenantId });
      return {
        ...trip,
        driverName: driver ? driver.fullName : "Unknown Driver",
        vehicleNumber: driver ? driver.vehicleNumber : "N/A",
      };
    });

    res.json(enrichedTrips);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/dashboard/summary", requireAdmin, (req: Request, res: Response): void => {
  try {
    const tenantId = (req as any).tenantId;
    const { status, driverId, vehicleId, date } = req.query;

    let trips = JsonDb.trips.find({ tenantId });

    if (driverId) {
      trips = trips.filter((trip) => trip.driverId === driverId);
    }
    if (vehicleId) {
      trips = trips.filter((trip) => trip.vehicleId === vehicleId);
    }
    if (status && status !== "All") {
      trips = trips.filter((trip) => trip.status === status);
    }
    if (date) {
      const targetDate = date as string;
      trips = trips.filter((trip) => getLagosDateString(trip.startTime) === targetDate);
    }

    trips.sort((a, b) => b.startTime.localeCompare(a.startTime));

    const enriched = trips.map((trip) => {
      const driver = JsonDb.drivers.findOne({ _id: trip.driverId, tenantId });
      const vehicle = JsonDb.vehicles.findOne({ _id: trip.vehicleId, tenantId });
      return {
        ...trip,
        driverName: driver?.fullName || "Unknown Driver",
        driverCode: driver?.driverCode || "N/A",
        vehicleNumber: vehicle?.vehicleNumber || driver?.vehicleNumber || "N/A",
        vehicleModel: vehicle ? `${vehicle.model} (${vehicle.vehicleType})` : "Unassigned vehicle",
        lagosDate: getLagosDateString(trip.startTime),
      };
    });

    res.json({
      date: (date as string) || getLagosDateString(),
      summary: {
        totalTrips: enriched.length,
        activeTrips: enriched.filter((trip) => trip.status === "Active").length,
        completedTrips: enriched.filter((trip) => trip.status === "Completed").length,
        pausedTrips: enriched.filter((trip) => trip.status === "Paused").length,
        totalDistance: enriched.reduce((sum, trip) => sum + (trip.totalDistance || 0), 0),
      },
      trips: enriched,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to load trip dashboard summary" });
  }
});

// GET /trips/driver/:driverId - Retrieve trips for a specific driver
router.get("/driver/:driverId", (req: Request, res: Response): void => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;
    const targetDriverId = req.params.driverId;

    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver || driver._id !== targetDriverId) {
        res.status(403).json({ error: "Access denied. Cannot view another driver's trip sheet logs." });
        return;
      }
    }

    const trips = JsonDb.trips.find({ driverId: targetDriverId, tenantId });
    trips.sort((a, b) => b.startTime.localeCompare(a.startTime));

    res.json(trips);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// GET /trips/:id - Retrieve specific trip by ID
router.get("/:id", (req: Request, res: Response): void => {
  try {
    const user = (req as any).user;
    const tenantId = (req as any).tenantId;
    const tripId = req.params.id;

    const trip = JsonDb.trips.findOne({ _id: tripId, tenantId });
    if (!trip) {
      res.status(404).json({ error: "Trip not found" });
      return;
    }

    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user.userId, tenantId });
      if (!driver || driver._id !== trip.driverId) {
        res.status(403).json({ error: "Access denied." });
        return;
      }
    }

    const driver = JsonDb.drivers.findOne({ _id: trip.driverId, tenantId });

    res.json({
      ...trip,
      driverName: driver ? driver.fullName : "Unknown Driver",
      vehicleNumber: driver ? driver.vehicleNumber : "N/A",
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
