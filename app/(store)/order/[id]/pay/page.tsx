import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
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
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";
import { getOrderById } from "@/lib/orders";
import { getStore } from "@/lib/store";
import { buildPhonePeUri, buildUpiUri } from "@/lib/upi";

export const metadata: Metadata = {
  title: "Pay for Your Order",
  description: "Pay for your Mana Godavari Farm order securely via UPI or PhonePe.",
  robots: { index: false, follow: false },
};

const MOBILE_UA_PATTERN = /Android|iPhone|iPad|iPod|Windows Phone|IEMobile|Opera Mini|Mobile/i;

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

  const store = getStore();
  const [settings, headerList] = await Promise.all([store.getSettings(), headers()]);
  const userAgent = headerList.get("user-agent") ?? "";
  const isMobile = MOBILE_UA_PATTERN.test(userAgent);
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
  const phonePeUri = buildPhonePeUri(upiParams);

  const qrDataUrl = await QRCode.toDataURL(upiUri, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 480,
    color: { dark: "#1e4d2bff", light: "#fffdf6ff" },
  });

  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const amountLabel = formatINR(order.totalPaise);

  return (
    <div className="page-shell pay-page">
      <div className="container">
        <div className="page-heading">
          <div>
            <span className="section-kicker">Step 2 of 2 · Payment</span>
            <h1>Complete your payment</h1>
            <p>
              Order <strong>{order.orderNumber}</strong> is reserved. Pay{" "}
              <strong>{amountLabel}</strong> via UPI and submit your reference to confirm it.
            </p>
          </div>
          <Link href={`/order/${order.id}`} className="text-link">
            View order status
          </Link>
        </div>

        {demoMode ? (
          <div className="notice notice-warning pay-demo-notice" role="note">
            <strong>Demo mode:</strong> online payments aren&apos;t live in this preview.
            Please don&apos;t send real money. You can still test the flow by submitting any 8+
            character reference number.
          </div>
        ) : null}

        <div className="pay-layout">
          <div className="pay-main">
            <section className="pay-card pay-amount-card" aria-labelledby="pay-amount-label">
              <div>
                <span className="pay-label" id="pay-amount-label">
                  Amount to pay
                </span>
                <p className="pay-amount">{amountLabel}</p>
                <p className="pay-amount-meta">
                  {itemCount} {itemCount === 1 ? "pack" : "packs"} ·{" "}
                  {order.deliveryFeePaise === 0
                    ? "free delivery"
                    : `includes ${formatINR(order.deliveryFeePaise)} delivery`}
                </p>
              </div>
              <span className={cn("badge", `badge-${paymentBadgeTone(paymentStatus)}`)}>
                {PAYMENT_STATUS_LABELS[paymentStatus]}
              </span>
            </section>

            {isMobile ? (
              <section className="pay-card" aria-labelledby="pay-mobile-heading">
                <div className="pay-card-head">
                  <span className="pay-icon" aria-hidden="true">
                    <Smartphone size={20} />
                  </span>
                  <div>
                    <h2 id="pay-mobile-heading">Pay with PhonePe or any UPI app</h2>
                    <p>
                      Tap a button below — the payee and exact amount are filled in for you.
                    </p>
                  </div>
                </div>

                <div className="pay-app-actions">
                  <a href={phonePeUri} className="btn btn-primary btn-block btn-lg">
                    Pay {amountLabel} with PhonePe
                  </a>
                  <a href={upiUri} className="btn btn-outline btn-block btn-lg">
                    Open in another UPI app
                  </a>
                </div>

                <div className="pay-upi-row">
                  <div>
                    <span className="pay-label">UPI ID</span>
                    <strong className="pay-upi-id">{upiId}</strong>
                  </div>
                  <CopyButton value={upiId} label="Copy UPI ID" />
                </div>

                <p className="field-help">
                  Before paying, check that your app shows <strong>{payeeName}</strong> and{" "}
                  <strong>{amountLabel}</strong>. Paying on a computer instead? Open this page
                  there to scan the QR code.
                </p>

                <details className="pay-qr-details">
                  <summary>
                    <QrCode size={16} aria-hidden="true" />
                    Or scan the QR code
                  </summary>
                  <div className="pay-qr-box pay-qr-box-small">
                    <Image
                      src={qrDataUrl}
                      alt={`UPI QR code to pay ${amountLabel} to ${payeeName}`}
                      width={480}
                      height={480}
                      unoptimized
                      className="pay-qr-img"
                    />
                  </div>
                </details>
              </section>
            ) : (
              <section className="pay-card" aria-labelledby="pay-qr-heading">
                <div className="pay-card-head">
                  <span className="pay-icon" aria-hidden="true">
                    <QrCode size={20} />
                  </span>
                  <div>
                    <h2 id="pay-qr-heading">Scan the QR to pay</h2>
                    <p>
                      Open PhonePe, Google Pay, Paytm, BHIM or any UPI app, tap Scan and point
                      at the code.
                    </p>
                  </div>
                </div>

                <div className="pay-qr-layout">
                  <div className="pay-qr-box">
                    <Image
                      src={qrDataUrl}
                      alt={`UPI QR code to pay ${amountLabel} to ${payeeName}`}
                      width={480}
                      height={480}
                      unoptimized
                      className="pay-qr-img"
                      priority
                    />
                    <span className="pay-qr-amount">{amountLabel}</span>
                  </div>

                  <div className="pay-qr-info">
                    <ol className="pay-steps">
                      <li>
                        <span className="pay-step-num" aria-hidden="true">
                          1
                        </span>
                        <div>
                          <strong>Scan with any UPI app</strong>
                          <p>The exact amount and payee are built into this QR code.</p>
                        </div>
                      </li>
                      <li>
                        <span className="pay-step-num" aria-hidden="true">
                          2
                        </span>
                        <div>
                          <strong>Check the details</strong>
                          <p>
                            Pay <strong>{amountLabel}</strong> to <strong>{payeeName}</strong>.
                          </p>
                        </div>
                      </li>
                      <li>
                        <span className="pay-step-num" aria-hidden="true">
                          3
                        </span>
                        <div>
                          <strong>Submit your UTR below</strong>
                          <p>Enter the reference number from your payment app.</p>
                        </div>
                      </li>
                    </ol>

                    <div className="pay-upi-row">
                      <div>
                        <span className="pay-label">UPI ID</span>
                        <strong className="pay-upi-id">{upiId}</strong>
                      </div>
                      <CopyButton value={upiId} label="Copy UPI ID" />
                    </div>
                  </div>
                </div>
              </section>
            )}

            <section className="pay-card" aria-labelledby="pay-utr-heading">
              <div className="pay-card-head">
                <span className="pay-icon pay-icon-soft" aria-hidden="true">
                  <ShieldCheck size={20} />
                </span>
                <div>
                  <h2 id="pay-utr-heading">Paid? Submit your UPI reference</h2>
                  <p>
                    We verify every payment by hand before marking it paid, so your order is
                    safe.
                  </p>
                </div>
              </div>
              <PaymentReferenceForm
                orderId={order.id}
                paymentStatus={paymentStatus}
                initialReference={payment?.transactionRef ?? null}
              />
            </section>
          </div>

          <aside className="checkout-aside" aria-label="Order summary">
            <div className="summary-card checkout-summary">
              <h2 className="summary-title">Order Summary</h2>
              <p className="pay-order-number">
                Order <strong>{order.orderNumber}</strong>
              </p>

              <ul className="checkout-items" aria-label="Items in this order">
                {order.items.map((item) => (
                  <li key={item.id} className="checkout-item">
                    <div className="checkout-item-info">
                      <strong>{item.productName}</strong>
                      <span>
                        {packLabel(item.packSize)} × {item.quantity}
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
                <strong>{amountLabel}</strong>
              </div>

              <div className="pay-method-box">
                <span className="pay-method-icon" aria-hidden="true">
                  <Smartphone size={19} />
                </span>
                <div>
                  <strong>Paying via UPI</strong>
                  <span>PhonePe, Google Pay, Paytm, BHIM or any bank UPI app.</span>
                </div>
              </div>

              <Link href={`/order/${order.id}`} className="btn btn-outline btn-block">
                Track this order
              </Link>

              <p className="summary-note">
                <Info size={15} aria-hidden="true" />
                Returning from your UPI app won&apos;t mark this order paid. Our team confirms
                each payment manually.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
