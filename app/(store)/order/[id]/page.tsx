import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  XCircle,
} from "lucide-react";
import { OrderProgress } from "@/components/order/OrderProgress";
import { StatusRefresher } from "@/components/order/StatusRefresher";
import { isDemoMode } from "@/lib/config";
import {
  cn,
  formatDateKey,
  formatDateTime,
  formatINR,
  formatPhoneDisplay,
  orderBadgeTone,
  ORDER_STATUS_LABELS,
  packLabel,
  paymentBadgeTone,
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";
import { getOrderById } from "@/lib/orders";
import { getStore } from "@/lib/store";
import type { PaymentStatus } from "@/lib/types";

export const metadata: Metadata = {
  title: "Order Details",
  description: "Track your Mana Godavari Farm order and payment status.",
  robots: { index: false, follow: false },
};

interface OrderPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ submitted?: string | string[] }>;
}

interface BannerCopy {
  tone: "success" | "warning" | "info" | "danger";
  kicker: string;
  title: string;
  text: string;
}

function getBanner(
  orderStatus: string,
  paymentStatus: PaymentStatus,
  justSubmitted: boolean,
  orderNumber: string,
): BannerCopy {
  if (orderStatus === "cancelled") {
    return {
      tone: "danger",
      kicker: `Order ${orderNumber}`,
      title: "This order was cancelled",
      text: "If you already paid, our team will contact you about a refund. Reach out to support if you have any questions.",
    };
  }
  if (paymentStatus === "paid") {
    if (orderStatus === "delivered") {
      return {
        tone: "success",
        kicker: `Order ${orderNumber}`,
        title: "Delivered — enjoy your eggs!",
        text: "Your payment is verified and this order has been delivered. Thank you for supporting our family farm.",
      };
    }
    return {
      tone: "success",
      kicker: `Order ${orderNumber}`,
      title: "Payment verified — order confirmed!",
      text: "Thank you! We've received your payment and our team is getting your farm-fresh eggs ready.",
    };
  }
  if (paymentStatus === "awaiting_verification") {
    return {
      tone: "warning",
      kicker: `Order ${orderNumber}`,
      title: justSubmitted
        ? "Reference saved — verification in progress"
        : "We're verifying your payment",
      text: justSubmitted
        ? "Thanks! Our team will check your UPI reference and confirm your order shortly. Keep this page handy — you can also submit a corrected reference below if needed."
        : "Your payment reference is with our team for manual verification. This usually takes a few minutes during delivery hours.",
    };
  }
  if (paymentStatus === "refunded") {
    return {
      tone: "info",
      kicker: `Order ${orderNumber}`,
      title: "Payment marked as refunded",
      text: "This payment has been refunded. If you have any questions about the refund timing, please contact our support team.",
    };
  }
  if (paymentStatus === "failed") {
    return {
      tone: "danger",
      kicker: `Order ${orderNumber}`,
      title: "We couldn't verify your payment",
      text: "No problem — your order is still reserved. Pay using UPI and submit the correct reference, or contact us if money was debited from your account.",
    };
  }
  return {
    tone: "info",
    kicker: `Order ${orderNumber}`,
    title: "Your order is placed — complete payment",
    text: "We've reserved your farm-fresh eggs. Pay via UPI and submit your payment reference so we can confirm and deliver your order.",
  };
}

export default async function OrderPage({ params, searchParams }: OrderPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const order = await getOrderById(id);
  if (!order) notFound();

  const store = getStore();
  const [settings, demoMode] = await Promise.all([store.getSettings(), Promise.resolve(isDemoMode())]);

  const paymentStatus = order.payment?.status ?? order.paymentStatus;
  const justSubmitted = query.submitted === "1";
  const banner = getBanner(order.orderStatus, paymentStatus, justSubmitted, order.orderNumber);
  const needsPayment =
    order.orderStatus !== "cancelled" &&
    (paymentStatus === "pending" || paymentStatus === "failed" || paymentStatus === "awaiting_verification");
  const awaitingVerification = paymentStatus === "awaiting_verification";
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${order.latitude},${order.longitude}`;
  const shouldPoll =
    awaitingVerification ||
    (order.orderStatus !== "delivered" && order.orderStatus !== "cancelled");
  const estimatedDate = order.estimatedDeliveryDate;
  const estimatedDeliveryText =
    order.orderStatus === "cancelled"
      ? "This order was cancelled, so there is no delivery estimate."
      : estimatedDate
        ? formatDateKey(estimatedDate)
        : paymentStatus === "refunded"
          ? "This payment was refunded, so no delivery estimate is available."
          : paymentStatus === "paid"
            ? "Your estimated delivery date will be confirmed by our team shortly."
            : "Your estimated delivery date will be shown here once your payment is verified.";

  const BannerIcon =
    banner.tone === "success"
      ? CheckCircle2
      : banner.tone === "danger"
        ? XCircle
        : banner.tone === "warning"
          ? Clock
          : Info;

  return (
    <div className="page-shell order-page">
      <div className="container">
        <div className="order-top">
          <Link href="/eggs" className="text-link">
            ← Order more eggs
          </Link>
        </div>

        <section className={`order-hero order-hero-${banner.tone}`}>
          <span className="order-hero-icon" aria-hidden="true">
            <BannerIcon size={30} />
          </span>
          <div className="order-hero-copy">
            <span className="section-kicker">{banner.kicker}</span>
            <h1>{banner.title}</h1>
            <p>{banner.text}</p>

            <div className="order-hero-badges">
              <span className={cn("badge", `badge-${orderBadgeTone(order.orderStatus)}`)}>
                Order: {ORDER_STATUS_LABELS[order.orderStatus]}
              </span>
              <span className={cn("badge", `badge-${paymentBadgeTone(paymentStatus)}`)}>
                Payment: {PAYMENT_STATUS_LABELS[paymentStatus]}
              </span>
            </div>

            <div className="order-hero-actions">
              {needsPayment ? (
                <Link href={`/order/${order.id}/pay`} className="btn btn-primary btn-lg">
                  {awaitingVerification ? "View payment details" : "Pay Now"} ·{" "}
                  {formatINR(order.totalPaise)}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : null}
              <Link href="/support" className="btn btn-outline">
                Need help?
              </Link>
            </div>
          </div>
        </section>

        {justSubmitted && awaitingVerification ? (
          <div className="notice notice-success" role="status">
            <strong>Reference saved.</strong>{" "}
            {order.payment?.transactionRef
              ? `We've recorded UTR ${order.payment.transactionRef} and will verify it shortly.`
              : "We've recorded your payment reference and will verify it shortly."}
          </div>
        ) : null}

        <div className="order-layout">
          <div className="order-main">
            <section className="order-card" aria-labelledby="order-progress-heading">
              <h2 id="order-progress-heading" className="order-card-title">
                Order Progress
              </h2>
              <OrderProgress status={order.orderStatus} />
            </section>

            <section className="order-card order-estimate-card" aria-labelledby="order-estimate-heading">
              <div className="order-estimate-head">
                <span className="order-estimate-icon" aria-hidden="true">
                  <CalendarDays size={20} />
                </span>
                <div>
                  <h2 id="order-estimate-heading" className="order-card-title">
                    Estimated Delivery
                  </h2>
                  <p className={cn("order-estimate-value", !estimatedDate && "is-pending")}>
                    {estimatedDeliveryText}
                  </p>
                </div>
              </div>
            </section>

            <section className="order-card" aria-labelledby="order-items-heading">
              <h2 id="order-items-heading" className="order-card-title">
                Items in this Order
              </h2>
              <ul className="order-items" aria-label="Ordered items">
                {order.items.map((item) => (
                  <li key={item.id} className="order-item">
                    <div className="order-item-info">
                      <strong>{item.productName}</strong>
                      <span>
                        {packLabel(item.packSize)} × {item.quantity} @{" "}
                        {formatINR(item.unitPricePaise)}
                      </span>
                    </div>
                    <span className="order-item-total">
                      {formatINR(item.lineTotalPaise)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="summary-rows order-totals">
                <div className="summary-row">
                  <dt>
                    Items ({itemCount} {itemCount === 1 ? "pack" : "packs"})
                  </dt>
                  <dd>{formatINR(order.subtotalPaise)}</dd>
                </div>
                <div className="summary-row">
                  <dt>Delivery</dt>
                  <dd className={order.deliveryFeePaise === 0 ? "free-text" : undefined}>
                    {order.deliveryFeePaise === 0
                      ? "FREE"
                      : formatINR(order.deliveryFeePaise)}
                  </dd>
                </div>
              </dl>
              <div className="summary-total">
                <span>Total</span>
                <strong>{formatINR(order.totalPaise)}</strong>
              </div>
            </section>

            <section className="order-card" aria-labelledby="order-delivery-heading">
              <h2 id="order-delivery-heading" className="order-card-title">
                Delivery Details
              </h2>
              <dl className="order-details">
                <div>
                  <dt>Name</dt>
                  <dd>{order.customerName}</dd>
                </div>
                <div>
                  <dt>Mobile</dt>
                  <dd>
                    <a href={`tel:+91${order.customerPhone}`}>
                      {formatPhoneDisplay(order.customerPhone)}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>Address</dt>
                  <dd>{order.deliveryAddress}</dd>
                </div>
                {order.hubName ? (
                  <div>
                    <dt>Delivery hub</dt>
                    <dd>{order.hubName}</dd>
                  </div>
                ) : null}
                {order.notes ? (
                  <div>
                    <dt>Delivery note</dt>
                    <dd>{order.notes}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>Location pin</dt>
                  <dd>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-link"
                    >
                      Open in Google Maps
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>{" "}
                    <span className="order-coords">
                      ({order.latitude.toFixed(5)}, {order.longitude.toFixed(5)})
                    </span>
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <aside className="order-aside" aria-label="Payment and order information">
            <div className="summary-card">
              <h2 className="summary-title">Payment</h2>
              <dl className="order-details">
                <div>
                  <dt>Amount</dt>
                  <dd>
                    <strong>{formatINR(order.totalPaise)}</strong>
                  </dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd>
                    <span className={cn("badge", `badge-${paymentBadgeTone(paymentStatus)}`)}>
                      {PAYMENT_STATUS_LABELS[paymentStatus]}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>Method</dt>
                  <dd>UPI · {order.payment?.upiId || settings.upiId}</dd>
                </div>
                {order.payment?.transactionRef ? (
                  <div>
                    <dt>Your UTR</dt>
                    <dd className="order-utr">{order.payment.transactionRef}</dd>
                  </div>
                ) : null}
                {paymentStatus === "paid" && order.payment?.verifiedAt ? (
                  <div>
                    <dt>Verified on</dt>
                    <dd>{formatDateTime(order.payment.verifiedAt)}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>Placed on</dt>
                  <dd>{formatDateTime(order.createdAt)}</dd>
                </div>
              </dl>

              {needsPayment ? (
                <Link
                  href={`/order/${order.id}/pay`}
                  className="btn btn-primary btn-block"
                >
                  {awaitingVerification ? "View payment details" : "Pay Now"}
                </Link>
              ) : null}

              {awaitingVerification ? (
                <p className="summary-note">
                  <Clock size={15} aria-hidden="true" />
                  We usually verify payments within a few minutes during delivery hours. This
                  page refreshes automatically.
                </p>
              ) : null}

              <div className="order-help-box">
                <strong>Order {order.orderNumber}</strong>
                <span>
                  Use this Order ID to check your status anytime, or keep it handy when
                  calling or messaging us about this order.
                </span>
                <Link href={`/support?order=${order.id}`} className="text-link">
                  Contact support
                </Link>
              </div>
            </div>

            {demoMode ? (
              <p className="order-demo-note">
                <Info size={15} aria-hidden="true" />
                Demo preview: orders and payments are stored locally and verified manually from
                the admin panel.
              </p>
            ) : null}
          </aside>
        </div>
      </div>

      {shouldPoll ? <StatusRefresher /> : null}
    </div>
  );
}
