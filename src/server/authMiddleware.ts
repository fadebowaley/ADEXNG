import { Request, Response, NextFunction } from "express";
import { JwtUtil } from "../utils/jwt";
import { JsonDb } from "../db/jsonDb";

export interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    email: string;
    role: "Admin" | "Driver";
    tenantId: string;
  };
  tenantId?: string;
}

export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  // Default Tenant support
  const tenantIdHeader = req.headers["x-tenant-id"] as string;
  (req as any).tenantId = tenantIdHeader || "tenant_default";

  if (!token) {
    res.status(401).json({ error: "Access token required" });
    return;
  }

  const decoded = JwtUtil.verify<{ userId: string; email: string; role: "Admin" | "Driver"; tenantId: string }>(token);
  if (!decoded) {
    res.status(403).json({ error: "Invalid or expired access token" });
    return;
  }

  // Ensure active user
  const user = JsonDb.users.findOne({ _id: decoded.userId });
  if (!user || !user.isActive) {
    res.status(403).json({ error: "User is suspended or deleted" });
    return;
  }

  (req as any).user = decoded;
  (req as any).tenantId = decoded.tenantId || (req as any).tenantId;
  next();
};

export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  const user = (req as any).user;
  if (!user || user.role !== "Admin") {
    res.status(403).json({ error: "Access denied. Admin role required." });
    return;
  }
  next();
};

export const requireDriver = (req: Request, res: Response, next: NextFunction): void => {
  const user = (req as any).user;
  if (!user || user.role !== "Driver") {
    res.status(403).json({ error: "Access denied. Driver role required." });
    return;
  }
  next();
};
