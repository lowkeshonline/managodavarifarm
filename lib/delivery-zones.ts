import type { DeliveryZone } from "./types";

/** Admins can configure anywhere from one hub up to this many. */
export const MIN_DELIVERY_ZONES = 1;
export const MAX_DELIVERY_ZONES = 20;

/** New hubs start with a 10 km delivery radius unless the admin changes it. */
export const DEFAULT_DELIVERY_RADIUS_KM = 10;

const MIN_RADIUS_KM = 1;
const MAX_RADIUS_KM = 100;
const ZONE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export const DELIVERY_CHECK_UNAVAILABLE_MESSAGE =
  "Delivery availability is temporarily unavailable. Please try again in a moment.";

/**
 * Default hubs match the storefront's existing delivery footprint:
 * Rajahmundry, Kakinada and KPHB (Hyderabad). Admins can change the names,
 * coordinates and radii from Admin → Settings.
 */
export const DEFAULT_DELIVERY_ZONES: readonly DeliveryZone[] = [
  {
    id: "hub-1",
    name: "Rajahmundry",
    latitude: 17.0005,
    longitude: 81.804,
    radiusKm: DEFAULT_DELIVERY_RADIUS_KM,
    isActive: true,
  },
  {
    id: "hub-2",
    name: "Kakinada",
    latitude: 16.9891,
    longitude: 82.2475,
    radiusKm: DEFAULT_DELIVERY_RADIUS_KM,
    isActive: true,
  },
  {
    id: "hub-3",
    name: "Hyderabad (KPHB)",
    latitude: 17.4479,
    longitude: 78.3898,
    radiusKm: DEFAULT_DELIVERY_RADIUS_KM,
    isActive: true,
  },
] as const;

export interface DeliveryZoneEvaluation {
  zone: DeliveryZone;
  distanceKm: number;
  available: boolean;
}

export interface DeliveryCheckResult {
  deliverable: boolean;
  matchedZone: DeliveryZone | null;
  matchedDistanceKm: number | null;
  nearestZone: DeliveryZone | null;
  nearestDistanceKm: number | null;
  evaluations: DeliveryZoneEvaluation[];
}

export interface DeliveryCheckResponse extends DeliveryCheckResult {
  cached: boolean;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function defaultDeliveryZones(): DeliveryZone[] {
  return DEFAULT_DELIVERY_ZONES.map((zone) => ({ ...zone }));
}

/** Generates a stable, URL-safe ID for a newly added delivery hub. */
export function createDeliveryZoneId(): string {
  const random =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `hub-${random}`;
}

function resolveZoneId(candidate: unknown, index: number, used: Set<string>): string {
  if (typeof candidate === "string") {
    const trimmed = candidate.trim();
    if (ZONE_ID_PATTERN.test(trimmed) && !used.has(trimmed)) {
      used.add(trimmed);
      return trimmed;
    }
  }

  let suffix = index + 1;
  let fallback = `hub-${suffix}`;
  while (used.has(fallback)) {
    suffix += 1;
    fallback = `hub-${suffix}`;
  }
  used.add(fallback);
  return fallback;
}

/**
 * Accepts the array stored in settings and returns safe, canonical hub data.
 * Older settings without deliveryZones (or malformed values) fall back to the
 * default hubs so checkout and order validation keep working.
 */
export function resolveDeliveryZones(value: unknown): DeliveryZone[] {
  if (
    !Array.isArray(value) ||
    value.length < MIN_DELIVERY_ZONES ||
    value.length > MAX_DELIVERY_ZONES
  ) {
    return defaultDeliveryZones();
  }

  const zones: DeliveryZone[] = [];
  const usedIds = new Set<string>();
  for (let index = 0; index < value.length; index += 1) {
    const raw = value[index] as Partial<DeliveryZone> | null | undefined;
    if (!raw || typeof raw !== "object") return defaultDeliveryZones();

    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const latitude = asFiniteNumber(raw.latitude);
    const longitude = asFiniteNumber(raw.longitude);
    const radiusKm = asFiniteNumber(raw.radiusKm);

    if (
      name.length < 2 ||
      name.length > 60 ||
      latitude === null ||
      latitude < 6 ||
      latitude > 38 ||
      longitude === null ||
      longitude < 68 ||
      longitude > 98 ||
      radiusKm === null ||
      radiusKm < MIN_RADIUS_KM ||
      radiusKm > MAX_RADIUS_KM
    ) {
      return defaultDeliveryZones();
    }

    zones.push({
      id: resolveZoneId(raw.id, index, usedIds),
      name,
      latitude,
      longitude,
      radiusKm,
      // Legacy saved hubs predate the active toggle and stay enabled.
      isActive: typeof raw.isActive === "boolean" ? raw.isActive : true,
    });
  }
  return zones;
}

/** Hubs that currently accept delivery checks. */
export function activeDeliveryZones(
  zones: readonly DeliveryZone[],
): DeliveryZone[] {
  return zones.filter((zone) => zone.isActive);
}

/** Compact distance label, e.g. "6.4 km" or "14 km". */
export function formatDistanceKm(distanceKm: number): string {
  if (!Number.isFinite(distanceKm)) return "";
  const rounded =
    distanceKm < 10 ? Math.round(distanceKm * 10) / 10 : Math.round(distanceKm);
  return `${rounded} km`;
}
