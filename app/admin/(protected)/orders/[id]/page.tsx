import { requireAdmin } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, MapPin, Phone, User } from "lucide-react";
import { OrderBadge, PaymentBadge } from "@/components/admin/AdminBadges";
import { EstimatedDeliveryForm } from "@/components/admin/EstimatedDeliveryForm";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { PaymentActions } from "@/components/admin/PaymentActions";
import {
  formatDateTime,
  formatINR,
  formatPhoneDisplay,
  packLabel,
  PAYMENT_STATUS_LABELS,
} from "@/lib/format";
import { getOrderById } from "@/lib/orders";

export const metadata: Metadata = { title: "Order Details" };

interface AdminOrderDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AdminOrderDetailPage({ params }: AdminOrderDetailPageProps) {
  await requireAdmin();
  const { id } = await params;
  const order = await getOrderById(id);
  if (!order) notFound();

  const payment = order.payment;
  const paymentStatus = payment?.status ?? order.paymentStatus;
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${order.latitude},${order.longitude}`;

  return (
    <div className="admin-page">
      <div className="admin-breadcrumb">
        <Link href="/admin/orders" className="admin-link">
          <ArrowLeft size={14} aria-hidden="true" />
          All orders
        </Link>
      </div>

      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Order details</span>
          <h1>{order.orderNumber}</h1>
          <p>
            Placed {formatDateTime(order.createdAt)} · Last updated{" "}
            {formatDateTime(order.updatedAt)}
          </p>
        </div>
        <div className="admin-head-badges">
          <OrderBadge status={order.orderStatus} />
          <PaymentBadge status={paymentStatus} />
        </div>
      </header>

      <div className="admin-detail-grid">
        <div className="admin-detail-main">
          <section className="admin-card" aria-labelledby="admin-items-title">
            <div className="admin-card-head">
              <div>
                <h2 id="admin-items-title">Items</h2>
                <p>
                  {itemCount} {itemCount === 1 ? "pack" : "packs"} in this order
                </p>
              </div>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table admin-table-compact">
                <thead>
                  <tr>
                    <th scope="col">Product</th>
                    <th scope="col">Pack</th>
                    <th scope="col" className="admin-num">
                      Price
                    </th>
                    <th scope="col" className="admin-num">
                      Qty
                    </th>
                    <th scope="col" className="admin-num">
                      Line total
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="admin-cell-strong">{item.productName}</td>
                      <td>{packLabel(item.packSize)}</td>
                      <td className="admin-num">{formatINR(item.unitPricePaise)}</td>
                      <td className="admin-num">{item.quantity}</td>
                      <td className="admin-num admin-cell-strong">
                        {formatINR(item.lineTotalPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="admin-totals">
              <div>
                <dt>
                  Subtotal ({itemCount} {itemCount === 1 ? "pack" : "packs"})
                </dt>
                <dd>{formatINR(order.subtotalPaise)}</dd>
              </div>
              <div>
                <dt>Delivery fee</dt>
                <dd>
                  {order.deliveryFeePaise === 0 ? "Free" : formatINR(order.deliveryFeePaise)}
                </dd>
              </div>
              <div className="admin-totals-grand">
                <dt>Total</dt>
                <dd>{formatINR(order.totalPaise)}</dd>
              </div>
            </dl>
          </section>

          <section className="admin-card" aria-labelledby="admin-payment-title">
            <div className="admin-card-head">
              <div>
                <h2 id="admin-payment-title">Payment</h2>
                <p>Check the UTR against your UPI app or bank statement before verifying</p>
              </div>
              <PaymentBadge status={paymentStatus} />
            </div>

            <dl className="admin-kv">
              <div>
                <dt>Amount</dt>
                <dd>
                  <strong>{formatINR(payment?.amountPaise ?? order.totalPaise)}</strong>
                </dd>
              </div>
              <div>
                <dt>Method</dt>
                <dd>UPI</dd>
              </div>
              <div>
                <dt>UPI ID</dt>
                <dd>{payment?.upiId || "—"}</dd>
              </div>
              <div>
                <dt>Customer UTR / reference</dt>
                <dd>
                  {payment?.transactionRef ? (
                    <span className="admin-utr">{payment.transactionRef}</span>
                  ) : (
                    <span className="admin-muted">Not submitted yet</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Payment status</dt>
                <dd>{PAYMENT_STATUS_LABELS[paymentStatus]}</dd>
              </div>
              <div>
                <dt>Verified at</dt>
                <dd>{payment?.verifiedAt ? formatDateTime(payment.verifiedAt) : "—"}</dd>
              </div>
              <div>
                <dt>Verified by</dt>
                <dd>{payment?.verifiedBy ?? "—"}</dd>
              </div>
              <div>
                <dt>Internal note</dt>
                <dd>{payment?.adminNote ?? "—"}</dd>
              </div>
            </dl>

            {payment ? (
              <PaymentActions
                updatedAt={payment.updatedAt}
                orderId={order.id}
                status={paymentStatus}
                note={payment.adminNote}
              />
            ) : (
              <p className="admin-alert admin-alert-error">
                No payment record was found for this order.
              </p>
            )}
          </section>
        </div>

        <aside className="admin-detail-aside">
          <section className="admin-card" aria-labelledby="admin-delivery-title">
            <div className="admin-card-head">
              <div>
                <h2 id="admin-delivery-title">Delivery details</h2>
                <p>Customer and address</p>
              </div>
            </div>

            <ul className="admin-customer">
              <li>
                <User size={17} aria-hidden="true" />
                <div>
                  <span>Customer</span>
                  <strong>{order.customerName}</strong>
                </div>
              </li>
              <li>
                <Phone size={17} aria-hidden="true" />
                <div>
                  <span>Mobile</span>
                  <strong>
                    <a href={`tel:+91${order.customerPhone}`}>
                      {formatPhoneDisplay(order.customerPhone)}
                    </a>
                  </strong>
                </div>
              </li>
              <li>
                <MapPin size={17} aria-hidden="true" />
                <div>
                  <span>Delivery address</span>
                  <strong>{order.deliveryAddress}</strong>
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="admin-link admin-map-link"
                  >
                    Open map pin ({order.latitude.toFixed(5)}, {order.longitude.toFixed(5)})
                    <ExternalLink size={13} aria-hidden="true" />
                  </a>
                </div>
              </li>
              {order.notes ? (
                <li>
                  <span className="admin-customer-note-icon" aria-hidden="true">
                    !
                  </span>
                  <div>
                    <span>Customer note</span>
                    <strong>{order.notes}</strong>
                  </div>
                </li>
              ) : null}
            </ul>
          </section>

          <section className="admin-card" aria-labelledby="admin-estimated-title">
            <div className="admin-card-head">
              <div>
                <h2 id="admin-estimated-title">Estimated delivery</h2>
                <p>Displayed on the customer&apos;s Track Order page</p>
              </div>
            </div>
            {paymentStatus === "paid" ? (
              <EstimatedDeliveryForm
                orderId={order.id}
                currentDate={order.estimatedDeliveryDate}
              />
            ) : (
              <p className="admin-hint">
                Mark payment as paid to assign an estimated delivery date. Customers see a
                confirmation message until then.
              </p>
            )}
          </section>

          <section className="admin-card" aria-labelledby="admin-status-title">
            <div className="admin-card-head">
              <div>
                <h2 id="admin-status-title">Order status</h2>
                <p>Move the order through fulfilment</p>
              </div>
            </div>
            <OrderStatusForm orderId={order.id} currentStatus={order.orderStatus} />
          </section>
        </aside>
      </div>
    </div>
  );
}
