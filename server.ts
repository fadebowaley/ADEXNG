import express, { Request, Response, NextFunction } from "express";
import path from "path";
import fs from "fs";
import http from "http";
import multer from "multer";
import authRoutes from "./src/server/authRoutes";
import driverRoutes from "./src/server/driverRoutes";
import dailyOperationsRoutes from "./src/server/dailyOperationsRoutes";
import monitoringRoutes from "./src/server/monitoringRoutes";
import locationRoutes from "./src/server/locationRoutes";
import tripRoutes from "./src/server/tripRoutes";
import vehicleRoutes from "./src/server/vehicleRoutes";
import { JsonDb, connectDb } from "./src/db/jsonDb";
import { env, isProduction } from "./src/config/env";
import { authenticateToken } from "./src/server/authMiddleware";

const app = express();
const server = http.createServer(app);
const PORT = env.port;

// Database initialization is handled asynchronously during boot

// Global Middlewares
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Express Custom Request Logger
app.use((req: Request, res: Response, next: NextFunction) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

// Register API Routes
app.use("/api/auth", authRoutes);
app.use("/api/drivers", driverRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/daily-operations", dailyOperationsRoutes);
app.use("/api/monitoring", monitoringRoutes);

// GPS Coordinate Tracking and Vehicle Monitoring Routes
app.use("/locations", locationRoutes);
app.use("/api/locations", locationRoutes);
app.use("/trips", tripRoutes);
app.use("/api/trips", tripRoutes);

// Configure local uploads folder storage
const uploadDir = path.join(process.cwd(), env.uploadDir);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, file.fieldname + "-" + uniqueSuffix + ext);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: env.uploadMaxFileSizeMb * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!env.uploadAllowedMimeTypes.includes(file.mimetype)) {
      cb(new Error("Unsupported file type"));
      return;
    }
    cb(null, true);
  }
});

// Route to handle receipt image/pdf uploads
app.post("/api/upload", authenticateToken, upload.single("file"), (req: Request, res: Response): void => {
  try {
    if (!req.file) {
      res.status(400).json({ error: "Please provide a file attachment to upload" });
      return;
    }
    const fileUrl = `/api/uploads/${req.file.filename}`;
    res.status(201).json({
      message: "File uploaded successfully",
      url: fileUrl,
      filename: req.file.filename,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed uploading file" });
  }
});

app.get("/api/uploads/:filename", authenticateToken, (req: Request, res: Response): void => {
  const targetFile = path.join(uploadDir, path.basename(req.params.filename));
  if (!fs.existsSync(targetFile)) {
    res.status(404).json({ error: "File not found" });
    return;
  }
  res.sendFile(targetFile);
});

app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    status: "healthy",
    tenant: env.tenantId,
    time: new Date().toISOString(),
    uploadProvider: env.uploadProvider,
    notificationsEnabled: env.notificationsEnabled,
  });
});

async function setupFrontend() {
  if (!isProduction) {
    console.log("Starting full-stack dev server using active Vite Dev middleware...");
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    // Use vite's connect instance as middleware
    app.use(vite.middlewares);
  } else {
    console.log("Serving pre-compiled frontend assets from /dist...");
    const distPath = path.join(process.cwd(), "dist");
    
    // Serve static files
    app.use(express.static(distPath));
    
    // Provide wildcard fallback for React Router pages
    app.get("*", (req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }
}

// Global server error fallback
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("Express Error Catch-All Details:", err);
  res.status(err.status || 500).json({
    error: err.message || "An unexpected system error occurred on the driver portal backend",
  });
});

connectDb()
  .then(() => {
    console.log("Runtime configuration loaded.", {
      nodeEnv: env.nodeEnv,
      port: env.port,
      uploadProvider: env.uploadProvider,
      notificationsEnabled: env.notificationsEnabled,
      emailNotificationsEnabled: env.emailNotificationsEnabled,
      smsNotificationsEnabled: env.smsNotificationsEnabled,
      appUrl: env.appUrl,
    });
    setupFrontend().then(() => {
      server.listen(PORT, "0.0.0.0", () => {
        console.log(`=======================================================`);
        console.log(`  Driver Operations PWA: http://localhost:${PORT}`);
        console.log(`  Mode: ${isProduction ? "Production" : "Development"}`);
        console.log(`=======================================================`);
      });
    });
  })
  .catch((err) => {
    console.error("Database connection failure. Exiting.", err);
    process.exit(1);
  });
