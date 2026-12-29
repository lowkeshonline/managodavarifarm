import { requireAdmin } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, Hourglass, IndianRupee, TriangleAlert } from "lucide-react";
import { PaymentBadge } from "@/components/admin/AdminBadges";
import { PaymentActions } from "@/components/admin/PaymentActions";
import { cn, formatDateTime, formatINR, PAYMENT_STATUS_LABELS } from "@/lib/format";
import { getStore } from "@/lib/store";
import { PAYMENT_STATUSES, type PaymentStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Payments" };

interface PaymentsPageProps {
  searchParams: Promise<{ status?: string | string[] }>;
}

const TABS: Array<{ key: PaymentStatus | "all"; label: string }> = [
  { key: "all", label: "All" },
  { key: "awaiting_verification", label: "Verification pending" },
  { key: "pending", label: "Pending" },
  { key: "paid", label: "Paid" },
  { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" },
];

export default async function AdminPaymentsPage({ searchParams }: PaymentsPageProps) {
  await requireAdmin();
  const query = await searchParams;
  const rawStatus = typeof query.status === "string" ? query.status : "";
  const status: PaymentStatus | "all" = (PAYMENT_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as PaymentStatus)
    : "all";

  const orders = await getStore().listOrders();
  const withPayments = orders.filter((order) => order.payment);

  const counts = new Map<string, number>();
  counts.set("all", withPayments.length);
  for (const order of withPayments) {
    const key = order.payment?.status ?? order.paymentStatus;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const sumByStatus = (target: PaymentStatus) =>
    withPayments.reduce((sum, order) => {
      const payment = order.payment;
      if (!payment || payment.status !== target) return sum;
      return sum + payment.amountPaise;
    }, 0);

  const paidCount = counts.get("paid") ?? 0;
  const awaitingCount = counts.get("awaiting_verification") ?? 0;
  const failedCount = counts.get("failed") ?? 0;
  const awaitingTotal = sumByStatus("awaiting_verification");
  const failedTotal = sumByStatus("failed");

  const filtered =
    status === "all"
      ? withPayments
      : withPayments.filter(
          (order) => (order.payment?.status ?? order.paymentStatus) === status,
        );

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Payments</span>
          <h1>Payments</h1>
          <p>
            Match each customer&apos;s UTR with your UPI app, then verify. Orders are never
            marked paid automatically.
          </p>
        </div>
      </header>

      <section className="admin-stats-grid admin-stats-grid-3" aria-label="Payment summary">
        <article className="admin-stat admin-stat-green">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Verified revenue</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <IndianRupee size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{formatINR(sumByStatus("paid"))}</strong>
          <span className="admin-stat-hint">
            {paidCount} verified {paidCount === 1 ? "payment" : "payments"}
          </span>
        </article>

        <article
          className={`admin-stat admin-stat-amber${awaitingCount > 0 ? " is-highlighted" : ""}`}
        >
          <div className="admin-stat-top">
            <span className="admin-stat-label">Awaiting verification</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <Hourglass size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{awaitingCount}</strong>
          <span className="admin-stat-hint">{formatINR(awaitingTotal)} to check</span>
        </article>

        <article className="admin-stat admin-stat-red">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Not received / failed</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <TriangleAlert size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{failedCount}</strong>
          <span className="admin-stat-hint">{formatINR(failedTotal)} unverified</span>
        </article>
      </section>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar-tabs-only">
          <nav className="admin-tabs" aria-label="Filter payments by status">
            {TABS.map((tab) => {
              const active = tab.key === status;
              const href = tab.key === "all" ? "/admin/payments" : `/admin/payments?status=${tab.key}`;
              return (
                <Link
                  key={tab.key}
                  href={href}
                  className={cn("admin-tab", active && "is-active")}
                  aria-current={active ? "page" : undefined}
                >
                  {tab.label}
                  <span className="admin-tab-count">{counts.get(tab.key) ?? 0}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {filtered.length === 0 ? (
          <div className="admin-empty">
            <span className="admin-empty-icon" aria-hidden="true">
              <CreditCard size={24} />
            </span>
            <strong>{withPayments.length === 0 ? "No payments yet" : "No payments in this view"}</strong>
            <p>
              {withPayments.length === 0
                ? "Payment records are created automatically when a customer places an order."
                : "Try selecting a different status tab."}
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table admin-payments-table">
              <thead>
                <tr>
                  <th scope="col">Order &amp; customer</th>
                  <th scope="col" className="admin-num">
                    Amount
                  </th>
                  <th scope="col">UTR / reference</th>
                  <th scope="col">Status</th>
                  <th scope="col">Submitted / verified</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => {
                  const payment = order.payment;
                  if (!payment) return null;
                  return (
                    <tr key={payment.id}>
                      <td>
                        <Link href={`/admin/orders/${order.id}`} className="admin-order-link">
                          {order.orderNumber}
                        </Link>
                        <span className="admin-cell-sub">
                          {order.customerName} · +91 {order.customerPhone}
                        </span>
                      </td>
                      <td className="admin-num admin-cell-strong">
                        {formatINR(payment.amountPaise)}
                      </td>
                      <td>
                        {payment.transactionRef ? (
                          <span className="admin-utr">{payment.transactionRef}</span>
                        ) : (
                          <span className="admin-muted">Not submitted</span>
                        )}
                        {payment.adminNote ? (
                          <span className="admin-cell-sub">Note: {payment.adminNote}</span>
                        ) : null}
                      </td>
                      <td>
                        <PaymentBadge status={payment.status} />
                        <span className="admin-cell-sub">
                          {PAYMENT_STATUS_LABELS[payment.status]}
                        </span>
                      </td>
                      <td className="admin-cell-sub">
                        Placed {formatDateTime(payment.createdAt)}
                        {payment.verifiedAt ? (
                          <>
                            <br />
                            Reviewed {formatDateTime(payment.verifiedAt)}
                          </>
                        ) : null}
                      </td>
                      <td>
                        <PaymentActions updatedAt={payment.updatedAt} orderId={order.id} status={payment.status} compact />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="admin-table-foot">
        Showing {filtered.length} of {withPayments.length}{" "}
        {withPayments.length === 1 ? "payment" : "payments"}
      </p>
    </div>
  );
}
