import { readJsonObject } from "@/lib/request-body";
import { after, NextResponse } from "next/server";
import { translateServerError } from "@/lib/i18n/dynamic";
import { getRequestLocale } from "@/lib/i18n/server";
import { notifySupportQuery } from "@/lib/notifications";
import { checkRateLimit, getClientKey } from "@/lib/rate-limit";
import { getStore } from "@/lib/store";
import { firstIssue, supportQuerySchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const locale = getRequestLocale(request);
  const limit = checkRateLimit(getClientKey(request, "support"), 8, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: translateServerError(
          "Too many messages. Please wait a few minutes and try again.",
          locale,
        ),
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  const input = await readJsonObject(request, 12_000);
  if (input.status !== 200) {
    return NextResponse.json(
      { error: translateServerError(input.error, locale) },
      { status: input.status },
    );
  }
  const body = input.body;

  // Honeypot field: real customers never see or fill this.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  const parsed = supportQuerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: translateServerError(firstIssue(parsed.error), locale) },
      { status: 422 },
    );
  }

  try {
    const query = await getStore().createSupportQuery({
      name: parsed.data.name,
      phone: parsed.data.phone,
      subject: parsed.data.subject,
      message: parsed.data.message,
    });
    after(async () => {
      try {
        await notifySupportQuery(query);
      } catch (error) {
        console.error("[api/support] support notification failed:", error);
      }
    });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("[api/support] failed:", error);
    return NextResponse.json(
      {
        error: translateServerError(
          "We couldn't send your message right now. Please try again or call us.",
          locale,
        ),
      },
      { status: 500 },
    );
  }
}
