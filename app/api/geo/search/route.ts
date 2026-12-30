import { NextResponse } from "next/server";
import { formatNominatimAddress, NOMINATIM_USER_AGENT } from "@/lib/geo";
import { translateServerError } from "@/lib/i18n/dynamic";
import { getRequestLocale } from "@/lib/i18n/server";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { geoSearchSchema } from "@/lib/validation";

export const runtime = "nodejs";

interface NominatimSearchItem {
  lat: string;
  lon: string;
  display_name?: string;
  address?: Record<string, unknown>;
}

/** Place search for the fallback map, biased towards Andhra Pradesh and Telangana. */
export async function GET(request: Request) {
  const locale = getRequestLocale(request);
  const limit = checkRateLimit(getClientKey(request, "geo-search"), 30, 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        results: [],
        error: translateServerError("Too many searches. Please wait a moment.", locale),
      },
      { status: 429 },
    );
  }

  const url = new URL(request.url);
  const parsed = geoSearchSchema.safeParse({ q: url.searchParams.get("q") ?? "" });
  if (!parsed.success) {
    return NextResponse.json(
      {
        results: [],
        error: translateServerError("Type a village, area or pincode.", locale),
      },
      { status: 400 },
    );
  }

  try {
    const endpoint = new URL("https://nominatim.openstreetmap.org/search");
    endpoint.searchParams.set("format", "jsonv2");
    endpoint.searchParams.set("q", parsed.data.q);
    endpoint.searchParams.set("countrycodes", "in");
    endpoint.searchParams.set("limit", "5");
    endpoint.searchParams.set("addressdetails", "1");
    endpoint.searchParams.set("accept-language", "en");
    // Bias results towards Andhra Pradesh and Telangana (left, top, right, bottom).
    endpoint.searchParams.set("viewbox", "77.0,20.0,86.0,12.4");

    const response = await fetch(endpoint, {
      headers: { "User-Agent": NOMINATIM_USER_AGENT, Accept: "application/json" },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 86_400 },
    });
    if (!response.ok) {
      return NextResponse.json(
        {
          results: [],
          error: translateServerError(
            "Location search is unavailable. Pin your location on the map.",
            locale,
          ),
        },
        { status: 502 },
      );
    }
    const items = (await response.json()) as NominatimSearchItem[];
    const results = items
      .map((item) => {
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        return {
          lat,
          lng,
          label:
            formatNominatimAddress(item.address, item.display_name) ||
            item.display_name ||
            "",
        };
      })
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng) && item.label)
      .slice(0, 5);
    return NextResponse.json({ results });
  } catch (error) {
    console.error("[api/geo/search] lookup failed:", error);
    return NextResponse.json(
      {
        results: [],
        error: translateServerError(
          "Location search is unavailable. Pin your location on the map.",
          locale,
        ),
      },
      { status: 502 },
    );
  }
}
