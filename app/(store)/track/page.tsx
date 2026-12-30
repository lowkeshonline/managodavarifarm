import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { OrderProgress } from "@/components/order/OrderProgress";
import { ArrowRight, PackageSearch, Search, ShieldCheck } from "lucide-react";
import { cn, formatDateKey } from "@/lib/format";
import { getI18n } from "@/lib/i18n/server";
import { getOrderByReference } from "@/lib/orders";
import { checkRateLimit } from "@/lib/rate-limit";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    robots: { index: false, follow: false },
    title: t.meta.track.title,
    description: t.meta.track.description,
  };
}

interface TrackPageProps {
  searchParams: Promise<{ order?: string | string[] }>;
}

export default async function TrackPage({ searchParams }: TrackPageProps) {
  const [{ t, locale }, query] = await Promise.all([getI18n(), searchParams]);
  const rawValue = typeof query.order === "string" ? query.order : "";
  const submitted = rawValue.trim().slice(0, 64);
  let order = null;
  let error: string | null = null;

  if (query.order !== undefined) {
    if (!submitted) {
      error = t.track.errors.empty;
    } else {
      const headerList = await headers();
      const forwarded = headerList.get("x-forwarded-for")?.split(",")[0]?.trim();
      const clientIp = forwarded || headerList.get("x-real-ip")?.trim() || "local";
      const limit = checkRateLimit(`track-order:${clientIp}`, 20, 10 * 60 * 1000);

      if (!limit.allowed) {
        error = t.track.errors.rateLimit;
      } else {
        order = await getOrderByReference(submitted);
        if (!order) {
          error = t.track.errors.notFound;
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
            {t.track.eyebrow}
          </span>
          <h1 className="page-hero-title">{t.track.title}</h1>
          <p className="page-hero-lead">{t.track.lead}</p>
          <p className="page-hero-text">{t.track.text}</p>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="track-layout">
            <section className="track-card" aria-labelledby="track-heading">
              <h2 id="track-heading">{t.track.cardTitle}</h2>
              <p className="track-lead">
                {t.track.cardLead
                  .split("{example}")
                  .map((part, index, parts) => (
                    <span key={index}>
                      {part}
                      {index < parts.length - 1 ? <strong>MGF-261223-AB12</strong> : null}
                    </span>
                  ))}
              </p>

              {order && (
                <div role="status">
                  <h3>{order.orderNumber}</h3>
                  <OrderProgress status={order.orderStatus} locale={locale} />
                  <p>
                    {t.track.paymentLine.replace(
                      "{status}",
                      t.status.payment[order.paymentStatus],
                    )}
                  </p>
                  {order.orderStatus !== "cancelled" && order.paymentStatus === "paid" && (
                    <p>
                      {order.estimatedDeliveryDate
                        ? t.track.estimatedDelivery.replace(
                            "{date}",
                            formatDateKey(order.estimatedDeliveryDate, locale),
                          )
                        : t.track.deliveryPending}
                    </p>
                  )}
                  <p className="field-help">{t.track.privateLinkHelp}</p>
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
                    {t.track.form.label} <span className="req">*</span>
                  </label>
                  <div className="track-form-row">
                    <input
                      id="track-order"
                      name="order"
                      type="text"
                      className={cn("input", error && "has-error")}
                      placeholder={t.track.form.placeholder}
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
                      {t.track.form.submit}
                    </button>
                  </div>
                  {!error ? (
                    <p className="field-help" id="track-order-help">
                      {t.track.form.help}
                    </p>
                  ) : null}
                </div>
              </form>

              <div className="track-actions">
                <Link href="/eggs" className="text-link">
                  {t.track.orderMore}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </section>

            <aside className="track-help-card" aria-labelledby="track-help-heading">
              <span className="track-help-icon" aria-hidden="true">
                <ShieldCheck size={24} />
              </span>
              <h2 id="track-help-heading">{t.track.helpTitle}</h2>
              <ul className="track-help-list">
                {t.track.helpList.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="track-help-foot">
                {t.track.helpFootBefore}
                <Link href="/support" className="text-link">
                  {t.track.helpFootLink}
                </Link>
              </p>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
