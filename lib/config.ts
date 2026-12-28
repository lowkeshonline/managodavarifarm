import "server-only";

export function isDemoMode(): boolean {
  return process.env.DEMO_MODE === "true";
}

export function hasSupabaseConfig(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY,
  );
}

/**
 * Demo mode takes precedence so a machine can preview without Supabase.
 * Otherwise Supabase must be fully configured.
 */
export function isBackendConfigured(): boolean {
  return isDemoMode() || hasSupabaseConfig();
}

export function getGoogleMapsApiKey(): string {
  return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY?.trim() ?? "";
}

export const BUSINESS_TIME_ZONE = "Asia/Kolkata";
