import dotenv from "dotenv";

dotenv.config();

const parseBoolean = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) return fallback;
  return ["1", "true", "yes", "on"].includes(value.toLowerCase());
};

const parseNumber = (value: string | undefined, fallback: number): number => {
  if (!value) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizeOptional = (value: string | undefined): string | undefined => {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseNumber(process.env.PORT, 3001),
  appUrl: process.env.APP_URL || "http://localhost:3001",
  mongoDbUri: process.env.MONGODB_URI || "mongodb://localhost:27017/adexng",
  jwtSecret: process.env.JWT_SECRET || "change-me-in-production",
  jwtExpiresInSeconds: parseNumber(process.env.JWT_EXPIRES_IN_SECONDS, 86400),
  passwordSalt: process.env.PASSWORD_SALT || "change-me-in-production",
  legacyPasswordSalt: process.env.LEGACY_PASSWORD_SALT || "driver_ops_manager_salt_987",
  tenantId: process.env.DEFAULT_TENANT_ID || "tenant_default",
  corsOrigin: process.env.CORS_ORIGIN || "*",
  uploadProvider: process.env.UPLOAD_PROVIDER || "local",
  uploadDir: process.env.UPLOAD_DIR || "uploads",
  uploadMaxFileSizeMb: parseNumber(process.env.UPLOAD_MAX_FILE_SIZE_MB, 10),
  uploadAllowedMimeTypes: (process.env.UPLOAD_ALLOWED_MIME_TYPES || "image/jpeg,image/png,image/webp,application/pdf")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
  publicUploadsBaseUrl: normalizeOptional(process.env.PUBLIC_UPLOADS_BASE_URL),
  googleMapsApiKey: normalizeOptional(process.env.GOOGLE_MAPS_API_KEY),
  awsRegion: normalizeOptional(process.env.AWS_REGION),
  awsAccessKeyId: normalizeOptional(process.env.AWS_ACCESS_KEY_ID),
  awsSecretAccessKey: normalizeOptional(process.env.AWS_SECRET_ACCESS_KEY),
  awsS3Bucket: normalizeOptional(process.env.AWS_S3_BUCKET),
  awsS3Endpoint: normalizeOptional(process.env.AWS_S3_ENDPOINT),
  smtpHost: normalizeOptional(process.env.SMTP_HOST),
  smtpPort: parseNumber(process.env.SMTP_PORT, 587),
  smtpSecure: parseBoolean(process.env.SMTP_SECURE, false),
  smtpUser: normalizeOptional(process.env.SMTP_USER),
  smtpPassword: normalizeOptional(process.env.SMTP_PASSWORD),
  emailFromAddress: normalizeOptional(process.env.EMAIL_FROM_ADDRESS),
  emailFromName: normalizeOptional(process.env.EMAIL_FROM_NAME),
  twilioAccountSid: normalizeOptional(process.env.TWILIO_ACCOUNT_SID),
  twilioAuthToken: normalizeOptional(process.env.TWILIO_AUTH_TOKEN),
  twilioPhoneNumber: normalizeOptional(process.env.TWILIO_PHONE_NUMBER),
  notificationsEnabled: parseBoolean(process.env.NOTIFICATIONS_ENABLED, false),
  emailNotificationsEnabled: parseBoolean(process.env.EMAIL_NOTIFICATIONS_ENABLED, false),
  smsNotificationsEnabled: parseBoolean(process.env.SMS_NOTIFICATIONS_ENABLED, false),
  supportEmail: process.env.SUPPORT_EMAIL || "support@example.com",
  supportPhone: process.env.SUPPORT_PHONE || "+2348000000000",
  logLevel: process.env.LOG_LEVEL || "info",
  geminiApiKey: normalizeOptional(process.env.GEMINI_API_KEY),
};

export const isProduction = env.nodeEnv === "production";

const insecureDefaults = [
  ["JWT_SECRET", env.jwtSecret, "change-me-in-production"],
  ["PASSWORD_SALT", env.passwordSalt, "change-me-in-production"],
];

if (isProduction) {
  const invalid = insecureDefaults.filter(([, actual, insecure]) => actual === insecure);
  if (invalid.length > 0) {
    const names = invalid.map(([name]) => name).join(", ");
    throw new Error(`Missing secure production configuration for: ${names}`);
  }
}
