import { readJsonObject } from "@/lib/request-body";
import { NextResponse } from "next/server";
import {
  DeliveryCheckUnavailableError,
  OrderingPausedError,
  OrderValidationError,
} from "@/lib/errors";
import { translateServerError } from "@/lib/i18n/dynamic";
import { getRequestLocale } from "@/lib/i18n/server";
import { createOrder } from "@/lib/orders";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const locale = getRequestLocale(request);
  const limit = checkRateLimit(getClientKey(request, "orders"), 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: translateServerError(
          "Too many order attempts. Please wait a few minutes and try again.",
          locale,
        ),
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const input = await readJsonObject(request, 20_000);
  if (input.status !== 200) {
    return NextResponse.json(
      { error: translateServerError(input.error, locale) },
      { status: input.status },
    );
  }
  const body = input.body;

  try {
    const order = await createOrder(body);
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return NextResponse.json(
        { error: translateServerError(error.message, locale) },
        { status: 422 },
      );
    }
    if (error instanceof OrderingPausedError) {
      return NextResponse.json(
        { error: translateServerError(error.message, locale) },
        { status: 409 },
      );
    }
    if (error instanceof DeliveryCheckUnavailableError) {
      return NextResponse.json(
        { error: translateServerError(error.message, locale) },
        { status: 503 },
      );
    }
    console.error("[api/orders] create failed:", error);
    return NextResponse.json(
      {
        error: translateServerError(
          "We couldn't place your order right now. Please try again in a moment.",
          locale,
        ),
      },
      { status: 500 },
    );
  }
}
