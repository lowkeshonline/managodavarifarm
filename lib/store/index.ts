import "server-only";
import { hasSupabaseConfig, isDemoMode } from "@/lib/config";
import { demoStore } from "./demo";
import { supabaseStore } from "./supabase";
import type { Store } from "./types";

export type { Store } from "./types";

/**
 * Returns the active storage implementation. The rest of the app only depends
 * on the Store interface, so switching between local demo and Supabase is an
 * environment change, not a code change.
 */
export function getStore(): Store {
  if (isDemoMode()) return demoStore;
  if (!hasSupabaseConfig()) {
    throw new Error(
      "Backend is not configured. Add Supabase environment variables to .env.local (see .env.example) or enable DEMO_MODE=true for a local preview.",
    );
  }
  return supabaseStore;
}
