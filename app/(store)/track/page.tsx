import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { OrderProgress } from "@/components/order/OrderProgress";
import { ArrowRight, PackageSearch, Search, ShieldCheck } from "lucide-react";
import { cn, formatDateKey, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { getOrderByReference } from "@/lib/orders";
import { checkRateLimit } from "@/lib/rate-limit";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Track Your Order",
  description:
    "Check the status of your Mana Godavari Farm order using your Order ID — no account or login needed.",
};

interface TrackPageProps {
  searchParams: Promise<{ order?: string | string[] }>;
}

export default async function TrackPage({ searchParams }: TrackPageProps) {
  const query = await searchParams;
  const rawValue = typeof query.order === "string" ? query.order : "";
  const submitted = rawValue.trim().slice(0, 64);
  let order = null;
  let error: string | null = null;

  if (query.order !== undefined) {
    if (!submitted) {
      error = "Enter your Order ID to check the status of your order.";
    } else {
      const headerList = await headers();
      const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
      const clientIp = forwarded || headerList.get("x-real-ip")?.trim() || "local";
      const limit = checkRateLimit(`track-order:${clientIp}`, 20, 10 * 60 * 1000);

      if (!limit.allowed) {
        error = "Too many order lookups. Please wait a few minutes and try again.";
      } else {
        order = await getOrderByReference(submitted);
        if (!order) {
          error =
            "We couldn't find an order with that ID. Please check the Order ID from your confirmation page and try again.";
        }
      }
    }
  }

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow-pill">
            <PackageSearch size={15} aria-hidden="true" />
            No login needed
          </span>
          <h1 className="page-hero-title">Track Your Order</h1>
          <p className="page-hero-lead">Check your order status with your Order ID</p>
          <p className="page-hero-text">
            Placed your order without creating an account? Enter the Order ID from your
            confirmation page to see the latest delivery and payment status.
          </p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="track-layout">
            <section className="track-card" aria-labelledby="track-heading">
              <h2 id="track-heading">Check your order status</h2>
              <p className="track-lead">
                Your Order ID looks like <strong>MGF-261223-AB12</strong> and is shown on
                your payment screen and order confirmation.
              </p>

              {order && (
                <div role="status">
                  <h3>{order.orderNumber}</h3>
                  <OrderProgress status={order.orderStatus} />
                  <p>Payment · {PAYMENT_STATUS_LABELS[order.paymentStatus]}</p>
                  {order.orderStatus !== "cancelled" && order.paymentStatus === "paid" && (
                    <p>{order.estimatedDeliveryDate
                      ? `Estimated delivery · ${formatDateKey(order.estimatedDeliveryDate)}`
                      : "Delivery date pending"}</p>
                  )}
                  <p className="field-help">Use your private confirmation link for full details and payment changes.</p>
                </div>
              )}

              <form action="/track" method="get" className="track-form">
                {error ? (
                  <div className="notice notice-error" id="track-order-error" role="alert">
                    {error}
                  </div>
                ) : null}

                <div className="form-field">
                  <label htmlFor="track-order" className="form-label">
                    Order ID <span className="req">*</span>
                  </label>
                  <div className="track-form-row">
                    <input
                      id="track-order"
                      name="order"
                      type="text"
                      className={cn("input", error && "has-error")}
                      placeholder="MGF-261223-AB12"
                      defaultValue={submitted}
                      autoComplete="off"
                      autoCapitalize="characters"
                      spellCheck={false}
                      maxLength={64}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "track-order-error" : "track-order-help"}
                      required
                    />
                    <button type="submit" className="btn btn-primary">
                      <Search size={17} aria-hidden="true" />
                      Check Status
                    </button>
                  </div>
                  {!error ? (
                    <p className="field-help" id="track-order-help">
                      You can enter the Order ID with or without the dashes.
                    </p>
                  ) : null}
                </div>
              </form>

              <div className="track-actions">
                <Link href="/eggs" className="text-link">
                  Order more eggs
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </section>

            <aside className="track-help-card" aria-labelledby="track-help-heading">
              <span className="track-help-icon" aria-hidden="true">
                <ShieldCheck size={24} />
              </span>
              <h2 id="track-help-heading">Where do I find my Order ID?</h2>
              <ul className="track-help-list">
                <li>It is shown on your payment page and order confirmation screen.</li>
                <li>It is also used as the note in your UPI payment request.</li>
                <li>It looks like MGF-261223-AB12.</li>
              </ul>
              <p className="track-help-foot">
                Lost your Order ID or need help with a payment?{" "}
                <Link href="/support" className="text-link">
                  Contact support
                </Link>
              </p>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
