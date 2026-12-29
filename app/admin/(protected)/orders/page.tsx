import { requireAdmin } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Search } from "lucide-react";
import { OrderBadge, PaymentBadge } from "@/components/admin/AdminBadges";
import { cn, formatDateTime, formatINR, ORDER_STATUS_LABELS } from "@/lib/format";
import { getStore } from "@/lib/store";
import { ORDER_STATUSES, type OrderStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Orders" };

interface OrdersPageProps {
  searchParams: Promise<{ status?: string | string[]; q?: string | string[] }>;
}

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function AdminOrdersPage({ searchParams }: OrdersPageProps) {
  await requireAdmin();
  const query = await searchParams;
  const rawStatus = first(query.status);
  const status: OrderStatus | "all" = (ORDER_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as OrderStatus)
    : "all";
  const search = first(query.q).trim();
  const needle = search.toLowerCase();

  const orders = await getStore().listOrders();

  const counts = new Map<string, number>();
  counts.set("all", orders.length);
  for (const order of orders) {
    counts.set(order.orderStatus, (counts.get(order.orderStatus) ?? 0) + 1);
  }

  const filtered = orders.filter((order) => {
    if (status !== "all" && order.orderStatus !== status) return false;
    if (!needle) return true;
    return (
      order.orderNumber.toLowerCase().includes(needle) ||
      order.customerName.toLowerCase().includes(needle) ||
      order.customerPhone.includes(needle) ||
      order.deliveryAddress.toLowerCase().includes(needle) ||
      (order.payment?.transactionRef ?? "").toLowerCase().includes(needle)
    );
  });

  const hrefFor = (nextStatus: OrderStatus | "all", nextSearch: string) => {
    const params = new URLSearchParams();
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextSearch.trim()) params.set("q", nextSearch.trim());
    const qs = params.toString();
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Orders</span>
          <h1>Orders</h1>
          <p>Track, confirm and update every customer order from one place.</p>
        </div>
      </header>

      <div className="admin-card">
        <div className="admin-toolbar">
          <nav className="admin-tabs" aria-label="Filter orders by status">
            {(["all", ...ORDER_STATUSES] as const).map((tab) => {
              const label = tab === "all" ? "All" : ORDER_STATUS_LABELS[tab];
              const active = tab === status;
              return (
                <Link
                  key={tab}
                  href={hrefFor(tab, search)}
                  className={cn("admin-tab", active && "is-active")}
                  aria-current={active ? "page" : undefined}
                >
                  {label}
                  <span className="admin-tab-count">{counts.get(tab) ?? 0}</span>
                </Link>
              );
            })}
          </nav>

          <form method="get" action="/admin/orders" className="admin-search" role="search">
            {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
            <div className="admin-search-field">
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                name="q"
                defaultValue={search}
                placeholder="Order no, name, phone, UTR"
                aria-label="Search orders"
              />
            </div>
            <button type="submit" className="admin-btn admin-btn-outline admin-btn-sm">
              Search
            </button>
            {search ? (
              <Link
                href={status === "all" ? "/admin/orders" : `/admin/orders?status=${status}`}
                className="admin-btn admin-btn-ghost admin-btn-sm"
              >
                Clear
              </Link>
            ) : null}
          </form>
        </div>

        {filtered.length === 0 ? (
          <div className="admin-empty">
            <span className="admin-empty-icon" aria-hidden="true">
              <ClipboardList size={24} />
            </span>
            <strong>{orders.length === 0 ? "No orders yet" : "No orders match these filters"}</strong>
            <p>
              {orders.length === 0
                ? "New customer orders will appear here as soon as they're placed."
                : "Try clearing the search or choosing a different status tab."}
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Items</th>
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
                {filtered.map((order) => {
                  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
                  return (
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
                      <td className="admin-cell-sub">
                        {itemCount} {itemCount === 1 ? "pack" : "packs"}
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
                          Manage <ArrowRight size={14} aria-hidden="true" />
                        </Link>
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
        Showing {filtered.length} of {orders.length} {orders.length === 1 ? "order" : "orders"}
      </p>
    </div>
  );
}
