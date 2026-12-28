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
import { formatINR } from "@/lib/format";
import { getStore } from "@/lib/store";

export const metadata: Metadata = {
  title: "Fresh & Healthy Country Eggs",
  description:
    "Mana Godavari Farm delivers 100% natural, farm-fresh country eggs to Rajahmundry, Kakinada and selected areas in Hyderabad. Browse packs, order without an account and pay via UPI.",
};

const WHY_CARDS = [
  {
    title: "Fresh Eggs Daily",
    text: "Collected every morning and packed with care the same day.",
    Icon: Egg,
    tone: "peach",
  },
  {
    title: "Healthy Country Chicken",
    text: "Free-roaming hens raised naturally on our Godavari farm.",
    Icon: Bird,
    tone: "sand",
  },
  {
    title: "No Chemicals",
    text: "No hormones or chemical additives — just honest, wholesome eggs.",
    Icon: Leaf,
    tone: "sage",
  },
  {
    title: "Order-First Sourcing",
    text: "We collect all orders first, then source fresh stock from trusted local poultry farms.",
    Icon: ClipboardList,
    tone: "sky",
  },
] as const;

const STEPS = [
  {
    title: "Pick your pack",
    text: "Choose from 6, 12 or 30 farm-fresh eggs and add them to your cart.",
    Icon: ClipboardList,
  },
  {
    title: "Pin your address",
    text: "Share your name, mobile number and delivery location on the map.",
    Icon: MapPin,
  },
  {
    title: "Pay via UPI",
    text: "Scan the QR on desktop or open PhonePe / UPI on mobile. We verify every payment.",
    Icon: QrCode,
  },
] as const;

export default async function HomePage() {
  const store = getStore();
  const [settings, products] = await Promise.all([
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
                Fresh · Local · Healthy
              </span>
              <h1 className="hero-title">
                Fresh &amp; Healthy
                <span>Country Eggs</span>
              </h1>
              <p className="hero-subtitle">From Our Farm to Your Home</p>
              <p className="hero-text">
                Naturally raised, collected every morning and delivered fresh to your
                doorstep — straight from our family farm in the Godavari delta.
              </p>
              <div className="hero-actions">
                <Link href={orderHref} className="btn btn-primary btn-lg">
                  {settings.acceptingOrders ? "Order Now" : "Contact Us"}
                  <ArrowRight size={18} aria-hidden="true" />
                </Link>
                <Link href="/track" className="btn btn-ghost btn-lg">
                  Track Order
                </Link>
              </div>
              {cheapestPrice !== null ? (
                <p className="hero-price-note">
                  <span className="hero-price-dot" aria-hidden="true" />
                  Farm packs starting at <strong>{formatINR(cheapestPrice)}</strong> · No
                  account needed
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
            <span className="section-kicker">Rooted in nature</span>
            <h2 className="section-title">Why Choose Mana Godavari Farm?</h2>
            <p className="section-lead">
              Simple, honest eggs from hens that live freely and eat well — the way nature
              intended.
            </p>
          </div>

          <div className="why-grid">
            {WHY_CARDS.map(({ title, text, Icon, tone }) => (
              <article key={title} className={`why-card why-card-${tone}`}>
                <span className="why-icon" aria-hidden="true">
                  <Icon size={25} strokeWidth={1.9} />
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Product highlights ----------------------------------------------- */}
      <section className="section products-section" id="eggs">
        <div className="container">
          <div className="section-heading section-heading-split">
            <div>
              <span className="section-kicker">Our farm-fresh picks</span>
              <h2 className="section-title">Choose Your Egg Pack</h2>
              <p className="section-lead">
                Freshly packed for your family, with free local delivery.
              </p>
            </div>
            <Link href="/eggs" className="text-link">
              View all eggs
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
              <h3>Fresh stock is on its way</h3>
              <p>Our next batch of eggs is being packed. Please check back shortly.</p>
            </div>
          )}

          <p className="section-note">
            <Truck size={17} aria-hidden="true" />
            <span>
              {settings.deliveryEstimate} · Delivering to {settings.deliveryAreas}
            </span>
          </p>
        </div>
      </section>

      {/* Farm story ------------------------------------------------------- */}
      <section className="section story-section" id="about">
        <div className="container">
          <FarmStoryCarousel />
          <p className="photo-credit">
            Farm landscape photo: Jai Kishan Chadalawada, CC BY-SA 4.0, via Wikimedia
            Commons.
          </p>
        </div>
      </section>

      {/* How it works ----------------------------------------------------- */}
      <section className="section steps-section">
        <div className="container">
          <div className="section-heading section-heading-centered">
            <span className="section-kicker">Simple &amp; secure</span>
            <h2 className="section-title">From Our Farm to Your Doorstep</h2>
            <p className="section-lead">
              Ordering fresh eggs takes less than a minute — no login or registration needed.
            </p>
          </div>
          <ol className="steps-grid">
            {STEPS.map(({ title, text, Icon }, index) => (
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
            ))}
          </ol>
        </div>
      </section>

      {/* Green CTA band --------------------------------------------------- */}
      <section className="cta-band-section">
        <div className="container">
          <div className="cta-band">
            <div className="cta-band-copy">
              <span className="cta-band-kicker">Fresh · Natural · Local</span>
              <h2>Order Now &amp; Enjoy the Goodness of Nature</h2>
              <p>
                Farm-fresh country eggs, packed with care and delivered to your doorstep.
              </p>
            </div>
            <Link href={orderHref} className="btn btn-cream btn-lg">
              {settings.acceptingOrders ? "Shop Now" : "Get in Touch"}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
