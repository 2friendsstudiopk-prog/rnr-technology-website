import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

import { queryOne, run } from "@/lib/db";

import { randomToken, sha256Hex } from "./auth/password";

const COOKIE_NAME = "nx_session";
const SESSION_DAYS = 30;

export type Role = "reseller" | "admin";

export interface SessionUser {
  id: number;
  email: string;
  fullName: string;
  company: string;
  phone: string;
  city: string;
  region: string;
  postalCode: string;
  addressLine1: string;
  addressLine2: string;
  timezone: string;
  country: string;
  role: Role;
  status: string;
}

interface UserRow {
  id: number;
  email: string;
  full_name: string;
  company: string;
  phone: string;
  city: string;
  region: string;
  postal_code: string;
  address_line1: string;
  address_line2: string;
  timezone: string;
  country: string;
  role: string;
  status: string;
}

export function mapUser(row: UserRow): SessionUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    company: row.company,
    phone: row.phone,
    city: row.city,
    region: row.region,
    postalCode: row.postal_code,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    timezone: row.timezone,
    country: row.country,
    role: row.role === "admin" ? "admin" : "reseller",
    status: row.status,
  };
}

export async function createSession(userId: number): Promise<void> {
  const token = randomToken();
  const tokenHash = await sha256Hex(token);
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  const sqliteExpiry = expires.toISOString().replace("T", " ").slice(0, 19);

  await run("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [
    tokenHash,
    userId,
    sqliteExpiry,
  ]);

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await run("DELETE FROM sessions WHERE token_hash = ?", [await sha256Hex(token)]);
  }
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const store = await cookies();
    const token = store.get(COOKIE_NAME)?.value;
    if (!token) return null;

    const row = await queryOne<UserRow>(
      `SELECT u.id, u.email, u.full_name, u.company, u.phone, u.city, u.region, u.postal_code,
         u.address_line1, u.address_line2, u.timezone, u.country, u.role, u.status
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > datetime('now')`,
      [await sha256Hex(token)],
    );

    if (!row || row.status === "suspended") return null;
    return mapUser(row);
  } catch {
    return null;
  }
}

export async function requireUser(returnTo = "/portal"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  return user;
}

export async function requireBuyerAccount(returnTo = "/account"): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(returnTo)}`);
  if (user.role === "admin") redirect("/admin");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=%2Fadmin");
  if (user.role !== "admin") notFound();
  return user;
}
