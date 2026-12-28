import { NextResponse, after } from "next/server";
import {
  OrderNotFoundError,
  OrderStateError,
  OrderValidationError,
} from "@/lib/errors";
import { notifyNewOrder } from "@/lib/notifications";
import { submitPaymentReference } from "@/lib/orders";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const limit = checkRateLimit(
    getClientKey(request, "payment-reference"),
    20,
    10 * 60 * 1000,
  );
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  if (Number(request.headers.get("content-length") ?? 0) > 5_000) {
    return NextResponse.json({ error: "Request is too large." }, { status: 413 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const order = await submitPaymentReference(id, body);
    after(async () => {
      try {
        await notifyNewOrder(order);
      } catch (error) {
        console.error("[api/payment-reference] new-order notification failed:", error);
      }
    });
    return NextResponse.json({
      ok: true,
      orderId: order.id,
      orderNumber: order.orderNumber,
      paymentStatus: order.paymentStatus,
      orderStatus: order.orderStatus,
    });
  } catch (error) {
    if (error instanceof OrderValidationError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    if (error instanceof OrderNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof OrderStateError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    console.error("[api/payment-reference] failed:", error);
    return NextResponse.json(
      { error: "We couldn't save your payment reference right now. Please try again." },
      { status: 500 },
    );
  }
}
