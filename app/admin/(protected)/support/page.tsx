import { requireAdmin } from "@/lib/admin-auth";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, MessageSquare, Phone, User } from "lucide-react";
import { SupportBadge } from "@/components/admin/AdminBadges";
import { SupportUpdateForm } from "@/components/admin/SupportUpdateForm";
import { cn, formatDateTime, formatPhoneDisplay, SUPPORT_STATUS_LABELS } from "@/lib/format";
import { getStore } from "@/lib/store";
import { SUPPORT_STATUSES, type SupportStatus } from "@/lib/types";

export const metadata: Metadata = { title: "Support" };

interface SupportAdminPageProps {
  searchParams: Promise<{ status?: string | string[] }>;
}

export default async function AdminSupportPage({ searchParams }: SupportAdminPageProps) {
  await requireAdmin();
  const query = await searchParams;
  const rawStatus = typeof query.status === "string" ? query.status : "";
  const status: SupportStatus | "all" = (SUPPORT_STATUSES as readonly string[]).includes(rawStatus)
    ? (rawStatus as SupportStatus)
    : "all";

  const queries = await getStore().listSupportQueries();

  const counts = new Map<string, number>();
  counts.set("all", queries.length);
  for (const item of queries) {
    counts.set(item.status, (counts.get(item.status) ?? 0) + 1);
  }

  const filtered = status === "all" ? queries : queries.filter((item) => item.status === status);
  const tabs: Array<{ key: SupportStatus | "all"; label: string }> = [
    { key: "all", label: "All" },
    ...SUPPORT_STATUSES.map((value) => ({ key: value, label: SUPPORT_STATUS_LABELS[value] })),
  ];

  return (
    <div className="admin-page">
      <header className="admin-page-head">
        <div>
          <span className="admin-eyebrow">Support</span>
          <h1>Support Inbox</h1>
          <p>Messages sent from the storefront contact form. Reply by phone or email, then update the status here.</p>
        </div>
      </header>

      <div className="admin-card">
        <div className="admin-toolbar admin-toolbar-tabs-only">
          <nav className="admin-tabs" aria-label="Filter queries by status">
            {tabs.map((tab) => {
              const active = tab.key === status;
              const href =
                tab.key === "all" ? "/admin/support" : `/admin/support?status=${tab.key}`;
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
              <MessageSquare size={24} />
            </span>
            <strong>{queries.length === 0 ? "No support queries yet" : "Nothing in this view"}</strong>
            <p>
              {queries.length === 0
                ? "When customers send a message from the Contact & Support page, it will appear here."
                : "Try selecting a different status tab."}
            </p>
          </div>
        ) : (
          <ul className="admin-support-list">
            {filtered.map((item) => {
              const phoneHref = `tel:+91${item.phone}`;
              return (
                <li key={item.id}>
                  <details className="admin-support-item">
                    <summary className="admin-support-summary">
                      <div className="admin-support-head">
                        <h2>{item.subject}</h2>
                        <p className="admin-support-date">
                          Received {formatDateTime(item.createdAt)} · {item.name}
                        </p>
                      </div>
                      <SupportBadge status={item.status} />
                      <ChevronDown
                        size={18}
                        className="admin-support-chevron"
                        aria-hidden="true"
                      />
                    </summary>
                    <div className="admin-support-body">
                      <div className="admin-support-contact">
                        <span>
                          <User size={15} aria-hidden="true" />
                          {item.name}
                        </span>
                        <a href={phoneHref}>
                          <Phone size={15} aria-hidden="true" />
                          {formatPhoneDisplay(item.phone)}
                        </a>
                      </div>

                      <p className="admin-support-message">{item.message}</p>

                      <SupportUpdateForm
                        queryId={item.id}
                        status={item.status}
                        adminNote={item.adminNote}
                      />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
