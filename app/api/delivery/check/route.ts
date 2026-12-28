import { NextResponse } from "next/server";
import { checkDeliveryEligibility } from "@/lib/delivery-check";
import { DELIVERY_CHECK_UNAVAILABLE_MESSAGE } from "@/lib/delivery-zones";
import {
  DeliveryCheckUnavailableError,
  DeliveryHubUnavailableError,
} from "@/lib/errors";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";
import { deliveryCheckInputSchema, firstIssue } from "@/lib/validation";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 1024;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function errorResponse(
  message: string,
  status: number,
  extraHeaders?: Record<string, string>,
): NextResponse {
  return NextResponse.json(
    { error: message },
    { status, headers: { ...NO_STORE_HEADERS, ...extraHeaders } },
  );
}

export async function POST(request: Request) {
  const clientKey = getClientKey(request, "delivery-check");
  const perMinute = checkRateLimit(`${clientKey}:minute`, 12, 60 * 1000);
  if (!perMinute.allowed) {
    return errorResponse(
      "Too many delivery checks. Please wait a moment and try again.",
      429,
      { "Retry-After": String(perMinute.retryAfterSeconds) },
    );
  }
  const perHour = checkRateLimit(`${clientKey}:hour`, 50, 60 * 60 * 1000);
  if (!perHour.allowed) {
    return errorResponse(
      "Too many delivery checks. Please try again later.",
      429,
      { "Retry-After": String(perHour.retryAfterSeconds) },
    );
  }

  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return errorResponse("Request is too large.", 413);
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse("Invalid request.", 400);
  }
  if (rawBody.length > MAX_BODY_BYTES) {
    return errorResponse("Request is too large.", 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return errorResponse("Invalid request.", 400);
  }

  const parsed = deliveryCheckInputSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(firstIssue(parsed.error), 400);
  }

  try {
    const settings = await getStore().getSettings();
    const result = await checkDeliveryEligibility(
      parsed.data.latitude,
      parsed.data.longitude,
      settings,
      parsed.data.hubId,
    );
    return NextResponse.json(result, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof DeliveryHubUnavailableError) {
      return errorResponse(error.message, 400);
    }
    if (!(error instanceof DeliveryCheckUnavailableError)) {
      console.error("[api/delivery/check] check failed:", error);
    }
    return errorResponse(DELIVERY_CHECK_UNAVAILABLE_MESSAGE, 503);
  }
}
