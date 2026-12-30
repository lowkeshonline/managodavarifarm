import "server-only";
import { cache } from "react";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hasSupabaseConfig, isDemoMode } from "@/lib/config";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { createSupabaseAuthClient } from "@/lib/supabase/server";
import { adminLoginSchema, firstIssue } from "@/lib/validation";

export interface AdminSession {
  email: string;
  mode: "demo" | "supabase";
  userId?: string;
}

const DEMO_COOKIE_NAME = "mgf_admin_session";
const SESSION_TTL_SECONDS = 8 * 60 * 60;
const ADMIN_LOOKUP_TTL_MS = 60_000;
const ADMIN_LOOKUP_MAX_ENTRIES = 100;
const adminLookupCache = new Map<string, number>();

function hasFreshAdminLookup(userId: string): boolean {
  const expiresAt = adminLookupCache.get(userId);
  if (expiresAt === undefined) return false;
  if (expiresAt <= Date.now()) {
    adminLookupCache.delete(userId);
    return false;
  }
  return true;
}

function cacheAdminLookup(userId: string): void {
  if (adminLookupCache.size >= ADMIN_LOOKUP_MAX_ENTRIES) {
    const now = Date.now();
    for (const [key, expiresAt] of adminLookupCache) {
      if (expiresAt <= now) adminLookupCache.delete(key);
    }
    while (adminLookupCache.size >= ADMIN_LOOKUP_MAX_ENTRIES) {
      const oldestKey = adminLookupCache.keys().next().value;
      if (oldestKey === undefined) break;
      adminLookupCache.delete(oldestKey);
    }
  }
  adminLookupCache.set(userId, Date.now() + ADMIN_LOOKUP_TTL_MS);
}

function safeEqual(left: string, right: string): boolean {
  const leftDigest = createHash("sha256").update(left).digest();
  const rightDigest = createHash("sha256").update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

function getDemoSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return secret && secret.length >= 16 ? secret : null;
}

function signDemoToken(email: string, secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + SESSION_TTL_SECONDS * 1000 }),
    "utf8",
  ).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function verifyDemoToken(token: string, secret: string): string | null {
  const separator = token.lastIndexOf(".");
  if (separator <= 0) return null;
  const payload = token.slice(0, separator);
  const signature = token.slice(separator + 1);
  const expected = createHmac("sha256", secret).update(payload).digest("base64url");
  if (Buffer.byteLength(signature) !== Buffer.byteLength(expected)) return null;
  if (!timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      email?: unknown;
      exp?: unknown;
    };
    if (typeof parsed.email !== "string" || typeof parsed.exp !== "number") return null;
    if (parsed.exp <= Date.now()) return null;
    return parsed.email;
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (isDemoMode()) {
    const cookieStore = await cookies();
    const token = cookieStore.get(DEMO_COOKIE_NAME)?.value;
    const secret = getDemoSecret();
    const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    if (!token || !secret || !expectedEmail) return null;
    const email = verifyDemoToken(token, secret);
    if (!email || email !== expectedEmail) return null;
    return { email, mode: "demo" };
  }

  if (!hasSupabaseConfig()) return null;

  try {
    const supabase = await createSupabaseAuthClient();
    const { data, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError || !data) return null;
    const claims = data.claims;
    const userId = typeof claims.sub === "string" ? claims.sub : null;
    const email = typeof claims.email === "string" ? claims.email : null;
    if (!userId || !email) return null;

    if (!hasFreshAdminLookup(userId)) {
      const admin = createAdminSupabase();
      const { data: adminRow, error } = await admin
        .from("admin_users")
        .select("user_id, email")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) {
        console.error("[admin-auth] admin lookup failed:", error.message);
        return null;
      }
      if (!adminRow) return null;
      cacheAdminLookup(userId);
    }

    return { email, userId, mode: "supabase" };
  } catch (error) {
    console.error("[admin-auth] session check failed:", error);
    return null;
  }
}

export const requireAdmin = cache(async (): Promise<AdminSession> => {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return session;
});

export async function signInAdmin(
  emailInput: string,
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = adminLoginSchema.safeParse({ email: emailInput, password });
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };
  const email = parsed.data.email.toLowerCase();

  if (isDemoMode()) {
    const expectedEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const expectedPassword = process.env.ADMIN_PASSWORD;
    const secret = getDemoSecret();
    if (!expectedEmail || !expectedPassword || !secret) {
      console.error(
        "[admin-auth] Demo mode requires ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_SESSION_SECRET (16+ chars).",
      );
      return { ok: false, error: "Admin sign-in is not configured on the server." };
    }
    const emailMatches = safeEqual(email, expectedEmail);
    const passwordMatches = safeEqual(password, expectedPassword);
    if (!emailMatches || !passwordMatches) {
      return { ok: false, error: "Invalid email or password." };
    }

    const cookieStore = await cookies();
    cookieStore.set(DEMO_COOKIE_NAME, signDemoToken(expectedEmail, secret), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.VERCEL === "1",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return { ok: true };
  }

  if (!hasSupabaseConfig()) {
    return { ok: false, error: "Admin sign-in is not configured on the server." };
  }

  try {
    const supabase = await createSupabaseAuthClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    });
    if (error || !data.user?.email) {
      return { ok: false, error: "Invalid email or password." };
    }

    const admin = createAdminSupabase();
    const { data: adminRow, error: adminError } = await admin
      .from("admin_users")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();
    if (adminError) {
      console.error("[admin-auth] admin lookup failed:", adminError.message);
      await supabase.auth.signOut();
      return { ok: false, error: "Could not verify admin access. Please try again." };
    }
    if (!adminRow) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: "This account does not have admin access to Mana Godavari Farm.",
      };
    }
    return { ok: true };
  } catch (error) {
    console.error("[admin-auth] sign-in failed:", error);
    return { ok: false, error: "Could not sign in right now. Please try again." };
  }
}

export async function signOutAdmin(): Promise<void> {
  if (isDemoMode()) {
    const cookieStore = await cookies();
    cookieStore.delete(DEMO_COOKIE_NAME);
    return;
  }
  try {
    const supabase = await createSupabaseAuthClient();
    await supabase.auth.signOut();
  } catch (error) {
    console.error("[admin-auth] sign-out failed:", error);
  }
}
