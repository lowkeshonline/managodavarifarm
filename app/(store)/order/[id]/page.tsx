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
  packLabel,
  paymentBadgeTone,
} from "@/lib/format";
import { formatMessage } from "@/lib/i18n/config";
import { translateHubName, translateProductName } from "@/lib/i18n/dynamic";
import type { Messages } from "@/lib/i18n/en";
import { getI18n } from "@/lib/i18n/server";
import { getOrderById } from "@/lib/orders";
import { getStore } from "@/lib/store";
import type { PaymentStatus } from "@/lib/types";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.order.title,
    description: t.meta.order.description,
    robots: { index: false, follow: false },
  };
}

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
  t: Messages,
): BannerCopy {
  const kicker = formatMessage(t.order.kicker, { orderNumber });
  if (orderStatus === "cancelled") {
    return {
      tone: "danger",
      kicker,
      title: t.order.banners.cancelled.title,
      text: t.order.banners.cancelled.text,
    };
  }
  if (paymentStatus === "paid") {
    if (orderStatus === "delivered") {
      return {
        tone: "success",
        kicker,
        title: t.order.banners.delivered.title,
        text: t.order.banners.delivered.text,
      };
    }
    return {
      tone: "success",
      kicker,
      title: t.order.banners.paid.title,
      text: t.order.banners.paid.text,
    };
  }
  if (paymentStatus === "awaiting_verification") {
    return {
      tone: "warning",
      kicker,
      title: justSubmitted
        ? t.order.banners.awaitingJustSubmitted.title
        : t.order.banners.awaiting.title,
      text: justSubmitted
        ? t.order.banners.awaitingJustSubmitted.text
        : t.order.banners.awaiting.text,
    };
  }
  if (paymentStatus === "refunded") {
    return {
      tone: "info",
      kicker,
      title: t.order.banners.refunded.title,
      text: t.order.banners.refunded.text,
    };
  }
  if (paymentStatus === "failed") {
    return {
      tone: "danger",
      kicker,
      title: t.order.banners.failed.title,
      text: t.order.banners.failed.text,
    };
  }
  return {
    tone: "info",
    kicker,
    title: t.order.banners.pending.title,
    text: t.order.banners.pending.text,
  };
}

export default async function OrderPage({ params, searchParams }: OrderPageProps) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const order = await getOrderById(id);
  if (!order) notFound();

  const { t, locale } = await getI18n();
  const store = getStore();
  const [settings, demoMode] = await Promise.all([store.getSettings(), Promise.resolve(isDemoMode())]);

  const paymentStatus = order.payment?.status ?? order.paymentStatus;
  const justSubmitted = query.submitted === "1";
  const banner = getBanner(order.orderStatus, paymentStatus, justSubmitted, order.orderNumber, t);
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
      ? t.order.estimate.cancelled
      : estimatedDate
        ? formatDateKey(estimatedDate, locale)
        : paymentStatus === "refunded"
          ? t.order.estimate.refunded
          : paymentStatus === "paid"
            ? t.order.estimate.paidPending
            : t.order.estimate.unpaid;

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
            {t.order.moreEggs}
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
                {formatMessage(t.order.orderBadge, {
                  status: t.status.order[order.orderStatus],
                })}
              </span>
              <span className={cn("badge", `badge-${paymentBadgeTone(paymentStatus)}`)}>
                {formatMessage(t.order.paymentBadge, {
                  status: t.status.payment[paymentStatus],
                })}
              </span>
            </div>

            <div className="order-hero-actions">
              {needsPayment ? (
                <Link href={`/order/${order.id}/pay`} className="btn btn-primary btn-lg">
                  {awaitingVerification ? t.order.viewPaymentDetails : t.order.payNow} ·{" "}
                  {formatINR(order.totalPaise)}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
              ) : null}
              <Link href="/support" className="btn btn-outline">
                {t.order.needHelp}
              </Link>
            </div>
          </div>
        </section>

        {justSubmitted && awaitingVerification ? (
          <div className="notice notice-success" role="status">
            <strong>{t.order.referenceSavedStrong}</strong>{" "}
            {order.payment?.transactionRef
              ? formatMessage(t.order.referenceSavedWithUtr, {
                  utr: order.payment.transactionRef,
                })
              : t.order.referenceSavedGeneric}
          </div>
        ) : null}

        <div className="order-layout">
          <div className="order-main">
            <section className="order-card" aria-labelledby="order-progress-heading">
              <h2 id="order-progress-heading" className="order-card-title">
                {t.order.progressTitle}
              </h2>
              <OrderProgress status={order.orderStatus} locale={locale} />
            </section>

            <section className="order-card order-estimate-card" aria-labelledby="order-estimate-heading">
              <div className="order-estimate-head">
                <span className="order-estimate-icon" aria-hidden="true">
                  <CalendarDays size={20} />
                </span>
                <div>
                  <h2 id="order-estimate-heading" className="order-card-title">
                    {t.order.estimatedTitle}
                  </h2>
                  <p className={cn("order-estimate-value", !estimatedDate && "is-pending")}>
                    {estimatedDeliveryText}
                  </p>
                </div>
              </div>
            </section>

            <section className="order-card" aria-labelledby="order-items-heading">
              <h2 id="order-items-heading" className="order-card-title">
                {t.order.itemsTitle}
              </h2>
              <ul className="order-items" aria-label={t.order.itemsAria}>
                {order.items.map((item) => (
                  <li key={item.id} className="order-item">
                    <div className="order-item-info">
                      <strong>
                        {translateProductName(item.productName, "", locale)}
                      </strong>
                      <span>
                        {formatMessage(t.order.itemMeta, {
                          pack: packLabel(item.packSize, locale),
                          quantity: item.quantity,
                          price: formatINR(item.unitPricePaise),
                        })}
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
                    {formatMessage(t.common.itemsCount, {
                      count: itemCount,
                      unit:
                        itemCount === 1 ? t.common.packSingular : t.common.packPlural,
                    })}
                  </dt>
                  <dd>{formatINR(order.subtotalPaise)}</dd>
                </div>
                <div className="summary-row">
                  <dt>{t.common.delivery}</dt>
                  <dd className={order.deliveryFeePaise === 0 ? "free-text" : undefined}>
                    {order.deliveryFeePaise === 0
                      ? t.common.free
                      : formatINR(order.deliveryFeePaise)}
                  </dd>
                </div>
              </dl>
              <div className="summary-total">
                <span>{t.common.total}</span>
                <strong>{formatINR(order.totalPaise)}</strong>
              </div>
            </section>

            <section className="order-card" aria-labelledby="order-delivery-heading">
              <h2 id="order-delivery-heading" className="order-card-title">
                {t.order.deliveryDetailsTitle}
              </h2>
              <dl className="order-details">
                <div>
                  <dt>{t.order.name}</dt>
                  <dd>{order.customerName}</dd>
                </div>
                <div>
                  <dt>{t.order.mobile}</dt>
                  <dd>
                    <a href={`tel:+91${order.customerPhone}`}>
                      {formatPhoneDisplay(order.customerPhone)}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt>{t.order.address}</dt>
                  <dd>{order.deliveryAddress}</dd>
                </div>
                {order.hubName ? (
                  <div>
                    <dt>{t.order.hub}</dt>
                    <dd>{translateHubName(order.hubName, locale)}</dd>
                  </div>
                ) : null}
                {order.notes ? (
                  <div>
                    <dt>{t.order.note}</dt>
                    <dd>{order.notes}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>{t.order.pin}</dt>
                  <dd>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-link"
                    >
                      {t.order.openMaps}
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>{" "}
                    <span className="order-coords">
                      {formatMessage(t.order.coords, {
                        lat: order.latitude.toFixed(5),
                        lng: order.longitude.toFixed(5),
                      })}
                    </span>
                  </dd>
                </div>
              </dl>
            </section>
          </div>

          <aside className="order-aside" aria-label={t.order.asideAria}>
            <div className="summary-card">
              <h2 className="summary-title">{t.order.paymentTitle}</h2>
              <dl className="order-details">
                <div>
                  <dt>{t.order.amount}</dt>
                  <dd>
                    <strong>{formatINR(order.totalPaise)}</strong>
                  </dd>
                </div>
                <div>
                  <dt>{t.order.status}</dt>
                  <dd>
                    <span className={cn("badge", `badge-${paymentBadgeTone(paymentStatus)}`)}>
                      {t.status.payment[paymentStatus]}
                    </span>
                  </dd>
                </div>
                <div>
                  <dt>{t.order.method}</dt>
                  <dd>
                    {formatMessage(t.order.upiMethod, {
                      upiId: order.payment?.upiId || settings.upiId,
                    })}
                  </dd>
                </div>
                {order.payment?.transactionRef ? (
                  <div>
                    <dt>{t.order.utr}</dt>
                    <dd className="order-utr">{order.payment.transactionRef}</dd>
                  </div>
                ) : null}
                {paymentStatus === "paid" && order.payment?.verifiedAt ? (
                  <div>
                    <dt>{t.order.verifiedOn}</dt>
                    <dd>{formatDateTime(order.payment.verifiedAt, locale)}</dd>
                  </div>
                ) : null}
                <div>
                  <dt>{t.order.placedOn}</dt>
                  <dd>{formatDateTime(order.createdAt, locale)}</dd>
                </div>
              </dl>

              {needsPayment ? (
                <Link
                  href={`/order/${order.id}/pay`}
                  className="btn btn-primary btn-block"
                >
                  {awaitingVerification ? t.order.viewPaymentDetails : t.order.payNow}
                </Link>
              ) : null}

              {awaitingVerification ? (
                <p className="summary-note">
                  <Clock size={15} aria-hidden="true" />
                  {t.order.awaitingNote}
                </p>
              ) : null}

              <div className="order-help-box">
                <strong>
                  {formatMessage(t.order.helpTitle, { orderNumber: order.orderNumber })}
                </strong>
                <span>{t.order.helpText}</span>
                <Link href={`/support?order=${order.id}`} className="text-link">
                  {t.order.contactSupport}
                </Link>
              </div>
            </div>

            {demoMode ? (
              <p className="order-demo-note">
                <Info size={15} aria-hidden="true" />
                {t.order.demoNote}
              </p>
            ) : null}
          </aside>
        </div>
      </div>

      {shouldPoll ? <StatusRefresher /> : null}
    </div>
  );
}
