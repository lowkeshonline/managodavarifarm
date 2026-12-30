import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Info, QrCode, ShieldCheck, Smartphone } from "lucide-react";
import { CopyButton } from "@/components/payment/CopyButton";
import { PaymentReferenceForm } from "@/components/payment/PaymentReferenceForm";
import { isDemoMode } from "@/lib/config";
import {
  cn,
  formatINR,
  packLabel,
  paymentBadgeTone,
} from "@/lib/format";
import { formatMessage } from "@/lib/i18n/config";
import { translateProductName } from "@/lib/i18n/dynamic";
import { getI18n } from "@/lib/i18n/server";
import { getOrderById } from "@/lib/orders";
import { getStore } from "@/lib/store";
import { buildUpiUri } from "@/lib/upi";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.pay.title,
    description: t.meta.pay.description,
    robots: { index: false, follow: false },
  };
}

interface PayPageProps {
  params: Promise<{ id: string }>;
}

export default async function PayOrderPage({ params }: PayPageProps) {
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  const payment = order.payment;
  const paymentStatus = payment?.status ?? order.paymentStatus;

  if (paymentStatus === "paid" || paymentStatus === "refunded" || order.orderStatus === "cancelled") {
    redirect(`/order/${order.id}`);
  }

  const { t, locale } = await getI18n();
  const store = getStore();
  const settings = await store.getSettings();
  const demoMode = isDemoMode();

  const upiId = payment?.upiId || settings.upiId;
  const payeeName = settings.upiPayeeName;
  const upiParams = {
    upiId,
    payeeName,
    amountPaise: order.totalPaise,
    note: order.orderNumber,
  };
  const upiUri = buildUpiUri(upiParams);

  const qrDataUrl = await QRCode.toDataURL(upiUri, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 480,
    color: { dark: "#1e4d2bff", light: "#fffdf6ff" },
  });

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const itemUnit = itemCount === 1 ? t.common.packSingular : t.common.packPlural;
  const amountLabel = formatINR(order.totalPaise);
  const stepVars = { amount: amountLabel, payee: payeeName };

  return (
    <div className="page-shell pay-page">
      <div className="container">
        <div className="page-heading">
          <div>
            <span className="section-kicker">{t.pay.kicker}</span>
            <h1>{t.pay.title}</h1>
            <p>{formatMessage(t.pay.lead, { orderNumber: order.orderNumber, amount: amountLabel })}</p>
          </div>
          <Link href={`/order/${order.id}`} className="text-link">
            {t.pay.viewOrderStatus}
          </Link>
        </div>

        {demoMode ? (
          <div className="notice notice-warning pay-demo-notice" role="note">
            <strong>{t.pay.demoTitle}</strong> {t.pay.demoText}
          </div>
        ) : null}

        <div className="pay-layout">
          <div className="pay-main">
            <section className="pay-card pay-amount-card" aria-labelledby="pay-amount-label">
              <div>
                <span className="pay-label" id="pay-amount-label">
                  {t.pay.amountLabel}
                </span>
                <p className="pay-amount">{amountLabel}</p>
                <p className="pay-amount-meta">
                  {order.deliveryFeePaise === 0
                    ? formatMessage(t.pay.amountMetaFree, {
                        count: itemCount,
                        unit: itemUnit,
                      })
                    : formatMessage(t.pay.amountMetaPaid, {
                        count: itemCount,
                        unit: itemUnit,
                        fee: formatINR(order.deliveryFeePaise),
                      })}
                </p>
              </div>
              <span className={cn("badge", `badge-${paymentBadgeTone(paymentStatus)}`)}>
                {t.status.payment[paymentStatus]}
              </span>
            </section>

            <section className="pay-card" aria-labelledby="pay-qr-heading">
              <div className="pay-card-head">
                <span className="pay-icon" aria-hidden="true">
                  <QrCode size={20} />
                </span>
                <div>
                  <h2 id="pay-qr-heading">{t.pay.qrTitle}</h2>
                  <p>{t.pay.qrText}</p>
                </div>
              </div>

              <div className="pay-qr-layout">
                <div className="pay-qr-box">
                  <Image
                    src={qrDataUrl}
                    alt={formatMessage(t.pay.qrAlt, {
                      amount: amountLabel,
                      payee: payeeName,
                    })}
                    width={480}
                    height={480}
                    unoptimized
                    className="pay-qr-img"
                    priority
                  />
                  <span className="pay-qr-amount">{amountLabel}</span>
                  <a
                    href={qrDataUrl}
                    download="mana-godavari-farm-upi-qr.png"
                    className="pay-qr-save"
                  >
                    {t.pay.saveQr}
                  </a>
                </div>

                <div className="pay-qr-info">
                  <ol className="pay-steps">
                    {t.pay.steps.map((step, index) => (
                      <li key={step.title}>
                        <span className="pay-step-num" aria-hidden="true">
                          {index + 1}
                        </span>
                        <div>
                          <strong>{step.title}</strong>
                          <p>{formatMessage(step.text, stepVars)}</p>
                        </div>
                      </li>
                    ))}
                  </ol>

                  <div className="pay-upi-row">
                    <div>
                      <span className="pay-label">{t.pay.upiIdLabel}</span>
                      <strong className="pay-upi-id">{upiId}</strong>
                    </div>
                    <CopyButton value={upiId} label={t.pay.copyUpiId} />
                  </div>
                </div>
              </div>
            </section>

            <section className="pay-card" aria-labelledby="pay-utr-heading">
              <div className="pay-card-head">
                <span className="pay-icon pay-icon-soft" aria-hidden="true">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h2 id="pay-utr-heading">{t.pay.utrTitle}</h2>
                  <p>{t.pay.utrText}</p>
                </div>
              </div>
              <PaymentReferenceForm
                orderId={order.id}
                paymentStatus={paymentStatus}
                initialReference={payment?.transactionRef ?? null}
              />
            </section>
          </div>

          <aside className="checkout-aside" aria-label={t.pay.summary.aria}>
            <div className="summary-card checkout-summary">
              <h2 className="summary-title">{t.pay.summary.title}</h2>
              <p className="pay-order-number">
                {t.pay.summary.orderPrefix} <strong>{order.orderNumber}</strong>
              </p>

              <ul className="checkout-items" aria-label={t.pay.summary.itemsAria}>
                {order.items.map((item) => (
                  <li key={item.id} className="checkout-item">
                    <div className="checkout-item-info">
                      <strong>
                        {translateProductName(item.productName, "", locale)}
                      </strong>
                      <span>
                        {packLabel(item.packSize, locale)} × {item.quantity}
                      </span>
                    </div>
                    <span className="checkout-item-total">
                      {formatINR(item.lineTotalPaise)}
                    </span>
                  </li>
                ))}
              </ul>

              <dl className="summary-rows">
                <div className="summary-row">
                  <dt>
                    {formatMessage(t.common.itemsCount, {
                      count: itemCount,
                      unit: itemUnit,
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
                <strong>{amountLabel}</strong>
              </div>

              <div className="pay-method-box">
                <span className="pay-method-icon" aria-hidden="true">
                  <Smartphone size={19} />
                </span>
                <div>
                  <strong>{t.pay.summary.payMethodTitle}</strong>
                  <span>{t.pay.summary.payMethodText}</span>
                </div>
              </div>

              <Link href={`/order/${order.id}`} className="btn btn-outline btn-block">
                {t.pay.summary.trackOrder}
              </Link>

              <p className="summary-note">
                <Info size={15} aria-hidden="true" />
                {t.pay.summary.note}
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
