import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Bird,
  ClipboardList,
  Egg,
  Leaf,
  MapPin,
  QrCode,
  Truck,
} from "lucide-react";
import { FarmStoryCarousel } from "@/components/site/FarmStoryCarousel";
import { ProductCard } from "@/components/site/ProductCard";
import { TrustStrip } from "@/components/site/TrustStrip";
import { formatMessage } from "@/lib/i18n/config";
import { translateDeliveryAreas, translateDeliveryEstimate } from "@/lib/i18n/dynamic";
import { getI18n } from "@/lib/i18n/server";
import { formatINR } from "@/lib/format";
import { getStore } from "@/lib/store";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return {
    title: t.meta.home.title,
    description: t.meta.home.description,
  };
}

const WHY_ICONS = [Egg, Bird, Leaf, ClipboardList] as const;
const WHY_TONES = ["peach", "sand", "sage", "sky"] as const;

const STEP_ICONS = [ClipboardList, MapPin, QrCode] as const;

export default async function HomePage() {
  const store = getStore();
  const [{ locale, t }, settings, products] = await Promise.all([
    getI18n(),
    store.getSettings(),
    store.listProducts({ activeOnly: true }),
  ]);
  const featuredProducts = products.slice(0, 3);
  const cheapestPrice = products.reduce<number | null>(
    (lowest, product) =>
      lowest === null || product.pricePaise < lowest ? product.pricePaise : lowest,
    null,
  );
  const orderHref = settings.acceptingOrders ? "/eggs" : "/support";

  return (
    <>
      {/* Hero ------------------------------------------------------------- */}
      <section className="hero-section">
        <div className="container">
          <div className="hero-card">
            <Image
              src="/images/hero-farmyard.png"
              alt=""
              fill
              priority
              sizes="(max-width: 1260px) 100vw, 1220px"
              className="hero-bg-img"
            />
            <div className="hero-copy">
              <span className="eyebrow-pill">
                <Leaf size={15} aria-hidden="true" />
                {t.home.hero.eyebrow}
              </span>
              <h1 className="hero-title">
                {t.home.hero.titleLine1}
                <span>{t.home.hero.titleLine2}</span>
              </h1>
              <p className="hero-subtitle">{t.home.hero.subtitle}</p>
              <p className="hero-text">{t.home.hero.text}</p>
              <div className="hero-actions">
                <Link href={orderHref} className="btn btn-primary btn-lg">
                  {settings.acceptingOrders ? t.common.orderNow : t.common.contactUs}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/track" className="btn btn-ghost btn-lg">
                  {t.nav.trackOrder}
                </Link>
              </div>
              {cheapestPrice !== null ? (
                <p className="hero-price-note">
                  <span className="hero-price-dot" aria-hidden="true" />
                  {t.home.hero.priceNoteBefore}{" "}
                  <strong>{formatINR(cheapestPrice)}</strong>{" "}
                  {t.home.hero.priceNoteAfter}
                </p>
              ) : null}
            </div>
          </div>

          <TrustStrip className="trust-strip-overlap" />
        </div>
      </section>

      {/* Why choose us ---------------------------------------------------- */}
      <section className="section why-section">
        <div className="container">
          <div className="section-heading section-heading-centered">
            <span className="section-kicker">{t.home.why.kicker}</span>
            <h2 className="section-title">{t.home.why.title}</h2>
            <p className="section-lead">{t.home.why.lead}</p>
          </div>

          <div className="why-grid">
            {t.home.why.cards.map(({ title, text }, index) => {
              const Icon = WHY_ICONS[index] ?? Egg;
              const tone = WHY_TONES[index] ?? "peach";
              return (
                <article key={title} className={`why-card why-card-${tone}`}>
                  <span className="why-icon" aria-hidden="true">
                    <Icon size={25} strokeWidth={1.9} />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Product highlights ----------------------------------------------- */}
      <section className="section products-section" id="eggs">
        <div className="container">
          <div className="section-heading section-heading-split">
            <div>
              <span className="section-kicker">{t.home.products.kicker}</span>
              <h2 className="section-title">{t.home.products.title}</h2>
              <p className="section-lead">{t.home.products.lead}</p>
            </div>
            <Link href="/eggs" className="text-link">
              {t.home.products.viewAll}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {featuredProducts.length > 0 ? (
            <div className="product-grid">
              {featuredProducts.map((product) => (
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
              <h3>{t.home.products.emptyTitle}</h3>
              <p>{t.home.products.emptyText}</p>
            </div>
          )}

          <p className="section-note">
            <Truck size={17} aria-hidden="true" />
            <span>
              {translateDeliveryEstimate(settings.deliveryEstimate, locale)} ·{" "}
              {formatMessage(t.home.products.deliveryNote, {
                areas: translateDeliveryAreas(settings.deliveryAreas, locale),
              })}
            </span>
          </p>
        </div>
      </section>

      {/* Farm story ------------------------------------------------------- */}
      <section className="section story-section" id="about">
        <div className="container">
          <FarmStoryCarousel />
        </div>
      </section>

      {/* How it works ----------------------------------------------------- */}
      <section className="section steps-section">
        <div className="container">
          <div className="section-heading section-heading-centered">
            <span className="section-kicker">{t.home.steps.kicker}</span>
            <h2 className="section-title">{t.home.steps.title}</h2>
            <p className="section-lead">{t.home.steps.lead}</p>
          </div>
          <ol className="steps-grid">
            {t.home.steps.items.map(({ title, text }, index) => {
              const Icon = STEP_ICONS[index] ?? ClipboardList;
              return (
                <li key={title} className="step-card">
                  <span className="step-number" aria-hidden="true">
                    0{index + 1}
                  </span>
                  <span className="step-icon" aria-hidden="true">
                    <Icon size={24} strokeWidth={1.9} />
                  </span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Green CTA band --------------------------------------------------- */}
      <section className="cta-band-section">
        <div className="container">
          <div className="cta-band">
            <div className="cta-band-copy">
              <span className="cta-band-kicker">{t.home.cta.kicker}</span>
              <h2>{t.home.cta.title}</h2>
              <p>{t.home.cta.text}</p>
            </div>
            <Link href={orderHref} className="btn btn-cream btn-lg">
              {settings.acceptingOrders ? t.common.shopNow : t.common.getInTouch}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
