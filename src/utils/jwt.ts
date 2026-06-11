import crypto from "crypto";
import { env } from "../config/env";

const JWT_SECRET = env.jwtSecret;

const base64UrlEncode = (str: string): string => {
  return Buffer.from(str)
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
};

const base64UrlDecode = (str: string): string => {
  let base64 = str.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return Buffer.from(base64, "base64").toString("utf8");
};

export class JwtUtil {
  public static sign(payload: object, expiresInSeconds = env.jwtExpiresInSeconds): string {
    const header = {
      alg: "HS256",
      typ: "JWT",
    };

    const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
    const fullPayload = { ...payload, exp };

    const headerEnc = base64UrlEncode(JSON.stringify(header));
    const payloadEnc = base64UrlEncode(JSON.stringify(fullPayload));

    const signature = crypto
      .createHmac("sha256", JWT_SECRET)
      .update(`${headerEnc}.${payloadEnc}`)
      .digest("base64")
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");

    return `${headerEnc}.${payloadEnc}.${signature}`;
  }

  public static verify<T>(token: string): T | null {
    try {
      const parts = token.split(".");
      if (parts.length !== 3) return null;

      const [headerEnc, payloadEnc, signature] = parts;

      const expectedSignature = crypto
        .createHmac("sha256", JWT_SECRET)
        .update(`${headerEnc}.${payloadEnc}`)
        .digest("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");

      if (signature !== expectedSignature) {
        return null; // Invalid signature
      }

      const payload = JSON.parse(base64UrlDecode(payloadEnc));
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && now > payload.exp) {
        return null; // Expired
      }

      return payload as T;
    } catch {
      return null;
    }
  }
}
