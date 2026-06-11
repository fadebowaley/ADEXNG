import { Router, Request, Response } from "express";
import crypto from "crypto";
import { JsonDb, hashPassword, verifyPassword } from "../db/jsonDb";
import { JwtUtil } from "../utils/jwt";
import { authenticateToken } from "./authMiddleware";
import { env } from "../config/env";

const router = Router();
const RESET_TOKEN_TTL_MS = 1000 * 60 * 30;

// POST /auth/login
router.post("/login", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, tenantId } = req.body;
    const activeTenant = tenantId || "tenant_default";

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const user = JsonDb.users.findOne({ email: email.toLowerCase() });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      // Log failed attempt of login (audit logs)
      JsonDb.log("system", "FAILED_LOGIN", `Failed login attempt for ${email}`, activeTenant);
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: "Your account has been deactivated" });
      return;
    }

    if (user.passwordHash && !user.passwordHash.startsWith("scrypt$")) {
      await JsonDb.users.updateOneStrict(user._id, {
        passwordHash: hashPassword(password),
      });
    }

    // Generate JWT payload
    const payload = {
      userId: user._id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    };

    const token = JwtUtil.sign(payload);

    // Fetch driver profile if user is a driver
    let driverProfile = null;
    if (user.role === "Driver") {
      driverProfile = JsonDb.drivers.findOne({ userId: user._id });
    }

    JsonDb.log(user._id, "USER_LOGIN", `${user.name} logged in successfully`, user.tenantId);

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        tenantId: user.tenantId,
      },
      driverProfile,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Internal server error" });
  }
});

// POST /auth/logout
router.post("/logout", authenticateToken, (req: Request, res: Response) => {
  const user = (req as any).user;
  if (user) {
    JsonDb.log(user.userId, "USER_LOGOUT", `User logged out`, user.tenantId);
  }
  res.json({ message: "Successfully logged out" });
});

// POST /auth/forgot-password
router.post("/forgot-password", async (req: Request, res: Response): Promise<void> => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "Email is required" });
      return;
    }

    const user = JsonDb.users.findOne({ email: email.toLowerCase() });
    const genericMessage = env.emailNotificationsEnabled
      ? "If this email exists in our records, password reset instructions have been queued for delivery."
      : "If this email exists in our records, a password reset token has been generated for support-assisted delivery.";

    if (!user) {
      res.json({ message: genericMessage });
      return;
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString();

    await JsonDb.passwordResetTokens.insertOneStrict({
      userId: user._id,
      tokenHash,
      expiresAt,
      tenantId: user.tenantId,
    });

    JsonDb.log(user._id, "FORGOT_PASSWORD_RESET_REQUEST", "Password reset token issued", user.tenantId);

    res.json({
      message: genericMessage,
      resetToken: env.nodeEnv === "development" ? rawToken : undefined,
      expiresAt: env.nodeEnv === "development" ? expiresAt : undefined,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed password recovery process" });
  }
});

// POST /auth/reset-password
router.post("/reset-password", async (req: Request, res: Response): Promise<void> => {
  try {
    const { token, newPassword } = req.body;

    if (!token || !newPassword) {
      res.status(400).json({ error: "Reset token and new password are required" });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters long" });
      return;
    }

    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    const resetRecord = JsonDb.passwordResetTokens.findOne({ tokenHash });

    if (!resetRecord || resetRecord.consumedAt || new Date(resetRecord.expiresAt).getTime() < Date.now()) {
      res.status(400).json({ error: "Reset token is invalid or expired" });
      return;
    }

    const user = JsonDb.users.findOne({ _id: resetRecord.userId });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    await JsonDb.users.updateOneStrict(user._id, {
      passwordHash: hashPassword(newPassword),
    });
    await JsonDb.passwordResetTokens.updateOneStrict(resetRecord._id, {
      consumedAt: new Date().toISOString(),
    });

    JsonDb.log(user._id, "PASSWORD_RESET_COMPLETE", "Password reset completed with token", user.tenantId);
    res.json({ message: "Password reset successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to reset password" });
  }
});

// POST /auth/change-password
router.post("/change-password", authenticateToken, async (req: Request, res: Response): Promise<void> => {
  try {
    const authUser = (req as any).user;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({ error: "Current and new passwords are required" });
      return;
    }

    const user = JsonDb.users.findOne({ _id: authUser.userId });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      res.status(401).json({ error: "Incorrect current password" });
      return;
    }

    if (newPassword.length < 8) {
      res.status(400).json({ error: "New password must be at least 8 characters long" });
      return;
    }

    await JsonDb.users.updateOneStrict(user._id, {
      passwordHash: hashPassword(newPassword),
    });

    JsonDb.log(user._id, "CHANGE_PASSWORD", `Password changed successfully`, user.tenantId);
    res.json({ message: "Password updated successfully" });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update password" });
  }
});

// PATCH /auth/profile
router.patch("/profile", authenticateToken, (req: Request, res: Response): void => {
  try {
    const userPayload = (req as any).user;
    const tenantId = (req as any).tenantId || "tenant_default";
    const { name, phone, avatarUrl, licenseUrl } = req.body;

    const user = JsonDb.users.findOne({ _id: userPayload.userId });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    const userUpdates: Partial<any> = {};
    if (name !== undefined) userUpdates.name = name;
    if (phone !== undefined) userUpdates.phone = phone;
    if (avatarUrl !== undefined) userUpdates.avatarUrl = avatarUrl;

    const updatedUser = JsonDb.users.updateOne(userPayload.userId, userUpdates);

    let updatedDriver = null;
    if (user.role === "Driver") {
      const driver = JsonDb.drivers.findOne({ userId: user._id, tenantId });
      if (driver) {
        const driverUpdates: Partial<any> = {};
        if (name !== undefined) driverUpdates.fullName = name;
        if (phone !== undefined) driverUpdates.phone = phone;
        if (avatarUrl !== undefined) driverUpdates.avatarUrl = avatarUrl;
        if (licenseUrl !== undefined) driverUpdates.licenseUrl = licenseUrl;

        updatedDriver = JsonDb.drivers.updateOne(driver._id, driverUpdates);
      }
    }

    res.json({
      message: "Profile updated successfully",
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        phone: updatedUser.phone,
        role: updatedUser.role,
        isActive: updatedUser.isActive,
        tenantId: updatedUser.tenantId,
        avatarUrl: updatedUser.avatarUrl
      },
      driverProfile: updatedDriver
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed to update profile" });
  }
});

export default router;
