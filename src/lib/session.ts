import { jwtVerify, SignJWT } from "jose";

/** Stateless signed session (HS256). Edge-safe: imported by proxy.ts. */
export const SESSION_COOKIE = "mao_session";
export const WORKSPACE_COOKIE = "mao_ws";
export const SESSION_DAYS = 7;

export type SessionPayload = { userId: string; name: string; email: string };

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be set (at least 32 characters)");
  return new TextEncoder().encode(secret);
}

export async function encrypt(payload: SessionPayload) {
  return new SignJWT(payload).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${SESSION_DAYS}d`).sign(key());
}

export async function decrypt(token?: string): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    return payload as unknown as SessionPayload;
  } catch {
    return null;
  }
}
