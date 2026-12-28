import "server-only";
import { createHash } from "node:crypto";
import {
  activeDeliveryZones,
  DELIVERY_CHECK_UNAVAILABLE_MESSAGE,
  resolveDeliveryZones,
  type DeliveryCheckResponse,
  type DeliveryCheckResult,
  type DeliveryZoneEvaluation,
} from "@/lib/delivery-zones";
import {
  DeliveryCheckUnavailableError,
  DeliveryHubUnavailableError,
} from "@/lib/errors";
import { getStore } from "@/lib/store";
import type { DeliveryZone, StoreSettings } from "@/lib/types";

const ROUTES_MATRIX_URL =
  "https://routes.googleapis.com/distanceMatrix/v2:computeRouteMatrix";
const ROUTES_TIMEOUT_MS = 8_000;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

/** Default and hard cap keep the total Google Routes calls below 70,000/month. */
const DEFAULT_MONTHLY_ROUTES_BUDGET = 50_000;
const MAX_MONTHLY_ROUTES_BUDGET = 69_000;

function unavailable(): DeliveryCheckUnavailableError {
  return new DeliveryCheckUnavailableError(DELIVERY_CHECK_UNAVAILABLE_MESSAGE);
}

function normalizeCoordinate(value: number): number {
  // About 1 m precision — stabilises cache keys without moving the pin.
  return Math.round(value * 1e5) / 1e5;
}

function monthlyRoutesBudget(): number {
  const parsed = Number.parseInt(process.env.GOOGLE_ROUTES_MONTHLY_BUDGET ?? "", 10);
  if (!Number.isFinite(parsed) || parsed < 1) return DEFAULT_MONTHLY_ROUTES_BUDGET;
  return Math.min(parsed, MAX_MONTHLY_ROUTES_BUDGET);
}

function zonesFingerprint(zones: readonly DeliveryZone[]): string {
  const snapshot = zones.map((zone) => ({
    id: zone.id,
    name: zone.name,
    latitude: normalizeCoordinate(zone.latitude),
    longitude: normalizeCoordinate(zone.longitude),
    radiusKm: zone.radiusKm,
  }));
  return createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
}

function isValidCachedResult(value: unknown): value is DeliveryCheckResult {
  if (!value || typeof value !== "object") return false;
  const result = value as Partial<DeliveryCheckResult>;
  if (typeof result.deliverable !== "boolean") return false;
  if (!Array.isArray(result.evaluations)) return false;
  if (result.deliverable) {
    if (!result.matchedZone || typeof result.matchedZone.id !== "string") return false;
    if (
      typeof result.matchedDistanceKm !== "number" ||
      !Number.isFinite(result.matchedDistanceKm) ||
      result.matchedDistanceKm < 0
    ) {
      return false;
    }
  }
  return result.evaluations.every((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const evaluation = entry as Partial<DeliveryZoneEvaluation>;
    return (
      Boolean(evaluation.zone && typeof evaluation.zone.id === "string") &&
      typeof evaluation.distanceKm === "number" &&
      Number.isFinite(evaluation.distanceKm) &&
      evaluation.distanceKm >= 0 &&
      typeof evaluation.available === "boolean"
    );
  });
}

function buildResult(
  zones: readonly DeliveryZone[],
  distancesMeters: ReadonlyMap<string, number>,
): DeliveryCheckResult {
  const evaluations: DeliveryZoneEvaluation[] = [];
  let matched: DeliveryZoneEvaluation | null = null;
  let nearest: DeliveryZoneEvaluation | null = null;

  for (const zone of zones) {
    const distanceMeters = distancesMeters.get(zone.id);
    if (distanceMeters === undefined) continue;
    const evaluation: DeliveryZoneEvaluation = {
      zone,
      distanceKm: distanceMeters / 1000,
      available: distanceMeters <= zone.radiusKm * 1000,
    };
    evaluations.push(evaluation);
    if (!nearest || evaluation.distanceKm < nearest.distanceKm) nearest = evaluation;
    if (evaluation.available && (!matched || evaluation.distanceKm < matched.distanceKm)) {
      matched = evaluation;
    }
  }

  return {
    deliverable: matched !== null,
    matchedZone: matched?.zone ?? null,
    matchedDistanceKm: matched?.distanceKm ?? null,
    nearestZone: nearest?.zone ?? null,
    nearestDistanceKm: nearest?.distanceKm ?? null,
    evaluations,
  };
}

async function fetchDrivingDistancesMeters(
  apiKey: string,
  latitude: number,
  longitude: number,
  zones: readonly DeliveryZone[],
): Promise<Map<string, number>> {
  const url = process.env.GOOGLE_ROUTES_API_URL?.trim() || ROUTES_MATRIX_URL;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ROUTES_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask":
          "originIndex,destinationIndex,distanceMeters,status,condition",
      },
      body: JSON.stringify({
        origins: [
          { waypoint: { location: { latLng: { latitude, longitude } } } },
        ],
        destinations: zones.map((zone) => ({
          waypoint: {
            location: {
              latLng: { latitude: zone.latitude, longitude: zone.longitude },
            },
          },
        })),
        // Routes API enum for driving is DRIVE; traffic is deliberately ignored.
        travelMode: "DRIVE",
        routingPreference: "TRAFFIC_UNAWARE",
      }),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(`[delivery-check] Google Routes API returned HTTP ${response.status}.`);
      throw unavailable();
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      console.error("[delivery-check] Google Routes API returned invalid JSON.");
      throw unavailable();
    }

    if (!Array.isArray(payload)) {
      console.error("[delivery-check] Google Routes API returned an unexpected payload.");
      throw unavailable();
    }

    const distances = new Map<string, number>();
    for (const rawElement of payload) {
      if (!rawElement || typeof rawElement !== "object") continue;
      const element = rawElement as {
        originIndex?: unknown;
        destinationIndex?: unknown;
        distanceMeters?: unknown;
        condition?: unknown;
      };
      if (element.originIndex !== 0) continue;
      const destinationIndex = element.destinationIndex;
      if (
        typeof destinationIndex !== "number" ||
        !Number.isInteger(destinationIndex) ||
        destinationIndex < 0 ||
        destinationIndex >= zones.length
      ) {
        continue;
      }
      if (element.condition !== "ROUTE_EXISTS") continue;
      const distanceMeters = element.distanceMeters;
      if (
        typeof distanceMeters !== "number" ||
        !Number.isFinite(distanceMeters) ||
        distanceMeters < 0
      ) {
        continue;
      }
      const zone = zones[destinationIndex];
      const previous = distances.get(zone.id);
      if (previous === undefined || distanceMeters < previous) {
        distances.set(zone.id, distanceMeters);
      }
    }

    if (distances.size === 0) {
      console.error("[delivery-check] Google Routes API returned no usable route distances.");
      throw unavailable();
    }
    return distances;
  } catch (error) {
    if (error instanceof DeliveryCheckUnavailableError) throw error;
    const reason =
      error instanceof Error && error.name === "AbortError"
        ? "request timed out"
        : "request failed";
    console.error(`[delivery-check] Google Routes API ${reason}.`);
    throw unavailable();
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Checks whether a customer pin is within the selected active hub's road-distance
 * radius. Results are cached for 24 hours by normalised pin + selected hub
 * configuration. Any Google/network/cache-budget problem fails closed.
 */
export async function checkDeliveryEligibility(
  latitude: number,
  longitude: number,
  settings: StoreSettings,
  hubId: string,
): Promise<DeliveryCheckResponse> {
  const activeZones = activeDeliveryZones(resolveDeliveryZones(settings.deliveryZones));
  const hub = activeZones.find((zone) => zone.id === hubId);
  if (!hub) {
    console.error("[delivery-check] Selected delivery hub is missing or inactive:", hubId);
    throw new DeliveryHubUnavailableError();
  }
  const zones = [hub];

  const normalizedLatitude = normalizeCoordinate(latitude);
  const normalizedLongitude = normalizeCoordinate(longitude);
  const zonesHash = zonesFingerprint(zones);
  const cacheKey = createHash("sha256")
    .update(
      `v2|${hub.id}|${normalizedLatitude.toFixed(5)}|${normalizedLongitude.toFixed(5)}|${zonesHash}`,
    )
    .digest("hex");

  const store = getStore();
  try {
    const cached = await store.getCachedDeliveryCheck(cacheKey);
    if (
      cached &&
      isValidCachedResult(cached.result) &&
      cached.result.evaluations.every((entry) => entry.zone.id === hub.id)
    ) {
      return { ...cached.result, cached: true };
    }
  } catch (error) {
    console.error("[delivery-check] Cache lookup failed:", error);
  }

  const apiKey = process.env.GOOGLE_ROUTES_API_KEY?.trim();
  if (!apiKey) {
    console.error("[delivery-check] GOOGLE_ROUTES_API_KEY is not configured.");
    throw unavailable();
  }

  const monthKey = new Date().toISOString().slice(0, 7);
  let budgetAllowed = false;
  try {
    budgetAllowed = await store.consumeGoogleRoutesBudget(
      monthKey,
      monthlyRoutesBudget(),
    );
  } catch (error) {
    console.error("[delivery-check] Could not reserve Google Routes budget:", error);
    throw unavailable();
  }
  if (!budgetAllowed) {
    console.error("[delivery-check] Monthly Google Routes request budget exhausted.");
    throw unavailable();
  }

  const distances = await fetchDrivingDistancesMeters(
    apiKey,
    normalizedLatitude,
    normalizedLongitude,
    zones,
  );
  const result = buildResult(zones, distances);

  try {
    await store.saveDeliveryCheck({
      cacheKey,
      latitude: normalizedLatitude,
      longitude: normalizedLongitude,
      zonesHash,
      result,
      expiresAt: new Date(Date.now() + CACHE_TTL_MS).toISOString(),
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[delivery-check] Cache save failed:", error);
  }

  return { ...result, cached: false };
}
