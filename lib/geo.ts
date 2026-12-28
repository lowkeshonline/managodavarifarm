/**
 * Formats a Nominatim (OpenStreetMap) address into a concise Indian delivery
 * address. Used only by the server-side /api/geo routes.
 */
const ADDRESS_FIELDS = [
  "house_number",
  "building",
  "road",
  "neighbourhood",
  "suburb",
  "village",
  "town",
  "city",
  "county",
  "state_district",
  "state",
  "postcode",
] as const;

export function formatNominatimAddress(
  address: Record<string, unknown> | undefined,
  displayName?: string,
): string {
  const parts: string[] = [];
  for (const field of ADDRESS_FIELDS) {
    const value = address?.[field];
    if (typeof value === "string" && value.trim()) {
      const cleaned = value.trim();
      if (!parts.some((part) => part.toLowerCase() === cleaned.toLowerCase())) {
        parts.push(cleaned);
      }
    }
  }
  if (parts.length >= 3) return parts.slice(0, 9).join(", ");
  if (typeof displayName === "string" && displayName.trim()) {
    return displayName
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .slice(0, 9)
      .join(", ");
  }
  return parts.join(", ");
}

export const NOMINATIM_USER_AGENT =
  "ManaGodavariFarm/1.0 (local farm egg ordering website; managodavarifarm@gmail.com)";
