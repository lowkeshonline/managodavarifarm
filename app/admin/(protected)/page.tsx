import { requireAdmin } from "@/lib/admin-auth";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Egg,
  Hourglass,
  IndianRupee,
  MessageSquare,
  Plus,
  Receipt,
} from "lucide-react";
import { OrderBadge, PaymentBadge } from "@/components/admin/AdminBadges";
import { formatDateTime, formatINR } from "@/lib/format";
import { getDashboardStats } from "@/lib/orders";

export default async function AdminDashboardPage() {
  await requireAdmin();
  const stats = await getDashboardStats();
  const maxOrders = Math.max(1, ...stats.last7Days.map((day) => day.orders));

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Overview</span>
          <h1>Dashboard</h1>
          <p>Here&apos;s what&apos;s happening with your egg orders today.</p>
        </div>
        <div className="admin-head-actions">
          <Link href="/admin/orders" className="admin-btn admin-btn-outline">
            <ClipboardList size={16} aria-hidden="true" />
            View all orders
          </Link>
        </div>
      </header>

      <section className="admin-stats-grid" aria-label="Store at a glance">
        <article className="admin-stat admin-stat-green">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Verified revenue</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <IndianRupee size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{formatINR(stats.verifiedRevenuePaise)}</strong>
          <span className="admin-stat-hint">From payments you verified as paid</span>
        </article>

        <article className="admin-stat admin-stat-blue">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Total orders</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <Receipt size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{stats.totalOrders}</strong>
          <span className="admin-stat-hint">
            {stats.activeOrders} active · {stats.pendingOrders} awaiting confirmation
          </span>
        </article>

        <article
          className={`admin-stat admin-stat-amber${
            stats.awaitingVerificationCount > 0 ? " is-highlighted" : ""
          }`}
        >
          <div className="admin-stat-top">
            <span className="admin-stat-label">Awaiting verification</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <Hourglass size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{stats.awaitingVerificationCount}</strong>
          <span className="admin-stat-hint">
            {formatINR(stats.awaitingVerificationPaise)} in UPI payments to check
          </span>
          {stats.awaitingVerificationCount > 0 ? (
            <Link href="/admin/payments?status=awaiting_verification" className="admin-stat-link">
              Review payments <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </article>

        <article className="admin-stat admin-stat-peach">
          <div className="admin-stat-top">
            <span className="admin-stat-label">Open support queries</span>
            <span className="admin-stat-icon" aria-hidden="true">
              <MessageSquare size={19} />
            </span>
          </div>
          <strong className="admin-stat-value">{stats.openQueries}</strong>
          <span className="admin-stat-hint">
            {stats.activeProducts} active {stats.activeProducts === 1 ? "product" : "products"}{" "}
            · Avg order {formatINR(stats.averageOrderPaise)}
          </span>
          {stats.openQueries > 0 ? (
            <Link href="/admin/support" className="admin-stat-link">
              Open support inbox <ArrowRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
        </article>
      </section>

      <div className="admin-dash-grid">
        <section className="admin-card admin-chart-card" aria-labelledby="admin-chart-title">
          <div className="admin-card-head">
            <div>
              <h2 id="admin-chart-title">Orders — last 7 days</h2>
              <p>Number of orders placed each day (IST)</p>
            </div>
          </div>

          <div
            className="admin-chart"
            role="img"
            aria-label={`Orders in the last 7 days: ${stats.last7Days
              .map((day) => `${day.label} ${day.orders}`)
              .join(", ")}`}
          >
            {stats.last7Days.map((day) => {
              const heightPercent =
                day.orders === 0 ? 0 : Math.max(8, Math.round((day.orders / maxOrders) * 100));
              return (
                <div
                  key={day.date}
                  className="admin-chart-col"
                  title={`${day.label}: ${day.orders} ${day.orders === 1 ? "order" : "orders"} · ${formatINR(day.revenuePaise)}`}
                >
                  <span className="admin-chart-value">{day.orders}</span>
                  <div className="admin-chart-track">
                    <div
                      className={`admin-chart-bar${day.orders === 0 ? " is-zero" : ""}`}
                      style={{ height: `${Math.max(heightPercent, 3)}%` }}
                    />
                  </div>
                  <span className="admin-chart-label">{day.label}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="admin-card admin-attention-card" aria-labelledby="admin-attention-title">
          <div className="admin-card-head">
            <div>
              <h2 id="admin-attention-title">Needs attention</h2>
              <p>Payments to verify and new orders to confirm</p>
            </div>
            {stats.needsAttention.length > 0 ? (
              <span className="admin-count-pill">{stats.needsAttention.length}</span>
            ) : null}
          </div>

          {stats.needsAttention.length === 0 ? (
            <div className="admin-empty admin-empty-compact">
              <span className="admin-empty-icon" aria-hidden="true">
                <CheckCircle2 size={22} />
              </span>
              <div>
                <strong>All caught up</strong>
                <p>No payments are waiting for verification and no orders are pending.</p>
              </div>
            </div>
          ) : (
            <ul className="admin-attention-list">
              {stats.needsAttention.map((order) => (
                <li key={order.id}>
                  <Link href={`/admin/orders/${order.id}`} className="admin-attention-item">
                    <div className="admin-attention-main">
                      <strong>{order.orderNumber}</strong>
                      <span>
                        {order.customerName} · {formatINR(order.totalPaise)}
                      </span>
                    </div>
                    <div className="admin-attention-meta">
                      <PaymentBadge status={order.payment?.status ?? order.paymentStatus} />
                      <span className="admin-attention-time">{formatDateTime(order.createdAt)}</span>
                    </div>
                    <ArrowRight size={16} aria-hidden="true" className="admin-attention-arrow" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="admin-card" aria-labelledby="admin-recent-title">
        <div className="admin-card-head">
          <div>
            <h2 id="admin-recent-title">Recent orders</h2>
            <p>The latest orders placed on your store</p>
          </div>
          <Link href="/admin/orders" className="admin-link">
            All orders <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>

        {stats.recentOrders.length === 0 ? (
          <div className="admin-empty">
            <span className="admin-empty-icon" aria-hidden="true">
              <Egg size={24} />
            </span>
            <strong>No orders yet</strong>
            <p>
              When customers place orders they&apos;ll show up here. You can add or edit products
              in the meantime.
            </p>
            <Link href="/admin/products" className="admin-btn admin-btn-outline">
              <Plus size={16} aria-hidden="true" />
              Manage products
            </Link>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col" className="admin-num">
                    Total
                  </th>
                  <th scope="col">Payment</th>
                  <th scope="col">Order status</th>
                  <th scope="col">Placed</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {stats.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Link href={`/admin/orders/${order.id}`} className="admin-order-link">
                        {order.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <span className="admin-cell-strong">{order.customerName}</span>
                      <span className="admin-cell-sub">+91 {order.customerPhone}</span>
                    </td>
                    <td className="admin-num admin-cell-strong">{formatINR(order.totalPaise)}</td>
                    <td>
                      <PaymentBadge status={order.payment?.status ?? order.paymentStatus} />
                    </td>
                    <td>
                      <OrderBadge status={order.orderStatus} />
                    </td>
                    <td className="admin-cell-sub">{formatDateTime(order.createdAt)}</td>
                    <td className="admin-cell-action">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="admin-btn admin-btn-ghost admin-btn-sm"
                      >
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
