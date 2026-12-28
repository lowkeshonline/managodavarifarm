import { NextResponse } from "next/server";
import {
  DeliveryCheckUnavailableError,
  OrderingPausedError,
  OrderValidationError,
} from "@/lib/errors";
import { createOrder } from "@/lib/orders";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const limit = checkRateLimit(getClientKey(request, "orders"), 10, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many order attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  if (Number(request.headers.get("content-length") ?? 0) > 20_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const order = await createOrder(body);
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof OrderingPausedError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof DeliveryCheckUnavailableError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    console.error("[api/orders] create failed:", error);
    return NextResponse.json(
      { error: "We couldn't place your order right now. Please try again in a moment." },
      { status: 500 },
    );
  }
}
