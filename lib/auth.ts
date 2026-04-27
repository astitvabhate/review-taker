import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import crypto from "node:crypto";

export const ADMIN_COOKIE = "review_admin_session";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;

function getAuthSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    throw new Error("Missing AUTH_SECRET environment variable.");
  }

  return secret;
}

function toBase64Url(value: Buffer | string) {
  return Buffer.from(value)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function createSignature(payload: string) {
  return toBase64Url(
    crypto.createHmac("sha256", getAuthSecret()).update(payload).digest()
  );
}

export function createAdminSessionValue() {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = `admin:${expiresAt}`;
  const signature = createSignature(payload);
  return `${payload}:${signature}`;
}

export function verifyAdminSessionValue(value?: string | null) {
  if (!value) {
    return false;
  }

  const parts = value.split(":");
  if (parts.length !== 3) {
    return false;
  }

  const [scope, expiresAt, signature] = parts;
  if (scope !== "admin") {
    return false;
  }

  const payload = `${scope}:${expiresAt}`;
  const expected = createSignature(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (signatureBuffer.length !== expectedBuffer.length) {
    return false;
  }

  const isValid = crypto.timingSafeEqual(signatureBuffer, expectedBuffer);
  return isValid && Number(expiresAt) > Date.now();
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  return verifyAdminSessionValue(cookieStore.get(ADMIN_COOKIE)?.value);
}

export async function requireAdminSession() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    redirect("/admin/login");
  }
}

export function isValidAdminPassword(password: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected) {
    throw new Error("Missing ADMIN_PASSWORD environment variable.");
  }

  const provided = Buffer.from(password);
  const required = Buffer.from(expected);

  if (provided.length !== required.length) {
    return false;
  }

  return crypto.timingSafeEqual(provided, required);
}
