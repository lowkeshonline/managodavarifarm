import { NextResponse } from "next/server";
import { formatNominatimAddress, NOMINATIM_USER_AGENT } from "@/lib/geo";
import { translateServerError } from "@/lib/i18n/dynamic";
import { getRequestLocale } from "@/lib/i18n/server";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { geoReverseSchema } from "@/lib/validation";

export const runtime = "nodejs";

/** Server-side reverse geocoding (OpenStreetMap Nominatim) for the fallback map. */
export async function GET(request: Request) {
  const locale = getRequestLocale(request);
  const limit = checkRateLimit(getClientKey(request, "geo-reverse"), 60, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        address: null,
        error: translateServerError(
          "Too many location lookups. Please wait a moment.",
          locale,
        ),
      },
      { status: 429 },
    );
  }

  const url = new URL(request.url);
  const parsed = geoReverseSchema.safeParse({
    lat: url.searchParams.get("lat"),
    lng: url.searchParams.get("lng"),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { address: null, error: translateServerError("Invalid coordinates.", locale) },
      { status: 400 },
    );
  }

  try {
    const endpoint = new URL("https://nominatim.openstreetmap.org/reverse");
    endpoint.searchParams.set("format", "jsonv2");
    endpoint.searchParams.set("lat", String(parsed.data.lat));
    endpoint.searchParams.set("lon", String(parsed.data.lng));
    endpoint.searchParams.set("zoom", "18");
    endpoint.searchParams.set("addressdetails", "1");
    endpoint.searchParams.set("accept-language", "en");

    const response = await fetch(endpoint, {
      headers: { "User-Agent": NOMINATIM_USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86_400 },
    });
    if (!response.ok) {
      return NextResponse.json(
        {
          address: null,
          error: translateServerError(
            "Address lookup is unavailable. Please type your address.",
            locale,
          ),
        },
        { status: 502 },
      );
    }
    const data = (await response.json()) as {
      address?: Record<string, unknown>;
      display_name?: string;
    };
    const address = formatNominatimAddress(data.address, data.display_name);
    return NextResponse.json({ address: address || null });
  } catch (error) {
    console.error("[api/geo/reverse] lookup failed:", error);
    return NextResponse.json(
      {
        address: null,
        error: translateServerError(
          "Address lookup is unavailable. Please type your address.",
          locale,
        ),
      },
      { status: 502 },
    );
  }
}
