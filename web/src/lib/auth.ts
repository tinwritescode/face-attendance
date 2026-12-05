import { cookies } from "next/headers";
import { z } from "zod";
import { getAppConfig } from "./config";

const SESSION_COOKIE_NAME = "fa_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const PBKDF2_ITERATIONS = 100_000;

const studentSessionSchema = z.object({
  kind: z.literal("student"),
  studentId: z.string().min(1),
  studentCode: z.string().min(1),
  exp: z.number().int(),
});

const adminSessionSchema = z.object({
  kind: z.literal("admin"),
  adminId: z.string().min(1),
  username: z.string().min(1),
  exp: z.number().int(),
});

const sessionPayloadSchema = z.discriminatedUnion("kind", [
  studentSessionSchema,
  adminSessionSchema,
]);

export type SessionPayload = z.infer<typeof sessionPayloadSchema>;

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function fromHex(hex: string): Uint8Array | null {
  if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) return null;
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

async function derivePbkdf2(password: string, salt: Uint8Array, iterations: number): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const saltCopy = new Uint8Array(salt);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: saltCopy, iterations, hash: "SHA-256" },
    keyMaterial,
    256,
  );
  return new Uint8Array(bits);
}

export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const derived = await derivePbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2:${PBKDF2_ITERATIONS}:${toHex(salt)}:${toHex(derived)}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(":");
  if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isInteger(iterations) || iterations < 10_000 || !saltHex || !expectedHex) {
    return false;
  }

  const salt = fromHex(saltHex);
  const expected = fromHex(expectedHex);
  if (!salt || !expected) return false;

  const actual = await derivePbkdf2(password, salt, iterations);
  return constantTimeEqual(actual, expected);
}

async function hmacSign(message: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(message));
  return toBase64Url(new Uint8Array(sig));
}

export async function encodeSessionToken(
  session:
    | Omit<Extract<SessionPayload, { kind: "student" }>, "exp">
    | Omit<Extract<SessionPayload, { kind: "admin" }>, "exp">,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<string> {
  const payload: SessionPayload = {
    ...session,
    exp: nowSeconds + SESSION_TTL_SECONDS,
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const signature = await hmacSign(encoded, getAppConfig().sessionSecret);
  return `${encoded}.${signature}`;
}

export async function decodeSessionToken(
  token: string,
  nowSeconds: number = Math.floor(Date.now() / 1000),
): Promise<SessionPayload | null> {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = await hmacSign(encoded, getAppConfig().sessionSecret);
  const encoder = new TextEncoder();
  if (!constantTimeEqual(encoder.encode(providedSig), encoder.encode(expectedSig))) {
    return null;
  }

  const decodedBytes = fromBase64Url(encoded);
  if (!decodedBytes) return null;

  try {
    const raw: unknown = JSON.parse(new TextDecoder().decode(decodedBytes));
    const parsed = sessionPayloadSchema.safeParse(raw);
    if (!parsed.success) return null;
    if (parsed.data.exp <= nowSeconds) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export async function setSessionCookie(
  session:
    | Omit<Extract<SessionPayload, { kind: "student" }>, "exp">
    | Omit<Extract<SessionPayload, { kind: "admin" }>, "exp">,
): Promise<void> {
  const token = await encodeSessionToken(session);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return decodeSessionToken(token);
}
