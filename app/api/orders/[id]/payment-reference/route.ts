import { readJsonObject } from "@/lib/request-body";
import { NextResponse, after } from "next/server";
import {
  OrderNotFoundError,
  OrderStateError,
  OrderValidationError,
} from "@/lib/errors";
import { translateServerError } from "@/lib/i18n/dynamic";
import { getRequestLocale } from "@/lib/i18n/server";
import { notifyNewOrder } from "@/lib/notifications";
import { submitPaymentReference } from "@/lib/orders";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";

export const runtime = "nodejs";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const locale = getRequestLocale(request);
  const { id } = await params;

  const limit = checkRateLimit(
    getClientKey(request, "payment-reference"),
    20,
    10 * 60 * 1000,
  );
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: translateServerError(
          "Too many attempts. Please wait a few minutes and try again.",
          locale,
        ),
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const input = await readJsonObject(request, 5_000);
  if (input.status !== 200) {
    return NextResponse.json(
      { error: translateServerError(input.error, locale) },
      { status: input.status },
    );
  }
  const body = input.body;

  try {
    const { order, notify } = await submitPaymentReference(id, body);
    if (notify) after(async () => {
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
      return NextResponse.json(
        { error: translateServerError(error.message, locale) },
        { status: 422 },
      );
    }
    if (error instanceof OrderNotFoundError) {
      return NextResponse.json(
        { error: translateServerError(error.message, locale) },
        { status: 404 },
      );
    }
    if (error instanceof OrderStateError) {
      return NextResponse.json(
        { error: translateServerError(error.message, locale) },
        { status: 409 },
      );
    }
    console.error("[api/payment-reference] failed:", error);
    return NextResponse.json(
      {
        error: translateServerError(
          "We couldn't save your payment reference right now. Please try again.",
          locale,
        ),
      },
      { status: 500 },
    );
  }
}
