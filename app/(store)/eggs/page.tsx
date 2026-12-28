import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ClipboardList, Egg, Leaf, Phone, ShieldCheck } from "lucide-react";
import { ProductCard } from "@/components/site/ProductCard";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Our Eggs",
  description:
    "Browse farm-fresh country egg packs from Mana Godavari Farm — 6, 12 and 30 egg packs with live availability and simple UPI checkout.",
};

const ASSURANCES = [
  {
    title: "100% Natural",
    text: "Free-roaming country hens, raised without shortcuts.",
    Icon: Leaf,
  },
  {
    title: "No Chemicals",
    text: "No hormones or chemical additives — ever.",
    Icon: ShieldCheck,
  },
  {
    title: "Sourced After You Order",
    text: "We collect all orders first, then source fresh stock from trusted local poultry farms and deliver as it arrives.",
    Icon: ClipboardList,
  },
] as const;

export default async function EggsPage() {
  const store = getStore();
  const [settings, products] = await Promise.all([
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
            Farm Fresh · Pure · Local
          </span>
          <h1 className="page-hero-title">Our Farm Fresh Eggs</h1>
          <p className="page-hero-lead">
            Pure <span aria-hidden="true">•</span> Nutritious{" "}
            <span aria-hidden="true">•</span> Local
          </p>
          <p className="page-hero-text">
            Hand-picked packs of wholesome country eggs, collected every morning and
            delivered fresh to your doorstep.
          </p>
        </div>
      </section>

      <section className="section catalog-section">
        <div className="container">
          {!settings.acceptingOrders ? (
            <div className="notice notice-warning" role="status">
              <strong>Ordering is paused right now.</strong> You can browse our packs below.
              Please check back soon or{" "}
              <Link href="/support">contact us</Link> for help.
            </div>
          ) : null}

          <div className="catalog-meta">
            <p className="catalog-count">
              {products.length} {products.length === 1 ? "pack" : "packs"} available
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
              <h2>Fresh stock is on its way</h2>
              <p>
                Our next batch of eggs is being packed. Please check back shortly or get in
                touch with us.
              </p>
              <Link href="/support" className="btn btn-primary">
                Contact Us
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          )}

          <div className="assurance-row">
            {ASSURANCES.map(({ title, text, Icon }) => (
              <div key={title} className="assurance-item">
                <span className="assurance-icon" aria-hidden="true">
                  <Icon size={21} />
                </span>
                <div>
                  <h2>{title}</h2>
                  <p>{text}</p>
                </div>
              </div>
            ))}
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
                <h2>Not sure which pack to pick?</h2>
                <p>
                  Call or WhatsApp us at <a href={phoneHref}>{settings.phone}</a>. We&apos;re
                  happy to help with family packs, bulk orders and festival deliveries.
                </p>
              </div>
            </div>
            <Link href="/support" className="btn btn-outline">
              Contact Us
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
