import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Egg, Leaf, Phone, ShieldCheck } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import { formatMessage } from "@/lib/i18n/config";
import { getI18n } from "@/lib/i18n/server";
import { getStore } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.eggs.title,
    description: t.meta.eggs.description,
  };
}

const ASSURANCE_ICONS = [Leaf, ShieldCheck, ClipboardList] as const;

export default async function EggsPage() {
  const store = getStore();
  const [{ t }, settings, products] = await Promise.all([
    getI18n(),
    store.getSettings(),
    store.listProducts({ activeOnly: true }),
  ]);
  const phoneHref = `tel:${settings.phone.replace(/[^\d+]/g, "")}`;

  return (
    <>
      <section className="page-hero">
        <div className="container page-hero-inner">
          <span className="eyebrow-pill">
            <Egg size={15} aria-hidden="true" />
            {t.eggs.eyebrow}
          </span>
          <h1 className="page-hero-title">{t.eggs.title}</h1>
          <p className="page-hero-lead">
            {t.eggs.leadPure} <span aria-hidden="true">•</span> {t.eggs.leadNutritious}{" "}
            <span aria-hidden="true">•</span> {t.eggs.leadLocal}
          </p>
          <p className="page-hero-text">{t.eggs.text}</p>
        </div>
      </section>

      <section className="section catalog-section">
        <div className="container">
          {!settings.acceptingOrders ? (
            <div className="notice notice-warning" role="status">
              <strong>{t.eggs.pausedTitle}</strong> {t.eggs.pausedTextBefore}
              <Link href="/support">{t.eggs.pausedLink}</Link>
              {t.eggs.pausedTextAfter}
            </div>
          ) : null}

          <div className="catalog-meta">
            <p className="catalog-count">
              {products.length === 1
                ? formatMessage(t.eggs.countOne, { count: products.length })
                : formatMessage(t.eggs.countMany, { count: products.length })}
            </p>
          </div>

          {products.length > 0 ? (
            <div className="product-grid product-grid-catalog">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  acceptingOrders={settings.acceptingOrders}
                />
              ))}
            </div>
          ) : (
            <div className="empty-card">
              <span className="icon-badge" aria-hidden="true">
                <Egg size={24} />
              </span>
              <h2>{t.eggs.emptyTitle}</h2>
              <p>{t.eggs.emptyText}</p>
              <Link href="/support" className="btn btn-primary">
                {t.common.contactUs}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="assurance-row">
            {t.eggs.assurances.map(({ title, text }, index) => {
              const Icon = ASSURANCE_ICONS[index] ?? Leaf;
              return (
                <div key={title} className="assurance-item">
                  <span className="assurance-icon" aria-hidden="true">
                    <Icon size={21} />
                  </span>
                  <div>
                    <h2>{title}</h2>
                    <p>{text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-tight catalog-help-section">
        <div className="container">
          <div className="catalog-help">
            <div className="catalog-help-copy">
              <span className="why-icon why-icon-peach" aria-hidden="true">
                <Phone size={22} />
              </span>
              <div>
                <h2>{t.eggs.helpTitle}</h2>
                <p>
                  {t.eggs.helpTextBefore}
                  <a href={phoneHref}>{settings.phone}</a>
                  {t.eggs.helpTextAfter}
                </p>
              </div>
            </div>
            <Link href="/support" className="btn btn-outline">
              {t.common.contactUs}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
