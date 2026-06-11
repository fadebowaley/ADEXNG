import { Router, Request, Response } from "express";
import { JsonDb, hashPassword } from "../db/jsonDb";
import { JwtUtil } from "../utils/jwt";
import { authenticateToken } from "./authMiddleware";

const router = Router();

// POST /auth/login
router.post("/login", (req: Request, res: Response): void => {
  try {
    const { email, password, tenantId } = req.body;
    const activeTenant = tenantId || "tenant_default";

    if (!email || !password) {
      res.status(400).json({ error: "Email and password are required" });
      return;
    }

    const hashed = hashPassword(password);
    const user = JsonDb.users.findOne({ email: email.toLowerCase() });

    if (!user || user.passwordHash !== hashed) {
      // Log failed attempt of login (audit logs)
      JsonDb.log("system", "FAILED_LOGIN", `Failed login attempt for ${email}`, activeTenant);
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    if (!user.isActive) {
      res.status(403).json({ error: "Your account has been deactivated" });
      return;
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
router.post("/forgot-password", (req: Request, res: Response): void => {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400).json({ error: "Email is required" });
      return;
    }

    const user = JsonDb.users.findOne({ email: email.toLowerCase() });
    if (!user) {
      // Respond with fake success for privacy security
      res.json({ message: "If this email exists in our records, a password reset instruction has been sent or password has been reset to driver123 or admin123" });
      return;
    }

    // Reset password to default for demo purposes & log activity
    const defaultPassword = user.role === "Admin" ? "admin123" : "driver123";
    JsonDb.users.updateOne(user._id, {
      passwordHash: hashPassword(defaultPassword),
    });

    JsonDb.log(user._id, "FORGOT_PASSWORD_RESET", `Password reset requested, temporary password set to default`, user.tenantId);

    res.json({
      message: "Password reset complete. Your temporary password is: " + defaultPassword + ". Please change it upon logging in.",
      temporaryPassword: defaultPassword
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Failed password recovery process" });
  }
});

// POST /auth/change-password
router.post("/change-password", authenticateToken, (req: Request, res: Response): void => {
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

    const currentHashed = hashPassword(currentPassword);
    if (user.passwordHash !== currentHashed) {
      res.status(401).json({ error: "Incorrect current password" });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({ error: "New password must be at least 6 characters long" });
      return;
    }

    JsonDb.users.updateOne(user._id, {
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
